// What the engines' tests of cards share: the scene vectors with a start, a tap made by touch on
// the part the widget reports, and the plays of the vectors, split into shares, as every kind's
// are in `drawing/play.engines.ts`. The panel has no motion, so each vector is played once, at
// once.
import { parts as partsOf } from "../../template/harness.ts";
import {
  asGiven,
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

type Move = { choose: string };
export type Vector = Played<unknown, Move>;

/**
 * The scene vectors of cards with a start, which a learner plays, by their files' names, but those
 * the panel does not draw yet.
 */
export const vectors = playable<Vector>(
  new URL("../../kinds/cards/vectors/", import.meta.url),
).filter(({ vector }) => isDrawn(vector));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/** A tap as the learner makes it: on the card or the option it chooses, where the widget reports it. */
export async function touch(page: Tab, move: Move): Promise<void> {
  return click(page, (await partsOf(page)).get(move.choose));
}

/**
 * How long a vector's plays take, as a count: its moves, each waited on, an opening for each
 * sequence, and the first opening, which lays the scene as given.
 */
export const weight = (vector: Pick<Vector, "sequences">): number => weightOf(vector, 1, true);

/** The files of the shares,`vectors-<n>.engines.test.ts` beside this module, in order. */
export const shares = (): string[] => sharesBeside(import.meta.url);

/**
 * The plays of a share of the scene vectors, the share of the file at `url`: each vector's scene
 * opened as given, then its taps played by touch and each state held to the vector's, in Chromium
 * every vector, in WebKit and Firefox the sample `SAMPLE`. Gives how many vectors the share plays
 * in Chromium, which its file holds above none.
 */
export function playShare(url: string): number {
  return playShareOf(url, {
    kind: "cards",
    vectors,
    sample: SAMPLE,
    touch: (page, _, move) => touch(page, move),
    openings: () => [asGiven],
    first: true,
    named: (file) => `plays ${file}'s taps by touch and reports its states`,
  });
}
