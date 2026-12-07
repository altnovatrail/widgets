// What the engines' tests of bars share: the scene vectors with a start that the panel draws, a
// move made by touch on the parts the widget reports — things added or heads grown a tap each —,
// and the plays of the vectors, split into shares, as every kind's are in `drawing/play.engines.ts`:
// each vector played at once with reduced motion, and the sample again with its motion.

import type { Move } from "../../kinds/bars/kind.ts";
import { parts as partsOf } from "../../template/harness.ts";
import type { Page } from "../../template/host.ts";
import {
  click,
  namedIn,
  type Played,
  POLL,
  playable,
  stillPlays,
  type Tab,
} from "../play.engines.ts";
import { movedParts } from "./gesture.ts";
import { CELL_MS } from "./motion.ts";
import { isDrawn, SAMPLE } from "./sample.ts";

export type Vector = Played<unknown, Move>;

/** The scene vectors of bars with a start whose scene the panel draws, by their files' names. */
export const vectors = playable<Vector>(
  new URL("../../kinds/bars/vectors/", import.meta.url),
).filter(({ vector }) => isDrawn(vector));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/** How many taps a move is made by: a tap for each thing added or head grown, a choice one. */
export const taps = (move: Move): number => {
  if ("add" in move) return move.add.count;
  if ("grow" in move) return move.grow.count;
  return 1;
};

/** The version of the widget's last reported parts; -1 before any. */
const partsVersion = (page: Tab): Promise<number> =>
  page.evaluate(() => {
    const parts = (globalThis as unknown as Page).host.messages.filter((m) => m.method === "parts");
    return (parts.at(-1)?.params?.version as number | undefined) ?? -1;
  });

/**
 * A move as the learner makes it: a tap on its button or its option, once for each thing. A thing
 * added past its group's room moves what lies under it, the group's own button among them, so
 * each tap after the first waits for the parts of the state the tap before played and lands where
 * they stand; the widget reports them at once, before any motion of the bar ends.
 */
export async function touch(page: Tab, vector: Vector, move: Move): Promise<void> {
  const [id] = movedParts({ move });
  if (id === undefined) throw new Error(`no tap makes ${JSON.stringify(move)}`);
  for (let i = 0; i < taps(move); i++) {
    const before = await partsVersion(page);
    const part = (await partsOf(page)).get(id);
    if (part === undefined)
      throw new Error(`${JSON.stringify(vector.scene).slice(0, 80)}: no part ${id}`);
    await click(page, part);
    if (i + 1 < taps(move)) {
      await page.waitForFunction(
        (v) =>
          (globalThis as unknown as Page).host.messages.some(
            (m) => m.method === "parts" && (m.params?.version as number) > v,
          ),
        before,
        POLL,
      );
    }
  }
}

/**
 * The plays of the panel: how long a vector's plays take, as a count; the files of the shares,
 * `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share of the scene
 * vectors, in Chromium every vector the panel draws, in WebKit and Firefox the sample `SAMPLE`, and
 * the sample again with its motion in every engine, the clock run past a thing's cells filling
 * after each tap.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "bars",
  vectors,
  sample: SAMPLE,
  touch,
  taps,
  run: 2 * 4 * CELL_MS,
});
