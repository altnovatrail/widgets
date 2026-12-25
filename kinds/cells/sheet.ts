// The sheet of the kind cells: rows and columns of cells, cells cut out, walls between cells, and
// the marks a cell, a node or a side of the grid carries — a colour, a number. A cell is named as
// the tasks of the course name it: its row by a letter from the top, A to Z, and its column by a number from the left, 1 to 26,
// so "B3" is the third cell of the second row. Inside, a cell is its index in reading order. A sheet
// may be a table of numbers: its cells numbered in reading order from a first number, so that a row
// of the table is a row of the sheet and the table's width the sheet's columns. Its cells may hold
// things, each by its ID, which no move changes; a thing that blocks makes its cell a stone. A sheet
// of rooms gives its doors in place of its walls: a wall stands on every side between two cells but
// a door. The quarters of its cells, the triangles their diagonals cut, may carry colours or be cut
// out, as a square card of triangles or the outline of a tangram figure is. A square to fill asks
// one empty cell, its "?", and may frame runs of cells with the sum of their numbers.
import { array, integer, isObject, map, object, pointer, string } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { readQuarters } from "./quarter.js";
import { isSheetNode, isSheetSide, nodeAt, nodePattern, sideAt, sidePattern } from "./side.js";
import { type Frame, readSquare } from "./square.js";
import { type CellThing, readCellThings } from "./things.js";

/** The colours a cell may carry, by name: the drawing gives each its tone. */
export const colors = ["red", "blue", "green", "yellow"] as const;
export type Color = (typeof colors)[number];

/** The most rows, as there are letters, and the most columns. */
export const maxSide = 26;

/** The greatest first number of a table of numbers: its numbers stay short enough to read in a cell. */
export const maxFirst = 9_999;

/** The greatest number a table of numbers holds, in its last cell. */
export const maxNumber = maxFirst + maxSide * maxSide - 1;

/** The whole form of a cell's name, as the schema has it. */
export const cellPattern = /^[A-Z]([1-9]|1[0-9]|2[0-6])$/;

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** What a cell carries: a colour, a whole number written in it, or both. */
export interface Mark {
  readonly color?: Color;
  readonly number?: number;
}

/**
 * The signs a node or a side may carry, by name, each a shape a punch cuts too: the drawing gives
 * each its figure.
 */
export const signs = ["sun", "star", "heart", "diamond"] as const;

/**
 * The shapes a punch cuts: a sign, a square or a cross, which look the same however their layer
 * lies, or a corner of its cell snipped off, the top left one upright, so that a corner of folded
 * paper opens as the hole or the notch its layers make.
 */
export const cutShapes = [...signs, "square", "cross", "corner"] as const;
export type Sign = (typeof cutShapes)[number];

/**
 * How each sign looks the same: in a mirror, its left and right changed, and after how many quarter
 * turns. A star with a point up and a heart with its tip down are the same in a mirror, a diamond
 * after a half turn too, a square and a cross after a quarter; the sun is drawn with a face, which
 * neither leaves as it was.
 */
const symmetric: Readonly<Record<Sign, { readonly mirror: boolean; readonly turns: number }>> = {
  sun: { mirror: false, turns: 4 },
  star: { mirror: true, turns: 4 },
  heart: { mirror: true, turns: 4 },
  diamond: { mirror: true, turns: 2 },
  square: { mirror: true, turns: 1 },
  cross: { mirror: true, turns: 1 },
  corner: { mirror: false, turns: 4 },
};

/**
 * The letters a node or a side may carry, a sign of their own written in the scene's language:
 * each one a mirror at its side leaves as it is, so that a picture's letters never differ only in
 * their facing — in Latin A H I M O T U V W X Y, in Cyrillic А Ж М Н О П Т Ф Х Ш.
 */
export const signLetters = [..."AHIMOTUVWXY", ..."АЖМНОПТФХШ"] as const;

/** The letters that look the same after a half turn too: H I O X, and Ж Н О Ф Х. */
const halfSame: ReadonlySet<string> = new Set([..."HIOX", ..."ЖНОФХ"]);
/** A Cyrillic letter that looks as a Latin one does, which a picture compares as that letter. */
const lookalike: Readonly<Record<string, string>> = {
  А: "A",
  Н: "H",
  М: "M",
  О: "O",
  Т: "T",
  Х: "X",
};

