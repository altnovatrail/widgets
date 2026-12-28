// The pieces of the flat panel of cells, worked out with no DOM: "which piece fills the hole", a
// board of tiles with a hole and the pieces to choose under it, each drawn apart in a slot of its own at
// the board's cell size with its letter under it. The pieces are the figures of a task's set, the
// shapes of any other polyomino, or the figures of a task's options. A piece of a polyomino is
// chosen by a tap, turned in its slot by a tap on it again, and laid by a tap on a cell, its first
// square in reading order there; laid, a set's piece lies on the board with its letter and leaves
// its slot an outline, and a tap on the figure or on that outline lifts it. An option's piece is
// only chosen, by the kind's tap on an option. Which piece is chosen and how each lies in its slot
// are the panel's, and no state holds them. A piece laid over another, or over the hole, lies faded
// there, the squares left over and left bare ringed; the slot of a piece another may be laid over
// holds what of it sticks out, so that nothing laid over passes the slot.

import type { Move, Scene } from "../../kinds/cells/kind.js";
import {
  LAY_ON,
  type Lay,
  type LayOn,
  laidOn,
  laidOver,
  layOverPiece,
} from "../../kinds/cells/lay.js";
import { OPTION, optionPart } from "../../kinds/cells/options.js";
import { laysBoard, shapePart, shapesOf } from "../../kinds/cells/parts.js";
import {
  formKey,
  forms,
  laidOf,
  normal,
  type PolyominoOptions,
  placesOf,
  type Square,
} from "../../kinds/cells/polyomino.js";
import { figurePart } from "../../kinds/cells/set.js";
import { cellAt, cellName, type Sheet, type State } from "../../kinds/cells/sheet.js";
import type { Device } from "../cards/picture.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, path, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import type { TreeHeld } from "./flatFactors.js";
import { CHOSEN, optionLetters } from "./flatOptions.js";
import { inLines, lineWidth } from "./flatStrip.js";
import { flatWords, type Language } from "./text.js";

/** A piece the panel lays apart. */
export interface Piece {
  /** Its part: `figure-<id>` of a set, `shape-<n>` of another polyomino, `option-<id>` of an option. */
  readonly part: string;
  /** The ID of the set's figure or of the option; none of a shape, which has no name. */
  readonly id?: string;
  /** The letter under it; empty where it has none. */
  readonly letter: string;
  /** Every way it may lie, each at its grid's corner, the scene's own first. */
  readonly ways: readonly (readonly Square[])[];
  /**
   * Where a piece of the scene laid over it would pass its slot: its squares as the scene draws it
   * and those of each piece laid over it that would, on its own grid, which its slot holds.
   */
  readonly around?: readonly Square[];
}

/** The pieces of a scene, in the scene's order. */
export interface Pieces {
  readonly pieces: readonly Piece[];
  /** Whether a tap lays them on the board, a polyomino's; a task's options are only chosen. */
  readonly lays: boolean;
}

export { shapePart };

const polyominoOf = (scene: Scene): PolyominoOptions | undefined =>
  scene.operations.find(({ op }) => op.name === "polyomino")?.options as
    | PolyominoOptions
    | undefined;

/**
 * The holes of a sheet outside its board, by their cells: those that reach the sheet's side through
 * holes, as the corners cut off a boat, where a child sees the board's edge and no hole.
 */
function outsideOf({ holes, rows, cols }: Sheet): ReadonlySet<number> {
  const outside = new Set<number>();
  const next = [...holes].filter((cell) => {
    const [r, c] = [Math.floor(cell / cols), cell % cols];
    return r === 0 || c === 0 || r === rows - 1 || c === cols - 1;
  });
  for (let cell = next.pop(); cell !== undefined; cell = next.pop()) {
    if (outside.has(cell)) continue;
    outside.add(cell);
    const c = cell % cols;
    for (const beside of [
      cell - cols,
      cell + cols,
      ...(c > 0 ? [cell - 1] : []),
      ...(c < cols - 1 ? [cell + 1] : []),
    ]) {
      if (holes.has(beside)) next.push(beside);
    }
  }
  return outside;
}

/** Whether a move lays a figure over a hole outside the board. */
function laysOutside(sheet: Sheet, move: Move | undefined): boolean {
  const cells = (move?.polyomino as { lay?: { cells?: unknown } } | undefined)?.lay?.cells;
  if (!Array.isArray(cells)) return false;
  const outside = outsideOf(sheet);
  return cells.some((name) => {
    const cell = typeof name === "string" ? cellAt(sheet, name) : undefined;
    return cell !== undefined && outside.has(cell);
  });
}

