// Which piece fills the hole, where the pieces are a task's options and the answer is a tap: a mat
// with three squares missing and four pieces drawn apart, one of which fills it, turned. Each of
// the options lays one figure, the one shape its operation polyomino gives, and the option that
// fits is the one whose figure covers the cells to fill and no other, as its polyomino lets it lie.
// A set of figures the learner lays is the goal of the figures that fill; here nothing is laid, and
// what tells an option off is how its figure lies over the hole at its best.
import { object } from "../../cores/json.js";
import { holeOf, layOver, type Piece } from "./lay.js";
import type { Goal } from "./operation.js";
import type { PolyominoOptions } from "./polyomino.js";

/** What the goal reads of an option: its figure, every way it may lie. */
export interface Fills {
  readonly piece: Piece;
}

export const shapeFills: Goal<Fills> = {
  name: "shape_fills",
  schema: {
    description:
      "Beside a task's options, each of which gives the operation polyomino one shape, its figure: the option that leads to the goal is the one whose figure, turned and turned over as its polyomino allows, covers the cells to fill — each that is no hole and carries no colour, nor has a quarter coloured or cut out — and no other. The scene gives options, and its sheet a cell to fill.",
    type: "object",
    unevaluatedProperties: false,
  },
  read(value, sheet, path, errors, operations) {
    const before = errors.length;
    object(value, path, errors, []);
    const figure = operations.get("polyomino") as PolyominoOptions | undefined;
    if (!operations.has("polyomino")) {
      errors.push({
        path,
        message: "the scene allows no operation polyomino, so no figure is given",
      });
    } else if (figure !== undefined && figure.shapes !== 1) {
      errors.push({
        path,
        message: "the operation polyomino gives one shape, the figure an option shows",
      });
    }
    if (holeOf(sheet).hole.length === 0) {
      errors.push({
        path,
        message: "every cell is a hole or carries a colour, so there is no cell to fill",
      });
    }
    return errors.length > before || figure === undefined ? undefined : { piece: figure.forms };
  },
  // The kind reads this goal beside options alone, where the option chosen meets it.
  meets: () => false,
  alone: () => "the goal tells which of a task's options fills the cells, and the scene gives none",
  fits(sheet, goal) {
    const { hole, off } = holeOf(sheet);
    const { over, bare } = layOver(goal.piece, hole, off);
    return {
      fits: over.length === 0 && bare.length === 0,
      witness: { over: over.length, bare: bare.length },
    };
  },
};
