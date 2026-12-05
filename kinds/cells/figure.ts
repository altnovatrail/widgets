// The goals of a figure: the cells of a colour, joined by their sides into one figure, of as many
// cells as the goal names where it names a number; the key is the greatest perimeter or area of
// such a figure, a cell's side as long as the goal gives. A sheet only to look at has one state,
// so the key is its figure's measure; with paint, the greatest of a figure the learner can paint.
// A wall is no gap in a figure, and a hole, which never carries a colour, is outside it. Beside
// them, the count of the cells beside the cells of a colour, in one figure or several, the greatest.
import { integer, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { readColor } from "./color.js";
import type { Goal, Schema } from "./operation.js";
import { type Color, colors, marksOf, maxSide, type Sheet, type State } from "./sheet.js";

export interface FigureOptions {
  readonly color: Color;
  /** How many cells the figure has, where the goal names it. */
  readonly cells?: number;
  /** How long a cell's side is, in the units the key counts. */
  readonly side: number;
}

/** The longest side of a cell a goal names: a key stays far within the safe integers. */
const longestSide = 100;

/** The cells of the colour, by index, where they make one figure; else undefined. */
function figureOf(sheet: Sheet, color: Color, state: State): readonly number[] | undefined {
  const marks = marksOf(sheet, state);
  const cells = [...marks].filter(([, mark]) => mark.color === color).map(([cell]) => cell);
  const first = cells[0];
  if (first === undefined) {
    return undefined;
  }
  const inside = new Set(cells);
  const joined = new Set([first]);
  for (let layer = [first]; layer.length > 0; ) {
    const next: number[] = [];
    for (const cell of layer) {
      for (const side of sides(sheet, cell)) {
        if (side !== undefined && inside.has(side) && !joined.has(side)) {
          joined.add(side);
          next.push(side);
        }
      }
    }
    layer = next;
  }
  return joined.size === inside.size ? cells : undefined;
}

/** The cells across each of a cell's four sides, undefined where the side is the sheet's edge. */
function sides(sheet: Sheet, cell: number): readonly (number | undefined)[] {
  const [row, col] = [Math.floor(cell / sheet.cols), cell % sheet.cols];
  return [
    row > 0 ? cell - sheet.cols : undefined,
    row < sheet.rows - 1 ? cell + sheet.cols : undefined,
    col > 0 ? cell - 1 : undefined,
    col < sheet.cols - 1 ? cell + 1 : undefined,
  ];
}

function schema(measure: string): Schema {
  return {
    description: `The cells of the colour are joined by their sides into one figure, of as many cells as cells names where it names them; the key is the greatest ${measure} of such a figure.`,
    type: "object",
    properties: {
      color: { description: "The colour of the figure's cells.", enum: [...colors] },
      cells: {
        description: "How many cells the figure has; any number where it is left out.",
        type: "integer",
        minimum: 1,
        maximum: maxSide * maxSide,
      },
      side: {
        description: "How long a cell's side is, in the units of the key; 1 where it is left out.",
        type: "integer",
        minimum: 1,
        maximum: longestSide,
      },
    },
    required: ["color"],
    unevaluatedProperties: false,
  };
}

function read(
  value: unknown,
  _sheet: Sheet,
  path: string,
  errors: SceneError[],
): FigureOptions | undefined {
  const before = errors.length;
  const o = object(value, path, errors, ["color"], ["cells", "side"]);
  if (o === undefined) {
    return undefined;
  }
  const color = readColor({ color: o.color }, path, errors);
  const cells =
    o.cells === undefined
      ? undefined
      : integer(o.cells, pointer(path, "cells"), errors, 1, maxSide * maxSide);
  const side =
    o.side === undefined ? 1 : integer(o.side, pointer(path, "side"), errors, 1, longestSide);
  if (errors.length > before || color === undefined || side === undefined) {
    return undefined;
  }
  return cells === undefined ? { color, side } : { color, cells, side };
}

function meets(sheet: Sheet, goal: FigureOptions, state: State): boolean {
  const figure = figureOf(sheet, goal.color, state);
  return figure !== undefined && (goal.cells === undefined || figure.length === goal.cells);
}

function figureGoal(
  name: string,
  measure: string,
  of: (sheet: Sheet, figure: readonly number[], side: number) => number,
): Goal<FigureOptions> {
  return {
    name,
    schema: schema(measure),
    read,
    meets,
    asks: (sheet: Sheet, goal: FigureOptions) => ({
      key: "max",
      measure: (state: State) => of(sheet, figureOf(sheet, goal.color, state) ?? [], goal.side),
    }),
  };
}

/** Each side of a cell of the figure that no other cell of it shares: on the sheet's edge or beside a cell outside. */
export const perimeter = figureGoal("perimeter", "perimeter", (sheet, figure, side) => {
  const inside = new Set(figure);
  let count = 0;
  for (const cell of figure) {
    for (const across of sides(sheet, cell)) {
      if (across === undefined || !inside.has(across)) {
        count++;
      }
    }
  }
  return count * side;
});

/** The figure's cells, each a square of the side. */
export const area = figureGoal(
  "area",
  "area",
  (_sheet, figure, side) => figure.length * side * side,
);

export interface BesideOptions {
  readonly color: Color;
  /** How many cells carry the colour, where the goal names it. */
  readonly cells?: number;
}

/** The cells of the colour, by index. */
function cellsOf(sheet: Sheet, color: Color, state: State): readonly number[] {
  return [...marksOf(sheet, state)].filter(([, mark]) => mark.color === color).map(([c]) => c);
}

/**
 * The cells that share a whole side with a cell of the colour and do not carry it, each once
 * however many such sides it has: a wall lies on the side and parts nothing, and a hole is no cell.
 */
function besideOf(sheet: Sheet, colored: readonly number[]): ReadonlySet<number> {
  const inside = new Set(colored);
  const beside = new Set<number>();
  for (const cell of colored) {
    for (const across of sides(sheet, cell)) {
      if (across !== undefined && !inside.has(across) && !sheet.holes.has(across)) {
        beside.add(across);
      }
    }
  }
  return beside;
}

/**
 * The cells beside those of the colour, one at least and as many as the goal names, which may
 * make several figures: the key is their greatest count.
 */
export const cellsBeside: Goal<BesideOptions> = {
  name: "cells_beside",
  schema: {
    description:
      "One cell at least carries the colour, as many as cells names where it names them; the key is the greatest count of the cells that share a whole side with one of them and do not carry the colour, a wall on the side too, each cell once and a hole never.",
    type: "object",
    properties: {
      color: { description: "The colour of the cells the others lie beside.", enum: [...colors] },
      cells: {
        description: "How many cells carry the colour; any number where it is left out.",
        type: "integer",
        minimum: 1,
        maximum: maxSide * maxSide,
      },
    },
    required: ["color"],
    unevaluatedProperties: false,
  },
  read(value, _sheet, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, ["color"], ["cells"]);
    if (o === undefined) {
      return undefined;
    }
    const color = readColor({ color: o.color }, path, errors);
    const cells =
      o.cells === undefined
        ? undefined
        : integer(o.cells, pointer(path, "cells"), errors, 1, maxSide * maxSide);
    if (errors.length > before || color === undefined) {
      return undefined;
    }
    return cells === undefined ? { color } : { color, cells };
  },
  meets(sheet, goal, state) {
    const count = cellsOf(sheet, goal.color, state).length;
    return count > 0 && (goal.cells === undefined || count === goal.cells);
  },
  asks: (sheet, goal) => ({
    key: "max",
    measure: (state: State) => besideOf(sheet, cellsOf(sheet, goal.color, state)).size,
  }),
};
