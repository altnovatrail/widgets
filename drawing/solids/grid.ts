// A view of solids laid in CSS pixels, as the module's pictures draw one: a frame of faint squares
// one column for each place or row as the eye meets them, the squares the view shows filled grey
// with dark edges, a ground under a view from a side, and its caption under it in the scene's
// words. A grid to paint fills the squares the state paints; a view given, its columns or its
// squares from above; a view asked is a dashed box with "?", as large as its grid. The eye's view
// that a look lays beside a view given is drawn as a view given, and the column where the two
// differ is ringed. Nothing here names the DOM.

import { viewGrid, viewPart } from "../../kinds/solids/parts.js";
import type { View } from "../../kinds/solids/scene.js";
import { type Rows, squareName } from "../../kinds/solids/views.js";
import { LEADING, reckon, wordsOf, wrap } from "../cards/picture.js";
import type { Box, Point } from "../frame.js";
import { bar, type Drawn, rect, words } from "../line/shapes.js";
import type { Sizes } from "./sizes.js";
import { eyeLabel, type Language, squareLabel, viewLabel } from "./text.js";

/** The squares of a view: how many columns and levels, and which a square fills. */
export interface Squares {
  readonly columns: number;
  readonly levels: number;
  /** Whether a square, by its column from the left and its level from the floor, is filled. */
  readonly filled: (column: number, level: number) => boolean;
  /** Whether the view is from above, with no ground under it. */
  readonly top: boolean;
}

/** A picture from a side, its columns from the left, as high as its tallest. */
export const sideSquares = (shows: readonly number[], levels?: number): Squares => ({
  columns: shows.length,
  levels: Math.max(1, levels ?? 0, ...shows),
  filled: (column, level) => (shows[column - 1] ?? 0) >= level,
  top: false,
});

/** A picture from above, its rows from the back: level 1 the front row. */
export const topSquares = (top: Rows): Squares => ({
  columns: top[0]?.length ?? 0,
  levels: top.length,
  filled: (column, level) => (top[top.length - level]?.[column - 1] ?? 0) > 0,
  top: true,
});

/**
 * The squares of a view of the scene: a grid to paint as the state paints it, or a picture given,
 * from a side at least so many levels high.
 */
export function squaresOf(
  view: View,
  rows: Rows | null,
  painted: readonly string[],
  levels = 0,
): Squares {
  // The kind's own count of a grid's columns and levels, which the parts a module's gate reads
  // are counted by too.
  const grid = viewGrid(view, rows, levels);
  if ("shows" in view) return { ...sideSquares(view.shows), ...grid };
  if ("top" in view) return { ...topSquares(view.top), ...grid };
  const on = new Set(painted);
  return {
    ...grid,
    filled: (column, level) => on.has(squareName(column, level)),
    top: view.from === "top",
  };
}

/** A square of a view as laid: its part, its column and level, and whether it is filled. */
export interface LaidSquare {
  readonly id: string;
  readonly column: number;
  readonly level: number;
  readonly box: Box;
  readonly filled: boolean;
}

/** A grid of squares as laid at a square's side, from its top left corner. */
export interface LaidGrid {
  readonly box: Box;
  readonly squares: readonly LaidSquare[];
  readonly figures: readonly Drawn[];
}

/**
 * A grid's squares, the empty ones first and the filled ones over them, and its ground under a
 * view from a side: each square's part `<prefix>-<column>-<level>`.
 */
