// The pieces on the canvas, worked out apart from the document: where each stands on its cell, its
// disc with its glyph — the counter a ring round its cell's number, the path's end a hollow disc —,
// the one chosen ringed, one dragged where the finger has it, and one going to its cell, the counter
// counting its way along the reading order.
import type { Picture } from "./picture.js";
import { centre, type Vec3 } from "./table.js";
import { circle, type Lay } from "./tableItems.js";
import { COUNT_LONGEST, COUNT_STEP, countedAt } from "./tableNumbers.js";
import { PATH, PATH_END, PATH_HOLLOW } from "./tablePath.js";

/** A piece as the canvas shows it: its glyph's name, its centre on the plane and its diameter in cells. */
export interface TablePiece {
  readonly name: string;
  readonly at: Vec3;
  readonly size: number;
  /** The learner has chosen it: the next cell tapped is where it goes. */
  readonly selected: boolean;
}

/** The pieces drawn as a ring round their cell's number, so that the number reads through them. */
const RINGED: ReadonlySet<string> = new Set(["counter"]);

/** Whether a piece is drawn as a ring round its cell's number: the counter of a table. */
export function ringed(name: string): boolean {
  return RINGED.has(name);
}

/** The width of a ringed piece's band, in cells. */
const RING = 0.12;

// A shape of a glyph, in a square of side 1 about its centre, y down as the glyphs were drawn: an
// outline of lines and cubic curves, or a circle.
type Segment =
  | readonly [number, number]
  | readonly [number, number, number, number, number, number];
type Shape =
  | { readonly from: readonly [number, number]; readonly path: readonly Segment[] }
  | { readonly circle: readonly [number, number, number] };

// The pictograms of the pieces.
const GLYPHS: Readonly<Record<string, readonly Shape[]>> = {
  knight: [
    {
      from: [-0.17, 0.3],
      path: [
        [0.2, 0.3],
        [0.2, 0.18],
        [0.2, 0.02, 0.1, -0.06, 0.12, -0.2],
        [0.02, -0.3],
        [-0.06, -0.22],
        [-0.22, -0.06],
        [-0.18, 0.02],
        [-0.04, -0.04],
        [-0.12, 0.08, -0.17, 0.18, -0.17, 0.3],
      ],
    },
  ],
  bishop: [
    {
      from: [-0.18, 0.3],
      path: [
        [0.18, 0.3],
        [0.12, 0.18],
        [0.2, 0.06, 0.14, -0.12, 0, -0.22],
        [-0.14, -0.12, -0.2, 0.06, -0.12, 0.18],
      ],
    },
    { circle: [0, -0.26, 0.06] },
  ],
  step: [{ circle: [0, 0, 0.2] }],
};

/**
 * A piece's glyph as outlines of points in its square, y down, each curve cut into eight lines;
 * the plain piece's glyph for a name it lacks.
 */
export function glyph(name: string): readonly (readonly (readonly [number, number])[])[] {
  const shapes = GLYPHS[name] ?? (GLYPHS.step as readonly Shape[]);
  return shapes.map((shape) => {
    if ("circle" in shape) {
      const [cx, cy, r] = shape.circle;
      return circle([cx, cy, 0], r, 20).map((p) => [p[0], p[1]] as const);
    }
    const points: (readonly [number, number])[] = [shape.from];
    let [x0, y0] = shape.from;
    for (const segment of shape.path) {
      if (segment.length === 2) {
        points.push(segment);
        [x0, y0] = segment;
        continue;
      }
      const [x1, y1, x2, y2, x3, y3] = segment;
      for (let i = 1; i <= 8; i++) {
        const t = i / 8;
        const u = 1 - t;
        points.push([
          u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
          u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
        ]);
      }
      [x0, y0] = [x3, y3];
    }
    return points;
  });
}

/** A glyph laid on the plane about a point, its square size cells across. */
export function glyphOn(name: string, at: Vec3, size: number): Vec3[][] {
  return glyph(name).map((outline) =>
    outline.map(([x, y]): Vec3 => [at[0] + x * size, at[1] - y * size, at[2]]),
  );
}

/**
 * The pieces as discs with their glyphs, lying on the paper: the counter a ring round its cell's
 * number, the path's end a hollow disc, the one chosen ringed.
 */
