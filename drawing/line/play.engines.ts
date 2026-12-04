// What the engines' tests of line share: the scene vectors with a start, a move of the kind made by
// touch on the parts the widget reports, and the plays of the vectors, split into shares. Vitest
// splits a run only by file, and its workers run files at once, so each share is a file of its own,
// `vectors-<n>.engines.test.ts`, whose browsers play while the others' do. Opening a scene, the
// waits on its states and the dealing of the vectors by weight are those of cells' plays, which no
// kind's drawing changes.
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
  type TestHost,
} from "../../template/harness.ts";
import type { Page } from "../../template/host.ts";
import {
  centre,
  click,
  deal,
  open,
  POLL,
  stateAt,
  stood,
  type Tab,
} from "../cells/play.engines.ts";
import { SAMPLE } from "./sample.ts";

type Step = { move: Record<string, unknown>; state?: Json; refused?: string };
export type Vector = {
  scene: { line: { vertical?: boolean; closed?: boolean }; operations: Record<string, unknown> };
  seed: string;
  start?: unknown;
  sequences: Step[][];
};

const folder = new URL("../../kinds/line/vectors/", import.meta.url);

/** The scene vectors of line with a start, which a learner plays, by their files' names. */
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

/**
 * A stroke across the line at a place, as a saw cuts, through the place's box the widget reports:
 * a row's down through it, an upright line's across, a ring's out from its middle through it.
 */
export async function stroke(
  page: Tab,
  scene: Vector["scene"],
  box: Box | undefined,
  at: ReadonlyMap<string, Box>,
): Promise<void> {
  if (box === undefined) throw new Error("the widget reports no such place");
  let from: { x: number; y: number };
  let to: { x: number; y: number };
  const c = centre(box);
  if (scene.line.closed === true) {
    const places = [...at.entries()]
      .filter(([id]) => /^[0-9]+$/.test(id))
      .map(([, b]) => centre(b));
    const middle = {
      x: places.reduce((s, p) => s + p.x, 0) / places.length,
      y: places.reduce((s, p) => s + p.y, 0) / places.length,
    };
    const length = Math.hypot(c.x - middle.x, c.y - middle.y);
    const out = { x: (c.x - middle.x) / length, y: (c.y - middle.y) / length };
    from = { x: c.x - out.x * 20, y: c.y - out.y * 20 };
    to = { x: c.x + out.x * 20, y: c.y + out.y * 20 };
  } else if (scene.line.vertical === true) {
    from = { x: box.x + 2, y: c.y };
    to = { x: box.x + box.width - 2, y: c.y };
  } else {
    from = { x: c.x, y: box.y + 4 };
    to = { x: c.x, y: box.y + box.height - 2 };
  }
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
}

/**
 * A move of the kind as the learner makes it on the widget: a place tapped for a post, or for a cut
 * where the scene has no posts to put, else a stroke across the line there; a jump's button
 * pressed.
 */
export async function touch(page: Tab, scene: Vector["scene"], move: Step["move"]): Promise<void> {
  const at = await partsOf(page);
  const [op] = Object.keys(move) as [string];
  const inner = move[op];
  if (op === "jump") return click(page, at.get(inner as string));
  const place = String((inner as { at: number }).at);
  if (op === "cut" && Object.hasOwn(scene.operations, "post")) {
    return stroke(page, scene, at.get(place), at);
  }
  return click(page, at.get(place));
}

/** Opens a scene with its motion on a page with the clock, paused once the widget is ready. */
export async function openPaused(page: Tab, scene: unknown, seed = "0"): Promise<void> {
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
  // A jump of the clock fires a frame once: the frames that follow it run by runFor.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.clock.runFor(2000);
  await stood(page);
}

/** How long a vector's plays take, as a count: its moves, each waited on, and an opening for each sequence. */
export function weight(vector: Pick<Vector, "sequences">): number {
  const moves = vector.sequences.flat().filter((step) => step.state !== undefined).length;
  return moves + vector.sequences.length;
}

/** The files of the shares,`vectors-<n>.engines.test.ts` beside this module, in order. */
export function shares(): string[] {
  return readdirSync(new URL(".", import.meta.url))
    .filter((file) => /^vectors-[0-9]+\.engines\.test\.ts$/.test(file))
    .sort((a, b) => Number(a.split(/[-.]/)[1]) - Number(b.split(/[-.]/)[1]));
}

/**
 * The plays of a share of the scene vectors, the share of the file at `url` among the files of the
 * shares, dealt by weight, so a new vector goes to a share with no change here.
 *
 * Each vector's moves are played by touch with reduced motion and each state held to the vector's:
 * in Chromium every vector, in WebKit and Firefox the sample `SAMPLE`. The sample's vectors are
 * played again with their motion, run by Playwright's clock, in every engine. Gives how many
 * vectors the share plays in Chromium, which its file holds above none.
 */
export function playShare(url: string): number {
  const files = shares();
  const share = files.indexOf(basename(fileURLToPath(url)));
  if (share < 0) throw new Error(`${url} is no file of a share of the vectors`);
  const mine = (list: typeof vectors) =>
    deal(list, files.length, ({ vector }) => weight(vector))[share] ?? [];
  const sampled = vectors.filter(({ file }) => SAMPLE.includes(file));

  let built: Bundle;
  // Built beside the other files' browsers, under whose load it can pass a hook's ten seconds.
  beforeAll(async () => {
    built = await bundle("line");
  }, 60_000);

  describe.each(engines())(
    `the vectors of line, share ${share + 1} of ${files.length}, in %s`,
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
        expect(await conformance(host.tab, "line")).toEqual([]);
        expect(await conformance(clocked.tab, "line")).toEqual([]);
      });

      for (const { file, vector } of mine(engine === "chromium" ? vectors : sampled)) {
        test(`plays ${file}'s moves by touch and reports its states`, async () => {
          const { tab } = host;
          for (const sequence of vector.sequences) {
            await open(tab, vector.scene, { seed: vector.seed });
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
        }, 120_000);
      }

      for (const { file, vector } of mine(sampled)) {
        test(`plays ${file}'s moves with their motion`, async () => {
          const page = clocked.tab;
          for (const sequence of vector.sequences) {
            await openPaused(page, vector.scene, vector.seed);
            let version = 0;
            for (const step of sequence) {
              if (step.state === undefined) continue;
              const made = `${file}: ${JSON.stringify(step.move)}`;
              await touch(page, vector.scene, step.move);
              version += 1;
              const state = await stateAt(page, version, made, POLL);
              expect(canonicalKey(state), made).toBe(canonicalKey(step.state));
              await page.clock.runFor(1000);
              await stood(page);
            }
          }
        }, 120_000);
      }
    },
  );
  return mine(vectors).length;
}