/**
 * The rules' short code of a refusal as the panel words it. On a scene that lays fewer pieces at a
 * time than its set has, one more is refused as the pieces lying already, one to be lifted first,
 * where the rules say every figure is laid. A figure laid over a hole outside the board is refused
 * as one that passes the board's side, where the rules say a hole. Any other code as it is.
 */
export function refusalOn(scene: Scene, reason: string, move?: Move): string {
  if (reason === "hole") return laysOutside(scene.sheet, move) ? "off-board" : reason;
  const own = polyominoOf(scene);
  if (reason !== "all-laid" || own === undefined) return reason;
  if (own.pieces >= (piecesOf(scene)?.pieces.length ?? 0)) return reason;
  return own.pieces === 1 ? "one-laid" : "most-laid";
}

/**
 * The pieces a scene lays apart: the figures of the set of its polyomino, each under its letter;
 * the shapes of a polyomino with no set, which have no letter and lie as often as the scene lets
 * them; or, where it allows no polyomino, the figures of its options, where each option gives the
 * polyomino one shape and nothing else. Undefined where the scene has none of them.
 */
export function piecesOf(scene: Scene): Pieces | undefined {
  const pieces = piecesApart(scene);
  return pieces === undefined ? undefined : withRoom(scene, pieces);
}

/** Whether a square passes the slot of a way of a piece that lies in the slot's middle. */
function pastSlot(way: readonly Square[]): (square: Square) => boolean {
  const cells = across(way);
  const down = (cells - 1 - Math.max(0, ...way.map(([r]) => r))) / 2;
  const right = (cells - 1 - Math.max(0, ...way.map(([, c]) => c))) / 2;
  return ([r, c]) => r + down < 0 || r + down + 1 > cells || c + right < 0 || c + right + 1 > cells;
}

/**
 * The pieces with the room each needs for another laid over it: where the scene lays a piece over
 * another, each other piece laid over it as the layer lays it, and those that would pass its slot
 * kept with its own.
 */
function withRoom(scene: Scene, pieces: Pieces): Pieces {
  const lay = scene.operations.find(({ op }) => op.name === LAY_ON)?.options as LayOn | undefined;
  if (lay === undefined || lay.holeOnly === true) return pieces;
  return {
    ...pieces,
    pieces: pieces.pieces.map((piece) => {
      const own = piece.ways[0];
      if (piece.id === undefined || own === undefined || !lay.pieces.has(piece.id)) return piece;
      const past = pastSlot(own);
      const out = [...lay.pieces]
        .flatMap(([id, other]) => (id === piece.id ? [] : [layOverPiece(other, own).squares]))
        .filter((squares) => squares.some(past));
      return out.length === 0 ? piece : { ...piece, around: [...own, ...out.flat()] };
    }),
  };
}

function piecesApart(scene: Scene): Pieces | undefined {
  const own = polyominoOf(scene);
  if (own?.set !== undefined) {
    const letters = optionLetters(own.set.map(({ id }) => id));
    return {
      lays: true,
      pieces: own.set.map(({ id, forms: ways }, i) => ({
        part: figurePart(id),
        id,
        letter: letters[i] as string,
        ways,
      })),
    };
  }
  if (own !== undefined) {
    return {
      lays: true,
      pieces: shapesOf(own.forms, own.shapes).map((ways, i) => ({
        part: shapePart(i + 1),
        letter: "",
        ways,
      })),
    };
  }
  const options = scene.options;
  if (options === undefined) return undefined;
  const letters = optionLetters(options.ids);
  const pieces = options.ids.flatMap((id, i): Piece[] => {
    const set = options.sets.get(id);
    const figure = set?.get("polyomino") as PolyominoOptions | undefined;
    return figure?.shapes === 1 && set?.size === 1
      ? [{ part: optionPart(id), id, letter: letters[i] as string, ways: figure.forms }]
      : [];
  });
  return pieces.length === options.ids.length ? { lays: false, pieces } : undefined;
}

/**
 * Whether the panel lays the sheet over the pieces: "which piece is not like the others" shows the
 * pieces alone, as the kind's parts have it.
 */
export const boardLaid = (scene: Scene, pieces: Pieces | undefined): boolean =>
  laysBoard(scene, pieces);

/** The least and the most row, or column, of squares and of the square 0, 0. */
function ends(squares: readonly Square[], of: (square: Square) => number): [number, number] {
  const at = squares.map(of);
  return [Math.min(0, ...at), Math.max(0, ...at)];
}

/** How many cells across the box round squares and the square 0, 0 is, at its longest side. */
function across(squares: readonly Square[]): number {
  const [[top, bottom], [left, right]] = [ends(squares, ([r]) => r), ends(squares, ([, c]) => c)];
  return 1 + Math.max(bottom - top, right - left);
}

/**
 * How many cells across the slot of a piece is: its longest side, as the scene draws it, or more
 * where a piece laid over it would pass a slot that size.
 */
