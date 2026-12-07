// The lines of the sheet of cells by their names, where the paper's edge is, and the least size of
// the drawing's words: what the canvas's modules and the learner's gestures share.

/** A side of a line: "a", left or top; "b", right or bottom. */
export type Side = "a" | "b";

/** A side of a cell, as a tap near it or an arrow names it. */
export type Toward = "top" | "right" | "bottom" | "left";

/** A line of the grid by its name: vertical between the columns k and k + 1, or horizontal between the rows. */
export interface GridLine {
  readonly name: string;
  readonly vertical: boolean;
  readonly k: number;
}

/** A line of the grid by its name, "v2" or "h1"; undefined where the name is no line's. */
export function gridLine(name: string): GridLine | undefined {
  const match = /^([vh])([1-9][0-9]?)$/.exec(name);
  if (match === null) return undefined;
  return { name, vertical: match[1] === "v", k: Number(match[2]) };
}

/** Every line of a sheet: the vertical ones from the left, then the horizontal from the top. */
export function gridLines(rows: number, cols: number): readonly GridLine[] {
  const lines: GridLine[] = [];
  for (let k = 1; k < cols; k++) lines.push({ name: `v${k}`, vertical: true, k });
  for (let k = 1; k < rows; k++) lines.push({ name: `h${k}`, vertical: false, k });
  return lines;
}

/**
 * Where the paper's edge is, in cells: the first row it covers, from the top, and the column its
 * right edge lies after. The tabs of the lines stand beyond it, so that folded paper keeps them at
 * its own edge.
 */
export interface Edge {
  readonly top: number;
  readonly right: number;
}

/** The least size of the drawing's words, in CSS pixels, however small the sheet is laid. */
export const LEAST_TEXT = 11;
