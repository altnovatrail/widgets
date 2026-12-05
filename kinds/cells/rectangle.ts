// A rectangle drawn along the lines of the grid, by two cells at its opposite corners, never over a
// hole, and drawn again in place of the one before; and the goal of a rectangle whose cells inside
// are as many as the sides of cells round its edge, which asks its sides. Only the sheet with no
// rectangle yet tries every rectangle, so the graph is a star from the scene's own state: a
// rectangle drawn again reaches no state that the first draw does not.
import { object, pointer } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import type { Goal, Operation, Schema } from "./operation.js";
import { cellAt, cellName, maxSide, readCell, type Sheet, type State } from "./sheet.js";

/** A rectangle by its rows and columns from 0, its top and left within its bottom and right. */
export interface Rectangle {
  readonly top: number;
  readonly left: number;
  readonly bottom: number;
  readonly right: number;
}

/**
 * What the reading of the operation works out once: the count of holes above and left of each
 * node of the grid, by (cols + 1) × row + col, so that the holes inside any rectangle are a sum of
 * four.
 */
export interface RectangleOptions {
  readonly holesBefore: readonly number[];
}

/** The counts of holes above and to the left of each node of the sheet's grid. */
function holesBefore(sheet: Sheet): number[] {
  const width = sheet.cols + 1;
  const before = new Array<number>((sheet.rows + 1) * width).fill(0);
  for (let row = 1; row <= sheet.rows; row++) {
    for (let col = 1; col <= sheet.cols; col++) {
      const hole = sheet.holes.has((row - 1) * sheet.cols + col - 1) ? 1 : 0;
      before[row * width + col] =
        hole +
        (before[(row - 1) * width + col] as number) +
        (before[row * width + col - 1] as number) -
        (before[(row - 1) * width + col - 1] as number);
    }
  }
  return before;
}

/** Whether the rectangle holds no hole. */
function clear(sheet: Sheet, options: RectangleOptions, r: Rectangle): boolean {
  const width = sheet.cols + 1;
  const at = (row: number, col: number) => options.holesBefore[row * width + col] as number;
  return (
    at(r.bottom + 1, r.right + 1) -
      at(r.top, r.right + 1) -
      at(r.bottom + 1, r.left) +
      at(r.top, r.left) ===
    0
  );
}

/** The rectangle with the two cells at its opposite corners, in either order. */
function spanned(sheet: Sheet, a: number, b: number): Rectangle {
  const [ra, ca] = [Math.floor(a / sheet.cols), a % sheet.cols];
  const [rb, cb] = [Math.floor(b / sheet.cols), b % sheet.cols];
  return {
    top: Math.min(ra, rb),
    left: Math.min(ca, cb),
    bottom: Math.max(ra, rb),
    right: Math.max(ca, cb),
  };
}

/** The rectangle as the state keeps it: its top left cell, then its bottom right. */
function rectangleJson(sheet: Sheet, r: Rectangle): Json {
  return {
    from: cellName(sheet, r.top * sheet.cols + r.left),
    to: cellName(sheet, r.bottom * sheet.cols + r.right),
  };
}

/**
 * The state's rectangle: null where none is drawn yet, or undefined where the member is no
 * rectangle the rules draw — corners out of order, off the sheet, or over a hole —, which a state
 * reported from outside the kind may hold; no move is tried from such a state and no goal met.
 */
export function rectangleOf(
  sheet: Sheet,
  options: RectangleOptions,
  state: State,
): Rectangle | null | undefined {
  const value = state.rectangle;
  if (value === null) {
    return null;
  }
  if (typeof value !== "object" || Array.isArray(value) || Object.keys(value).length !== 2) {
    return undefined;
  }
  const { from, to } = value as { readonly from?: Json; readonly to?: Json };
  const a = typeof from === "string" ? cellAt(sheet, from) : undefined;
  const b = typeof to === "string" ? cellAt(sheet, to) : undefined;
  if (a === undefined || b === undefined) {
    return undefined;
  }
  const r = spanned(sheet, a, b);
  const inOrder = a === r.top * sheet.cols + r.left && b === r.bottom * sheet.cols + r.right;
  return inOrder && clear(sheet, options, r) ? r : undefined;
}

