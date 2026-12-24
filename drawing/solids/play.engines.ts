// What the engines' tests of solids share: the scene vectors with a start that the panel plays, a
// move made by touch on the parts the widget reports, and the plays of the vectors, split into
// shares, as every kind's are in `drawing/play.engines.ts`. The panel has no motion, so each vector
// is played once, at once.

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
import { SAMPLE } from "./sample.ts";

type Move =
  | { paint: string }
  | { choose: string }
  | { fill: { at: string; number: number } }
  | { add: string }
  | { look: string }
  | { suppose: { face: string; dots: number } }
  | { take: string }
  | { lift: number }
  | { fold: string };
export type Vector = Played<unknown, Move>;

/** The scene vectors of solids with a start, by their files' names. */
export const vectors = playable<Vector>(new URL("../../kinds/solids/vectors/", import.meta.url));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/**
 * A move as the learner makes it, on the parts the widget reports: a square painted by a tap on it,
 * a thing chosen by a tap on it in the row of options, a number written by a tap on the square of the plan
 * and then on the card, a cube put on by a tap on the tower or on the empty place of the wall —
 * within the tower's faces in sight, since its box takes in its neighbour's —, a cut taken, a layer
 * lifted and a square folded by a tap on it; a look and a
 * supposition, which no tap makes, by the tutor's handles, as a lesson's fork plays them by its
 * options.
 */
export async function touch(page: Tab, _vector: Vector, move: Move): Promise<void> {
  if ("look" in move) return byHandle(page, "look", { from: move.look });
  if ("suppose" in move) return byHandle(page, "suppose", move.suppose);
  if ("fill" in move) {
    await click(page, (await partsOf(page)).get(`plan-${move.fill.at}`));
    await click(page, (await partsOf(page)).get(`box-${move.fill.number}`));
    return;
  }
  await click(page, (await partsOf(page)).get(tappedPart(move)));
}

/** The part a tap that plays a move lands on, by its ID. */
function tappedPart(
  move: Exclude<Move, { look: string } | { suppose: object } | { fill: object }>,
): string {
  if ("choose" in move) return `box-${move.choose}`;
  if ("take" in move) return `cut-${move.take}`;
  if ("lift" in move) return `layer-${move.lift}`;
  if ("fold" in move) return `net-${move.fold}`;
  return "paint" in move ? move.paint : move.add;
}

/**
 * The plays of a panel with no motion: how long a vector's plays take, as a count; the files of
 * the shares, `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share
 * of the scene vectors, in Chromium every vector the panel plays, in WebKit and Firefox the sample
 * `SAMPLE`.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "solids",
  vectors,
  sample: SAMPLE,
  touch,
});