/** A sign drawn upright but where it is mirrored, then turned by quarters clockwise. */
export interface SignMark {
  readonly sign?: Sign;
  /** A letter in place of a sign, one of `signLetters`, laid as a sign is. */
  readonly letter?: string;
  /** Quarter turns clockwise, 1 to 3; upright where absent. */
  readonly turned?: number;
  /** Whether the sign is mirrored before it is turned; never false, left out instead. */
  readonly mirrored?: true;
}

/**
 * What a sign shows, one text for two ways of laying it that look alike, so that pictures compare
 * signs as a child sees them; "" where there is none.
 */
export function signShown(mark: SignMark): string {
  // A mirror at its side leaves every letter as it is, so only its turn shows.
  if (mark.letter !== undefined) {
    const letter = lookalike[mark.letter] ?? mark.letter;
    return `letter ${letter}|${(mark.turned ?? 0) % (halfSame.has(letter) ? 2 : 4)}`;
  }
  if (mark.sign === undefined) return "";
  const { turned, mirrored } = signLies(mark);
  return `${mark.sign}|${turned}|${mirrored}`;
}

/** How a sign lies as a child sees it: the quarters and the mirror that change how it looks. */
export function signLies(mark: SignMark): { readonly turned: number; readonly mirrored: boolean } {
  const turned = mark.turned ?? 0;
  const mirrored = mark.mirrored === true;
  if (mark.sign === undefined) return { turned, mirrored };
  // A corner mirrored is the next one as clock hands go, so which corner is off is all it shows.
  if (mark.sign === "corner") return { turned: (turned + (mirrored ? 1 : 0)) % 4, mirrored: false };
  const same = symmetric[mark.sign];
  return { turned: turned % same.turns, mirrored: mirrored && !same.mirror };
}

/**
 * What a node or a side carries: a cell's mark, or a sign beside it or alone, drawn upright but
 * where it is mirrored, its left and right changed, and then turned by quarters clockwise, as a
 * card turned or seen in a mirror shows it.
 */
export interface PlaceMark extends Mark, SignMark {}

/** A shape in the middle of a square, of a colour, as a clear card shows one beside its colours. */
export interface CellSign extends SignMark {
  readonly sign: Sign;
  readonly color: Color;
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
  /** The marks the scene gives nodes of the grid, by their names; none where it gives none. */
  readonly nodeMarks?: ReadonlyMap<string, PlaceMark>;
  /** The marks the scene gives sides of cells, by their names; none where it gives none. */
  readonly sideMarks?: ReadonlyMap<string, PlaceMark>;
  /**
   * The number of the first cell, A1, where the sheet is a table of numbers: each cell holds the
   * number after the one before it in reading order, a hole too, though nothing lies on it.
   */
  readonly first?: number;
  /** The things the scene names, by their IDs; none where it names none. */
  readonly things?: ReadonlyMap<string, CellThing>;
  /** The ID of the thing each cell holds, by the cell's index; none where no cell holds one. */
  readonly holds?: ReadonlyMap<number, string>;
  /**
   * The cells that hold a thing that blocks, by index: no figure steps on a stone — a piece, the
   * strip and a path stop before it, as at a hole; none where no thing blocks.
   */
  readonly stones?: ReadonlySet<number>;
  /**
   * The colours of quarters of cells, by the quarter's index, its cell's index times four and its
   * side's place, top, right, bottom, left; none where the scene gives none.
   */
  readonly quarterColors?: ReadonlyMap<number, Color>;
  /** The quarters cut out, by index: no figure of quarters lies on one; none where none is cut. */
  readonly quarterHoles?: ReadonlySet<number>;
  /**
   * The holes a punch went through, by the cell's index, each of its sign's shape, round where it
   * has none: what a picture of paper punched and opened shows; none where none is punched.
   */
  readonly punches?: ReadonlyMap<number, SignMark>;
  /**
   * The shapes in the middle of squares, by the cell's index, each a sign of a colour in a square
   * that has no colour of its own: what a clear card and its picture show; none where none is.
   */
  readonly signs?: ReadonlyMap<number, CellSign>;
  /** The cell asked, the "?", by index: an empty cell; none where the scene asks none. */
  readonly asked?: number;
  /** The frames of a sum, on a sheet whose things are cards of numbers; none where it has none. */
  readonly frames?: readonly Frame[];
}

