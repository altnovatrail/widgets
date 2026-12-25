// A plane figure of a scene of dots: a polygon of whole corners, each side a part with what the
// picture writes on it — its length, a "?" or nothing — and the ticks that mark equal sides. The
// picture is no measure: a length is what the scene writes, and the corners only lay the figure
// out, so two sides drawn alike may be of other lengths. What the lengths given tell of the others
// is worked out here, as a child does it, by three rules taken in turn until none tells more: a
// side of ticks takes its twin's length; on a figure whose every side runs across or down, the one
// side of a way across, or up and down, whose length is not told is what the sides going the other
// way add up to less the rest; and, where the scene gives the perimeter, the one side left, or each
// of the equal sides left alike, is its share of the perimeter less the others. The perimeter is
// the sides' sum, or on such a figure twice the sides that go right, or left, and twice those that
// go down, or up, as a staircase's steps pushed out to its long and tall sides show it. A figure
// made of several joined at their sides says so by its inner sides, each between two corners within
// it: a part to mark, in no walk and no perimeter, and with no length of its own. A run of sides
// along one straight line may have one length told of it whole, which its equal sides share. Where
// the scene says every side is equal the picture ticks none, as ticks on the sides of the edge
// alone would tell them from those inside. Of a figure drawn to scale one length tells every other,
// as scaled.ts works it out, and a part of it may be named by its sides; a figure may hold
// rectangles inside it, and a path round one, whose lengths areas.ts reads. The module finds no
// answer beside what a goal asks.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { cramped, type Inside, misfit, pathed, readInside, readPath, ungridded } from "./areas.js";
import { meet, sidesOf } from "./bands.js";
import { inside, type Place, turn, twiceArea } from "./pieces.js";
import { edgePart, innerPart, readPlace, samePlace } from "./place.js";
import {
  drawnLength,
  namedSides,
  type PlanePart,
  type Rounds,
  readPart,
  scaledTold,
} from "./scaled.js";

export { edgePart, innerPart, readPlace } from "./place.js";

/** The fewest and the most corners of a plane figure. */
export const minPlaneCorners = 3;
export const maxPlaneCorners = 12;

/** The most inner sides: four squares in a square have four, and five in a row or a plus four too. */
export const maxInner = 8;

/** The most runs of sides with one length: one along each side of a figure's box. */
export const maxRuns = 4;

/** The least and the greatest length the scene writes on a side. */
export const minLength = 1;
export const maxLength = 10_000;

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

/** A side of two of the figures the plane figure is made of, inside it. */
export interface InnerSide {
  /** Its number from 1, in the scene's order. */
  readonly number: number;
  readonly from: Place;
  readonly to: Place;
}

/** Sides one after another along one straight line, of which the picture tells the length together. */
export interface Run {
  /** Its number from 1, in the scene's order. */
  readonly number: number;
  /** Its sides, by their numbers, in their order. */
  readonly sides: readonly number[];
  readonly length: number;
}

export interface Plane {
  /** The corners in the scene's order round the figure. */
  readonly corners: readonly Place[];
  readonly sides: readonly PlaneSide[];
  /** The sides inside the figure, where it is made of several joined; none on any other. */
  readonly inner: readonly InnerSide[];
  /** The runs of sides with a length told of each together. */
  readonly runs: readonly Run[];
  /** Whether the scene says that every side is equal, with no tick to show it. */
  readonly equal: boolean;
  /** The unit written after each length; null where the scene writes none. */
  readonly unit: string | null;
  /** Whether every side runs across or down: the sides of each way then add up alike both ways. */
  readonly square: boolean;
  /** The side whose length is "?", by its number; null where none is. */
  readonly asked: number | null;
  /** Whether the figure is drawn to scale, so that one length told tells every other. */
  readonly scaled: boolean;
  /**
   * The part of a figure drawn to scale that a goal or a move is about; null where none is named.
   */
  readonly part: PlanePart | null;
  /** Whether the picture writes within the part the way round it, which the goal gives. */
  readonly told: boolean;
  /** The rectangles inside the figure; none on any other. */
  readonly inside: readonly Inside[];
  /** The width of the path round the rectangle inside; null where there is none. */
  readonly path: number | null;
  /** Whether the squares of the unit are drawn on it, to count its area by. */
  readonly grid: boolean;
}

