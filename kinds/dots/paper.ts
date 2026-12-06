// A sheet of squared paper of a scene of dots: so many cells across and down, some places left
// out, as a shape cut from it or coloured on it. The kind reads it into the drawing a scene of
// points and lines gives: a point at each corner of a cell, named by the kind, the lines the
// sides of the cells, and each cell a piece. A place left out is no piece, among cells too, where
// lines alone would bound it as one.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Drawing, drawingOf, type Point } from "./pieces.js";

/** The most cells of a sheet across or down: the count reads no more pieces. */
export const maxSide = 12;

/** The most places a sheet may leave out: one fewer than the largest sheet has. */
export const maxOut = maxSide * maxSide - 1;

/** The letters of the rows of points, from the top: a point's name is its row's and its column. */
const rows = "ABCDEFGHIJKLM";

/** The name of the point at a corner of cells: `B3` is on the second row, three cells along. */
export const cornerName = (x: number, y: number): string => `${rows[y]}${x}`;

/** The lines along one row or column of points: each run of sides drawn one after another. */
function runs(sides: number, drawn: (i: number) => boolean, name: (i: number) => string) {
  const lines: string[][] = [];
  let line: string[] | undefined;
  for (let i = 0; i < sides; i++) {
    if (!drawn(i)) {
      line = undefined;
      continue;
    }
    if (line === undefined) {
      line = [name(i)];
      lines.push(line);
    }
    line.push(name(i + 1));
  }
  return lines;
}

/**
 * The drawing of a sheet of squared paper, a cell's side 1: undefined with its errors added where
 * the schema refuses it or cannot say what is wrong — a place left out that the sheet lacks, a
 * sheet with every place left out, or more cells than a drawing has pieces.
 */
export function readPaper(value: unknown, errors: SceneError[]): Drawing | undefined {
  const before = errors.length;
  const paper = object(value, "/paper", errors, ["across", "down"], ["out"]);
  if (paper === undefined) return undefined;
  const across = integer(paper.across, "/paper/across", errors, 1, maxSide);
  const down = integer(paper.down, "/paper/down", errors, 1, maxSide);
  const out = paper.out === undefined ? [] : array(paper.out, "/paper/out", errors, 0, maxOut);
  if (across === undefined || down === undefined || out === undefined) return undefined;
  const left = new Set<number>();
  out.forEach((item, i) => {
    const path = pointer("/paper/out", i);
    const at = array(item, path, errors, 2, 2);
    if (at === undefined) return;
    const x = integer(at[0], pointer(path, 0), errors, 0, across - 1);
    const y = integer(at[1], pointer(path, 1), errors, 0, down - 1);
    if (x === undefined || y === undefined) return;
    if (left.has(y * across + x)) errors.push({ path, message: "a place left out once" });
    left.add(y * across + x);
  });
  if (errors.length > before) return undefined;
  if (left.size === across * down) {
    errors.push({ path: "/paper/out", message: "a sheet with a cell: not every place left out" });
    return undefined;
  }
  const cell = (x: number, y: number): boolean =>
    x >= 0 && x < across && y >= 0 && y < down && !left.has(y * across + x);
  const points: Point[] = [];
  for (let y = 0; y <= down; y++) {
    for (let x = 0; x <= across; x++) {
      if (cell(x - 1, y - 1) || cell(x, y - 1) || cell(x - 1, y) || cell(x, y)) {
        points.push({ name: cornerName(x, y), x, y });
      }
    }
  }
  const lines: string[][] = [];
  for (let y = 0; y <= down; y++) {
    lines.push(
      ...runs(
        across,
        (x) => cell(x, y - 1) || cell(x, y),
        (x) => cornerName(x, y),
      ),
    );
  }
  for (let x = 0; x <= across; x++) {
    lines.push(
      ...runs(
        down,
        (y) => cell(x - 1, y) || cell(x, y),
        (y) => cornerName(x, y),
      ),
    );
  }
  // A cell has four points round it; a place left out among cells has as many, and several such
  // places together more.
  const isCell = (round: readonly Point[]): boolean =>
    round.length === 4 &&
    cell(Math.min(...round.map((p) => p.x)), Math.min(...round.map((p) => p.y)));
  return drawingOf(points, lines, "/paper", errors, isCell);
}
