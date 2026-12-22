// A plane figure of a scene of dots: a polygon of whole corners, each side a part with what the
// picture writes on it — its length, a "?" or nothing — and the ticks that mark equal sides. The
// picture is no measure: a length is what the scene writes, and the corners only lay the figure out,
// so two sides drawn alike may be of other lengths. What the lengths given tell of the others is
// worked out here, as a child does it, by three rules taken in turn until none tells more: a side
// of ticks takes its twin's length; on a figure whose every side runs across or down, the one side
// of a way across, or up and down, whose length is not told is what the sides going the other way
// add up to less the rest; and, where the scene gives the perimeter, the one side left is the
// perimeter less the others. The perimeter is the sides' sum, or on such a figure twice the sides
// that go right, or left, and twice those that go down, or up, as a staircase's steps pushed out to
// its long and tall sides show it. The module finds no answer beside what a goal asks.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { meet, sidesOf } from "./bands.js";
import { maxCoordinate, type Place, turn, twiceArea } from "./pieces.js";

/** The fewest and the most corners of a plane figure. */
export const minPlaneCorners = 3;
export const maxPlaneCorners = 12;

/** The least and the greatest length the scene writes on a side: the numbers of a second year. */
export const minLength = 1;
export const maxLength = 100;

/** The most ticks that mark a side: three sets of equal sides are told apart. */
export const maxTicks = 3;

/** The greatest perimeter a goal may give: every side at its greatest. */
export const maxTotal = maxLength * maxPlaneCorners;

/**
 * The unit written after each length, in the lesson's language, "cm" or "см": one to four
 * characters, none a space, a digit or a "?".
 */
export const unitPattern = "^[^\\s0-9?]{1,4}$";

/** The ways a side runs: across, to the right or the left, or down and up the screen. */
export const ways = ["across", "down"] as const;
export type Way = (typeof ways)[number];

/** Which side of the figure's box a side faces, where every side runs across or down. */
export type Facing = "top" | "bottom" | "left" | "right";

/** What the picture writes on a side: a length, a "?", or nothing. */
export type Written = number | "?" | null;

export interface PlaneSide {
  /** Its number from 1: the first runs from the first corner to the second. */
  readonly number: number;
  readonly from: Place;
  readonly to: Place;
  readonly length: Written;
  /** How many ticks mark it, 0 where none do. */
  readonly ticks: number;
}

export interface Plane {
  /** The corners in the scene's order round the figure. */
  readonly corners: readonly Place[];
  readonly sides: readonly PlaneSide[];
  /** The unit written after each length; null where the scene writes none. */
  readonly unit: string | null;
  /** Whether every side runs across or down: the sides of each way then add up alike both ways. */
  readonly square: boolean;
  /** The side whose length is "?", by its number; null where none is. */
  readonly asked: number | null;
}

/** The part of the figure, and of a side of it by its number. */
export const PLANE_PART = "plane";
export const edgePart = (side: number): string => `side-${side}`;

/** Whether a side's length is given as a number. */
export const isGiven = (side: PlaneSide): boolean => typeof side.length === "number";

/** The way a side runs, where it runs across or down; null where it slants. */
export function wayOf(side: Pick<PlaneSide, "from" | "to">): Way | null {
  if (side.from.y === side.to.y) return "across";
  return side.from.x === side.to.x ? "down" : null;
}

/** Whether a side runs to the right or down the screen, the first of its way's two directions. */
const forward = (side: Pick<PlaneSide, "from" | "to">): boolean =>
  side.to.x > side.from.x || side.to.y > side.from.y;

function readCorners(value: unknown, errors: SceneError[]): Place[] | undefined {
  const items = array(value, "/plane/corners", errors, minPlaneCorners, maxPlaneCorners);
  if (items === undefined) return undefined;
  const corners: Place[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer("/plane/corners", i);
    const pair = array(item, at, errors, 2, 2);
    if (pair === undefined) return undefined;
    const x = integer(pair[0], pointer(at, 0), errors, 0, maxCoordinate);
    const y = integer(pair[1], pointer(at, 1), errors, 0, maxCoordinate);
    if (x === undefined || y === undefined) return undefined;
    if (corners.some((c) => c.x === x && c.y === y)) {
      errors.push({ path: at, message: "a corner at a place of its own" });
      return undefined;
    }
    corners.push({ x, y });
  }
  return corners;
}

/**
 * Each corner a turn and the figure one polygon that touches itself nowhere: a corner a straight
 * side passes is no corner, and two sides meet at their shared corner alone.
 */