/** Whether a cell is a stone: it holds a thing that blocks. */
export const isStone = (sheet: Sheet, cell: number): boolean => sheet.stones?.has(cell) === true;

/** A state of the kind: the cells' marks under "marks", and a member for each operation that keeps one. */
export type State = { readonly [member: string]: Json };

/** The names of a sheet's cells by index, and each cell's index by its name. */
interface Names {
  readonly names: readonly string[];
  readonly index: ReadonlyMap<string, number>;
}

// Worked out once for each sheet, since every move names cells: a sheet never changes once read.
const namesBySheet = new WeakMap<Sheet, Names>();

function namesOf(sheet: Sheet): Names {
  let found = namesBySheet.get(sheet);
  if (found === undefined) {
    const names: string[] = [];
    const index = new Map<string, number>();
    for (let cell = 0; cell < sheet.rows * sheet.cols; cell++) {
      const name = `${letters[Math.floor(cell / sheet.cols)]}${(cell % sheet.cols) + 1}`;
      names.push(name);
      index.set(name, cell);
    }
    found = { names, index };
    namesBySheet.set(sheet, found);
  }
  return found;
}

/** The name of a cell of the sheet by its index. */
export function cellName(sheet: Sheet, index: number): string {
  return namesOf(sheet).names[index] as string;
}

/** The index of a cell by its name, or undefined where the name is malformed or off the sheet. */
export function cellAt(sheet: Sheet, name: string): number | undefined {
  // The sheet's own names are the canonical ones: a name the pattern refuses, as "A01", is none.
  return namesOf(sheet).index.get(name);
}

/**
 * The first number of a table of numbers, where the sheet is one; else undefined, with an error at
 * path whose words end in what: why what is read there needs the numbers.
 */
export function readTable(
  sheet: Sheet,
  path: string,
  errors: SceneError[],
  what: string,
): number | undefined {
  if (sheet.first === undefined) {
    errors.push({ path, message: `the sheet gives no numbers: ${what}` });
  }
  return sheet.first;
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
  return readColorNumber(o, path, errors, before);
}

