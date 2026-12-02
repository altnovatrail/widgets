// The sheet of the kind cells: rows and columns of cells, cells cut out, walls between cells, and
// the marks a cell carries — a colour, a number. A cell is named as the tasks of the course name
// it: its row by a letter from the top, A to Z, and its column by a number from the left, 1 to 26,
// so "B3" is the third cell of the second row. Inside, a cell is its index in reading order.
import { array, integer, isObject, map, object, pointer, string } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";

/** The colours a cell may carry, by name: the drawing gives each its tone. */
export const colors = ["red", "blue", "green", "yellow"] as const;
export type Color = (typeof colors)[number];

/** The most rows, as there are letters, and the most columns. */
export const maxSide = 26;

/** The whole form of a cell's name, as the schema has it. */
export const cellPattern = /^[A-Z]([1-9]|1[0-9]|2[0-6])$/;

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** What a cell carries: a colour, a whole number written in it, or both. */
export interface Mark {
  readonly color?: Color;
  readonly number?: number;
}

export interface Sheet {
  readonly rows: number;
  readonly cols: number;
  /** The cells cut out: nothing lies on them, and nothing passes through them. */
  readonly holes: ReadonlySet<number>;
  /** The walls, each between two cells side by side, by wallKey. */
  readonly walls: ReadonlySet<string>;
  /** The marks the scene gives its cells. */
  readonly marks: ReadonlyMap<number, Mark>;
}

/** A state of the kind: the cells' marks under "marks", and a member for each operation that keeps one. */
export type State = { readonly [member: string]: Json };

export function cellName(sheet: Sheet, index: number): string {
  return `${letters[Math.floor(index / sheet.cols)]}${(index % sheet.cols) + 1}`;
}

/** The index of a cell by its name, or undefined where the name is malformed or off the sheet. */
export function cellAt(sheet: Sheet, name: string): number | undefined {
  if (!cellPattern.test(name)) {
    return undefined;
  }
  const row = letters.indexOf(name.charAt(0));
  const col = Number(name.slice(1)) - 1;
  return row < sheet.rows && col < sheet.cols ? row * sheet.cols + col : undefined;
}

/** Whether two cells share a side. */
export function sideBySide(sheet: Sheet, a: number, b: number): boolean {
  const [ra, ca] = [Math.floor(a / sheet.cols), a % sheet.cols];
  const [rb, cb] = [Math.floor(b / sheet.cols), b % sheet.cols];
  return Math.abs(ra - rb) + Math.abs(ca - cb) === 1;
}

/** The key of the wall between two cells, the same whichever comes first. */
export function wallKey(a: number, b: number): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

/** Whether a step from one cell to the other is open: side by side, no hole, no wall between. */
export function isOpen(sheet: Sheet, a: number, b: number): boolean {
  return (
    sideBySide(sheet, a, b) &&
    !sheet.holes.has(a) &&
    !sheet.holes.has(b) &&
    !sheet.walls.has(wallKey(a, b))
  );
}

/** A cell of the sheet, by its name. */
export function readCell(
  sheet: Sheet,
  value: unknown,
  path: string,
  errors: SceneError[],
): number | undefined {
  const name = string(value, path, errors, cellPattern, "a cell's name, as A1");
  if (name === undefined) {
    return undefined;
  }
  const index = cellAt(sheet, name);
  if (index === undefined) {
    errors.push({ path, message: `no cell ${name} on a sheet of ${sheet.rows} × ${sheet.cols}` });
  }
  return index;
}

/** A cell's mark: a colour, a whole number, or both. */
export function readMark(value: unknown, path: string, errors: SceneError[]): Mark | undefined {
  const before = errors.length;
  const o = object(value, path, errors, [], ["color", "number"]);
  if (o === undefined) {
    return undefined;
  }
  if (Object.keys(o).length === 0) {
    errors.push({ path, message: "a colour, a number, or both" });
    return undefined;
  }
  const color =
    o.color === undefined
      ? undefined
      : (string(o.color, pointer(path, "color"), errors, colors, `one of ${colors.join(", ")}`) as
          | Color
          | undefined);
  const number =
    o.number === undefined
      ? undefined
      : integer(
          o.number,
          pointer(path, "number"),
          errors,
          Number.MIN_SAFE_INTEGER,
          Number.MAX_SAFE_INTEGER,
        );
  if (errors.length > before) {
    return undefined;
  }
  return { ...(color === undefined ? {} : { color }), ...(number === undefined ? {} : { number }) };
}

