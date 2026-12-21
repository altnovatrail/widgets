// The row of options beside a sheet whose cells hold things, and its two operations. fill puts a thing of
// the box on a cell the sheet leaves empty, the "?" among them, in place of the one put there
// before; the state keeps the things put under "filled", a map from a cell's name to a thing's ID,
// so that one position is one JSON whatever the order of the moves that made it. candidates is the
// move of a fork's option, a showing made a move: it keeps one cell under "candidates_at" and
// changes nothing else, and the panel lays in that cell what its row and its column leave it of the
// box. A thing twice in a line is no refusal: the kind gives no verdict, and a goal reads the state.
import { array, isObject, object, pointer } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { maxBox } from "../line/things.js";
import type { Operation, Schema } from "./operation.js";
import { cellAt, cellName, readCell, type Sheet, type State } from "./sheet.js";
import { thingIn } from "./things.js";

/** The names of the two operations, and of the members of the state they keep. */
export const FILL = "fill";
export const FILLED = "filled";
export const CANDIDATES = "candidates";
export const CANDIDATES_AT = "candidates_at";

/** The parameters of fill: the row of options, the IDs of its things in the order it shows them. */
export interface FillOptions {
  readonly box: readonly string[];
}

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

/** Whether a cell is one to fill: no hole, and no thing of the sheet's holds on it. */
export const toFill = (sheet: Sheet, cell: number): boolean =>
  !sheet.holes.has(cell) && thingIn(sheet, cell) === undefined;

/** The cells of a row, from the left, and of a column, from the top, by index. */
export const rowCells = (sheet: Sheet, row: number): number[] =>
  Array.from({ length: sheet.cols }, (_, column) => row * sheet.cols + column);
export const columnCells = (sheet: Sheet, column: number): number[] =>
  Array.from({ length: sheet.rows }, (_, row) => row * sheet.cols + column);

/**
 * A row or a column of the square: its ID, which a step, a hint and a clue of the derivation name
 * it by, which of the two it is, and its cells, from the left or from the top.
 */
export interface Line {
  readonly id: string;
  readonly of: "row" | "column";
  /** Its letter or its number, as a cell's name gives it: "B", "2". */
  readonly name: string;
  readonly cells: readonly number[];
}

/** The rows from the top, "row-A", then the columns from the left, "column-1". */
export function linesOf(sheet: Sheet): Line[] {
  const rows = Array.from({ length: sheet.rows }, (_, row) => {
    const name = cellName(sheet, row * sheet.cols).charAt(0);
    return { id: `row-${name}`, of: "row" as const, name, cells: rowCells(sheet, row) };
  });
  const columns = Array.from({ length: sheet.cols }, (_, column) => {
    const name = String(column + 1);
    return { id: `column-${name}`, of: "column" as const, name, cells: columnCells(sheet, column) };
  });
  return [...rows, ...columns];
}

/**
 * The things put on cells in a state, by the cells' indexes. A state reported from outside the
 * kind may hold anything under "filled": a member that names no cell to fill or no thing of the
 * box counts as none.
 */
export function filledOf(
  sheet: Sheet,
  box: readonly string[],
  state: State,
): ReadonlyMap<number, string> {
  const filled = new Map<number, string>();
  const value = state[FILLED];
  if (!isObject(value)) return filled;
  for (const [name, thing] of Object.entries(value)) {
    const cell = cellAt(sheet, name);
    if (
      cell !== undefined &&
      toFill(sheet, cell) &&
      typeof thing === "string" &&
      box.includes(thing)
    ) {
      filled.set(cell, thing);
    }
  }
  return filled;
}

/** What a cell holds: the thing the sheet gives it, else the one put there, else undefined. */
export const heldAt = (
  sheet: Sheet,
  filled: ReadonlyMap<number, string>,
  cell: number,
): string | undefined => thingIn(sheet, cell) ?? filled.get(cell);

/** The map of things put on cells, its members in reading order of the cells. */
function filledJson(sheet: Sheet, filled: ReadonlyMap<number, string>): Json {
  const json: Record<string, Json> = {};
  for (const cell of [...filled.keys()].sort((a, b) => a - b)) {
    json[cellName(sheet, cell)] = filled.get(cell) as string;
  }
  return json;
}

/**
 * What a cell's row and column leave it: the things of the box, in its order, that no other cell
 * of the two lines holds, given or put there. What the cell itself holds is not counted, so a cell
 * filled is still asked what its lines leave it.
 */
export function leftAt(
  sheet: Sheet,
  box: readonly string[],
  state: State,
  cell: number,
): readonly string[] {
  const filled = filledOf(sheet, box, state);
  const lines = [
    ...rowCells(sheet, Math.floor(cell / sheet.cols)),
    ...columnCells(sheet, cell % sheet.cols),
  ];
  const met = new Set(lines.filter((other) => other !== cell).map((o) => heldAt(sheet, filled, o)));
  return box.filter((thing) => !met.has(thing));
}

/**
 * The cell a move names under its member where it is one to fill, or the short code of why it is
 * none: no cell of the sheet — a hole, and a move with a member it does not have, among them —, or
 * a cell the sheet gives a thing.
 */
function cellToFill(sheet: Sheet, move: Json, member: string, beside?: string): number | string {
  if (!isObject(move) || Object.keys(move).some((name) => name !== member && name !== beside)) {
    return "no-cell";
  }
  const cell = readCell(sheet, move[member], "", []);
  if (cell === undefined || sheet.holes.has(cell)) return "no-cell";
  return thingIn(sheet, cell) === undefined ? cell : "given";
}

