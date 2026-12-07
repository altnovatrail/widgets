// The goal of a thing found by where it lies: in a cell named by its row and column; one cell away
// from a thing, then on from there, as "just above the teddy bear, then just right", or "on Lena's
// right" where Lena faces us, which is our left; between two things in a row or a column; or the
// n-th thing from an end of a row or a column; or where the row of one thing meets the column of
// another. The key is the thing's part, read off the scene with
// no search, so it stands whether the learner may tap or only look; a state meets the goal where
// the cell chosen holds that thing.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { chosenOf } from "./choose.js";
import type { Goal, Schema } from "./operation.js";
import { type Direction, directions, stepTo } from "./path.js";
import { cellName, maxSide, readCell, type Sheet } from "./sheet.js";
import { asSeen, cellsOf, thingIn, thingPart } from "./things.js";

/** The ends a row or a column is counted from. */
export const ends = ["left", "right", "top", "bottom"] as const;
export type End = (typeof ends)[number];

/** The most steps from a thing, as a statement tells them one after another. */
export const maxSteps = 4;

export interface ThingAtOptions {
  /** The ID of the thing the goal finds. */
  readonly id: string;
  /** The cell that holds it. */
  readonly at: number;
  /**
   * The cells the statement passes on the way, in order: the thing started from and each cell a
   * step leaves, the two things it lies between, the things counted before it, or the thing whose
   * row and the thing whose column meet there.
   */
  readonly way: readonly number[];
}

/** The members of each form of the goal, its first the one that names it. */
const forms = [
  ["cell"],
  ["from", "go"],
  ["between"],
  ["nth", "end"],
  ["row_of", "column_of"],
] as const;

/** The one cell that holds a thing a goal names, or undefined with an error added. */
export function placeOf(sheet: Sheet, value: unknown, path: string, errors: SceneError[]) {
  if (typeof value !== "string" || sheet.things?.has(value) !== true) {
    errors.push({ path, message: "the ID of a thing of the sheet's things" });
    return undefined;
  }
  const cells = cellsOf(sheet, value);
  if (cells.length !== 1) {
    errors.push({ path, message: "a thing that one cell holds, so that where it lies is told" });
    return undefined;
  }
  return cells[0];
}

/** The cell a step leads to and the cells it leaves, or undefined with an error added. */
function walk(sheet: Sheet, o: Record<string, unknown>, path: string, errors: SceneError[]) {
  const from = placeOf(sheet, o.from, pointer(path, "from"), errors);
  const goPath = pointer(path, "go");
  const go = array(o.go, goPath, errors, 1, maxSteps);
  if (from === undefined || go === undefined) return undefined;
  const way = [from];
  let at: number | undefined = from;
  for (const [i, step] of go.entries()) {
    const stepPath = pointer(goPath, i);
    const direction = string(step, stepPath, errors, directions, `one of ${directions.join(", ")}`);
    if (direction === undefined) return undefined;
    const seen = asSeen(sheet, o.from as string, direction as Direction);
    at = stepTo(sheet, way[way.length - 1] as number, seen);
    if (at === undefined || sheet.holes.has(at)) {
      errors.push({ path: stepPath, message: "a step off the sheet or onto a hole" });
      return undefined;
    }
    way.push(at);
  }
  const end = way.pop() as number;
  if (end === from) {
    // The answer would be the thing the question names, as "just above the cat, then just below".
    errors.push({ path: goPath, message: "a way that ends on the thing it starts from" });
    return undefined;
  }
  return { at: end, way };
}

