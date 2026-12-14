// The path on the canvas, worked out apart from the document: its line, a band of the plane through
// its cells' middles from the dot it starts on, its end drawn with the pieces; and the steps a drag
// from its end asks, step by step, each once, and those it takes back.
import type { Picture } from "./picture.js";
import { centre, type Vec3 } from "./table.js";
import { bandOutline, circle, type Lay } from "./tableItems.js";

/** The path as the canvas shows it: its points on the plane, through its cells' middles, in order. */
export interface TablePath {
  readonly points: readonly Vec3[];
  /** Closed into a route: its last point is its first, and it has no end to draw on from. */
  readonly closed: boolean;
}

/** The path's end, which a tap chooses as a piece and a drag from it draws the path on. */
export const PATH = "path";

/**
 * The path's look, in cells: its line's width, about a wall's, though it crosses no side; the dot
 * it starts from; the disc of its end, which a finger draws on from, and the hollow in it.
 */
export const PATH_LINE = 0.14;
export const PATH_START = 0.15;
export const PATH_END = 0.46;
export const PATH_HOLLOW = 0.07;

/**
 * A line's points where it turns, its ends among them: a run straight on is one band, since two
 * bands meeting edge to edge show a seam where the canvas smooths both edges.
 */
export function corners(points: readonly Vec3[]): Vec3[] {
  return points.filter((p, n) => {
    const a = points[n - 1];
    const b = points[n + 1];
    if (a === undefined || b === undefined) return true;
    const [ux, uy, vx, vy] = [p[0] - a[0], p[1] - a[1], b[0] - p[0], b[1] - p[1]];
    return Math.abs(ux * vy - uy * vx) > 1e-9 || ux * vx + uy * vy <= 0;
  });
}

/**
 * The path lies on the paper as a band of the plane, narrowing with the far rows as the cells and
 * walls do, from the dot it starts on; its end is a piece, drawn with the pieces.
 */
export function layPath(lay: Lay, path: TablePath): void {
  const points = corners(path.points);
  for (let n = 1; n < points.length; n++) {
    lay.items.push(
      lay.fill(bandOutline(points[n - 1] as Vec3, points[n] as Vec3, PATH_LINE), {
        token: "piece",
      }),
    );
  }
  const [start] = points;
  if (start !== undefined) lay.items.push(lay.fill(circle(start, PATH_START), { token: "piece" }));
}

/**
 * How far past a side of the path's end, in cells, a drag from it goes before it steps across:
 * a finger wavering on the side steps no way and back.
 */
export const STEP_PAST = 0.2;

/**
 * The cells a drag from the path's end steps onto as it reaches a point of the plane, in order: along
 * the row or the column the point lies in — the end's own, the point no farther across than half a
 * cell —, to the cell the point lies in, each one once the point is STEP_PAST into it, so that a
 * quick drag along a row steps through every cell it passed; none where the point lies off both,
 * as it does past a corner, until it comes into a row or a column of the end.
 */
export function pathSteps(rows: number, cols: number, end: number, at: Vec3): readonly number[] {
  const [x, y] = centre(rows, cols, end);
  const dx = at[0] - x;
  const dy = at[1] - y;
  const across = Math.abs(dx) >= Math.abs(dy);
  if (Math.abs(across ? dy : dx) >= 0.5) return [];
  const along = across ? dx : dy;
  const n = Math.floor(Math.abs(along) + 0.5 - STEP_PAST);
  const [row, col] = [Math.floor(end / cols), end % cols];
  const cells: number[] = [];
  for (let k = 1; k <= n; k++) {
    // The plane's y runs toward the far edge, the rows' the other way.
    const r = across ? row : row - Math.sign(along) * k;
    const c = across ? col + Math.sign(along) * k : col;
    if (r < 0 || r >= rows || c < 0 || c >= cols) break;
    cells.push(r * cols + c);
  }
  return cells;
}

/**
 * A drag from the path's end: how many steps it drew and may take back, each step it asked, by its
 * cells, so that a refusal is said once, and whether it asked a step back not yet taken.
 */
export interface PathDrag {
  drew: number;
  readonly asked: Set<string>;
  backing: boolean;
}

/**
 * Whether a change of the path is a drag's own — a step it asked, the step back it asked, or none,
 * as a refusal lays the state again —, counting the steps it may take back; a step back lets its
 * step be asked again.
 */
export function follows(
  pressed: PathDrag,
  before: readonly number[] | undefined,
  after: readonly number[] | undefined,
): boolean {
  if (before === undefined || after === undefined) return false;
  const [short, long] = before.length <= after.length ? [before, after] : [after, before];
  if (long.length - short.length > 1 || short.some((cell, i) => long[i] !== cell)) return false;
  const last = (cells: readonly number[]) => cells[cells.length - 1];
  if (after.length > before.length) {
    if (!pressed.asked.has(`${last(before)}>${last(after)}`)) return false;
    pressed.drew += 1;
  } else if (after.length < before.length) {
    if (!pressed.backing) return false;
    pressed.backing = false;
    pressed.drew -= 1;
    pressed.asked.delete(`${last(after)}>${last(before)}`);
  }
  return true;
}

/**
 * The steps a drag from the path's end asks at a point of the plane: back onto the cell before the
 * end, where this drag drew the end, or on toward the point; none it asked already. Back onto the
 * cell before an end it did not draw it asks nothing, though the rules would take that step back: a
 * drag never undoes what was there before it.
 */
export function pathAsked(
  picture: Picture,
  pressed: PathDrag,
  to: Vec3,
): { readonly kind: "path"; readonly to: readonly number[] } | { readonly kind: "back" } | false {
  const cells = picture.path?.cells;
  const end = cells?.[cells.length - 1];
  if (cells === undefined || end === undefined) return false;
  const steps = pathSteps(picture.rows, picture.cols, end, to);
  const [first] = steps;
  if (first === undefined) return false;
  if (first === cells[cells.length - 2]) {
    if (pressed.drew === 0 || pressed.backing) return false;
    pressed.backing = true;
    return { kind: "back" };
  }
  // The steps up to the first it asked already: that one was refused, or is still to come.
  const fresh: number[] = [];
  let from = end;
  for (const to of steps) {
    if (pressed.asked.has(`${from}>${to}`)) break;
    fresh.push(to);
    from = to;
  }
  from = end;
  for (const to of fresh) {
    pressed.asked.add(`${from}>${to}`);
    from = to;
  }
  return fresh.length === 0 ? false : { kind: "path", to: fresh };
}

/**
 * The path's line through its cells' middles, its last point at, where its end is drawn: on its way
 * to its cell, or beside a piece that shares the cell.
 */
export function pathLine(picture: Picture, at: Vec3 | undefined): TablePath | undefined {
  const route = picture.path;
  if (route === undefined) return undefined;
  const { rows, cols } = picture;
  const points = route.cells.map((i) => centre(rows, cols, i));
  if (at !== undefined) points[points.length - 1] = at;
  return { points, closed: route.closed };
}
