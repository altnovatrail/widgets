// A magic figure: circles on lines, each line's numbers adding up to its sum. A triangle has three
// or four circles on each side, counted clockwise from the top corner, each corner on two sides; a
// cross has an arm of one or two circles on each side of its middle, its circles counted row by row
// from the top, its row and its column sharing the middle; a grid has two or three rows of two or
// three boxes, counted row by row from the top, each from the left, its lines its rows, its columns
// and, on a square grid where the scene asks them, its two diagonals; a star has five or six points,
// its circles counted clockwise along its outline from the top point, a point and then the inner
// corner after it, each line four circles from a point to the next point but one. A circle or a box
// holds a number, nothing, or the "?", as a brick does, and is the part `slot-<n>`. A grid of three
// by three, a triangle, a cross and a star may tell no sum, only that every line makes the same:
// each two of its lines are then a rule, the places they share crossed out of both.

import type { Rule } from "./figure.js";

/** The shapes of a magic figure. */
export const shapeNames = ["triangle", "cross", "grid", "star"] as const;

export type Shape = (typeof shapeNames)[number];

/** The circles on a triangle's side and a cross's arm, the rows and columns of a grid, a star's points: each's least and most. */
export const sides = { least: 3, most: 4 } as const;
export const arms = { least: 1, most: 2 } as const;
export const gridSides = { least: 2, most: 3 } as const;
export const points = { least: 5, most: 6 } as const;

/** A shape at its size: its count of circles and its lines, each line's circles counted from 1. */
export interface Outline {
  readonly slots: number;
  readonly lines: readonly (readonly [string, readonly number[]])[];
}

const range = (from: number, count: number, step = 1): number[] =>
  Array.from({ length: count }, (_, i) => from + i * step);

/**
 * A triangle of a side of circles: the corners clockwise from the top, the circles between them in
 * the same turn, so the right side runs from the top corner down, the bottom from the right corner
 * to the left and the left side up to the top.
 */
export function triangle(side: number): Outline {
  const step = side - 1;
  const slots = 3 * step;
  const along = (from: number): number[] => range(from, side).map((n) => ((n - 1) % slots) + 1);
  return {
    slots,
    lines: [
      ["right", along(1)],
      ["bottom", along(1 + step)],
      ["left", along(1 + 2 * step)],
    ],
  };
}

/**
 * A cross of an arm of circles on each side of its middle, its circles row by row from the top:
 * the column's top arm, then the row from the left, then the column's bottom arm.
 */
export function cross(arm: number): Outline {
  const across = 2 * arm + 1;
  const middle = 2 * arm + 1;
  const top = range(1, arm);
  const row = range(arm + 1, across);
  const bottom = range(arm + across + 1, arm);
  return {
    slots: 2 * arm + across,
    lines: [
      ["row", row],
      ["column", [...top, middle, ...bottom]],
    ],
  };
}

/** A row's and a column's line of a grid, by its place from the top or from the left. */
export const rowLine = (row: number): string => `row-${row}`;
export const columnLine = (column: number): string => `column-${column}`;

/** The diagonal from the top left corner, and the one from the top right corner. */
export const DIAGONALS = ["diagonal-1", "diagonal-2"] as const;

/**
 * A grid of rows and columns of boxes, counted row by row from the top: its rows from the top,
 * its columns from the left and, where the scene asks them, its diagonal from the top left corner
 * down to the bottom right one, then the one from the top right corner, a grid with diagonals
 * being square.
 */
export function grid(rows: number, columns: number, diagonals: boolean): Outline {
  const at = (row: number, column: number): number => (row - 1) * columns + column;
  const lines: [string, number[]][] = [
    ...range(1, rows).map((r): [string, number[]] => [rowLine(r), range(at(r, 1), columns)]),
    ...range(1, columns).map((c): [string, number[]] => [columnLine(c), range(c, rows, columns)]),
  ];
  if (diagonals) {
    lines.push([DIAGONALS[0], range(1, rows).map((r) => at(r, r))]);
    lines.push([DIAGONALS[1], range(1, rows).map((r) => at(r, columns + 1 - r))]);
  }
  return { slots: rows * columns, lines };
}

/** A star's line, by the point it starts from, from the top one on. */
export const starLine = (point: number): string => `star-${point}`;

/**
 * A star of so many points, its circles clockwise along its outline from the top point: the points
 * are the odd ones, the inner corners the even. Each line runs from a point to the next but one,
 * over the two inner corners between, so every circle stands on two lines.
 */
export function star(count: number): Outline {
  const slots = 2 * count;
  const at = (circle: number): number => ((circle - 1) % slots) + 1;
  return {
    slots,
    lines: range(1, count).map((point) => {
      const from = 2 * point - 1;
      return [starLine(point), [from, from + 1, from + 3, from + 4].map(at)];
    }),
  };
}

/**
 * The most circles of a figure: a star of six points. A triangle of four on a side, a cross of arms
 * of two and a grid of three by three have nine.
 */
export const maxSlots = 2 * points.most;

/** The names of every line any shape at any size has, as a member sums may name them. */
export const lineNames: readonly string[] = [
  ...triangle(sides.least).lines.map(([name]) => name),
  ...cross(arms.least).lines.map(([name]) => name),
  ...grid(gridSides.most, gridSides.most, true).lines.map(([name]) => name),
  ...star(points.most).lines.map(([name]) => name),
];

/** A circle's part, by its place clockwise from the top corner or point, or on a cross and a grid row by row. */
export const slotPart = (slot: number): string => `slot-${slot}`;

/** A line's part, the band along its circles, and its tag's, where the scene gives each its sum. */
export const linePart = (line: string): string => `line-${line}`;
export const tagPart = (line: string): string => `sum-${line}`;

/** The form of a line's part. */
export const linePattern = new RegExp(`^line-(${lineNames.join("|")})$`);

/** A line of a figure as a scene reads it. */
export interface Line {
  readonly name: string;
  readonly id: string;
  /** Its circles, by their index among the figure's, in the line's order. */
  readonly slots: readonly number[];
  /** Null where the scene says only that every line makes the same. */
  readonly sum: number | null;
  /** Its tag's part where the scene gives each line its own sum, else null. */
  readonly tag: string | null;
}

/**
 * The rules of lines that make one sum nobody tells: each two of them, the first less the second,
 * the places both hold crossed out, so that what is left of one equals what is left of the other.
 */
export const equalRules = (lines: readonly Line[]): Rule[] =>
  lines.flatMap((line, i) =>
    lines.slice(i + 1).map((other): Rule => {
      const left = (of: Line, less: Line, factor: number) =>
        of.slots.filter((at) => !less.slots.includes(at)).map((at) => ({ at, factor }));
      return {
        clue: line.id,
        against: other.id,
        terms: [...left(line, other, 1), ...left(other, line, -1)],
        total: 0,
        head: null,
      };
    }),
  );
