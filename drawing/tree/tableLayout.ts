// Where the panel of tree lays the table of the ways to pay, in CSS pixels, with no DOM: at the right
// of the coins, the strip or the holders and the tray in a column at its left, so that a phone's
// sheet holds the coins, the tray and the lines together. A column for each kind of coin, headed by
// a coin of it, and a line for each payment, every line laid from the start, more of them than there
// are ways, so that no line comes under a finger and the empty ones tell no count. What the lines
// hold is the state's: a kept way's numbers in its cells, written here in the table's order.

import type { Coins } from "../../kinds/tree/coins.js";
import { kindsOf, type Line, TABLE, wayPart } from "../../kinds/tree/table.js";
import type { Device } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";

/** The sizes of the table and of the button that keeps a payment. */
export interface TableSizes {
  /** A column's width, the head's height and its coin's side, a line's height and its type. */
  readonly column: number;
  readonly head: number;
  readonly coin: number;
  readonly line: number;
  readonly size: number;
  /** The room between the coins' column and the table, and the width that column takes at the least. */
  readonly gap: number;
  readonly beside: number;
  /** The button: its height, its most width, its type, and the room above it. */
  readonly button: {
    readonly height: number;
    readonly width: number;
    readonly size: number;
    readonly above: number;
  };
}

/**
 * On a phone's panel of 298 a line of 24, a tap's least side, two columns of 32 beside a tray of two
 * lines of four or five; on an iPad columns of 56 and lines of 36.
 */
export const TABLE_SIZES: Readonly<Record<Device, TableSizes>> = {
  phone: {
    ...{ column: 32, head: 28, coin: 24, line: 24, size: 15, gap: 10, beside: 200 },
    button: { height: 36, width: 160, size: 15, above: 8 },
  },
  ipad: {
    ...{ column: 56, head: 48, coin: 40, line: 36, size: 20, gap: 20, beside: 360 },
    button: { height: 44, width: 200, size: 18, above: 12 },
  },
};

/** The panel's width at which a phone's table has its own size: a narrower panel's columns narrow. */
const PHONE = 298;

/** A line of the table: its part, `way-1`, its box and its cells', one for each kind. */
export interface LaidWay {
  readonly id: string;
  readonly box: Box;
  readonly cells: readonly Box[];
}

/** The table: its part's box, each column's kind and its coin's box, its lines, its type. */
export interface LaidTable {
  readonly id: string;
  readonly box: Box;
  readonly heads: readonly { readonly kind: number; readonly box: Box }[];
  readonly lines: readonly LaidWay[];
  readonly size: number;
}

/** How a panel is shared: the width the coins are laid in, from its left side, and the table's left edge. */
export interface Shared {
  readonly coins: number;
  readonly x: number;
  readonly column: number;
}

/**
 * The panel shared between the coins and a table of so many columns: the coins take what the table
 * leaves, and where that is more than they ask, each side takes half of the rest, the table in the
 * middle of its own, so that nothing steps as the panel widens.
 */
export function sharedWidth(width: number, columns: number, edge: number, s: TableSizes): Shared {
  const column = s.column * Math.min(1, width / PHONE);
  const most = width - columns * column - s.gap;
  const spare = Math.max(0, most - s.beside);
  const coins = most - spare / 2;
  return { coins, x: coins - edge + s.gap + spare / 4, column };
}

/** The table of a scene's coins from a top, and what no state changes of it: its ground and lines. */
export function layTable(
  coins: Coins,
  lines: number,
  at: Shared,
  top: number,
  s: TableSizes,
): { readonly laid: LaidTable; readonly figures: Drawn[]; readonly bottom: number } {
  const kinds = kindsOf(coins);
  const across = kinds.length * at.column;
  const box: Box = { x: at.x, y: top, width: across, height: s.head + lines * s.line };
  const coin = Math.min(s.coin, at.column - 2);
  const left = (i: number): number => at.x + i * at.column;
  const heads = kinds.map((kind, i) => ({
    kind,
    box: {
      x: left(i) + (at.column - coin) / 2,
      y: top + (s.head - coin) / 2,
      width: coin,
      height: coin,
    },
  }));
  const ways = Array.from({ length: lines }, (_, n): LaidWay => {
    const y = top + s.head + n * s.line;
    return {
      id: wayPart(n + 1),
      box: { x: at.x, y, width: across, height: s.line },
      cells: kinds.map((_, i) => ({ x: left(i), y, width: at.column, height: s.line })),
    };
  });
  return {
    laid: { id: TABLE, box, heads, lines: ways, size: s.size },
    figures: [
      rect("table", box.x, box.y, box.width, box.height, 6),
      ...ways.map((way) => rect("table-rule", way.box.x, way.box.y - 0.5, across, 1, 0)),
      ...kinds
        .slice(1)
        .map((_, i) => rect("table-rule", left(i + 1) - 0.5, box.y, 1, box.height, 0)),
    ],
    bottom: box.y + box.height,
  };
}

/** The numbers of a way in the cells of a line, a look for them and a quieter one for a none. */
export const wayFigures = (l: LaidTable, at: number, line: Line, look = "way-cell"): Drawn[] =>
  (l.lines[at]?.cells ?? []).map((cell, i) =>
    words(
      line[i] === 0 ? `${look} none` : look,
      cell.x + cell.width / 2,
      cell.y + cell.height / 2,
      l.size,
      String(line[i]),
    ),
  );
