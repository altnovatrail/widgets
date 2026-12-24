// A figure of squares as the stage lays it: every figure of a line on cells of one size, by the
// largest among them, standing on the ground of its place in the middle; the squares that were
// there before in one colour, those a stage added in another with a mark on each, so that the two
// are told apart without the hue; and the white squares, which no count takes, with an edge. And
// where a square lies on a place, for its part. Nothing here names the DOM.
import { type Figure, type Square, squaresOf, whitesOf } from "../../kinds/line/figure.js";
import type { Box, Point } from "../frame.js";
import { circle, type Drawn, rect, VIEW } from "./shapes.js";

/** The gap round a square in its cell, as a share of the cell's side. */
const APART = 0.05;

/** The cell of a square within the figure's square of `VIEW` by `VIEW`. */
export function cellOf(figure: Figure, square: Square): Box {
  const cell = VIEW / figure.side;
  const rows = figure.figure.length;
  const columns = figure.figure[0]?.length ?? 0;
  return {
    x: (VIEW - columns * cell) / 2 + (square.column - 1) * cell,
    y: VIEW - (rows - square.row + 1) * cell,
    width: cell,
    height: cell,
  };
}

/** A square of a figure in a paint, a little in from its cell. */
function bodyOf(look: string, { x, y, width }: Box): Drawn {
  const off = width * APART;
  const side = width - 2 * off;
  return rect(look, x + off, y + off, side, side, side / 8);
}

/** The figure's squares: the white ones, then those counted, each with its mark where the stage added it. */
export const figureFigures = (figure: Figure): Drawn[] => [
  ...whitesOf(figure).map((square) => bodyOf("p-white", cellOf(figure, square))),
  ...squaresOf(figure).flatMap((square) => {
    const cell = cellOf(figure, square);
    if (!square.added) return [bodyOf("p-blue", cell)];
    const { x, y, width } = cell;
    const mark = circle("m-orange", x + width / 2, y + width / 2, (width * (1 - 2 * APART)) / 6);
    return [bodyOf("p-orange", cell), mark];
  }),
];

/** The box of a square of a figure drawn at a side about a point. */
export function squareBox(figure: Figure, square: Square, at: Point, side: number): Box {
  const cell = cellOf(figure, square);
  const k = side / VIEW;
  return {
    x: at.x - side / 2 + cell.x * k,
    y: at.y - side / 2 + cell.y * k,
    width: cell.width * k,
    height: cell.height * k,
  };
}
