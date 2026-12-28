// Cuts along the sides of cells, which part the sheet: a part is the cells joined across sides
// that no cut, no wall and no hole parts, so a wall bounds a part as a cut does, and a cut a
// statement draws is a wall of the scene's sheet. A cut runs as the scene has it: along one side;
// along the side's line through the part it lies in, from edge to edge of the part, as a sheet of
// stamps is torn; or along the side's whole line across the sheet, as a cake is cut. A scene may
// give sides cut before the first move, as a task's option draws its cut with thick lines. The state
// keeps the sides cut, so a goal reads the parts; and the goals that count the nodes and sides of
// the grid read the cuts as edges. A cut may be a sketch, the learner's own drawing on the sheet as
// in a notebook: the state keeps it all the same, no goal reads it but that of the fewest squares,
// whose key asks no search, and the search tries none of it.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { idPattern, maxIdLength } from "../line/things.js";
import type { Goal, Operation, Schema } from "./operation.js";
import { isOptionId } from "./options.js";
import { type Sheet, type State, wallKey } from "./sheet.js";
import {
  type GridNode,
  gridSides,
  isSheetSide,
  type Side,
  sideCells,
  sideEnds,
  sideName,
} from "./side.js";

export const alongs = ["side", "part", "line"] as const;
export type Along = (typeof alongs)[number];

export interface CutOptions {
  /** How far a cut runs from the side a move names. */
  readonly along: Along;
  /** The sides cut before the first move, by their index among the sheet's sides between cells. */
  readonly sides?: readonly number[];
  /**
   * Whether the cut is a sketch: the learner's own drawing, which no goal reads but that of the
   * fewest squares and the search never tries, so a state that holds one is no state of the scene's
   * graph.
   */
  readonly sketch?: true;
}

/**
 * The sides between two cells of a sheet, the only ones a cut may part: the vertical lines from
 * the left, each from the top, then the horizontal ones from the top, each from the left, the
 * order a state lists its cuts in.
 */
interface Inner {
  readonly sides: readonly Side[];
  readonly names: readonly string[];
  readonly index: ReadonlyMap<string, number>;
  /** The two cells of each side, left or top first. */
  readonly cells: readonly (readonly [number, number])[];
  /** Whether a cut may part the side: neither cell a hole, no wall between them. */
  readonly open: readonly boolean[];
}

// Worked out once for each sheet, since every move and goal reads the sides: a sheet never
// changes once read.
const innerBySheet = new WeakMap<Sheet, Inner>();

function innerOf(sheet: Sheet): Inner {
  let found = innerBySheet.get(sheet);
  if (found === undefined) {
    const sides = gridSides(sheet).filter(
      (side) => side.k > 0 && side.k < (side.vertical ? sheet.cols : sheet.rows),
    );
    const cells = sides.map((side) => sideCells(sheet, side) as readonly [number, number]);
    found = {
      sides,
      names: sides.map(sideName),
      index: new Map(sides.map((side, i) => [sideName(side), i])),
      cells,
      open: cells.map(
        ([a, b]) => !sheet.holes.has(a) && !sheet.holes.has(b) && !sheet.walls.has(wallKey(a, b)),
      ),
    };
    innerBySheet.set(sheet, found);
  }
  return found;
}

// The cuts of each state read so far, by the array of its member "cut", for each sheet: null for
// a member the rules never make.
const cutsBySheet = new WeakMap<Sheet, WeakMap<object, ReadonlySet<number> | null>>();

/**
 * The sides a state has cut, by their index among the sheet's sides between cells; undefined where
 * its member "cut" is no list of sides a cut may part, each once, in the sheet's order of sides —
 * a state reported from outside the kind may hold one, and then no cut is played from it and no
 * goal is met.
 */
export function cutsOf(sheet: Sheet, state: State): ReadonlySet<number> | undefined {
  const value = state.cut;
  if (!Array.isArray(value)) {
    return undefined;
  }
  let bySheet = cutsBySheet.get(sheet);
  if (bySheet === undefined) {
    bySheet = new WeakMap();
    cutsBySheet.set(sheet, bySheet);
  }
  let cuts = bySheet.get(value);
  if (cuts === undefined) {
    const inner = innerOf(sheet);
    const read = new Set<number>();
    let last = -1;
    for (const name of value) {
      const i = typeof name === "string" ? inner.index.get(name) : undefined;
      if (i === undefined || i <= last || !inner.open[i]) {
        read.clear();
        last = Number.MAX_SAFE_INTEGER;
        break;
      }
      read.add(i);
      last = i;
    }
    cuts = last === Number.MAX_SAFE_INTEGER ? null : read;
    bySheet.set(value, cuts);
  }
  return cuts ?? undefined;
}

