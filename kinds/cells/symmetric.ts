// The goals of symmetry over paint: the cells of a colour are the same after a quarter turn of the
// sheet about its centre, or in the mirror of a line of its grid. A cell of the colour whose image
// is off the sheet or a hole meets neither, as a hole never carries a colour; no cell of the colour
// at all is symmetric.
import { object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { colorOptions, readColor } from "./color.js";
import { gridLines, type Line, linePattern } from "./line.js";
import type { Goal } from "./operation.js";
import { type Color, colors, marksOf, type Sheet, type State } from "./sheet.js";

/** Whether every cell of the colour has its image, by the map, of the colour too. */
function symmetric(
  sheet: Sheet,
  color: Color,
  state: State,
  image: (cell: number) => number,
): boolean {
  const marks = marksOf(sheet, state);
  for (const [cell, mark] of marks) {
    if (mark.color === color && marks.get(image(cell))?.color !== color) {
      return false;
    }
  }
  return true;
}

export const quarterTurnSymmetric: Goal<Color> = {
  name: "quarter_turn_symmetric",
  schema: colorOptions(
    "The cells of the colour are the same after a quarter turn of the sheet about its centre; the sheet is square.",
    "The colour of the cells.",
  ),
  read(value: unknown, sheet: Sheet, path: string, errors: SceneError[]) {
    const color = readColor(value, path, errors);
    if (color !== undefined && sheet.rows !== sheet.cols) {
      errors.push({
        path,
        message: `a quarter turn lays a sheet of ${sheet.rows} × ${sheet.cols} off itself: the sheet is to be square`,
      });
      return undefined;
    }
    return color;
  },
  meets(sheet: Sheet, color: Color, state: State): boolean {
    const n = sheet.rows;
    return symmetric(sheet, color, state, (cell) => {
      const [row, col] = [Math.floor(cell / n), cell % n];
      return col * n + (n - 1 - row);
    });
  },
};

export interface MirrorOptions {
  readonly line: Line;
  readonly color: Color;
}

export const mirrorSymmetric: Goal<MirrorOptions> = {
  name: "mirror_symmetric",
  schema: {
    description: "The cells of the colour are the same in the mirror of a line of the grid.",
    type: "object",
    properties: {
      line: {
        description:
          'The mirror line, "v<k>" between the columns k and k + 1, or "h<k>" between the rows k and k + 1, counted from 1.',
        type: "string",
        pattern: linePattern.source,
      },
      color: { description: "The colour of the cells.", enum: [...colors] },
    },
    required: ["line", "color"],
    unevaluatedProperties: false,
  },
  read(value: unknown, sheet: Sheet, path: string, errors: SceneError[]) {
    const before = errors.length;
    const o = object(value, path, errors, ["line", "color"]);
    if (o === undefined) {
      return undefined;
    }
    const at = pointer(path, "line");
    const name = string(o.line, at, errors, linePattern, "a line's name, as v2");
    const line = gridLines(sheet).find((l) => l.name === name);
    if (name !== undefined && line === undefined) {
      errors.push({
        path: at,
        message: `no line ${name} on a sheet of ${sheet.rows} × ${sheet.cols}`,
      });
    }
    const color = readColor({ color: o.color }, path, errors);
    return errors.length > before || line === undefined || color === undefined
      ? undefined
      : { line, color };
  },
  meets: (sheet: Sheet, goal: MirrorOptions, state: State): boolean =>
    symmetric(sheet, goal.color, state, (cell) => goal.line.mirror[cell] as number),
};
