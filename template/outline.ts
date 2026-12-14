// What the protocol asks of a part's outline beyond its schema, which a runner holds every message
// to: each polygon within the part's box, its sides crossing none of the others, of an area above
// 0, and overlapping none of the others.
// Polygons may share a side or a corner — the faces in sight of a cube meet along their edges —,
// so two overlap only where their insides share an area. It imports nothing that needs Node, since
// the host's page carries it.

import type { Box, Point } from "../shell/messages.ts";

// A part's coordinates are CSS pixels a drawing computes in floating point: an area or a shared
// stretch below this is the arithmetic's, not the kind's. A corner is held within its box with no
// slack, as the platform's host compares them, which refuses a widget whose corner lies out of its
// box by the rounding alone.
const EPSILON = 1e-6;

const area = (polygon: readonly Point[]): number => {
  let twice = 0;
  for (const [i, a] of polygon.entries()) {
    const b = polygon[(i + 1) % polygon.length] as Point;
    twice += a.x * b.y - b.x * a.y;
  }
  return Math.abs(twice) / 2;
};

const within = (box: Box, { x, y }: Point): boolean =>
  x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;

const sides = (polygon: readonly Point[]): (readonly [Point, Point])[] =>
  polygon.map((a, i) => [a, polygon[(i + 1) % polygon.length] as Point] as const);

// The abscissa where two sides cross, where they cross at one point.
const crossing = ([a, b]: readonly [Point, Point], [c, d]: readonly [Point, Point]) => {
  const denominator = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x);
  if (denominator === 0) return undefined;
  const t = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / denominator;
  const u = ((c.x - a.x) * (b.y - a.y) - (c.y - a.y) * (b.x - a.x)) / denominator;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? a.x + t * (b.x - a.x) : undefined;
};

// The stretches of the upright line at x that lie inside the polygon, by the even-odd rule: the
// heights where its sides cross the line, sorted and taken in pairs.
const inside = (polygon: readonly Point[], x: number): [number, number][] => {
  const heights = sides(polygon)
    .filter(([a, b]) => a.x < x !== b.x < x)
    .map(([a, b]) => a.y + ((x - a.x) / (b.x - a.x)) * (b.y - a.y))
    .sort((p, q) => p - q);
  const stretches: [number, number][] = [];
  for (let i = 0; i + 1 < heights.length; i += 2) {
    stretches.push([heights[i] as number, heights[i + 1] as number]);
  }
  return stretches;
};

/**
 * Whether the insides of two polygons share an area. Between two neighbouring abscissas of their
 * corners and of the points where their sides cross, no side begins, ends or crosses another, so
 * the line through the middle of each such strip meets both as the whole strip does: their insides
 * share an area exactly where, on one of those lines, a stretch of one overlaps one of the other.
 */
export function overlap(p: readonly Point[], q: readonly Point[]): boolean {
  const xs = [...p, ...q].map(({ x }) => x);
  for (const s of sides(p)) {
    for (const t of sides(q)) {
      const x = crossing(s, t);
      if (x !== undefined) xs.push(x);
    }
  }
  const sorted = [...new Set(xs)].sort((a, b) => a - b);
  for (let i = 0; i + 1 < sorted.length; i += 1) {
    const x = ((sorted[i] as number) + (sorted[i + 1] as number)) / 2;
    const of = inside(q, x);
    for (const [top, bottom] of inside(p, x)) {
      if (of.some(([t, b]) => Math.min(bottom, b) - Math.max(top, t) > EPSILON)) return true;
    }
  }
  return false;
}

// Whether two sides of a polygon that do not follow one another meet, as the protocol's polygon
// forbids: the reading of an area and of an overlap holds for a simple polygon alone.
const crossesItself = (polygon: readonly Point[]): boolean => {
  const all = sides(polygon);
  return all.some((s, k) =>
    all.some(
      (u, l) => l > k + 1 && !(k === 0 && l === all.length - 1) && crossing(s, u) !== undefined,
    ),
  );
};

/** What breaks the protocol in a part's outline beyond its schema; nothing where it keeps it. */
export function outlineProblems(
  id: string,
  box: Box,
  outline: readonly (readonly Point[])[],
): string[] {
  const problems: string[] = [];
  for (const [i, polygon] of outline.entries()) {
    if (!polygon.every((corner) => within(box, corner))) {
      problems.push(`part ${id}: polygon ${i} of its outline leaves its box`);
    }
    if (crossesItself(polygon)) {
      problems.push(`part ${id}: polygon ${i} of its outline crosses itself`);
    }
    if (area(polygon) <= EPSILON)
      problems.push(`part ${id}: polygon ${i} of its outline has no area`);
    for (const [j, other] of outline.entries()) {
      if (j > i && overlap(polygon, other)) {
        problems.push(`part ${id}: polygons ${i} and ${j} of its outline overlap`);
      }
    }
  }
  return problems;
}
