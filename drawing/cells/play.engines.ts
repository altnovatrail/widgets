// What the engines' tests of cells share: the scene vectors with a start, a move of the kind made
// by touch on the parts the widget reports, a scene opened and the waits on its states, with
// Playwright's clock and without it; and the plays of the vectors, split into shares. Vitest
// splits a run only by file, and its workers run files at once, so each share is a file of its own,
// `vectors-<n>.engines.test.ts`, whose browsers play while the others' do: the tests wait on the
// widget's frames rather than work, and a machine plays several shares in the time of one.
import { readdirSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { canonicalKey } from "../../cores/key.ts";
import type { Json } from "../../cores/kind.ts";
import { type Bundle, bundle } from "../../scripts/bundle.ts";
import {
  type Box,
  conformance,
  engines,
  launch,
  parts as partsOf,
  quiet,
  messages as sentBy,
  settled,
  type TestHost,
  widgetFrame,
} from "../../template/harness.ts";
import type { Page } from "../../template/host.ts";
import { SAMPLE } from "./sample.ts";
import { TAB, tabsShown, type Vec2 } from "./table.ts";

export type Tab = import("playwright").Page;
export type Part = { id: string; label: string; box: Box; changed: number };
export type Message = {
  method?: string;
  id?: number;
  params?: Record<string, unknown>;
  result?: Record<string, unknown>;
};
type Step = { move: Record<string, Record<string, unknown>>; state?: Json; refused?: string };
export type Vector = {
  scene: { sheet: unknown; operations: Record<string, unknown> };
  seed: string;
  start?: unknown;
  sequences: Step[][];
};

const folder = new URL("../../kinds/cells/vectors/", import.meta.url);

/** The scene vectors of cells with a start, which a learner plays, by their files' names. */
export const vectors = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .sort()
  .map((file) => ({
    file,
    vector: JSON.parse(readFileSync(new URL(file, folder), "utf8")) as Vector,
  }))
  .filter(({ vector }) => vector.start !== undefined);

/** The scene vector of a file. */
export const named = (file: string) => vectors.find((v) => v.file === file)?.vector as Vector;

/** The centre of a part's box; a part the widget does not report fails the test. */
export const centre = (box: Box | undefined) => {
  if (box === undefined) throw new Error("the widget reports no such part");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

/** Clicks the centre of a box. */
export async function click(page: Tab, box: Box | undefined): Promise<void> {
  const { x, y } = centre(box);
  await page.mouse.click(x, y);
}

/** Drags from the centre of one box to the centre of another. */
export async function drag(page: Tab, from: Box | undefined, to: Box | undefined): Promise<void> {
  const [a, b] = [centre(from), centre(to)];
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 8 });
  await page.mouse.up();
}

/** A drag through the boxes in turn, each from the one before to its centre. */
async function trace(page: Tab, boxes: readonly (Box | undefined)[]): Promise<void> {
  const [first, ...rest] = boxes.map(centre);
  if (first === undefined) return;
  await page.mouse.move(first.x, first.y);
  await page.mouse.down();
  for (const next of rest) await page.mouse.move(next.x, next.y, { steps: 8 });
  await page.mouse.up();
}

/**
 * A walk through every cell of a figure that never leaves it: from its first cell, on to a cell
 * beside the last that it has not passed, else back the way it came.
 */
function walk(cells: readonly string[]): string[] {
  const near = (a: string, b: string) =>
    Math.abs(a.charCodeAt(0) - b.charCodeAt(0)) +
      Math.abs(Number(a.slice(1)) - Number(b.slice(1))) ===
    1;
  const [start] = cells as [string];
  const route = [start];
  const back = [start];
  const passed = new Set(route);
  while (passed.size < cells.length) {
    const here = back[back.length - 1] as string;
    const next = cells.find((cell) => !passed.has(cell) && near(here, cell));
    if (next === undefined) back.pop();
    else {
      passed.add(next);
      back.push(next);
    }
    const now = back[back.length - 1];
    if (now === undefined) throw new Error(`the cells of a figure are not joined: ${cells}`);
    route.push(now);
  }
  return route;
}

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/**
 * The lines whose tabs the widget draws, by its own rule from the boxes of the lines' parts it
 * reports, which stand where each tab stands, drawn or left out: along each edge, the vertical
 * lines' and the horizontal ones'.
 */
export function drawnTabs(at: ReadonlyMap<string, Box>): Set<string> {
  const drawn = new Set<string>();
  for (const pattern of [/^v[0-9]+$/, /^h[0-9]+$/]) {
    const lines = [...at.keys()].filter((id) => pattern.test(id));
    const shown = tabsShown(
      lines.map((id) => {
        const { x, y } = centre(at.get(id));
        return [x, y] as Vec2;
      }),
      2 * TAB.radius + TAB.gap,
    );
    lines.forEach((id, i) => {
      if (shown[i]) drawn.add(id);
    });
  }
  return drawn;
}

