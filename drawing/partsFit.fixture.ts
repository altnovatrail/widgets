// The platform's host reading a widget's parts before it takes them, as `canvas` reads them in its
// widget host, `partsFit` of `src/core/widget.ts` at commit 256a7cb, copied comparison for
// comparison: each ID once, and every polygon of an outline within its part's box, of an area
// above 0 and overlapping none of the others, in floating point and with no slack. Its refusal of
// a part changed after the message's version is left out: a part on the stage carries no version.
// The test host's runner forgives an overlap or an area of less than a millionth of a pixel; the
// platform's host forgives nothing, so a drawing is held to this one too.

interface Point {
  readonly x: number;
  readonly y: number;
}

interface Part {
  readonly id: string;
  readonly box: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly outline?: readonly (readonly Point[])[];
}

/** The sign of the turn from a to b to c: above 0 left, below 0 right, 0 on one line. */
const turn = (a: Point, b: Point, c: Point): number =>
  (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

const onSegment = (p: Point, a: Point, b: Point): boolean =>
  turn(a, b, p) === 0 &&
  Math.min(a.x, b.x) <= p.x &&
  p.x <= Math.max(a.x, b.x) &&
  Math.min(a.y, b.y) <= p.y &&
  p.y <= Math.max(a.y, b.y);

const sidesOf = (polygon: readonly Point[]): [Point, Point][] =>
  polygon.map((p, i) => [p, polygon[(i + 1) % polygon.length] as Point]);

/** Whether a point lies within a polygon and not on its sides, by the even–odd rule. */
function strictlyIn(p: Point, polygon: readonly Point[]): boolean {
  let inside = false;
  for (const [a, b] of sidesOf(polygon)) {
    if (onSegment(p, a, b)) return false;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

/** A point within a polygon, off its sides: the middle of an ear. */
function interiorOf(polygon: readonly Point[]): Point | undefined {
  const n = polygon.length;
  let twice = 0;
  for (const [a, b] of sidesOf(polygon)) twice += a.x * b.y - b.x * a.y;
  for (let i = 0; i < n; i++) {
    const a = polygon[(i + n - 1) % n] as Point;
    const b = polygon[i] as Point;
    const c = polygon[(i + 1) % n] as Point;
    if (turn(a, b, c) * twice <= 0) continue;
    const middle = { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 };
    if (strictlyIn(middle, polygon)) return middle;
  }
  return undefined;
}

/** Whether two polygons overlap in more than their sides. */
function overlap(p: readonly Point[], q: readonly Point[]): boolean {
  for (const [a, b] of sidesOf(p)) {
    for (const [c, d] of sidesOf(q)) {
      if (turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0) return true;
    }
  }
  if (p.some((point) => strictlyIn(point, q)) || q.some((point) => strictlyIn(point, p))) {
    return true;
  }
  const inP = interiorOf(p);
  const inQ = interiorOf(q);
  return (inP !== undefined && strictlyIn(inP, q)) || (inQ !== undefined && strictlyIn(inQ, p));
}

function areaOf(polygon: readonly Point[]): number {
  let twice = 0;
  for (const [a, b] of sidesOf(polygon)) twice += a.x * b.y - b.x * a.y;
  return Math.abs(twice) / 2;
}

/** What the platform's host refuses in the parts, one line each; nothing where it takes them. */
export function refusedParts(parts: readonly Part[]): string[] {
  const refused: string[] = [];
  const ids = new Set<string>();
  for (const part of parts) {
    if (ids.has(part.id)) refused.push(`${part.id}: its ID twice`);
    ids.add(part.id);
    const { x, y, width, height } = part.box;
    const polygons = part.outline ?? [];
    for (const [i, polygon] of polygons.entries()) {
      const out = polygon.find(
        (p) => !(p.x >= x && p.x <= x + width && p.y >= y && p.y <= y + height),
      );
      if (out !== undefined) {
        refused.push(
          `${part.id}: polygon ${i} at ${out.x}, ${out.y} out of ${JSON.stringify(part.box)}`,
        );
      }
      if (areaOf(polygon) <= 0) refused.push(`${part.id}: polygon ${i} of no area`);
      for (let j = i + 1; j < polygons.length; j++) {
        if (overlap(polygon, polygons[j] as readonly Point[])) {
          refused.push(`${part.id}: polygons ${i} and ${j} overlap`);
        }
      }
    }
  }
  return refused;
}
