// A plane figure of dots drawn to scale, `"scaled": true`: every side is as long as it is drawn, so
// one length told — of a side, of a run, of the way round the figure or round a part of it — tells
// them all, and a side is said by the short ones, as the side of a square cut into three equal
// strips is three short sides of a strip. A part of the figure is a list of its sides, on the edge
// and inside it, in order round the part. Nothing here is searched: each length is its drawn length
// by one exact ratio, and a side's count of short sides is what the shortest of them goes into it.
import {
  compare,
  divide,
  type Fraction,
  fraction,
  fractionText,
  multiply,
} from "../../cores/arith.js";
import { array, pointer } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import type { Place } from "./pieces.js";
import { edgePart, innerPart, samePlace } from "./place.js";
import type { Plane, PlaneSide, Told } from "./plane.js";

/** The part of the panel that is the part of the figure. */
export const PART_PART = "part";

/** The fewest sides round a part, and the most: every side of a figure and every one inside it. */
export const minPartSides = 3;
export const maxPartSides = 20;

/** A side of the figure, on the edge or inside it, by its part. */
export interface NamedSide {
  readonly id: string;
  readonly from: Place;
  readonly to: Place;
}

/**
 * A part of the figure: its sides by their parts in order round it, and its corners in that order.
 */
export interface PlanePart {
  readonly sides: readonly string[];
  readonly corners: readonly Place[];
}

/** How long a side that runs across or down is drawn. */
export const drawnLength = ({ from, to }: { readonly from: Place; readonly to: Place }): number =>
  Math.abs(to.x - from.x) + Math.abs(to.y - from.y);

/**
 * The corners a list of sides goes round by, each side from one to the next; undefined where it
 * goes round nothing.
 */
function cornersRound(sides: readonly NamedSide[]): Place[] | undefined {
  const [first] = sides as [NamedSide];
  for (const [start, next] of [
    [first.from, first.to],
    [first.to, first.from],
  ] as const) {
    const corners = [start];
    let at = next;
    for (const side of sides.slice(1)) {
      const along = samePlace(side.from, at) ? side.to : samePlace(side.to, at) ? side.from : null;
      if (along === null || corners.some((corner) => samePlace(corner, at))) break;
      corners.push(at);
      at = along;
    }
    if (corners.length === sides.length && samePlace(at, start)) return corners;
  }
  return undefined;
}

/**
 * A part of the figure as the scene writes it, its sides by their parts, "side-1" and "inner-1",
 * one after another round it: undefined with its error added where one is no side of the figure or
 * stands twice, where they go round nothing, and where none is inside, which is the whole figure.
 */
export function readPart(
  value: unknown,
  named: readonly NamedSide[],
  errors: SceneError[],
): PlanePart | undefined {
  const path = "/plane/part";
  const items = array(value, path, errors, minPartSides, maxPartSides);
  if (items === undefined) return undefined;
  const sides: NamedSide[] = [];
  for (const [i, item] of items.entries()) {
    const side = named.find(({ id }) => id === item);
    if (side === undefined || sides.includes(side)) {
      errors.push({
        path: pointer(path, i),
        message: 'a side of the figure, "side-1" or "inner-1", once',
      });
      return undefined;
    }
    sides.push(side);
  }
  const corners = cornersRound(sides);
  const whole = sides.every(({ id }) => id.startsWith("side-"));
  if (corners === undefined || whole) {
    errors.push({
      path,
      message: whole
        ? "a part of the figure, a side inside it among its sides"
        : "sides one after another all round the part",
    });
    return undefined;
  }
  return { sides: sides.map(({ id }) => id), corners };
}

/** How long the longer side of a figure is laid on a phone, in CSS pixels. */
const LONG = 180;

/**
 * Why the way round a part, a number the goal gives, is not to be written within it: no goal gives
 * it, another length is written, which tells the same and takes the figure's room, the part is no plain
 * rectangle, or it has no room on a phone for "P = 160 m" on one line, nor
 * for "P =" over "160 m". Undefined where it is.
 */
