// What the picture of angles is once it is laid — its points, sides, angles and lengths with the room
// of each —, and the plane geometry its modules share, in degrees clockwise on the screen.
import type { Angles, AnglesGoal } from "../../kinds/dots/angles.js";
import type { Box, Point } from "../frame.js";
import type { SumLine } from "./under.js";

export interface LaidCorner {
  /** The angle as the scene spells it, and its part. */
  readonly at: string;
  readonly id: string;
  readonly vertex: Point;
  /** The direction of its first side, in degrees clockwise on the screen, and the turn to its second. */
  readonly from: number;
  readonly turn: number;
  readonly radius: number;
  /** How many arcs mark it; 0 where a small square does, of a right angle told. */
  readonly arcs: number;
  /** The middle of its number, and the room that has. */
  readonly label: Point;
  readonly size: Pick<Box, "width" | "height">;
  /** What the scene writes there: its degrees, its letter, a question, or nothing. */
  readonly words: string;
  /** What it comes to, where it is a whole number. */
  readonly value: number | null;
  /** The sector its arcs bound, and the one a finger taps, wider where a neighbour lies near. */
  readonly sector: readonly Point[];
  readonly shape: readonly Point[];
  readonly box: Box;
  readonly target: Box;
  /** Whether it is marked by the scene; else only an option's two equal sides show it. */
  readonly marked: boolean;
}

export interface LaidSide {
  /** The side by its two points, as its line has them, and its part. */
  readonly side: string;
  readonly id: string;
  readonly from: Point;
  readonly to: Point;
  /** Whether it is a stretch between neighbours, which is drawn and tapped; else a line whole. */
  readonly stretch: boolean;
  readonly ticks: number;
  /** Where its ticks stand, and where a learner's tick does. */
  readonly middle: Point;
  readonly own: Point;
  readonly outline: readonly Point[];
  readonly shape: readonly Point[];
  readonly target: Box;
}

/**
 * A length beside a side: its words, the middle and the size of their room, which holds the answer's
 * too, and, of a side of several stretches, the line beside them all that it is of.
 */
export interface LaidLength {
  readonly side: string;
  readonly at: Point;
  readonly size: Pick<Box, "width" | "height">;
  readonly words: string;
  readonly run: readonly [Point, Point] | null;
}

export interface LaidAngles {
  readonly angles: Angles;
  /** What the scene's goal asks of the picture; null where it has none. */
  readonly goal: AnglesGoal | null;
  readonly type: number;
  readonly name: number;
  readonly points: readonly {
    readonly name: string;
    readonly at: Point;
    readonly label: Point;
    readonly box: Box;
  }[];
  readonly sides: readonly LaidSide[];
  readonly corners: readonly LaidCorner[];
  readonly lengths: readonly LaidLength[];
  /** The arrowheads of parallel lines, each by its tip, its direction and how many it has. */
  readonly parallel: readonly {
    readonly at: Point;
    readonly way: number;
    readonly count: number;
  }[];
  readonly regular: readonly (readonly Point[])[];
  /** Room for a fan of an option's angles past its arcs. */
  readonly panel: Box;
  readonly sum: SumLine | null;
  /** The answer of a goal: the angle or the side it is written at, its number, and how it comes. */
  readonly answer: {
    readonly part: string;
    readonly words: string;
    readonly sum: string | null;
  } | null;
  /** Which taps the picture takes, each where the scene plays it and a finger tells its targets. */
  readonly taps: ReadonlySet<"prolong" | "carry" | "tick" | "fill">;
  readonly bottom: number;
}

/** The places along a side that are tried for a word or a mark, its middle first. */
export const ALONG = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74] as const;
/** The direction of degrees clockwise on the screen from the right, as far as one pixel. */
export const towards = (degrees: number): Point => ({
  x: Math.cos((degrees * Math.PI) / 180),
  y: Math.sin((degrees * Math.PI) / 180),
});

export const off = (at: Point, degrees: number, by: number): Point => {
  const way = towards(degrees);
  return { x: at.x + way.x * by, y: at.y + way.y * by };
};

/** The direction from one point to another in degrees. */
export const wayTo = (a: Point, b: Point): number =>
  (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;

export const between = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

export const long = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.y - a.y);

/** Whether two straight lines, each from a point to a point, cross. */
export function crosses(a: Point, b: Point, c: Point, d: Point): boolean {
  const side = (p: Point, q: Point, r: Point) =>
    Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);
}

/** The points along an arc round a point, no further apart than a polygon may leave them. */
export function arcPoints(at: Point, from: number, turn: number, radius: number): Point[] {
  const steps = Math.max(2, Math.min(28, Math.ceil(Math.abs(turn) / 12)));
  return Array.from({ length: steps + 1 }, (_, i) => off(at, from + (turn * i) / steps, radius));
}
