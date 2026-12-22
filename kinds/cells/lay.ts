// A piece laid over another piece, or over the board's hole, to see whether it covers it: the move
// of a fork's option, a showing made a move, "which piece shall Tom lay on A?". The pieces are a
// task's set of figures, or the figures of its options, each drawn apart with its letter; where the
// scene gives neither, they are the parts of the sheet itself, as a mat cut into three, each named
// by the thing one of its cells holds, its letter, and read as the state's cuts leave them. The state
// keeps which piece lies over what, another in its place, and changes nothing else; the panel lays
// the piece faded in the way that covers the most, and rings the squares left over and left bare,
// which follow from the scene and are read here, never kept. It brings no goal closer: whether the
// piece covers is shown, and which piece is asked stays the learner's to find.
import { isObject, object, pointer } from "../../cores/json.js";
import type { Json, Played } from "../../cores/kind.js";
import { idPattern, maxIdLength } from "../line/things.js";
import { cutsOf, partsOf } from "./cut.js";
import type { Operation, Schema } from "./operation.js";
import { bareCells, forms, type PolyominoOptions, type Square } from "./polyomino.js";
import type { Sheet, State } from "./sheet.js";
import { cellsOf } from "./things.js";

/** The names of the operation and of the member of the state it keeps. */
export const LAY_ON = "lay_on";
export const LAID_ON = "laid_on";

/**
 * A piece to lay: every way it may lie, turned and turned over as its polyomino lets it, each at
 * its grid's corner, the first as the scene draws it.
 */
export type Piece = readonly (readonly Square[])[];

/** What the operation reads of the scene: the pieces and the board's hole, or the sheet's parts. */
export interface LayOn {
  /** The pieces by their IDs, in the scene's order: a set's figures, or the options' own. */
  readonly pieces: ReadonlyMap<string, Piece>;
  /** The cells to fill, the board's hole, as squares of the sheet in reading order. */
  readonly hole: readonly Square[];
  /**
   * Where the scene gives no piece and so lays the parts of its sheet: the cell of each thing that
   * one cell holds, by the thing's ID in the sheet's order, which names the part the cell lies in.
   */
  readonly parts?: ReadonlyMap<string, number>;
  /** Whether a piece is laid over the hole alone, never over another piece. */
  readonly holeOnly?: true;
}

/** A piece laid over squares: where it lies and what does not match, each in reading order. */
export interface Lay {
  /** The squares the piece lies on, on the grid of what it is laid over. */
  readonly squares: readonly Square[];
  /** The squares of the piece left over, which lie on no square of what it is laid over. */
  readonly over: readonly Square[];
  /** The squares the piece leaves bare. */
  readonly bare: readonly Square[];
}

// A square's row or column never leaves −span … span: a sheet and a shape's own grid have 26.
const span = 64;
const squareKey = ([r, c]: Square): number => (r + span) * 2 * span + c + span;

const inOrder = (squares: readonly Square[]): Square[] =>
  [...squares].sort((a, b) => a[0] - b[0] || a[1] - b[1]);

/**
 * The piece laid over the squares in the way that covers the most of them — so with the fewest
 * squares left over and left bare together —, on the squares' own grid. Of the ways that cover as
 * many, the one with the fewest squares off the board, where `off` tells them; then the first way
 * the piece lies, the scene's own before a turn; then the highest, then the leftmost.
 */
export function layOver(
  piece: Piece,
  on: readonly Square[],
  off: (square: Square) => boolean = () => false,
): Lay {
  const under = new Set(on.map(squareKey));
  let best: { covered: number; outside: number; squares: readonly Square[] } | undefined;
  for (const form of piece) {
    // How many squares each shift of the form covers, by the shift: a square of the form on a
    // square to cover is one for the shift between them.
    const covered = new Map<number, number>();
    for (const [pr, pc] of form) {
      for (const [r, c] of on) {
        const shift = squareKey([r - pr, c - pc]);
        covered.set(shift, (covered.get(shift) ?? 0) + 1);
      }
    }
    const most = Math.max(...covered.values());
    if (best !== undefined && most < best.covered) continue;
    const shifts = [...covered]
      .filter(([, count]) => count === most)
      .map(([shift]) => shift)
      .sort((a, b) => a - b);
    for (const shift of shifts) {
      const dr = Math.floor(shift / (2 * span)) - span;
      const dc = (shift % (2 * span)) - span;
      const squares = form.map(([r, c]): Square => [r + dr, c + dc]);
      const outside = squares.filter(off).length;
      if (best === undefined || most > best.covered || outside < best.outside) {
        best = { covered: most, outside, squares };
      }
    }
  }
  const squares = inOrder(best?.squares ?? []);
  const lies = new Set(squares.map(squareKey));
  return {
    squares,
    over: squares.filter((square) => !under.has(squareKey(square))),
    bare: inOrder(on).filter((square) => !lies.has(squareKey(square))),
  };
}