/** The colour and the number of a mark read as an object; undefined where errors came since before. */
function readColorNumber(
  o: Readonly<Record<string, unknown>>,
  path: string,
  errors: SceneError[],
  before: number,
): Mark | undefined {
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
 * A node's or a side's mark: a cell's, or a sign with it or alone, turned 0 to 3 quarters and
 * mirrored or not, which only a sign may be.
 */
export function readPlaceMark(
  value: unknown,
  path: string,
  errors: SceneError[],
): PlaceMark | undefined {
  const before = errors.length;
  const o = object(
    value,
    path,
    errors,
    [],
    ["color", "number", "sign", "letter", "turned", "mirrored"],
  );
  if (o === undefined) {
    return undefined;
  }
  if (
    o.color === undefined &&
    o.number === undefined &&
    o.sign === undefined &&
    o.letter === undefined
  ) {
    errors.push({ path, message: "a colour, a number, a sign or a letter, or more than one" });
    return undefined;
  }
  if (o.sign !== undefined && o.letter !== undefined) {
    errors.push({ path: pointer(path, "letter"), message: "a sign or a letter, not both" });
    return undefined;
  }
  const sign = readSign(o, path, errors, true);
  const mark = readColorNumber(o, path, errors, before);
  return mark === undefined || sign === undefined ? undefined : { ...mark, ...sign };
}

/**
 * The sign of a mark read as an object, or its letter where a letter may stand in its place, with
 * its turn and its mirror; {} where it has none.
 */
export function readSign(
  o: Readonly<Record<string, unknown>>,
  path: string,
  errors: SceneError[],
  lettered = false,
  of: readonly Sign[] = signs,
): SignMark | undefined {
  const before = errors.length;
  const sign =
    o.sign === undefined
      ? undefined
      : (string(o.sign, pointer(path, "sign"), errors, of, `one of ${of.join(", ")}`) as
          | Sign
          | undefined);
  const letter =
    !lettered || o.letter === undefined
      ? undefined
      : string(
          o.letter,
          pointer(path, "letter"),
          errors,
          signLetters,
          `a letter a mirror leaves as it is, one of ${signLetters.join(" ")}`,
        );
  const turned =
    o.turned === undefined ? 0 : integer(o.turned, pointer(path, "turned"), errors, 0, 3);
  if (o.mirrored !== undefined && typeof o.mirrored !== "boolean") {
    errors.push({ path: pointer(path, "mirrored"), message: "true or false" });
  }
  for (const member of ["turned", "mirrored"]) {
    if (o[member] !== undefined && o.sign === undefined && (!lettered || o.letter === undefined)) {
      errors.push({
        path: pointer(path, member),
        message: lettered
          ? "only a sign or a letter is turned or mirrored"
          : "only a sign is turned or mirrored",
      });
    }
  }
  if (errors.length > before) {
    return undefined;
  }
  return {
    ...(sign === undefined ? {} : { sign }),
    ...(letter === undefined ? {} : { letter }),
    ...(turned === 0 || turned === undefined ? {} : { turned }),
    ...(o.mirrored === true ? { mirrored: true as const } : {}),
  };
}

/**
 * The holes punched through the sheet, by the cell's name: each on a cell that is no hole, its
 * shape a sign, turned and mirrored as a sign is, or round where it names none.
 */
function readPunches(
  bare: Sheet,
  value: unknown,
  path: string,
  errors: SceneError[],
): ReadonlyMap<number, SignMark> {
  const punches = new Map<number, SignMark>();
  const members = value === undefined ? {} : (map(value, path, errors) ?? {});
  for (const [name, item] of Object.entries(members)) {
    const at = pointer(path, name);
    const cell = readCell(bare, name, at, errors);
    const o = object(item, at, errors, [], ["sign", "turned", "mirrored"]);
    const sign = o === undefined ? undefined : readSign(o, at, errors, false, cutShapes);
    if (cell !== undefined && bare.holes.has(cell)) {
      errors.push({ path: at, message: "a punch through a hole: no paper is there" });
    } else if (cell !== undefined && sign !== undefined) {
      punches.set(cell, sign);
    }
  }
  return punches;
}

/**
 * The shapes in squares, by the cell's name: each a sign of a colour, turned and mirrored as a sign
 * is, on a cell that is no hole and has no colour of its own, whole or of a quarter.
 */
function readCellSigns(
  placed: Sheet,
  quarters: ReadonlyMap<number, Color>,
  value: unknown,
  path: string,
  errors: SceneError[],
): ReadonlyMap<number, CellSign> {
  const found = new Map<number, CellSign>();
  const members = value === undefined ? {} : (map(value, path, errors) ?? {});
  for (const [name, item] of Object.entries(members)) {
    const before = errors.length;
    const at = pointer(path, name);
    const cell = readCell(placed, name, at, errors);
    const o = object(item, at, errors, ["sign", "color"], ["turned", "mirrored"]);
    const sign = o === undefined ? undefined : readSign(o, at, errors);
    const color =
      o === undefined
        ? undefined
        : string(o.color, pointer(at, "color"), errors, colors, `one of ${colors.join(", ")}`);
    if (cell === undefined || sign?.sign === undefined || errors.length > before) continue;
    const painted =
      placed.marks.get(cell)?.color !== undefined ||
      [0, 1, 2, 3].some((side) => quarters.has(cell * 4 + side));
    if (placed.holes.has(cell)) {
      errors.push({ path: at, message: "a shape on a hole: no card is there" });
    } else if (painted) {
      errors.push({ path: at, message: "a shape in a square with a colour of its own" });
    } else found.set(cell, { ...sign, sign: sign.sign, color: color as Color });
  }
  return found;
}

/**
 * The sheet of a scene: its size, its holes — never every cell —, its walls between cells side by
 * side and off the holes, and the marks of its cells, none on a hole, and of its nodes and sides,
 * none beside holes alone; no cell named twice; and the first number, where it is a table of numbers.
 */
export function readSheet(value: unknown, path: string, errors: SceneError[]): Sheet | undefined {
  const before = errors.length;
  const o = object(
    value,
    path,
    errors,
    ["rows", "cols"],
    [
      ...["holes", "walls", "doors", "marks", "node_marks", "side_marks", "numbers", "things"],
      ...["holds", "quarter_colors", "quarter_holes", "punches", "signs", "asked", "frames"],
    ],
  );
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

  const walls = readWalls(bare, holes, o.walls, pointer(path, "walls"), errors, "wall");
  if (o.doors !== undefined) {
    const doorsPath = pointer(path, "doors");
    if (o.walls !== undefined) {
      errors.push({
        path: doorsPath,
        message: "doors beside walls: a sheet of rooms has a wall on every side but a door",
      });
    }
    const doors = readWalls(bare, holes, o.doors, doorsPath, errors, "door");
    walls.clear();
    for (let a = 0; a < rows * cols; a++) {
      for (const b of [a + 1, a + cols]) {
        const room = !holes.has(a) && !holes.has(b) && sideBySide(bare, a, b);
        if (b < rows * cols && room && !doors.has(wallKey(a, b))) walls.add(wallKey(a, b));
      }
    }
  }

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

  const placed: Sheet = { ...bare, holes };
  const quarters = readQuarters(
    { ...placed, marks },
    o.quarter_colors,
    o.quarter_holes,
    path,
    errors,
    colors,
  );
  const nodeMarks = readPlaceMarks(o.node_marks, pointer(path, "node_marks"), errors, {
    pattern: nodePattern,
    what: "a node's name, as v1:h1",
    on: (name) => {
      const node = nodeAt(placed, name);
      return node !== undefined && isSheetNode(placed, node);
    },
  });
  const sideMarks = readPlaceMarks(o.side_marks, pointer(path, "side_marks"), errors, {
    pattern: sidePattern,
    what: "a side's name, as v1:A or h1:1",
    on: (name) => {
      const side = sideAt(placed, name);
      return side !== undefined && isSheetSide(placed, side);
    },
  });

  let first: number | undefined;
  if (o.numbers !== undefined) {
    const numbersPath = pointer(path, "numbers");
    const numbers = object(o.numbers, numbersPath, errors, ["first"]);
    first =
      numbers === undefined
        ? undefined
        : integer(numbers.first, pointer(numbersPath, "first"), errors, 0, maxFirst);
  }

  const punches = readPunches(placed, o.punches, pointer(path, "punches"), errors);
  const cellSigns = readCellSigns(
    { ...placed, marks },
    quarters.colors,
    o.signs,
    pointer(path, "signs"),
    errors,
  );

  const things = readCellThings(
    o.things,
    o.holds,
    path,
    errors,
    (cell, at) => readCell(bare, cell, at, errors),
    holes,
  );

  const cellOf = (cell: unknown, at: string) => readCell(bare, cell, at, errors);
  const square = readSquare(
    { cols, holes, things: things?.things, holds: things?.holds, cellOf },
    o.asked,
    o.frames,
    path,
    errors,
  );

  if (errors.length > before || things === undefined || square === undefined) {
    return undefined;
  }
  const stones = new Set(
    [...things.holds].filter(([, id]) => things.blocking.has(id)).map(([cell]) => cell),
  );
  return {
    rows,
    cols,
    holes,
    walls,
    marks,
    ...(nodeMarks.size > 0 ? { nodeMarks } : {}),
    ...(sideMarks.size > 0 ? { sideMarks } : {}),
    ...(first === undefined ? {} : { first }),
    ...(things.things.size > 0 ? { things: things.things } : {}),
    ...(things.holds.size > 0 ? { holds: things.holds } : {}),
    ...(stones.size > 0 ? { stones } : {}),
    ...(quarters.colors.size > 0 ? { quarterColors: quarters.colors } : {}),
    ...(quarters.holes.size > 0 ? { quarterHoles: quarters.holes } : {}),
    ...(punches.size > 0 ? { punches } : {}),
    ...(cellSigns.size > 0 ? { signs: cellSigns } : {}),
    ...square,
  };
}

/**
 * The walls, or the doors of a sheet of rooms, by their keys: each between two cells side by side,
 * neither a hole, none named twice; doors are at least one.
 */
function readWalls(
  bare: Sheet,
  holes: ReadonlySet<number>,
  value: unknown,
  path: string,
  errors: SceneError[],
  what: "wall" | "door",
): Set<string> {
  const walls = new Set<string>();
  const list = value === undefined ? [] : array(value, path, errors, what === "door" ? 1 : 0);
  list?.forEach((item, i) => {
    const at = pointer(path, i);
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
      errors.push({ path: at, message: `a ${what} stands between two cells that share a side` });
    } else if (holes.has(a) || holes.has(b)) {
      errors.push({ path: at, message: `a ${what} beside a hole: nothing crosses a hole anyway` });
    } else if (walls.has(wallKey(a, b))) {
      errors.push({ path: at, message: `a ${what} named twice` });
    }
    walls.add(wallKey(a, b));
  });
  return walls;
}

