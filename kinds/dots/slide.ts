// Areas by lengths, a scene of dots: points at whole places of the statement's own units, figures
// outlined, and a triangle whose base stays while its tip slides along a line beside it, which runs
// the base's way, so that the area stays as it is. The places, the lengths and the areas told are one
// picture, and each length and each area told is held to what the places give it.
import { type Fraction, fraction, gcd } from "../../cores/arith.js";
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Place, turn } from "./pieces.js";
import {
  maxLengths,
  maxRegionLength,
  type OfPoints,
  pointOf,
  type RegionPoint,
  type Regions,
  regionName,
} from "./regions.js";
import {
  checkTold,
  gridOf,
  pointsOn,
  readLines,
  readList,
  readPoints,
  readSide,
  readTold,
  readUnit,
} from "./regionsRead.js";

/** The greatest coordinate of a place, in units of the scene, and the most places of a tip. */
export const maxReach = 100;
export const maxTips = 3;
export const maxHeights = 3;
export const maxSteps = 24;
/** The most squares of the places that one unit of area may take. */
export const maxSquares = 50;

/** A triangle whose tip slides: on the grid, and as it is drawn. */
export interface Slider {
  /** The base, by its two points. */
  readonly base: string;
  /** The places of the tip along its line, from one end to the other. */
  readonly places: readonly (Place & { readonly left: number; readonly top: number })[];
  /** Where the tips stand from the start, by their places: the first slides, each other one stays. */
  readonly tips: readonly number[];
  /** The letter of the tip that slides, or null. */
  readonly name: string | null;
}

/** A height drawn to a side that runs straight across or down: its two ends as drawn, and its length. */
export interface Height {
  readonly to: string;
  readonly from: readonly [number, number];
  readonly foot: readonly [number, number];
  readonly length: number;
}

export interface Slide {
  readonly triangle: Slider | null;
  readonly heights: readonly Height[];
  /** How many steps of the grid a unit of length takes. */
  readonly grid: number;
}

/** The part of a height by its number, in the order the scene gives them. */
export const heightPart = (number: number): string => `height-${number}`;

const members = [
  "figures",
  "lines",
  "told",
  "lengths",
  "unit",
  "squares",
  "triangle",
  "heights",
] as const;

/** A whole place of the scene, in units from the left and the top. */
function readPlace(value: unknown, path: string, errors: SceneError[]): Place | undefined {
  const pair = array(value, path, errors, 2, 2);
  const [x, y] = [0, 1].map((i) =>
    pair === undefined ? undefined : integer(pair[i], pointer(path, i), errors, 0, maxReach),
  );
  return x === undefined || y === undefined ? undefined : { x, y };
}

/** The places of a tip, and its base they run beside; undefined with an error where they do not. */
function placesOf(
  base: string,
  from: Place,
  to: Place,
  steps: number | undefined,
  on: OfPoints,
  grid: number,
  errors: SceneError[],
): Slider["places"] | undefined {
  const path = "/slide/triangle";
  const [a, b] = [...base].map((name) => pointOf(on, name)) as [RegionPoint, RegionPoint];
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const most = gcd(dx, dy);
  const count = steps ?? most;
  if (most === 0 || count > maxSteps || most % count !== 0) {
    const message = `a line of 1 to ${maxSteps} steps, each from one whole place to another`;
    errors.push({ path: steps === undefined ? `${path}/to` : `${path}/steps`, message });
    return undefined;
  }
  const places = Array.from({ length: count + 1 }, (_, i) => {
    const [left, top] = [from.x + (dx * i) / count, from.y + (dy * i) / count];
    return { x: left * grid, y: top * grid, left, top };
  });
  if ((b.x - a.x) * dy !== (b.y - a.y) * dx || turn(a, b, places[0] as Place) === 0) {
    errors.push({ path: `${path}/to`, message: "a line beside the base that runs its way" });
    return undefined;
  }
  return places;
}

function readTriangle(
  value: unknown,
  on: OfPoints,
  grid: number,
  errors: SceneError[],
): Slider | undefined {
  const path = "/slide/triangle";
  const optional = ["steps", "name"];
  const read = object(value, path, errors, ["base", "from", "to", "tips"], optional);
  if (read === undefined) return undefined;
  const before = errors.length;
  const has = (name: string) => Object.hasOwn(read, name);
  const at = (name: string) => pointer(path, name);
  const base = readSide(read.base, at("base"), on, errors);
  const from = readPlace(read.from, at("from"), errors);
  const to = readPlace(read.to, at("to"), errors);
  const steps = has("steps") ? integer(read.steps, at("steps"), errors, 1, maxSteps) : undefined;
  const name = has("name")
    ? string(read.name, at("name"), errors, new RegExp(regionName), "one capital letter")
    : null;
  if (name && on.points.some((point) => point.name === name)) {
    errors.push({ path: at("name"), message: "a letter no point of the scene has" });
  }
  if (errors.length > before || !base || !from || !to || name === undefined) return undefined;
  const places = placesOf(base, from, to, steps, on, grid, errors);
  if (places === undefined) return undefined;
  const last = places.length - 1;
  const tips = readList(
    read.tips,
    at("tips"),
    maxTips,
    errors,
    (tip, where) => integer(tip, where, errors, 0, last),
    String,
  );
  return tips === undefined ? undefined : { base, places, tips, name };
}

