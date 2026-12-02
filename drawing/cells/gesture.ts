// The learner's touches as moves of the kind, worked out apart from the document: a tap on a cell
// paints it, moves a piece there or punches the paper; a tap on a line's tab folds along it; a drag
// across a line folds the part it starts on over the line, as the prototype of folds has it; a
// piece dragged onto a cell goes there. The rules then take the move or refuse it: the drawing
// never judges one.
import type { Move } from "../../kinds/cells/kind.js";
import {
  cellRect,
  type GridLine,
  linePosition,
  type Point,
  type Rect,
  TAB,
  tabCentre,
  UNIT,
} from "./geometry.js";
import { type Picture, type Place, paperExtent } from "./picture.js";

/** What a point of the drawing falls on: a line's tab, a cell, or neither. */
export type Hit =
  | { readonly kind: "line"; readonly line: GridLine }
  | { readonly kind: "cell"; readonly index: number }
  | { readonly kind: "none" };

/** A side of a line: "a", left or top; "b", right or bottom. */
export type Side = "a" | "b";

/** What a point of the drawing, in its units, falls on. */
export function hit(picture: Picture, point: Point): Hit {
  for (const line of picture.lines) {
    const centre = tabCentre(line, picture.edge);
    // A tab in the margin takes a touch a little past its disc; one over the sheet's cells, where
    // folded paper leaves it, its disc alone, so the cells round it stay the cells'.
    const reach = onSheet(picture, centre) ? TAB : TAB * 1.4;
    if (Math.hypot(point.x - centre.x, point.y - centre.y) <= reach) return { kind: "line", line };
  }
  const col = Math.floor(point.x / UNIT);
  const row = Math.floor(point.y / UNIT);
  if (row < 0 || row >= picture.rows || col < 0 || col >= picture.cols) return { kind: "none" };
  return { kind: "cell", index: row * picture.cols + col };
}

function onSheet(picture: Picture, point: Point): boolean {
  return (
    point.x >= 0 && point.y >= 0 && point.x < picture.cols * UNIT && point.y < picture.rows * UNIT
  );
}

/** Where a piece is drawn on its place: alone in the middle, or two to a cell side by side. */
export function pieceRect(picture: Picture, name: string, place: Place): Rect {
  const here = picture.pieces.filter((piece) => piece.cell === place.index);
  const size = here.length > 1 ? 0.5 * UNIT : 0.72 * UNIT;
  const index = Math.max(
    0,
    here.findIndex((piece) => piece.name === name),
  );
  const shift = here.length > 1 ? (index % 2 === 0 ? -0.22 : 0.22) * UNIT : 0;
  const { x, y } = cellRect(place.row, place.col);
  return {
    x: x + UNIT / 2 + shift - size / 2,
    y: y + UNIT / 2 + shift - size / 2,
    width: size,
    height: size,
  };
}

/**
 * The piece a point on a cell touches: the one whose glyph is nearest it, so that of two pieces
 * on one cell the learner takes the one they touched.
 */
export function pieceAt(picture: Picture, index: number, point: Point): string | undefined {
  const place = picture.places[index];
  if (place === undefined) return undefined;
  let nearest: string | undefined;
  let distance = Number.POSITIVE_INFINITY;
  for (const piece of picture.pieces) {
    if (piece.cell !== index) continue;
    const r = pieceRect(picture, piece.name, place);
    const d = Math.hypot(point.x - (r.x + r.width / 2), point.y - (r.y + r.height / 2));
    if (d < distance) {
      distance = d;
      nearest = piece.name;
    }
  }
  return nearest;
}

/** A cell's name, counted from 0. */
function cell(picture: Picture, index: number): string {
  return picture.places[index]?.name as string;
}

/** What a tap on a cell does: the move it makes, and the piece chosen after it, if any. */
export interface Tapped {
  readonly move?: Move;
  readonly selected?: string;
}

/**
 * A tap on a cell. A piece chosen goes there, or is let go where it stands there; a tap on a
 * piece chooses it, or lets it go if it was chosen — the piece touched, where the tap names one,
 * else the next piece on the same cell on the next tap; else the cell is painted
 * where the scene paints, its one piece goes there where it has one, and the paper is punched
 * there where it folds paper.
 */
