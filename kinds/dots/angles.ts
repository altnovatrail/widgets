// Points and straight lines between them with angles marked at the points, a scene of dots: each
// angle told in degrees, by a letter, or not at all; angles and sides said to be equal; lines said
// to be parallel; lengths of sides; and regular figures, each of whose sides and angles are equal. A
// line may be drawn short of its end until the learner leads it on. What the angles come to is never
// read off the drawing but worked out from what is told, by anglesSolver.ts; the drawing says only on
// which side of a line an angle lies. anglesRead.ts reads the picture, and anglesPlay.ts plays it.
import type { Fraction } from "../../cores/arith.js";

/** The fewest and the most points, and the most lines, of which a phone keeps every letter apart. */
export const minAnglePoints = 3;
export const maxAnglePoints = 9;
export const minAngleLines = 2;
export const maxAngleLines = 12;

/** The greatest coordinate, and how near two points may stand, so that a finger tells them apart. */
export const maxPlace = 1_000;
export const minApart = 80;

/** The most angles marked, and the narrowest and the widest one a panel has room to mark. */
export const maxCorners = 12;
export const minDegrees = 10;
export const maxDegrees = 170;

/** The most groups of angles, of sides and of lines marked alike, each by a mark of its own. */
export const maxAlike = 2;
export const maxEqual = 3;
export const maxParallel = 2;
export const maxRegular = 3;

/** How many times its letter an angle may be, and the greatest length of a side. */
export const maxTimes = 9;
export const maxSideLength = 1_000;

/** The regular figures whose every angle is a whole number of degrees, by how many sides they have. */
export const regularSides = [3, 4, 5, 6, 8] as const;

export const anglePointPattern = "^[A-Z]$";
export const sidePattern = "^[A-Z]{2}$";
export const cornerPattern = "^[A-Z]{3}$";
export const lineWalkPattern = "^[A-Z]{2,9}$";
export const regularPattern = "^[A-Z]{3,8}$";
export const letterPattern = "^[a-z]$";

/** The part of an angle by its three points, the corner in the middle: "angle:BAC". */
export const anglePart = (at: string): string => `angle:${at}`;

export interface AnglePoint {
  readonly name: string;
  readonly x: number;
  readonly y: number;
}

/** A ray along a line of the scene from a point on it: the line by its place, and which way it goes. */
export interface Ray {
  readonly line: number;
  readonly forward: boolean;
}

/** An angle marked, as the scene spells it: its point in the middle, and the two rays it lies between. */
export interface Corner {
  readonly at: string;
  readonly rays: readonly [Ray, Ray];
  readonly degrees: number | null;
  /** The letter that names it and how many times the letter it is; null where it has none. */
  readonly letter: { readonly name: string; readonly times: number } | null;
}

/** A number worked out from those the scene tells: so many of each, and a rest of half turns. */
export interface Worked {
  readonly value: Fraction;
  readonly terms: readonly { readonly of: number; readonly by: Fraction }[];
  readonly rest: Fraction;
}

/** Three points joined two by two, with the angle at each where the scene settles it. */
export interface Joined {
  readonly points: readonly [string, string, string];
  readonly degrees: readonly (number | null)[];
  /** The two sides that are equal where just two are, each by its two points; null otherwise. */
  readonly equal: readonly [string, string] | null;
}

/** What the scene tells, as it is read, before anything is worked out from it. */
export interface Told {
  readonly points: readonly AnglePoint[];
  /** Each line by its points in order, "AEC". */
  readonly lines: readonly string[];
  /** The stretches at the ends of lines that are not drawn until the line is led on, "DE". */
  readonly ahead: readonly string[];
  readonly corners: readonly Corner[];
  /** Angles said to be equal, by their places in the list of them. */
  readonly alike: readonly (readonly number[])[];
  /** Sides said to be equal, each by its two points. */
  readonly equal: readonly (readonly string[])[];
  /** Lines said to be parallel, by their places. */
  readonly parallel: readonly (readonly number[])[];
  readonly lengths: readonly { readonly side: string; readonly length: number }[];
  readonly unit: string | null;
  /** Regular figures, each by its points all round. */
  readonly regular: readonly string[];
}

export interface Angles extends Told {
  /** What each angle marked comes to, in their order; null where what is told does not settle it. */
  readonly worked: readonly (Worked | null)[];
  /**
   * Which angles marked are equal whatever the numbers told are — across a point, at two parallel
   * lines, across from equal sides —, each by the first of those it equals.
   */
  readonly classes: readonly number[];
  /** What the sides come to, each two points of one line, in the lines' order. */
  readonly sides: readonly { readonly side: string; readonly worked: Worked }[];
  readonly triangles: readonly Joined[];
}

/** What a goal asks: an angle or a side, two equal sides of a triangle, or a move made. */
export type AnglesGoal =
  | { readonly angle: string }
  | { readonly side: string }
  | { readonly equalSides: string }
  | { readonly prolong: string }
  | { readonly carry: string };

