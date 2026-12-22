// What of a leaf of a pile is in sight under the leaves lying on it, worked out with no DOM: the
// convex polygon of its shape less the polygons over it, by its own edges and those that cross it —
// a leaf nothing covers is its own shape. Where a leaf lies whole on the middle of another, a ring
// runs round both edges, and the part's outline, whose polygons have no hole, is cut in two across
// the hole. Also where a label may stand on it.
import type { Box, Point } from "../frame.js";

/** A length under this, in CSS px, is the arithmetic's; a step off an edge that tells its sides. */
const NEAR = 1e-6;
const ASIDE = 0.01;

/** How near two ends of edges are one corner, in CSS px: a crossing reckoned from each edge. */
const JOIN = 0.05;

/** The most polygons the widget protocol lets an outline have, and the most corners of each. */
const POLYGONS = 16;
const CORNERS = 32;

/** The signs of a point against each edge of a convex polygon, by which side of it it lies. */
function sides(polygon: readonly Point[], p: Point): readonly number[] {
  return polygon.map((a, i) => {
    const b = polygon[(i + 1) % polygon.length] as Point;
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
  });
}

/** Whether a point lies in a convex polygon, on its edge too. */
export function inShape(polygon: readonly Point[], p: Point): boolean {
  const s = sides(polygon, p);
  return s.every((v) => v >= -1e-9) || s.every((v) => v <= 1e-9);
}

/** Whether a point lies inside a convex polygon, off its edge. */
const withinShape = (polygon: readonly Point[], p: Point): boolean => {
  const s = sides(polygon, p);
  return s.every((v) => v > 1e-9) || s.every((v) => v < -1e-9);
};

type Segment = readonly [Point, Point];

const edges = (polygon: readonly Point[]): readonly Segment[] =>
  polygon.map((a, i) => [a, polygon[(i + 1) % polygon.length] as Point] as const);

/** An edge parted wherever an edge of the others crosses it or, along it, begins or ends. */
function parted([a, b]: Segment, others: readonly (readonly Point[])[]): readonly Segment[] {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const long = Math.hypot(dx, dy);
  const at = [0, 1];
  for (const [c, d] of others.flatMap(edges)) {
    const [ex, ey] = [d.x - c.x, d.y - c.y];
    const across = dx * ey - dy * ex;
    if (Math.abs(across) > NEAR) {
      const u = ((c.x - a.x) * dy - (c.y - a.y) * dx) / across;
      if (u >= -NEAR && u <= 1 + NEAR) at.push(((c.x - a.x) * ey - (c.y - a.y) * ex) / across);
    } else if (Math.abs((c.x - a.x) * dy - (c.y - a.y) * dx) / long < NEAR) {
      for (const p of [c, d]) at.push(((p.x - a.x) * dx + (p.y - a.y) * dy) / (long * long));
    }
  }
  const ends = at.filter((t) => t >= 0 && t <= 1).sort((p, q) => p - q);
  const point = (t: number): Point => ({ x: a.x + t * dx, y: a.y + t * dy });
  return ends.flatMap((t, i): Segment[] => {
    const next = ends[i + 1];
    return next === undefined || (next - t) * long < ASIDE ? [] : [[point(t), point(next)]];
  });
}

/** The points beside a segment's middle, at its right, where a polygon laid clockwise lies, and its left. */
function beside([a, b]: Segment): { readonly right: Point; readonly left: Point } {
  const long = Math.hypot(b.x - a.x, b.y - a.y);
  const [nx, ny] = [(-(b.y - a.y) / long) * ASIDE, ((b.x - a.x) / long) * ASIDE];
  const [x, y] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
  return { right: { x: x + nx, y: y + ny }, left: { x: x - nx, y: y - ny } };
}

/** The area of a polygon, above 0 where it runs clockwise on the screen. */
const area = (polygon: readonly Point[]): number =>
  edges(polygon).reduce((sum, [a, b]) => sum + a.x * b.y - b.x * a.y, 0) / 2;

