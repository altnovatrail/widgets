// Where the panel of sums lays a product in one line, in CSS pixels, centred in a width: the first
// factor, the sign, the second factor, the equals sign and the result, each number's cells side by
// side, as wide as a column's or as the panel's room leaves ten of them; the band along each number,
// a part of its own; and under them the line that says which factor is the smaller and the line
// that takes the result apart or shares it, each where the scene has it, its room kept while it is
// blank.

import type { Scene } from "../../kinds/sums/kind.js";
import { hasWorking, onesAt, SMALLER, WORKING } from "../../kinds/sums/product.js";
import type { Box, Point } from "../frame.js";
import { BOX_EDGE } from "../line/box.js";
import { type Drawn, words } from "../line/shapes.js";

/** The sizes of a product on a device, in CSS px. */
export interface ProductSizes {
  /** The widest a cell is, its height, and the gap between two cells of a number. */
  readonly cell: { readonly width: number; readonly height: number };
  readonly gap: number;
  /** The room a sign takes, and the type of the digits. */
  readonly sign: number;
  readonly type: number;
  /** The room over each line under the product. */
  readonly over: number;
  readonly smaller: { readonly height: number; readonly type: number };
  /** The line under the product, as wide as its longest words in either language. */
  readonly working: { readonly width: number; readonly height: number; readonly type: number };
}

/** The least a cell is across, what a tap acts on. */
const LEAST = 24;

/** How far a number's band reaches past its cells. */
const BAND = 3;

/** A line under the product: its part and its box. */
export interface ProductRow {
  readonly id: string;
  readonly box: Box;
}

export interface ProductLaid {
  /** The box of each cell, in the order of the scene's places. */
  readonly places: readonly Box[];
  /** The band of each number: the factors' and the result's, its corners clockwise. */
  readonly bands: readonly (readonly Point[])[];
  /** The two signs, which no state changes. */
  readonly figures: readonly Drawn[];
  readonly rows: readonly ProductRow[];
  /** The box round all of it. */
  readonly round: Box;
}

/** The product laid in a width, the top of its cells at a height; nothing where the scene is none. */
export function productLaid(
  scene: Scene,
  width: number,
  top: number,
  s: ProductSizes,
): ProductLaid {
  const product = scene.product;
  if (product === null) {
    const none = { x: 0, y: top, width: 0, height: 0 };
    return { places: [], bands: [], figures: [], rows: [], round: none };
  }
  const count = scene.places.length;
  const gaps = (count - product.rows.length) * s.gap;
  const signs = 2 * s.sign;
  const room = width - 2 * BOX_EDGE - 2 * BAND;
  const cell = Math.min(s.cell.width, Math.max(LEAST, Math.floor((room - signs - gaps) / count)));
  const across = count * cell + gaps + signs;
  const height = s.cell.height;
  const ends = new Set(onesAt(product));
  const places: Box[] = [];
  const signAt: number[] = [];
  let x = (width - across) / 2;
  for (let index = 0; index < count; index++) {
    places.push({ x, y: top, width: cell, height });
    x += cell;
    if (ends.has(index) && index < count - 1) {
      signAt.push(x + s.sign / 2);
      x += s.sign;
    } else x += s.gap;
  }
  let first = 0;
  const bands = product.rows.map((cells): Point[] => {
    const from = (places[first] as Box).x - BAND;
    first += cells;
    const to = (places[first - 1] as Box).x + cell + BAND;
    const [y0, y1] = [top - BAND, top + height + BAND];
    return [
      { x: from, y: y0 },
      { x: to, y: y0 },
      { x: to, y: y1 },
      { x: from, y: y1 },
    ];
  });
  const figures = signAt.map((at, i) =>
    words("sign", at, top + height / 2, s.type, i === 0 ? "×" : "="),
  );
  const rows: ProductRow[] = [];
  let bottom = top + height + BAND;
  const row = (id: string, wide: number, high: number): void => {
    const y = bottom + s.over;
    rows.push({ id, box: { x: (width - wide) / 2, y, width: wide, height: high } });
    bottom = y + high;
  };
  const wide = Math.min(s.working.width, width - 2 * BOX_EDGE);
  if (product.smaller !== null) row(SMALLER, wide, s.smaller.height);
  if (hasWorking(scene)) row(WORKING, wide, s.working.height);
  const widest = Math.max(across + 2 * BAND, rows.length > 0 ? wide : 0);
  return {
    places,
    bands,
    figures,
    rows,
    round: {
      x: (width - widest) / 2,
      y: top - BAND,
      width: widest,
      height: bottom - top + BAND,
    },
  };
}