export function layGrid(
  squares: Squares,
  side: number,
  s: Pick<Sizes, "groundOver" | "ground">,
  at: Point,
  prefix: string,
  small = false,
): LaidGrid {
  const more = small ? " small" : "";
  const laid: LaidSquare[] = [];
  for (let column = 1; column <= squares.columns; column++)
    for (let level = 1; level <= squares.levels; level++) {
      laid.push({
        id: `${prefix}-${squareName(column, level)}`,
        column,
        level,
        box: {
          x: at.x + (column - 1) * side,
          y: at.y + (squares.levels - level) * side,
          width: side,
          height: side,
        },
        filled: squares.filled(column, level),
      });
    }
  const box = { x: at.x, y: at.y, width: squares.columns * side, height: squares.levels * side };
  const figures: Drawn[] = [
    ...laid
      .filter((q) => !q.filled)
      .map((q) => rect(`square${more}`, q.box.x, q.box.y, side, side)),
    ...laid
      .filter((q) => q.filled)
      .map((q) => rect(`square filled${more}`, q.box.x, q.box.y, side, side)),
  ];
  if (!squares.top) {
    const over = small ? s.groundOver / 2 : s.groundOver;
    const y = box.y + box.height;
    figures.push(
      bar(`ground${more}`, box.x - over, y, box.x + box.width + over, y, small ? 1.5 : s.ground),
    );
  }
  return { box, squares: laid, figures };
}

/** A view of the scene as laid: its part, its grid's squares, and its caption under it. */
export interface LaidView {
  readonly id: string;
  readonly view: string;
  readonly label: string;
  /** The grid and the caption. */
  readonly box: Box;
  /** The grid, or the dashed box of a view asked. */
  readonly grid: Box;
  /** The squares of a grid to paint or of a view given; none for a view asked. */
  readonly squares: readonly (LaidSquare & { readonly label: string })[];
  readonly figures: readonly Drawn[];
}

/**
 * A caption's lines, no wider than the grid or the least a caption takes, whichever is wider, or
 * than its longest word up to the most one widens it, so that a word is not broken before that.
 */
export function captionLines(caption: string, width: number, s: Sizes): string[] {
  const word = Math.max(0, ...wordsOf(caption).map((w) => reckon(w) * s.caption));
  return wrap(caption, Math.max(width, s.captionLeast, Math.min(word, s.captionWord)), s.caption);
}

/**
 * A caption under a figure — a building, as a task names whose it is, a die or a flat face —: its
 * lines centred under the figure's box, and the box with them, as wide as the wider.
 */
export function captionUnder(
  box: Box,
  caption: string | null,
  s: Sizes,
): { readonly box: Box; readonly figures: readonly Drawn[] } {
  if (caption === null) return { box, figures: [] };
  const lines = captionLines(caption, box.width, s);
  const lead = s.caption * LEADING;
  const widest = Math.max(...lines.map((line) => reckon(line) * s.caption));
  const middle = box.x + box.width / 2;
  const first = box.y + box.height + s.captionGap + lead / 2;
  const figures = lines.map((line, i) =>
    words("caption", middle, first + i * lead, s.caption, line),
  );
  const width = Math.max(box.width, widest);
  return {
    box: {
      x: middle - width / 2,
      y: box.y,
      width,
      height: box.height + s.captionGap + lines.length * lead,
    },
    figures,
  };
}

/**
 * A view laid from its top left corner: its grid centred over its caption, the whole as wide as the
 * wider of the two, its ground within it. A view asked is a dashed box as large as its grid with
 * "?" in it. A view given from a side is at least `levels` high, so that the eye's view a look lays
 * beside it, as high, stands on one ground with it.
 */
