// A measurement run by hand, not by CI: the frames of a fold of the sheet of 4 × 4 with A1 painted,
// on the table in the dark theme, as the widget's canvas draws them and as the prototype's does,
// docs/draft/widgets-prototype.html, in Chromium, pixel by pixel:
//
//   node scripts/compare-prototype.ts <folder>
//
// From the repository's root; just compare-prototype runs it. Each page runs by Playwright's clock:
// the fold along v1, its smaller part laid over, starts in a frame of each, and the frames named in
// FRAMES are read by getImageData from both canvases, one size, a device pixel to a CSS pixel; the
// names of rows and columns are hidden in both, their colour made transparent, since the prototype
// asks for a font the network would bring and the widget takes the system's. A pixel differs where
// a channel, both laid over their stage, differs by more than THRESHOLD; the table of the share of
// such pixels in each frame is printed, and the folder gets each frame of both, the map of the
// pixels that differ and a collage of them all. The light theme is left out: there the widget's
// flap is lit apart from the prototype's on purpose, to read on the light stage.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { quiet, widgetFrame } from "../template/harness.ts";
import { HOST, hostPage, type Page, route, routeOrigins, WIDGETS } from "../template/host.ts";
import { bundle } from "./bundle.ts";

const root = fileURLToPath(new URL("../", import.meta.url));

/** The origin the prototype is served at by Playwright's routes; nothing there reaches the network. */
export const PROTOTYPE = "http://prototype.localhost";

/** The time both clocks start at, in milliseconds. */
const START = 1_000_000;

/** A frame of the fake clock, in milliseconds: it gives requestAnimationFrame every 16 ms. */
export const FRAME_MS = 16;

/** A channel differs by more than this, of 255, for its pixel to count as different. */
export const THRESHOLD = 32;

/** The share of pixels that may differ in a frame. */
export const LIMIT = 0.01;

/** The width of the host's iframe, and so of the widget's canvas, in CSS pixels; the canvas is 16:10. */
export const WIDTH = 800;

/**
 * The frames compared, each by the count of frames since the fold began: the flap in flight and
 * past upright, its first touch of the sheet, the paint coming on while it is pressed, the flap
 * opening and nearly flat, and the sheet at rest once the paint is on.
 */
export const FRAMES = [
  { name: "flight", frame: 8 },
  { name: "upright", frame: 12 },
  { name: "touch", frame: 21 },
  { name: "paint", frame: 56 },
  { name: "opening", frame: 84 },
  { name: "open", frame: 92 },
  { name: "rest", frame: 200 },
] as const;

/** The scene: the prototype's first task, A1 painted on a sheet of 4 × 4, every cell the goal. */
export function scene(): unknown {
  const file = join(root, "kinds/cells/vectors/fold-4x4-a1.json");
  return (JSON.parse(readFileSync(file, "utf8")) as { scene: unknown }).scene;
}

/** A canvas as read: its size, its pixels as getImageData gives them, and the stage under it. */
export interface Shot {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;
  /** The colour of the stage the canvas lies on, "#rrggbb". */
  readonly stage: string;
  /** The canvas as a PNG, a data URL. */
  readonly png: string;
}

