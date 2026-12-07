// What a wall and a magic figure share: places that hold a number, nothing or the "?", in the order
// of their parts, and rules, each some places' numbers, each times its factor, adding up to a
// total — a brick less the two under it to 0, a line's circles to its sum. The goals and the
// supposition read a figure by these alone.
import type { Brick } from "./wall.js";

/** A place of a figure: a brick or a circle, by its part, and what it holds. */
export interface Spot {
  readonly id: string;
  readonly holds: Brick;
}

/** A rule of a figure: its places' numbers, each times its factor, add up to its total. */
export interface Rule {
  /** The clue a step names it by: the brick above, or the line, by its part. */
  readonly clue: string;
  /** Its places, by their index, each with its factor. */
  readonly terms: readonly { readonly at: number; readonly factor: number }[];
  readonly total: number;
  /** The brick above, whose rule a try keeps only where it is to fill; null for a line. */
  readonly head: number | null;
}

/** Whether a place is one to fill: empty, or the "?". */
export const toFill = (spot: { readonly holds: Brick }): boolean => typeof spot.holds !== "number";