function checkOutline(corners: readonly Place[], errors: SceneError[]): void {
  const n = corners.length;
  corners.forEach((corner, i) => {
    const before = corners[(i + n - 1) % n] as Place;
    const after = corners[(i + 1) % n] as Place;
    if (turn(before, corner, after) === 0) {
      errors.push({
        path: pointer("/plane/corners", i),
        message: "a corner the figure turns at: a straight side passes it",
      });
    }
  });
  if (errors.length > 0) return;
  const sides = sidesOf(corners);
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const [a, b] = sides[i] as readonly [Place, Place];
      const [c, d] = sides[j] as readonly [Place, Place];
      if (meet(a, b, c, d)) {
        errors.push({
          path: "/plane/corners",
          message: `a figure whose sides meet at their corners alone: sides ${i + 1} and ${j + 1} touch or cross`,
        });
        return;
      }
    }
  }
}

function readSide(
  item: unknown,
  at: string,
  errors: SceneError[],
): { length: Written; ticks: number } | undefined {
  const members = object(item, at, errors, [], ["length", "ticks"]);
  if (members === undefined) return undefined;
  let length: Written = null;
  if (members.length === "?") length = "?";
  else if (Object.hasOwn(members, "length")) {
    const number = integer(members.length, pointer(at, "length"), errors, minLength, maxLength);
    if (number === undefined) return undefined;
    length = number;
  }
  const ticks = Object.hasOwn(members, "ticks")
    ? integer(members.ticks, pointer(at, "ticks"), errors, 1, maxTicks)
    : 0;
  return ticks === undefined ? undefined : { length, ticks };
}

/**
 * The sides as the scene writes them, one for each corner: at most one "?"; ticks shared by two
 * sides or more; and the sides of one set of ticks given no two lengths.
 */
function readSides(
  value: unknown,
  corners: readonly Place[],
  errors: SceneError[],
): PlaneSide[] | undefined {
  const items = array(value, "/plane/sides", errors, minPlaneCorners, maxPlaneCorners);
  if (items === undefined) return undefined;
  if (items.length !== corners.length) {
    errors.push({ path: "/plane/sides", message: `a side for each corner, ${corners.length}` });
    return undefined;
  }
  const sides: PlaneSide[] = [];
  for (const [i, item] of items.entries()) {
    const read = readSide(item, pointer("/plane/sides", i), errors);
    if (read === undefined) return undefined;
    const from = corners[i] as Place;
    const to = corners[(i + 1) % corners.length] as Place;
    if (read.length === "?" && sides.some((side) => side.length === "?")) {
      errors.push({
        path: pointer(pointer("/plane/sides", i), "length"),
        message: 'one "?" at most',
      });
      return undefined;
    }
    sides.push({ number: i + 1, from, to, ...read });
  }
  for (const side of sides.filter((one) => one.ticks > 0)) {
    const at = pointer("/plane/sides", side.number - 1);
    const twins = sides.filter((one) => one.ticks === side.ticks);
    if (twins.length < 2) {
      errors.push({ path: pointer(at, "ticks"), message: "ticks two sides share or more" });
      return undefined;
    }
    const first = twins.find(isGiven);
    if (isGiven(side) && first !== undefined && first.length !== side.length) {
      errors.push({
        path: pointer(at, "length"),
        message: `the length of the sides of its ticks, ${first.length}`,
      });
      return undefined;
    }
  }
  return sides;
}

/**
 * A plane figure read from a scene; undefined with its errors added where the schema refuses it
 * or cannot say what is wrong: two corners at one place, a corner a straight side passes, sides
 * that touch or cross, other than one side for each corner, a second "?", ticks no other side has,
 * two lengths for one set of ticks, and lengths that do not fit the figure.
 */
export function readPlane(value: unknown, errors: SceneError[]): Plane | undefined {
  const before = errors.length;
  const members = object(value, "/plane", errors, ["corners", "sides"], ["unit"]);
  if (members === undefined) return undefined;
  const corners = readCorners(members.corners, errors);
  const unit = Object.hasOwn(members, "unit")
    ? string(
        members.unit,
        "/plane/unit",
        errors,
        new RegExp(unitPattern),
        "a unit of 1 to 4 letters",
      )
    : null;
  if (corners === undefined || unit === undefined) return undefined;
  checkOutline(corners, errors);
  if (errors.length > before) return undefined;
  const sides = readSides(members.sides, corners, errors);
  if (sides === undefined) return undefined;
  const square = sides.every((side) => wayOf(side) !== null);
  const asked = sides.find((side) => side.length === "?")?.number ?? null;
  const plane: Plane = { corners, sides, unit, square, asked };
  const read = told(plane, null);
  if (typeof read === "string") {
    errors.push({ path: "/plane/sides", message: read });
    return undefined;
  }
  return plane;
}

