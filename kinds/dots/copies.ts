// The copies of a scene of dots that plays keep: each a set of pieces a learner shaded and kept,
// as a notebook draws the figure again for each triangle found. A copy is its pieces by their
// numbers, ascending, and the copies of a state stand in one order whatever order they were kept
// in, so that one line of copies is one JSON. A set of pieces that makes no figure is kept all the
// same: the kind gives no verdict.

/** A copy: its pieces by their numbers, ascending. */
export type Copy = readonly number[];

/** The part of the line of copies, of its empty copy, a tap on which keeps, and of a copy kept. */
export const copiesPart = "copies";
export const newCopyPart = "copy-new";
export const copyPart = (copy: Copy): string => `copy:${copy.join(".")}`;

/**
 * The most pieces of a drawing whose copies a scene keeps: the copy of them all is a part whose
 * ID the widget protocol holds, 64 characters, and of one piece more it is not.
 */
export const maxKeptPieces = 23;

/**
 * The order of the copies of a state: by their pieces from the first, and of two that begin alike
 * the shorter first — 1; 1, 2; 1, 2, 3; 2.
 */
export function byPieces(a: Copy, b: Copy): number {
  for (let i = 0; i < a.length && i < b.length; i++) {
    if (a[i] !== b[i]) return (a[i] as number) - (b[i] as number);
  }
  return a.length - b.length;
}

/** Whether a list is the copy, piece by piece; a list from outside the kind may hold anything. */
export const isCopy = (copy: Copy, list: readonly unknown[]): boolean =>
  list.length === copy.length && copy.every((piece, i) => piece === list[i]);

/** Whether the copies hold the copy of these pieces. */
export const holds = (copies: readonly Copy[], pieces: readonly unknown[]): boolean =>
  copies.some((copy) => isCopy(copy, pieces));
