// Which piece is left over, where the pieces are a task's options and the answer is a tap: a roof of
// squares and five sheets, four of which cover it. Each of the options lays one figure, the one
// shape its operation polyomino gives, and the options are told together: the one that fits is the
// one whose others, each once, cover the cells to fill and no other. The cover is read off the
// scene by the search of the figures of a set that fill, and nothing is laid, so the board may be
// larger than the states of laying the figures would let it be.
import { object } from "../../cores/json.js";
import type { Goal, Told } from "./operation.js";
import { bareCells, type PolyominoOptions, type Square } from "./polyomino.js";
import { covers, fillTries, placeCells } from "./set.js";
import { cellName } from "./sheet.js";

/** What the goal reads of an option: every way its figure may lie. */
export interface Left {
  readonly forms: readonly (readonly Square[])[];
}

export const shapeLeft: Goal<Left> = {
  name: "shape_left",
  schema: {
    description:
      "Beside a task's options, each of which gives the operation polyomino one shape, its figure: the option that leads to the goal is the one left over, whose others, each once, turned and turned over as each one's polyomino allows, cover the cells to fill — each that is no hole and carries no colour, nor has a quarter coloured or cut out — and no other. The scene gives options, and its sheet a cell to fill.",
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
    if (bareCells(sheet).size === 0) {
      errors.push({
        path,
        message: "every cell is a hole or carries a colour, so there is no cell to fill",
      });
    }
    return errors.length > before || figure === undefined ? undefined : { forms: figure.forms };
  },
  // The kind reads this goal beside options alone, where the option chosen meets it.
  meets: () => false,
  fitsAmong(sheet, each, ids) {
    const units = bareCells(sheet);
    const figures = each.map(({ forms }, i) => ({ id: ids[i] as string, forms }));
    return figures.map((left): Told => {
      const others = figures.filter((figure) => figure !== left);
      const together = others.reduce((sum, { forms }) => sum + (forms[0]?.length ?? 0), 0);
      // The count alone tells most options off, and the search is asked for the rest.
      if (together !== units.size) return { fits: false, witness: { together } };
      const { found, past } = covers(
        others,
        units,
        others.length,
        (form) => form.length,
        (form, at, free) => placeCells(sheet, form, at, free),
      );
      const [cover] = found;
      if (cover === undefined && past) {
        return {
          refused: `the figures of the other options are tried in more than ${fillTries} places, past what a scene is read in`,
        };
      }
      if (cover === undefined) return { fits: false, witness: { together } };
      const laid = cover.map((placed) => ({
        figure: (others[placed.member] as { readonly id: string }).id,
        cells: [...placed.units].sort((a, b) => a - b).map((unit) => cellName(sheet, unit)),
      }));
      return { fits: true, witness: { together, laid } };
    });
  },
};
