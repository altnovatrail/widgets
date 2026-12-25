// The area of a plane figure of dots by its lengths: of the whole, of the rectangles that lie
// inside it, as a rug on a floor, and of what is left between. The figure's sides run across and
// down, and its area is worked out from the lengths told of them, never from the corners, which
// only lay the picture out. A path of one width round the one rectangle inside a rectangle tells
// the outer lengths by the inner ones and back, each twice the width apart, since the path lies at
// both ends.
import { array, integer, object, pointer } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { meet, sidesOf } from "./bands.js";
import { type Place, inside as within } from "./pieces.js";
import { readPlace } from "./place.js";
import { maxLength, minLength, type Plane, type Told, type Way, wayOf, ways } from "./plane.js";

/** The most rectangles inside a figure: two beds of a garden. */
export const maxInside = 2;

/** The sides of a path round a rectangle, clockwise from the top: its strips. */
export const strips = ["top", "right", "bottom", "left"] as const;
export type Strip = (typeof strips)[number];

/** The part of a rectangle inside, by its number, and of a strip of the path. */
export const insidePart = (number: number): string => `inside-${number}`;
export const stripPart = (strip: Strip): string => `path-${strip}`;

/**
 * The longest side of a figure whose squares are drawn: past it a phone's squares are too small to
 * count.
 */
export const maxGrid = 12;

/**
 * How thin a path is drawn at the least, as the figure's width and height by it: its width is
 * written in its strip, and a phone lays the figure no larger than leaves the words room so.
 */
export const thinnest = { across: 9, down: 7 } as const;

/**
 * What is asked of the area: the whole figure's, the rectangles' inside it, or what lies between.
 */
export const areaOf = ["whole", "inside", "between"] as const;
export type AreaOf = (typeof areaOf)[number];

/**
 * A rectangle inside the figure: its corners at the top left and the bottom right, and its lengths,
 * null where the picture gives none.
 */
export interface Inside {
  /** Its number from 1, in the scene's order. */
  readonly number: number;
  readonly from: Place;
  readonly to: Place;
  readonly across: number | null;
  readonly down: number | null;
}

const spread = (values: readonly number[]): number => Math.max(...values) - Math.min(...values);

/** The lengths of a rectangle inside, null where nothing tells one. */
export type InsideTold = Readonly<Record<Way, number | null>>;

/** Whether every square of the drawing a rectangle covers is the figure's. */
function covers(corners: readonly Place[], { from, to }: Pick<Inside, "from" | "to">): boolean {
  // Twice every place, so that a square's middle is whole.
  const twice = corners.map(({ x, y }) => ({ x: 2 * x, y: 2 * y }));
  for (let x = from.x; x < to.x; x++) {
    for (let y = from.y; y < to.y; y++) {
      if (!within({ x: 2 * x + 1, y: 2 * y + 1 }, twice)) return false;
    }
  }
  return true;
}

/**
 * The rectangles inside as the scene writes them, each by two corners and its lengths: within the
 * figure and apart from one another.
 */
export function readInside(
  value: unknown,
  corners: readonly Place[],
  errors: SceneError[],
): Inside[] | undefined {
  const items = array(value, "/plane/inside", errors, 1, maxInside);
  if (items === undefined) return undefined;
  const all: Inside[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer("/plane/inside", i);
    const members = object(item, at, errors, ["from", "to"], ways);
    if (members === undefined) return undefined;
    const from = readPlace(members.from, pointer(at, "from"), errors);
    const to = readPlace(members.to, pointer(at, "to"), errors);
    const length = (way: Way) =>
      Object.hasOwn(members, way)
        ? integer(members[way], pointer(at, way), errors, minLength, maxLength)
        : null;
    const [across, down] = [length("across"), length("down")];
    if (from === undefined || to === undefined || across === undefined || down === undefined) {
      return undefined;
    }
    const message =
      from.x >= to.x || from.y >= to.y
        ? "a rectangle by its corners at the top left and at the bottom right"
        : !covers(corners, { from, to })
          ? "a rectangle inside the figure"
          : all.some(
                (one) =>
                  from.x <= one.to.x &&
                  one.from.x <= to.x &&
                  from.y <= one.to.y &&
                  one.from.y <= to.y,
              )
            ? "a rectangle apart from the other"
            : undefined;
    if (message !== undefined) {
      errors.push({ path: at, message });
      return undefined;
    }
    all.push({ number: i + 1, from, to, across, down });
  }
  return all;
}