/** A length worked out: the side, its length, the rule that told it and the sides it read. */
export interface Step {
  readonly side: number;
  readonly length: number;
  readonly by: "ticks" | Way | "perimeter";
  readonly from: readonly number[];
}

/** What the lengths given tell: each side's length, null where it is not told, and the steps. */
export interface Told {
  readonly lengths: readonly (number | null)[];
  readonly steps: readonly Step[];
}

const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);

/**
 * Every length the lengths given tell, with the perimeter where the scene gives it; or why they do
 * not fit the figure: a length worked out of 0 or less, a way whose sides told add up otherwise
 * one way than the other, or sides that add up to another perimeter than the one given.
 */
export function told(plane: Plane, total: number | null): Told | string {
  const { sides } = plane;
  const lengths: (number | null)[] = sides.map((side) =>
    isGiven(side) ? (side.length as number) : null,
  );
  const steps: Step[] = [];
  const set = (side: PlaneSide, length: number, by: Step["by"], from: readonly number[]) => {
    lengths[side.number - 1] = length;
    steps.push({ side: side.number, length, by, from });
  };
  const known = (side: PlaneSide) => lengths[side.number - 1] ?? null;
  for (let changed = true; changed; ) {
    changed = false;
    for (const side of sides) {
      const twin = sides.find(
        (one) => one.ticks > 0 && one.ticks === side.ticks && known(one) !== null,
      );
      if (known(side) === null && side.ticks > 0 && twin !== undefined) {
        set(side, known(twin) as number, "ticks", [twin.number]);
        changed = true;
      }
    }
    for (const way of plane.square ? ways : []) {
      const along = sides.filter((side) => wayOf(side) === way);
      const open = along.filter((side) => known(side) === null);
      if (open.length !== 1) continue;
      const side = open[0] as PlaneSide;
      const others = along.filter((one) => one !== side);
      const back = sum(
        others.filter((one) => forward(one) !== forward(side)).map((one) => known(one) as number),
      );
      const on = sum(
        others.filter((one) => forward(one) === forward(side)).map((one) => known(one) as number),
      );
      if (back - on <= 0)
        return `lengths that fit the figure: side ${side.number} would be ${back - on}`;
      set(
        side,
        back - on,
        way,
        others.map((one) => one.number),
      );
      changed = true;
    }
    const open = sides.filter((side) => known(side) === null);
    if (total !== null && open.length === 1) {
      const side = open[0] as PlaneSide;
      const rest = sum(lengths.filter((n): n is number => n !== null));
      if (total - rest <= 0)
        return `a perimeter the sides fit: side ${side.number} would be ${total - rest}`;
      set(
        side,
        total - rest,
        "perimeter",
        sides.filter((one) => one !== side).map((one) => one.number),
      );
      changed = true;
    }
  }
  // A length the ways or the perimeter tell may differ from that of a side it shares its ticks with.
  for (const side of sides) {
    const twin = sides.find(
      (one) =>
        side.ticks > 0 &&
        one.ticks === side.ticks &&
        known(one) !== null &&
        known(side) !== null &&
        known(one) !== known(side),
    );
    if (twin !== undefined) {
      const [a, b] = twin.number < side.number ? [twin, side] : [side, twin];
      return `lengths that fit the figure: sides ${a.number} and ${b.number} share their ticks and would be ${known(a)} and ${known(b)}`;
    }
  }
  for (const way of plane.square ? ways : []) {
    const along = sides.filter((side) => wayOf(side) === way);
    if (along.some((side) => known(side) === null)) continue;
    const there = sum(along.filter(forward).map((side) => known(side) as number));
    const back = sum(along.filter((side) => !forward(side)).map((side) => known(side) as number));
    if (there !== back) {
      return `lengths that fit the figure: the sides ${way === "across" ? "going right add up to" : "going down add up to"} ${there}, the others ${back}`;
    }
  }
  if (total !== null && lengths.every((n) => n !== null) && sum(lengths as number[]) !== total) {
    return `a perimeter the sides fit: they add up to ${sum(lengths as number[])}`;
  }
  return { lengths, steps };
}

/**
 * The perimeter the lengths told give, with what shows it: on a figure whose every side runs across
 * or down, the sides of each way twice those going one way, across and down; undefined where the
 * lengths do not tell it.
 */
