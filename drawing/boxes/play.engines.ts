// What the engines' tests of boxes share: the scene vectors with a start, a move made by touch on
// the parts the widget reports — a ball out by a tap on its row, a draw of n balls by n taps on the
// button, an option chosen by a tap on its pill —, and the plays of the vectors, split into shares,
// as every kind's are in `drawing/play.engines.ts`: each vector played at once with reduced
// motion; the panel has no motion of its own.

import type { Move } from "../../kinds/boxes/kind.ts";
import { parts as partsOf } from "../../template/harness.ts";
import { click, namedIn, type Played, playable, stillPlays, type Tab } from "../play.engines.ts";
import { movedParts, taps } from "./gesture.ts";
import { SAMPLE } from "./sample.ts";

export type Vector = Played<unknown, Move>;

/** The scene vectors of boxes with a start, by their files' names. */
export const vectors = playable<Vector>(new URL("../../kinds/boxes/vectors/", import.meta.url));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/**
 * A move as the learner makes it: a tap on the row a ball comes out of, on the option it chooses,
 * or on the button once for each ball a draw takes. Nothing moves, so each tap lands on the part
 * where it stood.
 */
export async function touch(page: Tab, vector: Vector, move: Move): Promise<void> {
  const [id] = movedParts({ move });
  for (let i = 0; i < taps(move); i++) {
    const part = (await partsOf(page)).get(id ?? "");
    if (part === undefined)
      throw new Error(`${JSON.stringify(vector.scene).slice(0, 80)}: no part ${id}`);
    await click(page, part);
  }
}

/**
 * The plays of the panel: how long a vector's plays take, as a count; the files of the shares,
 * `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share of the scene
 * vectors, in Chromium every one, in WebKit and Firefox the sample `SAMPLE`.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "boxes",
  vectors,
  sample: SAMPLE,
  touch,
  taps,
});
