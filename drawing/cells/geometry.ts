// Where the sheet of cells is drawn: its cells, the tabs of its lines and the margins of its
// names, in the drawing's own units, and the mapping between them and the widget's CSS pixels. A
// cell is one unit of UNIT; the drawing's viewBox frames the sheet with its margins, or the parts
// the camera turns to.

/** The side of a cell in the drawing's units. */
export const UNIT = 40;

/** The margins round the sheet, in cells: the row letters on the left, the column numbers below, the tabs of the lines above and to the right. */
export const MARGIN = { left: 0.9, right: 0.9, top: 0.9, bottom: 0.8 } as const;

/** A rectangle: in the drawing's units, or in CSS pixels from the top left corner of the document. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** A point in the same units as the rectangle it is read against. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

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

/** The whole drawing: the sheet with its margins. */
export function whole(rows: number, cols: number): Rect {
  return {
    x: -MARGIN.left * UNIT,
    y: -MARGIN.top * UNIT,
    width: (cols + MARGIN.left + MARGIN.right) * UNIT,
    height: (rows + MARGIN.top + MARGIN.bottom) * UNIT,
  };
}

/** A cell's square, by its row and column counted from 0. */
export function cellRect(row: number, col: number): Rect {
  return { x: col * UNIT, y: row * UNIT, width: UNIT, height: UNIT };
}

/** The radius of a line's tab. */
export const TAB = 0.3 * UNIT;

/**
 * Where the paper's edge is, in cells: the first row it covers, from the top, and the column its
 * right edge lies after. The tabs of the lines stand beyond it, so that folded paper keeps them at
 * its own edge.
 */
export interface Edge {
  readonly top: number;
  readonly right: number;
}

/** The centre of a line's tab: above the paper for a vertical line, to its right for a horizontal one. */
export function tabCentre(line: GridLine, edge: Edge): Point {
  return line.vertical
    ? { x: line.k * UNIT, y: (edge.top - 0.45) * UNIT }
    : { x: (edge.right + 0.45) * UNIT, y: line.k * UNIT };
}

/** The square round a line's tab. */
export function tabRect(line: GridLine, edge: Edge): Rect {
  const { x, y } = tabCentre(line, edge);
  return { x: x - TAB, y: y - TAB, width: 2 * TAB, height: 2 * TAB };
}

/** The width of a wall's stroke, in the drawing's units; its ends are round. */
export const WALL = 5;

/**
 * A wall's segment, between two cells side by side — below the cell at row, col, or to its right
 * —, its ends at the sheet's border drawn in by half the stroke, so that a round end stays on the
 * sheet; an end inside the sheet stays where it is, to join the next wall.
 */
export function wallSegment(
  wall: { readonly row: number; readonly col: number; readonly below: boolean },
  rows: number,
  cols: number,
): { readonly x1: number; readonly y1: number; readonly x2: number; readonly y2: number } {
  const cap = WALL / 2;
  if (wall.below) {
    const y = (wall.row + 1) * UNIT;
    const x1 = wall.col * UNIT + (wall.col === 0 ? cap : 0);
    const x2 = (wall.col + 1) * UNIT - (wall.col + 1 === cols ? cap : 0);
    return { x1, y1: y, x2, y2: y };
  }
  const x = (wall.col + 1) * UNIT;
  const y1 = wall.row * UNIT + (wall.row === 0 ? cap : 0);
  const y2 = (wall.row + 1) * UNIT - (wall.row + 1 === rows ? cap : 0);
  return { x1: x, y1, x2: x, y2 };
}

/**
 * The sign of a quarter turn about a centre: three quarters of a circle, from the right going
 * clockwise to the top, and the head of its arrow at the top, pointing on the way the arc goes.
 * Both are paths of SVG.
 */
export function turnSign(
  centre: Point,
  radius: number,
): { readonly arc: string; readonly head: string } {
  const { x, y } = centre;
  const top = y - radius;
  const h = 0.45 * radius;
  return {
    arc: `M ${x + radius} ${y} A ${radius} ${radius} 0 1 1 ${x} ${top}`,
    head: `M ${x + h} ${top} L ${x - 0.4 * h} ${top - 0.75 * h} L ${x - 0.4 * h} ${top + 0.75 * h} Z`,
  };
}

