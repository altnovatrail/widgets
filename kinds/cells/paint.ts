// Paint: the learner gives one cell the scene's colour. A hole takes none, and a cell that carries
// the colour already is no move, so each move paints one cell more.
import { object } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { colorOptions, painted, readColor } from "./color.js";
import type { Operation } from "./operation.js";
import {
  type Color,
  cellName,
  marksJson,
  marksOf,
  readCell,
  type Sheet,
  type State,
} from "./sheet.js";

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

export const paint: Operation<Color> = {
  name: "paint",
  schema: {
    options: colorOptions(
      "Paint a cell, any but a hole, with the colour.",
      "The colour the learner paints with.",
    ),
    move: {
      description: "Paint one cell.",
      type: "object",
      properties: { cell: { description: "The cell to paint.", $ref: "#/$defs/cell" } },
      required: ["cell"],
      unevaluatedProperties: false,
    },
  },

  read: (value: unknown, _sheet: Sheet, path: string, errors: SceneError[]) =>
    readColor(value, path, errors),

  play(sheet: Sheet, color: Color, state: State, move: Json): Played<State> {
    const errors: SceneError[] = [];
    const o = object(move, "", errors, ["cell"]);
    const cell = o === undefined ? undefined : readCell(sheet, o.cell, "/cell", errors);
    // A member besides the cell is no move of paint: object() names it and still gives the rest.
    if (cell === undefined || errors.length > 0) {
      return refuse("no-cell");
    }
    if (sheet.holes.has(cell)) {
      return refuse("hole");
    }
    const marks = marksOf(sheet, state);
    if (marks.get(cell)?.color === color) {
      return refuse("painted");
    }
    const after = new Map(marks).set(cell, painted(marks.get(cell), color));
    return { ok: true, state: { ...state, marks: marksJson(sheet, after) } };
  },

  moves(sheet: Sheet, color: Color, state: State) {
    const marks = marksOf(sheet, state);
    const moves: Json[] = [];
    for (let cell = 0; cell < sheet.rows * sheet.cols; cell++) {
      if (!sheet.holes.has(cell) && marks.get(cell)?.color !== color) {
        moves.push({ cell: cellName(sheet, cell) });
      }
    }
    return moves;
  },
};
