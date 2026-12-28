// The fewest squares a sheet falls into, cut along its lines: a 5 by 7 sheet falls into 5, one of 5
// by 5, two of 2 by 2 and two cells. The cuts are a sketch, which the learner draws and takes back, since
// the ways to cut a sheet are far past the search: the fewest is told off the sheet's size alone, by
// laying squares into it row by row, and a state meets the goal by any way that takes no more.
import { object } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { type CutOptions, cutBetweenParts, cutsOf, partsOf } from "./cut.js";
import type { Goal } from "./operation.js";
import { cellName, type Sheet, type State } from "./sheet.js";

/** The most rows and columns of a sheet whose fewest squares are told. */
export const maxSquaresSide = 10;

interface Square {
  readonly row: number;
  readonly col: number;
  readonly side: number;
}

/** The fewest squares a sheet of rows by cols falls into, in a way that takes as many. */
export function fewestSquares(rows: number, cols: number): readonly Square[] {
  // How many rows of each column are laid: the next square goes in the first column laid least.
  const laid = new Array<number>(cols).fill(0);
  const way: Square[] = [];
  let best: readonly Square[] | undefined;
  const lay = (): void => {
    const row = Math.min(...laid);
    if (row === rows) {
      best = [...way];
      return;
    }
    // This way takes one square more at least.
    if (best !== undefined && way.length + 1 >= best.length) return;
    const col = laid.indexOf(row);
    let wide = 1;
    while (laid[col + wide] === row) wide += 1;
    for (let side = Math.min(wide, rows - row); side > 0; side -= 1) {
      way.push({ row, col, side });
      laid.fill(row + side, col, col + side);
      lay();
      laid.fill(row, col, col + side);
      way.pop();
    }
  };
  lay();
  return best ?? [];
}

/** How many squares a state's cuts part the sheet into; undefined where a part is no square. */
function squaresOf(sheet: Sheet, state: State): number | undefined {
  const cuts = cutsOf(sheet, state);
  if (cuts === undefined) return undefined;
  const { of, sizes } = partsOf(sheet, cuts);
  if (!cutBetweenParts(sheet, cuts, of)) return undefined;
  const squares = sizes.every((size, part) => {
    const cells = of.flatMap((other, cell) => (other === part ? [cell] : []));
    const reach = (at: readonly number[]) => Math.max(...at) - Math.min(...at) + 1;
    const tall = reach(cells.map((cell) => Math.floor(cell / sheet.cols)));
    const wide = reach(cells.map((cell) => cell % sheet.cols));
    return tall === wide && size === tall * wide;
  });
  return squares ? sizes.length : undefined;
}

export interface FewestOptions {
  readonly way: readonly Square[];
}

/** Every part of the sheet is a square, and no way takes fewer; the key is how many. */
export const squaresFewest: Goal<FewestOptions> = {
  name: "squares_fewest",
  schema: {
    description: `The sheet is cut into squares alone, as few as there can be, every side cut lying between two of them; the key is how many, told off the sheet's size. The scene allows a cut that is a sketch, along one side at a time and with none cut at the start, on a sheet of ${maxSquaresSide} rows and columns at most with no hole and no wall.`,
    type: "object",
    unevaluatedProperties: false,
  },
  read(value, sheet, path, errors: SceneError[], operations) {
    const before = errors.length;
    object(value, path, errors, []);
    const cut = operations.get("cut") as CutOptions | undefined;
    // A cut that does not read has its own errors alone.
    if (!operations.has("cut") || (cut !== undefined && cut.sketch !== true)) {
      errors.push({
        path,
        message: "the scene allows no cut that is a sketch to cut the squares by",
      });
    } else if (cut !== undefined && (cut.along !== "side" || cut.sides !== undefined)) {
      errors.push({
        path,
        message:
          "a sketch along one side at a time, with none cut at the start: any other may keep the fewest squares out of reach",
      });
    }
    const { rows, cols, holes, walls } = sheet;
    if (Math.max(rows, cols) > maxSquaresSide || holes.size + walls.size > 0) {
      errors.push({
        path,
        message: `a sheet of ${maxSquaresSide} rows and columns at most, with no hole and no wall`,
      });
    }
    return errors.length > before ? undefined : { way: fewestSquares(rows, cols) };
  },
  meets: (sheet, { way }, state) => squaresOf(sheet, state) === way.length,
  asks: (sheet, { way }) => ({
    key: "value",
    value: way.length,
    witness: {
      squares: way.map(
        ({ row, col, side }): Json => ({ at: cellName(sheet, row * sheet.cols + col), side }),
      ),
    },
  }),
};