/** A height from a point, or from a place of the tip, to the line of a side that runs across or down. */
function readHeight(
  value: unknown,
  path: string,
  on: OfPoints,
  places: Slider["places"],
  grid: number,
  errors: SceneError[],
): Height | undefined {
  const one = object(value, path, errors, ["from", "to"]);
  if (one === undefined) return undefined;
  const to = readSide(one.to, pointer(path, "to"), on, errors);
  const named = on.points.find(({ name }) => name === one.from);
  const start = named ?? (typeof one.from === "number" ? places[one.from] : undefined);
  if (start === undefined) {
    const message = "a point of the scene, or a place of the tip by its number";
    errors.push({ path: pointer(path, "from"), message });
    return undefined;
  }
  if (to === undefined) return undefined;
  const [a, b] = [...to].map((name) => pointOf(on, name)) as [RegionPoint, RegionPoint];
  const [across, down] = [a.y === b.y, a.x === b.x];
  const far = across ? a.y - start.y : down ? a.x - start.x : 0;
  if (far !== 0 && far % grid === 0) {
    const foot: [number, number] = across ? [start.left, a.top] : [a.left, start.top];
    return { to, from: [start.left, start.top], foot, length: (far < 0 ? -far : far) / grid };
  }
  errors.push({
    path: pointer(path, "to"),
    message: "a side that runs straight across or down, a whole number of units away",
  });
  return undefined;
}

/** The lengths told, each held to the places of its two ends. */
function readLengths(
  value: unknown,
  on: OfPoints,
  grid: number,
  errors: SceneError[],
): Regions["lengths"] | undefined {
  const path = "/slide/lengths";
  return readList(
    value,
    path,
    maxLengths,
    errors,
    (item, at) => {
      const one = object(item, at, errors, ["side", "length"]);
      if (one === undefined) return undefined;
      const side = readSide(one.side, pointer(at, "side"), on, errors);
      const length = integer(one.length, pointer(at, "length"), errors, 1, maxRegionLength);
      if (side === undefined || length === undefined) return undefined;
      const [a, b] = [...side].map((name) => pointOf(on, name)) as [RegionPoint, RegionPoint];
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      if (dx * dx + dy * dy === length * length * grid * grid) return { side, length };
      errors.push({ path: pointer(at, "length"), message: "the length its two places give it" });
      return undefined;
    },
    ({ side }) => side,
  );
}

/** The picture of a scene whose areas are told by lengths; undefined with its errors added where it is none. */
export function readSlide(value: unknown, errors: SceneError[]): Regions | undefined {
  const path = "/slide";
  const root = object(value, path, errors, ["points"], members);
  if (root === undefined) return undefined;
  const has = (name: string) => Object.hasOwn(root, name);
  const at = (name: string) => pointer(path, name);
  const read = readPoints(root.points, at("points"), maxReach, null, errors);
  if (read === undefined) return undefined;
  const grid = gridOf([...read.exact.values()]);
  const points = pointsOn(read, grid, at("points"), errors);
  if (points === undefined || grid === undefined) return undefined;
  const on = { points };
  const before = errors.length;
  const lines = readLines(root, path, on, errors);
  const unit = readUnit(root, path, errors);
  const squares = has("squares") ? integer(root.squares, at("squares"), errors, 2, maxSquares) : 1;
  const triangle = has("triangle") ? readTriangle(root.triangle, on, grid, errors) : null;
  const lengths = has("lengths") ? readLengths(root.lengths, on, grid, errors) : [];
  const told = has("told") ? readTold(root.told, at("told"), on, errors) : [];
  const heights =
    has("heights") && triangle !== undefined
      ? readList(
          root.heights,
          at("heights"),
          maxHeights,
          errors,
          (item, where) => readHeight(item, where, on, triangle?.places ?? [], grid, errors),
          ({ from, to }) => `${from.join()} ${to}`,
        )
      : [];
  if (has("squares") && (has("lengths") || has("heights"))) {
    errors.push({
      path: at("squares"),
      message: "no length beside it: the places are then the areas' alone",
    });
  }
  if (errors.length > before || !lines || !squares || !told || !lengths || !heights) {
    return undefined;
  }
  const half: Fraction = fraction(1, 2 * grid * grid * squares);
  if (!checkTold(told, { points, stretches: lines.stretches, half }, at("told"), errors)) {
    return undefined;
  }
  return {
    points,
    ...lines,
    divided: [],
    told,
    lengths,
    unit: unit ?? null,
    half,
    slide: { triangle: triangle ?? null, heights, grid },
    shares: null,
  };
}