/** The cell between two things one cell apart in a row or a column, or undefined with an error. */
function between(sheet: Sheet, value: unknown, path: string, errors: SceneError[]) {
  const pair = array(value, path, errors, 2, 2);
  if (pair === undefined) return undefined;
  const [a, b] = pair.map((id, i) => placeOf(sheet, id, pointer(path, i), errors));
  if (a === undefined || b === undefined) return undefined;
  const [ra, ca, rb, cb] = [
    Math.floor(a / sheet.cols),
    a % sheet.cols,
    Math.floor(b / sheet.cols),
    b % sheet.cols,
  ];
  const apart = (ra === rb && Math.abs(ca - cb) === 2) || (ca === cb && Math.abs(ra - rb) === 2);
  const at = (a + b) / 2;
  if (!apart || sheet.holes.has(at)) {
    errors.push({
      path,
      message: "two things in one row or one column with one cell between them, not a hole",
    });
    return undefined;
  }
  return { at, way: [a, b] };
}

/**
 * The cells that hold a thing, in the order they are counted from an end of a sheet of one row —
 * left, right — or one column — top, bottom —, empty cells and holes left out; undefined where the
 * sheet has no such end.
 */
export function thingsFrom(sheet: Sheet, end: End): number[] | undefined {
  if ((end === "left" || end === "right" ? sheet.rows : sheet.cols) !== 1) return undefined;
  // A sheet of one row or one column lists its cells from the left or the top in reading order.
  const order = Array.from({ length: sheet.rows * sheet.cols }, (_, i) => i);
  if (end === "right" || end === "bottom") order.reverse();
  return order.filter((cell) => thingIn(sheet, cell) !== undefined);
}

/** The n-th thing from an end of a sheet of one row or one column, or undefined with an error. */
function counted(sheet: Sheet, o: Record<string, unknown>, path: string, errors: SceneError[]) {
  const nth = integer(o.nth, pointer(path, "nth"), errors, 1, maxSide);
  const end = string(o.end, pointer(path, "end"), errors, ends, `one of ${ends.join(", ")}`);
  if (nth === undefined || end === undefined) return undefined;
  const things = thingsFrom(sheet, end as End);
  if (things === undefined) {
    errors.push({
      path: pointer(path, "end"),
      message:
        end === "left" || end === "right"
          ? "counted from the left or the right on a sheet of one row"
          : "counted from the top or the bottom on a sheet of one column",
    });
    return undefined;
  }
  if (nth > things.length) {
    errors.push({ path: pointer(path, "nth"), message: `only ${things.length} things to count` });
    return undefined;
  }
  return { at: things[nth - 1] as number, way: things.slice(0, nth - 1) };
}

/**
 * The cell where the row of one thing meets the column of another, each on one cell, or undefined
 * with an error: two things in one row or one column meet on one of the two, which a statement
 * that asks what lies there does not mean.
 */
function crossing(sheet: Sheet, o: Record<string, unknown>, path: string, errors: SceneError[]) {
  const row = placeOf(sheet, o.row_of, pointer(path, "row_of"), errors);
  const column = placeOf(sheet, o.column_of, pointer(path, "column_of"), errors);
  if (row === undefined || column === undefined) return undefined;
  const at = row - (row % sheet.cols) + (column % sheet.cols);
  if (at === row || at === column) {
    errors.push({
      path,
      message: "two things in one row or one column: where they meet lies one of the two",
    });
    return undefined;
  }
  return { at, way: [row, column] };
}

export const thingId = (description: string): Schema => ({ description, $ref: "#/$defs/thing-id" });

/** The form of the key of every goal that asks a thing in a cell: its part, one ID. */
export const thingKey: Schema = {
  description: 'The part of the thing asked, "thing-<id>", the one ID of the key.',
  type: "array",
  items: {
    description: 'A part of a thing, "thing-<id>".',
    type: "string",
    pattern: "^thing-[a-z][a-z0-9]*(-[a-z0-9]+)*$",
  },
  minItems: 1,
  maxItems: 1,
};

// A form of the goal, closed by unevaluatedProperties beside the oneOf, which sees the members of
// the one form that matched.
export const goalForm = (description: string, properties: Record<string, Schema>): Schema => ({
  description,
  type: "object",
  properties,
  required: Object.keys(properties),
});

/**
 * The thing a statement finds by where it lies, one of five ways; the key is the thing's part,
 * "thing-<id>", read off the scene. The thing started from, or counted past, lies in one cell, the
 * cell found holds a thing, and a step never leaves the sheet or lands on a hole, else the scene is
 * refused, since its key would be no thing.
 */
