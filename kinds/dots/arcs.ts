// A figure of squared paper with half circles on its sides, a scene of dots: each goes in, a
// hollow, or out, a bulge, and a bulge fills a hollow of its own radius and no other, so that round
// parts cancel and the area is the sheet's. In its place, a triangle with a square corner and a
// half circle on each of its sides, of which the one on the longest takes its part of the other
// two.
import { divide, type Fraction, fraction, multiply, subtract } from "../../cores/arith.js";
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { signed, sumOf, type WithPi, withPi, withPiText } from "./pi.js";

/** The sheet's least and greatest side, and the greatest leg of a triangle. */
export const minArcsSide = 2;
export const maxArcsSide = 8;
export const maxLeg = 24;
/** The most half circles on a sheet, and their greatest radius. */
export const maxHalfCircles = 4;
export const maxRadius = 3;

export const sheetEdges = ["left", "right", "top", "bottom"] as const;
type SheetEdge = (typeof sheetEdges)[number];
export const ways = ["in", "out"] as const;

/** A half circle on a side of the sheet, its middle so far from the side's left or upper end. */
export interface HalfCircle {
  readonly side: SheetEdge;
  readonly at: number;
  readonly radius: Fraction;
}

export interface Arcs {
  readonly of: "arcs";
  readonly sheet: readonly [number, number] | null;
  /** The triangle's legs, down and across, and its longest side; null beside a sheet. */
  readonly triangle: readonly [number, number, number] | null;
  /**
   * The half circles drawn out, and those drawn in, each in the scene's order. On a triangle, those
   * of the legs, and that of the longest side.
   */
  readonly bulges: readonly HalfCircle[];
  readonly hollows: readonly HalfCircle[];
}

export const SHAPE_PART = "shape";
export const bulgePart = (number: number): string => `bulge-${number}`;
export const hollowPart = (number: number): string => `hollow-${number}`;

/** For each hollow in order, the number of the bulge that fills it, or null. */
export type Fitted = readonly (number | null)[];

export type FitMove =
  { readonly fit: { readonly bulge: number; readonly hollow: number } } | { readonly back: number };

/** The half circles an option counts: the bulges it adds, and the hollows it takes away. */
export type ArcsSupposed = {
  readonly counted: { readonly bulges: readonly number[]; readonly hollows: readonly number[] };
};

type Read = HalfCircle & { readonly way: (typeof ways)[number] };

const across = (side: SheetEdge): boolean => side === "top" || side === "bottom";

/** Where a half circle's middle lies on the sheet, from its upper left corner. */
export function middleOf(
  [wide, high]: readonly [number, number],
  one: HalfCircle,
): [number, number] {
  const { side, at } = one;
  if (across(side)) return [at, side === "top" ? 0 : high];
  return [side === "left" ? 0 : wide, at];
}

/** Whether two half circles lie over one another: along one side, or both of them in the sheet. */
function overlap(sheet: readonly [number, number], a: Read, b: Read): boolean {
  const reach = a.radius.num + b.radius.num;
  if (a.side === b.side) return (a.at < b.at ? b.at - a.at : a.at - b.at) < reach;
  if (a.way === "out" || b.way === "out") return false;
  const [[ax, ay], [bx, by]] = [middleOf(sheet, a), middleOf(sheet, b)];
  return (ax - bx) * (ax - bx) + (ay - by) * (ay - by) <= reach * reach;
}

function readPart(
  value: unknown,
  path: string,
  sheet: readonly [number, number],
  errors: SceneError[],
): Read | undefined {
  const members = object(value, path, errors, ["side", "at", "radius", "way"]);
  if (members === undefined) return undefined;
  const at = (name: string) => pointer(path, name);
  const side = string(members.side, at("side"), errors, sheetEdges, "left, right, top or bottom");
  const way = string(members.way, at("way"), errors, ways, '"in" or "out"');
  const radius = integer(members.radius, at("radius"), errors, 1, maxRadius);
  const middle = integer(members.at, at("at"), errors, 1, maxArcsSide - 1);
  if (side === undefined || way === undefined || radius === undefined || middle === undefined) {
    return undefined;
  }
  const edge = side as SheetEdge;
  const [long, deep] = across(edge) ? sheet : [sheet[1], sheet[0]];
  if (middle < radius || middle + radius > long) {
    errors.push({ path: at("at"), message: `a half circle whose ends lie on its side of ${long}` });
    return undefined;
  }
  if (way === "in" && radius >= deep) {
    errors.push({ path: at("radius"), message: "a hollow that leaves the side across whole" });
    return undefined;
  }
  return { side: edge, at: middle, radius: fraction(radius), way: way as Read["way"] };
}

function readLengths(
  value: unknown,
  path: string,
  errors: SceneError[],
  least: number,
  most: number,
): [number, number] | undefined {
  const items = array(value, path, errors, 2, 2);
  const [a, b] = (items ?? []).map((one, i) => integer(one, pointer(path, i), errors, least, most));
  return a === undefined || b === undefined ? undefined : [a, b];
}