/**
 * The width of a path round the one rectangle inside a rectangle: drawn alike at its four sides,
 * and wide enough to tap.
 */
export function readPath(
  value: unknown,
  corners: readonly Place[],
  inside: readonly Inside[],
  errors: SceneError[],
): number | undefined {
  const width = integer(value, "/plane/path", errors, minLength, maxLength);
  if (width === undefined) return undefined;
  const [xs, ys] = [corners.map((c) => c.x), corners.map((c) => c.y)];
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const [bed, ...more] = inside;
  const drawn = bed === undefined ? 0 : bed.from.x - left;
  const even =
    bed !== undefined &&
    [bed.from.y - top, right - bed.to.x, bottom - bed.to.y].every((one) => one === drawn);
  const message =
    corners.length !== 4 || more.length > 0 || drawn === 0 || !even
      ? "a path round the one rectangle inside a rectangle, drawn as wide at each of its sides"
      : drawn * thinnest.across < right - left || drawn * thinnest.down < bottom - top
        ? "a path with room for its width in it: drawn at least a ninth of the figure's width and a seventh of its height"
        : undefined;
  if (message !== undefined) {
    errors.push({ path: "/plane/path", message });
    return undefined;
  }
  return width;
}

/**
 * Why the squares of the unit are not to be drawn on the figure, a side of a square one step of the
 * corners' places: a length told, of a side, of a rectangle inside or of the path, that is not the
 * steps it is drawn, or a figure too long to count along. Undefined where they are.
 */
export function ungridded(plane: Plane, lengths: readonly (number | null)[]): string | undefined {
  const off = (length: number | null, drawn: number) => length !== null && length !== drawn;
  const long = (from: Place, to: Place) => Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
  const told = insideTold(plane, lengths);
  if (
    !plane.square ||
    plane.sides.some(({ from, to }, i) => off(lengths[i] ?? null, long(from, to))) ||
    plane.inside.some(
      ({ from, to }, i) =>
        off(told[i]?.across ?? null, to.x - from.x) || off(told[i]?.down ?? null, to.y - from.y),
    ) ||
    off(plane.path, (plane.inside[0]?.from.x ?? 0) - Math.min(...plane.corners.map((c) => c.x)))
  ) {
    return "a figure whose every length is as many squares as it is drawn";
  }
  return Math.max(...plane.sides.map(({ from, to }) => long(from, to))) > maxGrid
    ? `a figure no longer than ${maxGrid} squares`
    : undefined;
}

/**
 * Why a rectangle inside has no room for the words of its lengths on a phone, where the figure's
 * longer side is laid some 180 CSS pixels long: a figure or a letter of the words takes a twentieth
 * of it across, with the room round them, and two lengths one under the other a quarter of it down.
 * Undefined where every one has.
 */
export function cramped(plane: Plane, lengths: readonly (number | null)[]): SceneError | undefined {
  const long = Math.max(
    spread(plane.corners.map((c) => c.x)),
    spread(plane.corners.map((c) => c.y)),
  );
  for (const [i, told] of insideTold(plane, lengths).entries()) {
    const { from, to } = plane.inside[i] as Inside;
    const words = ways.flatMap((way) =>
      told[way] === null ? [] : [String(told[way]).length + (plane.unit?.length ?? 0)],
    );
    const across = Math.ceil(((Math.max(0, ...words) + 2) * long) / 20);
    const down = Math.ceil(long / 4);
    if (words.length > 0 && (to.x - from.x < across || to.y - from.y < down)) {
      return {
        path: pointer("/plane/inside", i),
        message: `a rectangle with room for its lengths in it: drawn at least ${across} across and ${down} down`,
      };
    }
  }
  return undefined;
}

/**
 * The length of an outer side the path tells, by the way it runs; null where there is no path, or
 * the rectangle inside has no such length.
 */
