// A path drawn on the sheet from cell to cell across their sides, as a robot walks a board: from
// the cell the scene names, in the directions it allows, never into a hole, onto a stone, through a
// wall or onto a cell it has visited, but back onto its first cell, which closes it into a route.
// A step onto the cell before its last takes the last step back, in whatever direction, so a slip
// is mended by a step back as a child mends it with a finger; it reaches only a state the path drew
// before, so the states stay the paths. The state keeps the whole path, so a goal reads which cells
// it passes, and a count of the states that meet a goal is a count of the paths.
import { array, isObject, object, pointer, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import type { Goal, Operation, Schema } from "./operation.js";
import { cellAt, cellName, isStone, readCell, type Sheet, type State, wallKey } from "./sheet.js";

export const directions = ["up", "left", "right", "down"] as const;
export type Direction = (typeof directions)[number];

export interface PathOptions {
  /** The cell the path starts on, by its index. */
  readonly from: number;
  /** The directions a step may go in. */
  readonly directions: ReadonlySet<Direction>;
}

/**
 * The fewest cells a path has drawn before a step back onto its first closes it: a step back onto
 * the cell just left takes that step back.
 */
const shortest = 3;

/** The cell a step in the direction leads to, or undefined off the sheet. */
export function stepTo(sheet: Sheet, from: number, direction: Direction): number | undefined {
  const [row, col] = [Math.floor(from / sheet.cols), from % sheet.cols];
  switch (direction) {
    case "up":
      return row > 0 ? from - sheet.cols : undefined;
    case "left":
      return col > 0 ? from - 1 : undefined;
    case "right":
      return col < sheet.cols - 1 ? from + 1 : undefined;
    case "down":
      return row < sheet.rows - 1 ? from + sheet.cols : undefined;
  }
}

/**
 * The cells of the state's path by index, or undefined where it is no path the rules draw: one
 * that starts elsewhere than the scene's cell, or takes a step they refuse. A state reported from
 * outside the kind may hold one, and then no step is drawn from it and no goal is met.
 */
export function pathOf(
  sheet: Sheet,
  options: PathOptions,
  state: State,
): readonly number[] | undefined {
  const value = state.path;
  if (!Array.isArray(value) || value[0] !== cellName(sheet, options.from)) {
    return undefined;
  }
  const cells = [options.from];
  for (const name of value.slice(1)) {
    const cell = typeof name === "string" ? cellAt(sheet, name) : undefined;
    if (
      cell === undefined ||
      isClosed(cells) ||
      refusal(sheet, options, cells, cell) !== undefined
    ) {
      return undefined;
    }
    cells.push(cell);
  }
  return cells;
}

/** Whether a path is closed: back on its first cell. */
export function isClosed(path: readonly number[]): boolean {
  return path.length > shortest && path[0] === path[path.length - 1];
}

/**
 * Why the path cannot step onto the cell, as the rules' short code, or undefined where it can. The
 * path is open, and the cell one of the sheet's.
 */
function refusal(
  sheet: Sheet,
  options: PathOptions,
  path: readonly number[],
  to: number,
): string | undefined {
  const last = path[path.length - 1] as number;
  const direction = directions.find((d) => stepTo(sheet, last, d) === to);
  if (direction === undefined || !options.directions.has(direction)) {
    return "not-a-step";
  }
  if (sheet.holes.has(to)) {
    return "hole";
  }
  if (isStone(sheet, to)) {
    return "stone";
  }
  if (sheet.walls.has(wallKey(last, to))) {
    return "wall";
  }
  if (path.includes(to) && !(to === path[0] && path.length >= shortest)) {
    return "visited";
  }
  return undefined;
}

/** The cell a step back leads to, the one before the path's last, or undefined on its first. */
const backTo = (path: readonly number[]): number | undefined => path[path.length - 2];

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

/** A whole walk in place of the path drawn, as a fork's option is tried: the search plays none. */
function wholeWalk(
  sheet: Sheet,
  options: PathOptions,
  state: State,
  move: { readonly [member: string]: unknown },
): Played<State> {
  const walk = Array.isArray(move.walk) && Object.keys(move).length === 1 ? move.walk : [];
  if (walk.length < 2) return refuse("no-cell");
  const next: State = { ...state, path: walk as Json[] };
  return pathOf(sheet, options, next) === undefined
    ? refuse("not-a-walk")
    : { ok: true, state: next };
}

export const path: Operation<PathOptions> = {
  name: "path",
  // the finger's way on the flat panel: a tap on a cell is its next step.
  flat: true,
  flatApart: [
    { name: "choose", why: "a tap on a cell would choose its thing and step the path there" },
    { name: "step", why: "a tap on a cell would step both the piece and the path there" },
    { name: "strip", why: "the finger would stand for both the strip's walk and the path" },
    { name: "fill", why: "a tap on a cell would fill it and step the path there" },
  ],
  schema: {
    options: {
      description:
        "A path drawn from cell to cell across their sides, from the cell it starts on: never into a hole, onto a stone, through a wall or onto a cell it has visited, but back onto its first cell, which closes it into a route that takes no more steps, or onto the cell before its last, which takes the last step back.",
      type: "object",
      properties: {
        from: {
          description: "The cell the path starts on, neither a hole nor a stone.",
          $ref: "#/$defs/cell",
        },
        directions: {
          description:
            "The directions a step may go in, as the sheet lies: up, left, right, down; every one where left out.",
          type: "array",
          items: { description: "A direction a step may go in.", enum: [...directions] },
          minItems: 1,
          uniqueItems: true,
        },
      },
      required: ["from"],
      unevaluatedProperties: false,
    },
    move: {
      description:
        "A step of the path onto a cell beside its last one; onto the cell before its last, the last step taken back. Or a whole walk at once, as a fork's option is tried, in place of the path drawn.",
      type: "object",
      properties: {
        to: { description: "The cell the path steps onto.", $ref: "#/$defs/cell" },
        walk: {
          description:
            "The cells of a whole walk, in order from the one the path starts on, each step by the path's rules and none back.",
          type: "array",
          items: { description: "A cell of the walk.", $ref: "#/$defs/cell" },
          minItems: 2,
        },
      },
      minProperties: 1,
      maxProperties: 1,
      unevaluatedProperties: false,
    },
    state: {
      member: "path",
      schema: {
        description:
          "The cells the path visits, in order from its first; a route is closed where its last cell is its first.",
        type: "array",
        items: { description: "A cell the path visits.", $ref: "#/$defs/cell" },
        minItems: 1,
      },
    },
  },

  read(value, sheet, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, ["from"], ["directions"]);
    if (o === undefined) {
      return undefined;
    }
    const at = pointer(path, "from");
    const from = readCell(sheet, o.from, at, errors);
    if (from !== undefined && sheet.holes.has(from)) {
      errors.push({ path: at, message: "a hole: no path starts on it" });
    } else if (from !== undefined && isStone(sheet, from)) {
      errors.push({ path: at, message: "a stone: no path starts on it" });
    }
    const allowed = new Set<Direction>();
    const listed = pointer(path, "directions");
    (o.directions === undefined ? directions : array(o.directions, listed, errors, 1))?.forEach(
      (item, i) => {
        const direction = string(item, pointer(listed, i), errors, directions, "a direction");
        if (direction === undefined) return;
        if (allowed.has(direction as Direction)) {
          errors.push({ path: pointer(listed, i), message: "a direction named twice" });
        }
        allowed.add(direction as Direction);
      },
    );
    return errors.length > before || from === undefined ? undefined : { from, directions: allowed };
  },

  start: (sheet: Sheet, options: PathOptions): Json => [cellName(sheet, options.from)],

  play(sheet, options, state, move) {
    if (isObject(move) && Object.hasOwn(move, "walk"))
      return wholeWalk(sheet, options, state, move);
    const errors: SceneError[] = [];
    const o = object(move, "", errors, ["to"]);
    const to = o === undefined ? undefined : readCell(sheet, o.to, "/to", errors);
    if (to === undefined || errors.length > 0) {
      return refuse("no-cell");
    }
    const drawn = pathOf(sheet, options, state);
    if (drawn === undefined) {
      return refuse("no-path");
    }
    if (to === backTo(drawn)) {
      return { ok: true, state: { ...state, path: (state.path as Json[]).slice(0, -1) } };
    }
    if (isClosed(drawn)) {
      return refuse("closed");
    }
    const reason = refusal(sheet, options, drawn, to);
    return reason === undefined
      ? { ok: true, state: { ...state, path: [...(state.path as Json[]), cellName(sheet, to)] } }
      : refuse(reason);
  },

  moves(sheet, options, state) {
    const drawn = pathOf(sheet, options, state);
    if (drawn === undefined) {
      return [];
    }
    const last = drawn[drawn.length - 1] as number;
    const back = backTo(drawn);
    const closed = isClosed(drawn);
    const moves: Json[] = [];
    // In reading order: up, left, right, down; a closed route takes only the step back.
    for (const direction of directions) {
      const to = stepTo(sheet, last, direction);
      if (
        to !== undefined &&
        (to === back || (!closed && refusal(sheet, options, drawn, to) === undefined))
      ) {
        moves.push({ to: cellName(sheet, to) });
      }
    }
    return moves;
  },
};