/** The line two points are both on, by its place, and the way from the first to the second. */
export function rayOf(lines: readonly string[], from: string, to: string): Ray | undefined {
  const line = lines.findIndex((one) => one.includes(from) && one.includes(to));
  return line === -1 || from === to
    ? undefined
    : {
        line,
        forward: (lines[line] as string).indexOf(from) < (lines[line] as string).indexOf(to),
      };
}

/** A side by its two points as its line has them in order, or undefined where no line joins them. */
export function sideOn(lines: readonly string[], side: string): string | undefined {
  const [from, to] = [...side] as [string, string];
  const ray = rayOf(lines, from, to);
  return ray === undefined ? undefined : ray.forward ? from + to : to + from;
}

/** The neighbouring points of a line, two by two, in its order: the stretches it is drawn by. */
export const stretchesOn = (line: string): string[] =>
  [...line].slice(1).map((name, i) => `${line[i]}${name}`);

/** Every stretch of the picture, line by line. */
export const stretchesOf = ({ lines }: Pick<Told, "lines">): string[] => lines.flatMap(stretchesOn);

/**
 * The sides of the picture, each a part of its own: every stretch, then every longer side between two
 * points of one line, as a scene tells its length, asks it or has it the side of a triangle.
 */
export const sidesOf = ({ lines }: Pick<Told, "lines">): string[] => [
  ...stretchesOf({ lines }),
  ...lines.flatMap((line) =>
    [...line].flatMap((from, i) => [...line.slice(i + 2)].map((to) => `${from}${to}`)),
  ),
];

/** The stretches a side is made of, by the side as its line has it. */
export function stretchesBy({ lines }: Pick<Told, "lines">, side: string): string[] {
  const line = lines.find((one) => sideOn([one], side) === side) as string;
  return stretchesOn(
    line.slice(line.indexOf(side[0] as string), line.indexOf(side[1] as string) + 1),
  );
}

/** The place of an angle among those marked, whichever of its two sides is named first; or −1. */
export const cornerAt = ({ corners }: Pick<Told, "corners">, at: unknown): number =>
  typeof at === "string" && at.search(new RegExp(cornerPattern)) !== -1
    ? corners.findIndex((one) => one.at === at || one.at === [...at].reverse().join(""))
    : -1;

/** The direction of an arrow in degrees from 0 to 360, by operations every engine rounds alike. */
export function heading(dx: number, dy: number): number {
  const [wide, tall] = [Math.abs(dx), Math.abs(dy)];
  let slope = Math.min(wide, tall) / Math.max(wide, tall);
  // Halving the angle three times leaves a slope so small that a few terms of the series do.
  for (let i = 0; i < 3; i++) slope /= 1 + Math.sqrt(1 + slope * slope);
  let sum = 0;
  let power = slope;
  for (let odd = 1; odd < 16; odd += 2) {
    sum += (odd % 4 === 1 ? power : -power) / odd;
    power *= slope * slope;
  }
  const steep = (sum * 8 * 180) / Math.PI;
  const quarter = tall > wide ? 90 - steep : steep;
  const half = dx < 0 ? 180 - quarter : quarter;
  return dy < 0 ? (360 - half) % 360 : half;
}

/** The turn from one direction to another, in degrees over −180 up to 180. */
export function turnTo(from: number, to: number): number {
  const turn = (((to - from) % 360) + 360) % 360;
  return turn > 180 ? turn - 360 : turn;
}

export const pointNamed = (points: readonly AnglePoint[], name: string): AnglePoint =>
  points.find((one) => one.name === name) as AnglePoint;

export const far = (a: AnglePoint, b: AnglePoint): number => {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  return Math.sqrt(dx * dx + dy * dy);
};

/** The direction of each line from its first point to its last, in degrees, as it is drawn. */
export const headingsOf = ({ points, lines }: Pick<Told, "points" | "lines">): number[] =>
  lines.map((line) => {
    const [a, b] = [line[0], line[line.length - 1]].map((name) =>
      pointNamed(points, name as string),
    ) as [AnglePoint, AnglePoint];
    return heading(b.x - a.x, b.y - a.y);
  });

/** How wide the angle between two rays is drawn, in degrees. */
export const drawnWide = (headings: readonly number[], [a, b]: readonly [Ray, Ray]): number => {
  const [from, to] = [a, b].map(
    ({ line, forward }) => (headings[line] as number) + (forward ? 0 : 180),
  ) as [number, number];
  return Math.abs(turnTo(from, to));
};

/** The sides of a figure by its points all round, the last back to the first. */
export const roundSides = (figure: string): string[] =>
  [...figure].map((name, i) => `${name}${figure[(i + 1) % figure.length]}`);

/** The angles of a figure by its points all round, each between its two sides. */
export const roundCorners = (figure: string): string[] =>
  [...figure].map((name, i) => {
    const [before, after] = [i + figure.length - 1, i + 1].map((at) => figure[at % figure.length]);
    return `${before}${name}${after}`;
  });

/** How many degrees each angle of a regular figure of so many sides is. */
export const regularDegrees = (sides: number): number => ((sides - 2) * 180) / sides;
