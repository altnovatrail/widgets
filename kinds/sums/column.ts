// A sum or a difference in columns, the fourth figure of sums: two or three operands over a rule,
// the result under it, the ones lined up on the right. A cell holds a digit given, nothing — an
// empty box —, the "?", the digit a task asks, a star, a digit hidden on its own, or a letter, one
// digit wherever it stands, two letters two digits; a row of two cells or more never starts with
// 0. Over each column but the ones stands a carry place, which the child fills and a scene never
// gives: on a sum the tens the column to its right carries over, on a difference the ten the column
// lends to the one on its right. Each column is a rule of the figure — its digits, each times its
// factor, with the carries added up to 0 — and each later cell of a letter one too, itself the
// letter's first cell, so the goals, the supposition and the showings read a column as they read a
// wall.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Holds, Rule, Spot } from "./figure.js";

/** A column's sign: a sum, or a difference of two operands. */
export type Sign = "+" | "-";
export const signs: readonly Sign[] = ["+", "-"];

/** A cell's star: a digit hidden on its own. */
export const STAR = "*";

/** A letter of a cell: one capital letter. */
export const letterPattern = /^[A-Z]$/;

/** The fewest and the most operands of a sum, the most cells of an operand and of the result. */
export const minOperands = 2;
export const maxOperands = 3;
export const maxOperandCells = 3;
export const maxResultCells = 3;

/** The most cells hidden — empty, the "?" or a star — and letters together, as the topic holds them. */
export const maxUnknowns = 6;

/** The digits a cell holds. */
export const digits = Array.from({ length: 10 }, (_, n) => n);

/** A cell's part, by its row from the top, the result's last, and its column from the right. */
export const cellPart = (row: number, column: number): string => `cell-${row}-${column}`;

/** A carry place's part, by the column it stands over, from the right, the tens 2. */
export const carryPart = (column: number): string => `carry-${column}`;

/** A column's part, the band from its carry place to its result's cell, the ones 1. */
export const columnPart = (column: number): string => `column-${column}`;

/** The form of a column's part. */
export const columnPattern = new RegExp(`^column-[1-${maxResultCells}]$`);

/** A cell of a column: its part, its row from the top and its column from the right. */
export interface Cell extends Spot {
  readonly row: number;
  readonly column: number;
}

/** The column as the drawing reads it: its sign, its rows and its columns. */
export interface Column {
  readonly sign: Sign;
  /** The rows, the operands from the top then the result, each its count of cells. */
  readonly rows: readonly number[];
  /** The columns, the widest row's cells. */
  readonly width: number;
}

/** A column read: the column, its places, its rules, and the letters' first cells, kept apart. */
export interface ColumnRead {
  readonly column: Column;
  readonly places: readonly Spot[];
  readonly rules: readonly Rule[];
  readonly distinct: { readonly clue: string; readonly places: readonly number[] } | null;
}

/** Whether a cell holds a letter. */
export const isLetter = (holds: Holds): holds is string =>
  typeof holds === "string" && letterPattern.test(holds);

/** Whether a place is a cell of a column, not a carry or another figure's place. */
export const isCell = (spot: Spot): spot is Cell => "row" in spot && "column" in spot;

/** The column a column's or a number's place stands in, from the right; 0 for another figure's. */
export const columnOf = (spot: Spot): number =>
  "column" in spot && typeof spot.column === "number" ? spot.column : 0;

const cellMessage = 'a digit from 0 to 9, null, "?", "*" or a capital letter';

/** A cell as the scene gives it, or undefined with its error added. */
function readCell(value: unknown, path: string, errors: SceneError[]): Holds | undefined {
  if (value === null || value === "?" || value === STAR) return value;
  if (typeof value === "string" && letterPattern.test(value)) return value;
  if (typeof value !== "number") {
    errors.push({ path, message: cellMessage });
    return undefined;
  }
  return integer(value, path, errors, 0, 9);
}

/** A row of cells from the left, of 1 to most cells, or undefined with its errors added. */
function readRow(
  value: unknown,
  path: string,
  most: number,
  errors: SceneError[],
): Holds[] | undefined {
  const items = array(value, path, errors, 1, most);
  if (items === undefined) return undefined;
  const before = errors.length;
  const cells = items.map((item, k) => readCell(item, pointer(path, k), errors) as Holds);
  if (errors.length > before) return undefined;
  if (cells.length > 1 && cells[0] === 0) {
    errors.push({
      path: pointer(path, 0),
      message: "a digit from 1: a number of two digits or more starts with none of 0",
    });
    return undefined;
  }
  return cells;
}

/** What each row's number is where every cell is given: its digits read from the left. */
const numberOf = (row: readonly Holds[]): number =>
  row.reduce<number>((all, digit) => all * 10 + (digit as number), 0);

/**
 * A column's rule: its cells, each by its row's factor — on a sum the operands 1 and the result -1,
 * on a difference the first 1 and the second and the result -1 —; the carry over it and the one
 * over the column on its left, each with its factor; adding up to 0.
 */
