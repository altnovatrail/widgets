// What the engines' tests of dots share: the scene vectors with a start that the panel draws, a
// move made by touch on the parts the widget reports, and the plays of the vectors, split into
// shares, as every kind's are in `drawing/play.engines.ts`. The panel has no motion, so each
// vector is played once, at once.

import { copyPart, newCopyPart } from "../../kinds/dots/copies.ts";
import { boxPart, piecePart } from "../../kinds/dots/scene.ts";
import { parts as partsOf } from "../../template/harness.ts";
import { click, namedIn, type Played, playable, stillPlays, type Tab } from "../play.engines.ts";
import { isDrawn, SAMPLE } from "./sample.ts";

type Move =
  | { pick: number }
  | { keep: Record<string, never> }
  | { drop: number[] }
  | { choose: number };
export type Vector = Played<unknown, Move>;

/** The scene vectors of dots with a start whose scene the panel draws, by their files' names. */
export const vectors = playable<Vector>(
  new URL("../../kinds/dots/vectors/", import.meta.url),
).filter(({ vector }) => isDrawn(vector));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/** The part a move is a tap on: a piece, the empty copy, a copy kept, a number of Pip's box. */
export function partOf(move: Move): string {
  if ("pick" in move) return piecePart(move.pick);
  if ("keep" in move) return newCopyPart;
  return "drop" in move ? copyPart(move.drop) : boxPart(move.choose);
}

/** A move as the learner makes it: one tap on the part it names, within its outline where it has one. */
export async function touch(page: Tab, _vector: Vector, move: Move): Promise<void> {
  await click(page, (await partsOf(page)).get(partOf(move)));
}

/**
 * The plays of a panel with no motion: how long a vector's plays take, as a count; the files of
 * the shares, `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share
 * of the scene vectors, in Chromium every vector the panel draws, in WebKit and Firefox the sample
 * `SAMPLE`.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "dots",
  vectors,
  sample: SAMPLE,
  touch,
});