/** The parts of a sheet: each cell's part, -1 for a hole, and the cells of each part. */
export interface Parts {
  readonly of: readonly number[];
  readonly sizes: readonly number[];
}

// The parts of each set of cuts read so far: the moves from a state, its runs and its goal read
// the same set, which cutsOf gives once for the state, for one sheet.
const partsByCuts = new WeakMap<ReadonlySet<number>, Parts>();

/** The parts the cuts and the sheet's walls and holes make of the sheet. */
export function partsOf(sheet: Sheet, cuts: ReadonlySet<number>): Parts {
  const known = partsByCuts.get(cuts);
  if (known !== undefined) {
    return known;
  }
  const inner = innerOf(sheet);
  const next: number[][] = Array.from({ length: sheet.rows * sheet.cols }, () => []);
  inner.cells.forEach(([a, b], i) => {
    if (inner.open[i] && !cuts.has(i)) {
      (next[a] as number[]).push(b);
      (next[b] as number[]).push(a);
    }
  });
  const of = new Array<number>(sheet.rows * sheet.cols).fill(-1);
  const sizes: number[] = [];
  for (let first = 0; first < of.length; first++) {
    if (of[first] !== -1 || sheet.holes.has(first)) continue;
    const part = sizes.length;
    of[first] = part;
    let size = 0;
    for (const queue = [first]; queue.length > 0; ) {
      const cell = queue.pop() as number;
      size++;
      for (const other of next[cell] as number[]) {
        if (of[other] === -1) {
          of[other] = part;
          queue.push(other);
        }
      }
    }
    sizes.push(size);
  }
  const parts = { of, sizes };
  partsByCuts.set(cuts, parts);
  return parts;
}

/**
 * Whether every side cut lies between two parts, none inside one: so the cuts are the parts' own,
 * and two sets of cuts that part the same cells are one way.
 */
export function cutBetweenParts(
  sheet: Sheet,
  cuts: ReadonlySet<number>,
  of: readonly number[],
): boolean {
  const cells = innerOf(sheet).cells;
  return [...cuts].every((i) => {
    const [a, b] = cells[i] as readonly [number, number];
    return of[a] !== of[b];
  });
}

/** The names of the sides between two parts that a cut may part, each cell's part by index. */
export function cutOfParts(sheet: Sheet, of: readonly number[]): string[] {
  const inner = innerOf(sheet);
  return inner.names.filter((_, i) => {
    const [a, b] = inner.cells[i] as readonly [number, number];
    return inner.open[i] && of[a] !== of[b];
  });
}

/** Whether the cut the scene allows, by its operations as read, is a sketch. */
export const cutSketched = (operations: ReadonlyMap<string, unknown>): boolean =>
  (operations.get("cut") as CutOptions | undefined)?.sketch === true;

/**
 * The cut a goal reads, by the operations the scene allows: the scene's own, or none where it is a
 * sketch, so that the goal reads the sheet as one that cuts nothing.
 */
export const goalCut = (operations: ReadonlyMap<string, unknown>): CutOptions | undefined =>
  cutSketched(operations) ? undefined : (operations.get("cut") as CutOptions | undefined);

/**
 * The names of the sides between two cells of a sheet, in the order the kind counts them, which the
 * scene's and an option's `sides` index.
 */
export const sidesBetween = (sheet: Sheet): readonly string[] => innerOf(sheet).names;

/** The sides a scene's cut has cut before the first move, by their index. */
export const givenCuts = (options: CutOptions | undefined): ReadonlySet<number> =>
  new Set(options?.sides ?? []);