/**
 * The sheet of a scene: its size, its holes — never every cell —, its walls between cells side by
 * side and off the holes, and the marks of its cells, none on a hole; no cell named twice.
 */
export function readSheet(value: unknown, path: string, errors: SceneError[]): Sheet | undefined {
  const before = errors.length;
  const o = object(value, path, errors, ["rows", "cols"], ["holes", "walls", "marks"]);
  if (o === undefined) {
    return undefined;
  }
  const rows = integer(o.rows, pointer(path, "rows"), errors, 1, maxSide);
  const cols = integer(o.cols, pointer(path, "cols"), errors, 1, maxSide);
  if (rows === undefined || cols === undefined) {
    return undefined;
  }
  const bare: Sheet = { rows, cols, holes: new Set(), walls: new Set(), marks: new Map() };

  const holes = new Set<number>();
  const holesPath = pointer(path, "holes");
  const holeList = o.holes === undefined ? [] : array(o.holes, holesPath, errors);
  holeList?.forEach((item, i) => {
    const cell = readCell(bare, item, pointer(holesPath, i), errors);
    if (cell !== undefined && holes.has(cell)) {
      errors.push({ path: pointer(holesPath, i), message: "a hole named twice" });
    }
    if (cell !== undefined) {
      holes.add(cell);
    }
  });
  if (holes.size === rows * cols) {
    errors.push({ path: holesPath, message: "every cell a hole: the sheet would have none" });
  }

  const walls = new Set<string>();
  const wallsPath = pointer(path, "walls");
  const wallList = o.walls === undefined ? [] : array(o.walls, wallsPath, errors);
  wallList?.forEach((item, i) => {
    const at = pointer(wallsPath, i);
    const pair = array(item, at, errors, 2, 2);
    if (pair === undefined) {
      return;
    }
    const a = readCell(bare, pair[0], pointer(at, 0), errors);
    const b = readCell(bare, pair[1], pointer(at, 1), errors);
    if (a === undefined || b === undefined) {
      return;
    }
    if (!sideBySide(bare, a, b)) {
      errors.push({ path: at, message: "a wall stands between two cells that share a side" });
    } else if (holes.has(a) || holes.has(b)) {
      errors.push({ path: at, message: "a wall beside a hole: nothing crosses a hole anyway" });
    } else if (walls.has(wallKey(a, b))) {
      errors.push({ path: at, message: "a wall named twice" });
    }
    walls.add(wallKey(a, b));
  });

  const marks = new Map<number, Mark>();
  const marksPath = pointer(path, "marks");
  const markMap = o.marks === undefined ? {} : map(o.marks, marksPath, errors);
  for (const [name, item] of Object.entries(markMap ?? {})) {
    const at = pointer(marksPath, name);
    const cell = readCell(bare, name, at, errors);
    const mark = readMark(item, at, errors);
    if (cell !== undefined && holes.has(cell)) {
      errors.push({ path: at, message: "a mark on a hole" });
    } else if (cell !== undefined && mark !== undefined) {
      marks.set(cell, mark);
    }
  }

  return errors.length > before ? undefined : { rows, cols, holes, walls, marks };
}

/** The marks as a state holds them: a member for each marked cell, by its name. */
export function marksJson(sheet: Sheet, marks: ReadonlyMap<number, Mark>): Json {
  const json: Record<string, Json> = {};
  for (const cell of [...marks.keys()].sort((a, b) => a - b)) {
    const mark = marks.get(cell) as Mark;
    json[cellName(sheet, cell)] = { ...mark };
  }
  return json;
}

/**
 * The marks of a state, by cell. A member that is no cell of the sheet, a cell cut out or no mark
 * is left out: a state reported from outside the kind may hold one, and no rule counts it.
 */
export function marksOf(sheet: Sheet, state: State): Map<number, Mark> {
  const marks = new Map<number, Mark>();
  const json = state.marks;
  if (!isObject(json)) {
    return marks;
  }
  for (const [name, item] of Object.entries(json)) {
    const cell = cellAt(sheet, name);
    const mark = readMark(item, "", []);
    if (cell !== undefined && !sheet.holes.has(cell) && mark !== undefined) {
      marks.set(cell, mark);
    }
  }
  return marks;
}
