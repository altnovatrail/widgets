// The goal of a count of things by where they lie: the things between two things in a row or a
// column; those on a side of a thing to the sheet's edge, as "to the left of the panda" or "above
// the crown, in its column", a side of one who faces us its own; or a thing's place counted from an
// end of its row or its column, the thing counted too. Empty cells and holes hold no thing and are
// not counted, as a child counts things. The count is read off the scene with no search, so it
// stands on a sheet only to look at too; a state meets the goal where the cell chosen holds a thing
// counted, as a finger touches each thing it counts.
import { array, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { chosenOf } from "./choose.js";
import type { Goal } from "./operation.js";
import { type Direction, directions, stepTo } from "./path.js";
import { type End, ends, goalForm, placeOf, thingId } from "./position.js";
import { cellName, type Sheet } from "./sheet.js";
import { asSeen, thingIn } from "./things.js";

export interface ThingCountOptions {
  /** The cells whose things are counted, in the order the statement counts them. */
  readonly counted: readonly number[];
}

/** The members of each form of the goal, its first the one that names it. */
const forms = [["between"], ["of", "side"], ["place", "end"]] as const;

/** The way along a row or a column toward each end. */
const toward: Readonly<Record<End, Direction>> = {
  left: "left",
  right: "right",
  top: "up",
  bottom: "down",
};

/** The cells from a cell on in a direction, the cell itself left out, to the sheet's edge. */
function onward(sheet: Sheet, from: number, direction: Direction): number[] {
  const cells: number[] = [];
  for (
    let at = stepTo(sheet, from, direction);
    at !== undefined;
    at = stepTo(sheet, at, direction)
  ) {
    cells.push(at);
  }
  return cells;
}

/** The cells of those given that hold a thing: no empty cell and no hole. */
const holding = (sheet: Sheet, cells: readonly number[]) =>
  cells.filter((cell) => thingIn(sheet, cell) !== undefined);

/** The things between two things in one row or one column, or undefined with an error added. */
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
  if (a === b || (ra !== rb && ca !== cb)) {
    errors.push({
      path,
      message: "two things in one row or one column, each in a cell of its own",
    });
    return undefined;
  }
  const direction: Direction = ra === rb ? (ca < cb ? "right" : "left") : ra < rb ? "down" : "up";
  const cells = onward(sheet, a, direction);
  return holding(sheet, cells.slice(0, cells.indexOf(b)));
}

/** The things on a side of a thing to the sheet's edge, or undefined with an error added. */
function beside(sheet: Sheet, o: Record<string, unknown>, path: string, errors: SceneError[]) {
  const of = placeOf(sheet, o.of, pointer(path, "of"), errors);
  const side = string(
    o.side,
    pointer(path, "side"),
    errors,
    directions,
    `one of ${directions.join(", ")}`,
  );
  if (of === undefined || side === undefined) return undefined;
  return holding(sheet, onward(sheet, of, asSeen(sheet, o.of as string, side as Direction)));
}

/** A thing's place from an end of its row or its column: the things from the end to it, both in. */
function place(sheet: Sheet, o: Record<string, unknown>, path: string, errors: SceneError[]) {
  const at = placeOf(sheet, o.place, pointer(path, "place"), errors);
  const end = string(o.end, pointer(path, "end"), errors, ends, `one of ${ends.join(", ")}`);
  if (at === undefined || end === undefined) return undefined;
  return [...holding(sheet, onward(sheet, at, toward[end as End])).reverse(), at];
}

/**
 * How many things lie where the statement says, one of three ways; the key is the count, read off
 * the scene. The things named each lie on one cell, else the scene is refused, since where they lie
 * would not be told.
 */
export const thingCount: Goal<ThingCountOptions> = {
  name: "thing_count",
  schema: {
    description:
      "How many things lie where the statement says, one of three ways: between two things; on a side of a thing; or a thing's place from an end. Empty cells and holes are not counted. The key is the count, read off the scene; a state meets the goal where the cell chosen holds a thing counted.",
    type: "object",
    unevaluatedProperties: false,
    oneOf: [
      goalForm("The things between two things in one row or one column, the two not counted.", {
        between: {
          description: "The two things, each in one cell of the same row or the same column.",
          type: "array",
          items: thingId("A thing at one end."),
          minItems: 2,
          maxItems: 2,
          uniqueItems: true,
        },
      }),
      goalForm(
        "The things on a side of a thing, in its row or its column to the sheet's edge, as to the left of the panda or above the crown.",
        {
          of: thingId("The thing, which one cell holds; it is not counted."),
          side: {
            description:
              "The side: up, left, right or down as the sheet lies, but left and right the thing's own where it faces us.",
            enum: [...directions],
          },
        },
      ),
      goalForm(
        "A thing's place counted from an end of its row or its column, the thing counted too.",
        {
          place: thingId("The thing, which one cell holds."),
          end: {
            description:
              "The end counted from, as we look: left or right along its row, top or bottom along its column.",
            enum: [...ends],
          },
        },
      ),
    ],
  },

  read(value, sheet, path, errors) {
    const before = errors.length;
    const named = isObject(value) ? forms.filter(([first]) => Object.hasOwn(value, first)) : [];
    const chosen = named[0];
    if (named.length !== 1 || chosen === undefined) {
      errors.push({ path, message: "one of between, of and side, place and end" });
      return undefined;
    }
    const o = object(value, path, errors, chosen);
    if (o === undefined) return undefined;
    const counted =
      chosen[0] === "between"
        ? between(sheet, o.between, pointer(path, "between"), errors)
        : chosen[0] === "of"
          ? beside(sheet, o, path, errors)
          : place(sheet, o, path, errors);
    return counted === undefined || errors.length > before ? undefined : { counted };
  },

  meets(sheet, goal, state) {
    const at = chosenOf(sheet, state);
    return at !== undefined && goal.counted.includes(at);
  },

  asks: (sheet, goal) => ({
    key: "value",
    value: goal.counted.length,
    witness: { counted: goal.counted.map((cell) => cellName(sheet, cell)) },
  }),
};