/** The sides named, each between two cells that a cut may part, once; or undefined. */
function readSides(
  sheet: Sheet,
  value: unknown,
  path: string,
  errors: SceneError[],
): number[] | undefined {
  const before = errors.length;
  const inner = innerOf(sheet);
  const read: number[] = [];
  array(value, path, errors, 1)?.forEach((name, i) => {
    const at = pointer(path, i);
    const side = typeof name === "string" ? inner.index.get(name) : undefined;
    if (side === undefined) {
      errors.push({ path: at, message: "a side between two cells of the sheet, as v2:B" });
    } else if (!inner.open[side]) {
      errors.push({ path: at, message: "a side beside a hole or on a wall, which no cut parts" });
    } else if (read.includes(side)) {
      errors.push({ path: at, message: "a side named twice" });
    } else read.push(side);
  });
  return errors.length > before ? undefined : read.sort((a, b) => a - b);
}

/**
 * The sides a cut from side i parts, as the scene runs it: the side alone; the sides along its
 * line next to it, both ways, while both their cells lie in its part; or its whole line.
 */
function runOf(sheet: Sheet, options: CutOptions, cuts: ReadonlySet<number>, i: number): number[] {
  if (options.along === "side") {
    return [i];
  }
  const inner = innerOf(sheet);
  const side = inner.sides[i] as Side;
  const length = side.vertical ? sheet.rows : sheet.cols;
  // The sides of one line are next to each other in the sheet's order.
  const first = i - side.at;
  if (options.along === "line") {
    return Array.from({ length }, (_, at) => first + at);
  }
  const { of } = partsOf(sheet, cuts);
  const [a] = inner.cells[i] as readonly [number, number];
  const part = of[a];
  const inPart = (at: number) =>
    (inner.cells[first + at] as readonly [number, number]).every((cell) => of[cell] === part);
  let [from, to] = [side.at, side.at];
  while (from > 0 && inPart(from - 1)) from--;
  while (to < length - 1 && inPart(to + 1)) to++;
  return Array.from({ length: to - from + 1 }, (_, at) => first + from + at);
}

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