/**
 * A move of the kind as the learner makes it on the widget: a drawn tab or a cell tapped, the cell
 * of a width's number to count the table out by it, a piece tapped and then its cell, a fold along a
 * line whose tab is left out dragged across the line in the sheet's middle row or column, or a fold
 * of paper dragged across its line there, from the cell beside the line on the side laid over to the
 * cell across it, or a cut dragged from a cell beside its side onto the cell across it, or a figure
 * laid by a drag through each of its cells, and lifted by a tap on one.
 */
export async function touch(page: Tab, scene: Vector["scene"], move: Step["move"]): Promise<void> {
  const at = await partsOf(page);
  const [op] = Object.keys(move) as [string];
  const inner = move[op] as Record<string, unknown>;
  const pieces = Object.keys(scene.operations).filter(
    (o) => !["fold", "paint", "paper"].includes(o),
  );
  const rows = [...at.keys()].filter((id) => /^[A-Z]1$/.test(id)).length;
  const cols = [...at.keys()].filter((id) => /^A[0-9]+$/.test(id)).length;
  const cell = (row: number, col: number) => at.get(`${letters[row]}${col + 1}`);
  if (op === "fold") {
    const line = inner.line as string;
    if (drawnTabs(at).has(line)) return click(page, at.get(line));
    // A line whose tab crowded tabs leave out: a drag across it in the middle row or column.
    const k = Number(line.slice(1));
    if (line.startsWith("v")) {
      const row = Math.floor(rows / 2);
      return drag(page, cell(row, k - 1), cell(row, k));
    }
    const col = Math.floor(cols / 2);
    return drag(page, cell(k - 1, col), cell(k, col));
  }
  if (op === "paint") return click(page, at.get(inner.cell as string));
  if (op === "cut") {
    // "v2:B" lies between B2 and B3, "h1:3" between A3 and B3.
    const [line, place] = (inner.side as string).split(":") as [string, string];
    const k = Number(line.slice(1));
    if (line.startsWith("v")) {
      const row = letters.indexOf(place);
      return drag(page, cell(row, k - 1), cell(row, k));
    }
    return drag(page, cell(k - 1, Number(place) - 1), cell(k, Number(place) - 1));
  }
  if (op === "polyomino") {
    const lift = inner.lift as { cell: string } | undefined;
    if (lift !== undefined) return click(page, at.get(lift.cell));
    const { cells } = inner.lay as { cells: string[] };
    return trace(
      page,
      walk(cells).map((name) => at.get(name)),
    );
  }
  if (op === "sieve") {
    // The cell that holds the width's number.
    const { cols, numbers } = scene.sheet as { cols: number; numbers: { first: number } };
    const index = (inner.by as number) - numbers.first;
    return click(page, at.get(`${letters[Math.floor(index / cols)]}${(index % cols) + 1}`));
  }
  if (op === "paper") {
    const punch = inner.punch as { cell: string } | undefined;
    if (punch !== undefined) return click(page, at.get(punch.cell));
    const fold = inner.fold as { line: string; lay: string };
    const k = Number(fold.line.slice(1));
    const [near, far] = fold.lay === "left" || fold.lay === "top" ? [k - 1, k] : [k, k - 1];
    if (fold.line.startsWith("v")) {
      const row = Math.floor(rows / 2);
      return drag(page, cell(row, near), cell(row, far));
    }
    const col = Math.floor(cols / 2);
    return drag(page, cell(near, col), cell(far, col));
  }
  if (pieces.length > 1 || Object.hasOwn(scene.operations, "paint")) await click(page, at.get(op));
  return click(page, at.get(inner.to as string));
}

/**
 * How a wait on a page with Playwright's clock polls: its frames stop while the clock is paused,
 * so a wait cannot poll by them.
 */
export const POLL = { polling: 50, timeout: 15_000 } as const;
const WAIT = { timeout: 15_000 } as const;

/**
 * Opens a scene in the test host's tab, with reduced motion, and waits until the widget is quiet.
 * Its motion on from the start, a scene is opened by `openMoving`.
 */
export async function open(
  tab: Tab,
  scene: unknown,
  options: Record<string, unknown> = {},
): Promise<Message> {
  if (options.reduced_motion === false)
    throw new Error("a scene with its motion opens by openMoving");
  const ready = (await tab.evaluate((params) => (globalThis as unknown as Page).host.open(params), {
    scene,
    mode: "grown_up",
    seed: "0",
    language: "en",
    theme: "light",
    reduced_motion: true,
    ...options,
  })) as Message;
  await quiet(tab);
  return ready;
}

