// Points at exact places with straight lines between them and the areas the lines bound, a scene of
// dots: `slide`, whose places are lengths of the statement and whose triangle's tip slides along a
// line, slide.ts; and `shares`, whose points divide lines in parts, so that an area is passed on from
// a triangle to its neighbour, shares.ts. Every place is a whole number of steps of one grid, as fine
// as the scene's fractions ask, so two areas are compared as they are, never as they are drawn. A
// figure is written by its corners, from the first letter of the alphabet on and towards the nearer
// of its two neighbours, so one figure has one name whichever way a scene spells it.
import { type Fraction, fraction, multiply } from "../../cores/arith.js";
import { crosses, cut, inside, type Place, stretchPart, turn, twiceArea } from "./pieces.js";
import type { Shares } from "./shares.js";
import type { Slide } from "./slide.js";

/** The fewest and the most points, whose letters a phone keeps apart, and the most lines. */
export const minRegionPoints = 2;
export const maxRegionPoints = 9;
export const maxRegionLines = 8;
/** The most figures outlined, areas told and lengths written. */
export const maxOutlines = 4;
export const maxTold = 8;
export const maxLengths = 8;
/** The most corners of a figure. */
export const maxRound = 8;
/** The greatest area and length told, and the greatest number of parts on a side of a point. */
export const maxRegionArea = 10_000;
export const maxRegionLength = 1_000;
export const maxPart = 6;
/** The finest grid the places may ask: past it a sum of products is no exact whole number. */
export const maxGrid = 60_000;

export const regionName = "^[A-Z]$";
export const regionSide = "^[A-Z]{2}$";
export const regionFigure = "^[A-Z]{3,8}$";

/** The part of a figure by its corners: "area:ABD". */
export const areaPart = (figure: string): string => `area:${figure}`;

/** A point on the grid, and where it is drawn, in units of the scene's own from the left and the top. */
export interface RegionPoint extends Place {
  readonly name: string;
  readonly left: number;
  readonly top: number;
}

/** A line divided in equal units, by its two ends, as the scene says it of a point on it. */
export interface Divided {
  readonly ends: string;
  readonly units: number;
}

export interface ToldArea {
  readonly figure: string;
  readonly area: number;
}

export interface Regions {
  readonly points: readonly RegionPoint[];
  /** The stretches drawn from the start, between neighbouring points, "AB". */
  readonly stretches: readonly string[];
  /** The lines of the scene that pass a point, by their ends: a side beside its stretches. */
  readonly sides: readonly string[];
  /** The lines whose equal units are marked. */
  readonly divided: readonly Divided[];
  readonly told: readonly ToldArea[];
  readonly lengths: readonly { readonly side: string; readonly length: number }[];
  readonly unit: string | null;
  /** The area of half a square of the grid, by which twice an area on it is an area of the scene. */
  readonly half: Fraction;
  readonly slide: Slide | null;
  readonly shares: Shares | null;
}

export type OfPoints = Pick<Regions, "points">;

export const pointOf = ({ points }: OfPoints, name: string): RegionPoint =>
  points.find((one) => one.name === name) as RegionPoint;

/** Two points as a side is spelled: in the order of the alphabet. */
export const sideOf = (a: string, b: string): string => (a < b ? a + b : b + a);

/** The part of a side by its two points. */
export const sidePartOf = (side: string): string =>
  stretchPart(side[0] as string, side[1] as string);

/** The points of a straight line from one point to another, in its order, its two ends among them. */
export function alongLine(on: OfPoints, side: string): string[] {
  const [a, b] = [...side].map((name) => pointOf(on, name)) as [RegionPoint, RegionPoint];
  const far = (p: Place) => (p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y);
  return on.points
    .filter((p) => turn(a, b, p) === 0 && far(p) >= 0 && far(p) <= far(b))
    .sort((p, q) => far(p) - far(q))
    .map((p) => p.name);
}

/** The stretches of a line between its neighbouring points, each as a side is spelled. */
export function stretchesAlong(on: OfPoints, side: string): string[] {
  const names = alongLine(on, side);
  return names.slice(1).map((name, i) => sideOf(names[i] as string, name));
}

/** The stretches of some lines, each once, in the lines' order. */
export const stretchesOver = (on: OfPoints, sides: readonly string[]): string[] => [
  ...new Set(sides.flatMap((side) => stretchesAlong(on, side))),
];

/** Whether a line between two points is drawn whole by some stretches. */
export const isDrawn = (on: OfPoints, stretches: readonly string[], side: string): boolean =>
  stretchesAlong(on, side).every((one) => stretches.includes(one));

/** The sides of a figure all round. */
export const roundOf = (figure: string): string[] =>
  [...figure].map((name, i) => sideOf(name, figure[(i + 1) % figure.length] as string));

/** Two stretches that cross where no point is; undefined where none do. */
export function crossing(on: OfPoints, stretches: readonly string[]): [string, string] | undefined {
  const ends = (one: string) =>
    [...one].map((name) => pointOf(on, name)) as [RegionPoint, RegionPoint];
  for (const [i, one] of stretches.entries()) {
    const other = stretches.slice(0, i).find((each) => crosses(...ends(one), ...ends(each)));
    if (other !== undefined) return [one, other];
  }
  return undefined;
}

const placesOf = (on: OfPoints, names: readonly string[]): RegionPoint[] =>
  names.map((name) => pointOf(on, name));

/** Twice the area of a figure in squares of the grid. */
export const twiceOfFigure = (on: OfPoints, figure: string): number => {
  const twice = twiceArea(placesOf(on, [...figure]));
  return twice < 0 ? -twice : twice;
};

