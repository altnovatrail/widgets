// The lines of a sheet's grid that a fold may follow, named as the prototype of folds names them:
// "v2" is the line between the columns 2 and 3, "h1" the line between the rows A and B.
import type { Sheet } from "./sheet.js";

/** The whole form of a line's name, as the schema has it: v1 to v25, h1 to h25. */
export const linePattern = /^[vh]([1-9]|1[0-9]|2[0-5])$/;

export interface Line {
  readonly name: string;
  /**
   * For each cell by its index, the cell it lands on when the sheet is folded along the line, or
   * -1 where it lands off the sheet, or either of the two is a hole: nothing passes there.
   */
  readonly mirror: readonly number[];
}

function line(sheet: Sheet, vertical: boolean, k: number): Line {
  const mirror: number[] = [];
  for (let cell = 0; cell < sheet.rows * sheet.cols; cell++) {
    const row = Math.floor(cell / sheet.cols);
    const col = cell % sheet.cols;
    const [r, c] = vertical ? [row, 2 * k - 1 - col] : [2 * k - 1 - row, col];
    const to = r * sheet.cols + c;
    const on = r >= 0 && r < sheet.rows && c >= 0 && c < sheet.cols;
    mirror.push(on && !sheet.holes.has(cell) && !sheet.holes.has(to) ? to : -1);
  }
  return { name: `${vertical ? "v" : "h"}${k}`, mirror };
}

/** Every line of the sheet's grid: the vertical ones from the left, then the horizontal from the top. */
export function gridLines(sheet: Sheet): readonly Line[] {
  const lines: Line[] = [];
  for (let k = 1; k < sheet.cols; k++) {
    lines.push(line(sheet, true, k));
  }
  for (let k = 1; k < sheet.rows; k++) {
    lines.push(line(sheet, false, k));
  }
  return lines;
}