/** The part of the figure. */
export const PLANE_PART = "plane";

/** The part of a run of sides by its number. */
export const runPart = (run: number): string => `run-${run}`;

/** Every side's part, those of the edge from the first corner and then the inner ones. */
export const sideParts = (plane: Pick<Plane, "sides" | "inner">): string[] => [
  ...plane.sides.map((side) => edgePart(side.number)),
  ...plane.inner.map((side) => innerPart(side.number)),
];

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

/** The corners of a figure in their order round it, each at a place of its own. */
export function readCorners(
  value: unknown,
  path: string,
  errors: SceneError[],
  mostCorners: number = maxPlaneCorners,
  most?: { readonly x: number; readonly y: number },
): Place[] | undefined {
  const items = array(value, path, errors, minPlaneCorners, mostCorners);
  if (items === undefined) return undefined;
  const corners: Place[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const place = readPlace(item, at, errors, most);
    if (place === undefined) return undefined;
    if (corners.some((c) => samePlace(c, place))) {
      errors.push({ path: at, message: "a corner at a place of its own" });
      return undefined;
    }
    corners.push(place);
  }
  return corners;
}

/** The inner sides as the scene writes them, each its two ends. */
function readInner(value: unknown, errors: SceneError[]): InnerSide[] | undefined {
  const items = array(value, "/plane/inner", errors, 1, maxInner);
  if (items === undefined) return undefined;
  const inner: InnerSide[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer("/plane/inner", i);
    const ends = array(item, at, errors, 2, 2);
    const from = ends && readPlace(ends[0], pointer(at, 0), errors);
    const to = ends && readPlace(ends[1], pointer(at, 1), errors);
    if (from === undefined || to === undefined) return undefined;
    if (samePlace(from, to)) {
      errors.push({ path: at, message: "a side between two places" });
      return undefined;
    }
    inner.push({ number: i + 1, from, to });
  }
  return inner;
}

/**
 * What keeps inner sides from being sides of the figures the plane figure is made of: each runs
 * inside it from a corner, or from an end it shares with another inner side, and meets every other
 * side at such an end alone.
 */
function checkInner(
  corners: readonly Place[],
  inner: readonly InnerSide[],
  errors: SceneError[],
): void {
  const isEnd = (side: InnerSide, p: Place) => samePlace(side.from, p) || samePlace(side.to, p);
  // Whether two stretches share more than an end of both.
  const crosses = (a: InnerSide, [c, d]: readonly [Place, Place]): boolean => {
    const shared = [c, d].filter((p) => isEnd(a, p));
    if (shared.length !== 1) return shared.length === 2 || meet(a.from, a.to, c, d);
    // Two stretches of one shared end meet again only where they lie along one line the same way.
    const at = shared[0] as Place;
    const [p, q] = [samePlace(a.from, at) ? a.to : a.from, samePlace(c, at) ? d : c];
    const along = (p.x - at.x) * (q.x - at.x) + (p.y - at.y) * (q.y - at.y);
    return turn(p, at, q) === 0 && along > 0;
  };
  // Twice every place, so that a middle is whole.
  const twice = corners.map(({ x, y }) => ({ x: 2 * x, y: 2 * y }));
  for (const side of inner) {
    const at = pointer("/plane/inner", side.number - 1);
    const others = inner.filter((one) => one !== side);
    const loose = [side.from, side.to].find(
      (p) => !corners.some((c) => samePlace(c, p)) && !others.some((one) => isEnd(one, p)),
    );
    const cut =
      sidesOf(corners).some((one) => crosses(side, one)) ||
      others.some((one) => crosses(side, [one.from, one.to]));
    const middle = { x: side.from.x + side.to.x, y: side.from.y + side.to.y };
    const message =
      loose !== undefined
        ? "a side between corners of the figure, or an end another inner side has too"
        : cut
          ? "a side that meets the others at its ends alone"
          : !inside(middle, twice)
            ? "a side inside the figure"
            : undefined;
    if (message !== undefined) {
      errors.push({ path: at, message });
      return;
    }
  }
}

/**
 * Each corner a turn and the figure one polygon that touches itself nowhere: a corner a straight
 * side passes is no corner, but where an inner side ends at it and parts it in two, and two sides
 * meet at their shared corner alone.
 */
