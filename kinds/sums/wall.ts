// A wall of number bricks: rows from the top, each one brick longer than the one above, every brick
// above the bottom row the sum of the two under it. A brick holds a number, nothing, or the "?",
// the one a task asks. The wall's bricks are kept from the bottom row up, each row from the left —
// the order of their parts, `brick-<row>-<place>`, and of the variables of its problem.

/** What a brick holds: a number, nothing — null —, or the "?". */
export type Brick = number | null | "?";

/** The brick a task asks. */
export const ASKED = "?";

/** The fewest and the most rows of a wall, the largest number a brick holds. */
export const minRows = 2;
export const maxRows = 3;
export const maxNumber = 20;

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

/** Whether a brick is one to fill: empty, or the "?". */
export const toFill = (place: Place): boolean => typeof place.holds !== "number";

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
