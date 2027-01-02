// Numbers told by a letter: a box holds a number and so many letters, as 5 + 2x, kept as its two
// counts, so that 5 + x + x and 5 + 2x are one thing. Three pictures hold such boxes: a row, each
// box from the third on the two before it together; a wall, each brick the two it rests on; and two
// machines, which take one letter each through boxes of their own to one amount. Which box a sum
// of two lands on, and what every box holds once the letter stands where it should, are worked out
// here, with no search.
import { factorOf, type TIMES } from "./chain.js";

/** The letters an unknown is called by. */
export const letters = ["x", "n", "b"] as const;
export type Letter = (typeof letters)[number];

/** The most ones, and the most letters, a box holds. */
export const maxCount = 100;

/** The greatest number a box is told, a machine adds or the letter stands for. */
export const maxTold = 1_000;

/** The greatest number a box comes to with a number in place of the letter: four digits. */
export const maxWorth = 9_999;

/** What a box holds: so many ones and so many letters, 5 + 2x. */
export type Expr = { readonly ones: number; readonly letters: number };

/** The letter alone. */
export const LETTER: Expr = { ones: 0, letters: 1 };

export const sameExpr = (a: Expr, b: Expr): boolean => a.ones === b.ones && a.letters === b.letters;

/** What a box comes to with a number in place of the letter. */
export const worth = ({ ones, letters: count }: Expr, n: number): number => ones + count * n;

/** Whether a box holds so many of each: no more than the most, and never less than nothing. */
const holds = ({ ones, letters: count }: Expr): boolean =>
  ones >= 0 && ones <= maxCount && count <= maxCount;

/** Two boxes together, ones with ones and letters with letters; undefined past the most of either. */
export function together(a: Expr, b: Expr): Expr | undefined {
  const sum = { ones: a.ones + b.ones, letters: a.letters + b.letters };
  return holds(sum) ? sum : undefined;
}

/** A box of a machine with a letter: it adds or takes away ones, or multiplies. */
export type LetterOp = number | `${typeof TIMES}${number}`;

/** A box's expression through a machine's box; undefined past the most, or below nothing. */
export function through(op: LetterOp, { ones, letters: count }: Expr): Expr | undefined {
  const by = typeof op === "number" ? 1 : factorOf(op);
  const more = typeof op === "number" ? op : 0;
  const out = { ones: ones * by + more, letters: count * by };
  return holds(out) ? out : undefined;
}

/** The pictures a letter is carried through. */
export const forms = ["row", "wall", "machines"] as const;
export type Form = (typeof forms)[number];

/** A box of a picture, a tile of a row or a machine or a brick of a wall, by its part. */
export interface Cell {
  readonly id: string;
  /** Its line, a wall's row from the bottom or the machine, and its place in it, from 1. */
  readonly line: number;
  readonly place: number;
  /** What it holds as the scene gives it: a number, or the letter; null where it is not given. */
  readonly given: Expr | null;
  /** The number the scene tells it comes to, on the box where the letter is found; else null. */
  readonly told: number | null;
  /** The boxes it is made of, by their parts, a machine's tile of the one before it; none at the start. */
  readonly of: readonly string[];
}

/** The boxes a picture holds, in the order they can be made, by their parts. */
export type Cells = ReadonlyMap<string, Cell>;

/** What the boxes hold, by their parts; a box that holds nothing yet is left out. */
export type Held = ReadonlyMap<string, Expr>;

/** The part of a row's tile, from the left; of a wall's brick; of a machine's tile and of its box. */
export const rowPart = (place: number): string => `tile-${place}`;
export const brickPart = (row: number, place: number): string => `brick-${row}-${place}`;
export const machineTile = (machine: number, place: number): string => `tile-${machine}-${place}`;
export const machineOp = (machine: number, place: number): string => `op-${machine}-${place}`;

/**
 * The box the sum of two lands on. In a row any two that hold something are added, right or wrong,
 * and the sum lands on the first empty box after both, as the row is written from the left; in a
 * wall on the brick that rests on both. Undefined where no empty box takes it.
 */
export function landing(
  form: Form,
  cells: Cells,
  held: Held,
  a: string,
  b: string,
): string | undefined {
  if (form === "wall") {
    const over = [...cells.values()].find(({ of }) => of.includes(a) && of.includes(b));
    return over === undefined || held.has(over.id) ? undefined : over.id;
  }
  const ids = [...cells.keys()];
  const later = Math.max(ids.indexOf(a), ids.indexOf(b));
  return ids.find((id, i) => i > later && !held.has(id));
}
