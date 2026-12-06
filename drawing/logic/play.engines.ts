// What the engines' tests of logic share: the scene vectors with a start whose moves a tap makes,
// a move made by touch on the parts the widget reports, and the plays of the vectors, split into
// shares, as every kind's are in `drawing/play.engines.ts`. The panel has no motion, so each vector
// is played once, at once.

import { boxPart } from "../../kinds/logic/scene.ts";
import { parts as partsOf } from "../../template/harness.ts";
import { click, namedIn, type Played, playable, stillPlays, type Tab } from "../play.engines.ts";
import { slotPart } from "./layout.ts";
import { isPlayed, SAMPLE } from "./sample.ts";

type Move = { choose: string } | { fill: { at: string; thing: string } };
export type Vector = Played<unknown, Move>;

/** The scene vectors of logic with a start that the panel plays by touch, by their files' names. */
export const vectors = playable<Vector>(
  new URL("../../kinds/logic/vectors/", import.meta.url),
).filter(({ vector }) => isPlayed(vector));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/**
 * A move as the learner makes it, on the parts the widget reports: an item chosen by a tap on it in
 * Pip's box, and a member put in a slot by a tap on the slot and then on the item.
 */
export async function touch(page: Tab, _vector: Vector, move: Move): Promise<void> {
  if ("fill" in move) {
    await click(page, (await partsOf(page)).get(slotPart(move.fill.at)));
    await click(page, (await partsOf(page)).get(boxPart(move.fill.thing)));
    return;
  }
  await click(page, (await partsOf(page)).get(boxPart(move.choose)));
}

/**
 * The plays of a panel with no motion: how long a vector's plays take, as a count; the files of
 * the shares, `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share
 * of the scene vectors, in Chromium every vector a tap plays, in WebKit and Firefox the sample
 * `SAMPLE`.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "logic",
  vectors,
  sample: SAMPLE,
  touch,
});
