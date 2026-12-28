// A rectangle of a grid by its lines: two upright lines and two level ones make one, so a grid has as
// many rectangles as pairs of upright lines times pairs of level ones. A tap chooses a line and lets
// it go; of a third of a kind it takes the place of the nearer of the two, so that the pairs of one
// line with each of the others are gone through by a tap each, 1 and 2, 1 and 3, 1 and 4. The state
// keeps the lines chosen, in the grid's order, not the order of the taps. The goals count: read off
// the count of lines, with no search.
import { integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import type { Goal, Operation, Schema } from "./operation.js";
import { cellPattern, readCell, type Sheet, type State } from "./sheet.js";

/** The name of the operation and of the member of the state it keeps. */
export const LINES = "lines";

/** The least columns, and the most rows and columns, of a grid whose lines are chosen. */
export const minGrid = 2;
export const maxGrid = 6;

/**
 * The whole form of a line's name, the sheet's edges among them, as a side's and a node's name has
 * it: v0 the left edge, v<cols> the right one, h0 the top edge, h<rows> the bottom one.
 */
export const gridLinePattern = /^[vh][0-6]$/;

export interface LinesOptions {
  /** Whether the pairs of lines stand beside the grid as two small tables. */
  readonly table?: true;
}

/** The names of a sheet's lines, the upright ones from the left, then the level ones from the top. */
export const linesOfGrid = (sheet: Sheet): readonly string[] => [
  ...Array.from({ length: sheet.cols + 1 }, (_, k) => `v${k}`),
  ...Array.from({ length: sheet.rows + 1 }, (_, k) => `h${k}`),
];

/** The lines a state holds chosen, by their places from 0, upright and level, each ascending. */
export interface Chosen {
  readonly upright: readonly number[];
  readonly level: readonly number[];
}

const placesIn = (names: readonly string[], kind: "v" | "h"): readonly number[] =>
  names
    .filter((name) => name.startsWith(kind))
    .map((name) => Number(name.slice(1)))
    .sort((a, b) => a - b);

/**
 * The lines named, two of a kind at most and none twice, or undefined where they are no such list
 * of the sheet's lines: a state reported from outside the kind may hold one.
 */
function chosenIn(sheet: Sheet, value: unknown): Chosen | undefined {
  const lines = linesOfGrid(sheet);
  if (!Array.isArray(value) || new Set(value).size < value.length) return undefined;
  if (!value.every((name) => lines.includes(name))) return undefined;
  const found = { upright: placesIn(value, "v"), level: placesIn(value, "h") };
  return found.upright.length > 2 || found.level.length > 2 ? undefined : found;
}

/** The lines a state holds chosen, or undefined where its member is none of the scene's. */
export const linesChosen = (sheet: Sheet, state: State): Chosen | undefined =>
  chosenIn(sheet, state[LINES]);

const chosenJson = ({ upright, level }: Chosen): Json => [
  ...upright.map((k) => `v${k}`),
  ...level.map((k) => `h${k}`),
];

/** A rectangle by the lines it lies between, or undefined where the lines chosen make none. */
export function rectangleOf(chosen: Chosen | undefined):
  | {
      readonly left: number;
      readonly right: number;
      readonly top: number;
      readonly bottom: number;
    }
  | undefined {
  const [left, right] = chosen?.upright ?? [];
  const [top, bottom] = chosen?.level ?? [];
  return left === undefined || right === undefined || top === undefined || bottom === undefined
    ? undefined
    : { left, right, top, bottom };
}

/** The lines of a kind once one is tapped: let go, added, or in place of the nearer of the two. */
function tapped(chosen: readonly number[], k: number): readonly number[] {
  if (chosen.includes(k)) return chosen.filter((other) => other !== k);
  const [a, b] = chosen;
  if (a === undefined || b === undefined) return [...chosen, k].sort((x, y) => x - y);
  // Midway between them it takes the second's place, so the first stays while its pairs are tried.
  const stays = Math.abs(k - a) < Math.abs(k - b) ? b : a;
  return [stays, k].sort((x, y) => x - y);
}

const lineSchema = (description: string): Schema => ({
  description,
  type: "string",
  pattern: gridLinePattern.source,
});

const linesSchema = (description: string): Schema => ({
  description,
  type: "array",
  items: lineSchema("A line."),
  maxItems: 4,
  uniqueItems: true,
});

export const lines: Operation<LinesOptions> = {
  name: LINES,
  schema: {
    options: {
      description: `The lines of the grid as parts, two upright and two level ones to choose, with the rectangle between them; on a sheet of 1 to ${maxGrid} rows and ${minGrid} to ${maxGrid} columns with nothing on it but paint.`,
      type: "object",
      properties: {
        table: {
          description:
            "Whether the pairs of upright lines and the pairs of level ones stand under the grid as two small tables, the pair chosen marked in each.",
          const: true,
        },
      },
      unevaluatedProperties: false,
    },
    move: {
      description:
        "One of two: a line tapped, chosen or let go, a third of a kind in place of the nearer of the two; or the lines chosen all at once, as a fork's option supposes them.",
      type: "object",
      properties: {
        line: lineSchema('The line, "v0" the left edge, "h0" the top one.'),
        suppose: linesSchema("The lines chosen, two upright and two level ones at most."),
      },
      minProperties: 1,
      maxProperties: 1,
      unevaluatedProperties: false,
    },
    state: {
      member: LINES,
      schema: linesSchema(
        "The lines chosen, the upright ones from the left, then the level ones from the top, two of a kind at most.",
      ),
    },
  },

  flat: true,
  // The ends of the lines stand round the grid as what is tapped: the flat panel lays them alone.
  flatApart: [
    ...["overlay", "choose", "step", "path", "cut", "paper", "polyomino", "strip", "card"],
    ...["pile", "fill", "candidates", "count_from", "lay_on", "walk_option", "factors"],
  ].map((name) => ({
    name,
    why: "a tap chooses a line of the grid, and the flat panel lays the lines alone",
  })),

  read(value, sheet, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, [], ["table"]);
    if (o?.table !== undefined && o.table !== true) {
      errors.push({ path: pointer(path, "table"), message: "true, or left out" });
    }
    const { rows, cols, holes, walls, marks: _, ...more } = sheet;
    const sized = rows <= maxGrid && cols >= minGrid && cols <= maxGrid;
    if (!sized || holes.size + walls.size + Object.keys(more).length > 0) {
      errors.push({
        path,
        message: `a sheet of 1 to ${maxGrid} rows and ${minGrid} to ${maxGrid} columns, with nothing on it but paint`,
      });
    }
    if (errors.length > before || o === undefined) return undefined;
    return o.table === true ? { table: true } : {};
  },

  // Only the flat panel lays the ends of the lines, and alone.
  bind(options, { flat, options: offered }, path, errors) {
    if (flat !== true) {
      errors.push({
        path,
        message: "lines to choose on the table: only a scene seen flat lays them",
      });
    } else if (offered !== undefined) {
      errors.push({
        path,
        message: "lines to choose beside a task's options: the flat panel lays the lines alone",
      });
    } else return options;
    return undefined;
  },

  start: (): Json => [],

  play(sheet, _options, state, move): Played<State> {
    const o = isObject(move) ? move : {};
    const [name, more] = Object.keys(o);
    if (more !== undefined || (name !== "line" && name !== "suppose")) {
      return { ok: false, reason: "not-a-move" };
    }
    if (name === "suppose") {
      const chosen = chosenIn(sheet, o.suppose);
      return chosen === undefined
        ? { ok: false, reason: "not-lines" }
        : { ok: true, state: { ...state, [LINES]: chosenJson(chosen) } };
    }
    const line = o.line;
    if (typeof line !== "string" || !linesOfGrid(sheet).includes(line)) {
      return { ok: false, reason: "not-lines" };
    }
    const chosen = linesChosen(sheet, state);
    if (chosen === undefined) return { ok: false, reason: "not-lines" };
    const kind = line.startsWith("v") ? "upright" : "level";
    const next = { ...chosen, [kind]: tapped(chosen[kind], Number(line.slice(1))) };
    return { ok: true, state: { ...state, [LINES]: chosenJson(next) } };
  },

  // A supposition leads to a state the learner's taps reach, so the search tries none.
  moves: (sheet) => linesOfGrid(sheet).map((line) => ({ line })),
};

