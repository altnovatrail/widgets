// The numbers of a count from an end on the flat panel of cells, worked out with no DOM: the number
// each thing counted carries, 1 the first from the end, and where it is written — on a pill in its
// cell's top right corner, inside the cell, so that no line of numbers is kept beside the sheet and
// nothing moves when the count is laid or turned to the other end.
import { countedCells } from "../../kinds/cells/counted.js";
import type { Sheet, State } from "../../kinds/cells/sheet.js";
import type { Box } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";

/** How far a number's pill keeps from its cell's sides, in CSS px. */
export const COUNT_INSET = 2;

/** A digit's width as a share of its type, and the room a pill leaves round its digits. */
const DIGIT = 0.62;
const PAD = 6;

/** The number of each cell a state counts, by the cell's index; none where it counts from no end. */
export function countedAt(sheet: Sheet, state: State): ReadonlyMap<number, number> {
  return new Map(countedCells(sheet, state).map((cell, i) => [cell, i + 1] as const));
}

/**
 * The pill of a label of a type's size in a top corner of a cell: as high as the type, as wide as
 * its characters, and never past its cell's sides, so that the pills of a long row's small cells
 * keep apart. A count's number takes the right corner, which leaves the left to a showing's.
 */
export function cornerPill(cell: Box, label: string, size: number, corner: "left" | "right"): Box {
  const height = Math.round(size * 1.25);
  const digits = Math.max(height, Math.ceil(label.length * size * DIGIT + PAD));
  const width = Math.min(cell.width, digits);
  const x =
    corner === "left"
      ? Math.min(cell.x + COUNT_INSET, cell.x + cell.width - width)
      : Math.max(cell.x, cell.x + cell.width - COUNT_INSET - width);
  return { x, y: cell.y + COUNT_INSET, width, height };
}

/** How many characters of a type's size a pill holds within a cell's sides. */
export const pillHolds = (cell: Box, size: number): number =>
  Math.floor((cell.width - PAD) / (size * DIGIT));

/** The pill of a count's number, in its cell's top right corner. */
export const countPill = (cell: Box, n: number, size: number): Box =>
  cornerPill(cell, String(n), size, "right");

/** A pill and the label on it as figures, of the classes `<look>-pill` and `<look>-number`. */
export function pillFigures(
  look: string,
  pill: Box,
  label: string,
  size: number,
): readonly Drawn[] {
  return [
    rect(`${look}-pill`, pill.x, pill.y, pill.width, pill.height, pill.height / 2),
    words(`${look}-number`, pill.x + pill.width / 2, pill.y + pill.height / 2, size, label),
  ];
}

/** The numbers of a count as figures, a pill and its number for each cell counted. */
export function countFigures(
  counted: ReadonlyMap<number, number>,
  cells: readonly Box[],
  size: number,
): readonly Drawn[] {
  return [...counted].flatMap(([cell, n]) => {
    const box = cells[cell];
    return box === undefined ? [] : pillFigures("count", countPill(box, n, size), String(n), size);
  });
}
