// How the drawing moves, worked out apart from the document: the part of the sheet a fold turns
// over its line, seen from above as the prototype's flap turns in its view — the part narrows to
// the line, lifts, and comes down on the other side with its back up —, and how long each move
// takes. The logical state is the new version from the start: only its picture moves.
import { type GridLine, linePosition, UNIT } from "./geometry.js";

/** How long each part of a move takes, in milliseconds. */
export const DURATION = {
  /** The part laid over, from flat to down on the other side. */
  turn: 420,
  /** Pressed down, before the sheet opens again. */
  press: 220,
  /** Paint coming onto a cell. */
  ink: 300,
  /** A piece going to its cell. */
  step: 280,
  /** The camera turning. */
  camera: 320,
} as const;

/** Slow at both ends. */
export function ease(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
}

/**
 * The angle the part laid over has turned, from 0, flat, to π, down on the other side, at a time
 * since a fold began from the angle `from`: turned over, pressed, and, where the fold opens the
 * sheet again, turned back. Undefined once the fold is over.
 */
export function foldAngle(elapsed: number, from: number, opens: boolean): number | undefined {
  const turn = DURATION.turn * (1 - from / Math.PI);
  if (elapsed < turn) return from + (Math.PI - from) * ease(elapsed / turn);
  if (!opens) return undefined;
  if (elapsed < turn + DURATION.press) return Math.PI;
  const back = elapsed - turn - DURATION.press;
  if (back < DURATION.turn) return Math.PI * (1 - ease(back / DURATION.turn));
  return undefined;
}

/** How long a fold from the angle `from` takes, to its end. */
export function foldLength(from: number, opens: boolean): number {
  const turn = DURATION.turn * (1 - from / Math.PI);
  return opens ? turn + DURATION.press + DURATION.turn : turn;
}

/**
 * The transform of the part on a side of a line turned by an angle, as an SVG matrix: seen from
 * above, the part narrows across the line by the angle's cosine and lifts a little toward the top
 * left as it rises.
 */
export function flap(
  line: GridLine,
  angle: number,
): readonly [number, number, number, number, number, number] {
  const at = linePosition(line);
  const cos = Math.cos(angle);
  const lift = 0.12 * UNIT * Math.sin(angle);
  return line.vertical
    ? [cos, 0, 0, 1, at * (1 - cos), -lift]
    : [1, 0, 0, cos, -lift, at * (1 - cos)];
}

/** Whether the part turned by the angle shows its back. */
export function showsBack(angle: number): boolean {
  return Math.cos(angle) < 0;
}