const counts = ["upright", "level", "rectangles", "squares"] as const;

export interface LinesCountOptions {
  readonly of: (typeof counts)[number];
  /** The side of the squares counted, in cells; any where left out. */
  readonly side?: number;
  /** The cell every rectangle counted holds, by its row and column. */
  readonly holding?: { readonly row: number; readonly col: number };
  /** Whether those that leave the cell of holding out are counted, in place of those that hold it. */
  readonly without?: true;
}

/** The pairs of a count of things. */
const pairs = (n: number): number => (n * (n - 1)) / 2;

/** In how many places along a side of n cells a run of so many lies, over the cell at where given. */
const places = (n: number, run: number, at?: number): number =>
  at === undefined
    ? Math.max(0, n - run + 1)
    : Math.min(at, n - run) - Math.max(0, at - run + 1) + 1;

/** A count, with what shows it. */
interface Counted {
  readonly value: number;
  readonly witness: { readonly [member: string]: Json };
}

/**
 * The count asked, with what shows it: the factors of a product, or the squares of each side; of
 * those that leave a cell out, the whole count and the count of those that hold it.
 */
function counted(sheet: Sheet, { holding, without, ...rest }: LinesCountOptions): Counted {
  if (holding === undefined) return countedOf(sheet, rest);
  const held = countedOf(sheet, { ...rest, holding });
  if (without !== true) return held;
  const all = countedOf(sheet, rest);
  return { value: all.value - held.value, witness: { all: all.witness, holding: held.witness } };
}