/**
 * Opens a scene with reduced motion, at the eye's other place if turned, then turns its motion on
 * by the settings, and waits until the widget is quiet. With its motion on from the start, the
 * widget glides into its first framing after the host sizes it, a glide eased frame by frame, and
 * the eye takes half a second to the other place, each reporting nothing until it ends: under load
 * a wait on the widget's messages ends before them, and a touch made then lands where its part no
 * longer is. Motion that a test times is run by Playwright's clock, by `openPaused`.
 */
export async function openMoving(tab: Tab, scene: unknown, turned = false): Promise<void> {
  await open(tab, scene);
  if (turned) await other(tab);
  const before = (await sentBy(tab)).length;
  await tab.evaluate(() =>
    (globalThis as unknown as Page).host.notify("settings", { reduced_motion: false }),
  );
  // The shell reports the parts again after any settings.
  await tab.waitForFunction(
    (n) => (globalThis as unknown as Page).host.messages.length > n,
    before,
  );
  await quiet(tab);
}

/** The switch of the view in the widget's bar, which a scene the canvas draws alone shows. */
export const switcher = async (tab: Tab) => (await widgetFrame(tab)).locator("button.view");

/**
 * Sends the eye to the other place and waits for the parts: with reduced motion alone, which
 * lays the eye at once; with motion the first message after the switch may still be the opening's.
 */
export async function other(tab: Tab): Promise<void> {
  const before = (await sentBy(tab)).length;
  await (await switcher(tab)).click();
  await tab.waitForFunction(
    (n) => (globalThis as unknown as Page).host.messages.length > n,
    before,
  );
  await settled(tab);
  await quiet(tab);
}

/**
 * Waits for the widget's state at a version and gives it; what was made before it names a failure.
 * A page with the clock polls by `POLL`.
 */
export async function stateAt(
  tab: Tab,
  version: number,
  made = "",
  wait: { readonly polling?: number; readonly timeout: number } = WAIT,
): Promise<Json> {
  await tab
    .waitForFunction(
      (v) =>
        (globalThis as unknown as Page).host.messages.some(
          (m) => m.method === "state" && m.params?.version === v,
        ),
      version,
      wait,
    )
    .catch(async (error: unknown) => {
      const last = (await sentBy(tab)).slice(-4);
      throw new Error(`no state at version ${version} after ${made}: ${JSON.stringify(last)}`, {
        cause: error,
      });
    });
  const sent = (await sentBy(tab)) as Message[];
  return sent.find((m) => m.method === "state" && m.params?.version === version)?.params
    ?.state as Json;
}

/** Waits on a page with the clock until the widget's last parts stand still. */
export async function stood(page: Tab): Promise<void> {
  await page.waitForFunction(
    () => {
      const { host } = globalThis as unknown as Page;
      const last = host.messages
        .filter((m) => m.method === "parts" || Array.isArray(m.result?.parts))
        .at(-1);
      return last !== undefined && last.params?.moving !== true;
    },
    undefined,
    POLL,
  );
}

/**
 * Opens a scene with its motion on a page with the clock, at the eye's other place if turned, the
 * clock paused once the widget is ready and has its size.
 */
export async function openPaused(
  page: Tab,
  scene: unknown,
  turned = false,
  seed = "0",
): Promise<void> {
  await page.clock.resume();
  await page.evaluate((params) => (globalThis as unknown as Page).host.open(params), {
    scene,
    mode: "grown_up",
    seed,
    language: "en",
    theme: "light",
    reduced_motion: false,
  });
  await quiet(page);
  if (turned) {
    await (await widgetFrame(page)).locator("button.view").click();
    await page.clock.runFor(2000);
    await quiet(page);
  }
  // A jump of the clock fires a frame once: the frames that follow it run by runFor.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.clock.runFor(2000);
  await stood(page);
}

/** The files of the shares, `vectors-<n>.engines.test.ts` beside this module, in order. */
export function shares(): string[] {
  return readdirSync(new URL(".", import.meta.url))
    .filter((file) => /^vectors-[0-9]+\.engines\.test\.ts$/.test(file))
    .sort((a, b) => Number(a.split(/[-.]/)[1]) - Number(b.split(/[-.]/)[1]));
}

/**
 * Deals the vectors among a count of shares, near equal in weight: the heaviest first, each to the
 * share that weighs least so far, the first such share where several do; a tie of weights goes by
 * the file's name. Gives each share's vectors in the list's order.
 */
export function deal<T extends { readonly file: string }>(
  list: readonly T[],
  count: number,
  weight: (item: T) => number,
): T[][] {
  const loads = Array.from({ length: count }, () => 0);
  const owner = new Map<T, number>();
  const heaviest = [...list].sort(
    (a, b) => weight(b) - weight(a) || (a.file < b.file ? -1 : a.file > b.file ? 1 : 0),
  );
  for (const item of heaviest) {
    const share = loads.indexOf(Math.min(...loads));
    owner.set(item, share);
    loads[share] = (loads[share] as number) + weight(item);
  }
  return loads.map((_, share) => list.filter((item) => owner.get(item) === share));
}