export function checkOutline(
  corners: readonly Place[],
  path: string,
  errors: SceneError[],
  inner: readonly InnerSide[] = [],
): void {
  const before = errors.length;
  const n = corners.length;
  corners.forEach((corner, i) => {
    const before = corners[(i + n - 1) % n] as Place;
    const after = corners[(i + 1) % n] as Place;
    const parts = inner.some(({ from, to }) => samePlace(from, corner) || samePlace(to, corner));
    // Two sides one over the other turn nowhere either: they run back from the corner.
    const back =
      (after.x - corner.x) * (before.x - corner.x) + (after.y - corner.y) * (before.y - corner.y);
    if (turn(before, corner, after) === 0 && (!parts || back > 0)) {
      errors.push({
        path: pointer(path, i),
        message: "a corner the figure turns at: a straight side passes it",
      });
    }
  });
  if (errors.length > before) return;
  const sides = sidesOf(corners);
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const [a, b] = sides[i] as readonly [Place, Place];
      const [c, d] = sides[j] as readonly [Place, Place];
      if (meet(a, b, c, d)) {
        errors.push({
          path,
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
  equal: boolean,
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
    if (equal && read.ticks > 0) {
      errors.push({
        path: pointer(pointer("/plane/sides", i), "ticks"),
        message: 'no ticks beside "equal": every side is equal without them',
      });
      return undefined;
    }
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
  for (const side of equal ? sides : sides.filter((one) => one.ticks > 0)) {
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
        message: `the length of the sides ${equal ? "equal to it" : "of its ticks"}, ${first.length}`,
      });
      return undefined;
    }
  }
  return sides;
}

/**
 * The runs as the scene writes them, each its first and its last side and their length together:
 * two sides or more, one after another along one straight line, no side in two runs.
 */
function readRuns(
  value: unknown,
  sides: readonly PlaneSide[],
  errors: SceneError[],
): Run[] | undefined {
  const items = array(value, "/plane/runs", errors, 1, maxRuns);
  if (items === undefined) return undefined;
  const runs: Run[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer("/plane/runs", i);
    const members = object(item, at, errors, ["from", "to", "length"]);
    if (members === undefined) return undefined;
    const from = integer(members.from, pointer(at, "from"), errors, 1, sides.length);
    const to = integer(members.to, pointer(at, "to"), errors, 1, sides.length);
    const length = integer(members.length, pointer(at, "length"), errors, minLength, maxLength);
    if (from === undefined || to === undefined || length === undefined) return undefined;
    const along = sides.filter(({ number }) => number >= from && number <= to);
    const [first, last] = [along[0], along[along.length - 1]];
    // A straight side parted by the ends of inner sides turns nowhere, so its parts are a run.
    const straight =
      first !== undefined &&
      last !== undefined &&
      // Sides all round the figure end where they begin, which is no line.
      !samePlace(first.from, last.to) &&
      along.every((side) => turn(first.from, last.to, side.to) === 0);
    const message = !straight
      ? "sides one after another along one straight line, the first before the last"
      : along.length < 2
        ? "two sides or more: the length of one is its own"
        : runs.some((run) => run.sides.some((side) => side >= from && side <= to))
          ? "sides of no other run"
          : undefined;
    if (message !== undefined) {
      errors.push({ path: at, message });
      return undefined;
    }
    runs.push({ number: i + 1, sides: along.map((side) => side.number), length });
  }
  return runs;
}

/**
 * A plane figure read from a scene; undefined with its errors added where the schema refuses it
 * or cannot say what is wrong: two corners at one place, a corner a straight side passes, sides
 * that touch or cross, an inner side that is none, other than one side for each corner, a second
 * "?", ticks no other side has or beside "equal", two lengths for one set of equal sides, what
 * readAdded refuses, squares to draw on a figure not
 * laid by them, and lengths that do not fit the figure.
 */