export const cut: Operation<CutOptions> = {
  name: "cut",
  schema: {
    options: {
      description:
        "Cuts along the sides between cells, which part the sheet: a part is the cells joined across sides that no cut, no wall and no hole parts.",
      type: "object",
      properties: {
        along: {
          description:
            "How far a cut runs from the side a move names: side, that side alone; part, along its line through the part it lies in, from edge to edge of the part, as a sheet of stamps is torn; line, along its whole line across the sheet. side where left out.",
          enum: [...alongs],
        },
        sides: {
          description:
            "The sides cut before the first move, each once, each between two cells with no hole beside it and no wall on it: the cut a task's option draws, as its thick lines. None where left out.",
          type: "array",
          items: { description: "A side cut.", $ref: "#/$defs/side" },
          minItems: 1,
          uniqueItems: true,
        },
        sketch: {
          description:
            "The cut is a sketch, the learner's own drawing on the sheet, as in a notebook: the state keeps the sides cut, a side cut again takes back the run a cut there cuts but for the sides the scene starts cut, no goal but squares_fewest reads them — another reads the sheet as one that cuts nothing — and the solver tries no cut, so a sheet of any size takes it, beside any goal that asks no cut. Left out where a goal reads the cut.",
          const: true,
        },
      },
      unevaluatedProperties: false,
    },
    move: {
      description: "A cut from a side between two cells, run as the scene has it.",
      type: "object",
      properties: {
        side: { description: "The side the cut starts from.", $ref: "#/$defs/side" },
      },
      required: ["side"],
      unevaluatedProperties: false,
    },
    state: {
      member: "cut",
      schema: {
        description:
          "The sides cut, each once: the vertical lines' from the left, each from the top, then the horizontal lines' from the top, each from the left.",
        type: "array",
        items: { description: "A side cut.", $ref: "#/$defs/side" },
        uniqueItems: true,
      },
    },
  },
  flat: true,

  read(value, sheet, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, [], ["along", "sides", "sketch"]);
    const along =
      o?.along === undefined
        ? "side"
        : (string(o.along, pointer(path, "along"), errors, alongs, `one of ${alongs.join(", ")}`) as
            | Along
            | undefined);
    const sides =
      o?.sides === undefined
        ? undefined
        : readSides(sheet, o.sides, pointer(path, "sides"), errors);
    const sketch = o !== undefined && Object.hasOwn(o, "sketch");
    if (sketch && o.sketch !== true) {
      errors.push({ path: pointer(path, "sketch"), message: "true, or left out" });
    }
    return errors.length > before || along === undefined
      ? undefined
      : { along, ...(sides === undefined ? {} : { sides }), ...(sketch ? { sketch } : {}) };
  },

  // A sketch brings no goal closer: the kind gives the search none of its moves.
  shows: (options) => options.sketch === true,

  start: (sheet, options): Json =>
    (options.sides ?? []).map((side) => innerOf(sheet).names[side] as string),

  play(sheet, options, state, move) {
    const errors: SceneError[] = [];
    const o = object(move, "", errors, ["side"]);
    const name = o === undefined ? undefined : o.side;
    const inner = innerOf(sheet);
    const i = typeof name === "string" && errors.length === 0 ? inner.index.get(name) : undefined;
    if (i === undefined) {
      return refuse("not-between");
    }
    const cuts = cutsOf(sheet, state);
    if (cuts === undefined) {
      return refuse("no-cut");
    }
    const [a, b] = inner.cells[i] as readonly [number, number];
    if (sheet.holes.has(a) || sheet.holes.has(b)) {
      return refuse("beside-hole");
    }
    if (sheet.walls.has(wallKey(a, b))) {
      return refuse("wall");
    }
    if (cuts.has(i)) {
      // A sketch is the learner's drawing, which no search tries: a tap on a side cut takes back
      // the run a tap there cuts, as the flat panel has no undo of the widget's, but never a side
      // the scene starts cut. Any other cut refuses it, so its graph keeps its edges.
      const given = new Set(options.sides ?? []);
      if (options.sketch !== true || given.has(i)) return refuse("cut");
      const rest = new Set(cuts);
      rest.delete(i);
      for (const side of runOf(sheet, options, rest, i)) {
        if (!given.has(side)) rest.delete(side);
      }
      const cut = [...rest].sort((x, y) => x - y).map((side) => inner.names[side] as string);
      return { ok: true, state: { ...state, cut } };
    }
    const after = new Set(cuts);
    for (const side of runOf(sheet, options, cuts, i)) {
      if (inner.open[side]) after.add(side);
    }
    const cut = [...after].sort((x, y) => x - y).map((side) => inner.names[side] as string);
    return { ok: true, state: { ...state, cut } };
  },

  moves(sheet, options, state) {
    const cuts = cutsOf(sheet, state);
    if (cuts === undefined) {
      return [];
    }
    const inner = innerOf(sheet);
    // One move for each run of sides a cut parts: its first side the cut leaves whole.
    const covered = new Set<number>();
    const moves: Json[] = [];
    inner.sides.forEach((_, i) => {
      if (!inner.open[i] || cuts.has(i) || covered.has(i)) return;
      for (const side of runOf(sheet, options, cuts, i)) covered.add(side);
      moves.push({ side: inner.names[i] as string });
    });
    return moves;
  },
};

/** What a goal of the parts reads of the scene: whether it cuts, so that a state keeps cuts. */
interface Cuts {
  readonly cuts: boolean;
}

/** The parts of the state, or undefined where it keeps cuts the rules never make. */
function stateParts(sheet: Sheet, goal: Cuts, state: State): Parts | undefined {
  const cuts = goal.cuts ? cutsOf(sheet, state) : new Set<number>();
  return cuts === undefined ? undefined : partsOf(sheet, cuts);
}

/** Adds an error where the scene's cut is a sketch, for a goal that asks cuts. */
export function noSketch(
  operations: ReadonlyMap<string, unknown>,
  path: string,
  errors: SceneError[],
): void {
  if (cutSketched(operations)) {
    errors.push({
      path,
      message: "the scene's cut is a sketch, which no goal reads, so the goal's sheet is never cut",
    });
  }
}

/** Adds an error where the scene allows no cut, or one that is a sketch. */
function needsCut(
  operations: ReadonlyMap<string, unknown>,
  path: string,
  errors: SceneError[],
): void {
  if (!operations.has("cut")) {
    errors.push({ path, message: "the scene allows no operation cut, so the sheet is never cut" });
  }
  noSketch(operations, path, errors);
}

