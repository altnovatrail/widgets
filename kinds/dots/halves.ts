// A line with half circles on its pieces, above it and below, a scene of dots: dividing points part
// each side in pieces, and a half circle stands on every one. A half circle is half a π as long as
// the piece it stands on, so a side's way is half a π as long as the line wherever its points are.
import {
  compare,
  type Fraction,
  fraction,
  fractionText,
  parseFraction,
} from "../../cores/arith.js";
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { piText, sumOf } from "./pi.js";
import { readUnit } from "./regionsRead.js";

export const minHalvesLength = 4;
export const maxHalvesLength = 24;
/** The most dividing points of a side. */
export const maxDividing = 4;

export const halvesSides = ["above", "below"] as const;
export type HalvesSide = (typeof halvesSides)[number];

/**
 * Where the dividing points of each side stand, from the left; null for a side with no half
 * circles.
 */
export type Dots = Readonly<Record<HalvesSide, readonly number[] | null>>;

export interface Halves {
  readonly of: "halves";
  readonly length: number;
  readonly unit: string | null;
  readonly dots: Dots;
  /** The half circles whose lengths stand written from the start, by their parts. */
  readonly told: readonly string[];
  /** Whether each side's way is written under the picture as a sum, and drawn straightened. */
  readonly sum: boolean;
}

export const LINE_PART = "line";
/** A half circle by its side and its number from the left, a dividing point, and a side's sum. */
const arcPart = (side: HalvesSide, number: number): string => `${side}-${number}`;
export const dotPart = (side: HalvesSide, number: number): string => `dot-${side}-${number}`;
export const sumPart = (side: HalvesSide): string => `sum-${side}`;
export const arcPattern = "^(above|below)-[1-5]$";
export const dotPattern = "^dot-(above|below)-[1-4]$";

/** A half circle: its part, its side, the ends of its piece and its length in π. */
export interface Arc {
  readonly part: string;
  readonly side: HalvesSide;
  readonly from: number;
  readonly to: number;
  readonly pi: Fraction;
}

export type Written = readonly { readonly at: string; readonly pi: number }[];

export type HalvesMove =
  | { readonly shift: { readonly dot: string; readonly to: number } }
  | { readonly arc: { readonly at: string; readonly pi: number } };

/** The length an option takes for each half circle, in π, side by side. */
export type HalvesSupposed = {
  readonly taken: { readonly above?: readonly string[]; readonly below?: readonly string[] };
};

/** The most π an option takes one half circle for. */
export const maxTaken = 2 * maxHalvesLength;

const endsOf = (length: number, dots: readonly number[]): number[] => [0, ...dots, length];

export const sidesOf = (dots: Dots): HalvesSide[] =>
  halvesSides.filter((side) => dots[side] !== null);

/** The half circles of a side with its points where they stand. */
export function arcsOf({ length }: Pick<Halves, "length">, dots: Dots, side: HalvesSide): Arc[] {
  const places = dots[side];
  if (places === null) return [];
  const ends = endsOf(length, places);
  return ends.slice(1).map((to, i) => {
    const from = ends[i] as number;
    return { part: arcPart(side, i + 1), side, from, to, pi: fraction(to - from, 2) };
  });
}

export const allArcs = (halves: Halves, dots: Dots): Arc[] =>
  halvesSides.flatMap((side) => arcsOf(halves, dots, side));

/**
 * The lengths of a way as a sum: each half circle's, and what they come to where there are more.
 */
export function wayText(pieces: readonly Fraction[]): string {
  const sum = piText(sumOf(pieces));
  return pieces.length === 1 ? sum : `${pieces.map(piText).join(" + ")} = ${sum}`;
}

function readDots(
  value: unknown,
  path: string,
  length: number,
  errors: SceneError[],
): number[] | undefined {
  const items = array(value, path, errors, 0, maxDividing);
  if (items === undefined) return undefined;
  const dots: number[] = [];
  for (const [i, item] of items.entries()) {
    const at = integer(item, pointer(path, i), errors, 1, length - 1);
    if (at === undefined) return undefined;
    if (at <= (dots[i - 1] ?? 0)) {
      errors.push({ path: pointer(path, i), message: "a place to the right of the one before" });
      return undefined;
    }
    dots.push(at);
  }
  return dots;
}

/**
 * A line with its half circles read from a scene; undefined with its errors added where it is none.
 */