/** The board's hole: the cells to fill as squares of the sheet, and which squares are off the board. */
export function holeOf(sheet: Sheet): {
  readonly hole: readonly Square[];
  readonly off: (square: Square) => boolean;
} {
  const hole = [...bareCells(sheet)]
    .sort((a, b) => a - b)
    .map((cell): Square => [Math.floor(cell / sheet.cols), cell % sheet.cols]);
  const off = ([r, c]: Square): boolean =>
    r < 0 || r >= sheet.rows || c < 0 || c >= sheet.cols || sheet.holes.has(r * sheet.cols + c);
  return { hole, off };
}

/**
 * The piece a state lays and what it is laid over — another piece, or the board's hole where it
 * names none —, or undefined where it lays none: a member that names no piece of the scene, or the
 * hole of a board that has none, counts as none, as a state from outside may hold.
 */
export function laidOn(
  options: LayOn,
  state: State,
): { readonly piece: string; readonly on?: string } | undefined {
  const held = state[LAID_ON];
  if (!isObject(held)) return undefined;
  const { piece, on } = held;
  if (typeof piece !== "string" || !options.pieces.has(piece)) return undefined;
  if (on === undefined) return options.hole.length === 0 ? undefined : { piece };
  if (options.holeOnly === true) return undefined;
  return typeof on === "string" && options.pieces.has(on) ? { piece, on } : undefined;
}

/** The things that name a part of the sheet, each by its ID with the one cell that holds it. */
function partCells(sheet: Sheet): Map<string, number> {
  const parts = new Map<string, number>();
  for (const id of sheet.things?.keys() ?? []) {
    const cells = cellsOf(sheet, id);
    if (cells.length === 1) parts.set(id, cells[0] as number);
  }
  return parts;
}

/**
 * The squares of the two parts of the sheet that two things name, the part laid and the part it is
 * laid over, as the state's cuts leave the sheet — the cells joined to the thing's cell across
 * sides that no cut, wall or hole parts —, or why they are none: a name that is no thing in one
 * cell, or two things of one part.
 */
function partsNamed(
  sheet: Sheet,
  options: LayOn,
  state: State,
  part: unknown,
  on: unknown,
):
  | { readonly laid: readonly Square[]; readonly under: readonly Square[] }
  | "not-a-part"
  | "same-part" {
  const [a, b] = [part, on].map((id) =>
    typeof id === "string" ? options.parts?.get(id) : undefined,
  );
  if (a === undefined || b === undefined) return "not-a-part";
  // A state from outside whose cuts the rules never make is read as the sheet uncut.
  const { of } = partsOf(sheet, cutsOf(sheet, state) ?? new Set<number>());
  if (of[a] === of[b]) return "same-part";
  const squaresOf = (cell: number): Square[] =>
    of.flatMap((p, at): Square[] =>
      p === of[cell] ? [[Math.floor(at / sheet.cols), at % sheet.cols]] : [],
    );
  return { laid: squaresOf(a), under: squaresOf(b) };
}

/**
 * The part of the sheet a state lays and the part it is laid over, each by the thing it holds, or
 * undefined where it lays none: a member that names no thing in one cell, or two things of one
 * part as the state's cuts leave the sheet, counts as none, as a state from outside may hold.
 */
export function partLaidOn(
  sheet: Sheet,
  options: LayOn,
  state: State,
): { readonly part: string; readonly on: string } | undefined {
  const held = state[LAID_ON];
  if (!isObject(held)) return undefined;
  const { part, on } = held;
  return typeof partsNamed(sheet, options, state, part, on) === "string"
    ? undefined
    : { part: part as string, on: on as string };
}

