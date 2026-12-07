// Parts of one shape: a biscuit broken into two parts that match, a field shared by four rabbits, a
// cake cut so that each part has a strawberry. The parts are those the cut reads, the cells joined
// across sides that no cut, wall or hole parts, and they are alike where there are as many as the
// goal names, no side is cut inside one, each part lies as the first does, turned and turned over
// as the goal allows, and, where the goal asks, each holds as many of every thing as the others.
// Which cut of a task's options does so is told off the option's cut; how many ways there are, and
// how many cells each part has, are read off the scene by trying every way to part its cells, so the
// cut's state graph need not lie within the kind's limits.
import { integer, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import {
  cutBetweenParts,
  cutOfParts,
  cutsOf,
  givenCuts,
  goalCut,
  noSketch,
  type Parts,
  partsOf,
} from "./cut.js";
import type { Goal, Schema, Witness } from "./operation.js";
import { formKey, forms, normal, type Square } from "./polyomino.js";
import { cellName, isOpen, type Sheet, type State } from "./sheet.js";
import { thingIn } from "./things.js";

/**
 * The most tries the reading of a scene makes as it parts the cells every way — each cell added to a
 * first part, each form of its shape laid —, as the search core stops a graph past the kind's limit
 * of work: the course's shapes of 8 to 16 cells take tens, 6 × 6 into four parts some tens of
 * thousands, and two parts of 5 × 6 or more would take millions as the scene is read, on the device
 * too.
 */
export const alikeTries = 50_000;

/** What a goal of parts of one shape reads of the scene. */
export interface Alike {
  readonly parts: number;
  readonly turn: boolean;
  readonly flip: boolean;
  /** Whether each part holds as many of every thing as the others. */
  readonly things: boolean;
  /** Whether the scene cuts, so that a state keeps cuts. */
  readonly cuts: boolean;
  /** The sides the scene's cut, or an option's, has cut before the first move. */
  readonly given: ReadonlySet<number>;
}

/** Why parts are not alike: too few or too many, a side cut inside one, unlike cells, shape or things. */
export type Unlike = "count" | "inside" | "cells" | "shape" | "things";

/** A cell as a square of the sheet's grid. */
const squareOf = (sheet: Sheet, cell: number): Square => [
  Math.floor(cell / sheet.cols),
  cell % sheet.cols,
];

/** The cells of each part, in reading order, the parts by their first cells. */
function cellsByPart(parts: Parts): number[][] {
  const by: number[][] = parts.sizes.map(() => []);
  parts.of.forEach((part, cell) => {
    if (part !== -1) (by[part] as number[]).push(cell);
  });
  return by;
}

/** The count of each thing a part holds, by the thing's ID, the IDs in order. */
function thingsOf(sheet: Sheet, cells: readonly number[]): string {
  const counts = new Map<string, number>();
  for (const cell of cells) {
    const id = thingIn(sheet, cell);
    if (id !== undefined) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return [...counts]
    .sort(([a], [b]) => Number(a > b) - Number(a < b))
    .map(([id, n]) => `${id}:${n}`)
    .join(",");
}

/** Why the parts are not alike as the goal asks, or undefined where they are. */
function unlike(
  sheet: Sheet,
  goal: Alike,
  cuts: ReadonlySet<number>,
  parts: Parts,
): Unlike | undefined {
  if (parts.sizes.length !== goal.parts) return "count";
  if (!cutBetweenParts(sheet, cuts, parts.of)) return "inside";
  if (parts.sizes.some((size) => size !== parts.sizes[0])) return "cells";
  const by = cellsByPart(parts);
  const first = by[0] as number[];
  const ways = new Set(
    forms(
      first.map((cell) => squareOf(sheet, cell)),
      goal.turn,
      goal.flip,
    ).map(formKey),
  );
  if (by.some((cells) => !ways.has(formKey(normal(cells.map((c) => squareOf(sheet, c))))))) {
    return "shape";
  }
  const held = thingsOf(sheet, first);
  if (goal.things && by.some((cells) => thingsOf(sheet, cells) !== held)) return "things";
  return undefined;
}

/** The parts a state's cuts make, with the cuts; undefined where it keeps cuts the rules never make. */
function stateParts(
  sheet: Sheet,
  goal: Alike,
  state: State,
): { readonly cuts: ReadonlySet<number>; readonly parts: Parts } | undefined {
  const cuts = goal.cuts ? cutsOf(sheet, state) : new Set<number>();
  return cuts === undefined ? undefined : { cuts, parts: partsOf(sheet, cuts) };
}

/** Whether a state's parts are alike as the goal asks. */
function meetsAlike(sheet: Sheet, goal: Alike, state: State): boolean {
  const found = stateParts(sheet, goal, state);
  return found !== undefined && unlike(sheet, goal, found.cuts, found.parts) === undefined;
}

/** The goal's parameters, by the sheet and the scene's operations, or undefined with its errors. */
function readAlike(
  value: unknown,
  sheet: Sheet,
  path: string,
  errors: SceneError[],
  operations: ReadonlyMap<string, unknown>,
): Alike | undefined {
  const before = errors.length;
  const o = object(value, path, errors, ["parts"], ["turn", "flip", "things"]);
  if (o === undefined) return undefined;
  const parts = integer(o.parts, pointer(path, "parts"), errors, 2, 676);
  const cells = sheet.rows * sheet.cols - sheet.holes.size;
  if (parts !== undefined && cells % parts !== 0) {
    errors.push({
      path: pointer(path, "parts"),
      message: `the sheet's ${cells} cells do not part into ${parts} parts of as many cells`,
    });
  }
  const flags = { turn: true, flip: true, things: false };
  for (const flag of ["turn", "flip", "things"] as const) {
    if (o[flag] === undefined) continue;
    if (typeof o[flag] === "boolean") flags[flag] = o[flag];
    else errors.push({ path: pointer(path, flag), message: "true or false" });
  }
  if (flags.things && (sheet.holds?.size ?? 0) === 0) {
    errors.push({
      path: pointer(path, "things"),
      message: "the sheet holds no thing, so no part has one to share",
    });
  }
  if (errors.length > before || parts === undefined) return undefined;
  // A sketch is no cut of the goal's: the parts are the walls' own.
  const cut = goalCut(operations);
  return { parts, ...flags, cuts: cut !== undefined, given: givenCuts(cut) };
}

const flagsSchema: Readonly<Record<string, Schema>> = {
  parts: {
    description: "How many parts, at least 2; the cells that are no hole divide by it.",
    type: "integer",
    minimum: 2,
    maximum: 676,
  },
  turn: {
    description:
      "Whether a part may be turned by a quarter, a half or three quarters to lie as another; true where left out.",
    type: "boolean",
  },
  flip: {
    description:
      "Whether a part may be turned over, its left and right changed, to lie as another; true where left out.",
    type: "boolean",
  },
  things: {
    description:
      "Whether each part holds as many of every thing of the sheet's things as every other part, as a strawberry on each part of a cake; false where left out. The sheet holds things where it is true.",
    type: "boolean",
  },
};

const alikeSchema = (description: string): Schema => ({
  description,
  type: "object",
  properties: flagsSchema,
  required: ["parts"],
  unevaluatedProperties: false,
});

const alikeWords =
  "the parts, the cells joined across sides that no cut, wall or hole parts, are as many as named, no side is cut inside one, and each lies as the first does, turned and turned over as allowed, each holding as many of every thing where asked";

/**
 * The parts are alike; beside a task's options, the option whose cut makes them so; else the key is
 * the fewest cuts.
 */
export const partsAlike: Goal<Alike> = {
  name: "parts_alike",
  schema: alikeSchema(
    `Met where ${alikeWords}. Beside a task's options, the option whose cut, the sides its operation cut gives, makes such parts is the key; else the key is the fewest cuts.`,
  ),
  // The goal asks cuts, an option's or the learner's own, so a sketch, which it would not read,
  // is refused: the scene's, and an option's too.
  read(value, sheet, path, errors, operations) {
    const before = errors.length;
    const goal = readAlike(value, sheet, path, errors, operations);
    noSketch(operations, path, errors);
    return errors.length > before ? undefined : goal;
  },
  meets: meetsAlike,
  fits(sheet, goal) {
    const parts = partsOf(sheet, goal.given);
    const why = unlike(sheet, goal, goal.given, parts);
    const witness: Witness = {
      parts: cellsByPart(parts).map((cells) => cells.map((cell) => cellName(sheet, cell))),
      ...(why === undefined ? {} : { unlike: why }),
    };
    return { fits: why === undefined, witness };
  },
};

/**
 * Every way to part the cells into alike parts, each the part of every cell, or only the first; or
 * that they are past the tries; and how many tries were made.
 */
export function alikeWays(
  sheet: Sheet,
  goal: Alike,
  first = false,
): {
  readonly ways: readonly (readonly number[])[];
  readonly past: boolean;
  readonly tries: number;
} {
  const all = sheet.rows * sheet.cols;
  const free: number[] = [];
  for (let cell = 0; cell < all; cell++) if (!sheet.holes.has(cell)) free.push(cell);
  const size = free.length / goal.parts;
  const of = new Array<number>(all).fill(-1);
  const ways: number[][] = [];
  let tries = 0;
  let stop = false;
  const step = (): boolean => {
    if (++tries > alikeTries) stop = true;
    return stop;
  };
  // The cells across each cell's open sides, worked out once.
  const beside = Array.from({ length: all }, (_, cell) =>
    [cell - sheet.cols, cell - 1, cell + 1, cell + sheet.cols].filter(
      (other) => other >= 0 && other < all && isOpen(sheet, cell, other),
    ),
  );

  // Whether the cells, a form laid, are joined across open sides: only a wall parts a form.
  const joined = (cells: readonly number[]): boolean => {
    if (sheet.walls.size === 0) return true;
    const seen = new Set([cells[0] as number]);
    for (const queue = [cells[0] as number]; queue.length > 0; ) {
      for (const next of beside[queue.pop() as number] as number[]) {
        if (cells.includes(next) && !seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    return seen.size === cells.length;
  };

  // Whether every region of the cells left free, joined across open sides, holds whole parts: a
  // region of another size is never filled, so the parts laid so far are given up at once.
  const region = new Array<number>(all).fill(-1);
  let regions = 0;
  const filling = (): boolean => {
    regions++;
    for (const start of free) {
      if (of[start] !== -1 || region[start] === regions) continue;
      region[start] = regions;
      let count = 0;
      for (const queue = [start]; queue.length > 0; ) {
        count++;
        for (const next of beside[queue.pop() as number] as number[]) {
          if (of[next] === -1 && region[next] !== regions) {
            region[next] = regions;
            queue.push(next);
          }
        }
      }
      if (count % size !== 0) return false;
    }
    return true;
  };

  // The parts after the first, each a form of the first's shape laid on the first cell left free.
  const lay = (part: number, shapes: readonly (readonly Square[])[], from: number): void => {
    let next = from;
    while (next < free.length && of[free[next] as number] !== -1) next++;
    if (next === free.length) {
      const parts = { of, sizes: new Array<number>(goal.parts).fill(size) };
      // A side the scene cut before the first move lies between two parts of every way it reaches.
      if (
        unlike(sheet, goal, new Set(), parts) === undefined &&
        cutBetweenParts(sheet, goal.given, of)
      ) {
        ways.push([...of]);
        if (first) stop = true;
      }
      return;
    }
    const at = free[next] as number;
    for (const form of shapes) {
      if (step()) return;
      const [r0, c0] = form[0] as Square;
      const top = Math.floor(at / sheet.cols) - r0;
      const left = (at % sheet.cols) - c0;
      const cells = form.map(([r, c]) => (top + r) * sheet.cols + left + c);
      const fits = form.every(([r, c], i) => {
        const cell = cells[i] as number;
        return (
          top + r < sheet.rows &&
          left + c >= 0 &&
          left + c < sheet.cols &&
          !sheet.holes.has(cell) &&
          of[cell] === -1
        );
      });
      if (!fits || !joined(cells)) continue;
      for (const cell of cells) of[cell] = part;
      if (filling()) lay(part + 1, shapes, next + 1);
      for (const cell of cells) of[cell] = -1;
      if (stop) return;
    }
  };

  // The first part, every set of cells joined across open sides with the first cell free, each
  // once, as Redelmeier's count of polyominoes grows them: a cell tried is left out of the sets
  // after it.
  const seen = new Set<number>([free[0] as number]);
  const part: number[] = [];
  const grow = (untried: readonly number[]): void => {
    const left = [...untried];
    while (left.length > 0 && !stop) {
      const cell = left.pop() as number;
      if (step()) return;
      part.push(cell);
      if (part.length === size) {
        for (const c of part) of[c] = 0;
        if (filling()) {
          const shapes = forms(
            part.map((c) => squareOf(sheet, c)),
            goal.turn,
            goal.flip,
          );
          lay(1, shapes, 0);
        }
        for (const c of part) of[c] = -1;
      } else {
        const added = (beside[cell] as number[]).filter((other) => !seen.has(other));
        for (const other of added) seen.add(other);
        grow([...left, ...added]);
        for (const other of added) seen.delete(other);
      }
      part.pop();
    }
  };
  if (free.length > 0) grow([free[0] as number]);
  return { ways, past: tries > alikeTries, tries };
}

/** What a goal read off the ways reads: the parameters, and the ways, each the part of each cell. */
export interface Ways extends Alike {
  readonly ways: readonly (readonly number[])[];
}

/** The goal of parts alike read off the scene, the ways tried as it is read. */
function waysGoal(
  name: string,
  description: string,
  first: boolean,
  answer: (sheet: Sheet, goal: Ways) => { readonly value: number; readonly witness: Witness },
): Goal<Ways> {
  return {
    name,
    schema: alikeSchema(description),
    read(value, sheet, path, errors, operations) {
      const goal = readAlike(value, sheet, path, errors, operations);
      if (goal === undefined) return undefined;
      const { ways, past } = alikeWays(sheet, goal, first);
      if (past) {
        errors.push({
          path,
          message: `the ways to part the cells take more than ${alikeTries} tries, past what a scene is read in`,
        });
        return undefined;
      }
      if (first && ways.length === 0) {
        errors.push({
          path,
          message: `no way parts the cells into ${goal.parts} parts of one shape, so the goal has no answer`,
        });
        return undefined;
      }
      return { ...goal, ways };
    },
    meets: meetsAlike,
    asks: (sheet, goal) => ({ key: "value", ...answer(sheet, goal) }),
  };
}

/** How many ways part the cells into alike parts, read off the scene. */
export const partsAlikeWays = waysGoal(
  "parts_alike_ways",
  `Met where ${alikeWords}, as a cut parts the sheet one way; the key is how many ways there are, two one where they part the same cells, read off the scene, so the scene need allow no cut.`,
  false,
  (sheet, goal) => ({
    value: goal.ways.length,
    witness: { ways: goal.ways.map((of) => cutOfParts(sheet, of)) },
  }),
);

/** How many cells each of the alike parts has, read off the scene with a way that parts them. */
export const partsAlikeCells = waysGoal(
  "parts_alike_cells",
  `Met where ${alikeWords}; the key is how many cells each part has, read off the scene with a way that parts them so, which there is, so the scene need allow no cut.`,
  true,
  (sheet, goal) => ({
    value: (sheet.rows * sheet.cols - sheet.holes.size) / goal.parts,
    witness: { cut: cutOfParts(sheet, goal.ways[0] as readonly number[]) },
  }),
);