/** A polygon with no corner on the straight line between its neighbours. */
const cornersOf = (polygon: readonly Point[]): readonly Point[] =>
  polygon.filter((b, i) => {
    const a = polygon[(i + polygon.length - 1) % polygon.length] as Point;
    const c = polygon[(i + 1) % polygon.length] as Point;
    const off = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    return Math.abs(off) > ASIDE * Math.hypot(c.x - a.x, c.y - a.y);
  });

/** A polygon of no more corners than an outline's may have: the flattest go first. */
function thinned(polygon: readonly Point[]): readonly Point[] {
  const left = [...polygon];
  const flat = (i: number): number =>
    Math.abs(area([left.at(i - 1), left[i], left[(i + 1) % left.length]] as Point[]));
  while (left.length > CORNERS) {
    const [least] = left.map((_, i) => i).sort((i, j) => flat(i) - flat(j));
    left.splice(least as number, 1);
  }
  return left;
}

/** An edge by its ends' places among the corners. */
type Joined = readonly [number, number];

/**
 * The segments by their corners, each corner the one point all the ends near it are taken for, so
 * that a crossing two edges reckon apart is one; no segment twice, nor one that goes nowhere.
 */
function joined(all: readonly Segment[]): { corners: readonly Point[]; joins: readonly Joined[] } {
  const corners: Point[] = [];
  const at = (p: Point): number => {
    const known = corners.findIndex((q) => Math.hypot(p.x - q.x, p.y - q.y) < JOIN);
    return known === -1 ? corners.push(p) - 1 : known;
  };
  const joins = new Map<string, Joined>();
  for (const [a, b] of all) {
    const join = [at(a), at(b)] as const;
    if (join[0] !== join[1]) joins.set(join.join(" "), join);
  }
  return { corners, joins: [...joins.values()] };
}

/** How far a way that comes along a segment turns to go on along another, clockwise the most. */
function turn([a, b]: Segment, [, c]: Segment): number {
  const [dx, dy, ex, ey] = [b.x - a.x, b.y - a.y, c.x - b.x, c.y - b.y];
  return Math.atan2(dx * ey - dy * ex, dx * ex + dy * ey);
}

/** The segments joined end to start into loops, one that leads nowhere left out. */
function loops(all: readonly Segment[]): readonly (readonly Point[])[] {
  const { corners, joins } = joined(all);
  const segment = ([a, b]: Joined): Segment => [corners[a] as Point, corners[b] as Point];
  const left = new Set(joins);
  const found: Point[][] = [];
  for (const first of joins) {
    if (!left.delete(first)) continue;
    const loop = [first];
    let last: Joined | undefined = first;
    while (last !== undefined && last[1] !== first[0]) {
      const from: Joined = last;
      // Two pieces that meet in a corner part there: the way keeps to the piece at its right.
      last = [...left]
        .filter(([start]) => start === from[1])
        .sort((p, q) => turn(segment(from), segment(q)) - turn(segment(from), segment(p)))[0];
      if (last !== undefined) {
        left.delete(last);
        loop.push(last);
      }
    }
    if (last !== undefined) found.push(loop.map((join) => segment(join)[0]));
  }
  return found;
}

/**
 * The edges of what of a shape is in sight under the shapes lying on it, as loops: round each piece
 * clockwise, and round each hole the other way; none where they hide it whole. They are the parts of
 * its own edge no shape over it hides, and those of their edges that cross it. The shapes are convex
 * and run clockwise.
 */