export interface PathEnd {
  /**
   * The path's own parameters, by which the goal reads the state's path; undefined only where they
   * fail to read, and the scene is refused for them.
   */
  readonly path?: PathOptions;
  /** The cell the path is to end on, by its index. */
  readonly cell: number;
  /** The cells it is to pass on its way, by their indices. */
  readonly through: readonly number[];
}

const endSchema = (description: string): Schema => ({
  description,
  type: "object",
  properties: {
    cell: {
      description: "The cell the path ends on, neither a hole nor a stone.",
      $ref: "#/$defs/cell",
    },
    through: {
      description:
        "The cells the path passes on its way, none of them a hole or a stone, none named twice.",
      type: "array",
      items: { description: "A cell the path passes.", $ref: "#/$defs/cell" },
      minItems: 1,
      uniqueItems: true,
    },
  },
  required: ["cell"],
  unevaluatedProperties: false,
});

/** Adds an error where the scene allows no path; gives the path's start where it reads. */
function needsPath(
  operations: ReadonlyMap<string, unknown>,
  path: string,
  errors: SceneError[],
): PathOptions | undefined {
  if (!operations.has("path")) {
    errors.push({ path, message: "the scene allows no operation path, so no path is drawn" });
  }
  return operations.get("path") as PathOptions | undefined;
}

