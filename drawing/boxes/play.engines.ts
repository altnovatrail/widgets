// What the engines' tests of boxes share: the scene vectors with a start, a move made by touch on
// the parts the widget reports — a ball out by a tap on its row, a draw of n balls, n rounds or n
// things by n taps on their button, things put into a box or taken out by a tap on its button, an
// option chosen by a tap on its pill —, and the plays of the vectors, split into shares,
// as every kind's are in `drawing/play.engines.ts`: each vector played at once with reduced
// motion; the panel has no motion of its own.

import type { AnyMove } from "../../kinds/boxes/modes.ts";
import { parts as partsOf } from "../../template/harness.ts";
import {
  byHandle,
  click,
  namedIn,
  type Played,
  playable,
  stillPlays,
  type Tab,
} from "../play.engines.ts";
import { movedParts, taps } from "./gesture.ts";
import { SAMPLE } from "./sample.ts";

export type Vector = Played<unknown, AnyMove>;

/** The scene vectors of boxes with a start, by their files' names. */
export const vectors = playable<Vector>(new URL("../../kinds/boxes/vectors/", import.meta.url));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/**
 * A move as the learner makes it: a tap on the row a ball comes out of, on the option it chooses,
 * or on a button once for each ball a draw takes, each round and each thing it lays. Nothing moves,
 * so each tap lands on the part where it stood. A number supposed, which a fork's option alone
 * plays, is the handle's call.
 */
export async function touch(page: Tab, vector: Vector, move: AnyMove): Promise<void> {
  if ("suppose" in move) {
    await byHandle(page, "suppose", move.suppose);
    return;
  }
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