export function perimeterOf(
  plane: Plane,
  read: Told,
):
  | { readonly value: number; readonly across: number | null; readonly down: number | null }
  | undefined {
  const { lengths } = read;
  const all = lengths.every((n) => n !== null);
  if (!plane.square) {
    return all ? { value: sum(lengths as number[]), across: null, down: null } : undefined;
  }
  const twice = (way: Way): number | null => {
    const along = plane.sides.filter((side) => wayOf(side) === way);
    for (const one of [along.filter(forward), along.filter((side) => !forward(side))]) {
      const known = one.map((side) => lengths[side.number - 1] ?? null);
      if (known.every((n) => n !== null)) return 2 * sum(known as number[]);
    }
    return null;
  };
  const across = twice("across");
  const down = twice("down");
  return across === null || down === null ? undefined : { value: across + down, across, down };
}

/**
 * Which side of the figure's box each side faces, where every side runs across or down: the side
 * the figure lies away from. Null where a side slants.
 */
export function facingsOf(plane: Plane): readonly Facing[] | null {
  if (!plane.square) return null;
  // Clockwise as the screen shows it, the figure lies on the right of a side walked forward.
  const clockwise = twiceArea(plane.corners) > 0;
  return plane.sides.map((side) => {
    const dx = Math.sign(side.to.x - side.from.x);
    const dy = Math.sign(side.to.y - side.from.y);
    const within = clockwise ? { x: -dy, y: dx } : { x: dy, y: -dx };
    if (within.y > 0) return "top";
    if (within.y < 0) return "bottom";
    return within.x > 0 ? "left" : "right";
  });
}

/**
 * Whether a staircase's steps push out to the sides of its box: every side runs across or down, and
 * the sides that face one side of the box cover it once, none over another, so that pushed there
 * they lie end to end as one side of a rectangle.
 */
export function pushes(plane: Plane): boolean {
  const facings = facingsOf(plane);
  if (facings === null) return false;
  for (const face of ["top", "bottom", "left", "right"] as const) {
    const spans = plane.sides
      .filter((_, i) => facings[i] === face)
      .map((side) =>
        face === "top" || face === "bottom"
          ? [Math.min(side.from.x, side.to.x), Math.max(side.from.x, side.to.x)]
          : [Math.min(side.from.y, side.to.y), Math.max(side.from.y, side.to.y)],
      )
      .sort((a, b) => (a[0] as number) - (b[0] as number));
    for (let i = 1; i < spans.length; i++) {
      if ((spans[i]?.[0] as number) < (spans[i - 1]?.[1] as number)) return false;
    }
  }
  return true;
}

/**
 * The steps of a staircase, each by its way in the sides' order: a side across shorter than the
 * figure's box is wide, or one up or down shorter than it is tall. Null for a long or a tall side,
 * as long as the box, which stays as the steps come to lie as long as it, and for a side that
 * slants.
 */
export function stepsOf(plane: Plane): readonly (Way | null)[] {
  const spread = (values: readonly number[]) => Math.max(...values) - Math.min(...values);
  const box = {
    across: spread(plane.corners.map((c) => c.x)),
    down: spread(plane.corners.map((c) => c.y)),
  };
  return plane.sides.map((side) => {
    const way = wayOf(side);
    if (way === null) return null;
    const long = way === "across" ? side.to.x - side.from.x : side.to.y - side.from.y;
    return Math.abs(long) < box[way] ? way : null;
  });
}

/** A side as the push lays it: its ends moved out to the side of the figure's box it faces. */
export function pushedSide(plane: Plane, side: PlaneSide, facing: Facing): [Place, Place] {
  const xs = plane.corners.map((c) => c.x);
  const ys = plane.corners.map((c) => c.y);
  const to = (p: Place): Place => {
    if (facing === "top") return { x: p.x, y: Math.min(...ys) };
    if (facing === "bottom") return { x: p.x, y: Math.max(...ys) };
    return facing === "left" ? { x: Math.min(...xs), y: p.y } : { x: Math.max(...xs), y: p.y };
  };
  return [to(side.from), to(side.to)];
}

/** What a step is as the key's witness gives it. */
export const stepJson = (step: Step): Json => ({ ...step, from: [...step.from] });

/** Whether a value read from outside is one of the ways. */
export const isWay = (value: unknown): value is Way => ways.includes(value as Way);

/** Whether a value read from outside is a whole number a side may be written with. */
export const isLength = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= minLength && value <= maxLength;