export function pathed(plane: Plane, way: Way | null): number | null {
  const length = way === null ? null : (plane.inside[0]?.[way] ?? null);
  return plane.path === null || length === null ? null : length + 2 * plane.path;
}

/**
 * The lengths of each rectangle inside: those the picture gives, or, of one with a path round it,
 * the outer ones less the path at both ends.
 */
export function insideTold(
  plane: Plane,
  lengths: readonly (number | null)[],
): readonly InsideTold[] {
  const by = (one: Inside, way: Way): number | null => {
    if (one[way] !== null || plane.path === null) return one[way];
    const side = plane.sides.findIndex((s, i) => wayOf(s) === way && (lengths[i] ?? null) !== null);
    return side === -1 ? null : (lengths[side] as number) - 2 * plane.path;
  };
  return plane.inside.map((one) => ({ across: by(one, "across"), down: by(one, "down") }));
}

/**
 * The figure's corners as its lengths lay them, the first at the origin; null where a side's length
 * is not told.
 */
function placed(plane: Plane, lengths: readonly (number | null)[]): Place[] | null {
  if (lengths.some((length) => length === null)) return null;
  let at: Place = { x: 0, y: 0 };
  return plane.sides.map(({ from, to }, i) => {
    const here = at;
    const long = lengths[i] as number;
    at = {
      x: at.x + Math.sign(to.x - from.x) * long,
      y: at.y + Math.sign(to.y - from.y) * long,
    };
    return here;
  });
}

/** Why the rectangles inside do not fit the lengths told of the figure; undefined where they do. */
export function misfit(plane: Plane, lengths: readonly (number | null)[]): string | undefined {
  const corners = placed(plane, lengths);
  const box = corners && {
    across: spread(corners.map((c) => c.x)),
    down: spread(corners.map((c) => c.y)),
  };
  for (const [i, told] of insideTold(plane, lengths).entries()) {
    for (const way of ways) {
      const length = told[way];
      const outer = plane.sides.findIndex(
        (side, j) => wayOf(side) === way && (lengths[j] ?? null) !== null,
      );
      const by = pathed(plane, way);
      if (length !== null && length <= 0) {
        return `lengths the path fits: the rectangle inside would be ${length} ${way}`;
      }
      if (by !== null && outer !== -1 && lengths[outer] !== by) {
        return `lengths the path fits: side ${outer + 1} would be ${by}`;
      }
      if (length !== null && box !== null && length > box[way]) {
        return `lengths the figure holds: rectangle ${i + 1} inside is ${length} ${way}, the figure ${box[way]}`;
      }
    }
  }
  return undefined;
}

/**
 * The rectangles a figure is cut into by lines across at each of its corners, those one over
 * another of one width joined, each its length across and its length down: what a child cuts it
 * into to count it row by row.
 */
export function rectanglesOf(corners: readonly Place[]): readonly (readonly [number, number])[] {
  const heights = [...new Set(corners.map((c) => c.y))].sort((a, b) => a - b);
  const upright = sidesOf(corners).filter(([a, b]) => a.x === b.x);
  const cut: { from: number; to: number; top: number; bottom: number }[] = [];
  for (const [i, bottom] of heights.slice(1).entries()) {
    const top = heights[i] as number;
    const xs = upright
      .filter(([a, b]) => Math.min(a.y, b.y) <= top && Math.max(a.y, b.y) >= bottom)
      .map(([a]) => a.x)
      .sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const [from, to] = [xs[k] as number, xs[k + 1] as number];
      const over = cut.find((one) => one.from === from && one.to === to && one.bottom === top);
      if (over === undefined) cut.push({ from, to, top, bottom });
      else over.bottom = bottom;
    }
  }
  return cut.map(({ from, to, top, bottom }) => [to - from, bottom - top]);
}

const covered = (rectangles: readonly (readonly [number, number])[]): number =>
  rectangles.reduce((sum, [across, down]) => sum + across * down, 0);

/**
 * Whether two sides of a figure that share no corner meet: the lengths told make it cross itself.
 */
