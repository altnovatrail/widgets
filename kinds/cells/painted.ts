// The goals of paint: every cell of the sheet but the holes carries the colour, or every cell of a
// list does. A hole never carries a colour, so a list that names one is no goal.
import { array, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { colorOptions, readColor } from "./color.js";
import type { Goal } from "./operation.js";
import { type Color, colors, marksOf, readCell, type Sheet, type State } from "./sheet.js";

export const allPainted: Goal<Color> = {
  name: "all_painted",
  schema: colorOptions(
    "Every cell of the sheet but the holes carries the colour.",
    "The colour every cell is to carry.",
  ),
  read: (value: unknown, _sheet: Sheet, path: string, errors: SceneError[]) =>
    readColor(value, path, errors),
  meets(sheet: Sheet, color: Color, state: State): boolean {
    const marks = marksOf(sheet, state);
    for (let cell = 0; cell < sheet.rows * sheet.cols; cell++) {
      if (!sheet.holes.has(cell) && marks.get(cell)?.color !== color) {
        return false;
      }
    }
    return true;
  },
};

export interface CellsPaintedOptions {
  readonly cells: readonly number[];
  readonly color: Color;
}

export const cellsPainted: Goal<CellsPaintedOptions> = {
  name: "cells_painted",
  schema: {
    description: "Every cell of the list carries the colour; the others may carry any mark.",
    type: "object",
    properties: {
      cells: {
        description: "The cells to carry the colour, none of them a hole, none named twice.",
        type: "array",
        items: { description: "A cell to carry the colour.", $ref: "#/$defs/cell" },
        minItems: 1,
        uniqueItems: true,
      },
      color: { description: "The colour the cells are to carry.", enum: [...colors] },
    },
    required: ["cells", "color"],
    unevaluatedProperties: false,
  },
  read(value: unknown, sheet: Sheet, path: string, errors: SceneError[]) {
    const before = errors.length;
    const o = object(value, path, errors, ["cells", "color"]);
    if (o === undefined) {
      return undefined;
    }
    const cellsPath = pointer(path, "cells");
    // Every cell named so far, holes too, so that a hole named twice is named as a repeat.
    const named: number[] = [];
    array(o.cells, cellsPath, errors, 1)?.forEach((item, i) => {
      const at = pointer(cellsPath, i);
      const cell = readCell(sheet, item, at, errors);
      if (cell === undefined) {
        return;
      }
      if (named.includes(cell)) {
        errors.push({ path: at, message: "a cell named twice" });
      } else if (sheet.holes.has(cell)) {
        errors.push({ path: at, message: "a hole: it never carries a colour" });
      }
      named.push(cell);
    });
    const color = readColor({ color: o.color }, path, errors);
    return errors.length > before || color === undefined ? undefined : { cells: named, color };
  },
  meets(sheet: Sheet, goal: CellsPaintedOptions, state: State): boolean {
    const marks = marksOf(sheet, state);
    return goal.cells.every((cell) => marks.get(cell)?.color === goal.color);
  },
};
