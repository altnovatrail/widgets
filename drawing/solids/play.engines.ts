// What the engines' tests of solids share: the scene vectors with a start that the panel plays, a
// move made by touch on the parts the widget reports, and the plays of the vectors, split into
// shares, as every kind's are in `drawing/play.engines.ts`. The panel has no motion, so each vector
// is played once, at once.

import { parts as partsOf } from "../../template/harness.ts";
import {
  asGiven,
  byHandle,
  click,
  namedIn,
  type Played,
  playable,
  playShare as playShareOf,
  sharesBeside,
  type Tab,
  weightOf,
} from "../play.engines.ts";
import { SAMPLE } from "./sample.ts";

type Move =
  | { paint: string }
  | { choose: string }
  | { fill: { at: string; number: number } }
  | { add: string }
  | { look: string }
  | { suppose: { face: string; dots: number } };
export type Vector = Played<unknown, Move>;

/** The scene vectors of solids with a start, by their files' names. */
export const vectors = playable<Vector>(new URL("../../kinds/solids/vectors/", import.meta.url));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/**
 * A move as the learner makes it, on the parts the widget reports: a square painted by a tap on it,
 * a thing chosen by a tap on it in Pip's box, a number written by a tap on the square of the plan
 * and then on the card, a cube put on by a tap on the tower or on the empty place of the wall —
 * within the tower's faces in sight, since its box takes in its neighbour's; a look and a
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
  const id = "choose" in move ? `box-${move.choose}` : "paint" in move ? move.paint : move.add;
  await click(page, (await partsOf(page)).get(id));
}

/**
 * How long a vector's plays take, as a count: its moves, each waited on, an opening for each
 * sequence, and the first opening, which lays the scene as given.
 */
export const weight = (vector: Pick<Vector, "sequences">): number => weightOf(vector, 1, true);

/** The files of the shares, `vectors-<n>.engines.test.ts` beside this module, in order. */
export const shares = (): string[] => sharesBeside(import.meta.url);

/**
 * The plays of a share of the scene vectors, the share of the file at `url`: each vector's scene
 * opened as given, then its taps played by touch and each state held to the vector's, in Chromium
 * every vector the panel plays, in WebKit and Firefox the sample `SAMPLE`. Gives how many vectors
 * the share plays in Chromium, which its file holds above none.
 */
export function playShare(url: string): number {
  return playShareOf(url, {
    kind: "solids",
    vectors,
    sample: SAMPLE,
    touch: (page, vector, move) => touch(page, vector, move),
    openings: () => [asGiven],
    first: true,
    named: (file) => `plays ${file}'s taps by touch and reports its states`,
  });
}