export function readHalves(value: unknown, errors: SceneError[]): Halves | undefined {
  const members = object(
    value,
    "/halves",
    errors,
    ["length"],
    ["unit", ...halvesSides, "told", "sum"],
  );
  if (members === undefined) return undefined;
  const length = integer(
    members.length,
    "/halves/length",
    errors,
    minHalvesLength,
    maxHalvesLength,
  );
  const unit = readUnit(members, "/halves", errors);
  if (length === undefined || unit === undefined) return undefined;
  const sideOf = (side: HalvesSide) =>
    Object.hasOwn(members, side)
      ? readDots(members[side], pointer("/halves", side), length, errors)
      : null;
  const [above, below] = [sideOf("above"), sideOf("below")];
  if (above === undefined || below === undefined) return undefined;
  if (above === null && below === null) {
    errors.push({ path: "/halves", message: "half circles above, below or on both sides" });
    return undefined;
  }
  if (Object.hasOwn(members, "sum") && members.sum !== true) {
    errors.push({ path: "/halves/sum", message: "true, or left out" });
    return undefined;
  }
  const dots = { above, below };
  const halves = { of: "halves", length, unit, dots, sum: members.sum === true } as const;
  const parts = allArcs({ ...halves, told: [] }, dots).map(({ part }) => part);
  const items = Object.hasOwn(members, "told")
    ? array(members.told, "/halves/told", errors, 1, parts.length)
    : [];
  if (items === undefined) return undefined;
  for (const [i, item] of items.entries()) {
    const path = pointer("/halves/told", i);
    if (string(item, path, errors, parts, "a half circle of the line") === undefined)
      return undefined;
    if (items.indexOf(item) < i) {
      errors.push({ path, message: "a half circle told once" });
      return undefined;
    }
  }
  return { ...halves, told: parts.filter((part) => items.includes(part)) };
}

/**
 * Where the points stand at a state. From outside the kind, a side whose points are no places in
 * order stands as it began.
 */
export function dotsOf({ length, dots }: Halves, value: unknown): Dots {
  const read = (side: HalvesSide): readonly number[] | null => {
    const start = dots[side];
    const held: unknown = isObject(value) ? value[side] : undefined;
    if (start === null || !Array.isArray(held) || held.length !== start.length) return start;
    const ends = endsOf(length, held as number[]);
    const inOrder = held.every(
      (at, i) => Number.isInteger(at) && at > (ends[i] as number) && at < (ends[i + 2] as number),
    );
    return inOrder ? (held as number[]) : start;
  };
  return { above: read("above"), below: read("below") };
}

/** The places between its neighbours a dividing point may stand at. */
export function spanOf(
  halves: Halves,
  dots: Dots,
  side: HalvesSide,
  number: number,
): [number, number] {
  const ends = endsOf(halves.length, dots[side] as readonly number[]);
  return [(ends[number - 1] as number) + 1, (ends[number + 1] as number) - 1];
}

/**
 * A dividing point by its part: its side and its number; undefined where the scene has none such.
 */
export function dotOf(
  dots: Dots,
  part: unknown,
): { readonly side: HalvesSide; readonly number: number } | undefined {
  for (const side of halvesSides) {
    const i = (dots[side] ?? []).findIndex((_, at) => dotPart(side, at + 1) === part);
    if (i !== -1) return { side, number: i + 1 };
  }
  return undefined;
}

/** A dividing point moved to another place between its neighbours; or the code of its refusal. */
export function playShift(halves: Halves, dots: Dots, value: unknown): Dots | string {
  if (!isObject(value) || Object.keys(value).sort().join() !== "dot,to") return "not-a-move";
  const dot = dotOf(dots, value.dot);
  if (dot === undefined) return "no-dot";
  const { side, number } = dot;
  const { to } = value as { to: number };
  const places = dots[side] as readonly number[];
  if (!Number.isInteger(to) || to <= 0 || to >= halves.length) return "no-place";
  if (to === places[number - 1]) return "there";
  const [least, most] = spanOf(halves, dots, side, number);
  if (to < least || to > most) return "past-dot";
  return { ...dots, [side]: places.map((at, i) => (i === number - 1 ? to : at)) };
}

/** The half circles whose lengths a learner writes: those not told. */
export const openArcs = (halves: Halves): Arc[] =>
  allArcs(halves, halves.dots).filter(({ part }) => !halves.told.includes(part));

/**
 * The lengths a state holds written, in the picture's order. From outside the kind, what the scene
 * lacks counts as none.
 */
