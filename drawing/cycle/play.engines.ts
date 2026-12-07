// What the engines' tests of cycle share: the scene vectors with a start that the panel draws, a
// move made by touch on the parts the widget reports — a hop of several hours a tap an hour —, and
// the plays of the vectors, split into shares, as every kind's are in `drawing/play.engines.ts`:
// each vector played at once with reduced motion, and the sample again with its motion.

import { parts as partsOf } from "../../template/harness.ts";
import { HOP_MS } from "../line/layout.ts";
import { click, namedIn, type Played, playable, stillPlays, type Tab } from "../play.engines.ts";
import { buttonPart } from "./layout.ts";
import { isDrawn, SAMPLE } from "./sample.ts";

type Move = { hop: { clock: string; by: number } } | { choose: string };
export type Vector = Played<unknown, Move>;

/** The scene vectors of cycle with a start whose scene the panel draws, by their files' names. */
export const vectors = playable<Vector>(
  new URL("../../kinds/cycle/vectors/", import.meta.url),
).filter(({ vector }) => isDrawn(vector));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/** How many taps a move is made by: a hop a tap an hour, a choice one. */
export const taps = (move: Move): number => ("hop" in move ? Math.abs(move.hop.by) : 1);

/** The part a move's taps land on: a clock's button, the way it turns, or a clock to choose. */
export function partOf(move: Move): string {
  if ("choose" in move) return move.choose;
  return buttonPart(move.hop.clock, move.hop.by < 0 ? "back" : "on");
}

/** A move as the learner makes it: a tap on the part it names, once for each hour a hop turns. */
export async function touch(page: Tab, _vector: Vector, move: Move): Promise<void> {
  const part = (await partsOf(page)).get(partOf(move));
  for (let i = 0; i < taps(move); i++) await click(page, part);
}

/**
 * The plays of the panel: how long a vector's plays take, as a count; the files of the shares,
 * `vectors-<n>.engines.test.ts` beside this module, in order; and the plays of a share of the scene
 * vectors, in Chromium every vector the panel draws, in WebKit and Firefox the sample `SAMPLE`, and
 * the sample again with its motion in every engine, the clock run past a hop after each tap.
 */
export const { weight, shares, playShare } = stillPlays(import.meta.url, {
  kind: "cycle",
  vectors,
  sample: SAMPLE,
  touch,
  taps,
  run: 2 * HOP_MS,
});
