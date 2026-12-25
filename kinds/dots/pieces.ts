// The drawing of a scene of dots: points by name at whole coordinates, x to the right and y down,
// straight lines through them, and the pieces the lines cut, the regions the lines bound, worked
// out in whole numbers with no rounding. A piece is numbered from 1 by its middle, the centre of
// its area, from the left and then from the top, which the core of exact arithmetic compares. A
// set of pieces makes a figure where their outline is one polygon that touches itself nowhere,
// and the figure is a triangle, a square or a rectangle by its corners, a square on its corner too
// and a square a rectangle as well. The module
// finds no answer: what a goal counts is counted beside it.
import { compare, type Fraction, fraction } from "../../cores/arith.js";
import { array, integer, map, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";

/** The greatest coordinate of a point, the least 0. */
export const maxCoordinate = 24;

/** The fewest and the most points a scene names; a sheet of squared paper has its own bounds. */
export const minPoints = 2;
export const maxPoints = 40;

/** The most lines a scene draws, and the most points one line names: a row of the coordinates. */
export const maxLines = 40;
export const maxOnLine = maxCoordinate + 1;

/** The most pieces the lines of a drawing may cut. */
export const maxPieces = 24;

/** A point's name: a capital letter and up to two digits. */
export const namePattern = "^[A-Z][0-9]{0,2}$";

/** The part of a point of a drawing, and of a stretch of a line between two neighbouring points. */
export const pointPart = (name: string): string => `point:${name}`;
export const stretchPart = (from: string, to: string): string => `seg:${from}-${to}`;

/** The figures a set of pieces may make: a square is a rectangle too. */
export const shapes = ["triangle", "square", "rectangle"] as const;
export type Shape = (typeof shapes)[number];

export interface Point {
  readonly name: string;
  readonly x: number;
  readonly y: number;
}

/**
 * A stretch of a line between two neighbouring points of it, and the piece on each side: first on
 * the right of one who walks it from the first point to the second as the drawing shows it, then
 * on the left; 0 where no piece lies there.
 */
export interface Stretch {
  readonly from: string;
  readonly to: string;
  /** The line it is a stretch of, by its index in the scene. */
  readonly line: number;
  readonly sides: readonly [number, number];
}

/**
 * A piece: its number, from 1, and the points round it, from the topmost of them, the leftmost of
 * those, clockwise as the drawing shows it; a line that ends inside the piece is left out.
 */
export interface Piece {
  readonly number: number;
  readonly outline: readonly string[];
}

export interface Drawing {
  /** The points, in the scene's order. */
  readonly points: readonly Point[];
  readonly byName: ReadonlyMap<string, Point>;
  /** The lines, each the names of its points in its order. */
  readonly lines: readonly (readonly string[])[];
  /** Every stretch of every line, in the lines' order and along each. */
  readonly stretches: readonly Stretch[];
  /** The pieces, in the order of their numbers. */
  readonly pieces: readonly Piece[];
}

/** A place of the drawing: x to the right and y down. */
export type Place = { readonly x: number; readonly y: number };

/** Twice the area of the triangle o, a, b, above 0 where they turn clockwise as the drawing shows them. */
export const turn = (o: Place, a: Place, b: Place): number =>
  (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

/** Whether p lies on the straight stretch from a to b, strictly between them. */
const between = (p: Place, a: Place, b: Place): boolean =>
  turn(a, b, p) === 0 && (p.x - a.x) * (b.x - p.x) + (p.y - a.y) * (b.y - p.y) > 0;

/** Whether two stretches that share no end cross, an end of neither on the other. */
export const crosses = (a: Place, b: Place, c: Place, d: Place): boolean =>
  turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;

/**
 * The order of two directions from one point round it, from the positive x axis on. No two
 * stretches leave a point one way, so the two are never one direction.
 */
function byAngle(o: Place, a: Place, b: Place): number {
  const half = (p: Place) => (p.y > o.y || (p.y === o.y && p.x > o.x) ? 0 : 1);
  if (half(a) !== half(b)) return half(a) - half(b);
  return turn(o, a, b) > 0 ? -1 : 1;
}

/** Twice the area a walk round a region bounds, above 0 clockwise as the drawing shows it. */
export const twiceArea = (walk: readonly Place[]): number =>
  walk.reduce((sum, p, i) => {
    const q = walk[(i + 1) % walk.length] as Place;
    return sum + p.x * q.y - q.x * p.y;
  }, 0);

/** The middle of the region a walk bounds, the centre of its area, exact. */
function middleOf(walk: readonly Place[]): readonly [Fraction, Fraction] {
  let x = 0;
  let y = 0;
  walk.forEach((p, i) => {
    const q = walk[(i + 1) % walk.length] as Place;
    const part = p.x * q.y - q.x * p.y;
    x += (p.x + q.x) * part;
    y += (p.y + q.y) * part;
  });
  const thrice = 3 * twiceArea(walk);
  return [fraction(x, thrice), fraction(y, thrice)];
}

/** Whether a point lies inside the region a walk bounds; it lies on no side of it. */
export function inside(p: Place, walk: readonly Place[]): boolean {
  let within = false;
  walk.forEach((a, i) => {
    const b = walk[(i + 1) % walk.length] as Place;
    // A side counts where it passes the point's height to the point's right.
    if (a.y > p.y !== b.y > p.y && turn(a, b, p) > 0 === b.y > a.y) within = !within;
  });
  return within;
}

/** A walk round a region without the lines that end inside it, walked there and back. */
function withoutSpurs<T>(walk: readonly T[]): T[] {
  const kept: T[] = [];
  for (const p of walk) {
    if (kept.length >= 2 && kept[kept.length - 2] === p) kept.pop();
    else kept.push(p);
  }
  // The walk is a ring, so a line may be walked there and back across its first point too: its end
  // the first point, or the last.
  for (;;) {
    const n = kept.length;
    if (n >= 3 && kept[n - 1] === kept[1]) {
      kept.shift();
      kept.pop();
    } else if (n >= 3 && kept[n - 2] === kept[0]) {
      kept.length = n - 2;
    } else {
      return kept;
    }
  }
}

/**
 * The points round a region from the topmost, the leftmost of those, clockwise as the drawing
 * shows it, whichever way and from wherever the walk goes.
 */
function fromTopLeft(walk: readonly Point[]): Point[] {
  const round = twiceArea(walk) < 0 ? [...walk].reverse() : [...walk];
  let first = 0;
  round.forEach((p, i) => {
    const best = round[first] as Point;
    if (p.y < best.y || (p.y === best.y && p.x < best.x)) first = i;
  });
  return [...round.slice(first), ...round.slice(0, first)];
}

/**
 * The regions the stretches bound, each by the walk round it with the region on the right — the
 * points by their indices, a line that ends inside it walked there and back —, and for each
 * stretch the region on each of its sides, by its index among the walks. A walk that bounds an
 * area above 0 is a piece; every other is the outside of a part of the drawing.
 */
function regionsOf(points: readonly Point[], ends: readonly (readonly [number, number])[]) {
  const around: number[][] = points.map(() => []);
  for (const [a, b] of ends) {
    (around[a] as number[]).push(b);
    (around[b] as number[]).push(a);
  }
  around.forEach((list, v) => {
    const o = points[v] as Point;
    list.sort((a, b) => byAngle(o, points[a] as Point, points[b] as Point));
  });
  const n = points.length;
  const walkOf = new Map<number, number>();
  const walks: number[][] = [];
  for (const [a, b] of ends) {
    for (const [u0, v0] of [
      [a, b],
      [b, a],
    ] as const) {
      if (walkOf.has(u0 * n + v0)) continue;
      const walk: number[] = [];
      let u = u0;
      let v = v0;
      do {
        walkOf.set(u * n + v, walks.length);
        walk.push(u);
        // The next stretch round the region: the one before the way back, round the point.
        const list = around[v] as number[];
        const w = list[(list.indexOf(u) + list.length - 1) % list.length] as number;
        u = v;
        v = w;
      } while (u !== u0 || v !== v0);
      walks.push(walk);
    }
  }
  const sides = ends.map(
    ([a, b]) => [walkOf.get(a * n + b) as number, walkOf.get(b * n + a) as number] as const,
  );
  return { walks, sides };
}

/** The parts of a drawing that no line joins: for each point, the first point of its part. */
function partsOf(count: number, ends: readonly (readonly [number, number])[]): number[] {
  const part = Array.from({ length: count }, (_, i) => i);
  const find = (i: number): number => {
    let at = i;
    while (part[at] !== at) at = part[at] as number;
    return at;
  };
  for (const [a, b] of ends) part[Math.max(find(a), find(b))] = Math.min(find(a), find(b));
  return part.map((_, i) => find(i));
}

/**
 * The pieces the stretches cut, each stretch by the indices of its two points, numbered by their
 * middles from the left and then from the top — two of one middle in the order the lines give
 * them —, and the piece on each side of each stretch. A piece has one polygon round it that passes
 * no point twice: "nested" where a part of the drawing lies inside a piece of another part, which
 * then has a hole, and "touching" where a piece's outline comes back to a point of it, as round a
 * hole that one line or one corner joins to the piece's side. The stretches meet at their ends
 * alone, each drawn once, which the caller holds. A region the caller's piece refuses, by the
 * points round it, is no piece, as a place left out of squared paper: no piece lies on that side
 * of its stretches.
 */
export function cut(
  points: readonly Point[],
  ends: readonly (readonly [number, number])[],
  piece: (round: readonly Point[]) => boolean = () => true,
):
  | { readonly pieces: Piece[]; readonly sides: (readonly [number, number])[] }
  | "nested"
  | "touching" {
  const { walks, sides } = regionsOf(points, ends);
  const part = partsOf(points.length, ends);
  const found = walks.flatMap((walk, index) => {
    const places = walk.map((i) => points[i] as Point);
    return twiceArea(places) > 0 && piece(places)
      ? [{ index, walk, places, middle: middleOf(places) }]
      : [];
  });
  for (const { walk, places } of found) {
    const own = part[walk[0] as number];
    // A point no line names is of no part, and is refused as the points are read.
    if (points.some((p, i) => part[i] !== own && inside(p, places))) return "nested";
  }
  found.sort((a, b) => compare(a.middle[0], b.middle[0]) || compare(a.middle[1], b.middle[1]));
  const numberOf = new Map(found.map(({ index }, i) => [index, i + 1]));
  const pieces = found.map(({ places }, i) => ({
    number: i + 1,
    outline: fromTopLeft(withoutSpurs(places)).map((p) => p.name),
  }));
  if (pieces.some(({ outline }) => new Set(outline).size < outline.length)) return "touching";
  return {
    pieces,
    sides: sides.map(([a, b]) => [numberOf.get(a) ?? 0, numberOf.get(b) ?? 0] as const),
  };
}

/** What a drawing whose pieces cut refuses says, at its lines. */
const uncut = {
  nested: "a drawing no part of which lies inside a piece of another part",
  touching: "a drawing each piece of which has an outline that passes no point twice",
} as const;

function readPoints(value: unknown, errors: SceneError[]): Point[] | undefined {
  const members = map(value, "/points", errors);
  if (members === undefined) return undefined;
  const names = Object.keys(members);
  if (names.length < minPoints || names.length > maxPoints) {
    errors.push({ path: "/points", message: `${minPoints} to ${maxPoints} points` });
    return undefined;
  }
  const points: Point[] = [];
  for (const name of names) {
    const path = pointer("/points", name);
    if (name.search(new RegExp(namePattern)) === -1) {
      errors.push({ path, message: "a point's name, a capital letter and up to two digits" });
      continue;
    }
    const at = array(members[name], path, errors, 2, 2);
    if (at === undefined) continue;
    const x = integer(at[0], pointer(path, 0), errors, 0, maxCoordinate);
    const y = integer(at[1], pointer(path, 1), errors, 0, maxCoordinate);
    if (x === undefined || y === undefined) continue;
    const there = points.find((p) => p.x === x && p.y === y);
    if (there !== undefined) {
      errors.push({ path, message: `a place of its own: "${there.name}" is there` });
      continue;
    }
    points.push({ name, x, y });
  }
  return points.length === names.length ? points : undefined;
}

function readLines(
  value: unknown,
  byName: ReadonlyMap<string, Point>,
  errors: SceneError[],
): string[][] | undefined {
  const items = array(value, "/lines", errors, 1, maxLines);
  if (items === undefined) return undefined;
  const lines: string[][] = [];
  items.forEach((item, i) => {
    const path = pointer("/lines", i);
    const names = array(item, path, errors, 2, maxOnLine);
    if (names === undefined) return;
    const line: string[] = [];
    for (const [j, name] of names.entries()) {
      if (typeof name !== "string" || !byName.has(name)) {
        errors.push({ path: pointer(path, j), message: "a point of the scene, by its name" });
        return;
      }
      if (line.includes(name)) {
        errors.push({ path: pointer(path, j), message: "a point the line names once" });
        return;
      }
      line.push(name);
    }
    const places = line.map((name) => byName.get(name) as Point);
    for (let j = 1; j + 1 < places.length; j++) {
      if (!between(places[j] as Point, places[j - 1] as Point, places[j + 1] as Point)) {
        errors.push({
          path: pointer(path, j),
          message: "a point between its neighbours on the line, which is straight",
        });
        return;
      }
    }
    lines.push(line);
  });
  return lines.length === items.length ? lines : undefined;
}

/** Every stretch of every line, in the lines' order and along each. */
const stretchesOf = (lines: readonly (readonly string[])[]): Omit<Stretch, "sides">[] =>
  lines.flatMap((line, index) =>
    line.slice(1).map((to, j) => ({ from: line[j] as string, to, line: index })),
  );

/**
 * What the lines may not do, which no schema can say: leave a point on no line, pass a point they
 * do not name, draw one stretch twice, or cross where no point of both is, but in a figure to draw
 * in one stroke, whose pencil goes straight on there.
 */
function checkLines(
  points: readonly Point[],
  byName: ReadonlyMap<string, Point>,
  stretches: readonly Omit<Stretch, "sides">[],
  stroke: boolean,
  errors: SceneError[],
): void {
  const ends = (s: Omit<Stretch, "sides">) =>
    [byName.get(s.from) as Point, byName.get(s.to) as Point] as const;
  for (const p of points) {
    if (!stretches.some((s) => s.from === p.name || s.to === p.name)) {
      errors.push({ path: pointer("/points", p.name), message: "a point of a line" });
    }
  }
  stretches.forEach((s, i) => {
    const path = pointer("/lines", s.line);
    const [a, b] = ends(s);
    for (const p of points) {
      if (between(p, a, b)) {
        errors.push({
          path,
          message: `the point "${p.name}", which lies between "${s.from}" and "${s.to}", in its list`,
        });
      }
    }
    for (const t of stretches.slice(0, i)) {
      const [c, d] = ends(t);
      if ((t.from === s.from && t.to === s.to) || (t.from === s.to && t.to === s.from)) {
        errors.push({ path, message: `a stretch drawn once: "${s.from}" to "${s.to}"` });
      } else if (!stroke && t.line !== s.line && crosses(a, b, c, d)) {
        errors.push({
          path,
          message: `a point of both lines where "${s.from}" to "${s.to}" crosses "${t.from}" to "${t.to}"`,
        });
      }
    }
  });
}

/**
 * The drawing of points and of lines that meet at their points alone, each stretch drawn once,
 * with its pieces; undefined with its error added, at the member the lines came from, where a
 * part of it lies inside a piece of another part, a piece's outline passes a point twice, or the
 * lines cut more pieces than a drawing may. A region the caller's piece refuses is no piece.
 */
export function drawingOf(
  points: readonly Point[],
  lines: readonly (readonly string[])[],
  path: string,
  errors: SceneError[],
  piece?: (round: readonly Point[]) => boolean,
): Drawing | undefined {
  const byName = new Map(points.map((p) => [p.name, p]));
  const indexOf = new Map(points.map((p, i) => [p.name, i]));
  const open = stretchesOf(lines);
  const made = cut(
    points,
    open.map((s) => [indexOf.get(s.from) as number, indexOf.get(s.to) as number] as const),
    piece,
  );
  if (typeof made === "string") {
    errors.push({ path, message: uncut[made] });
    return undefined;
  }
  if (made.pieces.length > maxPieces) {
    errors.push({ path, message: `a drawing of at most ${maxPieces} pieces` });
    return undefined;
  }
  const stretches = open.map((s, i) => ({
    ...s,
    sides: made.sides[i] as readonly [number, number],
  }));
  return { points, byName, lines, stretches, pieces: made.pieces };
}

/**
 * A drawing read from a scene's points and lines, with its pieces; undefined with its errors
 * added where the schema refuses them or cannot say what is wrong: two points at one place, a
 * point on no line, a line that is not straight in its order, that passes a point it does not
 * name, that draws a stretch twice or crosses another where no point of both is, a part of the
 * drawing inside a piece of another part, a piece whose outline passes a point twice, and more
 * pieces than a drawing may cut. A figure to draw in one stroke is lines alone: they may cross
 * anywhere, and no piece of it is worked out.
 */
export function readDrawing(
  pointsIn: unknown,
  linesIn: unknown,
  errors: SceneError[],
  stroke = false,
): Drawing | undefined {
  const before = errors.length;
  const points = readPoints(pointsIn, errors);
  if (points === undefined) return undefined;
  const byName = new Map(points.map((p) => [p.name, p]));
  const lines = readLines(linesIn, byName, errors);
  if (lines === undefined) return undefined;
  const open = stretchesOf(lines);
  checkLines(points, byName, open, stroke, errors);
  if (errors.length > before) return undefined;
  if (stroke) {
    const stretches = open.map((s): Stretch => ({ ...s, sides: [0, 0] }));
    return { points, byName, lines, stretches, pieces: [] };
  }
  return drawingOf(points, lines, "/lines", errors);
}

/** The pieces picked with one more, or without it where it was picked, in ascending order. */
export function toggled(picked: readonly number[], piece: number): number[] {
  return picked.includes(piece)
    ? picked.filter((n) => n !== piece)
    : [...picked, piece].sort((a, b) => a - b);
}

/**
 * The points round the pieces taken together, from the topmost, the leftmost of those, clockwise
 * as the drawing shows it; undefined where they make no one polygon: no piece, pieces apart or
 * touching at a point alone, or pieces round one left out.
 */
export function outlineOf(drawing: Drawing, pieces: readonly number[]): Point[] | undefined {
  const taken = (piece: number) => pieces.includes(piece);
  const next = new Map<string, string[]>();
  let sides = 0;
  for (const s of drawing.stretches) {
    if (taken(s.sides[0]) === taken(s.sides[1])) continue;
    sides++;
    next.set(s.from, [...(next.get(s.from) ?? []), s.to]);
    next.set(s.to, [...(next.get(s.to) ?? []), s.from]);
  }
  const [start] = next.keys();
  if (start === undefined || [...next.values()].some((list) => list.length !== 2)) {
    return undefined;
  }
  const walk = [start];
  let before = start;
  let at = (next.get(start) as string[])[0] as string;
  while (at !== start) {
    walk.push(at);
    const [a, b] = next.get(at) as [string, string];
    const on = a === before ? b : a;
    before = at;
    at = on;
  }
  // One ring holds as many points as sides; more sides are a second ring.
  if (walk.length !== sides) return undefined;
  return fromTopLeft(walk.map((name) => drawing.byName.get(name) as Point));
}

/** The corners of an outline: its points but those its side passes straight through. */
export function cornersOf(outline: readonly Point[]): Point[] {
  return outline.filter((p, i) => {
    const a = outline[(i + outline.length - 1) % outline.length] as Point;
    const b = outline[(i + 1) % outline.length] as Point;
    return turn(a, p, b) !== 0;
  });
}

/**
 * The narrowest figure its corners make: a triangle; a square — four equal sides and a square
 * corner —; a rectangle — four square corners, its sides not all equal —; or none.
 */
export function shapeOf(corners: readonly Place[]): Shape | null {
  if (corners.length === 3) return "triangle";
  if (corners.length !== 4) return null;
  const [a, b, c, d] = corners as [Place, Place, Place, Place];
  const square = (p: Place, q: Place) => (q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y);
  const right = (o: Place, p: Place, q: Place) =>
    (p.x - o.x) * (q.x - p.x) + (p.y - o.y) * (q.y - p.y) === 0;
  // The corners of one outline of four add up to four square corners, so three square make the
  // fourth square too.
  if (!right(a, b, c) || !right(b, c, d) || !right(c, d, a)) return null;
  const side = square(a, b);
  return square(b, c) === side ? "square" : "rectangle";
}

/** Whether corners make a figure of the shape asked: a square is a rectangle as well. */
export const fits = (corners: readonly Place[], of: Shape): boolean => {
  const shape = shapeOf(corners);
  return shape === of || (of === "rectangle" && shape === "square");
};

/**
 * The corners of the figure a set of pieces makes, by their names, where their outline is one
 * polygon of the shape asked; undefined where it is none or another.
 */
export function figureOf(
  drawing: Drawing,
  pieces: readonly number[],
  of: Shape,
): string[] | undefined {
  const outline = outlineOf(drawing, pieces);
  if (outline === undefined) return undefined;
  const corners = cornersOf(outline);
  return fits(corners, of) ? corners.map((p) => p.name) : undefined;
}