export const span = (piece: Piece): number => across(piece.around ?? piece.ways[0] ?? []);

/** The sizes of the pieces in CSS px, on one device. */
export interface PieceSizes {
  /** The most a cell's side is on a board with pieces. */
  readonly cell: number;
  /** The tallest the board and its set stand while a smaller cell shortens them. */
  readonly tall: number;
  /** The room at each side of the set. */
  readonly edge: number;
  /** The room of a piece's letter under its slot. */
  readonly letter: number;
  /**
   * The tallest a board stands with its pieces in one line where they are smaller than its cells:
   * what a lesson's sheet shows of a panel at once.
   */
  readonly line: number;
}

/**
 * The sizes by the briefs of the lessons of pieces. The room of an iPad's set leaves four slots of
 * three cells and their gaps the 612 of a panel of 640. The board and its set stand no taller than
 * the room a lesson's sheet leaves them over the tutor's words, so that a piece asked of the whole
 * set is chosen with every piece in sight: on a phone as tall as a floor of 3 rows over four pieces
 * of three cells.
 */
export const PIECE_SIZES: Readonly<Record<Device, PieceSizes>> = {
  phone: { cell: 32, tall: 376, edge: 9, letter: 22, line: 232 },
  ipad: { cell: 48, tall: 390, edge: 14, letter: 28, line: 390 },
};

/**
 * The least side of a cell a smaller one takes: a target's 24, where the scene has an operation a
 * tap on a cell may play or a piece is one cell wide; 20 where only pieces two cells wide or more
 * are tapped.
 */
export function leastSide(scene: Scene, { pieces }: Pieces): number {
  const played = scene.operations.some(({ op }) => op.name !== LAY_ON);
  const narrow = ({ ways: [way = []] }: Piece): number =>
    1 + Math.min(Math.max(...way.map(([r]) => r)), Math.max(...way.map(([, c]) => c)));
  return played || pieces.some((piece) => narrow(piece) < 2) ? 24 : 20;
}

/** The room between two slots of a line. */
export const SLOT_GAP = 12;
/** How far a piece's box, the tap's target and what the ring of the piece chosen follows, stands out of its slot. */
export const SLOT_PAD = 4;
/** The share of its room a letter under a slot is written at, and of a cell a letter on a figure laid. */
export const LETTER_TYPE = 0.72;
export const LAID_TYPE = 0.5;

/** A piece where it lies under the board. */
export interface LaidPiece {
  readonly piece: Piece;
  /** Its slot, a square as many cells across as `span` gives. */
  readonly slot: Box;
  /** The slot and the room of its letter with a margin: the tap's target. */
  readonly box: Box;
}

/** The pieces laid under the board, at a side of their own, the board's cells' but where one line asks a smaller. */
export interface PiecesLaid {
  readonly lays: boolean;
  /** The side of a square of a piece in its slot, and of one laid on the board, a cell's. */
  readonly side: number;
  readonly board: number;
  readonly slots: readonly LaidPiece[];
  /** The room of a letter under each slot; none where no piece has one. */
  readonly letter: number;
  /** Where the pieces' room ends. */
  readonly bottom: number;
}

/** The room the set has across a panel of a width. */
export const piecesRoom = (width: number, on: Device): number =>
  Math.max(1, width - 2 * PIECE_SIZES[on].edge);

/**
 * The pieces laid on a panel of a width from a height down, at a cell's side: each in a square
 * slot as many cells across as its longest side, so that it turns within it, or as `span` widens it
 * for a piece laid over it, the slots side by side with a gap, a slot going on to the next line where
 * it would pass the room, each line centred and its slots standing on one level, the letters in a
 * line under them.
 */
export function piecesLayout(
  { pieces, lays }: Pieces,
  width: number,
  top: number,
  side: number,
  on: Device,
  board = side,
): PiecesLaid {
  const letter = pieces.some((piece) => piece.letter !== "") ? PIECE_SIZES[on].letter : 0;
  const placed = inLines(
    pieces.map((piece) => ({ width: span(piece) * side, gap: SLOT_GAP })),
    piecesRoom(width, on),
  );
  const lines = (placed[placed.length - 1]?.line ?? -1) + 1;
  const tall = Array.from({ length: lines }, (_, line) =>
    Math.max(...placed.flatMap((p) => (p.line === line ? [p.width] : []))),
  );
  const tops: number[] = [];
  let y = top + SLOT_PAD;
  for (const height of tall) {
    tops.push(y);
    // The next line's boxes stand a margin under this line's.
    y += height + letter + 3 * SLOT_PAD;
  }
  const slots = pieces.map((piece, i): LaidPiece => {
    const at = placed[i] as { line: number; along: number; width: number };
    const left = Math.floor((width - lineWidth(placed, at.line)) / 2);
    const slot: Box = {
      x: left + at.along,
      y: (tops[at.line] as number) + (tall[at.line] as number) - at.width,
      width: at.width,
      height: at.width,
    };
    return {
      piece,
      slot,
      box: {
        x: slot.x - SLOT_PAD,
        y: slot.y - SLOT_PAD,
        width: slot.width + 2 * SLOT_PAD,
        height: slot.height + letter + 2 * SLOT_PAD,
      },
    };
  });
  return { lays, side, board, slots, letter, bottom: lines === 0 ? top : y - 2 * SLOT_PAD };
}