export function layPieces(lay: Lay, pieces: readonly TablePiece[]): void {
  const { items, fill, stroke } = lay;
  for (const piece of pieces) {
    const disc = circle(piece.at, piece.size / 2);
    if (ringed(piece.name)) {
      // A band whose inner edge runs back the other way, so that the fill leaves the middle open.
      const inner = circle(piece.at, Math.max(0, piece.size / 2 - RING));
      const back = [inner[0] as Vec3, ...inner.slice(1).reverse(), inner[0] as Vec3];
      items.push(fill([...disc, disc[0] as Vec3, ...back], { token: "piece" }));
      items.push(
        piece.selected
          ? stroke(disc, { token: "amber" }, 3)
          : stroke(disc, { token: "surface" }, 1.5),
      );
      continue;
    }
    items.push(fill(disc, { token: "piece" }));
    items.push(
      piece.selected
        ? stroke(disc, { token: "amber" }, 3)
        : stroke(disc, { token: "surface" }, 1.5),
    );
    if (piece.name === PATH) {
      items.push(fill(circle(piece.at, PATH_HOLLOW), { token: "paper" }));
      continue;
    }
    for (const outline of glyphOn(piece.name, piece.at, piece.size)) {
      items.push(fill(outline, { token: "piece-glyph" }));
    }
  }
}

/** How long a piece takes to go to its cell, in milliseconds. */
export const SLIDE = 280;

// Slow at both ends.
function ease(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
}

/** How long a piece takes to go from a cell to another, in milliseconds. */
export function slideTime(counts: boolean, from: number, to: number): number {
  if (!counts) return SLIDE;
  return Math.min(COUNT_LONGEST, SLIDE + COUNT_STEP * Math.max(0, Math.abs(to - from) - 1));
}

/**
 * Where each piece on a cell stands, on the plane: alone in the cell's middle, its disc 0.72 of
 * a cell across, the counter's ring 0.9 round the cell's number, the path's end smaller, so that
 * the line reads into it, or two to a cell side by side, half a cell across at most, the first to
 * the far left.
 */
export function pieceSpots(picture: Picture): ReadonlyMap<string, TablePiece> {
  const spots = new Map<string, TablePiece>();
  for (const piece of picture.pieces) {
    if (piece.cell === undefined) continue;
    const here = picture.pieces.filter((p) => p.cell === piece.cell);
    const shift = here.length > 1 ? (here.indexOf(piece) % 2 === 0 ? -0.22 : 0.22) : 0;
    const [x, y] = centre(picture.rows, picture.cols, piece.cell);
    const alone = ringed(piece.name) ? 0.9 : piece.name === PATH ? PATH_END : 0.72;
    spots.set(piece.name, {
      name: piece.name,
      at: [x + shift, y - shift, 0],
      size: here.length > 1 ? Math.min(0.5, alone) : alone,
      selected: false,
    });
  }
  return spots;
}

/**
 * A piece going to its cell: from where it was, or where the learner let a dragged one go, since a
 * time, for so long; the counter counting its way, the cells it goes from and to, unless it was
 * dragged there.
 */
export interface Slide {
  readonly name: string;
  readonly from: Vec3;
  readonly began: number;
  readonly time: number;
  readonly counts?: { readonly from: number; readonly to: number };
}

/**
 * The pieces as they stand at a time: the one chosen ringed, one a drag lifted where the pointer is
 * on the plane, one sliding to its cell on its way.
 */
export function piecesAt(
  picture: Picture,
  pressed: { readonly lifted: boolean; readonly piece?: string; readonly to: Vec3 } | undefined,
  slide: Slide | undefined,
  selected: string | undefined,
  now: number,
): TablePiece[] {
  return [...pieceSpots(picture).values()].map((spot) => {
    let at = spot.at;
    if (pressed?.lifted === true && pressed.piece === spot.name && spot.name !== PATH) {
      at = pressed.to;
    } else if (slide?.counts !== undefined && slide.name === spot.name) {
      const { rows, cols } = picture;
      const { from, to } = slide.counts;
      const t = ease((now - slide.began) / slide.time);
      // Its spot's place off the cell's middle, where it shares the cell, kept on the way.
      const [cx, cy] = centre(rows, cols, to);
      const [x, y] = countedAt(rows, cols, from, to, t);
      at = [x + at[0] - cx, y + at[1] - cy, 0];
    } else if (slide?.name === spot.name) {
      const k = 1 - ease((now - slide.began) / slide.time);
      at = [at[0] + (slide.from[0] - at[0]) * k, at[1] + (slide.from[1] - at[1]) * k, 0];
    }
    return { ...spot, at, selected: spot.name === selected };
  });
}