function readTriangleArcs(value: unknown, errors: SceneError[]): Arcs | undefined {
  const legs = readLengths(value, "/arcs/triangle", errors, 1, maxLeg);
  if (legs === undefined) return undefined;
  const [a, b] = legs;
  const square = a * a + b * b;
  let long = 1;
  while (long * long < square) long += 1;
  if (long * long !== square) {
    errors.push({
      path: "/arcs/triangle",
      message: "two legs whose longest side is a whole number",
    });
    return undefined;
  }
  const on = (side: SheetEdge, length: number): HalfCircle => ({
    side,
    at: 0,
    radius: fraction(length, 2),
  });
  return {
    of: "arcs",
    sheet: null,
    triangle: [a, b, long],
    bulges: [on("left", a), on("bottom", b)],
    hollows: [on("right", long)],
  };
}

/**
 * A figure with its half circles read from a scene; undefined with its errors added where it is
 * none.
 */
export function readArcs(value: unknown, errors: SceneError[]): Arcs | undefined {
  if (isObject(value) && Object.hasOwn(value, "triangle")) {
    const members = object(value, "/arcs", errors, ["triangle"]);
    return members && readTriangleArcs(members.triangle, errors);
  }
  const members = object(value, "/arcs", errors, ["sheet", "parts"]);
  if (members === undefined) return undefined;
  const sheet = readLengths(members.sheet, "/arcs/sheet", errors, minArcsSide, maxArcsSide);
  const items = array(members.parts, "/arcs/parts", errors, 1, maxHalfCircles);
  if (sheet === undefined || items === undefined) return undefined;
  const parts: Read[] = [];
  for (const [i, item] of items.entries()) {
    const path = pointer("/arcs/parts", i);
    const part = readPart(item, path, sheet, errors);
    if (part === undefined) return undefined;
    if (parts.some((one) => overlap(sheet, one, part))) {
      errors.push({ path, message: "a half circle that lies over no other" });
      return undefined;
    }
    parts.push(part);
  }
  const going = (way: Read["way"]): HalfCircle[] =>
    parts.filter((one) => one.way === way).map(({ side, at, radius }) => ({ side, at, radius }));
  return { of: "arcs", sheet, triangle: null, bulges: going("out"), hollows: going("in") };
}

/** Half a circle's area in π: half the square of its radius. */
const halfArea = ({ radius }: HalfCircle): Fraction =>
  divide(multiply(radius, radius), fraction(2));

/** The figure's own area without its half circles: of the sheet, or of the triangle. */
export const plainArea = ({ sheet, triangle }: Arcs): Fraction =>
  sheet === null
    ? fraction((triangle?.[0] ?? 0) * (triangle?.[1] ?? 0), 2)
    : fraction(sheet[0] * sheet[1]);

/**
 * What an option's half circles make of the figure: every one of them, those of the figure itself.
 */
export function countedArea(arcs: Arcs, { bulges, hollows }: ArcsSupposed["counted"]): WithPi {
  const areas = (of: readonly HalfCircle[], numbers: readonly number[]) =>
    sumOf(numbers.map((number) => halfArea(of[number - 1] as HalfCircle)));
  const pi = subtract(areas(arcs.bulges, bulges), areas(arcs.hollows, hollows));
  return withPi(plainArea(arcs), pi);
}

export const everyOne = ({ bulges, hollows }: Arcs): ArcsSupposed["counted"] => ({
  bulges: bulges.map((_, i) => i + 1),
  hollows: hollows.map((_, i) => i + 1),
});

/**
 * An option's area as a sum: the figure, less each hollow it counts and with each bulge, and what
 * they come to where that is shorter.
 */
export function countedText(arcs: Arcs, counted: ArcsSupposed["counted"]): string {
  const { bulges, hollows } = counted;
  const less = hollows.map((number) =>
    subtract(fraction(0), halfArea(arcs.hollows[number - 1] as HalfCircle)),
  );
  const more = bulges.map((number) => halfArea(arcs.bulges[number - 1] as HalfCircle));
  const plain = withPiText(withPi(plainArea(arcs), fraction(0)));
  const sum = [...less, ...more].reduce((text, pi) => signed(text, pi), plain);
  const come = withPiText(countedArea(arcs, counted));
  return sum === come ? sum : `${sum} = ${come}`;
}

const fits = (arcs: Arcs, bulge: number, hollow: number): boolean =>
  arcs.bulges[bulge - 1]?.radius.num === arcs.hollows[hollow - 1]?.radius.num;

/**
 * The bulges a state holds moved, by their hollows. From outside the kind, what fits no hollow
 * counts as none.
 */