/** The least size of the drawing's words, in CSS pixels, however small the sheet is laid. */
export const LEAST_TEXT = 11;

/**
 * The least size of the drawing's words in its units, where a CSS pixel holds so many of them:
 * the least size in pixels, but no more than half a cell, the room a name has in its margin and a
 * cell's name in its cell.
 */
export function leastText(unitsPerPx: number): number {
  return Math.min(LEAST_TEXT * unitsPerPx, UNIT / 2);
}

/** The badge in a cell's corner that holds the count of layers there, and its text's centre. */
export function badge(row: number, col: number): { readonly rect: Rect; readonly centre: Point } {
  const { x, y } = cellRect(row, col);
  const rect = { x: x + 0.52 * UNIT, y: y + 0.06 * UNIT, width: 0.42 * UNIT, height: 0.3 * UNIT };
  return { rect, centre: { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 } };
}

/**
 * How many of the drawing's units a CSS pixel holds where a view is laid in an element's box, the
 * whole view seen: what a size in pixels is in the drawing's units. Undefined while the box is
 * empty.
 */
export function unitsPerPixel(view: Rect, client: Rect): number | undefined {
  const scale = Math.min(client.width / view.width, client.height / view.height);
  return scale > 0 && Number.isFinite(scale) ? 1 / scale : undefined;
}

/** Where a line lies across the sheet, in the drawing's units: x for a vertical line, y for a horizontal one. */
export function linePosition(line: GridLine): number {
  return line.k * UNIT;
}

// The scale and offset of a viewBox laid in an element's box, as SVG's preserveAspectRatio
// "xMidYMid meet" lays it: the whole viewBox seen, centred.
function laid(
  view: Rect,
  client: Rect,
): { readonly scale: number; readonly x: number; readonly y: number } {
  const scale = Math.min(client.width / view.width, client.height / view.height);
  return {
    scale,
    x: client.x + (client.width - view.width * scale) / 2 - view.x * scale,
    y: client.y + (client.height - view.height * scale) / 2 - view.y * scale,
  };
}

/** A rectangle of the drawing in CSS pixels, the viewBox laid in the element's box. */
export function toClient(rect: Rect, view: Rect, client: Rect): Rect {
  const { scale, x, y } = laid(view, client);
  return {
    x: x + rect.x * scale,
    y: y + rect.y * scale,
    width: rect.width * scale,
    height: rect.height * scale,
  };
}

/** A point in CSS pixels in the drawing's units, the viewBox laid in the element's box. */
export function toDrawing(point: Point, view: Rect, client: Rect): Point {
  const { scale, x, y } = laid(view, client);
  return { x: (point.x - x) / scale, y: (point.y - y) / scale };
}

/**
 * What the camera frames to show the rectangles: their union with a margin of half a cell, no
 * smaller than three cells, widened to the whole drawing's proportions so that the widget keeps
 * its size; the whole drawing where there are none.
 */
export function framing(rects: readonly Rect[], all: Rect): Rect {
  if (rects.length === 0) return all;
  const x0 = Math.min(...rects.map((r) => r.x)) - UNIT / 2;
  const y0 = Math.min(...rects.map((r) => r.y)) - UNIT / 2;
  const x1 = Math.max(...rects.map((r) => r.x + r.width)) + UNIT / 2;
  const y1 = Math.max(...rects.map((r) => r.y + r.height)) + UNIT / 2;
  const ratio = all.width / all.height;
  let width = Math.max(x1 - x0, 3 * UNIT);
  let height = Math.max(y1 - y0, 3 * UNIT);
  if (width / height < ratio) width = height * ratio;
  else height = width / ratio;
  if (width >= all.width) return all;
  return { x: (x0 + x1 - width) / 2, y: (y0 + y1 - height) / 2, width, height };
}

/** The rectangle part of the way from one to the other, t from 0 to 1. */
export function between(from: Rect, to: Rect, t: number): Rect {
  const at = (a: number, b: number) => a + (b - a) * t;
  return {
    x: at(from.x, to.x),
    y: at(from.y, to.y),
    width: at(from.width, to.width),
    height: at(from.height, to.height),
  };
}