function readEnd(
  value: unknown,
  sheet: Sheet,
  path: string,
  errors: SceneError[],
  operations: ReadonlyMap<string, unknown>,
): PathEnd | undefined {
  const before = errors.length;
  const o = object(value, path, errors, ["cell"], ["through"]);
  const at = pointer(path, "cell");
  const cell = o === undefined ? undefined : readCell(sheet, o.cell, at, errors);
  if (cell !== undefined && sheet.holes.has(cell)) {
    errors.push({ path: at, message: "a hole: no path ends on it" });
  } else if (cell !== undefined && isStone(sheet, cell)) {
    errors.push({ path: at, message: "a stone: no path ends on it" });
  }
  const through: number[] = [];
  const listed = pointer(path, "through");
  (o?.through === undefined ? [] : array(o.through, listed, errors, 1))?.forEach((item, i) => {
    const passed = readCell(sheet, item, pointer(listed, i), errors);
    if (passed !== undefined && through.includes(passed)) {
      errors.push({ path: pointer(listed, i), message: "a cell named twice" });
    } else if (passed !== undefined && sheet.holes.has(passed)) {
      errors.push({ path: pointer(listed, i), message: "a hole: no path passes it" });
    } else if (passed !== undefined && isStone(sheet, passed)) {
      errors.push({ path: pointer(listed, i), message: "a stone: no path passes it" });
    }
    if (passed !== undefined) through.push(passed);
  });
  const drawn = needsPath(operations, path, errors);
  if (drawn !== undefined && cell === drawn.from) {
    errors.push({ path: at, message: "the path starts on it: a path that ends there is no way" });
  }
  if (errors.length > before || cell === undefined) {
    return undefined;
  }
  return drawn === undefined ? { cell, through } : { path: drawn, cell, through };
}

