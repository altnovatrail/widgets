// The reading of what `slide` and `shares`, two pictures of a scene of dots, have in common: points
// at places given, or found by the parts they divide a line in, or where two lines cross; figures
// outlined, lines, areas told; all of it exact, by the fractions of cores/arith.ts, then set on one
// grid. A point led past the end of a line, one on it and one at a crossing each wait for the points
// they are told by, in whatever order the scene gives them.
import {
  add,
  compare,
  divide,
  type Fraction,
  fraction,
  lcm,
  multiply,
  subtract,
} from "../../cores/arith.js";
import { array, integer, isObject, map, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import {
  alongLine,
  areaOfFigure,
  type Divided,
  figureRound,
  isOutlined,
  longOf,
  maxGrid,
  maxOutlines,
  maxPart,
  maxRegionArea,
  maxRegionLines,
  maxRegionPoints,
  maxTold,
  minRegionPoints,
  type OfPoints,
  type RegionPoint,
  type Regions,
  regionFigure,
  regionName,
  regionSide,
  roundOf,
  sideOf,
  stretchesOver,
  type ToldArea,
} from "./regions.js";
import { sheetUnit } from "./sheet.js";

/** An exact place, and the numbers it is drawn at, which no verdict reads. */
export type Exact = readonly [Fraction, Fraction];

/** How near two points may stand, as a part of the picture's greater side, so that letters keep apart. */
const NEAREST = 0.05;

/** How a point is told: by its place, or by two lines or a line's parts. */
type Told =
  | { readonly place: readonly [number, number] }
  | {
      readonly line: string;
      readonly parts: readonly [number, number];
      readonly past: boolean;
      readonly untold: boolean;
    }
  | { readonly cross: readonly [string, string] };

/** What is read of the points: each exact, how each is drawn, and the lines they divide. */
export interface ReadPoints {
  readonly exact: ReadonlyMap<string, Exact>;
  readonly drawn: ReadonlyMap<string, readonly [number, number]>;
  readonly divided: readonly Divided[];
}

const two = 'two points, as "AB"';

function readParts(value: unknown, at: string, errors: SceneError[]) {
  const pair = array(value, at, errors, 2, 2);
  const parts = [0, 1].map((i) =>
    pair === undefined ? undefined : integer(pair[i], pointer(at, i), errors, 1, maxPart),
  );
  return parts.includes(undefined) ? undefined : (parts as [number, number]);
}

function readPoint(value: unknown, at: string, most: number, errors: SceneError[]) {
  if (!isObject(value)) {
    const pair = array(value, at, errors, 2, 2);
    const place = [0, 1].map((i) =>
      pair === undefined ? undefined : integer(pair[i], pointer(at, i), errors, 0, most),
    );
    return place.includes(undefined) ? undefined : { place: place as [number, number] };
  }
  const side = (one: unknown, path: string) =>
    string(one, path, errors, new RegExp(regionSide), two);
  if (Object.hasOwn(value, "cross")) {
    const read = object(value, at, errors, ["cross"]);
    const lines = array(read?.cross, pointer(at, "cross"), errors, 2, 2);
    const [a, b] = [0, 1].map((i) =>
      lines === undefined ? undefined : side(lines[i], `${pointer(at, "cross")}/${i}`),
    );
    return a === undefined || b === undefined ? undefined : { cross: [a, b] as const };
  }
  const name = Object.hasOwn(value, "past") ? "past" : "on";
  const read = object(value, at, errors, [name, "parts"], ["untold"]);
  if (read === undefined) return undefined;
  const line = side(read[name], pointer(at, name));
  const parts = readParts(read.parts, pointer(at, "parts"), errors);
  const untold = Object.hasOwn(read, "untold");
  if (untold && read.untold !== true) {
    errors.push({ path: pointer(at, "untold"), message: "true, or left out" });
    return undefined;
  }
  return line === undefined || parts === undefined
    ? undefined
    : { line, parts, past: name === "past", untold };
}

const less = (a: Exact, b: Exact): Exact => [subtract(a[0], b[0]), subtract(a[1], b[1])];
const product = (a: Exact, b: Exact): Fraction =>
  subtract(multiply(a[0], b[1]), multiply(a[1], b[0]));
const between = (a: Exact, b: Exact, by: Fraction): Exact => [
  add(a[0], multiply(subtract(b[0], a[0]), by)),
  add(a[1], multiply(subtract(b[1], a[1]), by)),
];

/** The place a point told by others has, once those have theirs; a text where there is none. */
function placeOf(told: Told, at: ReadonlyMap<string, Exact>): Exact | string {
  const named = (side: string) => [...side].map((name) => at.get(name)) as [Exact, Exact];
  if ("place" in told) return [fraction(told.place[0]), fraction(told.place[1])];
  if ("line" in told) {
    const [near, far] = told.parts;
    const [a, b] = named(told.line);
    return between(a, b, told.past ? fraction(near + far, near) : fraction(near, near + far));
  }
  const [[a, b], [c, d]] = told.cross.map(named) as [[Exact, Exact], [Exact, Exact]];
  const turned = product(less(b, a), less(d, c));
  if (turned.num === 0) return "two lines that cross";
  return between(a, b, divide(product(less(c, a), less(d, c)), turned));
}

/** The letters a point is told by. */
const askedBy = (told: Told): string =>
  "place" in told ? "" : "line" in told ? told.line : told.cross.join("");

/**
 * The points of a picture, by their letters. Where `corners` is a number, just so many have a place,
 * and the exact places are then told from the first three of them alone, whichever way they are drawn: the
 * parts of a line, and so how many times one area holds another, are the same on every drawing.
 */
export function readPoints(
  value: unknown,
  path: string,
  most: number,
  corners: number | null,
  errors: SceneError[],
): ReadPoints | undefined {
  const members = map(value, path, errors);
  if (members === undefined) return undefined;
  const before = errors.length;
  const names = Object.keys(members);
  if (names.length < minRegionPoints || names.length > maxRegionPoints) {
    errors.push({ path, message: `${minRegionPoints} to ${maxRegionPoints} points` });
    return undefined;
  }
  const told = new Map<string, Told>();
  for (const name of names) {
    const at = pointer(path, name);
    if (name.search(new RegExp(regionName)) === -1) {
      errors.push({ path: at, message: "a name of one capital letter" });
      continue;
    }
    const read = readPoint(members[name], at, most, errors);
    if (read !== undefined) told.set(name, read);
  }
  for (const [name, one] of told) {
    const asked = askedBy(one);
    const lost = [...asked].find((each) => !names.includes(each) || each === name);
    if (lost !== undefined) {
      errors.push({ path: pointer(path, name), message: `other points of the scene: ${lost}` });
    } else if (["line" in one && asked, ...("cross" in one ? one.cross : [])].some(isTwice)) {
      errors.push({ path: pointer(path, name), message: "a line of two points" });
    }
  }
  const placed = [...told].filter(([, one]) => "place" in one);
  if (corners !== null && placed.length !== corners && errors.length === before) {
    const message = `${corners} points by their places, and every other by the parts of a line or a crossing`;
    errors.push({ path, message });
  }
  if (errors.length > before) return undefined;
  const drawn = new Map<string, Exact>(
    placed.map(([name, one]) => [name, placeOf(one, new Map())]) as [string, Exact][],
  );
  const exact =
    corners === null ? drawn : new Map(placed.map(([name], i) => [name, FRAME[i] as Exact]));
  for (let left = told.size - placed.length; left > 0; left--) {
    const next = [...told].find(
      ([name, one]) => !exact.has(name) && [...askedBy(one)].every((each) => exact.has(each)),
    );
    if (next === undefined) {
      errors.push({ path, message: "points told by others that do not lead back to themselves" });
      return undefined;
    }
    const [name, one] = next;
    for (const places of new Set([exact, drawn])) {
      const at = exactly(() => placeOf(one, places)) ?? "parts that keep its place on a fine grid";
      if (typeof at === "string") {
        errors.push({ path: pointer(path, name), message: at });
        return undefined;
      }
      places.set(name, at);
    }
  }
  const number = ({ num, den }: Fraction) => num / den;
  return {
    exact,
    drawn: new Map([...drawn].map(([name, [x, y]]) => [name, [number(x), number(y)] as const])),
    divided: [...told.values()].flatMap((one): Divided[] =>
      "line" in one && !one.untold ? [dividedBy(one, names, told)] : [],
    ),
  };
}

const isTwice = (side: string | false): boolean => side !== false && side[0] === side[1];

/** The line a point divides, by its ends, in equal units: from the first point named to the last. */
function dividedBy(
  { line, parts, past }: Extract<Told, { line: string }>,
  names: readonly string[],
  told: ReadonlyMap<string, Told>,
): Divided {
  const own = names.find((name) => {
    const one = told.get(name);
    return one !== undefined && "line" in one && one.line === line && one.parts === parts;
  }) as string;
  const end = past ? own : (line[1] as string);
  return { ends: sideOf(line[0] as string, end), units: parts[0] + parts[1] };
}

const [ZERO, ONE] = [fraction(0), fraction(1)];
/** Three corners of a frame of their own, in which the parts of a line are what they are on any. */
const FRAME: readonly Exact[] = [
  [ZERO, ZERO],
  [ONE, ZERO],
  [ZERO, ONE],
];

/** A result of exact numbers, or undefined where one of them is no safe whole number. */
function exactly<T>(work: () => T): T | undefined {
  try {
    return work();
  } catch (error) {
    if (error instanceof RangeError) return undefined;
    throw error;
  }
}

/** The steps of a grid in one unit on which every one of some places is whole; undefined past the finest. */
export function gridOf(places: readonly Exact[]): number | undefined {
  const steps = exactly(() => places.flat().reduce((all, { den }) => lcm(all, den), 1));
  if (steps === undefined || steps > maxGrid) return undefined;
  const far = places
    .flat()
    .some(({ num, den }) => (num / den) * steps > maxGrid || (-num / den) * steps > maxGrid);
  return far ? undefined : steps;
}

/** A place on the grid of so many steps in a unit. */
export const onGrid = (
  [x, y]: Exact,
  steps: number,
): { readonly x: number; readonly y: number } => ({
  x: (x.num * steps) / x.den,
  y: (y.num * steps) / y.den,
});

/** The points on their grid; undefined with its error added where the grid is too fine or two are too near. */
export function pointsOn(
  { exact, drawn }: ReadPoints,
  steps: number | undefined,
  path: string,
  errors: SceneError[],
): RegionPoint[] | undefined {
  if (steps === undefined) {
    errors.push({
      path,
      message: "parts that keep every place on a fine grid: these come to too many",
    });
    return undefined;
  }
  const points = [...exact].map(([name, at]): RegionPoint => {
    const [left, top] = drawn.get(name) as readonly [number, number];
    return { name, ...onGrid(at, steps), left, top };
  });
  const spread = (by: "left" | "top") => {
    const all = points.map((one) => one[by]);
    return Math.max(...all) - Math.min(...all);
  };
  const least = NEAREST * Math.max(spread("left"), spread("top"));
  for (const [i, one] of points.entries()) {
    const near = points.slice(0, i).find((other) => {
      const [dx, dy] = [one.left - other.left, one.top - other.top];
      return dx * dx + dy * dy < least * least || (dx === 0 && dy === 0);
    });
    if (near !== undefined) {
      errors.push({
        path: pointer(path, one.name),
        message: `a point apart from ${near.name}, by a twentieth of the picture or more`,
      });
      return undefined;
    }
  }
  return points;
}

/** A side by two points of the picture, as it is spelled. */
export function readSide(
  value: unknown,
  path: string,
  on: OfPoints,
  errors: SceneError[],
): string | undefined {
  const side = string(value, path, errors, new RegExp(regionSide), two);
  if (side === undefined) return undefined;
  const [a, b] = [...side] as [string, string];
  if (a !== b && [a, b].every((name) => on.points.some((point) => point.name === name))) {
    return sideOf(a, b);
  }
  errors.push({ path, message: "two points of the scene" });
  return undefined;
}

/** A figure by its points all round, as it is spelled. */
export function readFigure(
  value: unknown,
  path: string,
  on: OfPoints,
  errors: SceneError[],
): string | undefined {
  const what = 'the points of a figure all round, as "ABD"';
  const names = string(value, path, errors, new RegExp(regionFigure), what);
  if (names === undefined) return undefined;
  const lost = [...names].find((name) => !on.points.some((point) => point.name === name));
  const figure = lost === undefined ? figureRound(on, [...names]) : undefined;
  if (figure === undefined) {
    const message =
      lost === undefined
        ? "points whose sides, one after another, bound a figure and do not cross"
        : `points of the scene: it has no ${lost}`;
    errors.push({ path, message });
  }
  return figure;
}

/** A list, each member read by one rule and no two alike; undefined where one is refused. */
export function readList<T>(
  value: unknown,
  path: string,
  most: number,
  errors: SceneError[],
  read: (item: unknown, at: string) => T | undefined,
  key: (one: T) => string,
): T[] | undefined {
  const items = array(value, path, errors, 1, most);
  if (items === undefined) return undefined;
  const all: T[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const one = read(item, at);
    if (one === undefined) return undefined;
    if (all.some((other) => key(other) === key(one))) {
      errors.push({ path: at, message: "each of the list once" });
      return undefined;
    }
    all.push(one);
  }
  return all;
}

/** The figures outlined and the lines beside them: what of the picture is drawn from the start. */
export function readLines(
  members: Readonly<Record<string, unknown>>,
  path: string,
  on: OfPoints,
  errors: SceneError[],
): { readonly stretches: string[]; readonly sides: string[] } | undefined {
  const own = (one: string) => one;
  const figures = !Object.hasOwn(members, "figures")
    ? []
    : readList(
        members.figures,
        pointer(path, "figures"),
        maxOutlines,
        errors,
        (item, at) => readFigure(item, at, on, errors),
        own,
      );
  const lines = !Object.hasOwn(members, "lines")
    ? []
    : readList(
        members.lines,
        pointer(path, "lines"),
        maxRegionLines,
        errors,
        (item, at) => readSide(item, at, on, errors),
        own,
      );
  if (figures === undefined || lines === undefined) return undefined;
  const all = [...figures.flatMap(roundOf), ...lines];
  return { stretches: stretchesOver(on, all), sides: longOf(on, all) };
}

/** The areas told, each of a figure by its points. */
export function readTold(
  value: unknown,
  path: string,
  on: OfPoints,
  errors: SceneError[],
): ToldArea[] | undefined {
  return readList(
    value,
    path,
    maxTold,
    errors,
    (item, at) => {
      const one = object(item, at, errors, ["figure", "area"]);
      if (one === undefined) return undefined;
      const figure = readFigure(one.figure, pointer(at, "figure"), on, errors);
      const area = integer(one.area, pointer(at, "area"), errors, 1, maxRegionArea);
      return figure === undefined || area === undefined ? undefined : { figure, area };
    },
    ({ figure }) => figure,
  );
}

/** Refuses the first area told of a figure not drawn whole, and the first that is not what the scene makes it. */
export function checkTold(
  told: readonly ToldArea[],
  regions: Pick<Regions, "points" | "stretches" | "half">,
  path: string,
  errors: SceneError[],
): boolean {
  const bare = told.findIndex(({ figure }) => !isOutlined(regions, regions.stretches, figure));
  if (bare !== -1) {
    const message = "a figure whose every side is drawn, where its area is written";
    errors.push({ path: `${path}/${bare}/figure`, message });
    return false;
  }
  const comesTo = (figure: string) => areaOfFigure(regions, figure);
  const wrong = told.findIndex(
    ({ figure, area }) => compare(comesTo(figure), fraction(area)) !== 0,
  );
  if (wrong === -1) return true;
  const { num, den } = comesTo((told[wrong] as ToldArea).figure);
  const message = `the area the rest of the scene gives it, ${den === 1 ? num : `${num}/${den}`}`;
  errors.push({ path: `${path}/${wrong}/area`, message });
  return false;
}

/** The unit written after a length, null where the scene gives none. */
export const readUnit = (
  members: Readonly<Record<string, unknown>>,
  path: string,
  errors: SceneError[],
): string | null | undefined =>
  Object.hasOwn(members, "unit")
    ? string(
        members.unit,
        pointer(path, "unit"),
        errors,
        new RegExp(sheetUnit),
        "a unit of 1 to 4 letters",
      )
    : null;

/** The lines divided, one of each ends in the units they all have; refused where two lie over one another. */
export function unitsOf(
  divided: readonly Divided[],
  on: OfPoints,
  path: string,
  errors: SceneError[],
): Divided[] | undefined {
  const all: Divided[] = [];
  for (const one of divided) {
    const at = all.findIndex(({ ends }) => ends === one.ends);
    if (at !== -1) {
      all[at] = { ends: one.ends, units: lcm((all[at] as Divided).units, one.units) };
      continue;
    }
    const over = all.find(
      ({ ends }) =>
        alongLine(on, ends).filter((name) => alongLine(on, one.ends).includes(name)).length > 1,
    );
    if (over !== undefined) {
      const message = `a line in parts no other's lie on: ${one.ends} and ${over.ends}, one of which the scene may leave untold`;
      errors.push({ path, message });
      return undefined;
    }
    all.push(one);
  }
  const fine = all.find(({ units }) => units > MOST_UNITS);
  if (fine === undefined && all.length <= MOST_DIVIDED) return all;
  const message =
    fine === undefined
      ? `at most ${MOST_DIVIDED} lines in parts, each of whose units has ticks of its own`
      : `a line in at most ${MOST_UNITS} equal units: ${fine.ends} has ${fine.units}`;
  errors.push({ path, message });
  return undefined;
}

/** The most equal units of a line, and the most lines divided, that a phone keeps apart. */
const MOST_UNITS = 12;
const MOST_DIVIDED = 4;
