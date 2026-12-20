// The tutor's showings of a square to fill, worked out with no DOM and no search: the row and the
// column of the "?", what each bare cell's lines leave it, and the filling the goal's derivation
// fixes with the thing of the answer. The search walks the fills of the "?" alone, so a state with
// another cell filled is no node of the scene's graph: these read the goal and the state instead.
// The goal's reading holds the derivation, which reached the solver when the scene was read, so a
// show module never imports this one.
import { columnCells, filledOf, leftAt, rowCells, toFill } from "../../kinds/cells/fill.js";
import type { Scene } from "../../kinds/cells/kind.js";
import { type Latin, latin } from "../../kinds/cells/latin.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { FlatShowing } from "./flatShowing.js";
import type { SquareTold } from "./flatSquare.js";

/** A showing of a square: the lines of the "?", the things each bare cell may take, the answer. */
export type SquareShowing = "lines" | "candidates" | "answer";

/** Whether the scene's goal is a square to fill's. */
export const asksSquare = (scene: Scene): boolean => scene.goal?.goal.name === latin.name;

/**
 * Each cell the derivation fixes, with its thing, by the values its steps leave it last: a cell
 * left more than one value, where two fillings differ, is none.
 */
function fixedBy(goal: Latin): readonly (readonly [number, string])[] {
  const last = new Map<number, readonly number[]>();
  for (const step of goal.steps) last.set(step.variable, step.left);
  return [...last]
    .flatMap(([variable, left]): (readonly [number, string])[] => {
      const [cell, value] = [goal.cells[variable], left[0]];
      const thing = value === undefined ? undefined : goal.box[goal.values.indexOf(value)];
      return left.length !== 1 || cell === undefined || thing === undefined ? [] : [[cell, thing]];
    })
    .sort(([a], [b]) => a - b);
}

/**
 * What a showing of a square lays at the state, or why there is none: the scene lies on the table,
 * `not-seen-flat`; it has no goal, `no-goal`; its goal is no square to fill, `no-square`; or no
 * cell is left bare to lay the things in, `nothing-to-show`. The lines are every cell of the row
 * and the column of the "?"; the candidates, each cell the state leaves bare with what its lines
 * leave it, given and filled; the answer, the filling faded in each bare cell the derivation fixes,
 * the "?" ringed and its thing in the row of options.
 */
export function squareTold(scene: Scene, state: State, shown: SquareShowing): FlatShowing | string {
  if (scene.view !== "flat") return "not-seen-flat";
  if (scene.goal === null) return "no-goal";
  if (!asksSquare(scene)) return "no-square";
  const goal = scene.goal.options as Latin;
  const { sheet } = scene;
  const { asked, box } = goal;
  if (shown === "lines") {
    const row = rowCells(sheet, Math.floor(asked / sheet.cols));
    const column = columnCells(sheet, asked % sheet.cols).filter((cell) => cell !== asked);
    return { lines: [...row, ...column].sort((a, b) => a - b) } satisfies SquareTold;
  }
  const filled = filledOf(sheet, box, state);
  const bare = (cell: number) => toFill(sheet, cell) && !filled.has(cell);
  if (shown === "candidates") {
    const cells = Array.from({ length: sheet.rows * sheet.cols }, (_, cell) => cell).filter(bare);
    if (cells.length === 0) return "nothing-to-show";
    return {
      left: cells.map((cell) => [cell, leftAt(sheet, box, state, cell)] as const),
    } satisfies SquareTold;
  }
  const thing = box[goal.values.indexOf(goal.answer)] as string;
  return {
    answer: [asked],
    filling: fixedBy(goal).filter(([cell]) => bare(cell)),
    boxed: thing,
  };
}
