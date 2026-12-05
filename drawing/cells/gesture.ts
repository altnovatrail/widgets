// The learner's touches as moves of the kind, worked out apart from the document once the canvas
// has found what they fall on: a tap on a cell paints it, counts the table out by its number,
// moves a piece there, steps the path onto it or punches the paper; a fold along a line, by its
// tab, a key or a drag, folds the sheet or lays a side of the paper over; a piece dragged onto a
// cell goes there; a cut parts the side a tap lies nearest, a drag crosses from a cell onto the
// next one, or Shift and an arrow name; a drag across cells, or taps on them and again on one, lay
// a figure on them, a tap lifts it, and a drag carries it or a key turns it, lifted and laid again,
// and Shift and Enter do for figures alone what a tap does; a drag from a cell to another, or a tap
// on each, draws the rectangle with those cells at its corners, and Shift and Enter do for it what a
// tap does where a tap does another thing; the arrows take the keyboard's cursor from cell to cell. The rules then take the move or refuse it: the drawing never judges one.
import { cells } from "../../kinds/cells/index.js";
import type { Move, Scene } from "../../kinds/cells/kind.js";
import { type PolyominoOptions, setFigureOn } from "../../kinds/cells/polyomino.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { GridLine } from "./geometry.js";
import { type Picture, paperExtent } from "./picture.js";

/** A side of a line: "a", left or top; "b", right or bottom. */
export type Side = "a" | "b";

/** A cell's name, counted from 0. */
function cell(picture: Picture, index: number): string {
  return picture.places[index]?.name as string;
}

/** A side of a cell, as a tap near it or an arrow names it. */
export type Toward = "top" | "right" | "bottom" | "left";

/**
 * What a tap on a cell does: the move it makes, and the piece chosen after it, if any; on a scene
 * that cuts, a tap that names no side asks how to cut.
 */
export interface Tapped {
  readonly move?: Move;
  readonly selected?: string;
  readonly how?: true;
  /** The cells of the figure being drawn by taps, the cell tapped added last. */
  readonly hand?: readonly number[];
  /** The rectangle's first corner, the cell tapped, whose opposite corner the next tap names. */
  readonly corner?: number;
}

/**
 * A tap on a cell. On a cell of the figure being drawn by taps or keys, the hand, it lays the
 * figure, whatever else stands there, since the cell shows as the figure's. Else a piece chosen
 * goes there, or is let go where it stands there; a tap on a
 * piece chooses it, or lets it go if it was chosen — the piece touched, where the tap names one,
 * else the next piece on the same cell on the next tap; else the figure on it is lifted; else the
 * cell is painted
 * where the scene paints, the table's numbers are counted out by the cell's number where the scene
 * has a sieve, its one piece goes there where it has one, the path's end among them, and the paper
 * is punched there where it folds paper; else, where the scene cuts, the side the tap lies nearest
 * is cut, where it names one. The path's end is a piece of the picture: beside paint or another
 * piece it is chosen first, and alone it is the one piece. Where the scene lays figures, a tap on
 * a free cell that does nothing else adds the cell to the hand, so that a figure is laid without a
 * drag. Where the scene draws rectangles, a tap on a free cell that does nothing else is the
 * rectangle's first corner; with a first corner taken, a tap on any cell is the opposite one, which
 * draws it, since the corner shows as the rectangle's.
 */
export function tap(
  picture: Picture,
  selected: string | undefined,
  index: number,
  touched?: string,
  near?: Toward,
  hand: readonly number[] = [],
  corner?: number,
): Tapped {
  if (corner !== undefined) return { move: rectangleMove(picture, corner, index) };
  if (hand.includes(index)) return { move: layMove(picture, hand) };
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
  if (picture.covered?.has(index) === true) {
    return { move: { polyomino: { lift: { cell: cell(picture, index) } } } };
  }
  if (picture.operations.has("paint")) return { move: { paint: { cell: cell(picture, index) } } };
  // A sieve is only ever on a table of numbers, which the kind holds.
  if (picture.operations.has("sieve")) {
    return { move: { sieve: { by: (picture.first as number) + index } } };
  }
  const [only] = picture.pieces;
  if (picture.pieces.length === 1 && only !== undefined) {
    return { move: { [only.name]: { to: cell(picture, index) } } };
  }
  // A closed route has no end to choose: a step on is the rules' to refuse, where no piece is left.
  if (picture.operations.has("path") && picture.pieces.length === 0) {
    return { move: { path: { to: cell(picture, index) } } };
  }
  if (picture.operations.has("paper") && !picture.opened) {
    return { move: { paper: { punch: { cell: cell(picture, index) } } } };
  }
  if (picture.operations.has("cut") && near !== undefined) {
    return { move: cutAt(picture, index, near) };
  }
  // A hole takes no figure: it joins none.
  if (picture.operations.has("polyomino") && picture.places[index]?.hole !== true) {
    return { hand: [...hand, index] };
  }
  if (picture.operations.has("rectangle") && picture.places[index]?.hole !== true) {
    return { corner: index };
  }
  return picture.operations.has("cut") ? { how: true } : {};
}

