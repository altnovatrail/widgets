// Where a showing's number stands on each cube of a building in depth, worked out on the picture's
// grid of half a cube's edge, in which a number's disc is one square across: the middle of the
// cube's face most in sight, and where the disc there would lie over one placed already, the
// middle of a whole square of its faces, or of one of their small triangles. The cubes that show
// least are placed first, since they have the fewest places; two cubes that show a sliver each side
// by side have no places apart, so discs still closer than one square are pushed apart along the
// line between them. Nothing here names the DOM.

import type { Face, Triangle } from "../../kinds/solids/sight.js";
import type { Point } from "../frame.js";

/** The small triangles in sight of a cube, by the face they show. */
export type InSight = Readonly<Record<Face, readonly Triangle[]>>;

/** The middle of a small triangle, in half edges from the origin. */
export const triangleMiddle = ([i, j, half]: Triangle): Point =>
  half === 0 ? { x: i + 1 / 3, y: j + 1 / 3 } : { x: i + 2 / 3, y: j + 2 / 3 };

/** The middle of the middles of small triangles; null of none. */
export function middleOf(list: readonly Triangle[]): Point | null {
  if (list.length === 0) return null;
  const middles = list.map(triangleMiddle);
  const mean = (k: "x" | "y") => middles.reduce((sum, m) => sum + m[k], 0) / middles.length;
  return { x: mean("x"), y: mean("y") };
}

const apart = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

// Two discs one square across that touch are one square apart; the rounding of a third is let by.
const ROOM = 1 - 1e-9;

/** How often the discs still too close are pushed apart: each push may bring a disc near a third. */
const PUSHES = 4;

/** The places a cube's number may stand, the best first. */
function places(faces: InSight): Point[] {
  const lists = [faces.front, faces.top, faces.right];
  // The face most in sight; of two as much the earlier of the front, the top and the right.
  const most = middleOf(lists.reduce((a, b) => (b.length > a.length ? b : a), faces.front));
  if (most === null) return [];
  const squares = lists.flatMap((list) =>
    list
      .filter(
        ([i, j, half]) => half === 0 && list.some((t) => t[0] === i && t[1] === j && t[2] === 1),
      )
      .map(([i, j]) => ({ x: i + 0.5, y: j + 0.5 })),
  );
  return [most, ...squares, ...lists.flat().map(triangleMiddle)];
}

/**
 * The spot of a number on each cube, in half edges from the origin, null for a cube with no face
 * in sight: no two nearer than a disc is across.
 */
export function spotsOf(cubes: readonly InSight[]): (Point | null)[] {
  const shown = (i: number): number => {
    const faces = cubes[i] as InSight;
    return faces.front.length + faces.top.length + faces.right.length;
  };
  const order = cubes.map((_, i) => i).sort((a, b) => shown(a) - shown(b) || a - b);
  const spots: (Point | null)[] = cubes.map(() => null);
  const placed: Point[] = [];
  for (const i of order) {
    const [first, ...rest] = places(cubes[i] as InSight);
    if (first === undefined) continue;
    const room = (p: Point): number => Math.min(...placed.map((q) => apart(p, q)), ROOM);
    const spot =
      [first, ...rest].find((p) => room(p) >= ROOM) ??
      rest.reduce((a, b) => (room(b) > room(a) ? b : a), first);
    spots[i] = spot;
    placed.push(spot);
  }
  for (let push = 0; push < PUSHES; push++) {
    for (let a = 0; a < spots.length; a++) {
      for (let b = a + 1; b < spots.length; b++) {
        const p = spots[a];
        const q = spots[b];
        if (p === null || q === null || p === undefined || q === undefined) continue;
        const d = apart(p, q);
        // Two spots are never one point: each is a middle of triangles of its own cube.
        if (d >= ROOM || d === 0) continue;
        const k = (1 - d) / 2 / d;
        spots[a] = { x: p.x + (p.x - q.x) * k, y: p.y + (p.y - q.y) * k };
        spots[b] = { x: q.x + (q.x - p.x) * k, y: q.y + (q.y - p.y) * k };
      }
    }
  }
  return spots;
}