export function tap(
  picture: Picture,
  selected: string | undefined,
  index: number,
  touched?: string,
): Tapped {
  const chosen = picture.pieces.find((piece) => piece.name === selected);
  const here = picture.pieces.filter((piece) => piece.cell === index);
  if (chosen !== undefined && chosen.cell !== index) {
    return { move: { [chosen.name]: { to: cell(picture, index) } } };
  }
  if (here.length > 0) {
    if (touched !== undefined && here.some((piece) => piece.name === touched)) {
      return touched === selected ? {} : { selected: touched };
    }
    const next = chosen === undefined ? 0 : here.indexOf(chosen) + 1;
    const piece = here[next];
    return piece === undefined ? {} : { selected: piece.name };
  }
  if (picture.operations.has("paint")) return { move: { paint: { cell: cell(picture, index) } } };
  const [only] = picture.pieces;
  if (picture.pieces.length === 1 && only !== undefined) {
    return { move: { [only.name]: { to: cell(picture, index) } } };
  }
  if (picture.operations.has("paper") && !picture.opened) {
    return { move: { paper: { punch: { cell: cell(picture, index) } } } };
  }
  return {};
}

/** A piece dragged onto a cell. */
export function drop(picture: Picture, piece: string, index: number): Move {
  return { [piece]: { to: cell(picture, index) } };
}

/** The name of a side of a line, as a fold of paper lays it. */
function sideName(line: GridLine, side: Side): string {
  if (line.vertical) return side === "a" ? "left" : "right";
  return side === "a" ? "top" : "bottom";
}

/**
 * The side of a line the paper is narrower on, which a tap on its tab lays over; the left or top
 * one where both are as wide.
 */
export function narrower(picture: Picture, line: GridLine): Side {
  const extent = paperExtent(picture);
  const [first, last] = line.vertical ? [extent.c0, extent.c1] : [extent.r0, extent.r1];
  return last + 1 - line.k < line.k - first ? "b" : "a";
}

/** The side with fewer cells of paper, which the prototype folds over: the left or top one on a tie. */
export function smaller(picture: Picture, line: GridLine): Side {
  let a = 0;
  let b = 0;
  for (const place of picture.places) {
    if (place.hole) continue;
    const at = line.vertical ? place.col : place.row;
    if (at < line.k) a++;
    else b++;
  }
  return b < a ? "b" : "a";
}

/** The fold along a line with a side laid over: the scene's fold, or a fold of its paper. */
export function foldMove(picture: Picture, line: GridLine, side: Side): Move {
  if (picture.operations.has("fold")) return { fold: { line: line.name } };
  return { paper: { fold: { line: line.name, lay: sideName(line, side) } } };
}

/** The side a tap on a line's tab lays over: the paper's narrower part, or the side with fewer cells. */
export function tabSide(picture: Picture, line: GridLine): Side {
  return picture.operations.has("fold") ? smaller(picture, line) : narrower(picture, line);
}

/** A fold the learner drags: its line, the side laid over, and how far, from 0 to 1. */
export interface Dragged {
  readonly line: GridLine;
  readonly side: Side;
  readonly progress: number;
}

/**
 * A drag across the sheet as a fold: across the vertical lines where it goes more across than
 * down, the line nearest the drag's middle in its direction, the side it starts on laid over; how
 * far, as the part laid over turns about the line, its edge at the drag's end. None where no line
 * lies that way.
 */
export function dragged(picture: Picture, from: Point, to: Point): Dragged | undefined {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const vertical = Math.abs(dx) >= Math.abs(dy);
  const [start, move] = vertical ? [from.x, dx] : [from.y, dy];
  if (move === 0) return undefined;
  const middle = start + move / 2;
  let best: GridLine | undefined;
  for (const line of picture.lines) {
    if (line.vertical !== vertical) continue;
    const at = linePosition(line);
    if (Math.abs(at - start) < 0.08 * UNIT || Math.sign(at - start) !== Math.sign(move)) continue;
    if (best === undefined || Math.abs(at - middle) < Math.abs(linePosition(best) - middle))
      best = line;
  }
  if (best === undefined) return undefined;
  const at = linePosition(best);
  const progress = Math.min(
    1,
    Math.max(0, (move * Math.sign(at - start)) / (2 * Math.abs(at - start))),
  );
  return { line: best, side: start < at ? "a" : "b", progress };
}

const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

/** The cell an arrow key takes the keyboard's cursor to from a cell, kept on the sheet; undefined for any other key. */
export function arrow(picture: Picture, index: number, key: string): number | undefined {
  const step = ARROWS[key];
  if (step === undefined) return undefined;
  const row = Math.min(picture.rows - 1, Math.max(0, Math.floor(index / picture.cols) + step[0]));
  const col = Math.min(picture.cols - 1, Math.max(0, (index % picture.cols) + step[1]));
  return row * picture.cols + col;
}