/**
 * Whether a tap on a free cell draws a figure on the scene, which nothing the scene allows before
 * it in a tap takes: so the canvas's label names the keys that draw one only where they do.
 */
export function drawsByTaps(picture: Picture): boolean {
  // Asked of a cell with no piece as if no figure lay on it, so that a sheet covered whole says
  // what a tap does once a figure is lifted.
  const open: Picture = { ...picture, covered: new Set() };
  const free = picture.places.find(
    (place) => !place.hole && picture.pieces.every((piece) => piece.cell !== place.index),
  );
  return free !== undefined && tap(open, undefined, free.index).hand !== undefined;
}

/**
 * Shift and Enter on a cell where the scene lays figures: a tap that only figures take, so that
 * the keyboard lays one where a tap on a free cell paints, moves a piece or punches the paper. It
 * lifts the figure on the cell, lays the one being drawn on a cell of it, and adds a free cell to
 * it, a piece on the cell or not; a hole joins none. Undefined where the scene lays no figures,
 * which leaves the key Enter's.
 */
export function figureTap(
  picture: Picture,
  index: number,
  hand: readonly number[] = [],
): Tapped | undefined {
  if (!picture.operations.has("polyomino")) return undefined;
  if (picture.covered?.has(index) === true) {
    return { move: { polyomino: { lift: { cell: cell(picture, index) } } } };
  }
  if (hand.includes(index)) return { move: layMove(picture, hand) };
  return picture.places[index]?.hole === true ? {} : { hand: [...hand, index] };
}

/**
 * Whether a tap on a free cell takes the rectangle's first corner on the scene, which nothing the
 * scene allows before it in a tap takes: so the canvas's label names Enter for it only where it
 * does, and Shift and Enter elsewhere.
 */
export function cornersByTaps(picture: Picture): boolean {
  const free = picture.places.find(
    (place) => !place.hole && picture.pieces.every((piece) => piece.cell !== place.index),
  );
  return free !== undefined && tap(picture, undefined, free.index).corner !== undefined;
}

/**
 * Shift and Enter on a cell where the scene draws rectangles and lays no figures, whose key it is
 * there: the tap that only the rectangle takes, so that the keyboard draws one where a tap on a free
 * cell paints, moves a piece or punches the paper. With a first corner taken it draws the rectangle
 * to the cell; else the cell is the first corner, but a hole. Undefined where the scene draws no
 * rectangles, which leaves the key Enter's.
 */
export function cornerTap(picture: Picture, index: number, corner?: number): Tapped | undefined {
  if (!picture.operations.has("rectangle")) return undefined;
  if (corner !== undefined) return { move: rectangleMove(picture, corner, index) };
  return picture.places[index]?.hole === true ? {} : { corner: index };
}

/** The rectangle with two cells at its opposite corners, in the order the learner named them. */
export function rectangleMove(picture: Picture, from: number, to: number): Move {
  return { rectangle: { from: cell(picture, from), to: cell(picture, to) } };
}

/** Where a cell of a figure goes, by its row and column: the figure carried, turned or flipped. */
export type Placing = (row: number, col: number) => readonly [number, number];

/** What a figure carried, turned or flipped asks: the moves to play in turn, or a refusal. */
export type Relaid = { readonly moves: readonly Move[] } | { readonly reason: string };

/**
 * The figure on a cell laid again where place takes each of its cells: lifted, then laid there.
 * The rules are asked first, so that a lay they would refuse leaves the figure where it lies and
 * plays nothing; a place off the sheet is refused as a cell it does not have, and the same cells
 * ask no move.
 */
export function relay(
  scene: Scene,
  state: State,
  picture: Picture,
  index: number,
  place: Placing,
): Relaid {
  const figure = picture.figures?.find((cells) => cells.includes(index));
  if (figure === undefined) return { reason: "not-laid" };
  const moved: number[] = [];
  for (const i of figure) {
    const [row, col] = place(Math.floor(i / picture.cols), i % picture.cols);
    if (row < 0 || row >= picture.rows || col < 0 || col >= picture.cols) {
      return { reason: "no-cell" };
    }
    moved.push(row * picture.cols + col);
  }
  if (moved.every((i) => figure.includes(i))) return { moves: [] };
  const lift: Move = { polyomino: { lift: { cell: cell(picture, index) } } };
  const lay = layMove(picture, moved);
  const lifted = cells.play(scene, state, lift, AT);
  if (!lifted.ok) return { reason: lifted.reason };
  const laid = cells.play(scene, lifted.state, lay, AT);
  if (!laid.ok) return { reason: laid.reason };
  // In a set, a figure turned over may be another figure's shape, which the rules would take: the
  // figure carried stays itself, as a shape the scene does not turn so is refused.
  const options = scene.operations.find(({ op }) => op.name === "polyomino")?.options as
    | PolyominoOptions
    | undefined;
  if (
    options?.set !== undefined &&
    setFigureOn(scene.sheet, options, moved) !== setFigureOn(scene.sheet, options, figure)
  ) {
    return { reason: "not-a-shape" };
  }
  return { moves: [lift, lay] };
}

