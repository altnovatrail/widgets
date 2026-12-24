// A figure of squares as the stage lays it: every figure of a line on cells of one size, by the
// largest among them, standing on the ground of its place in the middle; the squares that were
// there before in one colour, those a stage added in another with a mark on each, so that the two
// are told apart without the hue. And where a square lies on a place, for its part. Nothing here
// names the DOM.
import { type Figure, type Square, squaresOf } from "../../kinds/line/figure.js";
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

/** The figure's squares, each with its mark where the stage added it. */
export const figureFigures = (figure: Figure): Drawn[] =>
  squaresOf(figure).flatMap((square) => {
    const { x, y, width } = cellOf(figure, square);
    const off = width * APART;
    const side = width - 2 * off;
    const body = rect(square.added ? "p-orange" : "p-blue", x + off, y + off, side, side, side / 8);
    return square.added
      ? [body, circle("m-orange", x + width / 2, y + width / 2, side / 6)]
      : [body];
  });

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
