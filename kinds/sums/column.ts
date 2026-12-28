// A sum, a difference or a product in columns, the fourth figure of sums: two or three operands
// over a rule, a product's the number over the one digit that multiplies it, the result under it, the ones lined up on the right. A cell holds a digit given, nothing — an
// empty box —, the "?", the digit a task asks, a star, a digit hidden on its own, or a letter, one
// digit wherever it stands, two letters two digits; a row of two cells or more never starts with
// 0. Over each column but the ones stands a carry place, which the child fills and a scene never
// gives: on a sum and a product the tens the column to its right carries over, on a difference the
// ten the column lends to the one on its right. Each column is a rule of the figure — its digits,
// each times its factor, with the carries added up to 0; of a product two rules, the digit written
// under the line and the tens carried on, each a table of times — and each later cell of a letter one too, itself the
// letter's first cell, so the goals, the supposition and the showings read a column as they read a
// wall.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Holds, Rule, Spot } from "./figure.js";

/** A column's sign: a sum, a difference of two operands, or a product of one by a digit. */
export type Sign = "+" | "-" | "×";
export const TIMES = "×";
export const signs: readonly Sign[] = ["+", "-", TIMES];

/** A cell's star: a digit hidden on its own. */
export const STAR = "*";

/** A letter of a cell: one capital letter. */
export const letterPattern = /^[A-Z]$/;

/** The fewest and the most operands of a sum, the most cells of an operand and of the result. */
export const minOperands = 2;
export const maxOperands = 3;
export const maxOperandCells = 4;
export const maxResultCells = 4;
/** The most cells of the number a product multiplies, and those of the digit under it. */
export const maxTimesCells = 3;
export const factorCells = 1;