export function unwritten(plane: Plane, length: number | null): string | undefined {
  if (plane.part === null || length === null) {
    return 'a goal that gives the part\'s way round, "part"';
  }
  if (plane.runs.length > 0 || plane.sides.some((side) => typeof side.length === "number")) {
    return "a figure with no other length given: the way round its part tells them all";
  }
  const spread = (corners: readonly Place[], way: "x" | "y") => {
    const at = corners.map((corner) => corner[way]);
    return { from: Math.min(...at), to: Math.max(...at) };
  };
  const { corners } = plane.part;
  const [x, y] = [spread(corners, "x"), spread(corners, "y")];
  const within = (at: number, { from, to }: { from: number; to: number }) => from < at && at < to;
  const plain =
    corners.every((p) => !within(p.x, x) || !within(p.y, y)) &&
    !plane.inner.some(
      ({ from, to }) => within((from.x + to.x) / 2, x) && within((from.y + to.y) / 2, y),
    );
  if (!plain) return "a part that is a rectangle with no side inside it";
  const whole = [spread(plane.corners, "x"), spread(plane.corners, "y")];
  const scale = LONG / Math.max(...whole.map(({ from, to }) => to - from));
  const [wide, high] = [(x.to - x.from) * scale, (y.to - y.from) * scale];
  // The type is 15 pixels high, a figure 0.55 of that across, a letter of the unit 0.85 at the most,
  // the space between them 0.28 and "P = " 1.79; a line has 4 pixels more, across and down.
  const number = 15 * (0.55 * String(length).length + 0.85 * (plane.unit?.length ?? 0) + 0.28) + 4;
  const fits = (wide >= number && high >= 38) || (wide >= number + 27 && high >= 19);
  return fits ? undefined : "a part with room for its perimeter in it, on one line or on two";
}

/** What the statement tells of a figure drawn to scale beside its lengths: the ways round. */
export interface Rounds {
  readonly whole: number | null;
  readonly part: number | null;
}

/** How long a way round is drawn, by its corners. */
export const drawnRound = (corners: readonly Place[]): number =>
  corners.reduce(
    (sum, from, i) => sum + drawnLength({ from, to: corners[(i + 1) % corners.length] as Place }),
    0,
  );

/**
 * The ratio of a length to the length drawn, as what the scene and the statement tell gives it, and
 * the sides it was read off; or why two of them differ; null where nothing tells it.
 */
function ratioOf(
  plane: Plane,
  rounds: Rounds,
): { readonly ratio: Fraction; readonly from: readonly number[] } | string | null {
  const claims = [
    ...plane.sides
      .filter((side) => typeof side.length === "number")
      .map((side) => ({
        length: side.length as number,
        drawn: drawnLength(side),
        from: [side.number],
        what: `side ${side.number}`,
      })),
    ...plane.runs.map((run) => ({
      length: run.length,
      drawn: run.sides.reduce(
        (sum, side) => sum + drawnLength(plane.sides[side - 1] as PlaneSide),
        0,
      ),
      from: run.sides,
      what: `sides ${run.sides[0]} to ${run.sides[run.sides.length - 1]}`,
    })),
    ...(rounds.whole === null
      ? []
      : [
          {
            length: rounds.whole,
            drawn: drawnRound(plane.corners),
            from: [],
            what: "the way round",
          },
        ]),
    ...(rounds.part === null || plane.part === null
      ? []
      : [
          {
            length: rounds.part,
            drawn: drawnRound(plane.part.corners),
            from: [],
            what: "the way round the part",
          },
        ]),
  ];
  const [first] = claims;
  if (first === undefined) return null;
  const ratio = fraction(first.length, first.drawn);
  const other = claims.find((one) => compare(fraction(one.length, one.drawn), ratio) !== 0);
  if (other !== undefined) {
    const fits = fractionText(multiply(ratio, fraction(other.drawn)));
    return `lengths in the scale the figure is drawn to: ${other.what} would be ${fits}`;
  }
  return { ratio, from: first.from };
}