/**
 * The marks of nodes or of sides, by the place's name: each name matches the pattern, which
 * admits one name for each place, and names a place on the sheet with a cell beside it that is no
 * hole.
 */
function readPlaceMarks(
  value: unknown,
  path: string,
  errors: SceneError[],
  places: { readonly pattern: RegExp; readonly what: string; on(name: string): boolean },
): ReadonlyMap<string, PlaceMark> {
  const marks = new Map<string, PlaceMark>();
  const members = value === undefined ? {} : (map(value, path, errors) ?? {});
  for (const [name, item] of Object.entries(members)) {
    const at = pointer(path, name);
    const mark = readPlaceMark(item, at, errors);
    if (string(name, at, errors, places.pattern, places.what) === undefined) continue;
    if (!places.on(name)) {
      errors.push({ path: at, message: "off the sheet, or beside holes alone: a mark on nothing" });
    } else if (mark !== undefined) {
      marks.set(name, mark);
    }
  }
  return marks;
}

/** The marks as a state holds them: a member for each marked cell, by its name. */
export function marksJson(sheet: Sheet, marks: ReadonlyMap<number, Mark>): Json {
  const { names } = namesOf(sheet);
  const json: Record<string, Json> = {};
  for (const cell of [...marks.keys()].sort((a, b) => a - b)) {
    // A mark is never changed once made, so a state shares the marks of the cells a move leaves.
    json[names[cell] as string] = marks.get(cell) as Json;
  }
  return json;
}

