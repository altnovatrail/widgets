// The fold with paint: the sheet is folded along a line of its grid and opened again, and paint
// passes between every two cells that lay one on the other, so each of them carries the fold's
// colour if either did. A hole takes no paint and passes none, and a fold that lays no paint on a
// new cell is a fold all the same: the state stays as it was.
import { isObject } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import { colorOptions, painted, readColor } from "./color.js";
import { gridLines, type Line, linePattern } from "./line.js";
import type { Operation } from "./operation.js";
import { type Color, type Mark, marksJson, marksOf, type Sheet, type State } from "./sheet.js";

export interface FoldOptions {
  readonly color: Color;
  /** The sheet's lines, by the order of the moves, read once with the scene. */
  readonly lines: readonly Line[];
  /** The same lines by name. */
  readonly byName: ReadonlyMap<string, Line>;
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
    if (color === undefined) {
      return undefined;
    }
    const lines = gridLines(sheet);
    return { color, lines, byName: new Map(lines.map((line) => [line.name, line])) };
  },

  play(sheet: Sheet, options: FoldOptions, state: State, move: Json): Played<State> {
    // One member, the line, by one of the sheet's own names: a member besides it is no fold.
    const line =
      isObject(move) && Object.keys(move).length === 1 && typeof move.line === "string"
        ? options.byName.get(move.line)
        : undefined;
    if (line === undefined) {
      return refuse("no-line");
    }
    const marks = marksOf(sheet, state);
    let after: Map<number, Mark> | undefined;
    for (const [from, mark] of marks) {
      const to = line.mirror[from] as number;
      if (mark.color === options.color && to !== -1 && marks.get(to)?.color !== options.color) {
        after ??= new Map(marks);
        after.set(to, painted(marks.get(to), options.color));
      }
    }
    // A fold that lays no paint on a new cell gives the state itself: the search takes it for the
    // same state without reading it again.
    return {
      ok: true,
      state: after === undefined ? state : { ...state, marks: marksJson(sheet, after) },
    };
  },

  moves(_sheet: Sheet, options: FoldOptions) {
    return options.lines.map((line) => ({ line: line.name }));
  },
};