export function readPlane(value: unknown, errors: SceneError[]): Plane | undefined {
  const before = errors.length;
  const members = object(
    value,
    "/plane",
    errors,
    ["corners", "sides"],
    ["unit", "inner", "equal", "runs", "scaled", "part", "told", "inside", "path", "grid"],
  );
  if (members === undefined) return undefined;
  const corners = readCorners(members.corners, "/plane/corners", errors);
  const inner = Object.hasOwn(members, "inner") ? readInner(members.inner, errors) : [];
  const equal = Object.hasOwn(members, "equal");
  if (equal && members.equal !== true) {
    errors.push({ path: "/plane/equal", message: "true, or left out" });
  }
  const unit = Object.hasOwn(members, "unit")
    ? string(
        members.unit,
        "/plane/unit",
        errors,
        new RegExp(unitPattern),
        "a unit of 1 to 4 letters",
      )
    : null;
  if (corners === undefined || inner === undefined || unit === undefined) return undefined;
  checkOutline(corners, "/plane/corners", errors, inner);
  if (errors.length > before) return undefined;
  checkInner(corners, inner, errors);
  if (errors.length > before) return undefined;
  const sides = readSides(members.sides, corners, equal, errors);
  const runs =
    sides === undefined || !Object.hasOwn(members, "runs")
      ? []
      : readRuns(members.runs, sides, errors);
  if (sides === undefined || runs === undefined) return undefined;
  const square = sides.every((side) => wayOf(side) !== null);
  const asked = sides.find((side) => side.length === "?")?.number ?? null;
  const added = readAdded(members, { corners, sides, inner, square, equal }, errors);
  if (added === undefined) return undefined;
  const grid = Object.hasOwn(members, "grid");
  if (grid && members.grid !== true) {
    errors.push({ path: "/plane/grid", message: "true, or left out" });
    return undefined;
  }
  const plane: Plane = { corners, sides, inner, runs, equal, unit, square, asked, ...added, grid };
  const read = told(plane, null);
  if (typeof read === "string") {
    errors.push({ path: "/plane/sides", message: read });
    return undefined;
  }
  const off = unlaid(plane, read.lengths);
  if (off !== undefined) {
    errors.push(off);
    return undefined;
  }
  return plane;
}

/**
 * Why a figure cannot be laid with the lengths told of it, by its corners alone or by what the goal
 * gives besides: the squares of the unit that they are not, or a rectangle inside with no room for
 * its own. Undefined where it can.
 */
export function unlaid(plane: Plane, lengths: Told["lengths"]): SceneError | undefined {
  const message = plane.grid ? ungridded(plane, lengths) : undefined;
  return message === undefined ? cramped(plane, lengths) : { path: "/plane/grid", message };
}

/**
 * What a figure of sides across and down may say besides: that it is drawn to scale, and then a
 * part of it by its sides; or rectangles inside it, and a path round one. Undefined with its error
 * added where the figure takes none of it: a side that slants, equal sides drawn apart in a figure
 * drawn to scale, a part of a figure that is not, a perimeter told of no part, rectangles in one
 * that is or beside sides inside.
 */
function readAdded(
  members: Readonly<Record<string, unknown>>,
  plane: Pick<Plane, "corners" | "sides" | "inner" | "square" | "equal">,
  errors: SceneError[],
): Pick<Plane, "scaled" | "part" | "told" | "inside" | "path"> | undefined {
  const has = (name: string) => Object.hasOwn(members, name);
  const refuse = (name: string, message: string) => {
    errors.push({ path: pointer("/plane", name), message });
    return undefined;
  };
  const scaled = has("scaled");
  if (scaled && members.scaled !== true) return refuse("scaled", "true, or left out");
  for (const name of ["scaled", "inside"].filter(has)) {
    if (!plane.square) return refuse(name, "a figure whose every side runs across or down");
  }
  const apart = plane.sides.some((a) =>
    plane.sides.some(
      (b) =>
        (plane.equal || (a.ticks > 0 && a.ticks === b.ticks)) && drawnLength(a) !== drawnLength(b),
    ),
  );
  if (scaled && apart) return refuse("scaled", "equal sides drawn as long as one another");
  if (has("part") && !scaled) return refuse("part", 'a figure drawn to scale, "scaled"');
  if (has("told") && members.told !== true) return refuse("told", "true, or left out");
  if (has("told") && !has("part")) return refuse("told", 'a figure with a "part" by its sides');
  if (has("inside") && (scaled || plane.inner.length > 0)) {
    return refuse("inside", "a figure not drawn to scale, with no side inside it");
  }
  if (has("path") && !has("inside"))
    return refuse("path", "a rectangle inside, which it goes round");
  const part = has("part") ? readPart(members.part, namedSides(plane), errors) : null;
  const inside = has("inside") ? readInside(members.inside, plane.corners, errors) : [];
  if (part === undefined || inside === undefined) return undefined;
  const path = has("path") ? readPath(members.path, plane.corners, inside, errors) : null;
  return path === undefined ? undefined : { scaled, part, told: has("told"), inside, path };
}

