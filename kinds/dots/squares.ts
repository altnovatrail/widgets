// A figure on squared paper of a scene of dots: a sheet of cells, so many across and down, with a
// figure drawn on it by its corners, each where the sheet's lines cross, or two such figures apart,
// for a goal that asks how many squares one takes, or how many more than the other. The cells are the parts, not the figure's sides: one lies whole in the
// figure, or a side cuts it in two from corner to corner and a half of it does, or a side of
// another slope leaves some part of it in, or none of it is. The area is worked out from the
// corners in whole numbers, twice over, and never from the cells, so it holds for a slanting side
// of any slope; what a child counts, the wholes and the halves two by two, is its witness. The
// halves joined are held as a set, not by which two were joined: two halves make a square whichever
// they are, and a state that named the pairs would have one count of squares made in many ways.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type FigureColor, meet, readFigureColor, sidesOf } from "./bands.js";
import { inside, type Place, turn, twiceArea } from "./pieces.js";
import { checkOutline, readCorners } from "./plane.js";
import { cellPart } from "./sticks.js";

/** The fewest and the most cells of a sheet one way: twelve across still take a finger on a phone. */
export const minCells = 2;
export const maxCells = 12;

/** The most corners of a figure on the sheet. */
export const maxFigureCorners = 16;

/**
 * The most halves a scene joins two by two: eight are joined by four moves, over 128 states with
 * nothing chosen, and fit what a child keeps count of.
 */
export const maxHalves = 8;

/** The most figures of a sheet: a task compares two. */
export const maxFigures = 2;

/** A figure's letter, which tells it from the other in a statement: one capital, in any script. */
export const labelPattern = "^\\p{Lu}$";

/** The part of a figure by its number, and of the squares made of the halves joined. */
export const figurePart = (figure: number): string => `figure-${figure}`;
export const JOINED_PART = "joined";

/** Half a cell in a figure: the cell's part and the three corners of the half. */
export interface Half {
  readonly cell: string;
  readonly corners: readonly [Place, Place, Place];
}

export interface SquaresFigure {
  /** Its number from 1, in the scene's order. */
  readonly number: number;
  /** The letter written in it; null where it has none. */
  readonly label: string | null;
  /** The colour it is painted in; null where the scene names none. */
  readonly color: FigureColor | null;
  /** The figure's corners, in the scene's order round it. */
  readonly corners: readonly Place[];
  /** The cells wholly in the figure, by their parts, in rows from the top left. */
  readonly wholes: readonly string[];
  /** The halves of cells in the figure, in rows from the top left. */
  readonly halves: readonly Half[];
  /** The cells some other part of which is in the figure, by their parts, in rows. */
  readonly rest: readonly string[];
  /** Twice the figure's area, in cells. */
  readonly twice: number;
}

export interface Squares {
  readonly across: number;
  readonly down: number;
  readonly figures: readonly SquaresFigure[];
}

/** The ways a fork's option takes the halves: each a whole square, none of them, or two make one. */
export const halvesAs = ["as-wholes", "left-out", "in-twos"] as const;
export type HalvesAs = (typeof halvesAs)[number];

const thrice = ({ x, y }: Place): Place => ({ x: 3 * x, y: 3 * y });

/**
 * What of the cell at a place is in the figure: "whole", "none", its half by the half's corners, or
 * "rest". The figure's corners stand where the sheet's lines cross, so a side goes through the
 * inside of a cell from one of its sides to another, never ending there.
 */
function cellIn(
  corners: readonly Place[],
  x: number,
  y: number,
): "whole" | "none" | "rest" | Half["corners"] {
  const cell = [
    { x, y },
    { x: x + 1, y },
    { x: x + 1, y: y + 1 },
    { x, y: y + 1 },
  ] as const;
  const through = corners
    .map((from, i) => [from, corners[(i + 1) % corners.length] as Place] as const)
    .filter(([a, b]) => {
      const over =
        Math.min(a.x, b.x) <= x &&
        Math.max(a.x, b.x) >= x + 1 &&
        Math.min(a.y, b.y) <= y &&
        Math.max(a.y, b.y) >= y + 1;
      const sides = cell.map((p) => Math.sign(turn(a, b, p)));
      return over && sides.includes(1) && sides.includes(-1);
    });
  // Three times every place, so that the middle of a half is whole.
  const round = corners.map(thrice);
  const holds = (triangle: readonly [Place, Place, Place]): boolean => {
    const [a, b, c] = triangle;
    return inside({ x: a.x + b.x + c.x, y: a.y + b.y + c.y }, round);
  };
  const [first, ...more] = through;
  if (first === undefined) return holds([cell[0], cell[1], cell[2]]) ? "whole" : "none";
  const cut = cell.findIndex((p) => turn(first[0], first[1], p) === 0);
  const off = cell.filter((p) => turn(first[0], first[1], p) !== 0);
  if (more.length > 0 || cut === -1 || off.length !== 2) return "rest";
  const [a, b, c, d] = [0, 1, 2, 3].map((k) => cell[(cut + k) % 4]) as [Place, Place, Place, Place];
  return holds([a, b, c]) ? [a, b, c] : [a, c, d];
}

