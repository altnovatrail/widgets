// What the engines' tests of cards share: the scene vectors with a start, a tap made by touch on
// the part the widget reports, and the plays of the vectors, split into shares. Vitest splits a
// run only by file, and its workers run files at once, so each share is a file of its own,
// `vectors-<n>.engines.test.ts`, whose browsers play while the others' do. Opening a scene, the
// waits on its states and the dealing of the vectors by weight are those of cells' plays, which no
// kind's drawing changes. The panel has no motion, so each vector is played once, at once.
import { readdirSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";
import { canonicalKey } from "../../cores/key.ts";
import type { Json } from "../../cores/kind.ts";
import { type Bundle, bundle } from "../../scripts/bundle.ts";
import {
  conformance,
  engines,
  launch,
  parts as partsOf,
  quiet,
  type TestHost,
} from "../../template/harness.ts";
import { click, deal, open, stateAt, type Tab } from "../cells/play.engines.ts";
import { SAMPLE } from "./sample.ts";

type Step = { move: { choose: string }; state?: Json; refused?: string };
export type Vector = { scene: unknown; seed: string; start?: unknown; sequences: Step[][] };

const folder = new URL("../../kinds/cards/vectors/", import.meta.url);

/** The scene vectors of cards with a start, which a learner plays, by their files' names. */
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

/** A tap as the learner makes it: on the card or the option it chooses, where the widget reports it. */
export async function touch(page: Tab, move: Step["move"]): Promise<void> {
  return click(page, (await partsOf(page)).get(move.choose));
}

/**
 * How long a vector's plays take, as a count: its moves, each waited on, an opening for each
 * sequence, and the first opening, which lays the scene as given.
 */
export function weight(vector: Pick<Vector, "sequences">): number {
  const moves = vector.sequences.flat().filter((step) => step.state !== undefined).length;
  return moves + vector.sequences.length + 1;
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
 * Each vector's scene is opened as given, then its taps are played by touch and each state held
 * to the vector's: in Chromium every
 * vector, in WebKit and Firefox the sample `SAMPLE`. Gives how many vectors the share plays in
 * Chromium, which its file holds above none.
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
    built = await bundle("cards");
  }, 60_000);

  describe.each(engines())(
    `the vectors of cards, share ${share + 1} of ${files.length}, in %s`,
    (engine) => {
      let host: TestHost;

      beforeAll(async () => {
        host = await launch(engine, built);
      }, 60_000);

      afterAll(async () => {
        await host?.browser.close();
      });

      afterEach(async () => {
        expect(await conformance(host.tab, "cards")).toEqual([]);
      });

      for (const { file, vector } of mine(engine === "chromium" ? vectors : sampled)) {
        test(`plays ${file}'s taps by touch and reports its states`, async () => {
          const { tab } = host;
          await open(tab, vector.scene, { seed: vector.seed });
          for (const sequence of vector.sequences) {
            await open(tab, vector.scene, { seed: vector.seed });
            let version = 0;
            for (const step of sequence) {
              if (step.state === undefined) continue;
              const made = `${file}: ${JSON.stringify(step.move)}`;
              await touch(tab, step.move);
              version += 1;
              const state = await stateAt(tab, version, made);
              await quiet(tab);
              expect(canonicalKey(state), made).toBe(canonicalKey(step.state));
            }
          }
        }, 120_000);
      }
    },
  );
  return mine(vectors).length;
}
