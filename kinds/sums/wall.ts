// A wall of number bricks: rows from the top, each one brick longer than the one above, every brick
// above the bottom row the sum of the two under it. A brick holds a number, nothing, or the "?",
// the one a task asks. The wall's bricks are kept from the bottom row up, each row from the left —
// the order of their parts, `brick-<row>-<place>`, and of the variables of its problem.
import type { Rule } from "./figure.js";

/** What a brick holds: a number, nothing — null —, or the "?". */
export type Brick = number | null | "?";

/** The brick a task asks. */
export const ASKED = "?";

/** The fewest and the most rows of a wall. */
export const minRows = 2;
export const maxRows = 4;

/** The largest number a brick, a circle, a card and a line's sum hold. */
export const maxNumber = 10_000;

/**
 * The largest number a place to fill may take where neither the figure nor its box gives one past
 * it, the least of them that holds every number given: a figure of small numbers is worked out
 * among small numbers, its steps no longer for the larger ones the kind takes.
 */
export const commonNumber = 100;
export const largeNumber = 1000;

/** A brick of the wall: its part, its row from the bottom and place from the left, from 1. */
export interface Place {
  readonly id: string;
  readonly row: number;
  readonly place: number;
  readonly holds: Brick;
}

/** A brick's part, by its row from the bottom and its place from the left. */
export const brickPart = (row: number, place: number): string => `brick-${row}-${place}`;

/**
 * Every brick of a wall given from the top, from the bottom row up, each row from the left: a wall
 * of three rows is the bottom row's three, then the middle row's two, then the top.
 */
export function bricksOf(wall: readonly (readonly Brick[])[]): Place[] {
  return [...wall]
    .reverse()
    .flatMap((bricks, r) =>
      bricks.map((holds, p) => ({ id: brickPart(r + 1, p + 1), row: r + 1, place: p + 1, holds })),
    );
}

/**
 * The index of each brick above the bottom row, with the indexes of the two it sits on: the brick
 * of row r and place p sits on the bricks of row r - 1 at p and p + 1.
 */
export function stacks(
  bricks: readonly Place[],
): { readonly top: number; readonly under: readonly [number, number] }[] {
  const at = new Map(bricks.map((brick, index) => [brick.id, index]));
  return bricks.flatMap((brick, top) => {
    if (brick.row === 1) return [];
    const left = at.get(brickPart(brick.row - 1, brick.place)) as number;
    const right = at.get(brickPart(brick.row - 1, brick.place + 1)) as number;
    return [{ top, under: [left, right] as [number, number] }];
  });
}

/** The wall's rules, a brick above the bottom row less the two under it equal to 0, by its part. */
export function wallRules(bricks: readonly Place[]): Rule[] {
  return stacks(bricks).map(({ top, under }) => ({
    clue: (bricks[top] as Place).id,
    terms: [
      { at: top, factor: 1 },
      { at: under[0], factor: -1 },
      { at: under[1], factor: -1 },
    ],
    total: 0,
    head: top,
  }));
}
