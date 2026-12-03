// A measurement run by hand, not by CI: how long the canvas of cells takes to draw a frame, on the
// stand-in for a phone — Chromium with its processor slowed six times —, of each sheet of
// frame-stats.ts from each place of the eye:
//
//   node scripts/frame-time.ts [rounds] [slowdown] [words]
//
// From the repository's root; just frame-time runs it. Words, where given, measure only the sheets
// whose names hold them, a sheet new to the table among them. The widget is opened by the test host at a
// phone's width, 390 CSS pixels at two device pixels to one, in the dark theme, with its motion.
// From each place it measures a frame at rest — the canvas drawn again for its focus, the median
// of a run of them —, the fold along the middle line by its tab's button, and the eye's move to the
// other place by the switch: each frame drawn by requestAnimationFrame or the drawing's timer is
// timed in the widget's document, its work and the time since the frame before. The whole is run
// rounds times, three by default, and the median of each figure printed as the table of
// docs/measurements.md, with the load of the machine before and after, which the times move with.

import { cpus, loadavg } from "node:os";
import { quiet, settled, widgetFrame } from "../template/harness.ts";
import { HOST, hostPage, type Page, route, WIDGETS } from "../template/host.ts";
import { bundle } from "./bundle.ts";
import {
  combine,
  type Drawn,
  frames,
  leastCell,
  median,
  middleLine,
  type Row,
  SHEETS,
  type Sheet,
  table,
} from "./frame-stats.ts";
import { SLOWDOWN } from "./graphs.ts";

/** The width of the host's iframe, a phone's in portrait, in CSS pixels, and its device pixels to one. */
const PHONE = { width: 390, dpr: 2 } as const;

// What a function Playwright runs in the widget's document reaches there: no type of the DOM
// stands in this program.
type Widget = {
  document: {
    querySelector(selector: string): {
      click(): void;
      dispatchEvent(event: unknown): boolean;
      getAttribute(name: string): string | null;
    };
  };
  FocusEvent: new (type: string) => unknown;
  drawn: [number, number][];
};

// Times each frame the widget's document draws by requestAnimationFrame or a timer: a callback
// that clears a canvas is a frame. Run in every document before its own scripts.
function timeFrames(): void {
  const page = globalThis as unknown as {
    drawn: [number, number][];
    clearing: boolean;
    performance: { now(): number };
    requestAnimationFrame(f: (t: number) => void): number;
    setTimeout(f: unknown, ms?: number, ...rest: unknown[]): number;
    CanvasRenderingContext2D?: { prototype: { clearRect(...rect: number[]): void } };
  };
  page.drawn = [];
  page.clearing = false;
  const context = page.CanvasRenderingContext2D?.prototype;
  if (context === undefined) return;
  const clear = context.clearRect;
  context.clearRect = function (this: unknown, ...rect: number[]) {
    page.clearing = true;
    clear.apply(this, rect);
  };
  const timed =
    (callback: (...args: unknown[]) => void) =>
    (...args: unknown[]) => {
      const start = page.performance.now();
      page.clearing = false;
      callback(...args);
      if (page.clearing) page.drawn.push([start, page.performance.now() - start]);
    };
  const request = page.requestAnimationFrame.bind(page);
  page.requestAnimationFrame = (callback) => request(timed(callback as () => void));
  const later = page.setTimeout.bind(page);
  page.setTimeout = (callback, ms, ...rest) =>
    typeof callback === "function"
      ? later(timed(callback as () => void), ms, ...rest)
      : later(callback, ms, ...rest);
}

