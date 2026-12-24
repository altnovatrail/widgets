// A figure of squares, a thing of a place or of the options: a stage of a row that grows, as a
// statement draws it — four tiles, then seven, then ten. The author draws the squares in cells,
// rows of one width from the top, so that no rule of growth needs a name of its own here: "#" a
// square that was there before, "+" a square the stage added, "o" a white square, drawn and never
// counted, "." nothing. The two counted are drawn apart, since what was added is what the child
// looks for. A figure's number, by which the rule of a row reads it, is its count of "#" and "+": of
// a floor of white and blue tiles whose blue ones are asked, the blue. A line may make each square
// counted of the figures on its places a part of its own, so that a child rings those a stage added.
import { array, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Schema } from "./operation.js";

/** The most rows and the most columns of a figure's cells. */
export const maxSide = 10;

/** The cells: a square that was there before, a square added, a white square; "." is nothing. */
export const STAYS = "#";
export const ADDED = "+";
export const WHITE = "o";
const cells = /^[.#+o]+$/;

export interface Figure {
  /** The rows of cells from the top, all of one length. */
  readonly figure: readonly string[];
  /** The most cells along a side of any figure of the line, so that every square is one size. */
  readonly side: number;
}

/** A square of a figure, by its row and its column from the top left, from 1. */
export interface Square {
  readonly row: number;
  readonly column: number;
  readonly added: boolean;
}

/** The squares of a figure whose cells are of the signs given, row by row from the top, each row from the left. */
const squaresIn = (figure: Pick<Figure, "figure">, signs: string): readonly Square[] =>
  figure.figure.flatMap((cellsOf, row) =>
    [...cellsOf].flatMap((cell, column) =>
      signs.includes(cell) ? [{ row: row + 1, column: column + 1, added: cell === ADDED }] : [],
    ),
  );

/** The squares of a figure that its number counts, row by row from the top, each row from the left. */
export const squaresOf = (figure: Pick<Figure, "figure">): readonly Square[] =>
  squaresIn(figure, STAYS + ADDED);

/** The white squares of a figure, drawn and never counted, in the same order. */
export const whitesOf = (figure: Pick<Figure, "figure">): readonly Square[] =>
  squaresIn(figure, WHITE);

/** The greater of a figure's rows and columns: the cells its square has room for along a side. */
export const sideOf = (figure: Pick<Figure, "figure">): number =>
  Math.max(figure.figure.length, figure.figure[0]?.length ?? 0);

/** A figure as a scene describes it, its side its own, or undefined with its errors added. */
export function readFigure(value: unknown, path: string, errors: SceneError[]): Figure | undefined {
  const o = object(value, path, errors, ["figure"]);
  if (o === undefined) return undefined;
  const at = pointer(path, "figure");
  const rows = array(o.figure, at, errors, 1, maxSide);
  if (rows === undefined) return undefined;
  const known = rows.every(
    (row): row is string => typeof row === "string" && cells.test(row) && row.length <= maxSide,
  );
  if (!known) {
    errors.push({ path: at, message: `rows of 1 to ${maxSide} cells, each ".", "#", "+" or "o"` });
    return undefined;
  }
  if (rows.some((row) => row.length !== rows[0]?.length)) {
    errors.push({ path: at, message: "rows of one length" });
    return undefined;
  }
  const figure = { figure: rows };
  if (squaresOf(figure).length === 0) {
    errors.push({ path: at, message: 'a square at least, "#" or "+"' });
    return undefined;
  }
  return { ...figure, side: sideOf(figure) };
}

/** Draws every figure among a line's things at one scale: the side of the largest given to each. */
export function oneScale<T extends object>(things: Map<string, T | (T & Figure)>): void {
  const figures = [...things].flatMap(([id, thing]) => ("figure" in thing ? [{ id, thing }] : []));
  const side = Math.max(...figures.map(({ thing }) => sideOf(thing)));
  for (const { id, thing } of figures) things.set(id, { ...thing, side });
}

/** The form of a figure in the kind's schema, beside those of a look. */
export const figureForm: Schema = {
  description:
    'A figure of squares, a stage of a row that grows; its number, for the rule of a row, is its count of squares "#" and "+".',
  type: "object",
  properties: {
    figure: {
      description: `The rows of the figure's cells from the top, 1 to ${maxSide}, all of one length: "#" a square that was there before, "+" one the stage added, drawn in another colour with a mark, "o" a white one, drawn and never counted, "." nothing. All the figures of a line are drawn at one scale, each on the ground of its place.`,
      type: "array",
      items: {
        description: "A row of cells.",
        type: "string",
        minLength: 1,
        maxLength: maxSide,
        pattern: cells.source,
      },
      minItems: 1,
      maxItems: maxSide,
      contains: { description: "A row with a square.", type: "string", pattern: "[#+]" },
    },
  },
  required: ["figure"],
};

/** The part of a square of the figure on a place, by its row and its column. */
export const squarePart = (place: number, square: Square): string =>
  `square-${place}-${square.row}-${square.column}`;

/**
 * The most cells along a side of a figure whose squares are parts, by the line's count of places:
 * past them a square of the figure is smaller on a phone's sheet than a finger takes, 24 CSS px.
 */
export const mostSquares = (places: number): number =>
  places <= 2 ? 5 : places <= 3 ? 3 : places <= 5 ? 2 : 0;

/** The schema of the line's member that makes the squares parts. */
export const squaresSchema: Schema = {
  description: `Whether each square of a figure on a place that its number counts is a part of its own, "square-<place>-<row>-<column>", its row and column counted from the top left, so that a lesson's step rings the squares a stage added. An open row of things alone, of at most 5 places, not laid in lines, with no names, letters or posts, its figures at most ${mostSquares(2)} cells along a side on a row of 2 places, ${mostSquares(3)} on 3 and ${mostSquares(4)} on 4 or 5, so that a finger takes a square. False where left out; it changes no rule.`,
  type: "boolean",
};
