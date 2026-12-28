// The geometry a panel of dots needs of a piece and of a stretch, with no DOM: the largest upright
// square a piece holds, which is where a finger taps it; the piece's shape as polygons the widget
// protocol takes, of no more corners than it allows; and the band along a stretch of a line, which
// a mark of the pen is read against.
import { inside, turn } from "../../kinds/dots/pieces.js";
import type { Box, Point } from "../frame.js";

// A hundredth of a pixel is finer than the screen shows, and keeps a path short.
const r = (value: number): string => String(Math.round(value * 100) / 100);

/** The path through points, closed where it is a shape. */
export const pathOf = (points: readonly Point[], closed: boolean): string =>
  `M${points.map((p) => `${r(p.x)} ${r(p.y)}`).join(" L")}${closed ? " Z" : ""}`;

/** The most corners the widget protocol gives one polygon of a part's outline. */
export const MOST_CORNERS = 32;

/**
 * How far a point is from a side, as an upright square about the point grows to touch it: the
 * greater of the distances across and down, at the side's nearest place. It is least at an end of
 * the side or where the side passes the point's height, its upright or one of its diagonals.
 */
function reach(p: Point, a: Point, b: Point): number {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const [px, py] = [a.x - p.x, a.y - p.y];
  // The side at t, from 0 to 1, lies (px + t dx, py + t dy) from the point.
  const turns = [
    0,
    1,
    ...(dx === 0 ? [] : [-px / dx]),
    ...(dy === 0 ? [] : [-py / dy]),
    ...(dx === dy ? [] : [(py - px) / (dx - dy)]),
    ...(dx === -dy ? [] : [-(px + py) / (dx + dy)]),
  ];
  return Math.min(
    ...turns
      .filter((t) => t >= 0 && t <= 1)
      .map((t) => Math.max(Math.abs(px + t * dx), Math.abs(py + t * dy))),
  );
}

/** Half the side of the largest upright square about a point within a polygon; below 0 outside it. */
function room(p: Point, polygon: readonly Point[]): number {
  const least = Math.min(
    ...polygon.map((a, i) => reach(p, a, polygon[(i + 1) % polygon.length] as Point)),
  );
  return inside(p, polygon) ? least : -least;
}

/**
 * The largest upright square a polygon holds, to a precision of its half side, by its box; of no
 * side where the polygon has no area. The room about a point changes no faster than the point
 * moves, so a square cell of the plane whose middle has less room than the best found, by more
 * than its own half side, holds no better middle and is dropped; every other is cut in four. The
 * square found lies within the polygon and is never larger than the largest: its side falls
 * short of that by twice the precision at most, an eighth of a pixel as a layout asks it.
 */
export function innerSquare(polygon: readonly Point[], precision = 1 / 16): Box {
  const xs = polygon.map((p) => p.x);
  const ys = polygon.map((p) => p.y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - top];
  const middle = { x: left + width / 2, y: top + height / 2 };
  let best = { at: middle, room: room(middle, polygon) };
  let half = Math.min(width, height) / 2;
  let cells: Point[] = [];
  for (let x = left + half; half > 0 && x < left + width + half; x += 2 * half) {
    for (let y = top + half; y < top + height + half; y += 2 * half) cells.push({ x, y });
  }
  while (cells.length > 0) {
    const reached = cells.map((at) => ({ at, room: room(at, polygon) }));
    for (const cell of reached) if (cell.room > best.room) best = cell;
    const open = reached.filter((cell) => cell.room + half > best.room + precision);
    half /= 2;
    cells = open.flatMap(({ at }) =>
      [-half, half].flatMap((dx) => [-half, half].map((dy) => ({ x: at.x + dx, y: at.y + dy }))),
    );
  }
  const side = 2 * Math.max(0, best.room);
  return { x: best.at.x - side / 2, y: best.at.y - side / 2, width: side, height: side };
}

/** Whether the corner at an index of a polygon, clockwise on the screen, is an ear: its triangle holds no other corner. */
function isEar(polygon: readonly Point[], index: number): boolean {
  const n = polygon.length;
  const [a, p, b] = [-1, 0, 1].map((k) => polygon[(index + k + n) % n]) as [Point, Point, Point];
  if (turn(a, p, b) <= 0) return false;
  return polygon.every(
    (v) =>
      v === a || v === p || v === b || turn(a, p, v) < 0 || turn(p, b, v) < 0 || turn(b, a, v) < 0,
  );
}

/**
 * A polygon, its corners clockwise on the screen, as polygons of no more corners than the protocol
 * gives one: itself where it has no more, else with ears cut off it one at a time, each a triangle
 * that shares a side with what is left, until that has no more. Every polygon of four corners or
 * more whose sides cross nowhere has an ear, so the cutting ends, and the polygons share sides
 * alone. A shape with no ear — its corners all on one line — is no polygon, and is left as it is.
 */
export function withinCorners(
  polygon: readonly Point[],
  most: number = MOST_CORNERS,
): readonly (readonly Point[])[] {
  const rest = [...polygon];
  const ears: Point[][] = [];
  const ear = () => (rest.length > most ? rest.findIndex((_, i) => isEar(rest, i)) : -1);
  for (let index = ear(); index >= 0; index = ear()) {
    const n = rest.length;
    ears.push([-1, 0, 1].map((k) => rest[(index + k + n) % n] as Point));
    rest.splice(index, 1);
  }
  return [rest, ...ears];
}

/**
 * The band of a width along the straight stretch from one point to another, as a polygon of four
 * corners round it, clockwise on the screen.
 */
export function band(a: Point, b: Point, width: number): readonly Point[] {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const nx = (-(b.y - a.y) / length) * (width / 2);
  const ny = ((b.x - a.x) / length) * (width / 2);
  return [
    { x: a.x - nx, y: a.y - ny },
    { x: b.x - nx, y: b.y - ny },
    { x: b.x + nx, y: b.y + ny },
    { x: a.x + nx, y: a.y + ny },
  ];
}
