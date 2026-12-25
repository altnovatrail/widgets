// A slanting fold of paper that opens fold by fold: along a diagonal of the square the paper covers
// as it lies, d1 from its top left corner, d2 from its top right one, the part above the line laid
// over the part below it or the other way. A cell off the line goes straight at it and as far
// beyond it, so its row and its column change places; a cell on the line is folded in itself, half
// a square of it left in sight, and no punch goes through half a square. One slanting fold leaves
// the triangle of a square, and the other line then runs from its square corner to the middle of
// its long side, so it folds the triangle onto itself.
import { quarterSides } from "./quarter.js";

export type QuarterSide = (typeof quarterSides)[number];

/** The slanting lines, by the corner of the paper at the top that each comes from. */
export const slants = ["d1", "d2"] as const;
export type Slant = (typeof slants)[number];

/** The parts a slanting fold may lay over: the one above the line, or the one below it. */
export const slantSides = ["top", "bottom"] as const;
export type SlantSide = (typeof slantSides)[number];

export const isSlant = (name: string): name is Slant =>
  (slants as readonly string[]).includes(name);

/** The square the paper covers as it is folded aslant, in rows and columns counted from 0. */
export interface Square {
  readonly r0: number;
  readonly c0: number;
  /** How many cells its side has. */
  readonly n: number;
}

/** A slanting fold made. */
export interface SlantFold {
  readonly line: Slant;
  readonly lay: SlantSide;
}

/** How far above a line a cell of a square of n lies, by its row and column there; 0 on the line. */
const above = (line: Slant, n: number, i: number, j: number): number =>
  line === "d1" ? j - i : n - 1 - i - j;

/** The row and the column in the square of a place of a sheet so many columns wide. */
const within = ({ r0, c0 }: Square, cols: number, place: number): readonly [number, number] => [
  Math.floor(place / cols) - r0,
  (place % cols) - c0,
];

/** Whether a place of the square lies on the line. */
export function onSlant(square: Square, cols: number, line: Slant, place: number): boolean {
  const [i, j] = within(square, cols, place);
  return above(line, square.n, i, j) === 0;
}

/**
 * The places a fold along a slanting line of the square gives the cells, -1 for none, or the rules'
 * short reason to refuse it: a line the paper lies on one side of, as one folded along already,
 * then a side that is not the line's.
 */
export function foldedAslant(
  square: Square,
  cols: number,
  places: readonly number[],
  line: Slant,
  lay: string,
): number[] | "no-line" | "no-side" {
  const { r0, c0, n } = square;
  const height = (place: number): number => above(line, n, ...within(square, cols, place));
  const heights = places.flatMap((place) => (place === -1 ? [] : [height(place)]));
  if (!heights.some((h) => h > 0) || !heights.some((h) => h < 0)) return "no-line";
  if (lay !== "top" && lay !== "bottom") return "no-side";
  return places.map((place) => {
    if (place === -1 || (lay === "top" ? height(place) <= 0 : height(place) >= 0)) return place;
    const [i, j] = within(square, cols, place);
    const [row, col] = line === "d1" ? [j, i] : [n - 1 - j, n - 1 - i];
    return (r0 + row) * cols + c0 + col;
  });
}

/** How far a quarter's middle lies from its cell's, down and to the right, in thirds of a half. */
const middles: Readonly<Record<QuarterSide, readonly [number, number]>> = {
  top: [-1, 0],
  right: [0, 1],
  bottom: [1, 0],
  left: [0, -1],
};

/**
 * The quarters of a place that paper folded aslant covers, by the sides they stand on, where it
 * covers a part of the place alone: two of a cell on one line folded, one of the middle cell of an
 * odd square folded along both. Undefined where the folds leave the place whole, or bare.
 */
export function coveredQuarters(
  square: Square,
  cols: number,
  folds: readonly SlantFold[],
  place: number,
): readonly QuarterSide[] | undefined {
  const [i, j] = within(square, cols, place);
  const { n } = square;
  if (i < 0 || j < 0 || i >= n || j >= n) return undefined;
  const held = quarterSides.filter((side) => {
    const [down, right] = middles[side];
    return folds.every(({ line, lay }) => {
      const off = line === "d1" ? right - down : -down - right;
      const height = 3 * above(line, n, i, j) + off;
      return lay === "top" ? height < 0 : height > 0;
    });
  });
  return held.length === 0 || held.length === quarterSides.length ? undefined : held;
}

/** A point of the sheet, across and down from its top left corner, in cells. */
export type At = readonly [number, number];

/**
 * A slanting line across the paper, from its upper end to its lower: from corner to corner of the
 * square, or, where the paper is folded along the other line, the half of it the paper lies on.
 */
export function slantEnds(
  { r0, c0, n }: Square,
  line: Slant,
  other: SlantFold | undefined,
): readonly [At, At] {
  const [from, to] = line === "d1" ? [0, n] : [n, 0];
  const ends = { top: [c0 + from, r0], bottom: [c0 + to, r0 + n] } as const;
  const middle = [c0 + n / 2, r0 + n / 2] as const;
  if (other === undefined) return [ends.top, ends.bottom];
  // The part laid over took its half of the line onto the other half.
  return other.lay === "top" ? [middle, ends.bottom] : [ends.top, middle];
}
