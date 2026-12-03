// What the measurement of the canvas's frames reckons, apart from the browser that just frame-time
// drives: the sheets measured, the medians of a frame's work and of the time between frames, and
// the table printed, with the least side of a cell as the sheet is laid.

import { cameraOf, eyeOf, framing, inset, PRESETS, project } from "../drawing/cells/table.ts";

/** A sheet measured, by its name in the table, and its scene, and the state it is resumed at, if any. */
export interface Sheet {
  readonly name: string;
  readonly side: number;
  readonly scene: unknown;
  readonly resume?: { readonly state: unknown; readonly version: number };
}

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/**
 * A square sheet of folds with A1 red; numbered, with a number in every cell too, the most a frame
 * of a sheet that folds draws.
 */
export function foldSheet(side: number, numbered = false): Sheet {
  const marks: Record<string, unknown> = {};
  if (numbered) {
    for (let row = 0; row < side; row++) {
      for (let col = 1; col <= side; col++) {
        marks[`${letters[row]}${col}`] = { number: row * side + col };
      }
    }
  }
  marks.A1 = numbered ? { color: "red", number: 1 } : { color: "red" };
  return {
    name: `fold, ${side} × ${side}${numbered ? ", a number in every cell" : ""}`,
    side,
    scene: { sheet: { rows: side, cols: side, marks }, operations: { fold: { color: "red" } } },
  };
}

/**
 * A square sheet of folds with A1 red that lays dominoes too, resumed with every cell covered, each
 * row by dominoes side by side: a figure's card for every two cells, the most cards a sheet holds.
 * Only an even side is covered whole.
 */
export function coveredSheet(side: number): Sheet {
  if (side % 2 !== 0) throw new RangeError(`a side of ${side} is not covered by dominoes in rows`);
  const { scene } = foldSheet(side);
  const dominoes: string[][] = [];
  for (let row = 0; row < side; row++) {
    for (let col = 1; col < side; col += 2) {
      dominoes.push([`${letters[row]}${col}`, `${letters[row]}${col + 1}`]);
    }
  }
  const { sheet, operations } = scene as { sheet: unknown; operations: object };
  return {
    name: `fold, ${side} × ${side}, a domino on every two cells`,
    side,
    scene: { sheet, operations: { ...operations, polyomino: { shapes: [["A1", "A2"]] } } },
    resume: { state: { marks: { A1: { color: "red" } }, polyomino: dominoes }, version: 1 },
  };
}

/**
 * The sheets measured: square sheets of folds from the prototype's 4 × 4 to the largest, 26 × 26,
 * which is measured again with a number in every cell, and with a domino on every two cells.
 */
export const SHEETS: readonly Sheet[] = [
  ...[4, 6, 8, 9, 12, 16, 20, 26].map((side) => foldSheet(side)),
  foldSheet(26, true),
  coveredSheet(26),
];

/** The line folded: the middle one across the columns, whose flap is half the sheet. */
export function middleLine(side: number): string {
  return `v${Math.floor(side / 2)}`;
}

/** The value below which a share q of the values lie, the nearest of them; NaN for none. */
export function quantile(values: readonly number[], q: number): number {
  if (values.length === 0) return Number.NaN;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] as number;
}

export const median = (values: readonly number[]): number => quantile(values, 0.5);

/** A frame drawn: when its callback began and how long it took, in ms. */
export type Drawn = readonly [start: number, work: number];

/** A motion's frames: the median and the 90th percentile of a frame's work, and the median time between two. */
export interface Frames {
  readonly work: number;
  readonly work90: number;
  readonly interval: number;
  readonly count: number;
}

export function frames(drawn: readonly Drawn[]): Frames {
  const work = drawn.map(([, ms]) => ms);
  const between = drawn.slice(1).map(([start], n) => start - (drawn[n] as Drawn)[0]);
  return {
    work: median(work),
    work90: quantile(work, 0.9),
    interval: median(between),
    count: drawn.length,
  };
}

/**
 * The least side of a cell of a sheet of rows by cols, square where cols is not given, as the
 * whole of it is laid from a place, on a canvas of a width in CSS pixels and the widget's
 * proportion, 16 to 10, in CSS pixels: the far row's, on the table.
 */
export function leastCell(
  rows: number,
  view: keyof typeof PRESETS,
  width: number,
  cols: number = rows,
): number {
  const height = width / 1.6;
  const eye = eyeOf(rows, cols, PRESETS[view]);
  const camera = cameraOf(eye, framing(eye, rows, cols, [], width, height), width, height);
  let least = Number.POSITIVE_INFINITY;
  for (let i = 0; i < rows * cols; i++) {
    const [a, b, c, d] = inset(rows, cols, i, 0).map((p) => project(camera, p)) as [
      readonly [number, number],
      readonly [number, number],
      readonly [number, number],
      readonly [number, number],
    ];
    for (const [p, q] of [
      [a, b],
      [b, c],
      [c, d],
      [d, a],
    ] as const) {
      least = Math.min(least, Math.hypot(q[0] - p[0], q[1] - p[1]));
    }
  }
  return least;
}

/** One sheet from one place of the eye: a frame at rest, a fold's frames and the eye's move away. */
export interface Row {
  readonly sheet: string;
  readonly view: string;
  /** The least side of a cell, in CSS pixels. */
  readonly cell: number;
  readonly rest: number;
  readonly fold: Frames;
  readonly camera: Frames;
}

/** The median of each figure over the rounds of a sheet from a place. */
export function combine(rounds: readonly Row[]): Row {
  const first = rounds[0] as Row;
  const of = (pick: (row: Row) => Frames): Frames => ({
    work: median(rounds.map((r) => pick(r).work)),
    work90: median(rounds.map((r) => pick(r).work90)),
    interval: median(rounds.map((r) => pick(r).interval)),
    count: median(rounds.map((r) => pick(r).count)),
  });
  return {
    sheet: first.sheet,
    view: first.view,
    cell: first.cell,
    rest: median(rounds.map((r) => r.rest)),
    fold: of((r) => r.fold),
    camera: of((r) => r.camera),
  };
}

const ms = (value: number) => value.toFixed(1);
const fps = (interval: number) => (interval > 0 ? (1000 / interval).toFixed(0) : "—");

/** The table of docs/measurements.md: a row for each sheet from each place. */
export function table(rows: readonly Row[]): string {
  return [
    "| Sheet | Place | The least side of a cell, CSS px | A frame at rest, ms | Fold: a frame's work, median / 90%, ms | Fold: between frames, ms | Fold: frames a second | The eye's move: a frame's work, median / 90%, ms | The eye's move: between frames, ms |",
    "|---|---|---|---|---|---|---|---|---|",
    ...rows.map(
      (r) =>
        `| ${r.sheet} | ${r.view} | ${ms(r.cell)} | ${ms(r.rest)} | ${ms(r.fold.work)} / ${ms(r.fold.work90)} | ${ms(r.fold.interval)} | ${fps(r.fold.interval)} | ${ms(r.camera.work)} / ${ms(r.camera.work90)} | ${ms(r.camera.interval)} |`,
    ),
  ].join("\n");
}
