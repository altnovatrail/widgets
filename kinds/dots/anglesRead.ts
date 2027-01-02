// The reading of points and lines with angles marked, a scene of dots: what the schema refuses, and
// what it cannot say — a point off its line, two lines of two points in common, an angle marked
// twice —; then that the points draw what the scene tells, an angle told as wide as it says and sides
// said equal as long; and last that all it tells holds together, with what it comes to.
import { array, integer, map, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import {
  type AnglePoint,
  type Angles,
  anglePointPattern,
  type Corner,
  cornerAt,
  cornerPattern,
  drawnWide,
  far,
  headingsOf,
  letterPattern,
  lineWalkPattern,
  maxAlike,
  maxAngleLines,
  maxAnglePoints,
  maxCorners,
  maxDegrees,
  maxEqual,
  maxParallel,
  maxPlace,
  maxRegular,
  maxSideLength,
  maxTimes,
  minAngleLines,
  minAnglePoints,
  minApart,
  minDegrees,
  pointNamed,
  type Ray,
  rayOf,
  regularDegrees,
  regularPattern,
  regularSides,
  roundCorners,
  roundSides,
  sideOn,
  sidePattern,
  stretchesOn,
  type Told,
  turnTo,
} from "./angles.js";
import { settle } from "./anglesSolver.js";
import { sheetUnit } from "./sheet.js";

/** How far the picture may be from what it says: degrees of an angle, and parts of a length. */
const OFF_DEGREES = 1;
const OFF_LENGTH = 0.04;
/** How far an angle worked out may be drawn from what it comes to: those it is made of add up. */
const OFF_WORKED = 3;
/** How far a point may stand off the line it is on, in the scene's units: less than a pixel's half. */
const OFF_LINE = 2;

function readPoints(value: unknown, errors: SceneError[]): AnglePoint[] | undefined {
  const path = "/angles/points";
  const members = map(value, path, errors);
  if (members === undefined) return undefined;
  const before = errors.length;
  const names = Object.keys(members);
  if (names.length < minAnglePoints || names.length > maxAnglePoints) {
    errors.push({ path, message: `${minAnglePoints} to ${maxAnglePoints} points` });
    return undefined;
  }
  const points: AnglePoint[] = [];
  for (const name of names) {
    const at = pointer(path, name);
    if (name.search(new RegExp(anglePointPattern)) === -1) {
      errors.push({ path: at, message: "a name of one capital letter" });
      continue;
    }
    const pair = array(members[name], at, errors, 2, 2);
    const [x, y] = [0, 1].map((i) =>
      pair === undefined ? undefined : integer(pair[i], pointer(at, i), errors, 0, maxPlace),
    );
    if (x === undefined || y === undefined) continue;
    const point = { name, x, y };
    const near = points.find((one) => far(one, point) < minApart);
    if (near !== undefined) {
      errors.push({ path: at, message: `a point at least ${minApart} from ${near.name}` });
    }
    points.push(point);
  }
  return errors.length > before ? undefined : points;
}

/** Whether a line's points stand on it, one after another from its first to its last. */
function straight(points: readonly AnglePoint[], line: string): boolean {
  const on = [...line].map((name) => pointNamed(points, name));
  const [a, b] = [on[0], on[on.length - 1]] as [AnglePoint, AnglePoint];
  const long = far(a, b);
  let last = 0;
  return on.slice(1, -1).every((p) => {
    const off = Math.abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / long;
    const along = ((b.x - a.x) * (p.x - a.x) + (b.y - a.y) * (p.y - a.y)) / long;
    const next = along > last && along < long;
    last = along;
    return off <= OFF_LINE && next;
  });
}

function readLines(
  value: unknown,
  points: readonly AnglePoint[],
  errors: SceneError[],
): string[] | undefined {
  const path = "/angles/lines";
  const items = array(value, path, errors, minAngleLines, maxAngleLines);
  if (items === undefined) return undefined;
  const before = errors.length;
  const known = new Set(points.map((point) => point.name));
  const lines: string[] = [];
  const refuse = (i: number, message: string) => errors.push({ path: pointer(path, i), message });
  for (const [i, item] of items.entries()) {
    const line = string(
      item,
      pointer(path, i),
      errors,
      new RegExp(lineWalkPattern),
      'the points of a line in order, as "AEC"',
    );
    if (line === undefined) continue;
    const names = [...line];
    const lost = names.find((name) => !known.has(name));
    if (lost !== undefined) refuse(i, `points of the scene: it has no ${lost}`);
    else if (new Set(names).size < names.length) refuse(i, "each point of a line once");
    else if (!straight(points, line)) refuse(i, "points one after another on one straight line");
    else if (lines.some((one) => names.filter((name) => one.includes(name)).length > 1)) {
      refuse(i, "a line of its own: two lines share one point at the most");
    } else lines.push(line);
  }
  if (errors.length > before) return undefined;
  const loose = points.find(({ name }) => !lines.some((line) => line.includes(name)));
  if (loose === undefined) return lines;
  errors.push({ path, message: `every point on a line: ${loose.name} is on none` });
  return undefined;
}

/** The place each of a list of texts is read at, with what is not of the form refused there. */
function readEach<Read>(
  value: unknown,
  path: string,
  errors: SceneError[],
  most: number,
  read: (item: unknown, path: string) => Read | undefined,
  least = 1,
): Read[] | undefined {
  const items = array(value, path, errors, least, most);
  if (items === undefined) return undefined;
  const all = items.map((item, i) => read(item, pointer(path, i)));
  return all.every((one) => one !== undefined) ? (all as Read[]) : undefined;
}

/** A side by two points of one line, as the line has them in order. */
function readSide(
  lines: readonly string[],
  value: unknown,
  path: string,
  errors: SceneError[],
): string | undefined {
  const what = 'two points of one line, as "AB"';
  const side = string(value, path, errors, new RegExp(sidePattern), what);
  if (side === undefined) return undefined;
  const on = sideOn(lines, side);
  if (on === undefined) errors.push({ path, message: what });
  return on;
}

function readCorner(
  lines: readonly string[],
  value: unknown,
  path: string,
  errors: SceneError[],
): Corner | undefined {
  const members = object(value, path, errors, ["at"], ["degrees", "letter", "times"]);
  if (members === undefined) return undefined;
  const what = 'three points, the corner in the middle, as "BAC"';
  const at = string(members.at, pointer(path, "at"), errors, new RegExp(cornerPattern), what);
  const has = (name: string) => Object.hasOwn(members, name);
  const degrees = has("degrees")
    ? integer(members.degrees, pointer(path, "degrees"), errors, minDegrees, maxDegrees)
    : null;
  const name = has("letter")
    ? string(
        members.letter,
        pointer(path, "letter"),
        errors,
        new RegExp(letterPattern),
        "one small letter of a to z",
      )
    : null;
  const times = has("times")
    ? integer(members.times, pointer(path, "times"), errors, 2, maxTimes)
    : 1;
  if (has("degrees") && has("letter")) {
    errors.push({ path, message: '"degrees" or a "letter", not both' });
    return undefined;
  }
  if (has("times") && !has("letter")) {
    errors.push({
      path: pointer(path, "times"),
      message: 'a "letter" beside it, so many of which',
    });
    return undefined;
  }
  if (at === undefined || degrees === undefined || name === undefined || times === undefined) {
    return undefined;
  }
  const [from, middle, to] = [...at] as [string, string, string];
  const rays = [rayOf(lines, middle, from), rayOf(lines, middle, to)];
  const [a, b] = rays;
  if (a === undefined || b === undefined || a.line === b.line) {
    errors.push({ path: pointer(path, "at"), message: "an angle between two lines of the scene" });
    return undefined;
  }
  return { at, rays: [a, b], degrees, letter: name === null ? null : { name, times } };
}

const sameRays = (a: Corner, b: Corner): boolean => {
  const key = ({ rays }: Corner) =>
    rays
      .map(({ line, forward }) => `${line}${forward}`)
      .sort()
      .join();
  return a.at[1] === b.at[1] && key(a) === key(b);
};

function readCorners(
  lines: readonly string[],
  value: unknown,
  errors: SceneError[],
): Corner[] | undefined {
  const path = "/angles/corners";
  const corners = readEach(value, path, errors, maxCorners, (item, at) =>
    readCorner(lines, item, at, errors),
  );
  const twice = corners?.findIndex((corner, i) =>
    corners.slice(0, i).some((one) => sameRays(one, corner)),
  );
  if (twice === undefined || twice === -1) return corners;
  errors.push({ path: pointer(path, twice), message: "an angle marked once" });
  return undefined;
}

/** Groups of two things or more, each thing in one group and once. */
function readGroups<Thing>(
  value: unknown,
  path: string,
  errors: SceneError[],
  most: number,
  read: (item: unknown, path: string) => Thing | undefined,
): Thing[][] | undefined {
  const seen: Thing[] = [];
  return readEach(value, path, errors, most, (group, at) =>
    readEach(
      group,
      at,
      errors,
      maxCorners,
      (item, place) => {
        const thing = read(item, place);
        if (thing === undefined) return undefined;
        if (seen.includes(thing)) {
          errors.push({ path: place, message: "a thing of one group, named once" });
          return undefined;
        }
        seen.push(thing);
        return thing;
      },
      2,
    ),
  );
}

/** A stretch at an end of a line, with another beside it that is drawn from the start. */
function readAhead(
  lines: readonly string[],
  value: unknown,
  errors: SceneError[],
): string[] | undefined {
  const path = "/angles/ahead";
  const seen: string[] = [];
  return readEach(value, path, errors, maxAngleLines, (item, at) => {
    const side = readSide(lines, item, at, errors);
    if (side === undefined) return undefined;
    const line = lines.find((one) => one.includes(side)) ?? "";
    const stretches = stretchesOn(line);
    const end = [stretches[0], stretches[stretches.length - 1]].includes(side);
    const left = stretches.filter((one) => one !== side && !seen.includes(one));
    const tip = stretches[0] === side ? side[0] : side[1];
    const message =
      !end || left.length === 0
        ? "the first or the last stretch of a line that is drawn before it"
        : seen.includes(side)
          ? "a stretch once"
          : lines.some((one) => one !== line && (one[0] === tip || one.at(-1) === tip))
            ? `a stretch to a point no other line ends at: one ends at ${tip}`
            : undefined;
    if (message === undefined) {
      seen.push(side);
      return side;
    }
    errors.push({ path: at, message });
    return undefined;
  });
}

function readRegular(
  lines: readonly string[],
  value: unknown,
  path: string,
  errors: SceneError[],
): string | undefined {
  const what = 'the points all round a regular figure, as "ABCD"';
  const figure = string(value, path, errors, new RegExp(regularPattern), what);
  if (figure === undefined) return undefined;
  const sides = roundSides(figure);
  const message =
    new Set(figure).size < figure.length || sides.some((one) => sideOn(lines, one) === undefined)
      ? "points joined one after another all round, each once"
      : !(regularSides as readonly number[]).includes(figure.length)
        ? `a figure of ${regularSides.join(", ")} sides, whose angles are whole`
        : undefined;
  if (message === undefined) return figure;
  errors.push({ path, message });
  return undefined;
}

/** What the picture draws otherwise than it says: an angle of another width, a side of another length. */
function untrue(told: Told): SceneError | undefined {
  const { points, lines, corners, alike, equal, parallel, lengths, regular } = told;
  const headings = headingsOf(told);
  const wide = corners.map((corner) => drawnWide(headings, corner.rays));
  const long = (side: string) =>
    far(...([...side].map((name) => pointNamed(points, name)) as [AnglePoint, AnglePoint]));
  const at = (path: string, i: number) => pointer(`/angles/${path}`, i);
  const uneven = (sides: readonly string[]) => {
    const all = sides.map(long);
    return Math.max(...all) > Math.min(...all) * (1 + OFF_LENGTH);
  };
  for (const [i, { at: name, degrees }] of corners.entries()) {
    const drawn = wide[i] as number;
    if (drawn < minDegrees - OFF_DEGREES || drawn > maxDegrees + OFF_DEGREES) {
      const message = `an angle of ${minDegrees} to ${maxDegrees} degrees, with room to mark it`;
      return { path: at("corners", i), message };
    }
    if (degrees !== null && Math.abs(drawn - degrees) > OFF_DEGREES) {
      const message = `points that draw ${name} of ${degrees} degrees: they draw ${Math.round(drawn)}`;
      return { path: at("corners", i), message };
    }
  }
  for (const [i, group] of alike.entries()) {
    const all = group.map((corner) => wide[corner] as number);
    if (Math.max(...all) - Math.min(...all) > 2 * OFF_DEGREES) {
      return { path: at("alike", i), message: "angles drawn alike" };
    }
  }
  for (const [i, group] of equal.entries()) {
    if (uneven(group)) return { path: at("equal", i), message: "sides drawn of one length" };
  }
  for (const [i, group] of parallel.entries()) {
    const all = group.map((line) => headings[line] as number);
    const off = all.map((one) => Math.abs(turnTo(all[0] as number, one)));
    if (off.some((one) => Math.min(one, 180 - one) > OFF_DEGREES)) {
      return { path: at("parallel", i), message: "lines drawn parallel" };
    }
  }
  for (const [i, figure] of regular.entries()) {
    const rays = roundCorners(figure).map((corner) => {
      const [from, middle, to] = [...corner] as [string, string, string];
      return [rayOf(lines, middle, from), rayOf(lines, middle, to)] as [Ray, Ray];
    });
    const degrees = regularDegrees(figure.length);
    const off = rays.some((two) => Math.abs(drawnWide(headings, two) - degrees) > OFF_DEGREES);
    if (off || uneven(roundSides(figure))) {
      return {
        path: at("regular", i),
        message: "a figure drawn with equal sides and equal angles",
      };
    }
  }
  const scales = lengths.map(({ side, length }) => long(side) / length);
  for (const [i, scale] of scales.entries()) {
    const first = scales[0] as number;
    if (Math.max(scale, first) > Math.min(scale, first) * (1 + OFF_LENGTH)) {
      return { path: at("lengths", i), message: "lengths drawn to one scale" };
    }
  }
  return undefined;
}

const members = [
  "ahead",
  "corners",
  "alike",
  "equal",
  "parallel",
  "lengths",
  "unit",
  "regular",
] as const;

/**
 * The picture read from a scene, with what its angles and sides come to; undefined with its errors
 * added where the schema refuses it, where the points draw otherwise than it says, and where what
 * it tells does not hold together.
 */
export function readAngles(value: unknown, errors: SceneError[]): Angles | undefined {
  const read = object(value, "/angles", errors, ["points", "lines"], members);
  if (read === undefined) return undefined;
  const before = errors.length;
  const points = readPoints(read.points, errors);
  const lines = points && readLines(read.lines, points, errors);
  if (points === undefined || lines === undefined) return undefined;
  /** A list the scene may leave out, which is then empty. */
  const list = <Read>(
    name: (typeof members)[number],
    of: (value: unknown) => Read[] | undefined,
  ) => (Object.hasOwn(read, name) ? of(read[name]) : []);
  const at = (name: string) => `/angles/${name}`;
  const ahead = list("ahead", (one) => readAhead(lines, one, errors));
  const corners = list("corners", (one) => readCorners(lines, one, errors));
  const alike = list("alike", (one) =>
    readGroups(one, at("alike"), errors, maxAlike, (item, path) => {
      const corner = cornerAt({ corners: corners ?? [] }, item);
      if (corner !== -1) return corner;
      errors.push({ path, message: "an angle of the corners marked" });
      return undefined;
    }),
  );
  const side = (item: unknown, path: string) => readSide(lines, item, path, errors);
  const equal = list("equal", (one) => readGroups(one, at("equal"), errors, maxEqual, side));
  const parallel = list("parallel", (one) =>
    readGroups(one, at("parallel"), errors, maxParallel, (item, path) => {
      const on = side(item, path);
      return on === undefined ? undefined : lines.findIndex((l) => sideOn([l], on) !== undefined);
    }),
  );
  const lengths = list("lengths", (one) =>
    readEach(one, at("lengths"), errors, maxCorners, (item, path) => {
      const told = object(item, path, errors, ["side", "length"]);
      const on = told && side(told.side, pointer(path, "side"));
      const long = told && integer(told.length, pointer(path, "length"), errors, 1, maxSideLength);
      return on === undefined || long === undefined ? undefined : { side: on, length: long };
    }),
  );
  const unit = Object.hasOwn(read, "unit")
    ? string(read.unit, at("unit"), errors, new RegExp(sheetUnit), "a unit of 1 to 4 letters")
    : null;
  const regular = list("regular", (one) =>
    readEach(one, at("regular"), errors, maxRegular, (item, path) =>
      readRegular(lines, item, path, errors),
    ),
  );
  if (
    ahead === undefined ||
    corners === undefined ||
    alike === undefined ||
    equal === undefined ||
    parallel === undefined ||
    lengths === undefined ||
    unit === undefined ||
    regular === undefined ||
    errors.length > before
  ) {
    return undefined;
  }
  const told = { points, lines, ahead, corners, alike, equal, parallel, lengths, unit, regular };
  const off = untrue(told) ?? twiceTold(told);
  const settled = off ?? settle(told);
  const wrong = "path" in settled ? settled : misdrawn(told, settled);
  if ("path" in settled || wrong !== undefined) {
    errors.push(wrong as SceneError);
    return undefined;
  }
  return { ...told, ...settled };
}

/** An angle or a side drawn otherwise than what it is worked out to be. */
function misdrawn(
  told: Told,
  { worked, sides }: Pick<Angles, "worked" | "sides">,
): SceneError | undefined {
  const headings = headingsOf(told);
  for (const [i, { at, rays }] of told.corners.entries()) {
    const value = worked[i]?.value;
    if (value === undefined) continue;
    const comes = value.num / value.den;
    const drawn = drawnWide(headings, rays);
    if (Math.abs(drawn - comes) > OFF_WORKED) {
      const message = `points that draw ${at} near ${Math.round(comes)} degrees, which it comes to: they draw ${Math.round(drawn)}`;
      return { path: pointer("/angles/corners", i), message };
    }
  }
  const long = (side: string) =>
    far(...([...side].map((name) => pointNamed(told.points, name)) as [AnglePoint, AnglePoint]));
  const [longest] = [...told.lengths].sort((a, b) => b.length - a.length);
  if (longest === undefined) return undefined;
  // A side that is what is left of others takes their errors, so each is held to the longest told.
  const whole = long(longest.side);
  const off = sides.find(({ side, worked: { value } }) => {
    const comes = (value.num / value.den / longest.length) * whole;
    return Math.abs(long(side) - comes) > OFF_LENGTH * Math.max(whole, comes);
  });
  return off === undefined
    ? undefined
    : {
        path: "/angles/lengths",
        message: `points that draw ${off.side} as long as it comes to, to the scale of ${longest.side}`,
      };
}

/** A side whose length the scene tells twice. */
function twiceTold({ lengths }: Told): SceneError | undefined {
  const sides = lengths.map(({ side }) => side);
  const twice = sides.findIndex((side, i) => sides.indexOf(side) < i);
  return twice === -1
    ? undefined
    : { path: pointer("/angles/lengths", twice), message: "a side whose length is told once" };
}
