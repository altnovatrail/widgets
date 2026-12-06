// The count shown from an end of a row or a column of things, the move of a fork's option, a
// showing made a move: "where do you start counting?". The state keeps the end, another in its
// place, and changes nothing else; the panel writes 1, 2, … beside the things from that end, empty
// cells and holes not counted, as a child counts things. It brings no goal closer: the count is
// shown, and which thing is asked stays the learner's to find.
import { object, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import type { Operation } from "./operation.js";
import { type End, ends, thingsFrom } from "./position.js";
import type { Sheet, State } from "./sheet.js";

/** The names of the operation and of the member of the state it keeps. */
export const COUNT_FROM = "count_from";
export const COUNTED_FROM = "counted_from";

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

/** The end a state counts from and the cells counted, or undefined where it counts from none. */
function counted(sheet: Sheet, state: State) {
  const end = ends.find((named) => named === state[COUNTED_FROM]);
  const cells = end === undefined ? undefined : thingsFrom(sheet, end);
  return end === undefined || cells === undefined ? undefined : { end, cells };
}

/**
 * The end a state counts from, or undefined where it counts from none: a member that names no end
 * of the sheet's row or column counts as none, as a state from outside may hold.
 */
export const countedFrom = (sheet: Sheet, state: State): End | undefined =>
  counted(sheet, state)?.end;

/**
 * The cells whose things a state counts, in the order they are counted: the first is 1. None where
 * the state counts from no end.
 */
export const countedCells = (sheet: Sheet, state: State): readonly number[] =>
  counted(sheet, state)?.cells ?? [];

export const countFrom: Operation<true> = {
  name: COUNT_FROM,
  schema: {
    options: {
      description:
        "Count the things of a sheet of one row or one column from an end: the move of a fork's option, which writes 1, 2, … beside the things from that end, empty cells not counted, and changes nothing else; the sheet holds things; no parameters.",
      type: "object",
      unevaluatedProperties: false,
    },
    move: {
      description: "Count the things from the end, in place of the count from the end before.",
      type: "object",
      properties: {
        end: {
          description:
            "The end counted from: left or right on a sheet of one row, top or bottom on one of one column.",
          enum: [...ends],
        },
      },
      required: ["end"],
      unevaluatedProperties: false,
    },
    state: {
      member: COUNTED_FROM,
      schema: {
        description: "The end the things are counted from, or null where they are not counted.",
        oneOf: [
          { description: "The end counted from.", enum: [...ends] },
          { description: "No count.", type: "null" },
        ],
      },
    },
  },
  flat: true,
  showing: true,

  read(value, sheet, path, errors) {
    const before = errors.length;
    object(value, path, errors, []);
    if (sheet.rows !== 1 && sheet.cols !== 1) {
      errors.push({ path, message: "things are counted from an end of one row or one column" });
    }
    if (sheet.holds === undefined) {
      errors.push({ path, message: "no cell of the sheet holds a thing to count" });
    }
    return errors.length > before ? undefined : true;
  },

  start: (): Json => null,

  play(sheet, _options, state, move) {
    const errors: SceneError[] = [];
    const o = object(move, "", errors, ["end"]);
    const end = o === undefined ? undefined : string(o.end, "/end", errors, ends, "an end");
    if (end === undefined || errors.length > 0 || thingsFrom(sheet, end as End) === undefined) {
      return refuse("no-end");
    }
    if (countedFrom(sheet, state) === end) return { ok: true, state };
    return { ok: true, state: { ...state, [COUNTED_FROM]: end } };
  },

  // The count brings no goal closer and changes nothing a goal reads, so the search tries none.
  moves: () => [],
};