/** The area of a figure as the scene measures it, exact. */
export const areaOfFigure = (regions: Pick<Regions, "points" | "half">, figure: string): Fraction =>
  multiply(fraction(twiceOfFigure(regions, figure)), regions.half);

/**
 * A figure as it is spelled, from the points round it: those its sides pass straight through left
 * out, from the first letter towards the nearer neighbour; undefined where they bound no figure, its
 * side running through a point of it or across another side.
 */
export function figureRound(on: OfPoints, names: readonly string[]): string | undefined {
  if (new Set(names).size < names.length || names.length < 3) return undefined;
  const at = (i: number) => names[(i + names.length) % names.length] as string;
  const [places, n] = [placesOf(on, names), names.length];
  const place = (i: number) => places[(i + n) % n] as RegionPoint;
  const corners = names.filter((_, i) => turn(place(i - 1), place(i), place(i + 1)) !== 0);
  if (corners.length < 3) return undefined;
  for (let i = 0; i < n; i++) {
    const side = at(i) + at(i + 1);
    if (alongLine(on, side).some((name) => !side.includes(name) && names.includes(name))) {
      return undefined;
    }
    for (let j = i + 2; j < n; j++) {
      if (crosses(place(i), place(i + 1), place(j), place(j + 1))) return undefined;
    }
  }
  const first = corners.indexOf([...corners].sort()[0] as string);
  const round = [...corners.slice(first), ...corners.slice(0, first)];
  const [, next] = round as [string, string];
  return (next < (round.at(-1) as string) ? round : [round[0], ...round.slice(1).reverse()]).join(
    "",
  );
}

/**
 * The pieces some stretches cut, each as a figure is spelled, from the left and then from the top; or
 * why they cut none that is read, as pieces.ts has it. Every point is on a stretch.
 */
export function piecesCut(
  on: OfPoints,
  stretches: readonly string[],
): string[] | "nested" | "touching" {
  const names = on.points.map(({ name }) => name);
  const made = cut(
    on.points,
    stretches.map((one) => [names.indexOf(one[0] as string), names.indexOf(one[1] as string)]),
  );
  return typeof made === "string"
    ? made
    : made.pieces.map(({ outline }) => figureRound(on, outline) as string);
}

/** Whether a piece lies in a figure whose every side is drawn: a place within the one is in the other. */
export function holdsPiece(on: OfPoints, figure: string, piece: string): boolean {
  const corners = placesOf(on, [...piece]);
  const n = corners.length;
  const way = twiceArea(corners) > 0;
  // A corner whose triangle with its two neighbours holds no other corner has its middle inside.
  for (const [i, tip] of corners.entries()) {
    const [a, b] = [corners[(i + n - 1) % n], corners[(i + 1) % n]] as [RegionPoint, RegionPoint];
    const ear = turn(a, tip, b) > 0 === way;
    const held = (p: Place) =>
      [turn(a, tip, p), turn(tip, b, p), turn(b, a, p)].every(
        (one) => one === 0 || one > 0 === way,
      );
    if (!ear || corners.some((p) => p !== a && p !== b && p !== tip && held(p))) continue;
    const middle = { x: a.x + b.x + tip.x, y: a.y + b.y + tip.y };
    const thrice = placesOf(on, [...figure]).map(({ x, y }) => ({ x: 3 * x, y: 3 * y }));
    return inside(middle, thrice);
  }
  return false;
}

/** The pieces that make a figure whole, in the order given; undefined where they leave a part of it. */
export function madeOf(
  on: OfPoints,
  pieces: readonly string[],
  figure: string,
): string[] | undefined {
  const inside = pieces.filter((piece) => holdsPiece(on, figure, piece));
  const held = inside.reduce((sum, piece) => sum + twiceOfFigure(on, piece), 0);
  return held === twiceOfFigure(on, figure) ? inside : undefined;
}

/** Whether every side of a figure is drawn by some stretches. */
export const isOutlined = (on: OfPoints, stretches: readonly string[], figure: string): boolean =>
  roundOf(figure).every((side) => isDrawn(on, stretches, side));

/** Whether a figure is one piece: its sides are drawn by some stretches, and none of them cuts it. */
export function isPlain(on: OfPoints, stretches: readonly string[], figure: string): boolean {
  if (!isOutlined(on, stretches, figure)) return false;
  const round = roundOf(figure).flatMap((side) => stretchesAlong(on, side));
  const corners = placesOf(on, [...figure]).map(({ x, y }) => ({ x: 2 * x, y: 2 * y }));
  return stretches.every((one) => {
    const [a, b] = placesOf(on, [...one]) as [RegionPoint, RegionPoint];
    return round.includes(one) || !inside({ x: a.x + b.x, y: a.y + b.y }, corners);
  });
}

/** The sides of the picture that are no stretch of it: those that pass a point. */
export const longOf = (on: OfPoints, sides: readonly string[]): string[] => [
  ...new Set(sides.filter((side) => alongLine(on, side).length > 2)),
];

/** Every triangle of three points of the picture, by its letters in the order of the alphabet. */
export const threesOf = (on: OfPoints): string[] => {
  const names = on.points.map(({ name }) => name).sort();
  return pairsOf(on).flatMap((two) =>
    names
      .slice(names.indexOf(two[1] as string) + 1)
      .filter((c) => twiceOfFigure(on, two + c) !== 0)
      .map((c) => two + c),
  );
};

/** Every two points of the picture, as a side is spelled. */
export const pairsOf = ({ points }: OfPoints): string[] => {
  const names = points.map(({ name }) => name).sort();
  return names.flatMap((a, i) => names.slice(i + 1).map((b) => a + b));
};