/**
 * How the piece a state lays lies: over another piece, on that piece's own grid, its corner the
 * square 0, 0, as the scene draws it; over the hole, on the sheet, a square off it past its sides;
 * a part of the sheet over another part, on the sheet too, turned by quarters and never turned
 * over. Undefined where the state lays none.
 */
export function laidOver(sheet: Sheet, options: LayOn, state: State): Lay | undefined {
  if (options.parts !== undefined) {
    const held = state[LAID_ON];
    const named = isObject(held)
      ? partsNamed(sheet, options, state, held.part, held.on)
      : "not-a-part";
    return typeof named === "string"
      ? undefined
      : layOver(forms(named.laid, true, false), named.under, holeOf(sheet).off);
  }
  const laid = laidOn(options, state);
  if (laid === undefined) return undefined;
  const piece = options.pieces.get(laid.piece) as Piece;
  if (laid.on === undefined) return layOver(piece, options.hole, holeOf(sheet).off);
  return layOverPiece(piece, (options.pieces.get(laid.on) as Piece)[0] as readonly Square[]);
}

/** Whether a square lies past the box round squares at their grid's corner. */
export function pastBox(squares: readonly Square[]): (square: Square) => boolean {
  const rows = Math.max(0, ...squares.map(([r]) => r));
  const cols = Math.max(0, ...squares.map(([, c]) => c));
  return ([r, c]) => r < 0 || c < 0 || r > rows || c > cols;
}

/**
 * A piece laid over another as the scene draws it, on that piece's grid: of the ways that cover as
 * many, the one with the fewest squares past the box round the piece under, so that what is left
 * over stays beside it where a way lets it, where the panel has drawn that piece.
 */
export const layOverPiece = (piece: Piece, on: readonly Square[]): Lay =>
  layOver(piece, on, pastBox(on));

function refuse(reason: string): Played<State> {
  return { ok: false, reason };
}

const id = (description: string): Schema => ({
  description,
  type: "string",
  pattern: idPattern.source,
  maxLength: maxIdLength,
});

const laySchema = (description: string): Schema => ({
  description,
  type: "object",
  properties: {
    piece: id("The piece laid, by its ID: a figure of the set, or an option."),
    on: id(
      "The piece it is laid over, by its ID; where left out, the cells to fill, the board's hole.",
    ),
  },
  required: ["piece"],
});

const partSchema = (description: string): Schema => ({
  description,
  type: "object",
  properties: {
    part: id("The part laid, by the ID of the thing one of its cells holds, its letter."),
    on: id("The part it is laid over, by the ID of the thing one of its cells holds."),
  },
  required: ["part", "on"],
});

/** A part of the sheet laid over another, in place of the one laid before, or refused. */
function playPart(
  sheet: Sheet,
  options: LayOn,
  state: State,
  move: { readonly [member: string]: Json },
): Played<State> {
  const { part, on } = move;
  const known = Object.keys(move).every((member) => member === "part" || member === "on");
  const named = known ? partsNamed(sheet, options, state, part, on) : "not-a-part";
  if (typeof named === "string") return refuse(named);
  const now = partLaidOn(sheet, options, state);
  if (now !== undefined && now.part === part && now.on === on) return { ok: true, state };
  return { ok: true, state: { ...state, [LAID_ON]: { part: part as string, on: on as string } } };
}

