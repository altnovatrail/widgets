// A tap on a cell that holds a thing, the learner's answer to "which thing is there?": the state
// keeps the cell chosen, or none, and the same cell chosen again lets it go. A cell names one place,
// so two cells that hold one thing are two answers a step of a lesson tells apart.
import { object } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import type { Operation } from "./operation.js";
import { cellAt, cellName, readCell, type Sheet, type State } from "./sheet.js";

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

/**
 * The cell chosen in a state, by its index, or undefined where none is: a member that names no
 * cell of the sheet, or one that holds no thing, counts as none, as a state from outside may hold.
 */
export function chosenOf(sheet: Sheet, state: State): number | undefined {
  const chosen = state.chosen;
  const cell = typeof chosen === "string" ? cellAt(sheet, chosen) : undefined;
  return cell !== undefined && sheet.holds?.has(cell) === true ? cell : undefined;
}

const cell = (description: string) => ({ description, $ref: "#/$defs/cell" });

export const choose: Operation<true> = {
  name: "choose",
  schema: {
    options: {
      description:
        "Choose a cell that holds a thing by a tap, the answer to which thing it holds: the cell chosen again lets it go; the sheet holds things; no parameters.",
      type: "object",
      unevaluatedProperties: false,
    },
    move: {
      description: "Choose the cell, or let it go where it is the one chosen.",
      type: "object",
      properties: { cell: cell("A cell that holds a thing.") },
      required: ["cell"],
      unevaluatedProperties: false,
    },
    state: {
      member: "chosen",
      schema: {
        description: "The cell chosen, or null where none is.",
        oneOf: [cell("The cell chosen."), { description: "No cell chosen.", type: "null" }],
      },
    },
  },
  flat: true,

  read(value, sheet, path, errors) {
    const before = errors.length;
    object(value, path, errors, []);
    if (sheet.holds === undefined) {
      errors.push({ path, message: "no cell of the sheet holds a thing to choose" });
    }
    return errors.length > before ? undefined : true;
  },

  start: (): Json => null,

  play(sheet, _options, state, move) {
    const errors: SceneError[] = [];
    const o = object(move, "", errors, ["cell"]);
    const at = o === undefined ? undefined : readCell(sheet, o.cell, "/cell", errors);
    if (at === undefined || errors.length > 0) {
      return refuse("no-cell");
    }
    if (sheet.holds?.has(at) !== true) {
      return refuse("no-thing");
    }
    const chosen = chosenOf(sheet, state) === at ? null : cellName(sheet, at);
    return { ok: true, state: { ...state, chosen } };
  },

  // Every cell that holds a thing, in reading order: the one chosen too, which lets it go.
  moves(sheet) {
    return [...(sheet.holds?.keys() ?? [])]
      .sort((a, b) => a - b)
      .map((at): Json => ({ cell: cellName(sheet, at) }));
  },
};