export const thingAt: Goal<ThingAtOptions> = {
  name: "thing_at",
  schema: {
    description:
      "The thing that lies where the statement says, one of five ways: in a cell; one step after another from a thing; between two things; the n-th thing from an end; or where the row of a thing meets the column of another. The key is the thing's part, thing-<id>; a state meets the goal where the cell chosen holds the thing.",
    type: "object",
    unevaluatedProperties: false,
    oneOf: [
      goalForm("The thing in a cell named by its row and its column.", {
        cell: { description: "The cell, which holds a thing.", $ref: "#/$defs/cell" },
      }),
      goalForm(
        "The thing a step after another from a thing leads to, as just above, then just right.",
        {
          from: thingId("The thing started from, which one cell holds."),
          go: {
            description: `The steps in order, 1 to ${maxSteps}, each one cell up, left, right or down, as the sheet lies, but left and right the thing's own where it faces us; the way never ends on the thing it starts from.`,
            type: "array",
            items: { description: "A step.", enum: [...directions] },
            minItems: 1,
            maxItems: maxSteps,
          },
        },
      ),
      goalForm("The thing between two things in one row or one column, one cell between them.", {
        between: {
          description: "The two things, each in one cell, two things apart.",
          type: "array",
          items: thingId("A thing at one end."),
          minItems: 2,
          maxItems: 2,
          uniqueItems: true,
        },
      }),
      goalForm(
        "The n-th thing from an end of a sheet of one row or one column, empty cells not counted.",
        {
          nth: {
            description: "Which thing, counted from 1 at the end.",
            type: "integer",
            minimum: 1,
            maximum: maxSide,
          },
          end: {
            description:
              "The end counted from: left or right on a sheet of one row, top or bottom on one of one column.",
            enum: [...ends],
          },
        },
      ),
      goalForm(
        "The thing where the row of one thing meets the column of another, the two in no one row or column.",
        {
          row_of: thingId("The thing whose row it is, which one cell holds."),
          column_of: thingId("The thing whose column it is, which one cell holds."),
        },
      ),
    ],
  },
  key: thingKey,

  read(value, sheet, path, errors) {
    const before = errors.length;
    const named = isObject(value) ? forms.filter(([first]) => Object.hasOwn(value, first)) : [];
    const chosen = named[0];
    if (named.length !== 1 || chosen === undefined) {
      errors.push({
        path,
        message: "one of cell, from and go, between, nth and end, row_of and column_of",
      });
      return undefined;
    }
    const o = object(value, path, errors, chosen);
    if (o === undefined) return undefined;
    let found: { readonly at: number; readonly way: readonly number[] } | undefined;
    if (chosen[0] === "cell") {
      const at = readCell(sheet, o.cell, pointer(path, "cell"), errors);
      found = at === undefined ? undefined : { at, way: [] };
    } else if (chosen[0] === "from") {
      found = walk(sheet, o, path, errors);
    } else if (chosen[0] === "between") {
      found = between(sheet, o.between, pointer(path, "between"), errors);
    } else if (chosen[0] === "nth") {
      found = counted(sheet, o, path, errors);
    } else {
      found = crossing(sheet, o, path, errors);
    }
    if (found === undefined || errors.length > before) return undefined;
    const held = thingIn(sheet, found.at);
    if (held === undefined) {
      errors.push({
        path,
        message: `${cellName(sheet, found.at)} holds no thing, so the goal has no answer`,
      });
      return undefined;
    }
    return { id: held, ...found };
  },

  meets(sheet, goal, state) {
    const at = chosenOf(sheet, state);
    return at !== undefined && thingIn(sheet, at) === goal.id;
  },

  asks: (sheet, goal) => ({
    key: "parts",
    parts: [thingPart(goal.id)],
    witness: {
      at: cellName(sheet, goal.at),
      way: goal.way.map((cell) => cellName(sheet, cell)),
    },
  }),
};
