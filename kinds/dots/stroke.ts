// A figure of points and lines drawn in one stroke, the pencil never lifted and no line drawn
// twice. What decides it is how many lines meet at each point: the stroke comes to a point by one
// line and leaves it by another, so a point of an odd number of lines is where it begins or ends.
// A joined figure has none of them, or two, and is drawn whole; with more it takes a stroke for
// every two. So the points say where a stroke begins and ends and how many the figure takes, with
// no search. A line may cross another where no point is: the crossing is no place to turn at.
//
// What a stroke has drawn is held as its lines in the scene's order and the point the pencil stands
// at, not as the points in the order they were passed: two ways round one part of a figure are one
// state. Once every line is drawn the pencil is up again: a lesson's step expects one state, and
// the figure drawn whole is one from whichever point it was begun. Every such set of lines is drawn
// by some stroke that ends at the pencil, which is what the reading of a state holds it to.
import type { SceneError } from "../../cores/kind.js";
import {
  type Drawing,
  type Place,
  pointPart,
  readDrawing,
  type Stretch,
  stretchPart,
} from "./pieces.js";

/** The fewest and the most points of a figure to draw, and the most lines between neighbours. */
export const minStrokePoints = 4;
export const maxStrokePoints = 9;
export const maxStrokeLines = 14;

/** The most of a figure that is only asked of, no stroke laid on it: no point takes a finger. */
export const maxAskedPoints = 11;
export const maxAskedLines = 20;

/**
 * How many times nearer a line may pass a point it does not name than the two nearest points stand
 * to each other: nearer still, the disc a point is drawn as would lie on the line, and the line be
 * counted at it.
 */
const passing = 3;

/** A line between two neighbouring points. */
export type Line = Pick<Stretch, "from" | "to">;

/** What the stroke has drawn: its lines by their parts, in the scene's order, and the pencil. */
export interface Drawn {
  readonly lines: readonly string[];
  /** The point the pencil stands at; null until it is set down, and once every line is drawn. */
  readonly pencil: string | null;
}

/** The figure with nothing drawn and the pencil still up. */
export const undrawnYet: Drawn = { lines: [], pencil: null };

/** The part of a line. */
export const partOf = (line: Line): string => stretchPart(line.from, line.to);

/** The far end of a line from one of its ends; undefined where the point is no end of it. */
export function across(line: Line, from: string): string | undefined {
  if (line.from === from) return line.to;
  return line.to === from ? line.from : undefined;
}

/** How many of the lines meet at each point the figure has, in the scene's order. */
export const linesAt = (drawing: Drawing, lines: readonly Line[]): ReadonlyMap<string, number> =>
  new Map(
    drawing.points.map(({ name }) => [
      name,
      lines.filter((line) => across(line, name) !== undefined).length,
    ]),
  );

/**
 * The points an odd number of the lines meets at, in the scene's order: none, two or more, even.
 */
export const oddPoints = (drawing: Drawing, lines: readonly Line[] = drawing.stretches): string[] =>
  [...linesAt(drawing, lines)].filter(([, n]) => n % 2 === 1).map(([name]) => name);

/** The points lines lead to from a point, along the lines given, the point among them. */
function reached(lines: readonly Line[], from: string): ReadonlySet<string> {
  const found = new Set([from]);
  for (const point of found) {
    for (const line of lines) {
      const next = across(line, point);
      if (next !== undefined) found.add(next);
    }
  }
  return found;
}

/**
 * Whether one stroke from a point draws every one of the lines: they hang together with the point,
 * and an odd number of them meets at no point, or at two, the point one of them.
 */
function drawsAll(drawing: Drawing, lines: readonly Line[], from: string): boolean {
  if (lines.length === 0) return true;
  const odd = oddPoints(drawing, lines);
  const led = reached(lines, from);
  return (
    lines.every((line) => led.has(line.from)) &&
    (odd.length === 0 || (odd.length === 2 && odd.includes(from)))
  );
}