export function edgesInSight(
  shape: readonly Point[],
  over: readonly (readonly Point[])[],
): readonly (readonly Point[])[] {
  const own = edges(shape)
    .flatMap((edge) => parted(edge, over))
    .filter((s) => !over.some((o) => withinShape(o, beside(s).right)));
  const theirs = over.flatMap((o, i) => {
    const others = over.filter((_, j) => j !== i);
    return edges(o)
      .flatMap((edge) => parted(edge, [shape, ...others]))
      .filter((s) => {
        const { left } = beside(s);
        return withinShape(shape, left) && !others.some((other) => withinShape(other, left));
      })
      .map(([a, b]): Segment => [b, a]);
  });
  return loops([...own, ...theirs])
    .filter((loop) => Math.abs(area(loop)) > 1)
    .map(cornersOf);
}

/** The part of a convex polygon at one side of the upright line at an x: 1 its right, −1 its left. */
function half(shape: readonly Point[], x: number, side: 1 | -1): readonly Point[] {
  const off = (p: Point): number => side * (p.x - x);
  return edges(shape).flatMap(([a, b]) => {
    const [p, q] = [off(a), off(b)];
    const crossed = p * q < 0 ? [{ x, y: a.y + ((b.y - a.y) * p) / (p - q) }] : [];
    return p >= 0 ? [a, ...crossed] : crossed;
  });
}

/** What of a shape is in sight as polygons with no hole, cut in two across the first hole. */
function pieces(
  shape: readonly Point[],
  over: readonly (readonly Point[])[],
): readonly (readonly Point[])[] {
  const found = edgesInSight(shape, over);
  const hole = found.find((loop) => area(loop) < 0);
  if (hole === undefined) return found;
  const xs = hole.map((p) => p.x);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2;
  return [...pieces(half(shape, x, -1), over), ...pieces(half(shape, x, 1), over)];
}

/**
 * What of a leaf's shape is in sight under the shapes lying on it, as polygons within its box that
 * overlap nowhere: none where they hide it whole, and the largest where they are more than an
 * outline may have.
 */
export function inSight(
  shape: readonly Point[],
  box: Box,
  over: readonly (readonly Point[])[],
): readonly (readonly Point[])[] {
  const clamp = (p: Point): Point => ({
    x: Math.min(box.x + box.width, Math.max(box.x, p.x)),
    y: Math.min(box.y + box.height, Math.max(box.y, p.y)),
  });
  const all = pieces(shape, over).map((polygon) => thinned(polygon).map(clamp));
  return all.length <= POLYGONS
    ? all
    : [...all].sort((a, b) => area(b) - area(a)).slice(0, POLYGONS);
}

/** The step of the points tried for a label, in CSS px. */
const TRY = 3;

/** How far a point lies from a segment. */
function away(p: Point, [a, b]: Segment): number {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy);
  const on = Math.min(1, Math.max(0, t));
  return Math.hypot(p.x - a.x - on * dx, p.y - a.y - on * dy);
}

/**
 * The point of what is in sight the farthest from its edges, where a label stands clear of the
 * leaves over it: one of a grid's in the largest of its polygons.
 */
export function clearest(polygons: readonly (readonly Point[])[]): Point | undefined {
  const [largest] = [...polygons].sort((a, b) => area(b) - area(a));
  if (largest === undefined) return undefined;
  const sidesOf = edges(largest);
  // A line to a point's right crosses the edge of a polygon it lies in an odd number of times.
  const inside = (p: Point): boolean =>
    sidesOf.filter(
      ([a, b]) => a.y > p.y !== b.y > p.y && p.x < a.x + ((p.y - a.y) * (b.x - a.x)) / (b.y - a.y),
    ).length %
      2 ===
    1;
  const [xs, ys] = [largest.map((p) => p.x), largest.map((p) => p.y)];
  let best: { readonly point: Point; readonly off: number } | undefined;
  for (let x = Math.min(...xs) + TRY / 2; x < Math.max(...xs); x += TRY) {
    for (let y = Math.min(...ys) + TRY / 2; y < Math.max(...ys); y += TRY) {
      const point = { x, y };
      const off = Math.min(...sidesOf.map((side) => away(point, side)));
      if (inside(point) && (best === undefined || off > best.off)) best = { point, off };
    }
  }
  return best?.point ?? largest[0];
}
