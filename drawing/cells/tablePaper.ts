// Folded paper's layers on the canvas, worked out apart from the document: the count of layers on a
// cell in a badge in its far right corner, never under the words' least size, a badge that would lie
// over one laid before it left out.
import { type Area, centre, type Vec3 } from "./table.js";
import { type Item, type Lay, leastSize, wordMatrix } from "./tableItems.js";

/** The size of the count of layers in its badge, in a hundredth of a cell. */
const LAYERS = 25;

/**
 * The badge in a cell's far right corner that holds the count of layers there, lying on the
 * plane, wide and tall enough for its text at the size given, in a hundredth of a cell, and its
 * text's centre. Its corners are round.
 */
export function badgeOutline(
  rows: number,
  cols: number,
  index: number,
  text: string,
  size: number,
): { readonly outline: Vec3[]; readonly at: Vec3 } {
  const [x, y] = centre(rows, cols, index);
  const height = Math.max(0.3, (1.3 * size) / 100);
  const width = Math.max(0.42, (0.62 * size * text.length) / 100 + 0.1);
  const right = x + 0.44;
  const far = y + 0.44;
  const r = height / 2;
  const left = right - width;
  const near = far - height;
  const outline: Vec3[] = [];
  for (let i = 0; i <= 8; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 8;
    outline.push([right - r + r * Math.cos(a), near + r + r * Math.sin(a), 0]);
  }
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 8;
    outline.push([left + r + r * Math.cos(a), near + r + r * Math.sin(a), 0]);
  }
  return { outline, at: [(left + right) / 2, near + r, 0] };
}

/** The rectangle of the plane that points of it lie in. */
function boxOf(points: readonly Vec3[]): Area {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return { x: [Math.min(...xs), Math.max(...xs)], y: [Math.min(...ys), Math.max(...ys)] };
}

/** Whether two rectangles of the plane share more than an edge. */
function overlaps(a: Area, b: Area): boolean {
  return a.x[0] < b.x[1] && b.x[0] < a.x[1] && a.y[0] < b.y[1] && b.y[0] < a.y[1];
}

/** The count of layers a badge shows, unlike any number a cell carries. */
export function layersText(layers: number): string {
  return `×${layers}`;
}

/**
 * The badges of layers, laid cell by cell and drawn once every cell is, so that no cell after covers
 * one that grows past its own cell to keep its words' least size; one that would lie over a badge
 * laid before it, on cells too small to hold it, is left out, as the names of rows and columns thin
 * out.
 */
export function badges(lay: Lay): {
  readonly items: readonly Item[];
  add(index: number, layers: number): void;
} {
  const { rows, cols, camera, dpr } = lay;
  const items: Item[] = [];
  const laid: Area[] = [];
  return {
    items,
    add(index, layers) {
      const text = layersText(layers);
      const first = badgeOutline(rows, cols, index, text, LAYERS);
      const least = Math.max(LAYERS, leastSize(wordMatrix(camera, first.at), dpr));
      const badge = badgeOutline(rows, cols, index, text, least);
      const box = boxOf(badge.outline);
      if (!laid.some((other) => overlaps(box, other))) {
        laid.push(box);
        items.push(lay.fill(badge.outline, { token: "badge" }));
        items.push(
          lay.word(text, wordMatrix(camera, badge.at), least, "700", { token: "badge-ink" }),
        );
      }
    },
  };
}