/** The fewest strokes that draw a joined figure: one for every two points of an odd number. */
export const fewestStrokes = (drawing: Drawing): number =>
  Math.max(1, oddPoints(drawing).length / 2);

/** The lines a stroke has left to draw. */
export const linesLeft = (drawing: Drawing, drawn: Drawn): Stretch[] =>
  drawing.stretches.filter((line) => !drawn.lines.includes(partOf(line)));

/** Whether every line of the figure is drawn. */
export const isWhole = (drawing: Drawing, drawn: Drawn): boolean =>
  drawing.stretches.length > 0 && drawn.lines.length === drawing.stretches.length;

/**
 * What a state holds drawn, from outside the kind too: lines the figure has, which one stroke
 * that ends at the pencil draws, or every line with the pencil up, where one stroke draws them;
 * anything else counts as nothing drawn and the pencil up.
 */
export function readDrawn(drawing: Drawing, lines: unknown, pencil: unknown): Drawn {
  if (!Array.isArray(lines)) return undrawnYet;
  const held = drawing.stretches.filter((line) => lines.includes(partOf(line)));
  const all = { lines: held.map(partOf), pencil: null };
  if (isWhole(drawing, all)) {
    return pencil === null && fewestStrokes(drawing) === 1 ? all : undrawnYet;
  }
  if (!drawing.points.some(({ name }) => name === pencil)) return undrawnYet;
  // A stroke back from the pencil draws what the one that ends there drew.
  return drawsAll(drawing, held, pencil as string)
    ? { ...all, pencil: pencil as string }
    : undrawnYet;
}

/**
 * The pencil set down at a point, or led along the line to it from where it stands, and up again
 * once that line is the last. The code of the refusal where the figure has no such point, no-point;
 * where every line is drawn, whole; where the pencil stands there, here; where no line leads there
 * from the pencil, no-line; and where that line is drawn, drawn.
 */
export function drawTo(drawing: Drawing, drawn: Drawn, point: unknown): Drawn | string {
  if (!drawing.points.some(({ name }) => name === point)) return "no-point";
  if (isWhole(drawing, drawn)) return "whole";
  const to = point as string;
  const { pencil } = drawn;
  if (pencil === null) return { lines: [], pencil: to };
  if (pencil === to) return "here";
  const line = drawing.stretches.find((one) => across(one, pencil) === to);
  if (line === undefined) return "no-line";
  if (drawn.lines.includes(partOf(line))) return "drawn";
  const parts = [...drawn.lines, partOf(line)];
  const lines = drawing.stretches.map(partOf).filter((part) => parts.includes(part));
  return { lines, pencil: lines.length === drawing.stretches.length ? null : to };
}

/**
 * The next point of a stroke that draws the rest of the figure from where it stands, the first
 * such in the order of the scene's lines, or, with the pencil up, the point it begins at, the
 * first of an odd number of lines, or, where there is none, the first point; undefined where the
 * figure is whole, and where no stroke from here draws the rest.
 */
export function nextPoint(drawing: Drawing, drawn: Drawn): string | undefined {
  if (isWhole(drawing, drawn)) return undefined;
  const { pencil } = drawn;
  const left = linesLeft(drawing, drawn);
  if (pencil === null) {
    const start = oddPoints(drawing)[0] ?? drawing.points[0]?.name;
    return start !== undefined && drawsAll(drawing, left, start) ? start : undefined;
  }
  if (!drawsAll(drawing, left, pencil)) return undefined;
  return left
    .flatMap((line) => {
      const to = across(line, pencil);
      return to === undefined ? [] : [{ line, to }];
    })
    .find(({ line, to }) =>
      drawsAll(
        drawing,
        left.filter((one) => one !== line),
        to,
      ),
    )?.to;
}

/**
 * The points a stroke passes that draws the rest of the figure, from where the pencil stands or
 * from where it is best set down; undefined where none does.
 */