/** A figure read from a scene, with what each cell of a sheet so large holds of it. */
function readFigure(
  value: unknown,
  number: number,
  sheet: { readonly x: number; readonly y: number },
  errors: SceneError[],
): SquaresFigure | undefined {
  const at = pointer("/squares/figures", number - 1);
  const members = object(value, at, errors, ["corners"], ["label", "color"]);
  if (members === undefined) return undefined;
  const label = Object.hasOwn(members, "label")
    ? string(
        members.label,
        pointer(at, "label"),
        errors,
        new RegExp(labelPattern, "u"),
        "one capital letter",
      )
    : null;
  const color = readFigureColor(members, at, errors);
  const path = pointer(at, "corners");
  const corners = readCorners(members.corners, path, errors, maxFigureCorners, sheet);
  if (corners === undefined || label === undefined || color === undefined) return undefined;
  const before = errors.length;
  checkOutline(corners, path, errors);
  if (errors.length > before) return undefined;
  const wholes: string[] = [];
  const halves: Half[] = [];
  const rest: string[] = [];
  for (let y = 0; y < sheet.y; y++) {
    for (let x = 0; x < sheet.x; x++) {
      const of = cellIn(corners, x, y);
      const cell = cellPart(x, y);
      if (of === "whole") wholes.push(cell);
      else if (of === "rest") rest.push(cell);
      else if (of !== "none") halves.push({ cell, corners: of });
    }
  }
  const twice = Math.abs(twiceArea(corners));
  return { number, label, color, corners, wholes, halves, rest, twice };
}

/** The cells a figure takes, whole or some part of them. */
export const cellsOf = (figure: SquaresFigure): string[] => [
  ...figure.wholes,
  ...figure.halves.map((half) => half.cell),
  ...figure.rest,
];

/**
 * Squared paper with its figures read from a scene; undefined with its errors added where the
 * schema refuses it or cannot say what is wrong: a corner off the sheet, two at one place, one a
 * straight side passes, sides that touch or cross, and two figures of one cell, of one place or
 * without a letter of their own each.
 */
export function readSquares(value: unknown, errors: SceneError[]): Squares | undefined {
  const members = object(value, "/squares", errors, ["across", "down", "figures"]);
  if (members === undefined) return undefined;
  const across = integer(members.across, "/squares/across", errors, minCells, maxCells);
  const down = integer(members.down, "/squares/down", errors, minCells, maxCells);
  const items = array(members.figures, "/squares/figures", errors, 1, maxFigures);
  if (across === undefined || down === undefined || items === undefined) return undefined;
  const figures: SquaresFigure[] = [];
  for (const [i, item] of items.entries()) {
    const figure = readFigure(item, i + 1, { x: across, y: down }, errors);
    if (figure === undefined) return undefined;
    figures.push(figure);
  }
  const [one, other] = figures as [SquaresFigure, SquaresFigure | undefined];
  if (other !== undefined) {
    const touch = sidesOf(one.corners).some(([a, b]) =>
      sidesOf(other.corners).some(([c, d]) => meet(a, b, c, d)),
    );
    const message =
      one.label === null || other.label === null || one.label === other.label
        ? "two figures each with a letter of its own, which the statement names it by"
        : touch || cellsOf(other).some((cell) => cellsOf(one).includes(cell))
          ? "figures apart: the two touch, cross or lie one in the other"
          : undefined;
    if (message !== undefined) {
      errors.push({ path: "/squares/figures", message });
      return undefined;
    }
  }
  return { across, down, figures };
}

/** Whether a sheet has a cell of a part's name. */
export const isCell = (squares: Squares, part: unknown): part is string => {
  for (let y = 0; y < squares.down; y++) {
    for (let x = 0; x < squares.across; x++) if (part === cellPart(x, y)) return true;
  }
  return false;
};

/** The halves a list names, by their cells' parts in rows: what is no half counts as none. */
export const halvesOf = (squares: Squares, list: readonly unknown[]): string[] =>
  allHalves(squares).filter((cell) => list.includes(cell));

/** Every half of the sheet, by its cell's part. */
export const allHalves = (squares: Squares): string[] =>
  squares.figures.flatMap((figure) => figure.halves.map((half) => half.cell));

/** The joined halves two more are joined to, or the code of the refusal. */
export function join(
  squares: Squares,
  joined: readonly string[],
  value: unknown,
): readonly string[] | string {
  if (!Array.isArray(value) || value.length !== 2 || value[0] === value[1]) return "not-a-move";
  if (!value.every((cell) => isCell(squares, cell))) return "no-cell";
  if (halvesOf(squares, value).length < 2) return "no-half";
  if (value.some((cell) => joined.includes(cell))) return "joined";
  return halvesOf(squares, [...joined, ...value]);
}

/** What keeps a scene from joining the halves of its figure, or undefined where nothing does. */
export function unjoined(squares: Squares): string | undefined {
  const { length } = allHalves(squares);
  return squares.figures.length === 1 && length >= 2 && length <= maxHalves && length % 2 === 0
    ? undefined
    : `one figure of 2 to ${maxHalves} halves of squares, an even count, which it joins two by two`;
}
