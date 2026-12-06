// A piece laid over another piece, or over the board's hole, to see whether it covers it: the move
// of a fork's option, a showing made a move, "which piece shall Pip lay on A?". The pieces are a
// task's set of figures, or the figures of its options, each drawn apart with its letter. The state
// keeps which piece lies over what, another in its place, and changes nothing else; the panel lays
// the piece faded in the way that covers the most, and rings the squares left over and left bare,
// which follow from the scene and are read here, never kept. It brings no goal closer: whether the
// piece covers is shown, and which piece is asked stays the learner's to find.
import { isObject, object } from "../../cores/json.js";
import type { Json, Played } from "../../cores/kind.js";
import { idPattern, maxIdLength } from "../line/things.js";
import type { Operation, Schema } from "./operation.js";
import { bareCells, type PolyominoOptions, type Square } from "./polyomino.js";
import type { Sheet, State } from "./sheet.js";

/** The names of the operation and of the member of the state it keeps. */
export const LAY_ON = "lay_on";
export const LAID_ON = "laid_on";

/**
 * A piece to lay: every way it may lie, turned and turned over as its polyomino lets it, each at
 * its grid's corner, the first as the scene draws it.
 */
export type Piece = readonly (readonly Square[])[];

/** What the operation reads of the scene: the pieces and the board's hole. */
export interface LayOn {
  /** The pieces by their IDs, in the scene's order: a set's figures, or the options' own. */
  readonly pieces: ReadonlyMap<string, Piece>;
  /** The cells to fill, the board's hole, as squares of the sheet in reading order. */
  readonly hole: readonly Square[];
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
  return typeof on === "string" && options.pieces.has(on) ? { piece, on } : undefined;
}

/**
 * How the piece a state lays lies: over another piece, on that piece's own grid, its corner the
 * square 0, 0, as the scene draws it; over the hole, on the sheet, a square off it past its sides.
 * Undefined where the state lays none.
 */
export function laidOver(sheet: Sheet, options: LayOn, state: State): Lay | undefined {
  const laid = laidOn(options, state);
  if (laid === undefined) return undefined;
  const piece = options.pieces.get(laid.piece) as Piece;
  if (laid.on === undefined) return layOver(piece, options.hole, holeOf(sheet).off);
  return layOver(piece, (options.pieces.get(laid.on) as Piece)[0] as readonly Square[]);
}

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

export const layOn: Operation<LayOn> = {
  name: LAY_ON,
  schema: {
    options: {
      description:
        "Lay a piece over another piece, or over the cells to fill, the board's hole, in the way that covers the most, turned and turned over only as its polyomino lets it: the move of a fork's option, which shows the squares left over and left bare and changes nothing else. The pieces are the figures of the set of the scene's operation polyomino, or, where it gives none, the figures of the scene's options, each of which gives the polyomino one shape; no parameters.",
      type: "object",
      unevaluatedProperties: false,
    },
    move: {
      ...laySchema("Lay the piece, in place of the piece laid before."),
      unevaluatedProperties: false,
    },
    state: {
      member: LAID_ON,
      schema: {
        description: "The piece laid and what it is laid over, or null where none is laid.",
        oneOf: [
          laySchema("The piece laid, and the piece it lies over or, with none, the hole."),
          { description: "No piece laid.", type: "null" },
        ],
        unevaluatedProperties: false,
      },
    },
  },
  flat: true,

  // The pieces are the scene's, which the kind binds once the scene has read.
  read(value, sheet, path, errors) {
    const before = errors.length;
    object(value, path, errors, []);
    return errors.length > before ? undefined : { pieces: new Map(), hole: holeOf(sheet).hole };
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
    if (errors.length === before && pieces.size === 0) {
      errors.push({
        path,
        message:
          "the scene gives no piece to lay: a set of its operation polyomino, or options that each give the polyomino one shape",
      });
    }
    return errors.length > before ? undefined : { ...options, pieces };
  },

  start: (): Json => null,

  play(_sheet, options, state, move) {
    const o = isObject(move) ? move : {};
    const { piece, on } = o;
    const named = (value: unknown): value is string =>
      typeof value === "string" && options.pieces.has(value);
    const known = Object.keys(o).every((member) => member === "piece" || member === "on");
    if (!known || !named(piece) || (on !== undefined && !named(on))) {
      return refuse("not-a-piece");
    }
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
