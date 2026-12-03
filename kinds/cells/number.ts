// The goal of a number read off a table of numbers: the cell a statement finds by its row and its
// column, and the key the number it holds. Every state meets it, so on a table only to look at the
// key is read off the one state, as a statement's answer is read off the table.
import { object, pointer } from "../../cores/json.js";
import type { Goal } from "./operation.js";
import { readCell, readTable, type Sheet } from "./sheet.js";

export interface NumberAtOptions {
  /** The number the cell holds. */
  readonly number: number;
}

export const numberAt: Goal<NumberAtOptions> = {
  name: "number_at",
  schema: {
    description:
      "The number a cell of a table of numbers holds, found by its row and its column; every state meets it, and the key is the number.",
    type: "object",
    properties: {
      cell: { description: "The cell, not a hole.", $ref: "#/$defs/cell" },
    },
    required: ["cell"],
    unevaluatedProperties: false,
  },
  read(value, sheet: Sheet, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, ["cell"]);
    const first = readTable(sheet, path, errors, "no cell holds one to read");
    const at = pointer(path, "cell");
    const cell = o === undefined ? undefined : readCell(sheet, o.cell, at, errors);
    if (cell !== undefined && sheet.holes.has(cell)) {
      errors.push({ path: at, message: "a hole: its number is cut out" });
    }
    return errors.length > before || first === undefined || cell === undefined
      ? undefined
      : { number: first + cell };
  },
  meets: () => true,
  asks: (_sheet: Sheet, goal: NumberAtOptions) => ({ key: "max", measure: () => goal.number }),
};