/** How many rectangles of the sheet hold no hole: for each run of rows, the runs of free columns. */
function countClear(sheet: Sheet, options: RectangleOptions): number {
  const width = sheet.cols + 1;
  const at = (row: number, col: number) => options.holesBefore[row * width + col] as number;
  let count = 0;
  for (let top = 0; top < sheet.rows; top++) {
    for (let bottom = top; bottom < sheet.rows; bottom++) {
      let run = 0;
      for (let col = 0; col < sheet.cols; col++) {
        const holes =
          at(bottom + 1, col + 1) - at(top, col + 1) - at(bottom + 1, col) + at(top, col);
        run = holes === 0 ? run + 1 : 0;
        count += run;
      }
    }
  }
  return count;
}

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

const corner = (description: string): Schema => ({ description, $ref: "#/$defs/cell" });

export const rectangle: Operation<RectangleOptions> = {
  name: "rectangle",
  schema: {
    options: {
      description:
        "A rectangle drawn along the lines of the grid, by two cells at its opposite corners, never over a hole; drawn again, it takes the place of the one before.",
      type: "object",
      unevaluatedProperties: false,
    },
    move: {
      description: "Draw a rectangle by two cells at its opposite corners, in either order.",
      type: "object",
      properties: {
        from: corner("A cell at one corner of the rectangle."),
        to: corner("The cell at the opposite corner; the same cell, for a rectangle of one cell."),
      },
      required: ["from", "to"],
      unevaluatedProperties: false,
    },
    state: {
      member: "rectangle",
      schema: {
        description: "The rectangle drawn, or null before one is.",
        oneOf: [
          { description: "No rectangle is drawn yet.", const: null },
          {
            description: "The rectangle drawn, by its top left cell and its bottom right one.",
            type: "object",
            properties: {
              from: corner("The rectangle's top left cell."),
              to: corner("The rectangle's bottom right cell."),
            },
            required: ["from", "to"],
          },
        ],
        unevaluatedProperties: false,
      },
    },
  },
  apart: [
    {
      name: "polyomino",
      why: "the drag, the taps and Shift and Enter that would draw a rectangle lay a figure, so a learner could not draw one",
    },
  ],

  read(value, sheet, path, errors) {
    const before = errors.length;
    object(value, path, errors, []);
    return errors.length > before ? undefined : { holesBefore: holesBefore(sheet) };
  },

  start: (): Json => null,

  play(sheet, options, state, move) {
    const errors: SceneError[] = [];
    const o = object(move, "", errors, ["from", "to"]);
    const a = o === undefined ? undefined : readCell(sheet, o.from, "/from", errors);
    const b = o === undefined ? undefined : readCell(sheet, o.to, "/to", errors);
    if (a === undefined || b === undefined || errors.length > 0) {
      return refuse("no-cell");
    }
    const drawn = rectangleOf(sheet, options, state);
    if (drawn === undefined) {
      return refuse("no-rectangle");
    }
    const r = spanned(sheet, a, b);
    if (!clear(sheet, options, r)) {
      return refuse("hole");
    }
    const same =
      drawn !== null &&
      drawn.top === r.top &&
      drawn.left === r.left &&
      drawn.bottom === r.bottom &&
      drawn.right === r.right;
    return same
      ? { ok: true, state }
      : { ok: true, state: { ...state, rectangle: rectangleJson(sheet, r) } };
  },

  // Every rectangle with no hole from the sheet with none drawn, by its top left cell in reading
  // order, then its bottom right; a rectangle drawn again is never tried.
  moves(sheet, options, state) {
    if (rectangleOf(sheet, options, state) !== null) {
      return [];
    }
    const moves: Json[] = [];
    for (let top = 0; top < sheet.rows; top++) {
      for (let left = 0; left < sheet.cols; left++) {
        // A hole ends every rectangle further right in its row and in every row below.
        let most = sheet.cols - 1;
        for (let bottom = top; bottom < sheet.rows && most >= left; bottom++) {
          for (let right = left; right <= most; right++) {
            if (sheet.holes.has(bottom * sheet.cols + right)) {
              most = right - 1;
              break;
            }
            moves.push(rectangleJson(sheet, { top, left, bottom, right }));
          }
        }
      }
    }
    return moves;
  },

  leastMoves: (sheet, options, state) =>
    rectangleOf(sheet, options, state) === null ? countClear(sheet, options) : 0,
};

export interface AreaPerimeter {
  /** Whether the rectangle is to be a square, or not to be one; either where undefined. */
  readonly square?: boolean;
  /** The rectangle's own reading, by which the goal reads the state; undefined only where it fails. */
  readonly rectangle?: RectangleOptions;
}

