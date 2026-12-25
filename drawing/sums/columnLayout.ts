// Where the panel of sums lays a column, in CSS pixels, before the panel centres it: the carry
// places in a row of small boxes over every column but the ones; the operands' rows, the ones lined
// up on the right; the sign to the left of the widest row, half way down the operands; the rule under the
// last operand, across the sign and the widest row; and the result's row under it. Each column is
// a part of its own, its outline the band from its carry place, or its top cell, down to its
// result's cell. The boxes round the places to fill are layout.ts's, which centres the column.

import type { Scene } from "../../kinds/sums/kind.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, path, words } from "../line/shapes.js";

/** The sizes of a column on a device, in CSS px. */
export interface ColumnSizes {
  /** A cell, and the gap between two cells side by side or one over the other. */
  readonly cell: { readonly width: number; readonly height: number };
  readonly gap: number;
  /** A carry place, and the type of its number. */
  readonly carry: { readonly width: number; readonly height: number; readonly type: number };
  /** The room the sign takes beside the operands, and the room over and under the rule. */
  readonly sign: number;
  readonly rule: number;
  /** What a column of four cells across takes in their place, where the device has no room for them. */
  readonly wide?: Pick<ColumnSizes, "cell" | "gap" | "carry" | "sign">;
}

/** How far a column's band reaches past its cells' sides. */
export const COLUMN_BAND = 3;

/** A place of a column as laid before it is centred: its index, its box, and a carry's type. */
export interface ColumnPlace {
  readonly index: number;
  readonly box: Box;
  readonly type?: number;
}

/** A column's band as laid before it is centred: its part and its corners, clockwise. */
export interface ColumnBand {
  readonly id: string;
  readonly column: number;
  readonly outline: readonly Point[];
}

/**
 * The sizes of a column of so many cells across: those of the device, or, past the digits its room
 * holds a box beside, narrower ones.
 */
export const columnSizes = (sizes: ColumnSizes, width: number): ColumnSizes =>
  width > 3 && sizes.wide !== undefined ? { ...sizes, ...sizes.wide } : sizes;

export interface ColumnLaid {
  readonly places: readonly ColumnPlace[];
  readonly bands: readonly ColumnBand[];
  /** The sign and the rule, which no state changes; the places' boxes are the layout's. */
  readonly figures: readonly Drawn[];
  /** The box round all of it. */
  readonly round: Box;
}

/** The sign as a child reads it: a minus, not a hyphen. */
const SIGN: Readonly<Record<string, string>> = { "+": "+", "-": "−" };

/** Where a column stands by itself. */
const ORIGIN: Point = { x: 0, y: 0 };

/**
 * The column laid with the left of its widest row and the top of its carries at a point: each
 * place's box, each column's band, the sign and the rule. Nothing where the scene is no column.
 */
export function columnLaid(
  scene: Scene,
  sizes: ColumnSizes,
  type: number,
  at: Point = ORIGIN,
): ColumnLaid {
  const column = scene.column;
  if (column === null) {
    return { places: [], bands: [], figures: [], round: { x: 0, y: 0, width: 0, height: 0 } };
  }
  const width = column.width;
  const s = columnSizes(sizes, width);
  const { width: w, height: h } = s.cell;
  const pitch = w + s.gap;
  const operands = column.rows.length - 1;
  const left = (c: number): number => at.x + (width - c) * pitch;
  const top = at.y;
  const rowsTop = top + (width > 1 ? s.carry.height + s.gap : 0);
  const rowTop = (row: number): number => rowsTop + (row - 1) * (h + s.gap);
  const operandsBottom = rowTop(operands) + h;
  const ruleY = operandsBottom + s.rule;
  const resultTop = ruleY + s.rule;
  const places = scene.places.map((spot, index): ColumnPlace => {
    const c = "column" in spot && typeof spot.column === "number" ? spot.column : 1;
    if (!("row" in spot)) {
      const x = left(c) + (w - s.carry.width) / 2;
      return {
        index,
        box: { x, y: top, width: s.carry.width, height: s.carry.height },
        type: s.carry.type,
      };
    }
    const row = spot.row as number;
    const y = row > operands ? resultTop : rowTop(row);
    return { index, box: { x: left(c), y, width: w, height: h } };
  });
  const bottom = resultTop + h;
  const bands = Array.from({ length: width }, (_, i): ColumnBand => {
    const c = width - i;
    const x0 = left(c) - COLUMN_BAND;
    const x1 = left(c) + w + COLUMN_BAND;
    const y0 = (c > 1 ? top : rowsTop) - COLUMN_BAND;
    const y1 = bottom + COLUMN_BAND;
    return {
      id: `column-${c}`,
      column: c,
      outline: [
        { x: x0, y: y0 },
        { x: x1, y: y0 },
        { x: x1, y: y1 },
        { x: x0, y: y1 },
      ],
    };
  });
  // The sign stands left of the widest row, half way down the operands, so no column's band holds
  // it where the result is wider than the operands.
  const signX = left(width) - s.sign / 2;
  const signY = (rowsTop + operandsBottom) / 2;
  const ruleFrom = signX - s.sign / 2;
  const ruleTo = left(1) + w;
  const figures: Drawn[] = [
    words("sign", signX, signY, type, SIGN[column.sign] ?? column.sign),
    path("sum-rule", `M${ruleFrom} ${ruleY}L${ruleTo} ${ruleY}`),
  ];
  const round: Box = {
    x: ruleFrom - COLUMN_BAND,
    y: top - COLUMN_BAND,
    width: ruleTo - ruleFrom + 2 * COLUMN_BAND,
    height: bottom - top + 2 * COLUMN_BAND,
  };
  return { places, bands, figures, round };
}
