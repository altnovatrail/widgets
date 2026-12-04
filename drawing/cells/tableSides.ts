// What lies on the sides and nodes of the grid on the canvas, worked out apart from the document:
// walls, bands on the paper kept within the sheet; cuts, slits through it edged as the sheet's own
// edge is; the marks of sides and nodes in their colours, with their numbers; and the side a tap
// names where the scene cuts.
import type { Mark } from "../../kinds/cells/sheet.js";
import type { GridNode, Side as GridSide } from "../../kinds/cells/side.js";
import type { Toward } from "./gesture.js";
import type { Marked, Wall } from "./picture.js";
import { add, centre, mul, type Vec3 } from "./table.js";
import { bandOutline, circle, IN_CELL, type Lay, lyingSize, wordMatrix } from "./tableItems.js";
import { DIGIT } from "./tableNumbers.js";

/** The width of a wall, in cells. */
export const WALL = 0.125;

/**
 * A wall's outline on the plane, between two cells side by side — below the cell at row, col, or
 * to its right —: a band of the wall's width with round ends, an end at the sheet's border drawn in
 * by half the width, so that the wall keeps to the sheet; an end inside the sheet stays where it
 * is, its round end joining the next wall.
 */
export function wallOutline(wall: Wall, rows: number, cols: number): Vec3[] {
  const r = WALL / 2;
  const along = wall.below ? cols : rows;
  const at = wall.below ? wall.col : wall.row;
  const a = at + (at === 0 ? r : 0);
  const b = at + 1 - (at + 1 === along ? r : 0);
  // The wall in its own frame, s along it from its first cell, t across it; then on the plane.
  const on = (s: number, t: number): Vec3 =>
    wall.below
      ? [s - cols / 2, rows / 2 - (wall.row + 1) + t, 0]
      : [wall.col + 1 - cols / 2 + t, rows / 2 - s, 0];
  const points: Vec3[] = [];
  for (let i = 0; i <= 8; i++) {
    const angle = Math.PI / 2 + (i * Math.PI) / 8;
    points.push(on(a + r * Math.cos(angle), r * Math.sin(angle)));
  }
  for (let i = 0; i <= 8; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 8;
    points.push(on(b + r * Math.cos(angle), r * Math.sin(angle)));
  }
  return points;
}

/**
 * The look of cuts and of the marks of nodes and sides, in cells: a cut's slit, narrower than a
 * wall, so that the two read apart; a side's mark, a band along the middle of its side; a node's
 * mark, a disc; and a mark's disc that holds its number, on a node or a side's middle.
 */
export const CUT = 0.1;
export const SIDE_MARK = 0.64;
const SIDE_BAND = 0.14;
export const NODE_MARK = 0.26;
export const MARK_DISC = 0.4;

/** A side's ends on the plane: a vertical one's from its top, a horizontal one's from its left. */
export function sideLine(rows: number, cols: number, side: GridSide): readonly [Vec3, Vec3] {
  if (side.vertical) {
    const x = side.k - cols / 2;
    return [
      [x, rows / 2 - side.at, 0],
      [x, rows / 2 - side.at - 1, 0],
    ];
  }
  const y = rows / 2 - side.k;
  return [
    [side.at - cols / 2, y, 0],
    [side.at + 1 - cols / 2, y, 0],
  ];
}

/** A node's point on the plane. */
export function nodePoint(rows: number, cols: number, node: GridNode): Vec3 {
  return [node.v - cols / 2, rows / 2 - node.h, 0];
}

// A slit in its side's own frame: s along the side from its first end, t across it, on the plane;
// each end run on by half the slit's width where it lies inside the sheet, so that cuts meeting at
// a node join with no notch, and kept flush with the sheet's border where it reaches it.
function slitFrame(rows: number, cols: number, side: GridSide) {
  const [a, b] = sideLine(rows, cols, side);
  const r = CUT / 2;
  const across = side.vertical ? rows : cols;
  const inner = [side.at > 0, side.at + 1 < across] as const;
  const s0 = inner[0] ? -r : 0;
  const s1 = 1 + (inner[1] ? r : 0);
  const on = (s: number, t: number): Vec3 =>
    side.vertical ? [a[0] + t, a[1] - s, 0] : [a[0] + s, b[1] + t, 0];
  return { r, inner, s0, s1, on };
}

/** A cut's slit on the plane: a rectangle of the slit's width along its side. */
export function slitOutline(rows: number, cols: number, side: GridSide): Vec3[] {
  const { r, s0, s1, on } = slitFrame(rows, cols, side);
  return [on(s0, -r), on(s1, -r), on(s1, r), on(s0, r)];
}

/**
 * A slit's edges, as lines of the plane: its two long sides, joined across an end inside the sheet
 * and left open at the sheet's border, where the paper's own edge runs.
 */
export function slitEdges(rows: number, cols: number, side: GridSide): Vec3[][] {
  const { r, inner, s0, s1, on } = slitFrame(rows, cols, side);
  if (inner[0] && inner[1]) return [[on(s0, -r), on(s1, -r), on(s1, r), on(s0, r), on(s0, -r)]];
  if (inner[1]) return [[on(s0, -r), on(s1, -r), on(s1, r), on(s0, r)]];
  if (inner[0]) return [[on(s1, -r), on(s0, -r), on(s0, r), on(s1, r)]];
  return [
    [on(s0, -r), on(s1, -r)],
    [on(s0, r), on(s1, r)],
  ];
}