function columnRule(
  c: number,
  sign: Sign,
  cells: readonly { readonly index: number; readonly row: number; readonly column: number }[],
  rows: number,
  carryAt: ReadonlyMap<number, number>,
): Rule {
  const factor = (row: number): number => {
    if (row === rows) return -1;
    return sign === "+" || row === 1 ? 1 : -1;
  };
  const terms = cells
    .filter((cell) => cell.column === c)
    .map((cell) => ({ at: cell.index, factor: factor(cell.row) }));
  const own = carryAt.get(c);
  const next = carryAt.get(c + 1);
  if (own !== undefined) terms.push({ at: own, factor: sign === "+" ? 1 : -1 });
  if (next !== undefined) terms.push({ at: next, factor: sign === "+" ? -10 : 10 });
  return { clue: columnPart(c), terms, total: 0, head: null };
}

/**
 * The column: its sign, + or -; its operands, 2 or 3 on a sum and 2 on a difference, each of 1 to 3
 * cells; and its result, of 1 to 3, each row from the left; at most one "?", at most six cells
 * hidden and letters together. Its places are the carry places from the left, then the cells, the
 * rows from the top, each from the left; a column whose every cell is given holds, as its sign says.
 */
export function readColumn(value: unknown, errors: SceneError[]): ColumnRead | undefined {
  const before = errors.length;
  const members = object(value, "/column", errors, ["sign", "operands", "result"]);
  if (members === undefined || errors.length > before) return undefined;
  const sign = members.sign as Sign;
  if (!signs.includes(sign)) {
    errors.push({ path: "/column/sign", message: `one of ${signs.join(", ")}` });
  }
  const most = sign === "-" ? minOperands : maxOperands;
  const items = array(members.operands, "/column/operands", errors, minOperands, most);
  const operands = (items ?? []).map((item, r) =>
    readRow(item, pointer("/column/operands", r), maxOperandCells, errors),
  );
  const result = readRow(members.result, "/column/result", maxResultCells, errors);
  if (errors.length > before || result === undefined) return undefined;
  const rows = [...(operands as Holds[][]), result];
  const width = Math.max(...rows.map((row) => row.length));
  const pathOf = (r: number, k: number): string =>
    r === rows.length - 1
      ? pointer("/column/result", k)
      : pointer(pointer("/column/operands", r), k);
  const carries = Array.from({ length: width - 1 }, (_, i) => width - i);
  const places: Spot[] = carries.map((c) => ({
    id: carryPart(c),
    column: c,
    holds: null,
    values: Array.from({ length: sign === "+" ? rows.length - 1 : 2 }, (_, n) => n),
    carry: true,
  }));
  const cells: { index: number; row: number; column: number; path: string }[] = [];
  rows.forEach((row, r) => {
    row.forEach((holds, k) => {
      const column = row.length - k;
      const lead = k === 0 && row.length > 1;
      const values = lead ? digits.slice(1) : digits;
      cells.push({ index: places.length, row: r + 1, column, path: pathOf(r, k) });
      places.push({ id: cellPart(r + 1, column), holds, values, row: r + 1, column } as Cell);
    });
  });
  const asked = cells.filter((cell) => (places[cell.index] as Spot).holds === "?");
  for (const cell of asked.slice(1)) errors.push({ path: cell.path, message: 'one "?" at most' });
  const letters = new Map<string, number[]>();
  for (const cell of cells) {
    const holds = (places[cell.index] as Spot).holds;
    if (isLetter(holds)) letters.set(holds, [...(letters.get(holds) ?? []), cell.index]);
  }
  const hidden = cells.filter((cell) => {
    const holds = (places[cell.index] as Spot).holds;
    return holds === null || holds === "?" || holds === STAR;
  });
  if (hidden.length + letters.size > maxUnknowns) {
    errors.push({
      path: "/column",
      message: `at most ${maxUnknowns} cells hidden and letters together`,
    });
  }
  if (rows.every((row) => row.every((holds) => typeof holds === "number"))) {
    const [first, ...rest] = (operands as Holds[][]).map(numberOf);
    const made =
      sign === "+"
        ? rest.reduce((all, n) => all + n, first as number)
        : (first as number) - (rest[0] as number);
    if (numberOf(result) !== made) {
      errors.push({
        path: "/column/result",
        message: `the ${sign === "+" ? "sum" : "difference"} of the operands, ${made}`,
      });
    }
  }
  if (errors.length > before) return undefined;
  const carryAt = new Map(carries.map((c, i) => [c, i]));
  const rules: Rule[] = [];
  for (let c = 1; c <= width; c++) rules.push(columnRule(c, sign, cells, rows.length, carryAt));
  for (const [, at] of letters) {
    const [first, ...later] = at as [number, ...number[]];
    for (const index of later) {
      rules.push({
        clue: (places[index] as Spot).id,
        terms: [
          { at: first, factor: 1 },
          { at: index, factor: -1 },
        ],
        total: 0,
        head: null,
      });
    }
  }
  const firsts = [...letters.values()].map((at) => at[0] as number);
  const distinct =
    firsts.length > 1 ? { clue: (places[firsts[1] as number] as Spot).id, places: firsts } : null;
  return {
    column: { sign, rows: rows.map((row) => row.length), width },
    places,
    rules,
    distinct,
  };
}