export function writtenArcs(halves: Halves, box: readonly number[], value: unknown): Written {
  const list = Array.isArray(value) ? value.filter(isObject) : [];
  return openArcs(halves).flatMap(({ part, pi }) => {
    const held = list.find((one) => one.at === part && box.includes(one.pi as number));
    return held === undefined || pi.den !== 1 ? [] : [{ at: part, pi: held.pi as number }];
  });
}

/**
 * A half circle's length written, in place of another, or let go where the same stands; or the code
 * of its refusal.
 */
export function playArc(
  halves: Halves,
  written: Written,
  box: readonly number[],
  value: unknown,
): Written | string {
  if (!isObject(value) || Object.keys(value).sort().join() !== "at,pi") return "not-a-move";
  const { at, pi } = value as { at: string; pi: number };
  const arc = allArcs(halves, halves.dots).find(({ part }) => part === at);
  if (arc === undefined) return "no-arc";
  if (halves.told.includes(at)) return "known";
  if (arc.pi.den !== 1) return "half-pi";
  if (!box.includes(pi)) return "not-in-box";
  const again = written.some((one) => one.at === at && one.pi === pi);
  const others = written.filter((one) => one.at !== at);
  return writtenArcs(halves, box, again ? others : [...others, { at, pi }]);
}

/** The first half circle not written right yet, with its own length; undefined once each is. */
export const nextArc = (halves: Halves, written: Written): HalvesMove | undefined => {
  const open = openArcs(halves).find(
    ({ part, pi }) => !written.some((one) => one.at === part && one.pi === pi.num),
  );
  return open === undefined ? undefined : { arc: { at: open.part, pi: open.pi.num } };
};

/** Every order of some pieces along a line, as the places of the points between them. */
export function ordersOf(pieces: readonly number[]): number[][] {
  if (pieces.length <= 1) return [[]];
  return [...new Set(pieces)].flatMap((first) => {
    const at = pieces.indexOf(first);
    const rest = pieces.filter((_, i) => i !== at);
    return ordersOf(rest).map((places) => [first, ...places.map((place) => first + place)]);
  });
}

/** The pieces a side's points make, from the shortest. */
export const piecesOf = (halves: Halves, dots: Dots, side: HalvesSide): number[] =>
  arcsOf(halves, dots, side)
    .map(({ from, to }) => to - from)
    .sort((a, b) => a - b);

/**
 * The next point to move towards each order of the pieces asked: the first from the left that goes
 * straight to its place there, so that the graph grows by the ways to those orders alone. From one
 * order it leads on to the others, each of which answers too.
 */
export function shiftsOn(
  halves: Halves,
  dots: Dots,
  side: HalvesSide,
  pieces: readonly number[],
): HalvesMove[] {
  const held = dots[side] as readonly number[];
  const moves = new Map<string, HalvesMove>();
  for (const places of ordersOf(pieces)) {
    const number =
      places.findIndex((to, i) => {
        const [least, most] = spanOf(halves, dots, side, i + 1);
        return to !== held[i] && to >= least && to <= most;
      }) + 1;
    const to = places[number - 1];
    if (to === undefined) continue;
    moves.set(`${number}:${to}`, { shift: { dot: dotPart(side, number), to } });
  }
  return [...moves.values()];
}

/** The lengths an option takes, each a whole number of halves of π, or the code of its refusal. */
export function supposedHalves(
  halves: Halves,
  value: Readonly<Record<string, unknown>>,
): HalvesSupposed | string {
  const { taken } = value;
  if (!isObject(taken)) return "not-a-move";
  const names = Object.keys(taken);
  if (names.length === 0 || names.some((name) => name !== "above" && name !== "below")) {
    return "not-a-move";
  }
  const read: { above?: string[]; below?: string[] } = {};
  for (const side of halvesSides.filter((one) => names.includes(one))) {
    const list: unknown = taken[side];
    if (!Array.isArray(list) || list.length !== arcsOf(halves, halves.dots, side).length) {
      return "no-arc";
    }
    const lengths = list.map((one) => (typeof one === "string" ? parseFraction(one) : undefined));
    const good = lengths.every(
      (one) =>
        one !== undefined && one.num > 0 && one.den <= 2 && compare(one, fraction(maxTaken)) <= 0,
    );
    if (!good) return "not-a-move";
    read[side] = lengths.map((one) => fractionText(one as Fraction));
  }
  return { taken: read };
}