/**
 * A length worked out: the side, its length, the rule that told it and the sides it read; and,
 * where the perimeter or a run told it as one of several equal sides, how many share what is left.
 */
export interface Step {
  readonly side: number;
  readonly length: number;
  readonly by: "ticks" | "equal" | "run" | Way | "perimeter" | "scale" | "path" | "area";
  readonly from: readonly number[];
  readonly among?: number;
}

/** What the lengths given tell: each side's length, null where it is not told, and the steps. */
export interface Told {
  readonly lengths: readonly (number | null)[];
  readonly steps: readonly Step[];
}

const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);

/**
 * What a list of sides comes to: the lengths told, and for the sides of a run not all told, where the
 * list holds them all, the run's; null where those do not tell it.
 */
function lengthOf(
  plane: Plane,
  lengths: readonly (number | null)[],
  sides: readonly PlaneSide[],
): number | null {
  const numbers = sides.map((side) => side.number);
  const open = (side: number) => (lengths[side - 1] ?? null) === null;
  const runs = plane.runs.filter(
    (run) => run.sides.some(open) && run.sides.every((side) => numbers.includes(side)),
  );
  const rest = numbers.filter((side) => !runs.some((run) => run.sides.includes(side)));
  if (rest.some(open)) return null;
  return sum([...rest.map((side) => lengths[side - 1] as number), ...runs.map((r) => r.length)]);
}

/** Whether two sides are equal, by the ticks they share or as the scene says every side is. */
const areEqual = (plane: Plane, a: PlaneSide, b: PlaneSide): boolean =>
  plane.equal || (a.ticks > 0 && a.ticks === b.ticks);

/**
 * Every length the lengths given tell, with the perimeter where the scene gives it; or why they do
 * not fit the figure: a length worked out of 0 or less, equal sides that share no whole number
 * each, a way whose sides told add up otherwise one way than the other, or sides that add up to
 * another perimeter than the one given. Of a figure drawn to scale one length, or the way round it
 * or round its part, tells every other; and a path tells the outer lengths by those inside.
 */