export function fittedOf(arcs: Arcs, value: unknown): Fitted {
  const list = Array.isArray(value) ? value : [];
  const held: (number | null)[] = [];
  for (const [i] of arcs.hollows.entries()) {
    const bulge: unknown = list[i];
    const is = typeof bulge === "number" && arcs.bulges[bulge - 1] !== undefined;
    held.push(is && !held.includes(bulge) && fits(arcs, bulge, i + 1) ? bulge : null);
  }
  return held;
}

/**
 * A bulge moved into a hollow of its radius, or taken back to its side; or the code of its refusal.
 */
export function playFit(
  arcs: Arcs,
  fitted: Fitted,
  name: "fit" | "back",
  value: unknown,
): Fitted | string {
  if (name === "back") {
    if (!Number.isInteger(value)) return "not-a-move";
    if (arcs.bulges[(value as number) - 1] === undefined) return "no-bulge";
    return fitted.includes(value as number)
      ? fitted.map((bulge) => (bulge === value ? null : bulge))
      : "not-moved";
  }
  if (!isObject(value) || Object.keys(value).sort().join() !== "bulge,hollow") return "not-a-move";
  const { bulge, hollow } = value as { bulge: number; hollow: number };
  if (!Number.isInteger(bulge) || arcs.bulges[bulge - 1] === undefined) return "no-bulge";
  if (!Number.isInteger(hollow) || arcs.hollows[hollow - 1] === undefined) return "no-hollow";
  if (fitted.includes(bulge)) return "moved";
  if (fitted[hollow - 1] !== null) return "filled";
  if (!fits(arcs, bulge, hollow)) return "other-radius";
  return fitted.map((one, i) => (i === hollow - 1 ? bulge : one));
}

/**
 * Every bulge that may fill a hollow asked that is not filled yet. Where each of its radius lies in
 * a hollow that is not asked, the first of them is taken back.
 */
export function fitsOn(arcs: Arcs, fitted: Fitted, asked: readonly number[]): FitMove[] {
  const empty = asked.filter((hollow) => fitted[hollow - 1] === null);
  const into = empty.flatMap((hollow) =>
    arcs.bulges
      .map((_, i) => i + 1)
      .filter((bulge) => !fitted.includes(bulge) && fits(arcs, bulge, hollow))
      .map((bulge): FitMove => ({ fit: { bulge, hollow } })),
  );
  if (into.length > 0) return into;
  const astray = fitted.find(
    (bulge, i) =>
      bulge !== null && !asked.includes(i + 1) && empty.some((one) => fits(arcs, bulge, one)),
  );
  return astray === undefined || astray === null ? [] : [{ back: astray }];
}

/** Whether the bulges fill every hollow of a list together, each of its own radius. */
export const mayFill = (arcs: Arcs, hollows: readonly number[]): boolean =>
  hollows.every((hollow) => {
    const same = (of: readonly HalfCircle[]) =>
      of.filter(({ radius }) => radius.num === arcs.hollows[hollow - 1]?.radius.num).length;
    return same(hollows.map((one) => arcs.hollows[one - 1] as HalfCircle)) <= same(arcs.bulges);
  });

/** The numbers a list names, each once and in order; undefined where it holds another thing. */
export function numbersOf(value: unknown, most: number): number[] | undefined {
  if (!Array.isArray(value) || new Set(value).size < value.length) return undefined;
  const numbers = Array.from({ length: most }, (_, i) => i + 1).filter((one) =>
    value.includes(one),
  );
  return numbers.length === value.length ? numbers : undefined;
}

/** The half circles an option counts, or the code of its refusal. */
export function supposedArcs(
  arcs: Arcs,
  value: Readonly<Record<string, unknown>>,
): ArcsSupposed | string {
  const { counted } = value;
  if (!isObject(counted) || Object.keys(counted).sort().join() !== "bulges,hollows") {
    return "not-a-move";
  }
  if (!Array.isArray(counted.bulges) || !Array.isArray(counted.hollows)) return "not-a-move";
  const bulges = numbersOf(counted.bulges, arcs.bulges.length);
  if (bulges === undefined) return "no-bulge";
  const hollows = numbersOf(counted.hollows, arcs.hollows.length);
  if (hollows === undefined) return "no-hollow";
  return bulges.length + hollows.length === 0 ? "not-a-move" : { counted: { bulges, hollows } };
}

/**
 * The area asked with its witness, a whole number; undefined with its error added where π stays in
 * it.
 */
export function arcsArea(
  arcs: Arcs,
  errors: SceneError[],
): { readonly value: number; readonly witness: { readonly [member: string]: Json } } | undefined {
  const all = everyOne(arcs);
  const { whole, pi } = countedArea(arcs, all);
  if (pi.num === 0 && whole.den === 1) {
    return { value: whole.num, witness: { sum: countedText(arcs, all) } };
  }
  const message = `half circles that cancel and leave a whole number: it comes to ${withPiText({ whole, pi })}`;
  errors.push({ path: "/goal/area", message });
  return undefined;
}