const empty = (description: string): Schema => ({
  description,
  type: "object",
  unevaluatedProperties: false,
});

/** The parts of the sheet; the key is the most there are. */
export const parts: Goal<Cuts> = {
  name: "parts",
  schema: empty(
    "Met by every state; the key is the most parts the sheet is in, a part the cells joined across sides that no cut, no wall and no hole parts. On a sheet only to look at, its one state's parts.",
  ),
  read(value, _sheet, path, errors, operations) {
    return object(value, path, errors, []) === undefined
      ? undefined
      : { cuts: goalCut(operations) !== undefined };
  },
  meets: (sheet, goal, state) => stateParts(sheet, goal, state) !== undefined,
  asks: (sheet, goal) => ({
    key: "max",
    measure: (state: State) => stateParts(sheet, goal, state)?.sizes.length ?? 0,
  }),
};

/** Every cell apart, a part of its own; the key is the fewest cuts. */
export const cellsApart: Goal<Cuts> = {
  name: "cells_apart",
  schema: empty(
    "Every cell that is no hole is a part of its own; the key is the fewest cuts. The scene allows the operation cut.",
  ),
  read(value, _sheet, path, errors, operations) {
    const before = errors.length;
    object(value, path, errors, []);
    needsCut(operations, path, errors);
    return errors.length > before ? undefined : { cuts: true };
  },
  meets(sheet, goal, state) {
    const found = stateParts(sheet, goal, state);
    return found?.sizes.every((size) => size === 1) === true;
  },
};

export interface Ways {
  /** How many parts the sheet is cut into, each of as many cells. */
  readonly parts: number;
}

/** The sheet cut into parts of as many cells each; the key counts the ways. */
export const cutWays: Goal<Ways> = {
  name: "cut_ways",
  schema: {
    description:
      "The sheet is cut into as many parts as named, each of as many cells, every side cut lying between two parts; the key counts the ways, two ways one where they part the same cells. The scene allows the operation cut alone, so that its states are the ways.",
    type: "object",
    properties: {
      parts: {
        description: "How many parts, at least 2; the cells that are no hole divide by it.",
        type: "integer",
        minimum: 2,
        maximum: 676,
      },
    },
    required: ["parts"],
    unevaluatedProperties: false,
  },
  read(value, sheet, path, errors, operations) {
    const before = errors.length;
    const o = object(value, path, errors, ["parts"]);
    const count =
      o === undefined ? undefined : integer(o.parts, pointer(path, "parts"), errors, 2, 676);
    const cells = sheet.rows * sheet.cols - sheet.holes.size;
    if (count !== undefined && cells % count !== 0) {
      errors.push({
        path: pointer(path, "parts"),
        message: `the sheet's ${cells} cells do not part into ${count} parts of as many cells`,
      });
    }
    needsCut(operations, path, errors);
    const others = [...operations]
      .filter(([named, options]) => named !== "cut" && options !== undefined)
      .map(([named]) => named);
    if (goalCut(operations) !== undefined && others.length > 0) {
      errors.push({
        path,
        message: `the scene allows ${others.join(", ")} beside cut: a count of ways counts the cut's states alone`,
      });
    }
    return errors.length > before || count === undefined ? undefined : { parts: count };
  },
  meets(sheet, goal, state) {
    const cuts = cutsOf(sheet, state);
    if (cuts === undefined) {
      return false;
    }
    const { of, sizes } = partsOf(sheet, cuts);
    return (
      sizes.length === goal.parts &&
      sizes.every((size) => size === sizes[0]) &&
      cutBetweenParts(sheet, cuts, of)
    );
  },
  asks: () => ({ key: "count" }),
};

export interface Count extends Cuts {
  /** Only those on an edge: the sheet's, a hole's, a wall or a cut. */
  readonly edge: boolean;
}

/** The sides of cells, each once, that the count takes: every one, or the edges alone. */
function countedSides(sheet: Sheet, goal: Count, state: State): readonly Side[] | undefined {
  const cuts = goal.cuts ? cutsOf(sheet, state) : new Set<number>();
  if (cuts === undefined) {
    return undefined;
  }
  const inner = innerOf(sheet);
  return gridSides(sheet).filter((side) => {
    if (!isSheetSide(sheet, side)) return false;
    if (!goal.edge) return true;
    const i = inner.index.get(sideName(side));
    return i === undefined || !inner.open[i] || cuts.has(i);
  });
}