export const layOn: Operation<LayOn> = {
  name: LAY_ON,
  schema: {
    options: {
      description:
        "Lay a piece over another piece, or over the cells to fill, the board's hole, in the way that covers the most, turned and turned over only as its polyomino lets it: the move of a fork's option, which shows the squares left over and left bare and changes nothing else. The pieces are the figures of the set of the scene's operation polyomino, or, where it gives none, the figures of the scene's options, each of which gives the polyomino one shape; on a scene with no polyomino and no options, the parts of the sheet, each named by a thing that one cell holds, its letter — the cells joined to that cell across sides that no cut, wall or hole parts —, one laid over another, turned by quarters and never turned over.",
      type: "object",
      properties: {
        on: {
          description:
            "What the pieces are laid over: the hole alone, on a scene that gives pieces and has a hole, so that the panel keeps no room beside a piece for another laid over it. Left out, over the hole and over one another.",
          const: "hole",
        },
      },
      unevaluatedProperties: false,
    },
    move: {
      description: "Lay the piece, or the part of the sheet, in place of the one laid before.",
      oneOf: [
        laySchema("A piece laid over a piece or, with none named, over the hole."),
        partSchema("A part of the sheet laid over another part, on a scene that gives no piece."),
      ],
      unevaluatedProperties: false,
    },
    state: {
      member: LAID_ON,
      schema: {
        description: "The piece laid and what it is laid over, or null where none is laid.",
        oneOf: [
          laySchema("The piece laid, and the piece it lies over or, with none, the hole."),
          partSchema("The part of the sheet laid, and the part it lies over."),
          { description: "No piece laid.", type: "null" },
        ],
        unevaluatedProperties: false,
      },
    },
  },
  flat: true,
  // The solver answers at a state with a piece laid over as at the same state with none, its
  // states holding none; the state itself keeps the piece laid.
  showing: true,

  // The pieces are the scene's, which the kind binds once the scene has read.
  read(value, sheet, path, errors) {
    const before = errors.length;
    const on = object(value, path, errors, [], ["on"])?.on;
    const { hole } = holeOf(sheet);
    if (on !== undefined && on !== "hole") {
      errors.push({ path: pointer(path, "on"), message: "hole, or left out" });
    } else if (on !== undefined && hole.length === 0) {
      errors.push({ path: pointer(path, "on"), message: "the sheet has no cell to fill" });
    }
    if (errors.length > before) return undefined;
    return { pieces: new Map(), hole, ...(on === undefined ? {} : { holeOnly: true }) };
  },

  bind(options, scene, path, errors) {
    const before = errors.length;
    const pieces = new Map<string, Piece>();
    const set = (scene.operations.get("polyomino") as PolyominoOptions | undefined)?.set;
    for (const figure of set ?? []) pieces.set(figure.id, figure.forms);
    for (const option of set === undefined ? (scene.options ?? []) : []) {
      const figure = option.operations.get("polyomino") as PolyominoOptions | undefined;
      if (figure?.shapes === 1) pieces.set(option.id, figure.forms);
      else {
        errors.push({
          path,
          message: `the option ${option.id} gives the operation polyomino no one shape, so it is no piece to lay`,
        });
      }
    }
    if (errors.length > before) return undefined;
    if (pieces.size > 0) return { ...options, pieces };
    // With no polyomino and no options, the sheet's own parts are laid, one over another.
    const parts = scene.operations.has("polyomino")
      ? new Map<string, number>()
      : partCells(scene.sheet);
    if (parts.size < 2) {
      errors.push({
        path,
        message:
          "the scene gives no piece to lay: a set of its operation polyomino, options that each give the polyomino one shape, or, with no polyomino, two things of the sheet, each in one cell, which name their parts",
      });
      return undefined;
    }
    if (options.holeOnly === true) {
      errors.push({
        path: pointer(path, "on"),
        message: "the scene lays the parts of its sheet, one over another, never over a hole",
      });
      return undefined;
    }
    // Things of one part are parted by a cut alone.
    const { of } = partsOf(scene.sheet, new Set<number>());
    const [first] = parts.values();
    if (
      !scene.operations.has("cut") &&
      [...parts.values()].every((cell) => of[cell] === of[first as number])
    ) {
      errors.push({
        path,
        message:
          "the things that name parts lie in one part of the sheet, and the scene allows no cut to part them, so no part is laid over another",
      });
      return undefined;
    }
    return { ...options, pieces, parts };
  },

  start: (): Json => null,

  play(sheet, options, state, move) {
    const o = isObject(move) ? move : {};
    if (options.parts !== undefined) return playPart(sheet, options, state, o);
    const { piece, on } = o;
    const named = (value: unknown): value is string =>
      typeof value === "string" && options.pieces.has(value);
    const known = Object.keys(o).every((member) => member === "piece" || member === "on");
    if (!known || !named(piece) || (on !== undefined && !named(on))) {
      return refuse("not-a-piece");
    }
    if (on !== undefined && options.holeOnly === true) return refuse("hole-only");
    if (on === undefined && options.hole.length === 0) return refuse("no-hole");
    const now = laidOn(options, state);
    if (now !== undefined && now.piece === piece && now.on === on) return { ok: true, state };
    const laid: Json = on === undefined ? { piece } : { piece, on };
    return { ok: true, state: { ...state, [LAID_ON]: laid } };
  },

  // A piece laid over brings no goal closer and changes nothing a goal reads, so the search tries
  // none.
  moves: () => [],
};