/** Whether a value is a mark as a state holds it: a colour, a whole number, or both, and no more. */
function isMark(value: unknown): value is Mark {
  if (!isObject(value)) {
    return false;
  }
  const members = Object.keys(value);
  return (
    members.length > 0 &&
    members.every((member) =>
      member === "color"
        ? (colors as readonly unknown[]).includes(value.color)
        : member === "number" && Number.isSafeInteger(value.number),
    )
  );
}

// The marks of each state read so far, by the object of its member "marks", for each sheet: every
// move from a state and its goal read the same marks, and a state is never changed once made.
const marksBySheet = new WeakMap<Sheet, WeakMap<object, ReadonlyMap<number, Mark>>>();

/**
 * The marks of a state, by cell. A member that is no cell of the sheet, a cell cut out or no mark
 * is left out: a state reported from outside the kind may hold one, and no rule counts it. The
 * marks of a state are read once and shared, so a rule that changes them copies the map first.
 */
export function marksOf(sheet: Sheet, state: State): ReadonlyMap<number, Mark> {
  const json = state.marks;
  if (!isObject(json)) {
    return new Map();
  }
  let bySheet = marksBySheet.get(sheet);
  if (bySheet === undefined) {
    bySheet = new WeakMap();
    marksBySheet.set(sheet, bySheet);
  }
  let marks = bySheet.get(json);
  if (marks === undefined) {
    const read = new Map<number, Mark>();
    for (const [name, item] of Object.entries(json)) {
      const cell = cellAt(sheet, name);
      if (cell !== undefined && !sheet.holes.has(cell) && isMark(item)) {
        read.set(cell, item);
      }
    }
    marks = read;
    bySheet.set(json, marks);
  }
  return marks;
}
