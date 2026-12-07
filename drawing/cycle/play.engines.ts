// What the engines' tests of cycle share: the scene vectors with a start that the panel draws, a
// move made by touch on the parts the widget reports — a hop of several hours a tap an hour, a hop
// of the peg a tap of «+7» a week where the scene has it and a tap a day —, and the plays of the
// vectors, split into shares, as every kind's are in `drawing/play.engines.ts`: each vector played
// at once with reduced motion, and the sample again with its motion.

import { isObject } from "../../cores/json.ts";
import { parts as partsOf } from "../../template/harness.ts";
import { HOP_MS } from "../line/layout.ts";
import { click, namedIn, type Played, playable, stillPlays, type Tab } from "../play.engines.ts";
import { buttonPart } from "./layout.ts";
import { isDrawn, SAMPLE } from "./sample.ts";

type Move = { hop: { clock: string; by: number } } | { hop: { by: number } } | { choose: string };
export type Vector = Played<unknown, Move>;

/** The scene vectors of cycle with a start whose scene the panel draws, by their files' names. */
export const vectors = playable<Vector>(
  new URL("../../kinds/cycle/vectors/", import.meta.url),
).filter(({ vector }) => isDrawn(vector));

/** The scene vector of a file. */
export const named = namedIn(vectors);

/** Whether a scene of the wheel hops a week at once, so the panel has «+7». */
const weekly = (scene: unknown): boolean =>
  isObject(scene) &&
  isObject(scene.operations) &&
  isObject(scene.operations.hop) &&
  scene.operations.hop.week === true;

/**
 * The parts a move's taps land on, in turn: a clock's button, the way it turns, an hour a tap; the
 * peg's «+7» for each week on where the scene has it, then «+1» or «−1» a day a tap; or the clock or
 * the day to choose.
 */
export function tapsOf(move: Move, scene?: unknown): string[] {
  if ("choose" in move) return [move.choose];
  const { hop } = move;
  const days = Math.abs(hop.by);
  const way = hop.by < 0 ? "back" : "on";
  if ("clock" in hop) return Array.from({ length: days }, () => buttonPart(hop.clock, way));
  const weeks = hop.by > 0 && weekly(scene) ? Math.floor(days / 7) : 0;
  return [
    ...Array.from({ length: weeks }, () => "week"),
    ...Array.from({ length: days - 7 * weeks }, () => way),
  ];
}

/** How many taps a move is made by, each a move and a version of its own. */
export const taps = (move: Move, scene?: unknown): number => tapsOf(move, scene).length;

/** A move as the learner makes it: a tap on each part it names in turn. */
export async function touch(page: Tab, vector: Vector, move: Move): Promise<void> {
  const at = await partsOf(page);
  for (const id of tapsOf(move, vector.scene)) await click(page, at.get(id));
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