export function restOf(drawing: Drawing, drawn: Drawn): string[] | undefined {
  const points = drawn.pencil === null ? [] : [drawn.pencil];
  let at = drawn;
  while (!isWhole(drawing, at)) {
    const next = nextPoint(drawing, at);
    if (next === undefined) return undefined;
    points.push(next);
    at = drawTo(drawing, at, next) as Drawn;
  }
  return points;
}

/**
 * What a stroke through the points named, one after another, draws of the figure, or the code of
 * the first point's refusal it cannot go to.
 */
export function strokeThrough(drawing: Drawing, points: readonly unknown[]): Drawn | string {
  let drawn = undrawnYet;
  for (const point of points) {
    const next = drawTo(drawing, drawn, point);
    if (typeof next === "string") return next;
    drawn = next;
  }
  return drawn;
}

/** The two ends of a figure's one stroke, as the parts of their points. */
export const endParts = (drawing: Drawing): string[] => oddPoints(drawing).map(pointPart);

/** How many lines meet at each point, as a witness gives it. */
export const countedLines = (drawing: Drawing): Readonly<Record<string, number>> =>
  Object.fromEntries(linesAt(drawing, drawing.stretches));

/**
 * The first point that stands too near a line which does not name it, with the line; none where
 * every line passes clear. Reckoned in squares, so that whole coordinates give an exact answer.
 */
function tooNear({ points, stretches }: Drawing): { point: string; line: Line } | undefined {
  const square = (a: Place, b: Place): number =>
    (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
  const apart = Math.min(...points.flatMap((a, i) => points.slice(i + 1).map((b) => square(a, b))));
  const placed = new Map(points.map((point) => [point.name, point]));
  for (const line of stretches) {
    const [a, b] = [placed.get(line.from) as Place, placed.get(line.to) as Place];
    const near = points.find((p) => {
      const along = (p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y);
      const off = (p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x);
      const long = square(a, b);
      // Past an end of the line, that end is the nearest of it, and a point stands clear of a
      // point.
      return along > 0 && along < long && passing * passing * off * off < apart * long;
    });
    if (near !== undefined) return { point: near.name, line };
  }
  return undefined;
}

/**
 * The figure a stroke draws, read from the scene's points and lines, which may cross where no
 * point is; undefined with its errors added where the reading of any drawing refuses them, where
 * it has fewer or more points or more lines than a figure takes that a stroke is laid on, or one
 * that is only asked of, where a line passes so
 * near a point it does not name that it would seem to meet it, and where a part of the figure hangs
 * loose, which no stroke comes to.
 */
export function readFigure(
  pointsIn: unknown,
  linesIn: unknown,
  laid: boolean,
  errors: SceneError[],
): Drawing | undefined {
  const [mostPoints, mostLines] = laid
    ? [maxStrokePoints, maxStrokeLines]
    : [maxAskedPoints, maxAskedLines];
  const drawing = readDrawing(pointsIn, linesIn, errors, true);
  if (drawing === undefined) return undefined;
  const { points, stretches } = drawing;
  const before = errors.length;
  if (points.length < minStrokePoints || points.length > mostPoints) {
    errors.push({
      path: "/points",
      message: `${minStrokePoints} to ${mostPoints} points of a figure to draw`,
    });
  }
  if (stretches.length > mostLines) {
    errors.push({
      path: "/lines",
      message: `a figure to draw of at most ${mostLines} lines from point to point`,
    });
  }
  const near = tooNear(drawing);
  if (near !== undefined) {
    errors.push({
      path: "/points",
      message: `${near.point} further from the line from ${near.line.from} to ${near.line.to}, which passes it by: a third at least of the way between the two nearest points`,
    });
  }
  const [first] = stretches;
  const led = first === undefined ? new Set() : reached(stretches, first.from);
  if (points.some(({ name }) => !led.has(name))) {
    errors.push({
      path: "/lines",
      message: "a figure to draw in one piece, lines leading from every point to every other",
    });
  }
  return errors.length > before ? undefined : drawing;
}
