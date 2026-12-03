// The nodes and sides of a sheet's grid, places of the sheet beside its cells, named after the
// grid's lines as a fold names them, the sheet's edges among them: v0 is the left edge and v<cols>
// the right one, h0 the top edge and h<rows> the bottom one. A side is a cell's side, named by its
// line and the row or column it lies beside: "v2:B" is the side between B2 and B3, "h1:3" the one
// between A3 and B3, "v0:A" the left side of A1. A node is where a vertical line crosses a
// horizontal one: "v2:h1" is the corner A2, A3, B2 and B3 share.
import type { Sheet } from "./sheet.js";

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** The whole form of a side's name, as the schema has it. */
export const sidePattern =
  /^(v(0|[1-9]|1[0-9]|2[0-6]):[A-Z]|h(0|[1-9]|1[0-9]|2[0-6]):([1-9]|1[0-9]|2[0-6]))$/;

/** The whole form of a node's name, as the schema has it. */
export const nodePattern = /^v(0|[1-9]|1[0-9]|2[0-6]):h(0|[1-9]|1[0-9]|2[0-6])$/;

/** A side of a cell: on a vertical line k, beside the row at; on a horizontal line k, beside the column at. */
export interface Side {
  readonly vertical: boolean;
  /** The line, counted from 0, the left or top edge. */
  readonly k: number;
  /** The row of a side on a vertical line, the column of one on a horizontal line, from 0. */
  readonly at: number;
}

export function sideName(side: Side): string {
  return side.vertical ? `v${side.k}:${letters[side.at]}` : `h${side.k}:${side.at + 1}`;
}

/** A side by its name, or undefined where the name is malformed or off the sheet. */
export function sideAt(sheet: Sheet, name: string): Side | undefined {
  if (name.search(sidePattern) === -1) {
    return undefined;
  }
  const [line, place] = name.split(":") as [string, string];
  const vertical = line[0] === "v";
  const k = Number(line.slice(1));
  const at = vertical ? letters.indexOf(place) : Number(place) - 1;
  const [lines, across] = vertical ? [sheet.cols, sheet.rows] : [sheet.rows, sheet.cols];
  return k <= lines && at < across ? { vertical, k, at } : undefined;
}

/** The cells on either side of a side, left or top first, each undefined beyond the sheet's edge. */
export function sideCells(
  sheet: Sheet,
  side: Side,
): readonly [number | undefined, number | undefined] {
  if (side.vertical) {
    const row = side.at * sheet.cols;
    return [
      side.k > 0 ? row + side.k - 1 : undefined,
      side.k < sheet.cols ? row + side.k : undefined,
    ];
  }
  return [
    side.k > 0 ? (side.k - 1) * sheet.cols + side.at : undefined,
    side.k < sheet.rows ? side.k * sheet.cols + side.at : undefined,
  ];
}

/** Whether a side is a side of a cell of the sheet: no hole lies on both sides of it, nor beyond the edge. */
export function isSheetSide(sheet: Sheet, side: Side): boolean {
  return sideCells(sheet, side).some((cell) => cell !== undefined && !sheet.holes.has(cell));
}

/** A node, by its vertical line and its horizontal one, counted from 0. */
export interface GridNode {
  readonly v: number;
  readonly h: number;
}

/** A node by its name, or undefined where the name is malformed or off the sheet. */
export function nodeAt(sheet: Sheet, name: string): GridNode | undefined {
  if (name.search(nodePattern) === -1) {
    return undefined;
  }
  const [v, h] = name.split(":").map((part) => Number(part.slice(1))) as [number, number];
  return v <= sheet.cols && h <= sheet.rows ? { v, h } : undefined;
}

/** Whether a node is a corner of a cell of the sheet that is no hole. */
export function isSheetNode(sheet: Sheet, node: GridNode): boolean {
  for (const row of [node.h - 1, node.h]) {
    for (const col of [node.v - 1, node.v]) {
      if (
        row >= 0 &&
        row < sheet.rows &&
        col >= 0 &&
        col < sheet.cols &&
        !sheet.holes.has(row * sheet.cols + col)
      ) {
        return true;
      }
    }
  }
  return false;
}

/** Every side of the grid, a cell's or not: the vertical lines from the left, each from the top, then the horizontal ones from the top, each from the left. */
export function gridSides(sheet: Sheet): readonly Side[] {
  const sides: Side[] = [];
  for (let k = 0; k <= sheet.cols; k++) {
    for (let at = 0; at < sheet.rows; at++) sides.push({ vertical: true, k, at });
  }
  for (let k = 0; k <= sheet.rows; k++) {
    for (let at = 0; at < sheet.cols; at++) sides.push({ vertical: false, k, at });
  }
  return sides;
}

/** The two nodes at the ends of a side. */
export function sideEnds(side: Side): readonly [GridNode, GridNode] {
  return side.vertical
    ? [
        { v: side.k, h: side.at },
        { v: side.k, h: side.at + 1 },
      ]
    : [
        { v: side.at, h: side.k },
        { v: side.at + 1, h: side.k },
      ];
}