/**
 * The letters under the slots, which no state changes, but under a piece a lesson's step hides, by
 * `shown` of its part.
 */
export function piecesFigures(
  laid: PiecesLaid,
  shown: (part: string) => boolean = () => true,
): readonly Drawn[] {
  return laid.slots.flatMap(({ piece, slot }) =>
    piece.letter === "" || !shown(piece.part)
      ? []
      : [
          words(
            "flat-piece-name",
            slot.x + slot.width / 2,
            slot.y + slot.height + SLOT_PAD + laid.letter / 2,
            Math.round(laid.letter * LETTER_TYPE),
            piece.letter,
          ),
        ],
  );
}

/**
 * What the panel holds of the pieces and no state keeps: the piece chosen, by its place, and the
 * way each lies in its slot, by its place among the piece's ways, the scene's own where none is
 * held.
 */
export interface Held {
  readonly piece: number | null;
  readonly ways: readonly (number | undefined)[];
  /** How a tree of factors and its trays stand, where the scene has one. */
  readonly tree?: TreeHeld | undefined;
}

/** No piece chosen, each as the scene draws it. */
export const HELD_NONE: Held = { piece: null, ways: [] };

/** The pieces a layout lays, as the scene gives them. */
const piecesIn = (laid: PiecesLaid): Pieces => ({
  lays: laid.lays,
  pieces: laid.slots.map(({ piece }) => piece),
});

/** How a piece lies in its slot as held: one of its ways. */
const wayOf = (piece: Piece, at: number, held: Held): readonly Square[] =>
  piece.ways[(held.ways[at] ?? 0) % piece.ways.length] ?? [];

/** How far a way is turned from the first: by quarters the way clock hands go, and turned over. */
export function turnOf(
  piece: Piece,
  way: number,
): { readonly quarters: number; readonly over: boolean } {
  const first = piece.ways[0] ?? [];
  const key = formKey(piece.ways[way % piece.ways.length] ?? first);
  const among = (turns: readonly (readonly Square[])[]): number =>
    turns.findIndex((turn) => formKey(turn) === key);
  const turned = among(forms(first, true, false));
  if (turned >= 0) return { quarters: turned, over: false };
  const mirrored = first.map(([r, c]): Square => [r, -c]);
  return { quarters: Math.max(0, among(forms(mirrored, true, false))), over: true };
}

/** How a way of a piece is turned, in words: nothing of the way the scene draws it. */
export function turnSaid(piece: Piece, way: number, lang: Language): readonly string[] {
  const w = flatWords(lang);
  const turn = turnOf(piece, way);
  return [
    ...(turn.over ? [w.over] : []),
    ...(turn.quarters > 0 ? [w.turned[turn.quarters] ?? ""] : []),
  ];
}

/** The corner of the grid whose squares, with its square 0, 0, are laid in the middle of a slot. */
function cornerIn(slot: Box, squares: readonly Square[], side: number): Point {
  const [[top, bottom], [left, right]] = [ends(squares, ([r]) => r), ends(squares, ([, c]) => c)];
  return {
    x: slot.x + (slot.width - (right - left + 1) * side) / 2 - left * side,
    y: slot.y + (slot.height - (bottom - top + 1) * side) / 2 - top * side,
  };
}

/**
 * The corner of a piece's grid in its slot as it lies one of its ways, by its place: the scene's
 * own amid the room the pieces laid over it need, so that a lay moves it nowhere; any other in the
 * slot's middle.
 */
function cornerOf({ piece, slot }: LaidPiece, way: number, side: number): Point {
  const squares = way === 0 ? (piece.around ?? piece.ways[0]) : piece.ways[way];
  return cornerIn(slot, squares ?? [], side);
}

/** The box round squares of a side on a grid whose corner is given. */
function boxOf(squares: readonly Square[], corner: Point, side: number): Box {
  const rows = squares.map(([r]) => r);
  const cols = squares.map(([, c]) => c);
  const [top, left] = [Math.min(...rows), Math.min(...cols)];
  return {
    x: corner.x + left * side,
    y: corner.y + top * side,
    width: (Math.max(...cols) - left + 1) * side,
    height: (Math.max(...rows) - top + 1) * side,
  };
}