/**
 * Every length one length told tells of a figure drawn to scale, whole numbers alone: a side whose
 * length is none stays untold. Or why what is told does not fit the drawing.
 */
export function scaledTold(plane: Plane, rounds: Rounds): Told | string {
  const read = ratioOf(plane, rounds);
  if (typeof read === "string") return read;
  if (read === null) return { lengths: plane.sides.map(() => null), steps: [] };
  const lengths = plane.sides.map((side) => {
    const length = multiply(read.ratio, fraction(drawnLength(side)));
    return length.den === 1 ? length.num : null;
  });
  return {
    lengths,
    steps: plane.sides.flatMap(({ number, length: written }, i) => {
      const length = lengths[i] as number | null;
      return typeof written === "number" || length === null
        ? []
        : [{ side: number, length, by: "scale" as const, from: read.from }];
    }),
  };
}

/**
 * The sides a scene says by the short ones, in order: its part's, or, with none, the figure's own.
 */
export const measuredSides = (plane: Plane): readonly NamedSide[] =>
  plane.part === null
    ? edges(plane)
    : plane.part.sides.map((id) => namedSides(plane).find((side) => side.id === id) as NamedSide);

const edges = (plane: Pick<Plane, "sides">): NamedSide[] =>
  plane.sides.map(({ number, from, to }) => ({ id: edgePart(number), from, to }));

/** Every side of the figure by its part, those of the edge and then the inner ones. */
export const namedSides = (plane: Pick<Plane, "sides" | "inner">): NamedSide[] => [
  ...edges(plane),
  ...plane.inner.map(({ number, from, to }) => ({ id: innerPart(number), from, to })),
];

/**
 * How many short sides each of the sides is, the shortest of them one; null where one is no whole
 * count of them.
 */
export function shortsOf(sides: readonly NamedSide[]): readonly number[] | null {
  const drawn = sides.map(drawnLength);
  const short = Math.min(...drawn);
  return drawn.every((length) => length % short === 0) ? drawn.map((n) => n / short) : null;
}

/**
 * The way round the figure or round its part, as one length told tells it: undefined with its error
 * added where nothing tells it, or it is no whole number. Its witness gives each length told, the
 * share the part's way round is of the whole's, and, where every side is a whole count of the
 * shortest, those counts round each and how long one short side is.
 */
export function roundAsked(
  plane: Plane,
  read: Told,
  of: "whole" | "part",
  rounds: Rounds,
  errors: SceneError[],
): { readonly value: number; readonly witness: { readonly [member: string]: Json } } | undefined {
  const scale = ratioOf(plane, rounds);
  const corners = of === "whole" ? plane.corners : (plane.part as PlanePart).corners;
  const value =
    scale === null || typeof scale === "string"
      ? undefined
      : multiply(scale.ratio, fraction(drawnRound(corners)));
  if (value === undefined || value.den !== 1) {
    errors.push({
      path: "/goal/perimeter",
      message:
        value === undefined
          ? "a figure whose lengths given tell its perimeter"
          : `a perimeter of a whole number: it comes to ${fractionText(value)}`,
    });
    return undefined;
  }
  const { ratio } = scale as { readonly ratio: Fraction };
  const all = [...edges(plane), ...(plane.part === null ? [] : measuredSides(plane))];
  const shorts = shortsOf(all);
  const short = multiply(ratio, fraction(Math.min(...all.map(drawnLength))));
  const share =
    plane.part === null
      ? null
      : divide(fraction(drawnRound(plane.part.corners)), fraction(drawnRound(plane.corners)));
  return {
    value: value.num,
    witness: {
      sides: [...read.lengths],
      steps: read.steps.map((step) => ({ ...step, from: [...step.from] })),
      ...(share === null ? {} : { share: fractionText(share) }),
      ...(shorts === null
        ? {}
        : {
            short: fractionText(short),
            whole: shorts.slice(0, plane.sides.length),
            ...(plane.part === null ? {} : { part: shorts.slice(plane.sides.length) }),
          }),
    },
  };
}
