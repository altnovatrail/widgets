// What the engines' tests of solids share: the scene vectors with a start that the panel plays, a
// move made by touch on the parts the widget reports, and the plays of the vectors, split into
// shares, as every kind's are in `drawing/play.engines.ts`. The panel has no motion, so each vector
// is played once, at once.

import type { AnySupposed } from "../../kinds/solids/kind.ts";
import { parts as partsOf, statesSent } from "../../template/harness.ts";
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
  | { suppose: AnySupposed }
  | { take: string }
  | { lift: number }
  | { fold: string }
  | { saw: true }
  | { roll: number }
  | { wrap: true }
  | { put: string }
  | { remove: string }
  | { sink: true }
  | { layer: true }
  | { apart: string }
  | { lay: number }
  | { flat: string }
  | { way: true };
export type Vector = Played<unknown, Move>;

/** The scene vectors of solids with a start, by their files' names. */
export const vectors = playable<Vector>(new URL("../../kinds/solids/vectors/", import.meta.url));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/**
 * A move as the learner makes it, on the parts the widget reports: a square painted by a tap on it,
 * a thing chosen by a tap on it in the row of options, a number written by a tap on the square of
 * the plan and then on the card, a cube put on by a tap on the tower or on the empty place of the
 * wall — within the tower's faces in sight, since its box takes in its neighbour's —, a cut taken,
 * a layer lifted, a square folded, a cube put on a place of the floor, a block of two taken
 * apart and two faces of a box laid flat by a tap on it, a cube taken off a place by a tap there
 * between two on its button, and every other move by a tap on its button; a look and a supposition,
 * which no tap makes, by the tutor's handles, as a lesson's fork plays them by its options.
 */
export async function touch(page: Tab, vector: Vector, move: Move): Promise<void> {
  if ("look" in move) return byHandle(page, "look", { from: move.look });
  if ("suppose" in move) return byHandle(page, "suppose", { ...move.suppose });
  if ("roll" in move) {
    // On where the die lies on a square before it, back where on the one after.
    const parts = await partsOf(page);
    const { dice = [] } = vector.scene as { dice?: { id: string }[] };
    const die = parts.get(dice[0]?.id ?? "");
    const next = parts.get(`track-${move.roll + 1}`);
    const foot = (box?: { y: number; height: number }) => (box?.y ?? 0) + (box?.height ?? 0);
    const after =
      Math.abs((die?.x ?? 0) - (next?.x ?? 0)) < 1 && Math.abs(foot(die) - foot(next)) < 1;
    await click(page, parts.get(after ? "roll-back" : "roll"));
    return;
  }
  if ("lay" in move) {
    // One layer more or one less than the state the widget last sent has; none before it sent any.
    const last = (await statesSent(page)).at(-1)?.params as
      | { state?: { laid?: number } }
      | undefined;
    const more = move.lay > (last?.state?.laid ?? 0);
    await click(page, (await partsOf(page)).get(more ? "lay" : "lay-off"));
    return;
  }
  if ("remove" in move) {
    for (const id of ["take-off", move.remove, "take-off"]) {
      await click(page, (await partsOf(page)).get(id));
    }
    return;
  }
  if ("fill" in move) {
    await click(page, (await partsOf(page)).get(`plan-${move.fill.at}`));
    await click(page, (await partsOf(page)).get(`box-${move.fill.number}`));
    return;
  }
  await click(page, (await partsOf(page)).get(tappedPart(move)));
}

/** The part a tap that plays a move lands on, by its ID. */
function tappedPart(
  move: Exclude<
    Move,
    | { look: string }
    | { suppose: object }
    | { fill: object }
    | { roll: number }
    | { remove: string }
    | { lay: number }
  >,
): string {
  if ("choose" in move) return `box-${move.choose}`;
  if ("take" in move) return `cut-${move.take}`;
  if ("lift" in move) return `layer-${move.lift}`;
  if ("fold" in move) return `net-${move.fold}`;
  if ("saw" in move) return "saw";
  if ("wrap" in move) return "wrap";
  if ("sink" in move) return "sink";
  if ("layer" in move) return "lift-out";
  if ("apart" in move) return `block-${move.apart}`;
  if ("flat" in move) return `flat-${move.flat}`;
  if ("way" in move) return "way";
  if ("put" in move) return move.put;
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