/**
 * The edge of a figure of squares: each side of a square that no other square of it lies across,
 * one path of the look.
 */
export function edgeFigure(
  look: string,
  squares: readonly Square[],
  corner: Point,
  side: number,
): Drawn {
  const has = new Set(squares.map((square) => formKey([square])));
  const beside = (r: number, c: number): boolean => has.has(formKey([[r, c]]));
  const d = squares.flatMap(([r, c]) => {
    const [x, y] = [corner.x + c * side, corner.y + r * side];
    return [
      ...(beside(r - 1, c) ? [] : [`M${x} ${y}H${x + side}`]),
      ...(beside(r + 1, c) ? [] : [`M${x} ${y + side}H${x + side}`]),
      ...(beside(r, c - 1) ? [] : [`M${x} ${y}V${y + side}`]),
      ...(beside(r, c + 1) ? [] : [`M${x + side} ${y}V${y + side}`]),
    ];
  });
  return path(look, d.join(""));
}

/**
 * A figure of squares as it is drawn: each square of the look, so that its squares are counted,
 * and its edge over them, of the look's `-edge`.
 */
export function squaresFigures(
  look: string,
  squares: readonly Square[],
  corner: Point,
  side: number,
): readonly Drawn[] {
  return [
    ...squares.map(([r, c]) => rect(look, corner.x + c * side, corner.y + r * side, side, side)),
    edgeFigure(`${look}-edge`, squares, corner, side),
  ];
}

/**
 * A figure a state has laid on the board: the piece it is, by its place, the way of the piece it
 * lies in, by its place among the piece's ways, and its cells.
 */
export interface OnBoard {
  readonly piece: number;
  readonly way: number;
  readonly cells: readonly number[];
}

/**
 * The figures a state has laid on the board, in the state's order, each with the piece it is — a
 * figure's cells tell which —; none where the scene lays no pieces or the state's figures are none
 * the rules make.
 */
export function onBoard(scene: Scene, state: State, pieces: Pieces): readonly OnBoard[] {
  const own = polyominoOf(scene);
  if (own === undefined || !pieces.lays) return [];
  const laid = laidOf(scene.sheet, own, state);
  if (laid === undefined || laid.figures.length === 0) return [];
  const { cols } = scene.sheet;
  const byForm = new Map(
    pieces.pieces.flatMap((piece, at) =>
      piece.ways.map((form, way) => [formKey(form), { piece: at, way }] as const),
    ),
  );
  const { placings } = placesOf(scene.sheet, own);
  return laid.figures.flatMap((placing): OnBoard[] => {
    const cells = placings[placing] ?? [];
    const lies = byForm.get(
      formKey(normal(cells.map((cell): Square => [Math.floor(cell / cols), cell % cols]))),
    );
    return lies === undefined ? [] : [{ ...lies, cells }];
  });
}

/** Whether a piece has left its slot: a set's figure lies once, so laid it is on the board alone. */
const gone = (pieces: Pieces, at: number, laid: readonly OnBoard[]): boolean =>
  pieces.pieces[at]?.id !== undefined && laid.some((figure) => figure.piece === at);

/**
 * The way a piece is drawn in its slot, by its place among the piece's ways: as the scene draws it
 * under a piece laid over it; as it lies on the board once it has left its slot, whatever the
 * panel held of it — an undo or the tutor's lay may bring it there another way —; else as held.
 */
function slotWay(
  pieces: Pieces,
  at: number,
  laid: readonly OnBoard[],
  held: Held,
  under: number | null | undefined,
): number {
  if (under === at) return 0;
  const lying = gone(pieces, at, laid) ? laid.find((figure) => figure.piece === at) : undefined;
  return lying?.way ?? (held.ways[at] ?? 0) % (pieces.pieces[at]?.ways.length ?? 1);
}

/** The piece a state lays over another or over the hole, each by its place among the pieces. */
function laidOnOf(
  scene: Scene,
  state: State,
  pieces: Pieces,
): { readonly piece: number; readonly on: number | null; readonly options: LayOn } | undefined {
  const lay = scene.operations.find(({ op }) => op.name === LAY_ON);
  if (lay === undefined) return undefined;
  const options = lay.options as LayOn;
  const held = laidOn(options, state);
  if (held === undefined) return undefined;
  const at = (id: string | undefined): number => pieces.pieces.findIndex((p) => p.id === id);
  const piece = at(held.piece);
  const on = held.on === undefined ? null : at(held.on);
  return piece < 0 || on === -1 ? undefined : { piece, on, options };
}

/** A piece the tutor shows faded over the hole: its part, and how it lies on the sheet's grid. */
export interface Covered extends Lay {
  readonly part: string;
}