/** A goal with no parameters of its own, with the path's. */
function readPathAlone(
  value: unknown,
  _sheet: Sheet,
  path: string,
  errors: SceneError[],
  operations: ReadonlyMap<string, unknown>,
): { readonly path?: PathOptions } | undefined {
  const before = errors.length;
  object(value, path, errors, []);
  const drawn = needsPath(operations, path, errors);
  return errors.length > before ? undefined : drawn === undefined ? {} : { path: drawn };
}

/** The state's path as a goal reads it, by the path's parameters where they read. */
function drawnOf(
  sheet: Sheet,
  options: PathOptions | undefined,
  state: State,
): readonly number[] | undefined {
  return options === undefined ? undefined : pathOf(sheet, options, state);
}

function ends(sheet: Sheet, goal: PathEnd, state: State): boolean {
  const drawn = drawnOf(sheet, goal.path, state);
  return (
    drawn !== undefined &&
    drawn[drawn.length - 1] === goal.cell &&
    goal.through.every((cell) => drawn.includes(cell))
  );
}

/** The path ends on the cell, past the cells named; the key is the fewest steps. */
export const pathTo: Goal<PathEnd> = {
  name: "path_to",
  schema: endSchema(
    "The path ends on the cell, never the one it starts on, and passes every cell of through on its way; the key is the fewest steps. The scene allows the operation path.",
  ),
  read: readEnd,
  meets: ends,
};

/** As path_to, and the key counts the paths: the scene allows the path alone. */
export const pathCount: Goal<PathEnd> = {
  name: "path_count",
  schema: endSchema(
    "The path ends on the cell, never the one it starts on, and passes every cell of through on its way; the key counts such paths. The scene allows the operation path alone, so that its states are the paths.",
  ),
  read(value, sheet, path, errors, operations) {
    const before = errors.length;
    const end = readEnd(value, sheet, path, errors, operations);
    const others = [...operations]
      .filter(([named, options]) => named !== "path" && options !== undefined)
      .map(([named]) => named);
    if (operations.get("path") !== undefined && others.length > 0) {
      errors.push({
        path,
        message: `the scene allows ${others.join(", ")} beside path: a count of paths counts the path's states alone`,
      });
    }
    return errors.length > before ? undefined : end;
  },
  meets: ends,
  asks: () => ({ key: "count" }),
};

/** The path passes every cell, each once; the key is its steps, or unreachable where none does. */
export const pathAll: Goal<{ readonly path?: PathOptions }> = {
  name: "path_all",
  schema: {
    description:
      "The path passes every cell that is neither a hole nor a stone, each once, whatever cell it ends on; the key is its steps, or unreachable where no path does, as every path of the scene is tried. The scene allows the operation path.",
    type: "object",
    unevaluatedProperties: false,
  },
  read: readPathAlone,
  meets(sheet, goal, state) {
    const drawn = drawnOf(sheet, goal.path, state);
    const open = Array.from({ length: sheet.rows * sheet.cols }, (_, cell) => cell).filter(
      (cell) => !sheet.holes.has(cell) && !isStone(sheet, cell),
    );
    return drawn !== undefined && !isClosed(drawn) && drawn.length === open.length;
  },
};

/** The path is closed into a route; the key is the most cells a route visits. */
export const pathClosed: Goal<{ readonly path?: PathOptions }> = {
  name: "path_closed",
  schema: {
    description:
      "The path is closed into a route, back on its first cell; the key is the most cells such a route visits. The scene allows the operation path.",
    type: "object",
    unevaluatedProperties: false,
  },
  read: readPathAlone,
  meets(sheet, goal, state) {
    const drawn = drawnOf(sheet, goal.path, state);
    return drawn !== undefined && isClosed(drawn);
  },
  asks: (sheet: Sheet, goal: { readonly path?: PathOptions }) => ({
    key: "max",
    measure: (state: State) => (drawnOf(sheet, goal.path, state)?.length ?? 1) - 1,
  }),
};