export function layView(
  view: View,
  rows: Rows | null,
  caption: string,
  painted: readonly string[],
  s: Sizes,
  at: Point,
  lang: Language,
  levels = 0,
): LaidView {
  const squares = squaresOf(view, rows, painted, levels);
  const asked = "ask" in view;
  const gridWidth = squares.columns * s.square;
  const lines = captionLines(caption, gridWidth, s);
  const widest = Math.max(0, ...lines.map((line) => reckon(line) * s.caption));
  const over = squares.top || asked ? 0 : s.groundOver;
  const width = Math.max(gridWidth + 2 * over, widest);
  const origin = { x: at.x + (width - gridWidth) / 2, y: at.y };
  const id = viewPart(view.id);
  let grid: Box;
  let figures: Drawn[];
  let laidSquares: (LaidSquare & { label: string })[] = [];
  if (asked) {
    grid = { ...origin, width: gridWidth, height: squares.levels * s.square };
    figures = [
      rect("ask", grid.x, grid.y, grid.width, grid.height, s.square / 6),
      words("ask-sign", grid.x + grid.width / 2, grid.y + grid.height / 2, s.square, "?"),
    ];
  } else {
    const laid = layGrid(squares, s.square, s, origin, id);
    grid = laid.box;
    figures = [...laid.figures];
    laidSquares = laid.squares.map((q) => ({
      ...q,
      label: squareLabel(caption, q.column, q.level, q.filled, lang),
    }));
  }
  const ground = squares.top || asked ? 0 : s.ground / 2;
  const lead = s.caption * LEADING;
  const first = grid.y + grid.height + ground + s.captionGap + lead / 2;
  lines.forEach((line, i) => {
    figures.push(words("caption", at.x + width / 2, first + i * lead, s.caption, line));
  });
  const height = grid.height + ground + (lines.length > 0 ? s.captionGap + lines.length * lead : 0);
  return {
    id,
    view: view.id,
    label: viewLabel(caption, asked, lang),
    box: { x: at.x, y: at.y, width, height },
    grid,
    squares: laidSquares,
    figures,
  };
}

/** Where a ring goes beside two views from a side, as a look lays them. */
export type RingOn = "eye" | "given" | "both";

/**
 * The view a ring goes on: the longer, where one lacks the column, else both, where the column's
 * heights differ.
 */
export function ringOn(eye: readonly number[], given: readonly number[]): RingOn {
  if (eye.length > given.length) return "eye";
  if (eye.length < given.length) return "given";
  return "both";
}

/** The ring round a column of a laid grid, from its top to its ground, a little off its edges. */
export function ringBox(grid: Box, column: number, side: number, off: number): Box {
  return {
    x: grid.x + (column - 1) * side - off,
    y: grid.y - off,
    width: side + 2 * off,
    height: grid.height + 2 * off,
  };
}

/** The eye's view as laid: the part `eye`, round its grid and its ground, its grid and its figures. */
export interface LaidEye {
  readonly id: "eye";
  readonly label: string;
  readonly box: Box;
  readonly grid: Box;
  readonly figures: readonly Drawn[];
}

/**
 * The levels the eye's view and the view given beside it are both laid at: the taller's, so that
 * the two stand on one ground.
 */
export const levelsBeside = (eye: readonly number[], given: readonly number[]): number =>
  Math.max(1, ...eye, ...given);

/**
 * The eye's view that a look lays beside a view given, from its top left corner: its columns as
 * the eye sees them, its grid at least so many levels high, its ground within it; no caption.
 */
export function layEye(
  shows: readonly number[],
  levels: number,
  s: Sizes,
  at: Point,
  lang: Language,
): LaidEye {
  const origin = { x: at.x + s.groundOver, y: at.y };
  const laid = layGrid(sideSquares(shows, levels), s.square, s, origin, "eye");
  const box = {
    ...at,
    width: laid.box.width + 2 * s.groundOver,
    height: laid.box.height + s.ground / 2,
  };
  return { id: "eye", label: eyeLabel(shows, lang), box, grid: laid.box, figures: laid.figures };
}

/**
 * The rings round the column where the eye's view and the view given differ, on the longer view
 * where one lacks the column, else on both.
 */
export function rings(
  eye: readonly number[],
  given: readonly number[],
  column: number | null,
  grids: { readonly eye: Box; readonly given: Box },
  s: Sizes,
): Drawn[] {
  if (column === null) return [];
  const on = ringOn(eye, given);
  const off = s.square / 8;
  const boxes = on === "both" ? [grids.eye, grids.given] : [on === "eye" ? grids.eye : grids.given];
  return boxes.map((grid) => {
    const b = ringBox(grid, column, s.square, off);
    return rect("ring", b.x, b.y, b.width, b.height, s.square / 5);
  });
}