function crossed(corners: readonly Place[]): boolean {
  const sides = sidesOf(corners);
  return sides.some(([a, b], i) =>
    sides.some(
      ([c, d], j) => j > i + 1 && !(i === 0 && j === sides.length - 1) && meet(a, b, c, d),
    ),
  );
}

/**
 * The area asked of a figure, in the squares of its unit, by the lengths told: undefined with its
 * error added where they do not tell it. Its witness gives the rectangles the figure is cut into
 * and those inside it, as far as the area asked needs them, each length by width.
 */
export function areaAsked(
  plane: Plane,
  read: Told,
  of: AreaOf,
  errors: SceneError[],
): { readonly value: number; readonly witness: { readonly [member: string]: Json } } | undefined {
  const refused = (message: string) => {
    errors.push({ path: "/goal/area", message });
    return undefined;
  };
  if (!plane.square) return refused("a figure whose every side runs across or down");
  if (of !== "whole" && plane.inside.length === 0) {
    return refused("the whole figure: it has no rectangle inside");
  }
  const corners = of === "inside" ? [] : placed(plane, read.lengths);
  if (corners === null) return refused("a figure whose lengths given tell every side of it");
  if (crossed(corners)) return refused("lengths that lay the figure's sides touching at no place");
  const inner = of === "whole" ? [] : insideTold(plane, read.lengths);
  if (inner.some(({ across, down }) => across === null || down === null)) {
    return refused("rectangles inside whose lengths are told");
  }
  const rectangles = rectanglesOf(corners);
  const beds = inner.map(({ across, down }) => [across as number, down as number] as const);
  const value = of === "inside" ? covered(beds) : covered(rectangles) - covered(beds);
  if (value <= 0) return refused("rectangles inside smaller than the figure");
  const json = (list: readonly (readonly [number, number])[]) => list.map((one) => [...one]);
  return {
    value,
    witness: {
      ...(of === "inside" ? {} : { rectangles: json(rectangles) }),
      ...(of === "whole" ? {} : { inside: json(beds) }),
    },
  };
}

/**
 * The asked side of a rectangle whose area the statement gives: undefined with its error added
 * where the side across from it is not told, or does not share the area.
 */
export function sideByArea(
  plane: Plane,
  read: Told,
  area: number,
  errors: SceneError[],
): Told | undefined {
  const asked = plane.sides[(plane.asked as number) - 1] as Plane["sides"][number];
  const other = plane.sides.findIndex(
    (side, i) => wayOf(side) !== wayOf(asked) && (read.lengths[i] ?? null) !== null,
  );
  const width = other === -1 ? null : (read.lengths[other] as number);
  const known = read.lengths[asked.number - 1] ?? null;
  const message =
    plane.corners.length !== 4 || !plane.square
      ? "a rectangle, whose length and width make its area"
      : width === null
        ? "a rectangle with one of its two lengths given"
        : area % width !== 0 || (known ?? area / width) !== area / width
          ? `an area its sides fit: ${width} by a whole number`
          : undefined;
  if (message !== undefined) {
    errors.push({ path: "/goal/side-length/area", message });
    return undefined;
  }
  if (known !== null) return read;
  const length = area / (width as number);
  const step = { side: asked.number, length, by: "area" as const, from: [other + 1] };
  return {
    lengths: plane.sides.map((side, i) =>
      wayOf(side) === wayOf(asked) ? length : (read.lengths[i] as number | null),
    ),
    steps: [...read.steps, step],
  };
}

/**
 * How many ends of the path an outer rectangle takes in each way, 0 to 2, where an option reckons
 * with it: its lengths across and down, each the inside's with the path at none, one or both of its
 * ends. Undefined where a length is none of those, or the figure has no path.
 */
export function pathEnds(
  plane: Plane,
  lengths: readonly (number | null)[],
  outer: readonly unknown[],
): Readonly<Record<Way, number>> | undefined {
  const [bed] = insideTold(plane, lengths);
  if (plane.path === null || bed === undefined || outer.length !== ways.length) return undefined;
  const path = plane.path;
  const [across, down] = ways.map((way, i) =>
    [0, 1, 2].find((ends) => bed[way] !== null && outer[i] === bed[way] + ends * path),
  );
  return across === undefined || down === undefined ? undefined : { across, down };
}
