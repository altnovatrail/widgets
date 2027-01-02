// What a board of shots or pots is proved by: boxes of cells that do not overlap, each of which asks
// for a shot of its own or holds one pot alone. So many boxes are so many shots at least, or so many
// pots at most, and a set of cells that reaches the number ends the proof. Any set that reaches it
// has in each box exactly what the box asks and nothing outside them, so the sets are found box by
// box, never among all the sets of a board.
import { boardOf, ordered, type Right, rightOf } from "./boards.js";
import type { Sheet } from "./sheet.js";

/** The rows and the columns of a board. */
export const rowsRange = [1, 5] as const;
export const colsRange = [2, 7] as const;

/** A ship hidden on the board: so many cells in a line, or three round a corner. */
export const ships = [2, 3, 4, "corner"] as const;
export type Ship = (typeof ships)[number];

/** How pots keep apart: no two share a side, or they touch not even at a corner. */
export const aparts = ["sides", "corners"] as const;
export type Apart = (typeof aparts)[number];

/** A board, and what hides or stands on it. */
export interface Field {
  readonly rows: number;
  readonly cols: number;
  readonly ship?: Ship;
  readonly apart?: Apart;
}

export type Cells = readonly number[];

/** The cells of a block whose upper left one is given, as far as the board goes. */
function block({ rows, cols }: Field, at: number, tall: number, wide: number): Cells {
  const [row, col] = [Math.floor(at / cols), at % cols];
  const cells: number[] = [];
  for (let r = row; r < Math.min(rows, row + tall); r += 1) {
    for (let c = col; c < Math.min(cols, col + wide); c += 1) cells.push(r * cols + c);
  }
  return cells;
}

const sameCells = (a: Cells, b: Cells): boolean => String(a) === String(b);

/**
 * The boxes whose first cell is given, across before down: a line of the ship's length, a block of
 * 2 by 2 for a ship round a corner; for pots a pair or a block, cut off at the board's edge, where
 * what is left still holds one pot alone.
 */
export function boxesAt(field: Field, at: number): readonly Cells[] {
  const whole = (cells: Cells, size: number): readonly Cells[] =>
    cells.length === size ? [cells] : [];
  if (field.ship === "corner") return whole(block(field, at, 2, 2), 4);
  if (field.ship !== undefined) {
    const { ship } = field;
    return [...whole(block(field, at, 1, ship), ship), ...whole(block(field, at, ship, 1), ship)];
  }
  if (field.apart === "corners") return [block(field, at, 2, 2)];
  const [across, down] = [block(field, at, 1, 2), block(field, at, 2, 1)];
  return sameCells(across, down) ? [across] : [across, down];
}

const cellsOf = ({ rows, cols }: Field): Cells => Array.from({ length: rows * cols }, (_, i) => i);

/** Every place a ship may lie, by its first cell. */
export function shipsOf(field: Field): readonly Cells[] {
  if (field.ship !== "corner") return cellsOf(field).flatMap((at) => boxesAt(field, at));
  // Three squares round a corner are a block of four less one.
  return cellsOf(field).flatMap((at) =>
    boxesAt(field, at).flatMap((four) => four.map((left) => four.filter((cell) => cell !== left))),
  );
}

/** The first ship, in reading order, that no mark hits; undefined where none survives. */
export const survivor = (field: Field, marks: ReadonlySet<number>): Cells | undefined =>
  shipsOf(field).find((ship) => !ship.some((cell) => marks.has(cell)));

/** Whether two pots on two cells touch. */
function touch({ cols, apart }: Field, a: number, b: number): boolean {
  const down = Math.abs(Math.floor(a / cols) - Math.floor(b / cols));
  const across = Math.abs((a % cols) - (b % cols));
  return apart === "corners" ? Math.max(down, across) === 1 : down + across === 1;
}

/** Every two pots that touch, by their cells. */
export const touching = (field: Field, pots: Cells): readonly (readonly [number, number])[] =>
  pots.flatMap((a, i) =>
    pots.slice(i + 1).flatMap((b) => (touch(field, a, b) ? [[a, b] as const] : [])),
  );

/** Every way to lay so many boxes that do not overlap, leaving so many cells bare at most. */
function* layings(field: Field, count: number, bare: number): Generator<readonly Cells[]> {
  const all = field.rows * field.cols;
  const covered = new Set<number>();
  const laid: Cells[] = [];
  function* from(at: number, left: number): Generator<readonly Cells[]> {
    if (laid.length === count) {
      if (all - covered.size <= bare) yield [...laid];
      return;
    }
    let cell = at;
    while (cell < all && covered.has(cell)) cell += 1;
    if (cell === all) return;
    for (const box of boxesAt(field, cell)) {
      if (box.some((c) => covered.has(c))) continue;
      laid.push(box);
      for (const c of box) covered.add(c);
      yield* from(cell + 1, left);
      for (const c of box) covered.delete(c);
      laid.pop();
    }
    if (left > 0) yield* from(cell + 1, left - 1);
  }
  yield* from(0, bare);
}

