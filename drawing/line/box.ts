// Where Pip's box lies on the stage of line, under the row or the ring, in CSS pixels: a hairline
// across the stage above it, its caption, and its things in one line of cells split by hairlines,
// each cell a thing's target. Nothing here names the DOM.
import type { Box, Point } from "../frame.js";
import { BOX_THING } from "./thing.js";

/** A cell of the box, and the least it narrows to before its caption goes above it. */
export const CELL = 46;
export const LEAST_CELL = 36;
/** The room the caption takes beside the cells, its words ending 10 px before them. */
export const CAPTION = 100;
/** The height of the line of cells, and the room above the hairline, below it and under the box. */
export const BOX_ROW = 40;
export const BOX_GAP = 8;
export const BOX_BOTTOM = 10;
/** The height of the caption where it stands above the cells. */
export const CAPTION_ROW = 18;
/** How far the box keeps from either side of the stage. */
export const BOX_EDGE = 5;

export interface BoxLaid {
  /** The hairline above the box, across the stage. */
  readonly rule: { readonly y: number; readonly from: number; readonly to: number };
  /** Where the caption's words stand, and whether they end there, beside the cells, or start there, above them. */
  readonly caption: Point & { readonly anchor: "end" | "start" };
  /** Each thing's cell, in the box's order: its target. */
  readonly cells: readonly Box[];
  /** The side a thing of the box is drawn at. */
  readonly size: number;
  /** The whole line of cells. */
  readonly box: Box;
  /** Where the box's room ends, its bottom. */
  readonly bottom: number;
}

/**
 * Pip's box of a count of things, laid on a stage of a width from a height down: the cells as wide
 * as they fit up to `CELL`, in one line beside the caption while each cell keeps `LEAST_CELL`;
 * else the caption above them, and the cells in as many lines as keep each `LEAST_CELL` wide where
 * one line would not; the things `BOX_THING` on their side, smaller only in a cell too narrow for it.
 */
export function boxLayout(count: number, width: number, top: number): BoxLaid {
  const room = Math.max(0, width - 2 * BOX_EDGE);
  const beside = (room - CAPTION) / count >= LEAST_CELL;
  const columns = beside ? count : Math.max(1, Math.min(count, Math.floor(room / LEAST_CELL)));
  const cell = Math.min(CELL, beside ? (room - CAPTION) / count : room / columns);
  const lines = Math.ceil(count / columns);
  const ruleY = top + BOX_GAP;
  const rowTop = ruleY + BOX_GAP + (beside ? 0 : CAPTION_ROW);
  const used = columns * cell + (beside ? CAPTION : 0);
  const left = (width - used) / 2 + (beside ? CAPTION : 0);
  const cells = Array.from({ length: count }, (_, i) => ({
    x: left + (i % columns) * cell,
    y: rowTop + Math.floor(i / columns) * BOX_ROW,
    width: cell,
    height: BOX_ROW,
  }));
  return {
    rule: { y: ruleY, from: BOX_EDGE + 7, to: width - BOX_EDGE - 7 },
    caption: beside
      ? { x: left - 10, y: rowTop + BOX_ROW / 2, anchor: "end" }
      : { x: left, y: ruleY + BOX_GAP + CAPTION_ROW / 2 - 2, anchor: "start" },
    cells,
    size: Math.max(0, Math.min(BOX_THING, Math.floor(cell - 4))),
    box: { x: left, y: rowTop, width: columns * cell, height: lines * BOX_ROW },
    bottom: rowTop + lines * BOX_ROW + BOX_BOTTOM,
  };
}

/** The centre of a box's cell. */
export const cellCentre = (cell: Box): Point => ({
  x: cell.x + cell.width / 2,
  y: cell.y + cell.height / 2,
});

/** The thing of the box whose cell holds a point on the stage, by its index; none where none does. */
export function cellAt(laid: BoxLaid, p: Point): number | undefined {
  const index = laid.cells.findIndex(
    (c) => p.x >= c.x && p.x <= c.x + c.width && p.y >= c.y && p.y <= c.y + c.height,
  );
  return index < 0 ? undefined : index;
}