async function measure(tab: import("playwright").Page, sheet: Sheet): Promise<readonly Row[]> {
  await tab.evaluate(
    ({ scene, resume }) =>
      (globalThis as unknown as Page).host.open({
        scene,
        mode: "child",
        seed: "0",
        language: "en",
        theme: "dark",
        reduced_motion: false,
        ...(resume === undefined ? {} : { resume }),
      }),
    { scene: sheet.scene, resume: sheet.resume },
  );
  await quiet(tab);
  const frame = await widgetFrame(tab);
  const rows: Row[] = [];
  // The frames of a motion a button begins, until the parts are laid and a while after.
  const motion = async (selector: string): Promise<readonly Drawn[]> => {
    await frame.evaluate(() => {
      (globalThis as unknown as Widget).drawn = [];
    });
    // The button's own click, as a key presses it: on a large sheet the tabs' buttons overlap,
    // and a pointer at one's centre would take the button over it.
    await frame.evaluate((selector) => {
      (globalThis as unknown as Widget).document.querySelector(selector).click();
    }, selector);
    await tab.waitForTimeout(300);
    await settled(tab);
    await tab.waitForTimeout(1500);
    return frame.evaluate(() => (globalThis as unknown as Widget).drawn);
  };
  for (let n = 0; n < 2; n++) {
    const view = (await frame.locator("canvas").getAttribute("data-view")) ?? "";
    const rest = await frame.evaluate(() => {
      const page = globalThis as unknown as Widget & { performance: { now(): number } };
      const canvas = page.document.querySelector("canvas");
      const times: number[] = [];
      for (let i = 0; i < 21; i++) {
        const start = page.performance.now();
        canvas.dispatchEvent(new page.FocusEvent(i % 2 === 0 ? "focus" : "blur"));
        times.push(page.performance.now() - start);
      }
      return times;
    });
    const fold = frames(await motion(`button.tab-button[data-line="${middleLine(sheet.side)}"]`));
    const camera = frames(await motion("button.view"));
    const cell = leastCell(sheet.side, view === "above" ? "above" : "table", PHONE.width);
    rows.push({ sheet: sheet.name, view, cell, rest: median(rest), fold, camera });
  }
  // The table's row first, wherever the eye stood first.
  return rows.sort((a, b) => (a.view === "table" ? -1 : 0) - (b.view === "table" ? -1 : 0));
}

async function main(rounds: number, slowdown: number, words: string): Promise<void> {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  const load = loadavg()[0] as number;
  try {
    const built = await bundle("cells");
    const context = await browser.newContext({
      viewport: { width: PHONE.width + 40, height: 900 },
      deviceScaleFactor: PHONE.dpr,
      colorScheme: "dark",
    });
    await context.addInitScript(timeFrames);
    await route(
      context,
      hostPage({ kind: "cells", widgets: WIDGETS, scenes: [], form: false, width: PHONE.width }),
      built,
    );
    const tab = await context.newPage();
    await tab.goto(`${HOST}/`);
    // The widget's document runs in the page's process, which the slowdown takes whole.
    const session = await context.newCDPSession(tab);
    await session.send("Emulation.setCPUThrottlingRate", { rate: slowdown });
    const sheets = SHEETS.filter((s) => s.name.includes(words));
    if (sheets.length === 0) {
      throw new RangeError(
        `no sheet's name holds "${words}": ${SHEETS.map((s) => s.name).join("; ")}`,
      );
    }
    const measured = new Map<string, Row[]>();
    for (let round = 0; round < rounds; round++) {
      for (const sheet of sheets) {
        for (const row of await measure(tab, sheet)) {
          const key = `${row.sheet} ${row.view}`;
          measured.set(key, [...(measured.get(key) ?? []), row]);
        }
      }
    }
    console.log(
      `Chromium ${browser.version()}, ${slowdown}× slower, ${cpus()[0]?.model ?? "an unknown processor"}, the median of ${rounds} rounds; the load average ${load.toFixed(1)} before, ${(loadavg()[0] as number).toFixed(1)} after, of ${cpus().length} processors\n`,
    );
    console.log(table([...measured.values()].map(combine)));
  } finally {
    await browser.close();
  }
}

if (import.meta.main) {
  const rounds = Number(process.argv[2] ?? "3");
  const slowdown = Number(process.argv[3] ?? String(SLOWDOWN));
  if (!Number.isSafeInteger(rounds) || rounds < 1 || !(slowdown >= 1)) {
    throw new RangeError("usage: node scripts/frame-time.ts [rounds] [slowdown] [words]");
  }
  await main(rounds, slowdown, process.argv[4] ?? "");
}
