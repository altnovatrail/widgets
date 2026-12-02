// The fold with paint: the sheet is folded along a line of its grid and opened again, and paint
// passes between every two cells that lay one on the other, so each of them carries the fold's
// colour if either did. A hole takes no paint and passes none, and a fold that lays no paint on a
// new cell is a fold all the same: the state stays as it was.
import { object, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { colorOptions, painted, readColor } from "./color.js";
import { gridLines, type Line, linePattern } from "./line.js";
import type { Operation } from "./operation.js";
import { type Color, marksJson, marksOf, type Sheet, type State } from "./sheet.js";

export interface FoldOptions {
  readonly color: Color;
  /** The sheet's lines, by the order of the moves, read once with the scene. */
  readonly lines: readonly Line[];
}

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

export const fold: Operation<FoldOptions> = {
  name: "fold",
  schema: {
    options: colorOptions(
      "Fold the sheet along a line of its grid and open it again: every cell that lands on a cell of the colour takes it too, a hole neither taking it nor passing it on.",
      "The colour the folds pass on.",
    ),
    move: {
      description: "A fold along a line of the grid.",
      type: "object",
      properties: {
        line: {
          description:
            'The line, "v<k>" between the columns k and k + 1, or "h<k>" between the rows k and k + 1, counted from 1.',
          type: "string",
          pattern: linePattern.source,
        },
      },
      required: ["line"],
      unevaluatedProperties: false,
    },
  },

  read(value: unknown, sheet: Sheet, path: string, errors: SceneError[]) {
    const color = readColor(value, path, errors);
    return color === undefined ? undefined : { color, lines: gridLines(sheet) };
  },

  play(sheet: Sheet, options: FoldOptions, state: State, move: Json): Played<State> {
    const errors: SceneError[] = [];
    const o = object(move, "", errors, ["line"]);
    const name = o === undefined ? undefined : string(o.line, "/line", errors, linePattern, "");
    // A member besides the line is no fold of this kind: object() names it and still gives the rest.
    const line = errors.length > 0 ? undefined : options.lines.find((l) => l.name === name);
    if (line === undefined) {
      return refuse("no-line");
    }
    const marks = marksOf(sheet, state);
    const after = new Map(marks);
    line.mirror.forEach((to, from) => {
      if (to !== -1 && marks.get(from)?.color === options.color) {
        after.set(to, painted(after.get(to), options.color));
      }
    });
    return { ok: true, state: { ...state, marks: marksJson(sheet, after) } };
  },

  moves(_sheet: Sheet, options: FoldOptions) {
    return options.lines.map((line) => ({ line: line.name }));
  },
};