/**
 * How long a vector's plays take, as a count: its moves, each waited on, and an opening for each
 * of its sequences, which waits as long; played from both places, twice that.
 */
export function weightOf(vector: Vector, places: number): number {
  const moves = vector.sequences.flat().filter((step) => step.state !== undefined).length;
  return (moves + vector.sequences.length) * places;
}

/**
 * The plays of a share of the scene vectors, the share of the file at `url` among the files of the
 * shares, as `deal` gives them out by `weightOf`, so a new vector goes to a share with no change
 * here, and shares take near equal time.
 *
 * Each vector's moves are played by touch with reduced motion and each state held to the vector's:
 * in Chromium every vector, from the eye's first place, and those of the sample `SAMPLE` from the
 * other place too; in WebKit and Firefox the sample from both places. The sample's vectors are
 * played again with their motion, run by Playwright's clock, from both places, in every engine: a
 * vector's states are the same either way, and the motion's own path — the spring's frames, the
 * parts while they move — the sample draws on each thing any vector draws. Gives how many vectors
 * the share plays in Chromium, which its file holds above none.
 */
export function playShare(url: string): number {
  const files = shares();
  const share = files.indexOf(basename(fileURLToPath(url)));
  if (share < 0) throw new Error(`${url} is no file of a share of the vectors`);
  const places = (file: string) => (SAMPLE.includes(file) ? [false, true] : [false]);
  const mine = (list: typeof vectors, plays: (file: string) => number) =>
    deal(list, files.length, ({ file, vector }) => weightOf(vector, plays(file)))[share] ?? [];
  const sampled = vectors.filter(({ file }) => SAMPLE.includes(file));

  let built: Bundle;
  // Built beside the other files' browsers, under whose load it can pass a hook's ten seconds.
  beforeAll(async () => {
    built = await bundle("cells");
  }, 60_000);

  describe.each(engines())(
    `the vectors of cells, share ${share + 1} of ${files.length}, in %s`,
    (engine) => {
      let host: TestHost;
      // A browser of its own, since the clock once installed stays for the page's life.
      let clocked: TestHost;

      beforeAll(async () => {
        host = await launch(engine, built);
        clocked = await launch(engine, built);
        await clocked.tab.clock.install({ time: 1_000_000 });
      }, 60_000);

      afterAll(async () => {
        await host?.browser.close();
        await clocked?.browser.close();
      });

      afterEach(async () => {
        expect(await conformance(host.tab, "cells")).toEqual([]);
        expect(await conformance(clocked.tab, "cells")).toEqual([]);
      });

      // A test of its own for each vector, so that the time allowed holds for one vector, not for
      // all of them, whose count grows with every operation.
      for (const { file, vector } of mine(
        engine === "chromium" ? vectors : sampled,
        (f) => places(f).length,
      )) {
        const at = places(file);
        test(`plays ${file}'s moves by touch, from ${at.length === 2 ? "both places of the eye" : "the eye's first place"}, and reports its states`, async () => {
          const { tab } = host;
          for (const sequence of vector.sequences) {
            for (const turned of at) {
              await open(tab, vector.scene, { seed: vector.seed });
              expect(await (await switcher(tab)).isVisible(), file).toBe(true);
              if (turned) await other(tab);
              let version = 0;
              for (const step of sequence) {
                if (step.state === undefined) continue;
                const made = `${file}: ${JSON.stringify(step.move)}`;
                await touch(tab, vector.scene, step.move);
                version += 1;
                const state = await stateAt(tab, version, made);
                await quiet(tab);
                expect(canonicalKey(state), made).toBe(canonicalKey(step.state));
              }
            }
          }
        }, 120_000);
      }

      for (const { file, vector } of mine(sampled, () => 2)) {
        test(`plays ${file}'s moves with their motion, from both places of the eye`, async () => {
          const page = clocked.tab;
          for (const sequence of vector.sequences) {
            for (const turned of [false, true]) {
              await openPaused(page, vector.scene, turned, vector.seed);
              let version = 0;
              for (const step of sequence) {
                if (step.state === undefined) continue;
                const made = `${file}: ${JSON.stringify(step.move)}`;
                await touch(page, vector.scene, step.move);
                version += 1;
                const state = await stateAt(page, version, made, POLL);
                expect(canonicalKey(state), made).toBe(canonicalKey(step.state));
                await page.clock.runFor(4000);
                await stood(page);
              }
            }
          }
        }, 120_000);
      }
    },
  );
  return mine(vectors, (file) => places(file).length).length;
}