function nodeKey(node: GridNode): string {
  return `${node.v}:${node.h}`;
}

function countSchema(what: string): Schema {
  return {
    description: `Met by every state; the key is the count of ${what} of the cells that are no hole, each once, the most there are. On a sheet only to look at, its one state's.`,
    type: "object",
    properties: {
      edge: {
        description:
          "Only those on an edge: the sheet's own, a hole's, a wall or a side cut. Every one where left out.",
        type: "boolean",
      },
    },
    unevaluatedProperties: false,
  };
}

function readCount(
  value: unknown,
  _sheet: Sheet,
  path: string,
  errors: SceneError[],
  operations: ReadonlyMap<string, unknown>,
): Count | undefined {
  const o = object(value, path, errors, [], ["edge"]);
  if (o === undefined) {
    return undefined;
  }
  if (o.edge !== undefined && typeof o.edge !== "boolean") {
    errors.push({ path: pointer(path, "edge"), message: "true or false" });
    return undefined;
  }
  return { cuts: goalCut(operations) !== undefined, edge: o.edge === true };
}

/** The nodes of the grid, every one or those on an edge; the key is the most. */
export const nodes: Goal<Count> = {
  name: "nodes",
  schema: countSchema("the nodes of the grid, the corners"),
  read: readCount,
  meets: (sheet, goal, state) => countedSides(sheet, goal, state) !== undefined,
  asks: (sheet, goal) => ({
    key: "max",
    measure: (state: State) =>
      new Set(countedSides(sheet, goal, state)?.flatMap((side) => sideEnds(side).map(nodeKey)))
        .size,
  }),
};

/** The sides of cells, every one or those on an edge; the key is the most. */
export const sides: Goal<Count> = {
  name: "sides",
  schema: countSchema("the sides"),
  read: readCount,
  meets: (sheet, goal, state) => countedSides(sheet, goal, state) !== undefined,
  asks: (sheet, goal) => ({
    key: "max",
    measure: (state: State) => countedSides(sheet, goal, state)?.length ?? 0,
  }),
};

/** What the goal cut_as reads: the option it names, and the sides that option's cut gives. */
export interface CutAs {
  readonly option: string;
  readonly sides: ReadonlySet<number>;
}

/**
 * The sheet cut as an option's cut runs, side for side, told off the state with no search: so a
 * sketch's scene of any size takes it, as a lesson's step compares the cut the learner drew with
 * the option the task asked. It stands beside options alone, read with each option's operations,
 * and the option it names is the key.
 */
export const cutAs: Goal<CutAs> = {
  name: "cut_as",
  schema: {
    description:
      "Met by a state whose cut holds exactly the sides the named option's cut gives, a sketch's too, whichever option is chosen; only beside a task's options, each of which sets a cut. The key is the option's part.",
    type: "object",
    properties: {
      option: {
        description: "The ID of the option whose cut the state is to hold, an option of the scene.",
        type: "string",
        pattern: idPattern.source,
        maxLength: maxIdLength,
      },
    },
    required: ["option"],
    unevaluatedProperties: false,
  },
  read(value, _sheet, path, errors, operations) {
    const o = object(value, path, errors, ["option"]);
    if (o === undefined) return undefined;
    const option = typeof o.option === "string" && isOptionId(o.option) ? o.option : undefined;
    if (option === undefined) {
      errors.push({ path: pointer(path, "option"), message: "an option's ID" });
    }
    if (!operations.has("cut")) {
      errors.push({
        path,
        message: "the scene allows no operation cut, so the sheet is never cut",
      });
    }
    return option === undefined || !operations.has("cut")
      ? undefined
      : { option, sides: givenCuts(operations.get("cut") as CutOptions | undefined) };
  },
  meets(sheet, goal, state) {
    const cuts = cutsOf(sheet, state);
    return (
      cuts !== undefined &&
      cuts.size === goal.sides.size &&
      [...cuts].every((i) => goal.sides.has(i))
    );
  },
  alone: () => "the goal names a task's option, and the scene gives none",
  names: (goal) => goal.option,
};