/**
 * What the tutor shows of the pieces, which their parts and the cells under them say: the pieces
 * of the answer, by their parts, and those laid faded over the hole.
 */
export interface PiecesTold {
  readonly pieces?: readonly string[];
  readonly cover?: readonly Covered[];
}

/** How far the ring of a square left over or left bare stands in from the square's sides. */
export const LEFT = { inset: 3, r: 4 } as const;

/**
 * A piece laid over squares, of a look: faded on the squares it lies on, the squares it leaves over
 * and those it leaves bare each ringed, on a grid whose corner is given.
 */
export function overFigures(
  look: { readonly piece: string; readonly ring: string },
  lay: Lay,
  corner: Point,
  side: number,
): readonly Drawn[] {
  const ring = ([r, c]: Square): Drawn =>
    rect(
      look.ring,
      corner.x + c * side + LEFT.inset,
      corner.y + r * side + LEFT.inset,
      side - 2 * LEFT.inset,
      side - 2 * LEFT.inset,
      LEFT.r,
    );
  return [
    ...squaresFigures(look.piece, lay.squares, corner, side),
    ...lay.over.map(ring),
    ...lay.bare.map(ring),
  ];
}

/**
 * A piece laid over, as the state has it, in the way that covers the most. Over another piece it
 * lies on that piece's own grid in its slot, where that piece is drawn as the scene draws it; over
 * the hole, on the board, and nowhere where the panel lays no board.
 */
function laidOverFigures(
  scene: Scene,
  state: State,
  laid: PiecesLaid,
  board: Point | null,
): readonly Drawn[] {
  const pieces = piecesIn(laid);
  const lay = laidOnOf(scene, state, pieces);
  const over = lay === undefined ? undefined : laidOver(scene.sheet, lay.options, state);
  if (lay === undefined || over === undefined) return [];
  const under = lay.on === null ? undefined : laid.slots[lay.on];
  const corner = under === undefined ? board : cornerOf(under, 0, laid.side);
  if (corner === null) return [];
  const side = under === undefined ? laid.board : laid.side;
  return overFigures({ piece: "flat-over", ring: "flat-left" }, over, corner, side);
}

/** The cell of a figure nearest the middle of its cells, the first in reading order of several. */
function middleOf(cells: readonly Box[]): Box | undefined {
  const mean = (of: (box: Box) => number): number =>
    cells.reduce((sum, box) => sum + of(box), 0) / Math.max(1, cells.length);
  const [x, y] = [mean((b) => b.x), mean((b) => b.y)];
  const far = (b: Box): number => (b.x - x) * (b.x - x) + (b.y - y) * (b.y - y);
  return cells.reduce<Box | undefined>(
    (best, box) => (best === undefined || far(box) < far(best) ? box : best),
    undefined,
  );
}

/** The ring round a piece's box, of the piece chosen. */
export function chosenRing(box: Box): Box & { readonly r: number } {
  return {
    x: box.x + CHOSEN.inset,
    y: box.y + CHOSEN.inset,
    width: box.width - 2 * CHOSEN.inset,
    height: box.height - 2 * CHOSEN.inset,
    r: CHOSEN.r,
  };
}

/**
 * What a state and what the panel holds lay of the pieces, back to front: each piece in its slot
 * as it lies there — a set's piece laid on the board leaves an outline, and a piece another is
 * laid over lies as the scene draws it —; the figures laid on the board, each with its piece's
 * letter; the piece laid over; and the ring of the option chosen. A piece a lesson's step hides, by
 * `shown` of its part, lays nothing, in its slot or on the board.
 */