/** Every set of cells with so many in each box and none outside, which the board's rule allows. */
function* setsIn(field: Field, boxes: readonly Cells[], each: number): Generator<Cells> {
  const open = new Set(boxes.flat());
  const marks = new Set<number>();
  const ships = field.ship === undefined ? [] : shipsOf(field);
  // A ship is lost to the set once all its cells are settled and none is marked.
  const survives = (within: Cells | undefined): boolean =>
    ships.some(
      (ship) =>
        (within === undefined || ship.some((cell) => within.includes(cell))) &&
        ship.every((cell) => !marks.has(cell) && !open.has(cell)),
    );
  const allowed = (added: Cells): boolean =>
    field.apart === undefined ||
    !added.some((cell) => [...marks].some((mark) => touch(field, mark, cell)));
  function* from(at: number): Generator<Cells> {
    const box = boxes[at];
    if (box === undefined) {
      yield ordered(marks);
      return;
    }
    for (const cell of box) open.delete(cell);
    for (const added of chosen(box, each)) {
      if (!allowed(added)) continue;
      for (const cell of added) marks.add(cell);
      if (!survives(box)) yield* from(at + 1);
      for (const cell of added) marks.delete(cell);
    }
    for (const cell of box) open.add(cell);
  }
  if (!survives(undefined)) yield* from(0);
}

/** Every choice of so many of a few cells, one or two. */
const chosen = (cells: Cells, count: number): readonly Cells[] =>
  count === 1
    ? cells.map((cell) => [cell])
    : cells.flatMap((a, i) => cells.slice(i + 1).map((b) => [a, b]));

/** The proof of a board: the boxes, what each asks, and the sets and the layings that reach it. */
export interface Boxed {
  /** The fewest shots, or the most pots. */
  readonly key: number;
  /** How many shots a box asks for, or pots it holds at most. */
  readonly each: number;
  /** The layings of the most boxes that do not overlap, for pots of the fewest that cover the board. */
  readonly boxes: Right<readonly Cells[]>;
  readonly sets: Right<Cells>;
}

/** The fewest pots' boxes that cover a board: blocks of 2 by 2, or pairs, and what the edge cuts. */
const covering = ({ rows, cols, apart }: Field): number =>
  apart === "corners" ? Math.ceil(rows / 2) * Math.ceil(cols / 2) : Math.ceil((rows * cols) / 2);

/** The most boxes a ship's board could hold, by its cells, and by the cells of each slanting line. */
function atMost(field: Field): number {
  const { rows, cols, ship } = field;
  if (ship === "corner") return Math.floor(rows / 2) * Math.floor(cols / 2);
  const length = ship as number;
  // A line of so many cells has one cell of each remainder, whichever way the remainders slant.
  const slanting = [1, length - 1].map((step) => {
    const sizes = Array<number>(length).fill(0);
    for (const cell of cellsOf(field)) {
      const at = (Math.floor(cell / cols) * step + (cell % cols)) % length;
      sizes[at] = (sizes[at] as number) + 1;
    }
    return Math.min(...sizes);
  });
  return Math.min(...slanting);
}

/** The layings of the most boxes a board of a ship holds; none where no ship fits on it. */
function mostBoxes(field: Field): Right<readonly Cells[]> | undefined {
  const size = field.ship === "corner" ? 4 : (field.ship as number);
  for (let count = atMost(field); count > 0; count -= 1) {
    const right = rightOf(layings(field, count, field.rows * field.cols - count * size));
    if (right.found.length > 0) return right;
  }
  return undefined;
}

const boxedByField = new WeakMap<Field, { readonly boxed: Boxed | undefined }>();

/**
 * The proof of a board by boxes, worked out once for each scene's parameters; undefined where no
 * ship fits, or where the boxes name a number that no set reaches.
 */
export function boxedOf(field: Field): Boxed | undefined {
  let known = boxedByField.get(field);
  if (known === undefined) {
    known = { boxed: prove(field) };
    boxedByField.set(field, known);
  }
  return known.boxed;
}

function prove(field: Field): Boxed | undefined {
  const boxes =
    field.ship === undefined ? rightOf(layings(field, covering(field), 0)) : mostBoxes(field);
  const first = boxes?.found[0];
  if (boxes === undefined || first === undefined) return undefined;
  const each = field.ship === "corner" ? 2 : 1;
  const sets = rightOf(setsIn(field, first, each));
  return sets.found.length === 0 ? undefined : { key: first.length * each, each, boxes, sets };
}

/** The board's cells by their names. */
export const boardOfField = ({ rows, cols }: Field): Sheet => boardOf(rows, cols);