/**
 * The walls, the cuts' slits and the marks of sides and nodes, in that order. A cut is a gap through
 * the paper to the table, edged as the sheet's own edge is, where a wall is a band on it with no
 * edge. Every slit's edge goes before any slit's gap, so that where cuts meet the gaps join, and the
 * edge closes only round a cut's free end; the gap covers half of it. A cut or a mark beside a cell
 * the flap lifts is left out while the flap turns.
 */
export function laySides(
  lay: Lay,
  sheet: {
    readonly walls?: readonly Wall[];
    readonly cuts?: readonly GridSide[];
    readonly nodeMarks?: readonly Marked<GridNode>[];
    readonly sideMarks?: readonly Marked<GridSide>[];
  },
): void {
  const { rows, cols, camera, dpr, items, fill, stroke, word, lifted } = lay;
  for (const wall of sheet.walls ?? [])
    items.push(fill(wallOutline(wall, rows, cols), { token: "wall" }));
  const besideSide = (side: GridSide) =>
    lifted(
      side.vertical
        ? [
            [side.at, side.k - 1],
            [side.at, side.k],
          ]
        : [
            [side.k - 1, side.at],
            [side.k, side.at],
          ],
    );
  const cuts = (sheet.cuts ?? []).filter((side) => !besideSide(side));
  for (const side of cuts) {
    for (const edge of slitEdges(rows, cols, side)) {
      items.push(stroke(edge, { token: "gridline", shade: 0.8 }, 2.4, undefined, false));
    }
  }
  for (const side of cuts) items.push(fill(slitOutline(rows, cols, side), { token: "stage" }));
  // A mark's disc on a node or a side's middle, in its colour, its number written in the ink that
  // reads on it, the disc grown to hold the number at the words' least size.
  const markDisc = (at: Vec3, mark: Mark, across: number) => {
    const ink = mark.color === undefined ? "paper-ink" : `on-${mark.color}`;
    let size = 0;
    let wide = across;
    const text = mark.number === undefined ? undefined : String(mark.number);
    if (text !== undefined) {
      size = lyingSize(wordMatrix(camera, at), IN_CELL, dpr);
      wide = Math.max(across, (size * Math.max(1.3, DIGIT * text.length + 0.4)) / 100);
    }
    const disc = circle(at, wide / 2);
    items.push(
      fill(disc, { token: mark.color ?? "paper" }),
      stroke(disc, { token: mark.color === undefined ? "paper-ink" : "surface" }, 1.2),
    );
    if (text !== undefined)
      items.push(word(text, wordMatrix(camera, at), size, "700", { token: ink }));
  };
  // A side's colour is a band along it; a mark of a number alone is its disc, since a dark band
  // would read as a wall.
  for (const { at: side, mark } of sheet.sideMarks ?? []) {
    if (besideSide(side)) continue;
    const [a, b] = sideLine(rows, cols, side);
    if (mark.color !== undefined) {
      const k = (1 - SIDE_MARK) / 2;
      const p: Vec3 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 0];
      const q: Vec3 = [b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k, 0];
      items.push(fill(bandOutline(p, q, SIDE_BAND), { token: mark.color }));
    }
    if (mark.number !== undefined) markDisc(mul(add(a, b), 0.5), mark, MARK_DISC);
  }
  for (const { at: node, mark } of sheet.nodeMarks ?? []) {
    const { v, h } = node;
    const around: readonly [number, number][] = [
      [h - 1, v - 1],
      [h - 1, v],
      [h, v - 1],
      [h, v],
    ];
    if (lifted(around)) continue;
    markDisc(nodePoint(rows, cols, node), mark, mark.number === undefined ? NODE_MARK : MARK_DISC);
  }
}

/** How far from a cell's middle, in cells, a tap names none of its sides: a square of 0.3 about it. */
export const MIDDLE = 0.15;

/**
 * The side of a cell a tap at a point of the plane lies nearest, where the scene cuts, of those
 * between two cells: the cell's whole square is their targets, split by nearness — by its
 * diagonals where all four lie between cells —, so that a side takes a share of both its cells
 * however small they are laid, and a cell on the border gives its outer share to its inner sides;
 * none in the middle, where the nearest is unsure, nor on a sheet of one cell.
 */
export function nearSide(rows: number, cols: number, index: number, w: Vec3): Toward | undefined {
  const [x, y] = centre(rows, cols, index);
  const [dx, dy] = [w[0] - x, w[1] - y];
  if (Math.max(Math.abs(dx), Math.abs(dy)) < MIDDLE) return undefined;
  const [row, col] = [Math.floor(index / cols), index % cols];
  const sides: readonly [Toward, boolean, number][] = [
    ["right", col + 1 < cols, 0.5 - dx],
    ["left", col > 0, 0.5 + dx],
    ["top", row > 0, 0.5 - dy],
    ["bottom", row + 1 < rows, 0.5 + dy],
  ];
  let nearest: Toward | undefined;
  let distance = Number.POSITIVE_INFINITY;
  for (const [toward, between, d] of sides) {
    if (between && d < distance) {
      nearest = toward;
      distance = d;
    }
  }
  return nearest;
}