/** The largest ten a column of a product carries on: 9 times 9 and 8 carried make 89. */
const maxCarried = 8;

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
export function readRow(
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

/** A cell laid among a figure's places: its index there, its row and column, and its path. */
export interface CellAt {
  readonly index: number;
  readonly row: number;
  readonly column: number;
  readonly path: string;
}

/** The rows' cells put after the places given, the rows from the top, each from the left. */
export function layCells(
  rows: readonly (readonly Holds[])[],
  places: Spot[],
  pathOf: (row: number, cell: number) => string,
): readonly CellAt[] {
  return rows.flatMap((row, r) =>
    row.map((holds, k): CellAt => {
      const column = row.length - k;
      const lead = k === 0 && row.length > 1;
      const values = lead ? digits.slice(1) : digits;
      const cell: Cell = { id: cellPart(r + 1, column), holds, values, row: r + 1, column };
      places.push(cell);
      return { index: places.length - 1, row: r + 1, column, path: pathOf(r, k) };
    }),
  );
}

/** A second "?" among the cells and those after it refused, each at its path. */
export function oneAsked(
  cells: readonly CellAt[],
  places: readonly Spot[],
  errors: SceneError[],
): void {
  const asked = cells.filter((cell) => (places[cell.index] as Spot).holds === "?");
  for (const cell of asked.slice(1)) errors.push({ path: cell.path, message: 'one "?" at most' });
}

/**
 * Each letter of the cells with the places it stands in; more cells hidden and letters together
 * than a figure takes refused at its path.
 */
export function lettersIn(
  cells: readonly CellAt[],
  places: readonly Spot[],
  path: string,
  errors: SceneError[],
): ReadonlyMap<string, readonly number[]> {
  const letters = new Map<string, number[]>();
  let hidden = 0;
  for (const { index } of cells) {
    const { holds } = places[index] as Spot;
    if (isLetter(holds)) letters.set(holds, [...(letters.get(holds) ?? []), index]);
    else if (typeof holds !== "number") hidden += 1;
  }
  if (hidden + letters.size > maxUnknowns) {
    const message = `at most ${maxUnknowns} cells hidden and letters together`;
    errors.push({ path, message });
  }
  return letters;
}

/** What each row's number is where every cell is given: its digits read from the left. */
export const numberOf = (row: readonly Holds[]): number =>
  row.reduce<number>((all, digit) => all * 10 + (digit as number), 0);

/**
 * A column's rule: its cells, each by its row's factor — on a sum the operands 1 and the result -1,
 * on a difference the first 1 and the second and the result -1 —; the carry over it and the one
 * over the column on its left, each with its factor; adding up to 0.
 */
function columnRule(
  c: number,
  sign: Exclude<Sign, typeof TIMES>,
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

/** The numbers a place may hold: the digit given, else those its spot allows. */
const valuesOf = ({ holds, values }: Spot): readonly number[] =>
  typeof holds === "number" ? [holds] : (values ?? digits);

/**
 * A column's two rules in a product, in the order a child works it: its digit times the one below,
 * and what is carried to it, write their ones under the line, and carry their tens over the next
 * column. A column past the number holds the carry alone; the last carries nothing.
 */
function timesRules(
  c: number,
  places: readonly Spot[],
  cells: readonly { readonly index: number; readonly row: number; readonly column: number }[],
  carryAt: ReadonlyMap<number, number>,
): Rule[] {
  const cell = (row: number, column: number) =>
    cells.find((of) => of.row === row && of.column === column)?.index;
  const digit = cell(1, c);
  const factor = digit === undefined ? undefined : cell(2, 1);
  const own = carryAt.get(c);
  const read = [digit, factor, own].filter((at) => at !== undefined);
  const made = read
    .reduce<number[][]>(
      (rows, at) => rows.flatMap((row) => valuesOf(places[at] as Spot).map((n) => [...row, n])),
      [[]],
    )
    .map((row) => {
      const of = (at: number | undefined) =>
        at === undefined ? 0 : (row[read.indexOf(at)] as number);
      return { row, all: of(digit) * of(factor) + of(own) };
    });
  const next = carryAt.get(c + 1);
  const result = cell(3, c);
  // Where nothing stands past the column, what it makes is one digit, and none where no digit is
  // written under the line.
  const kept = made.filter(
    ({ all }) => (next !== undefined || all < 10) && (result !== undefined || all % 10 === 0),
  );
  const rule = (written: number | undefined, writes: (all: number) => number): Rule => ({
    clue: columnPart(c),
    terms: [...read, ...(written === undefined ? [] : [written])].map((at) => ({ at, factor: 1 })),
    total: 0,
    head: null,
    rows: kept.map(({ row, all }) => (written === undefined ? row : [...row, writes(all)])),
  });
  return [
    rule(result, (all) => all % 10),
    ...(next === undefined ? [] : [rule(next, (all) => Math.floor(all / 10))]),
  ];
}

/**
 * The column: its sign, +, - or ×; its operands, 2 or 3 on a sum and 2 on a difference, each of 1 to
 * 4 cells, on a product a number of 1 to 3 over one digit; and its result, of 1 to 4, each row from the left; at most one "?", at most six cells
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
  const most = sign === "-" || sign === TIMES ? minOperands : maxOperands;
  const cellsOf = (r: number): number => {
    if (sign !== TIMES) return maxOperandCells;
    return r === 0 ? maxTimesCells : factorCells;
  };
  const items = array(members.operands, "/column/operands", errors, minOperands, most);
  const operands = (items ?? []).map((item, r) =>
    readRow(item, pointer("/column/operands", r), cellsOf(r), errors),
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
  // How many tens a carry place may hold, 0 among them.
  const carried = { "+": rows.length - 1, "-": 2, [TIMES]: maxCarried + 1 };
  const places: Spot[] = carries.map((c) => ({
    id: carryPart(c),
    column: c,
    holds: null,
    values: Array.from({ length: carried[sign] }, (_, n) => n),
    carry: true,
  }));
  const cells = layCells(rows, places, pathOf);
  oneAsked(cells, places, errors);
  // The ones of a product carry nothing in, so given whole they hold or do not, whatever the rest.
  const ones = rows.map((row) => row.at(-1));
  const written = (ones[0] as number) * (ones[1] as number);
  if (
    sign === TIMES &&
    ones.every((holds) => typeof holds === "number") &&
    !rows.every((row) => row.every((holds) => typeof holds === "number")) &&
    written % 10 !== ones[2]
  ) {
    const message = `the ones of the product, ${written % 10}`;
    errors.push({ path: pathOf(2, result.length - 1), message });
  }
  const letters = lettersIn(cells, places, "/column", errors);
  const named = { "+": "sum", "-": "difference", [TIMES]: "product" };
  if (rows.every((row) => row.every((holds) => typeof holds === "number"))) {
    const [first, ...rest] = (operands as Holds[][]).map(numberOf);
    const made = rest.reduce(
      (all, n) => (sign === "+" ? all + n : sign === TIMES ? all * n : all - n),
      first as number,
    );
    if (numberOf(result) !== made) {
      errors.push({
        path: "/column/result",
        message: `the ${named[sign]} of the operands, ${made}`,
      });
    }
  }
  if (errors.length > before) return undefined;
  const carryAt = new Map(carries.map((c, i) => [c, i]));
  const rules: Rule[] = [];
  for (let c = 1; c <= width; c++) {
    if (sign === TIMES) rules.push(...timesRules(c, places, cells, carryAt));
    else rules.push(columnRule(c, sign, cells, rows.length, carryAt));
  }
  for (const [, at] of letters) {
    const [first, ...later] = at as readonly [number, ...number[]];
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
