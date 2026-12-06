// What the engines' tests of expr share: the scene vectors with a start that the panel draws, a move
// made by touch on the parts the widget reports, or by its handle where no touch makes it, and the
// plays of the vectors, split into shares, as every kind's are in `drawing/play.engines.ts`. The
// panel has no motion, so each vector is played once, at once.

import { cardPart } from "../../kinds/expr/chain.ts";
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
import { isDrawn, SAMPLE } from "./sample.ts";

type Card = number | string;
type Move =
  | { choose: Card }
  | { fill: { at: string; card: Card } }
  | { suppose: { number: number } };
export type Vector = Played<unknown, Move>;

/** The scene vectors of expr with a start whose scene the panel draws, by their files' names. */
export const vectors = playable<Vector>(
  new URL("../../kinds/expr/vectors/", import.meta.url),
).filter(({ vector }) => isDrawn(vector));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/**
 * A move as the learner makes it, on the parts the widget reports: a card chosen by a tap on it in
 * Pip's box, and a card put on a place by a tap on the place and then on the card. A supposition has
 * no gesture — a lesson's fork plays it by its option, the tutor by its handle —, so it is its
 * handle's call.
 */
export async function touch(page: Tab, _vector: Vector, move: Move): Promise<void> {
  if ("suppose" in move) return byHandle(page, "suppose", move.suppose);
  if ("fill" in move) {
    await click(page, (await partsOf(page)).get(move.fill.at));
    await click(page, (await partsOf(page)).get(cardPart(move.fill.card)));
    return;
  }
  await click(page, (await partsOf(page)).get(cardPart(move.choose)));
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
 * opened as given, then its moves played by touch and each state held to the vector's, in Chromium
 * every vector the panel draws, in WebKit and Firefox the sample `SAMPLE`. Gives how many vectors
 * the share plays in Chromium, which its file holds above none.
 */
export function playShare(url: string): number {
  return playShareOf(url, {
    kind: "expr",
    vectors,
    sample: SAMPLE,
    touch: (page, vector, move) => touch(page, vector, move),
    openings: () => [asGiven],
    first: true,
    named: (file) => `plays ${file}'s taps by touch and reports its states`,
  });
}