/** The count of all of a kind, or of those that hold a cell. */
function countedOf(sheet: Sheet, goal: Omit<LinesCountOptions, "without">): Counted {
  const { rows, cols } = sheet;
  if (goal.of === "upright" || goal.of === "level") {
    const count = (goal.of === "upright" ? cols : rows) + 1;
    return { value: pairs(count), witness: { lines: count } };
  }
  const { holding } = goal;
  if (goal.of === "rectangles") {
    // Over a cell, a line before it goes with one after it.
    const upright =
      holding === undefined ? pairs(cols + 1) : (holding.col + 1) * (cols - holding.col);
    const level =
      holding === undefined ? pairs(rows + 1) : (holding.row + 1) * (rows - holding.row);
    return { value: upright * level, witness: { upright, level } };
  }
  const sides = Array.from({ length: Math.min(rows, cols) }, (_, i) => i + 1)
    .filter((side) => goal.side === undefined || side === goal.side)
    .map((side) => ({
      side,
      count: places(cols, side, holding?.col) * places(rows, side, holding?.row),
    }));
  return { value: sides.reduce((sum, { count }) => sum + count, 0), witness: { sides } };
}

/** The pairs of a kind of line, or the rectangles or the squares of the grid, counted. */
export const linesCount: Goal<LinesCountOptions> = {
  name: "lines_count",
  schema: {
    description:
      "How many pairs of upright or of level lines the grid has, how many rectangles, or how many squares; the key is the count, read off the count of lines, and a state meets it that shows one of the things counted: the pair alone, or the rectangle between four lines. The scene allows the operation lines.",
    type: "object",
    properties: {
      of: {
        description:
          "What is counted: the pairs of upright lines, of level ones, the rectangles, squares among them, or the squares.",
        enum: [...counts],
      },
      side: {
        description:
          "The side of the squares counted, in cells; squares of every side where left out.",
        type: "integer",
        minimum: 1,
        maximum: maxGrid,
      },
      holding: {
        description:
          "A cell the sheet paints: only the rectangles, or the squares, that hold it are counted.",
        type: "string",
        pattern: cellPattern.source,
      },
      without: {
        description:
          "Counts those that leave the cell of holding out, in place of those that hold it.",
        const: true,
      },
    },
    required: ["of"],
    dependentRequired: { without: ["holding"] },
    unevaluatedProperties: false,
  },
  read(value, sheet, path, errors: SceneError[], operations) {
    const before = errors.length;
    const o = object(value, path, errors, ["of"], ["side", "holding", "without"]);
    if (!operations.has(LINES)) {
      errors.push({ path, message: "the scene allows no operation lines, so no line is chosen" });
    }
    if (o === undefined) return undefined;
    const of = string(o.of, pointer(path, "of"), errors, counts, `one of ${counts.join(", ")}`);
    const sidePath = pointer(path, "side");
    const most = Math.min(maxGrid, sheet.rows, sheet.cols);
    const side = o.side === undefined ? undefined : integer(o.side, sidePath, errors, 1, most);
    if (o.side !== undefined && of !== undefined && of !== "squares") {
      errors.push({ path: sidePath, message: "a side, which only squares are counted by" });
    }
    const holdingPath = pointer(path, "holding");
    const cell =
      o.holding === undefined ? undefined : readCell(sheet, o.holding, holdingPath, errors);
    if (o.holding !== undefined && (of === "upright" || of === "level")) {
      errors.push({
        path: holdingPath,
        message: "a cell held, which a pair of lines holds none of",
      });
    } else if (cell !== undefined && sheet.marks.get(cell)?.color === undefined) {
      errors.push({
        path: holdingPath,
        message: "a cell the sheet paints, so that the learner sees which one is held",
      });
    }
    const withoutPath = pointer(path, "without");
    if (o.without !== undefined && o.without !== true) {
      errors.push({ path: withoutPath, message: "true, or left out" });
    } else if (o.without === true && o.holding === undefined) {
      errors.push({ path: withoutPath, message: "a cell left out, which holding names" });
    }
    if (errors.length > before || of === undefined) return undefined;
    const goal: LinesCountOptions = {
      of: of as LinesCountOptions["of"],
      ...(side === undefined ? {} : { side }),
      ...(cell === undefined
        ? {}
        : { holding: { row: Math.floor(cell / sheet.cols), col: cell % sheet.cols } }),
      ...(o.without === true ? { without: true } : {}),
    };
    if (counted(sheet, goal).value > 0) return goal;
    errors.push({ path: withoutPath, message: "a square of that side always holds the cell" });
    return undefined;
  },
  meets(sheet, goal, state) {
    const chosen = linesChosen(sheet, state);
    if (goal.of === "upright" || goal.of === "level") {
      const other = goal.of === "upright" ? "level" : "upright";
      return chosen?.[goal.of].length === 2 && chosen[other].length === 0;
    }
    const found = rectangleOf(chosen);
    if (found === undefined) return false;
    const [wide, tall] = [found.right - found.left, found.bottom - found.top];
    const { side = wide, holding, without = false } = goal;
    const square = goal.of === "rectangles" || (wide === tall && wide === side);
    if (!square || holding === undefined) return square;
    const holds =
      found.left <= holding.col &&
      holding.col < found.right &&
      found.top <= holding.row &&
      holding.row < found.bottom;
    return holds !== without;
  },
  asks: (sheet, goal) => ({ key: "value", ...counted(sheet, goal) }),
};