/** Whether a rectangle of the sides meets the goal: as many cells inside as sides round its edge. */
function balanced(goal: AreaPerimeter, rows: number, cols: number): boolean {
  return (
    rows * cols === 2 * (rows + cols) &&
    (goal.square === undefined || goal.square === (rows === cols))
  );
}

/** The sides of a rectangle, the shorter first. */
const sides = (r: Rectangle): readonly number[] => {
  const [rows, cols] = [r.bottom - r.top + 1, r.right - r.left + 1];
  return rows <= cols ? [rows, cols] : [cols, rows];
};

/** The pairs of sides, the shorter first, of the rectangles with no hole that meet the goal, by the shorter side, then the longer. */
function pairsOnSheet(sheet: Sheet, goal: AreaPerimeter, options: RectangleOptions): string[] {
  const pairs = new Set<string>();
  for (let rows = 1; rows <= sheet.rows; rows++) {
    for (let cols = 1; cols <= sheet.cols; cols++) {
      if (!balanced(goal, rows, cols) || !fits(sheet, options, rows, cols)) continue;
      pairs.add(rows <= cols ? `${rows} and ${cols}` : `${cols} and ${rows}`);
    }
  }
  return [...pairs];
}

/** Whether a rectangle of so many rows and columns lies somewhere on the sheet with no hole. */
function fits(sheet: Sheet, options: RectangleOptions, rows: number, cols: number): boolean {
  for (let top = 0; top + rows <= sheet.rows; top++) {
    for (let left = 0; left + cols <= sheet.cols; left++) {
      if (clear(sheet, options, { top, left, bottom: top + rows - 1, right: left + cols - 1 })) {
        return true;
      }
    }
  }
  return false;
}

/** The rectangle drawn as the goal reads it, by the operation's reading where it reads. */
function drawnOf(sheet: Sheet, goal: AreaPerimeter, state: State): Rectangle | undefined {
  return goal.rectangle === undefined
    ? undefined
    : (rectangleOf(sheet, goal.rectangle, state) ?? undefined);
}

/**
 * A rectangle drawn with as many cells inside as sides of cells round its edge, a square or not
 * where the goal says; the key is its sides, the shorter first. Rectangles of two pairs of sides
 * that both lie on the sheet would make a key of no one pair, so such a scene is refused.
 */
export const rectangleAreaPerimeter: Goal<AreaPerimeter> = {
  name: "rectangle_area_perimeter",
  schema: {
    description:
      "A rectangle is drawn with as many cells inside as sides of cells round its edge, a square or not where square says; the key is its sides, the shorter first. The scene allows the operation rectangle, and only rectangles of one pair of sides that meet the goal lie on its sheet with no hole.",
    type: "object",
    properties: {
      square: {
        description:
          "Whether the rectangle is a square, true, or not one, false; either where it is left out.",
        type: "boolean",
      },
    },
    unevaluatedProperties: false,
  },
  key: {
    description: "The sides of the rectangle, in cells, the shorter first.",
    type: "array",
    items: { description: "A side, in cells.", type: "integer", minimum: 1, maximum: maxSide },
    minItems: 2,
    maxItems: 2,
  },

  read(value, sheet, path, errors, operations) {
    const before = errors.length;
    const o = object(value, path, errors, [], ["square"]);
    if (o?.square !== undefined && typeof o.square !== "boolean") {
      errors.push({ path: pointer(path, "square"), message: "true or false" });
    }
    if (!operations.has("rectangle")) {
      errors.push({
        path,
        message: "the scene allows no operation rectangle, so no rectangle is drawn",
      });
    }
    if (errors.length > before || o === undefined) {
      return undefined;
    }
    const drawn = operations.get("rectangle") as RectangleOptions | undefined;
    const goal: AreaPerimeter = o.square === undefined ? {} : { square: o.square as boolean };
    if (drawn === undefined) {
      return goal;
    }
    const pairs = pairsOnSheet(sheet, goal, drawn);
    if (pairs.length > 1) {
      errors.push({
        path,
        message: `rectangles of sides ${pairs.join(" and of sides ")} meet the goal on this sheet, so its key would be no one pair: square says which`,
      });
      return undefined;
    }
    return { ...goal, rectangle: drawn };
  },

  meets(sheet, goal, state) {
    const r = drawnOf(sheet, goal, state);
    return r !== undefined && balanced(goal, r.bottom - r.top + 1, r.right - r.left + 1);
  },

  asks: (sheet, goal) => ({
    key: "measures",
    // The core measures only a state that meets the goal, which holds a rectangle.
    measures: (state: State) => sides(drawnOf(sheet, goal, state) as Rectangle),
  }),
};