/** The error of a sheet with no cell to fill, added where it has none. */
function needsRoom(sheet: Sheet, path: string, errors: SceneError[]): void {
  const cells = Array.from({ length: sheet.rows * sheet.cols }, (_, cell) => cell);
  if (!cells.some((cell) => toFill(sheet, cell))) {
    errors.push({ path, message: "no cell of the sheet to fill: each holds a thing or is a hole" });
  }
}

const cellRef = (description: string): Schema => ({ description, $ref: "#/$defs/cell" });
const idRef = (description: string): Schema => ({ description, $ref: "#/$defs/thing-id" });

export const fill: Operation<FillOptions> = {
  name: FILL,
  schema: {
    options: {
      description:
        'Put a thing among the options on a cell the sheet leaves empty, the "?" among them, in place of the one put there before; a thing twice in a row or a column is no refusal.',
      type: "object",
      properties: {
        box: {
          description: `Options: the things a cell takes, 1 to ${maxBox} of the sheet's things by their IDs, each once, in the order the box shows them; the part of each is "box-<id>".`,
          type: "array",
          items: idRef("A thing of the box."),
          minItems: 1,
          maxItems: maxBox,
          uniqueItems: true,
        },
      },
      required: ["box"],
      unevaluatedProperties: false,
    },
    move: {
      description: "Put a thing of the box on a cell.",
      type: "object",
      properties: {
        at: cellRef("The cell, which the sheet leaves empty."),
        thing: idRef("The thing of the box."),
      },
      required: ["at", "thing"],
      unevaluatedProperties: false,
    },
    state: {
      member: FILLED,
      schema: {
        description:
          "The things put on cells, each by the cell's name with the thing's ID, the cells in reading order.",
        type: "object",
        propertyNames: { $ref: "#/$defs/cell" },
        additionalProperties: idRef("The thing on the cell."),
      },
    },
  },
  flat: true,

  read(value, sheet, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, ["box"]);
    if (o === undefined) return undefined;
    const boxPath = pointer(path, "box");
    const box: string[] = [];
    array(o.box, boxPath, errors, 1, maxBox)?.forEach((item, i) => {
      const at = pointer(boxPath, i);
      if (typeof item !== "string" || sheet.things?.has(item) !== true) {
        errors.push({ path: at, message: "the ID of a thing of the sheet's things" });
      } else if (box.includes(item)) {
        errors.push({ path: at, message: "a thing twice in the box" });
      } else box.push(item);
    });
    needsRoom(sheet, path, errors);
    return errors.length > before ? undefined : { box };
  },

  start: (): Json => ({}),

  play(sheet, options, state, move) {
    const at = cellToFill(sheet, move, "at", "thing");
    if (typeof at === "string") return refuse(at);
    const thing = isObject(move) ? move.thing : undefined;
    if (typeof thing !== "string" || !options.box.includes(thing)) return refuse("not-in-box");
    const filled = filledOf(sheet, options.box, state);
    // The same thing again is the state itself, but for one from outside whose "filled" holds
    // more than the fills read from it: that one is written anew, one position one JSON.
    const before = state[FILLED];
    const clean = isObject(before) && Object.keys(before).length === filled.size;
    if (clean && filled.get(at) === thing) return { ok: true, state };
    return {
      ok: true,
      state: { ...state, [FILLED]: filledJson(sheet, new Map(filled).set(at, thing)) },
    };
  },

  // The fills of the "?" alone, each thing of the box but the one there: a fill of another cell is
  // the learner's note, and every fill of every cell would multiply a square's graph past any limit.
  moves(sheet, options, state) {
    const asked = sheet.asked;
    if (asked === undefined) return [];
    const there = filledOf(sheet, options.box, state).get(asked);
    return options.box
      .filter((thing) => thing !== there)
      .map((thing): Json => ({ at: cellName(sheet, asked), thing }));
  },
};

/**
 * The cell whose candidates a state lays, by its index, or undefined where none is: a member that
 * names no cell to fill counts as none, as a state from outside may hold.
 */
export function candidatesOf(sheet: Sheet, state: State): number | undefined {
  const at = state[CANDIDATES_AT];
  const found = typeof at === "string" ? cellAt(sheet, at) : undefined;
  return found !== undefined && toFill(sheet, found) ? found : undefined;
}

export const candidates: Operation<true> = {
  name: CANDIDATES,
  schema: {
    options: {
      description:
        "Lay in a cell the sheet leaves empty what its row and its column leave it of the row of options, from the things given and put there: the move of a fork's option, one cell at a time, which changes nothing else; the scene allows fill; no parameters.",
      type: "object",
      unevaluatedProperties: false,
    },
    move: {
      description: "Lay the candidates of the cell, in place of those of the cell before.",
      type: "object",
      properties: { cell: cellRef("The cell, which the sheet leaves empty.") },
      required: ["cell"],
      unevaluatedProperties: false,
    },
    state: {
      member: CANDIDATES_AT,
      schema: {
        description: "The cell whose candidates are laid, or null where none are.",
        oneOf: [
          cellRef("The cell whose candidates are laid."),
          { description: "No candidates laid.", type: "null" },
        ],
      },
    },
  },
  needs: [{ name: FILL, why: "the candidates of a cell are things of fill's box" }],
  flat: true,

  read(value, sheet, path, errors) {
    const before = errors.length;
    object(value, path, errors, []);
    needsRoom(sheet, path, errors);
    return errors.length > before ? undefined : true;
  },

  start: (): Json => null,

  play(sheet, _options, state, move) {
    const at = cellToFill(sheet, move, "cell");
    if (typeof at === "string") return refuse(at);
    if (candidatesOf(sheet, state) === at) return { ok: true, state };
    return { ok: true, state: { ...state, [CANDIDATES_AT]: cellName(sheet, at) } };
  },

  // The candidates bring no goal closer and change nothing a goal reads, so the search tries none.
  moves: () => [],
};