export function told(
  plane: Plane,
  total: number | null,
  part: Rounds["part"] = null,
): Told | string {
  if (plane.scaled) return scaledTold(plane, { whole: total, part });
  const { sides } = plane;
  const lengths: (number | null)[] = sides.map((side) =>
    isGiven(side) ? (side.length as number) : null,
  );
  const steps: Step[] = [];
  const set = (
    side: PlaneSide,
    length: number,
    by: Step["by"],
    from: readonly number[],
    among = 1,
  ) => {
    lengths[side.number - 1] = length;
    steps.push({ side: side.number, length, by, from, ...(among > 1 ? { among } : {}) });
  };
  const known = (side: PlaneSide) => lengths[side.number - 1] ?? null;
  for (let changed = true; changed; ) {
    changed = false;
    for (const side of sides) {
      const outer = pathed(plane, wayOf(side));
      if (known(side) === null && outer !== null) {
        set(side, outer, "path", []);
        changed = true;
      }
    }
    for (const side of sides) {
      const twin = sides.find((one) => areEqual(plane, one, side) && known(one) !== null);
      if (known(side) === null && twin !== undefined) {
        set(side, known(twin) as number, plane.equal ? "equal" : "ticks", [twin.number]);
        changed = true;
      }
    }
    for (const run of plane.runs) {
      const along = sides.filter((side) => run.sides.includes(side.number));
      const open = along.filter((side) => known(side) === null);
      const side = open[0];
      if (side === undefined || !open.every((one) => one === side || areEqual(plane, one, side))) {
        continue;
      }
      const told = along.filter((one) => !open.includes(one));
      const left = run.length - sum(told.map((one) => known(one) as number));
      if (left <= 0) return `a run its sides fit: side ${side.number} would be ${left}`;
      if (left % open.length !== 0) {
        return `a run its sides fit: ${open.length} equal sides would share ${left}`;
      }
      const from = told.map((one) => one.number);
      set(side, left / open.length, "run", from, open.length);
      changed = true;
    }
    for (const way of plane.square ? ways : []) {
      const along = sides.filter((side) => wayOf(side) === way);
      const others = (side: PlaneSide) => along.filter((one) => one !== side);
      const going = (side: PlaneSide, same: boolean) =>
        lengthOf(
          plane,
          lengths,
          others(side).filter((one) => (forward(one) === forward(side)) === same),
        );
      // The one side of the way not told, or, beside runs, one the others of the way tell with them.
      const side = along.find(
        (one) => known(one) === null && going(one, true) !== null && going(one, false) !== null,
      );
      if (side === undefined) continue;
      const long = (going(side, false) as number) - (going(side, true) as number);
      if (long <= 0) return `lengths that fit the figure: side ${side.number} would be ${long}`;
      set(
        side,
        long,
        way,
        others(side).map((one) => one.number),
      );
      changed = true;
    }
    // A run stands for its sides by the length told of it, so the sides left are those of none.
    const inRun = (side: PlaneSide) => plane.runs.some((run) => run.sides.includes(side.number));
    const open = sides.filter((side) => known(side) === null && !inRun(side));
    const side = open[0];
    const others = sides.filter((one) => !open.includes(one));
    const rest = lengthOf(plane, lengths, others);
    if (
      total !== null &&
      side !== undefined &&
      rest !== null &&
      open.every((one) => one === side || areEqual(plane, one, side))
    ) {
      const left = total - rest;
      if (left <= 0) return `a perimeter the sides fit: side ${side.number} would be ${left}`;
      if (left % open.length !== 0) {
        return `a perimeter the sides fit: ${open.length} equal sides would share ${left}`;
      }
      set(
        side,
        left / open.length,
        "perimeter",
        others.map((one) => one.number),
        open.length,
      );
      changed = true;
    }
  }
  // A length the ways or the perimeter tell may differ from that of a side it shares its ticks with.
  for (const side of sides) {
    const twin = sides.find(
      (one) =>
        areEqual(plane, one, side) &&
        known(one) !== null &&
        known(side) !== null &&
        known(one) !== known(side),
    );
    if (twin !== undefined) {
      const [a, b] = twin.number < side.number ? [twin, side] : [side, twin];
      return `lengths that fit the figure: sides ${a.number} and ${b.number} ${plane.equal ? "are equal" : "share their ticks"} and would be ${known(a)} and ${known(b)}`;
    }
  }
  for (const run of plane.runs) {
    const along = run.sides.map((side) => lengths[side - 1] ?? null);
    if (along.every((n) => n !== null) && sum(along as number[]) !== run.length) {
      return `a run its sides fit: sides ${run.sides[0]} to ${run.sides[run.sides.length - 1]} add up to ${sum(along as number[])}`;
    }
  }
  for (const way of plane.square ? ways : []) {
    const along = sides.filter((side) => wayOf(side) === way);
    const there = lengthOf(plane, lengths, along.filter(forward));
    const back = lengthOf(
      plane,
      lengths,
      along.filter((side) => !forward(side)),
    );
    if (there !== null && back !== null && there !== back) {
      return `lengths that fit the figure: the sides ${way === "across" ? "going right add up to" : "going down add up to"} ${there}, the others ${back}`;
    }
  }
  const round = lengthOf(plane, lengths, sides);
  if (total !== null && round !== null && round !== total) {
    return `a perimeter the sides fit: they add up to ${round}`;
  }
  return misfit(plane, lengths) ?? { lengths, steps };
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
  if (!plane.square) {
    const round = lengthOf(plane, lengths, plane.sides);
    return round === null ? undefined : { value: round, across: null, down: null };
  }
  const twice = (way: Way): number | null => {
    const along = plane.sides.filter((side) => wayOf(side) === way);
    for (const one of [along.filter(forward), along.filter((side) => !forward(side))]) {
      const known = lengthOf(plane, lengths, one);
      if (known !== null) return 2 * known;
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