/** A colour written "#rrggbb" or "#rgb", as its three channels. */
export function channels(colour: string): readonly [number, number, number] {
  const match = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(colour.trim());
  if (match === null) throw new Error(`not a colour written #rrggbb: ${colour}`);
  const digits = match[1] as string;
  const n = Number.parseInt(digits.length === 3 ? digits.replace(/./g, "$&$&") : digits, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** What two frames differ by: the pixels that differ, their share and a map of them. */
export interface Difference {
  /** The pixels that differ in a channel at all. */
  readonly any: number;
  readonly differing: number;
  readonly share: number;
  /** RGBA: a pixel that differs red, the others the widget's frame dimmed to grey. */
  readonly map: Uint8Array;
}

/**
 * The difference of two frames of one size, each pixel laid over its own stage first: a canvas's
 * pixel that is nearly transparent has channels that mean nothing alone.
 */
export function difference(a: Shot, b: Shot, threshold: number = THRESHOLD): Difference {
  if (a.width !== b.width || a.height !== b.height) {
    throw new Error(`the frames differ in size: ${a.width}×${a.height}, ${b.width}×${b.height}`);
  }
  const under = [channels(a.stage), channels(b.stage)] as const;
  const map = new Uint8Array(a.width * a.height * 4);
  let differing = 0;
  let any = 0;
  for (let p = 0; p < a.width * a.height; p++) {
    const i = p * 4;
    let most = 0;
    let grey = 0;
    for (let c = 0; c < 3; c++) {
      const over = (shot: Shot, stage: readonly number[]) => {
        const alpha = (shot.data[i + 3] as number) / 255;
        return (shot.data[i + c] as number) * alpha + (stage[c] as number) * (1 - alpha);
      };
      const x = over(a, under[0]);
      const y = over(b, under[1]);
      most = Math.max(most, Math.abs(Math.round(x) - Math.round(y)));
      grey += y / 3;
    }
    if (most > 0) any += 1;
    if (most > threshold) {
      differing += 1;
      map.set([255, 0, 0, 255], i);
    } else {
      const dim = Math.round(grey * 0.35);
      map.set([dim, dim, dim, 255], i);
    }
  }
  return { any, differing, share: differing / (a.width * a.height), map };
}

/** The table of the measurement: each frame, its pixels that differ, their share, and whether it passes. */
export function table(
  rows: readonly {
    readonly name: string;
    readonly frame: number;
    readonly difference: Difference;
  }[],
): string {
  const lines = [
    `| Frame | Since the fold began, ms | Pixels that differ at all | Pixels that differ by more than ${THRESHOLD}/255 | Their share | Within ${LIMIT * 100}% |`,
    "|---|---|---|---|---|---|",
  ];
  for (const { name, frame, difference } of rows) {
    lines.push(
      `| ${name} | ${frame * FRAME_MS} | ${difference.any.toLocaleString("en-US")} | ${difference.differing.toLocaleString("en-US")} | ${(difference.share * 100).toFixed(2)}% | ${difference.share <= LIMIT ? "yes" : "no"} |`,
    );
  }
  return lines.join("\n");
}

type Tab = import("playwright").Page;
type Target = Pick<Tab, "evaluate">;

// What a function Playwright runs in a page reaches there: no type of the DOM stands in this program.
type Canvas = {
  width: number;
  height: number;
  getContext(kind: "2d"): {
    fillStyle: string;
    font: string;
    getImageData(x: number, y: number, w: number, h: number): { data: Uint8ClampedArray };
    createImageData(w: number, h: number): { data: Uint8ClampedArray };
    putImageData(image: unknown, x: number, y: number): void;
    fillRect(x: number, y: number, w: number, h: number): void;
    fillText(text: string, x: number, y: number): void;
    drawImage(image: unknown, x: number, y: number): void;
  };
  toDataURL(type: string): string;
};
type Window = {
  document: {
    querySelector(selector: string): Canvas & {
      click(): void;
      getBoundingClientRect(): { width: number; height: number };
      scrollIntoView(options: unknown): void;
      style: { setProperty(name: string, value: string): void };
    };
    documentElement: {
      dataset: Record<string, string>;
      style: { setProperty(name: string, value: string): void };
    };
  };
  getComputedStyle(element: unknown): { getPropertyValue(name: string): string };
  requestAnimationFrame(callback: () => void): number;
  btoa(text: string): string;
  NTFold?: { show: { folds(lines: readonly string[]): void } };
  foldBegan?: number;
};

// The canvas of a page as read: its pixels, by getImageData, and its stage.
async function shoot(target: Target, selector: string): Promise<Shot> {
  const read = await target.evaluate((selector) => {
    const page = globalThis as unknown as Window;
    const canvas = page.document.querySelector(selector);
    const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    let text = "";
    for (let i = 0; i < data.length; i += 0x8000) {
      text += String.fromCharCode(...data.subarray(i, i + 0x8000));
    }
    const stage = page
      .getComputedStyle(page.document.documentElement)
      .getPropertyValue("--stage")
      .trim();
    return {
      width: canvas.width,
      height: canvas.height,
      data: page.btoa(text),
      stage,
      png: canvas.toDataURL("image/png"),
    };
  }, selector);
  return { ...read, data: new Uint8Array(Buffer.from(read.data, "base64")) };
}

// Runs a page's clock to each frame named, from the frame the fold began in, and reads its canvas
// in the middle of each.
async function frames(tab: Tab, target: Target, selector: string): Promise<Shot[]> {
  // The fold begins in the next frame, at most one frame ahead.
  await tab.clock.runFor(FRAME_MS);
  const began = await target.evaluate(() => (globalThis as unknown as Window).foldBegan);
  if (began === undefined) throw new Error(`the fold of ${selector} did not begin`);
  let now = await tab.evaluate(() => Date.now());
  const shots: Shot[] = [];
  for (const { frame } of FRAMES) {
    const at = began + frame * FRAME_MS + FRAME_MS / 2;
    await tab.clock.runFor(at - now);
    now = at;
    shots.push(await shoot(target, selector));
  }
  return shots;
}

// The widget's frames, opened by the test host in the dark theme with its motion, on the table.
async function widget(browser: import("playwright").Browser): Promise<Shot[]> {
  const built = await bundle("cells");
  const context = await browser.newContext({
    viewport: { width: WIDTH + 200, height: 900 },
    deviceScaleFactor: 1,
    colorScheme: "dark",
  });
  await route(
    context,
    hostPage({ kind: "cells", widgets: WIDGETS, scenes: [], form: false, width: WIDTH }),
    built,
  );
  const tab = await context.newPage();
  await tab.clock.install({ time: START });
  await tab.goto(`${HOST}/`);
  await tab.evaluate((params) => (globalThis as unknown as Page).host.open(params), {
    scene: scene(),
    mode: "child",
    seed: "0",
    language: "en",
    theme: "dark",
    reduced_motion: false,
  });
  await quiet(tab);
  const frame = await widgetFrame(tab);
  if ((await frame.locator("canvas").getAttribute("data-view")) !== "table") {
    throw new Error("the widget does not show the sheet on the table");
  }
  // The names hidden; settings read the look's tokens anew.
  await frame.evaluate(() =>
    (globalThis as unknown as Window).document.documentElement.style.setProperty(
      "--muted",
      "transparent",
    ),
  );
  await tab.evaluate(() =>
    (globalThis as unknown as Page).host.notify("settings", { theme: "dark", language: "en" }),
  );
  await quiet(tab);
  await tab.clock.pauseAt(await tab.evaluate(() => Date.now() + 1000));
  await tab.clock.runFor(3000);
  // The tab's button pressed in a frame, as a key would press it, which neither focuses it nor
  // leaves a pointer over its tab.
  await frame.evaluate(() => {
    const page = globalThis as unknown as Window;
    page.requestAnimationFrame(() => {
      page.foldBegan = Date.now();
      page.document.querySelector('button.tab-button[data-line="v1"]').click();
    });
  });
  return frames(tab, frame, "canvas");
}

// The prototype's frames: its page with every request but its own refused, its fourth widget's
// canvas laid at the size of the widget's, in the dark theme, its first task.
async function prototype(
  browser: import("playwright").Browser,
  size: { readonly width: number; readonly height: number },
): Promise<Shot[]> {
  const html = readFileSync(join(root, "docs/draft/widgets-prototype.html"), "utf8");
  const context = await browser.newContext({
    viewport: { width: 1600, height: 1000 },
    deviceScaleFactor: 1,
    colorScheme: "dark",
  });
  await routeOrigins(context, (origin, path) =>
    origin === PROTOTYPE && path === "/"
      ? { status: 200, headers: { "content-type": "text/html; charset=utf-8" }, body: html }
      : undefined,
  );
  const tab = await context.newPage();
  await tab.clock.install({ time: START });
  await tab.goto(`${PROTOTYPE}/`);
  await tab.evaluate((size) => {
    const page = globalThis as unknown as Window;
    const html = page.document.documentElement;
    html.dataset.theme = "dark";
    html.style.setProperty("--muted", "transparent");
    const canvas = page.document.querySelector("#fCanvas");
    canvas.style.setProperty("width", `${size.width}px`);
    canvas.style.setProperty("height", `${size.height}px`);
    canvas.style.setProperty("max-width", "none");
    canvas.style.setProperty("aspect-ratio", "auto");
    // The prototype draws its sheet only while the canvas is in view.
    canvas.scrollIntoView({ block: "center" });
  }, size);
  // Real time, for the observer of the canvas in view to report, which the fake clock does not run.
  await tab.waitForTimeout(500);
  await tab.clock.pauseAt(await tab.evaluate(() => Date.now() + 1000));
  await tab.clock.runFor(3000);
  await tab.evaluate(() => {
    const page = globalThis as unknown as Window;
    page.requestAnimationFrame(() => {
      page.foldBegan = Date.now();
      page.NTFold?.show.folds(["v1"]);
    });
  });
  return frames(tab, tab, "#fCanvas");
}

// The maps of what differs as PNGs, and the collage: a row for each frame, the prototype's, the
// widget's and the map side by side, under their names.
async function images(
  browser: import("playwright").Browser,
  rows: readonly {
    readonly name: string;
    readonly ours: Shot;
    readonly theirs: Shot;
    readonly difference: Difference;
  }[],
): Promise<{ readonly maps: string[]; readonly collage: string }> {
  const tab = await browser.newPage({ deviceScaleFactor: 1 });
  try {
    const { width, height } = rows[0]?.ours ?? { width: 0, height: 0 };
    return await tab.evaluate(
      async ({ rows, width, height, threshold }) => {
        const page = globalThis as unknown as {
          document: { createElement(name: string): Record<string, unknown> };
          atob(text: string): string;
        };
        const canvas = (w: number, h: number) => {
          const made = page.document.createElement("canvas") as unknown as Canvas;
          made.width = w;
          made.height = h;
          return made;
        };
        const load = (src: string) =>
          new Promise<unknown>((resolve, reject) => {
            const image = page.document.createElement("img");
            image.onload = () => resolve(image);
            image.onerror = reject;
            image.src = src;
          });
        const maps = rows.map(({ map }) => {
          const made = canvas(width, height);
          const pen = made.getContext("2d");
          const image = pen.createImageData(width, height);
          const bytes = page.atob(map);
          for (let i = 0; i < bytes.length; i++) image.data[i] = bytes.charCodeAt(i);
          pen.putImageData(image, 0, 0);
          return made.toDataURL("image/png");
        });
        const head = 28;
        const collage = canvas(width * 3, (height + head) * rows.length);
        const pen = collage.getContext("2d");
        pen.fillStyle = "#1c2420";
        pen.fillRect(0, 0, collage.width, collage.height);
        pen.font = "16px sans-serif";
        pen.fillStyle = "#e7ece9";
        for (const [n, row] of rows.entries()) {
          const y = n * (height + head);
          const columns = [
            ["prototype", row.theirs],
            ["widget", row.ours],
            [`differs by more than ${threshold}/255: ${row.share}`, maps[n] as string],
          ] as const;
          for (const [k, [title, src]] of columns.entries()) {
            pen.fillText(`${row.name} — ${title}`, k * width + 8, y + 20);
            pen.drawImage(await load(src), k * width, y + head);
          }
        }
        return { maps, collage: collage.toDataURL("image/png") };
      },
      {
        rows: rows.map((row) => ({
          name: row.name,
          theirs: row.theirs.png,
          ours: row.ours.png,
          map: Buffer.from(row.difference.map).toString("base64"),
          share: `${(row.difference.share * 100).toFixed(2)}%`,
        })),
        width,
        height,
        threshold: THRESHOLD,
      },
    );
  } finally {
    await tab.close();
  }
}

const png = (url: string) => Buffer.from(url.replace(/^data:image\/png;base64,/, ""), "base64");

async function main(folder: string): Promise<void> {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  try {
    const ours = await widget(browser);
    const first = ours[0] as Shot;
    if (first.width < 640 || first.height < 400) {
      throw new Error(`the widget's canvas is ${first.width}×${first.height}, under 640×400`);
    }
    const theirs = await prototype(browser, { width: first.width, height: first.height });
    const rows = FRAMES.map(({ name, frame }, n) => ({
      name,
      frame,
      ours: ours[n] as Shot,
      theirs: theirs[n] as Shot,
      difference: difference(theirs[n] as Shot, ours[n] as Shot),
    }));
    mkdirSync(folder, { recursive: true });
    const { maps, collage } = await images(browser, rows);
    rows.forEach((row, n) => {
      writeFileSync(join(folder, `${n + 1}-${row.name}-prototype.png`), png(row.theirs.png));
      writeFileSync(join(folder, `${n + 1}-${row.name}-widget.png`), png(row.ours.png));
      writeFileSync(join(folder, `${n + 1}-${row.name}-difference.png`), png(maps[n] as string));
    });
    writeFileSync(join(folder, "collage.png"), png(collage));
    console.log(
      `Chromium ${browser.version()}, the canvases ${first.width}×${first.height}, a pixel differing by more than ${THRESHOLD}/255 in a channel\n`,
    );
    console.log(table(rows));
    console.log(`\nThe frames, the maps and collage.png in ${folder}`);
    if (rows.some((row) => row.difference.share > LIMIT)) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

if (import.meta.main) {
  const folder = process.argv[2];
  if (folder === undefined) throw new Error("usage: node scripts/compare-prototype.ts <folder>");
  await main(folder);
}