export function piecesShown(
  scene: Scene,
  state: State,
  laid: PiecesLaid,
  cells: readonly Box[],
  held: Held = HELD_NONE,
  shown: (part: string) => boolean = () => true,
): readonly Drawn[] {
  const pieces = piecesIn(laid);
  const figures = onBoard(scene, state, pieces);
  const under = laidOnOf(scene, state, pieces)?.on;
  const chosen = state[OPTION];
  const inSlots = laid.slots.flatMap((slotted, at) => {
    if (!shown(slotted.piece.part)) return [];
    const kept = slotWay(pieces, at, figures, held, under);
    const way = slotted.piece.ways[kept] ?? [];
    const corner = cornerOf(slotted, kept, laid.side);
    return gone(pieces, at, figures)
      ? [edgeFigure("flat-piece-gone", way, corner, laid.side)]
      : squaresFigures("flat-piece", way, corner, laid.side);
  });
  const lying = figures.flatMap(({ piece, cells: covered }) => {
    if (!shown(laid.slots[piece]?.piece.part ?? "")) return [];
    const boxes = covered.flatMap((cell) => cells[cell] ?? []);
    const first = boxes[0];
    if (first === undefined) return [];
    const { cols } = scene.sheet;
    const squares = covered.map((cell): Square => [Math.floor(cell / cols), cell % cols]);
    // The sheet's corner is its first cell's, a hole's too.
    const corner = cells[0] ?? first;
    const mark = middleOf(boxes) ?? first;
    const letter = laid.slots[piece]?.piece.letter ?? "";
    return [
      ...squaresFigures("flat-piece", squares, corner, laid.board),
      ...(letter === ""
        ? []
        : [
            words(
              "flat-piece-letter",
              mark.x + mark.width / 2,
              mark.y + mark.height / 2,
              Math.round(laid.board * LAID_TYPE),
              letter,
            ),
          ]),
    ];
  });
  const ring = laid.lays
    ? []
    : laid.slots.flatMap(({ piece, box }) => {
        if (piece.id === undefined || piece.id !== chosen || !shown(piece.part)) return [];
        const at = chosenRing(box);
        return [rect("flat-chosen", at.x, at.y, at.width, at.height, at.r)];
      });
  const board = cells[0] === undefined ? null : { x: cells[0].x, y: cells[0].y };
  return [...inSlots, ...lying, ...laidOverFigures(scene, state, laid, board), ...ring];
}

/** The letter of the piece that covers each cell of the board, by the cell's index. */
export function coveredBy(
  scene: Scene,
  state: State,
  laid: PiecesLaid | null,
): ReadonlyMap<number, string> {
  if (laid === null) return new Map();
  const pieces = piecesIn(laid);
  return new Map(
    onBoard(scene, state, pieces).flatMap(({ piece, cells }) =>
      cells.map((cell) => [cell, laid.slots[piece]?.piece.letter ?? ""] as const),
    ),
  );
}

/**
 * The letter of the piece the tutor shows faded over each cell of the board, by the cell's index:
 * a square of the cover that lies on the sheet.
 */
export function shownOver(
  sheet: Sheet,
  laid: PiecesLaid | null,
  told: PiecesTold | undefined,
): ReadonlyMap<number, string> {
  const letter = (part: string): string =>
    laid?.slots.find(({ piece }) => piece.part === part)?.piece.letter ?? "";
  return new Map(
    (told?.cover ?? []).flatMap(({ part, squares }) =>
      squares.flatMap(([r, c]) =>
        r < 0 || r >= sheet.rows || c < 0 || c >= sheet.cols
          ? []
          : [[r * sheet.cols + c, letter(part)] as const],
      ),
    ),
  );
}

/**
 * The pieces' parts, in their order: each by the part a key names, its box the box round its
 * squares as they are drawn in its slot, which follows its turn there; its label its letter and
 * how many squares it has; its look that it is chosen, how it is turned, that it lies on the
 * board, what it is laid over, and what the tutor shows of it: that it is the answer, or that it
 * is shown over the hole.
 */
export function piecesParts(
  scene: Scene,
  state: State,
  laid: PiecesLaid,
  lang: Language,
  held: Held = HELD_NONE,
  told?: PiecesTold,
): readonly StagePart[] {
  const w = flatWords(lang);
  const pieces = piecesIn(laid);
  const figures = onBoard(scene, state, pieces);
  const lay = laidOnOf(scene, state, pieces);
  return laid.slots.map((slotted, at): StagePart => {
    const { piece } = slotted;
    const kept = slotWay(pieces, at, figures, held, lay?.on);
    const way = piece.ways[kept] ?? [];
    const over =
      lay?.piece !== at
        ? []
        : [w.laidOn(lay.on === null ? "" : (laid.slots[lay.on]?.piece.letter ?? ""))];
    const picked = laid.lays ? held.piece === at : piece.id === state[OPTION];
    return {
      id: piece.part,
      label: w.piece(piece.letter, way.length),
      look: [
        ...(picked ? [w.chosen] : []),
        ...turnSaid(piece, kept, lang),
        ...(gone(pieces, at, figures) ? [w.laid] : []),
        ...over,
        ...(told?.pieces?.includes(piece.part) === true ? [w.answer] : []),
        ...(told?.cover?.some((c) => c.part === piece.part) === true ? [w.shownOn] : []),
      ].join(", "),
      box: boxOf(way, cornerOf(slotted, kept, laid.side), laid.side),
    };
  });
}

/** What a tap of the pieces says where it plays no move. */
export type PieceSaid = "piece" | "turned" | "piece-first" | "off";

/** What a tap on a piece or on a cell of the board does. */
export interface PieceTap {
  readonly move?: Move;
  /** What the panel holds after it. */
  readonly held: Held;
  readonly said?: PieceSaid;
  /** The part the panel speaks of: the piece chosen or turned. */
  readonly about?: string;
}