// The rules of cells draw nothing at random and read no version.
const AT = { version: 0, seed: "0" } as const;

/** A figure carried by whole cells, from the cell it was taken by to the cell it is let go on. */
export function carried(picture: Picture, from: number, to: number): Placing {
  const rows = Math.floor(to / picture.cols) - Math.floor(from / picture.cols);
  const cols = (to % picture.cols) - (from % picture.cols);
  return (row, col) => [row + rows, col + cols];
}

/**
 * What a key, by its letter, does to the figure on the keyboard's cursor: R turns it a quarter
 * clockwise about the cursor's cell, F turns it over, its left and right changed within the
 * columns it covers, so that the cursor's cell, where it goes too, stays under the figure;
 * undefined for any other key, or where no figure lies on the cell.
 */
export function figureKey(
  picture: Picture,
  index: number,
  letter: string | undefined,
): Placing | undefined {
  const figure = picture.figures?.find((cells) => cells.includes(index));
  if (figure === undefined) return undefined;
  const { cols } = picture;
  const [r, c] = [Math.floor(index / cols), index % cols];
  if (letter === "r") return (row, col) => [r + (col - c), c - (row - r)];
  if (letter === "f") {
    const across = figure.map((i) => i % cols);
    const sum = Math.min(...across) + Math.max(...across);
    return (row, col) => [row, sum - col];
  }
  return undefined;
}

/** A piece dragged onto a cell. */
export function drop(picture: Picture, piece: string, index: number): Move {
  return { [piece]: { to: cell(picture, index) } };
}

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/**
 * The cut of a side of a cell, named by its line and the row or column it lies beside; a side on
 * the sheet's edge too, which the rules refuse.
 */
export function cutAt(picture: Picture, index: number, toward: Toward): Move {
  const [row, col] = [Math.floor(index / picture.cols), index % picture.cols];
  if (toward === "left" || toward === "right") {
    return { cut: { side: `v${toward === "left" ? col : col + 1}:${letters[row]}` } };
  }
  return { cut: { side: `h${toward === "top" ? row : row + 1}:${col + 1}` } };
}

/**
 * A drag from a cell onto a cell beside it, where the scene cuts: the cut of the side between
 * them; undefined for cells apart, or for a drag that ends on no cell.
 */
export function cutMove(picture: Picture, from: number, to: number | undefined): Move | undefined {
  if (to === undefined) return undefined;
  const [a, b] = [Math.min(from, to), Math.max(from, to)];
  if (b === a + 1 && a % picture.cols < picture.cols - 1) return cutAt(picture, a, "right");
  if (b === a + picture.cols) return cutAt(picture, a, "bottom");
  return undefined;
}

/** A drag across cells, where the scene lays figures: a figure laid on the cells it passed. */
export function layMove(picture: Picture, cells: readonly number[]): Move {
  return { polyomino: { lay: { cells: cells.map((index) => cell(picture, index)) } } };
}

const TOWARD: Readonly<Record<string, Toward>> = {
  ArrowUp: "top",
  ArrowRight: "right",
  ArrowDown: "bottom",
  ArrowLeft: "left",
};

/**
 * Shift and an arrow on a cell, where the scene cuts: the cut of the cell's side the arrow points
 * to; undefined for any other key, or where the scene does not cut.
 */
export function cutKey(picture: Picture, index: number, key: string): Move | undefined {
  const toward = TOWARD[key];
  return toward === undefined || !picture.operations.has("cut")
    ? undefined
    : cutAt(picture, index, toward);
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

const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

/**
 * The cell an arrow key takes the keyboard's cursor to from a cell, kept on the sheet; undefined
 * for any other key. On a table of numbers the left and right arrows go on in the reading order,
 * as the numbers do, past a row's end into the next row and before its start into the row above.
 */
export function arrow(picture: Picture, index: number, key: string): number | undefined {
  const step = ARROWS[key];
  if (step === undefined) return undefined;
  if (picture.first !== undefined && step[1] !== 0) {
    return Math.min(picture.rows * picture.cols - 1, Math.max(0, index + step[1]));
  }
  const row = Math.min(picture.rows - 1, Math.max(0, Math.floor(index / picture.cols) + step[0]));
  const col = Math.min(picture.cols - 1, Math.max(0, (index % picture.cols) + step[1]));
  return row * picture.cols + col;
}