/** The scene, the state and what the panel holds, by which a tap of the pieces is read. */
export interface PiecesAt {
  readonly scene: Scene;
  readonly state: State;
  readonly laid: PiecesLaid;
  readonly held: Held;
}

/**
 * A tap on a piece, by its place. An option's piece is the kind's tap on the option. A piece of a
 * polyomino is chosen; the one chosen is turned to its next way, a quarter the way clock hands go
 * where it only turns; and a set's piece that lies on the board is lifted back into its slot.
 */
export function pieceTapped({ scene, state, laid, held }: PiecesAt, at: number): PieceTap {
  const piece = laid.slots[at]?.piece;
  if (piece === undefined) return { held };
  if (!laid.lays) {
    return piece.id === undefined ? { held } : { move: { [OPTION]: piece.id }, held };
  }
  const pieces = piecesIn(laid);
  const lying = onBoard(scene, state, pieces);
  const first = lying.find((figure) => figure.piece === at)?.cells[0];
  if (gone(pieces, at, lying) && first !== undefined) {
    return {
      move: { polyomino: { lift: { cell: cellName(scene.sheet, first) } } },
      held: { ...held, piece: null },
    };
  }
  // A piece that lies one way has no turn: a tap on it chosen says again how to lay it.
  if (held.piece !== at || piece.ways.length < 2) {
    return { held: { ...held, piece: at }, said: "piece", about: piece.part };
  }
  const ways = Array.from(
    { length: laid.slots.length },
    (_, i) => (held.ways[i] ?? 0) + (i === at ? 1 : 0),
  ).map((way, i) => way % (laid.slots[i]?.piece.ways.length ?? 1));
  return { held: { piece: at, ways }, said: "turned", about: piece.part };
}

/** The cells a way of a piece covers with its first square in reading order on a cell; none off the sheet. */
export function cellsAt(
  sheet: Sheet,
  way: readonly Square[],
  cell: number,
): readonly number[] | undefined {
  const [first] = way;
  if (first === undefined) return undefined;
  const [row, col] = [Math.floor(cell / sheet.cols) - first[0], (cell % sheet.cols) - first[1]];
  const squares = way.map(([r, c]): Square => [row + r, col + c]);
  return squares.every(([r, c]) => r >= 0 && r < sheet.rows && c >= 0 && c < sheet.cols)
    ? squares.map(([r, c]) => r * sheet.cols + c)
    : undefined;
}

/**
 * A tap on a cell of the board, by its index: a figure that covers it is lifted; else the piece
 * chosen is laid there as it lies in its slot, its first square in reading order on the cell — the
 * rules refuse it over a hole, a tile or another figure —, and where it would pass the board's
 * sides, or no piece is chosen, the panel says so and plays nothing.
 */
export function placeTapped({ scene, state, laid, held }: PiecesAt, cell: number): PieceTap {
  const pieces = piecesIn(laid);
  const name = (at: number): string => cellName(scene.sheet, at);
  if (onBoard(scene, state, pieces).some(({ cells }) => cells.includes(cell))) {
    return { move: { polyomino: { lift: { cell: name(cell) } } }, held: { ...held, piece: null } };
  }
  const piece = held.piece === null ? undefined : laid.slots[held.piece]?.piece;
  if (piece === undefined || held.piece === null) return { held, said: "piece-first" };
  const cells = cellsAt(scene.sheet, wayOf(piece, held.piece, held), cell);
  if (cells === undefined) return { held, said: "off", about: piece.part };
  return { move: { polyomino: { lay: { cells: cells.map(name) } } }, held, about: piece.part };
}

/**
 * The taps that lay a figure on cells, for a play that makes them: the piece's part, the way it
 * has to lie in its slot, by its place among the piece's ways, and the cell to tap, the figure's
 * first in reading order. Undefined where the cells are no way of a piece of the scene.
 */
export function layTaps(
  scene: Scene,
  cells: readonly string[],
):
  | { readonly part: string; readonly piece: number; readonly way: number; readonly cell: string }
  | undefined {
  const pieces = piecesOf(scene);
  const squares = cells.map((name): Square => {
    const row = name.charCodeAt(0) - 65;
    return [row, Number(name.slice(1)) - 1];
  });
  const key = formKey(normal(squares));
  const first = [...squares].sort((a, b) => a[0] - b[0] || a[1] - b[1])[0];
  if (pieces === undefined || !pieces.lays || first === undefined) return undefined;
  for (const [piece, { part, ways }] of pieces.pieces.entries()) {
    const way = ways.findIndex((form) => formKey(form) === key);
    if (way >= 0) {
      return {
        part,
        piece,
        way,
        cell: cellName(scene.sheet, first[0] * scene.sheet.cols + first[1]),
      };
    }
  }
  return undefined;
}
