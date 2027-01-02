// A scene of the kind dots: a drawing of points and straight lines, or a sheet of squared paper
// read into one, with the pieces the lines cut, or in their place a lattice of pegs with the bands
// stretched on it, a lattice of points with sticks on its sides, a text of digits and signs laid
// with sticks, or a plane figure with the lengths of its sides, or a figure on squared paper by its
// corners; the row of options of whole numbers, or of sums beside a sum; the operations it plays,
// by their names — pick, a tap on a piece that shades it, keep, a tap on the empty copy that keeps
// the pieces shaded as a copy, check, which lays the sides and the square corners of bands, lay, a
// tap on an empty place that lays a stick there, move, which lifts a stick of a digit and puts it
// on another place of its number, or of any symbol where it goes across, walk, which leads a
// ladybird from a plane figure's first corner along its sides in turn, write, which writes a length
// of the box on a side of a plane figure, measure, which says a side of a figure drawn to scale by
// the short ones with a number of the box, push, which pushes a staircase's steps out to the sides
// of its box, join, two taps that join two halves of squares, suppose, which lays over the picture
// how an option of a fork reads it, draw, a tap on a point, which draws a figure of points and
// lines in one stroke, and choose, a tap on a thing of the box —; and the goal: how many triangles,
// squares or rectangles the drawing holds, how many of the bands are one, how many sticks lie, how
// many a row of squares takes and how many squares the sticks make, which thing of the box one
// stick moved makes, the sum two sticks moved make true, the fewest moves to another text, the
// perimeter of a plane figure, of its part or of a sheet, the length of a figure's side asked, how
// many short sides go round a figure drawn to scale, the walk all round a figure, or a staircase's
// steps pushed out to a rectangle; the area of a figure on squared paper or by its lengths, or
// every half of its squares joined; a figure of points and lines drawn whole in one stroke, the
// points such a stroke begins and ends at, how many points an odd number of lines meets at, or the
// fewest strokes. The reading finds no answer: the count, the thing and the length are the kind's.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { idPattern, maxIdLength } from "../line/things.js";
import type { Angles, AnglesGoal } from "./angles.js";
import {
  type AngleGoalName,
  angleGoals,
  angleOperations,
  checkAngles,
  readAnglesGoal,
} from "./anglesPlay.js";
import { readAngles } from "./anglesRead.js";
import { readArcs } from "./arcs.js";
import { type AreaOf, areaOf } from "./areas.js";
import { type Band, type Lattice, readBands } from "./bands.js";
import { maxKeptPieces } from "./copies.js";
import { maxJoined, type Ring, type RingGoal, readRing, readRingGoal, wantsOf } from "./degrees.js";
import {
  type Digits,
  type Layout,
  maxSymbols,
  readTarget,
  readText,
  sumPattern,
} from "./digits.js";
import { readHalves } from "./halves.js";
import { readPaper } from "./paper.js";
import { type Drawing, maxPieces, readDrawing, type Shape, shapes } from "./pieces.js";
import { maxTotal, type Plane, pushes, readPlane, stepsOf, ways } from "./plane.js";
import type { Regions } from "./regions.js";
import {
  checkRegions,
  type RegionGoalName,
  type RegionsGoal,
  readRegionsGoal,
  regionGoals,
  regionOperations,
} from "./regionsPlay.js";
import {
  checkRounds,
  goalGrounds,
  type Rounds,
  type RoundsGoal,
  type RoundsGoalName,
  readRoundsGoal,
  roundsGoals,
  roundsOperations,
} from "./rounds.js";
import { measuredSides, shortsOf, unwritten } from "./scaled.js";
import { readShares } from "./shares.js";
import {
  linesOf,
  maxApart,
  readSheet,
  readSheetGoal,
  type Sheet,
  type SheetGoal,
} from "./sheet.js";
import { readSlide } from "./slide.js";
import { allHalves, maxFigures, readSquares, type Squares, unjoined } from "./squares.js";
import { growsTo, maxRow, minRow, readSticks, rowOf, type Sticks } from "./sticks.js";
import { readFigure } from "./stroke.js";
import {
  maxSlide,
  readTriangle,
  readTriangleArea,
  type Triangle,
  type TrianglePart,
} from "./triangle.js";

/**
 * The least and the greatest number of the row of options, as far as the numbers a lesson tells go.
 */
export const minNumber = 0;
export const maxNumber = 10_000;

/** The fewest and the most things of the row of options. */
export const minBox = 2;
export const maxBox = 6;

/** The greatest area a goal may give of a rectangle whose length it asks: what a box may hold. */
export const maxArea = maxNumber;

/**
 * The operations a scene may play, in the order of the state's members; the solver tries the
 * moves of each in this order, and none of check.
 */
export const operationNames = [
  "pick",
  "keep",
  "check",
  "lay",
  "move",
  "walk",
  "write",
  "measure",
  "push",
  "join",
  "draw",
  "apart",
  "height",
  "slide",
  "link",
  ...angleOperations,
  ...regionOperations,
  ...roundsOperations,
  "suppose",
  "choose",
] as const;
export type OperationName = (typeof operationNames)[number];

/** What a goal counts: figures of a shape, or sticks. */
export const counts = [...shapes, "sticks"] as const;

/** What a goal asks, by the name of its one member. */
export const goalNames = [
  "count",
  "move-one",
  "move-two",
  "reach",
  "perimeter",
  "side-length",
  "shorts",
  "round",
  "rectangle",
  "area",
  "pairs",
  "one-stroke",
  "ends",
  "odd",
  "strokes",
  "perimeters",
  "cut",
  "whole",
  "lines",
  "possible",
  "wanted",
  ...angleGoals,
  ...regionGoals,
  ...roundsGoals,
] as const;

/** The goals of a figure drawn in one stroke. */
const strokeGoals = ["one-stroke", "ends", "odd", "strokes"] as const;
type StrokeGoal = (typeof strokeGoals)[number];

/**
 * A count: how many figures of a shape the drawing holds, or with sizes only those made of so many
 * pieces, or with first only those whose first piece, the least of their numbers, is one named;
 * how many of the bands are one, or how many squares the sticks make; or how many sticks
 * lie, or with a row how many sticks a row of that many squares side by side takes.
 */
export type Count =
  | { readonly of: Shape; readonly sizes?: readonly number[]; readonly first?: readonly number[] }
  | { readonly of: "sticks"; readonly row: number | null };

/**
 * The area asked: of one figure on squared paper, by its number, or how many squares more one takes
 * than the other.
 */
export type Area =
  | { readonly figure: number; readonly than: null }
  | { readonly figure: number; readonly than: number };

/**
 * The way round a figure drawn to scale the goal asks: its own or its part's, with the other of the
 * two, or the one asked of the figure whole by its part, where the statement gives it.
 */
export interface Round {
  readonly of: "whole" | "part";
  readonly whole: number | null;
  readonly part: number | null;
}

/**
 * What the statement gives beside the picture where a side's length is asked; null where it does
 * not.
 */
export interface SideLength {
  readonly perimeter: number | null;
  readonly part: number | null;
  readonly area: number | null;
}

/**
 * The goal: a count; or, on a text, which thing of the box one stick moved makes, or the sum two
 * sticks moved make true, the box's or the one the learner lays; or the layout of another text,
 * reached in the fewest moves; or the perimeter of a plane figure, of the part of it the scene
 * names, or of a sheet of squared paper; or the length of the side of a plane figure the scene
 * asks, with what the statement gives beside; or how many short sides go round a figure drawn to
 * scale, or round its part; or the ladybird walked all round the figure, every side once; or a
 * staircase's steps of both ways pushed out, which make a rectangle; or the area of a figure on
 * squared paper, in its squares, or how much larger one of two is, or the area of a plane figure by
 * its lengths, of the rectangles inside it or of what lies between; or every half of its squares
 * joined, two by two; or a figure of points and lines drawn whole in one stroke, the two points
 * such a stroke begins and ends at, how many points an odd number of its lines meets at, or the
 * fewest strokes that draw it; or the ways round the parts of a sheet cut apart, the length of a cut,
 * or the sheet itself from the sum of those ways; or the area of a triangle in a rectangle, or of what its height makes; or how many lines give
 * the points of a ring their numbers, whether any do, or the number of one of them; or an angle
 * marked or a side of a picture of angles, the two equal sides of a triangle there, a side led on,
 * or an angle carried to one equal to it; or an area of a picture of areas, two of them compared, a
 * line drawn there, or a tip slid to a place; or of half circles, the area of a figure with them, a
 * way along them, which of two is more, hollows filled, or the points of a line moved.
 */
export type Goal =
  | Count
  | { readonly of?: undefined; readonly moveOne: true }
  | { readonly of?: undefined; readonly moveTwo: true }
  | { readonly of?: undefined; readonly reach: Layout }
  | { readonly of?: undefined; readonly perimeter: Round }
  | { readonly of?: undefined; readonly sideLength: SideLength }
  | { readonly of?: undefined; readonly shorts: true }
  | { readonly of?: undefined; readonly planeArea: AreaOf }
  | { readonly of?: undefined; readonly round: true }
  | { readonly of?: undefined; readonly rectangle: true }
  | { readonly of?: undefined; readonly area: Area }
  | { readonly of?: undefined; readonly pairs: true }
  | { readonly of?: undefined; readonly stroke: StrokeGoal }
  | { readonly of?: undefined; readonly sheet: SheetGoal }
  | { readonly of?: undefined; readonly triangle: TrianglePart | "triangle" }
  | { readonly of?: undefined; readonly ring: RingGoal }
  | { readonly of?: undefined; readonly angles: AnglesGoal }
  | { readonly of?: undefined; readonly regions: RegionsGoal }
  | { readonly of?: undefined; readonly rounds: RoundsGoal };

/** A sum of the row of options: a thing by its ID, and its text. */
export interface Sum {
  readonly id: string;
  readonly sum: string;
}

export interface Scene {
  /** The drawing of lines or of a sheet of paper; of no point and no piece on a lattice or a text. */
  readonly drawing: Drawing;
  /** The lattice of pegs of a scene of bands, and null on any other. */
  readonly lattice: Lattice | null;
  /** The bands, in the scene's order; none on any other scene. */
  readonly bands: readonly Band[];
  /** The lattice of points of a scene of sticks with its sticks, and null on any other. */
  readonly sticks: Sticks | null;
  /** The text of a scene of digits with its symbols, and null on any other. */
  readonly digits: Digits | null;
  /** The plane figure of a scene of lengths, and null on any other. */
  readonly plane: Plane | null;
  /** The figure on squared paper of a scene of squares, and null on any other. */
  readonly squares: Squares | null;
  /** Whether the drawing is a figure to draw in one stroke, of points and lines and no pieces. */
  readonly stroke: boolean;
  /** The sheet cut apart, and null on any other scene. */
  readonly sheet: Sheet | null;
  /** The triangle in its rectangle, or two, and null on any other scene. */
  readonly triangle: Triangle | null;
  /** The points of a ring by how many lines each wants, and null on any other scene. */
  readonly ring: Ring | null;
  /** The points and lines with angles marked at them, and null on any other scene. */
  readonly angles: Angles | null;
  /** The points and lines with the areas they bound, by lengths or by shares, and null on any other scene. */
  readonly regions: Regions | null;
  /**
   * The figure or the line with half circles on its sides or its pieces, and null on any other
   * scene.
   */
  readonly rounds: Rounds | null;
  /** The row of options, its numbers in the order it shows them; empty where the scene has none, or sums. */
  readonly box: readonly number[];
  /** The row of options of sums, in the order it shows them; empty where the scene has none, or numbers. */
  readonly sums: readonly Sum[];
  /** The operations the scene plays. */
  readonly plays: ReadonlySet<OperationName>;
  /**
   * The numbers of the box said of sides, where the operation measure lists them and the others are
   * chosen; null where it lists none, and every number of the box is said of a side.
   */
  readonly sideNumbers: readonly number[] | null;
  readonly goal: Goal | null;
  /** Whether the panel writes the tally under the squares of the row the goal asks. */
  readonly tally: boolean;
}

/** The part of a thing among the options, a number or a sum by its ID, as line names the things of its box. */
export const boxPart = (thing: number | string): string => `box-${thing}`;

/** The part of a piece. */
export const piecePart = (piece: number): string => `piece-${piece}`;

type Box = Pick<Scene, "box" | "sums">;

function readNumbers(items: readonly unknown[], errors: SceneError[]): number[] | undefined {
  const box: number[] = [];
  for (const [i, item] of items.entries()) {
    const number = integer(item, pointer("/box", i), errors, minNumber, maxNumber);
    if (number === undefined) return undefined;
    if (box.includes(number)) {
      errors.push({ path: pointer("/box", i), message: "a number the box holds once" });
      return undefined;
    }
    box.push(number);
  }
  return box;
}

/** A string no longer than its limit, or undefined, for a reader that names what it should be. */
const within = (value: unknown, limit: number): unknown =>
  typeof value === "string" && value.length <= limit ? value : undefined;

function readSums(items: readonly unknown[], errors: SceneError[]): Sum[] | undefined {
  const sums: Sum[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer("/box", i);
    const members = object(item, at, errors, ["id", "sum"]);
    if (members === undefined) return undefined;
    const id = string(
      within(members.id, maxIdLength),
      pointer(at, "id"),
      errors,
      idPattern,
      `an ID in kebab-case, at most ${maxIdLength} characters`,
    );
    const sum = string(
      within(members.sum, maxSymbols),
      pointer(at, "sum"),
      errors,
      new RegExp(sumPattern),
      `a sum of at most ${maxSymbols} symbols with its =, as "5+2=7"`,
    );
    if (id === undefined || sum === undefined) return undefined;
    for (const [name, taken] of [
      ["id", sums.some((one) => one.id === id)],
      ["sum", sums.some((one) => one.sum === sum)],
    ] as const) {
      if (taken) {
        errors.push({ path: pointer(at, name), message: `${name} the box holds once` });
        return undefined;
      }
    }
    sums.push({ id, sum });
  }
  return sums;
}

/** The row of options: numbers, or sums where its things are objects, never the two together. */
function readBox(value: unknown, errors: SceneError[]): Box | undefined {
  const items = array(value, "/box", errors, minBox, maxBox);
  if (items === undefined) return undefined;
  if (items.some(isObject)) {
    if (!items.every(isObject)) {
      errors.push({ path: "/box", message: 'numbers, or sums each {"id", "sum"}, never both' });
      return undefined;
    }
    const sums = readSums(items, errors);
    return sums === undefined ? undefined : { box: [], sums };
  }
  const box = readNumbers(items, errors);
  return box === undefined ? undefined : { box, sums: [] };
}

/** The member that says a stick goes from any symbol to any other: only true, or left out. */
function checkAcross(
  members: Readonly<Record<string, unknown>>,
  at: string,
  errors: SceneError[],
): void {
  if (Object.hasOwn(members, "across") && members.across !== true) {
    errors.push({ path: pointer(at, "across"), message: "true, or left out" });
  }
}

/**
 * The places that say whether a stick goes across the text, the operation move and the goal of one
 * stick moved, by those of them the scene names: whether each says so. The goal of two sticks moved
 * says it by itself: the sums that take two are those whose sticks go from a digit to a sign.
 */
function acrossAt(root: Readonly<Record<string, unknown>>): Map<string, boolean> {
  const said = new Map<string, boolean>();
  for (const [group, name] of [
    ["operations", "move"],
    ["goal", "move-one"],
    ["goal", "move-two"],
  ] as const) {
    const members = root[group];
    if (!isObject(members) || !Object.hasOwn(members, name)) continue;
    const one = members[name];
    const across = name === "move-two" || (isObject(one) && one.across === true);
    said.set(pointer(pointer("", group), name), across);
  }
  return said;
}

/** The operations a scene plays, and the numbers its measure lists. */
type Operations = Pick<Scene, "plays" | "sideNumbers">;

/** The numbers measure says of sides, where it lists them, each once and in the order given. */
function readSideNumbers(value: unknown, errors: SceneError[]): number[] | undefined {
  const at = "/operations/measure/shorts";
  const items = array(value, at, errors, 1, maxBox - 1);
  if (items === undefined) return undefined;
  const numbers: number[] = [];
  for (const [i, item] of items.entries()) {
    const number = integer(item, pointer(at, i), errors, 1, maxNumber);
    if (number === undefined) return undefined;
    if (numbers.includes(number)) {
      errors.push({ path: pointer(at, i), message: "a number the list holds once" });
      return undefined;
    }
    numbers.push(number);
  }
  return numbers;
}

/** The parameter an operation may have: how a stick goes, or which numbers are said of sides. */
const parameters: Partial<Record<OperationName, readonly string[]>> = {
  move: ["across"],
  measure: ["shorts"],
};

function readOperations(value: unknown, errors: SceneError[]): Operations | undefined {
  const members = object(value, "/operations", errors, [], operationNames);
  if (members === undefined) return undefined;
  const plays = new Set<OperationName>();
  let sideNumbers: readonly number[] | null = null;
  for (const name of operationNames) {
    if (!Object.hasOwn(members, name)) continue;
    const at = pointer("/operations", name);
    const read = object(members[name], at, errors, [], parameters[name] ?? []);
    if (read === undefined) continue;
    if (name === "move") checkAcross(read, at, errors);
    if (name === "measure" && Object.hasOwn(read, "shorts")) {
      // A list refused is told its own errors, and nothing of what stands beside it.
      sideNumbers = readSideNumbers(read.shorts, errors) ?? [];
    }
    plays.add(name);
  }
  return { plays, sideNumbers };
}

/**
 * What a scene draws on: a lattice with bands, a lattice with sticks, a lattice that says neither,
 * which is refused as such and told nothing that holds of one of the two alone, a text of digits
 * and signs, a plane figure, a figure on squared paper, a sheet cut apart, a triangle in its
 * rectangle, a ring of points to join, points and lines with angles marked, or with areas told by
 * lengths or by shares, a figure to draw in one stroke, or a drawing of pieces.
 */
type Ground =
  | "bands"
  | "sticks"
  | "lattice"
  | "text"
  | "plane"
  | "squares"
  | "sheet"
  | "triangle"
  | "degrees"
  | "angles"
  | "slide"
  | "shares"
  | "arcs"
  | "halves"
  | "stroke"
  | "drawing";

/** A scene with no piece, as an operation of pieces is told of it. */
const noPieces = {
  bands: "a scene of bands",
  sticks: "a scene of sticks",
  lattice: "a scene on a lattice",
  text: "a scene of digits",
  plane: "a plane figure",
  squares: "a figure on squared paper",
  sheet: "a sheet cut apart",
  triangle: "a triangle in its rectangle",
  degrees: "a ring of points",
  angles: "a picture of angles",
  slide: "a picture of areas by lengths",
  shares: "a picture of areas by shares",
  arcs: "a figure with half circles",
  halves: "a line with half circles",
  stroke: "a figure to draw in one stroke",
} as const;

/** The grounds a count of figures is not of, each with what its goals ask in its place. */
const uncounted: Partial<Record<Ground, string>> = {
  squares: "the area: a figure on squared paper has its squares to count, and no pieces",
  stroke: "a goal of the stroke: a figure to draw in one has no pieces to count",
  sheet: "the ways round the parts or a cut's length: a sheet cut apart has no figures to count",
  triangle: "the area: a triangle in its rectangle has no pieces to count",
  degrees: "a goal of the lines: a ring of points has no pieces to count",
  angles: "an angle or a side: a picture of angles has no pieces to count",
  slide: "an area: a picture of areas has no figures to count",
  shares: "an area: a picture of areas has no figures to count",
  arcs: "the area: a figure with half circles has no figures to count",
  halves: "a way along the half circles: a line with them has no figures to count",
};

/**
 * The sizes of a count of figures — how many pieces each figure counted is made of — or its first
 * pieces — the least piece of each figure counted, as a strip's rectangles are listed by the line
 * they start from —: one number or more, each once, in the order given. They count the figures of a
 * drawing of lines or of a sheet of paper alone, whose figures are sets of pieces.
 */
function readPieces(
  name: "sizes" | "first",
  value: unknown,
  of: string | undefined,
  ground: Ground,
  errors: SceneError[],
): readonly number[] | undefined {
  const path = pointer("/goal/count", name);
  if (of === "sticks") {
    errors.push({ path, message: "a count of figures, whose pieces it counts" });
    return undefined;
  }
  if (ground !== "drawing") {
    errors.push({
      path,
      message: "a drawing of lines or a sheet of paper, whose figures are pieces",
    });
    return undefined;
  }
  const items = array(value, path, errors, 1, maxPieces);
  if (items === undefined) return undefined;
  const sizes: number[] = [];
  for (const [i, item] of items.entries()) {
    const size = integer(item, pointer(path, i), errors, 1, maxPieces);
    if (size === undefined) return undefined;
    if (sizes.includes(size)) {
      const what = name === "sizes" ? "a size" : "a piece";
      errors.push({ path: pointer(path, i), message: `${what} the list holds once` });
      return undefined;
    }
    sizes.push(size);
  }
  return sizes;
}

/**
 * A count of a scene: on a scene of bands it names them, `"in": "bands"`, and on any other it
 * names nothing to count in; sticks are counted on a scene of sticks or of digits alone, the first
 * of which counts no triangle and the second no figure, and a row is of a count of sticks on a
 * lattice; sizes and first pieces are of a count of the figures of a drawing.
 */
function readCount(value: unknown, ground: Ground, errors: SceneError[]): Count | undefined {
  const before = errors.length;
  const count = object(value, "/goal/count", errors, ["of"], ["in", "row", "sizes", "first"]);
  if (count === undefined) return undefined;
  const of = string(count.of, "/goal/count/of", errors, counts, `one of ${counts.join(", ")}`);
  const named = Object.hasOwn(count, "in");
  if (named && count.in !== "bands") {
    errors.push({ path: "/goal/count/in", message: '"bands", where the bands are counted' });
  } else if (named && ground !== "bands" && ground !== "lattice") {
    errors.push({ path: "/goal/count/in", message: "the scene's bands, which a lattice holds" });
  } else if (!named && ground === "bands") {
    errors.push({
      path: "/goal/count",
      message: 'the member "in", "bands": a scene of bands counts them',
    });
  }
  const instead = uncounted[ground];
  if (of === "sticks" && (ground === "bands" || ground === "drawing")) {
    errors.push({
      path: "/goal/count/of",
      message: "the scene's sticks, which a lattice or a text holds",
    });
  } else if ((of === "triangle" || of === "rectangle") && ground === "sticks") {
    errors.push({
      path: "/goal/count/of",
      message: "sticks or square: the count of sticks reads their squares alone",
    });
  } else if (of !== undefined && of !== "sticks" && ground === "plane") {
    errors.push({
      path: "/goal/count",
      message: "the perimeter or a side's length: a plane figure has no pieces to count",
    });
  } else if (of !== undefined && instead !== undefined) {
    errors.push({ path: "/goal/count", message: instead });
  } else if (of !== undefined && of !== "sticks" && ground === "text") {
    errors.push({
      path: "/goal/count/of",
      message: "sticks: the symbols of a text make no figure",
    });
  }
  let row: number | null | undefined = null;
  if (Object.hasOwn(count, "row") && of !== undefined && of !== "sticks") {
    // No number makes a row of a count of figures, so the row is told that alone.
    errors.push({ path: "/goal/count/row", message: "a count of sticks, whose row it is" });
  } else if (Object.hasOwn(count, "row") && (ground === "text" || ground === "plane")) {
    errors.push({ path: "/goal/count/row", message: "a lattice, whose squares make a row" });
  } else if (Object.hasOwn(count, "row")) {
    row = integer(count.row, "/goal/count/row", errors, minRow, maxRow);
  }
  const listed = (name: "sizes" | "first") =>
    Object.hasOwn(count, name) ? readPieces(name, count[name], of, ground, errors) : null;
  const sizes = listed("sizes");
  const first = listed("first");
  if (
    of === undefined ||
    row === undefined ||
    sizes === undefined ||
    first === undefined ||
    errors.length > before
  ) {
    return undefined;
  }
  if (of === "sticks") return { of, row };
  return {
    of: of as Shape,
    ...(sizes === null ? {} : { sizes }),
    ...(first === null ? {} : { first }),
  };
}

/**
 * The goal of a scene, by its one member: a count; or, on a text alone, which thing of the box
 * one stick moved makes, with no member, or the text to reach. The text's digits are undefined
 * where they were not read, and null on any other scene.
 */
function readGoal(
  value: unknown,
  ground: Ground,
  paper: boolean,
  digits: Digits | null | undefined,
  read: Partial<Pick<Drawn, "angles" | "regions" | "rounds">> | undefined,
  errors: SceneError[],
): Goal | undefined {
  const goal = object(value, "/goal", errors, [], goalNames);
  if (goal === undefined) return undefined;
  const [name, ...more] = goalNames.filter((one) => Object.hasOwn(goal, one));
  if (name === undefined || more.length > 0) {
    errors.push({
      path: "/goal",
      message: `one member: ${goalNames.map((one) => `"${one}"`).join(", ")}`,
    });
    return undefined;
  }
  if (name === "count") return readCount(goal.count, ground, errors);
  if (name === "perimeter" || name === "side-length") {
    return readLength(name, goal[name], ground, paper, errors);
  }
  if (name === "area" && ground === "plane") return readPlaneArea(goal.area, errors);
  const path = pointer("/goal", name);
  const figured = readFigured(name, goal[name], ground, read, errors);
  if (figured !== null) return figured;
  const stroke = strokeGoals.find((one) => one === name);
  if (stroke !== undefined) {
    if (ground !== "stroke") {
      errors.push({ path, message: "the points and the lines of a figure, which a stroke draws" });
      return undefined;
    }
    return object(goal[name], path, errors, []) && { stroke };
  }
  const members = object(
    goal[name],
    path,
    errors,
    name === "reach" ? ["text"] : [],
    name === "move-one" ? ["across"] : name === "area" ? ["of", "more", "than"] : [],
  );
  if (name === "area" || name === "pairs") {
    if (ground !== "squares") {
      errors.push({ path, message: "a figure on squared paper, whose squares it counts" });
      return undefined;
    }
    if (members === undefined) return undefined;
    return name === "area" ? readArea(members, path, errors) : { pairs: true };
  }
  if (name === "round" || name === "rectangle" || name === "shorts") {
    if (ground !== "plane") {
      const what =
        name === "shorts" ? "whose sides it counts" : "which its moves go round or push out";
      errors.push({ path, message: `a plane figure, ${what}` });
      return undefined;
    }
    if (members === undefined) return undefined;
    if (name === "shorts") return { shorts: true };
    return name === "round" ? { round: true } : { rectangle: true };
  }
  if (ground !== "text") {
    errors.push({ path, message: "the scene's text, a stick of which the goal moves" });
    return undefined;
  }
  if (members === undefined || digits === undefined || digits === null) return undefined;
  if (name === "move-one") {
    checkAcross(members, path, errors);
    return Object.keys(members).every((member) => member === "across")
      ? { moveOne: true }
      : undefined;
  }
  if (name === "move-two") return { moveTwo: true };
  const reach = readTarget(digits, members.text, pointer(path, "text"), errors);
  return reach === undefined ? undefined : { reach };
}

/** The goals of a sheet cut apart, of a ring of points, of angles and of areas, each with the grounds it is of. */
const figuredGoals: Partial<Record<(typeof goalNames)[number], readonly Ground[]>> = {
  perimeters: ["sheet"],
  cut: ["sheet"],
  whole: ["sheet"],
  lines: ["degrees"],
  possible: ["degrees"],
  wanted: ["degrees"],
  ...Object.fromEntries(angleGoals.map((name) => [name, ["angles"]])),
  difference: ["slide", "shares"],
  times: ["slide", "shares"],
  parallel: ["slide"],
  tip: ["slide"],
  "drawn-line": ["shares"],
  ...Object.fromEntries(roundsGoals.map((name) => [name, goalGrounds[name]])),
};

/** Whether a scene draws on a picture of areas, by lengths or by shares. */
const ofAreas = (ground: Ground): boolean => ground === "slide" || ground === "shares";

/** Whether a scene draws half circles, on a figure of squared paper or on a line. */
const ofRounds = (ground: Ground): boolean => ground === "arcs" || ground === "halves";

/** A picture a goal is of, as the goal is told of another's. */
const goalOf: Partial<Record<Ground, string>> = {
  sheet: "a sheet cut apart",
  degrees: "a ring of points by their numbers",
  angles: "a picture of angles, one of which or of whose sides it asks",
  slide: "a picture of areas by lengths",
  shares: "a picture of areas by shares",
  arcs: "a figure with half circles on its sides",
  halves: "a line with half circles on its pieces",
};

/**
 * A goal of a sheet cut apart, of a triangle in its rectangle, of a ring of points, of angles, of
 * areas or of half circles; undefined with its error added where it is ill formed or the scene has
 * no such picture, and null where the goal is of none of them.
 */
function readFigured(
  name: (typeof goalNames)[number],
  value: unknown,
  ground: Ground,
  read: Partial<Pick<Drawn, "angles" | "regions" | "rounds">> | undefined,
  errors: SceneError[],
): Goal | null | undefined {
  if (name === "area" && ground === "triangle") {
    const triangle = readTriangleArea(value, errors);
    return triangle === undefined ? undefined : { triangle };
  }
  const areas = ofAreas(ground) || ground === "arcs";
  const of = areas && name === "area" ? [ground] : figuredGoals[name];
  if (of === undefined) return null;
  if (!of.includes(ground)) {
    const message = of.map((one) => goalOf[one]).join(", or ");
    errors.push({ path: pointer("/goal", name), message });
    return undefined;
  }
  if (ofAreas(ground)) {
    const asked = readRegionsGoal(name as RegionGoalName, value, read?.regions, errors);
    return asked && { regions: asked };
  }
  if (ofRounds(ground)) {
    const asked = readRoundsGoal(name as RoundsGoalName, value, read?.rounds, errors);
    return asked && { rounds: asked };
  }
  if (ground === "angles") {
    const asked = readAnglesGoal(name as AngleGoalName, value, read?.angles, errors);
    return asked && { angles: asked };
  }
  if (name === "perimeters" || name === "cut" || name === "whole") {
    const sheet = readSheetGoal(name, value, errors);
    return sheet === undefined ? undefined : { sheet };
  }
  const ring = readRingGoal(name as "lines" | "possible" | "wanted", value, errors);
  return ring === undefined ? undefined : { ring };
}

/**
 * The area asked, by a figure's number: with no member of the one figure, with `of` of one of them,
 * or with `more` and `than` of how much larger the one is than the other. Whether the sheet has
 * the figures is checkArea's.
 */
function readArea(
  members: Readonly<Record<string, unknown>>,
  path: string,
  errors: SceneError[],
): Goal | undefined {
  const names = ["of", "more", "than"].filter((name) => Object.hasOwn(members, name));
  const said = names.join();
  if (said !== "" && said !== "of" && said !== "more,than") {
    errors.push({ path, message: 'no member, "of", or "more" and "than"' });
    return undefined;
  }
  const read = (name: string) => integer(members[name], pointer(path, name), errors, 1, maxFigures);
  if (said === "") return { area: { figure: 1, than: null } };
  if (said === "of") {
    const figure = read("of");
    return figure === undefined ? undefined : { area: { figure, than: null } };
  }
  const [figure, than] = [read("more"), read("than")];
  return figure === undefined || than === undefined ? undefined : { area: { figure, than } };
}

/**
 * The area asked of a plane figure: the whole of it, or, by `of`, the rectangles inside it or what
 * lies between.
 */
function readPlaneArea(value: unknown, errors: SceneError[]): Goal | undefined {
  const members = object(value, "/goal/area", errors, [], ["of"]);
  if (members === undefined) return undefined;
  if (!Object.hasOwn(members, "of")) return { planeArea: "whole" };
  const of = areaOf.find((one) => one === members.of);
  if (of === undefined || of === "whole") {
    errors.push({
      path: "/goal/area/of",
      message: '"inside" or "between", or no member of the whole figure',
    });
    return undefined;
  }
  return { planeArea: of };
}

/** The figures an area asks for are the sheet's: one named of two, two of them compared. */
function checkArea(
  root: Readonly<Record<string, unknown>>,
  goal: Goal | null | undefined,
  squares: Squares | null,
  errors: SceneError[],
): void {
  if (!goal || !("area" in goal) || squares === null) return;
  const { figure, than } = goal.area;
  const { length } = squares.figures;
  const asked = isObject(root.goal) && isObject(root.goal.area) ? root.goal.area : {};
  const bare = Object.keys(asked).length === 0;
  if (figure > length || (than ?? 1) > length || figure === than) {
    errors.push({
      path: "/goal/area",
      message: "figures the sheet has, two of them where one is larger than the other",
    });
  } else if (bare && length > 1) {
    errors.push({
      path: "/goal/area",
      message: '"of", or "more" and "than": the sheet has two figures',
    });
  }
}

/**
 * What a statement gives of lengths beside the picture, by the members a goal names; null where it
 * names none.
 */
function readGiven<Name extends "whole" | "part" | "perimeter" | "area">(
  members: Readonly<Record<string, unknown>>,
  path: string,
  names: readonly Name[],
  errors: SceneError[],
): Readonly<Record<Name, number | null>> | undefined {
  const given = names.map((name): [Name, number | null | undefined] => [
    name,
    Object.hasOwn(members, name)
      ? integer(members[name], pointer(path, name), errors, 1, name === "area" ? maxArea : maxTotal)
      : null,
  ]);
  return given.some(([, number]) => number === undefined)
    ? undefined
    : (Object.fromEntries(given) as Record<Name, number | null>);
}

/**
 * A goal of lengths: the perimeter, of a plane figure or of a sheet of squared paper, with no
 * member; of a figure drawn to scale by its part's, or its part's, by the figure's or by the
 * lengths drawn; or the length of the plane figure's side asked, with the perimeter, the part's or
 * a rectangle's area where the statement gives one.
 */
function readLength(
  name: "perimeter" | "side-length",
  value: unknown,
  ground: Ground,
  paper: boolean,
  errors: SceneError[],
): Goal | undefined {
  const path = pointer("/goal", name);
  const names = name === "perimeter" ? ["of", "whole", "part"] : ["perimeter", "part", "area"];
  const members = object(value, path, errors, [], names);
  if (members === undefined) return undefined;
  if (name === "perimeter") {
    const of = Object.hasOwn(members, "of") ? "part" : "whole";
    if (ground === "drawing" && paper && Object.keys(members).length === 0) {
      return { perimeter: { of, whole: null, part: null } };
    }
    if (ground === "plane") {
      if ((of === "part" && members.of !== "part") || Object.hasOwn(members, of)) {
        errors.push({
          path,
          message:
            '"part" of the whole figure\'s perimeter, or "of", "part", and "whole" of the part\'s',
        });
        return undefined;
      }
      const given = readGiven(members, path, ["whole", "part"], errors);
      return given === undefined ? undefined : { perimeter: { of, ...given } };
    }
    errors.push({
      path,
      message: "a plane figure or a sheet of squared paper, whose sides it adds",
    });
    return undefined;
  }
  if (ground !== "plane") {
    errors.push({ path, message: "a plane figure, the length of whose side it asks" });
    return undefined;
  }
  if (Object.keys(members).length > 1) {
    errors.push({ path, message: 'one member at most: "perimeter", "part" or "area"' });
    return undefined;
  }
  const given = readGiven(members, path, ["perimeter", "part", "area"], errors);
  return given === undefined ? undefined : { sideLength: given };
}

/** The way round the part of a figure that a goal gives; null where it gives none. */
export function partGiven(goal: Goal | null): number | null {
  if (goal === null) return null;
  if ("perimeter" in goal) return goal.perimeter.part;
  return "sideLength" in goal ? goal.sideLength.part : null;
}

/** The way round the part stands in the picture only where the goal gives it and the part has room. */
function checkTold(plane: Plane | null, goal: Goal | null, errors: SceneError[]): void {
  const message = plane?.told ? unwritten(plane, partGiven(goal)) : undefined;
  if (message !== undefined) errors.push({ path: "/plane/told", message });
}

/** A goal that names a part of the figure stands on a scene that names one. */
function checkPart(plane: Plane | null, goal: Goal | null | undefined, errors: SceneError[]): void {
  if (!goal || plane === null || plane.part !== null) return;
  const refuse = (path: string) =>
    errors.push({ path, message: 'a figure drawn to scale with a "part" by its sides' });
  if ("perimeter" in goal && (goal.perimeter.of === "part" || goal.perimeter.part !== null)) {
    refuse("/goal/perimeter");
  }
  if ("sideLength" in goal && goal.sideLength.part !== null) refuse("/goal/side-length/part");
  if ("shorts" in goal && !plane.scaled) {
    errors.push({
      path: "/goal/shorts",
      message: 'a figure drawn to scale, "scaled", whose sides are as long as drawn',
    });
  }
}

/** The members a scene draws by, unless a sheet of squared paper, a lattice or a text stands in their place. */
const drawn = ["points", "lines"] as const;

/** The members that each draw a scene by themselves, but the plane figure and the squared paper. */
const figured = [
  "sheet",
  "triangle",
  "degrees",
  "angles",
  "slide",
  "shares",
  "arcs",
  "halves",
] as const;

/** The members of a scene of bands, which stand in place of every other way to draw. */
const banded = ["lattice", "bands"] as const;

/** The members of a scene of sticks, which stand in place of every other way to draw. */
const sticked = ["lattice", "sticks"] as const;

/**
 * What a scene draws on, by the members it names, well formed or not: bands where it names them;
 * sticks where it names them or empty places and no bands; a lattice that says neither; a text
 * where it names one and no lattice; a figure to draw in one stroke where it names points or lines
 * and draws them, supposes a stroke or asks one; a drawing otherwise.
 */
function groundOf(root: Readonly<Record<string, unknown>>): Ground {
  const has = (name: string) => Object.hasOwn(root, name);
  if (has("bands")) return "bands";
  if (has("sticks") || has("empty")) return "sticks";
  if (has("lattice")) return "lattice";
  if (has("plane")) return "plane";
  if (has("squares")) return "squares";
  const own = figured.find(has);
  if (own !== undefined) return own;
  if (has("text")) return "text";
  return !has("paper") && drawn.some(has) && (laysStroke(root) || says(root.goal, strokeGoals))
    ? "stroke"
    : "drawing";
}

/** Whether a group of the scene's members has one of the names. */
const says = (group: unknown, names: readonly string[]): boolean =>
  isObject(group) && names.some((name) => Object.hasOwn(group, name));

/** Whether the scene names an operation that lays a stroke on its figure, the learner's or an option's. */
const laysStroke = (root: Readonly<Record<string, unknown>>): boolean =>
  says(root.operations, ["draw", "suppose"]);

/** The drawing of a scene on a lattice or of a text: no point, no line and no piece. */
const noDrawing: Drawing = { points: [], byName: new Map(), lines: [], stretches: [], pieces: [] };

type Drawn = Pick<
  Scene,
  | "drawing"
  | "lattice"
  | "bands"
  | "sticks"
  | "digits"
  | "plane"
  | "squares"
  | "stroke"
  | "sheet"
  | "triangle"
  | "ring"
  | "angles"
  | "regions"
  | "rounds"
>;

/** What a scene of no drawing, no bands, no sticks, no text and no figure holds of each. */
const undrawn: Drawn = {
  drawing: noDrawing,
  lattice: null,
  bands: [],
  sticks: null,
  digits: null,
  plane: null,
  squares: null,
  stroke: false,
  sheet: null,
  triangle: null,
  ring: null,
  angles: null,
  regions: null,
  rounds: null,
};

/** Whether the scene has every member of a group, each one it lacks named missing at the scene. */
function present(
  root: Readonly<Record<string, unknown>>,
  group: readonly string[],
  errors: SceneError[],
): boolean {
  const missing = group.filter((name) => !Object.hasOwn(root, name));
  for (const name of missing) {
    errors.push({ path: "", message: `the member "${name}" is missing` });
  }
  return missing.length === 0;
}

/** Each member of a scene that draws another way than the scene does, refused at its place. */
function alone(
  root: Readonly<Record<string, unknown>>,
  others: readonly string[],
  message: string,
  errors: SceneError[],
): void {
  for (const name of others.filter((other) => Object.hasOwn(root, other))) {
    errors.push({ path: pointer("", name), message });
  }
}

/**
 * What the scene draws: its lattice and bands, both there, with nothing beside them; or its
 * lattice and sticks, likewise; or its text, its plane figure or its figure on squared paper, alone;
 * or the drawing of its sheet of squared paper,
 * with no points and lines beside it; or of its points and lines, both there, cut into pieces or
 * drawn in one stroke.
 */
function readDrawn(
  root: Readonly<Record<string, unknown>>,
  errors: SceneError[],
): Drawn | undefined {
  const ground = groundOf(root);
  const others = [...drawn, "paper", "text", "plane", "squares", ...figured];
  if (ground === "lattice") {
    alone(root, others, "no member beside a lattice and its bands or sticks", errors);
    errors.push({ path: "", message: 'the member "bands" or "sticks" is missing' });
    return undefined;
  }
  if (ground === "bands") {
    alone(root, [...others, "sticks", "empty"], "no member beside a lattice and its bands", errors);
    const read = present(root, banded, errors)
      ? readBands(root.lattice, root.bands, errors)
      : undefined;
    return read === undefined ? undefined : { ...undrawn, ...read };
  }
  if (ground === "sticks") {
    alone(root, others, "no member beside a lattice and its sticks", errors);
    const sticks = present(root, sticked, errors)
      ? readSticks(root.lattice, root.sticks, root.empty, errors)
      : undefined;
    return sticks === undefined ? undefined : { ...undrawn, sticks };
  }
  if (ground === "plane") {
    const others = [...drawn, "paper", "text", "squares", ...figured];
    alone(root, others, "no member beside a plane figure", errors);
    const plane = readPlane(root.plane, errors);
    return plane === undefined ? undefined : { ...undrawn, plane };
  }
  if (ground === "squares") {
    const others = [...drawn, "paper", "text", ...figured];
    alone(root, others, "no member beside a figure on squared paper", errors);
    const squares = readSquares(root.squares, errors);
    return squares === undefined ? undefined : { ...undrawn, squares };
  }
  const one = figured.find((name) => name === ground);
  if (one !== undefined) {
    const others = [...drawn, "paper", "text", ...figured.filter((name) => name !== one)];
    alone(root, others, `no member beside ${noPieces[one]}`, errors);
    return readFiguredGround(root, one, errors);
  }
  if (ground === "text") {
    alone(root, [...drawn, "paper"], "no member beside a text", errors);
    const across = [...acrossAt(root).values()].includes(true);
    const digits = readText(root.text, "/text", errors, across);
    return digits === undefined ? undefined : { ...undrawn, digits };
  }
  if (ground === "stroke") {
    const figure = present(root, drawn, errors)
      ? readFigure(root.points, root.lines, laysStroke(root), errors)
      : undefined;
    return figure === undefined ? undefined : { ...undrawn, drawing: figure, stroke: true };
  }
  let drawing: Drawing | undefined;
  if (Object.hasOwn(root, "paper")) {
    alone(root, drawn, "no member beside a sheet of paper", errors);
    drawing = readPaper(root.paper, errors);
  } else if (present(root, drawn, errors)) {
    drawing = readDrawing(root.points, root.lines, errors);
  }
  return drawing === undefined ? undefined : { ...undrawn, drawing };
}

/**
 * The sheet, the triangle, the ring, the angles, the areas or the half circles of a scene of one.
 */
function readFiguredGround(
  root: Readonly<Record<string, unknown>>,
  ground: (typeof figured)[number],
  errors: SceneError[],
): Drawn | undefined {
  if (ground === "sheet") {
    const sheet = readSheet(root.sheet, errors);
    return sheet && { ...undrawn, sheet };
  }
  if (ground === "triangle") {
    const triangle = readTriangle(root.triangle, errors);
    return triangle && { ...undrawn, triangle };
  }
  if (ground === "angles") {
    const angles = readAngles(root.angles, errors);
    return angles && { ...undrawn, angles };
  }
  if (ground === "slide" || ground === "shares") {
    const read = ground === "slide" ? readSlide : readShares;
    const regions = read(root[ground], errors);
    return regions && { ...undrawn, regions };
  }
  if (ground === "arcs" || ground === "halves") {
    const rounds =
      ground === "arcs" ? readArcs(root.arcs, errors) : readHalves(root.halves, errors);
    return rounds && { ...undrawn, rounds };
  }
  const ring = readRing(root.degrees, errors);
  return ring && { ...undrawn, ring };
}

/**
 * What the moves of a sheet, of a triangle and of a ring need: the picture each is of, a height one
 * triangle, a top that slides a base short enough to stop at its whole places, and a
 * line a ring with every number told, of no more points than a finger tells apart; and a ring asked to be drawn, the lines.
 */
function checkFigured(
  ground: Ground,
  plays: ReadonlySet<OperationName>,
  read: Drawn | undefined,
  goal: Goal | null | undefined,
  refuse: (name: OperationName, message: string) => void,
  errors: SceneError[],
): void {
  if (plays.has("apart") && ground !== "sheet") {
    refuse("apart", "a sheet with its cuts, whose parts it draws apart");
  }
  if (
    plays.has("apart") &&
    read?.sheet &&
    ways.some((way) => linesOf(read.sheet as Sheet, way).length - 2 > maxApart[way])
  ) {
    const { across, down } = maxApart;
    refuse(
      "apart",
      `at most ${across} cuts across and ${down} down, for the room between the parts`,
    );
  }
  for (const name of (["height", "slide"] as const).filter((one) => plays.has(one))) {
    if (ground !== "triangle" && !(name === "slide" && ground === "slide")) {
      refuse(name, "a triangle in its rectangle, whose top it is of");
    }
  }
  if (plays.has("height") && (read?.triangle?.tops.length ?? 1) > 1) {
    refuse("height", "one triangle, not two");
  }
  if (plays.has("height") && read?.triangle?.dashed) {
    refuse("height", "a height that does not stand already, dashed");
  }
  if (plays.has("slide") && (read?.triangle?.base ?? 1) > maxSlide) {
    refuse("slide", `a base of at most ${maxSlide}, at whose whole places the top stops`);
  }
  if (plays.has("link") && ground !== "degrees" && !ofAreas(ground)) {
    refuse(
      "link",
      "a ring of points by their numbers, or a picture of areas, which it joins by lines",
    );
  }
  const ring = read?.ring ?? null;
  if (plays.has("link") && ring !== null && wantsOf(ring.wants) === null) {
    refuse("link", 'every point\'s number, and no "?"');
  }
  for (const name of (["link", "suppose"] as const).filter((one) => plays.has(one))) {
    if (ring !== null && ring.wants.length > maxJoined) {
      refuse(name, `a ring of at most ${maxJoined} points, whose lines it draws`);
    }
  }
  if (goal && "ring" in goal && goal.ring === "possible" && !plays.has("link")) {
    errors.push({ path: "/goal/possible", message: "the operation link, which draws the lines" });
  }
}

/**
 * What measure needs beside a plane figure drawn to scale and a box: the taps on the sides and on
 * the box its own, or, where it lists the numbers said of sides, a choice among the others, which
 * then may answer any goal of lengths.
 */
function checkMeasure(
  goal: Goal | null | undefined,
  { plays, sideNumbers }: Operations,
  plane: Plane | null | undefined,
  refuse: (name: OperationName, message: string) => void,
): void {
  const listed = sideNumbers !== null;
  const beside = (["walk", "write", "push", "choose"] as const).find(
    (name) => plays.has(name) && !(listed && name === "choose"),
  );
  if (beside !== undefined) {
    refuse("measure", `no ${beside} beside it: a tap on a side and one on the box are its own`);
  } else if (listed && !plays.has("choose")) {
    refuse("measure", 'the operation choose beside its "shorts", for the numbers that answer');
  } else if (plane && shortsOf(measuredSides(plane)) === null) {
    refuse("measure", "sides each a whole number of the shortest of them");
  } else if (goal && !("shorts" in goal) && !listed) {
    refuse(
      "measure",
      "the goal of the short sides round, or none: its numbers are no other answer",
    );
  }
}

/**
 * What walk, write and push need: a plane figure, whose sides a walk goes along; a side to write on
 * and a box of lengths for write, which a tap on the box serves alone, so the scene plays no choose
 * beside it; a staircase whose steps push out to the sides of its box for push.
 */
function checkLengths(
  goal: Goal | null | undefined,
  ground: Ground,
  operations: Operations,
  plane: Plane | null | undefined,
  boxed: boolean,
  refuse: (name: OperationName, message: string) => void,
): void {
  const { plays } = operations;
  if (plays.has("walk") && ground !== "plane") {
    refuse("walk", "a plane figure, along whose sides it goes");
  }
  if (plays.has("write")) {
    if (ground !== "plane") refuse("write", "a plane figure, on whose sides it writes");
    else if (!boxed) refuse("write", "the scene's box, whose lengths it writes");
    else if (plays.has("choose")) {
      refuse("write", "no choose beside it: a tap on the box writes a length on the side tapped");
    } else if (plane?.sides.every((side) => typeof side.length === "number")) {
      refuse("write", "a side of the figure whose length is not given");
    } else if (plane?.part || plane?.inside.length) {
      // A tap on a side near the part or the rectangle inside would be a tap on it too.
      refuse("write", "a figure with no part named and no rectangle inside");
    } else if (goal && ("planeArea" in goal || "shorts" in goal)) {
      refuse("write", "a goal the lengths written answer: the perimeter or a side's length");
    }
  }
  if (plays.has("measure")) {
    if (ground !== "plane" || plane?.scaled === false) {
      refuse("measure", "a plane figure drawn to scale, whose sides it says by the short ones");
    } else if (!boxed) refuse("measure", "the scene's box, whose numbers it writes on the sides");
    else checkMeasure(goal, operations, plane, refuse);
  }
  if (plays.has("push")) {
    if (ground !== "plane") refuse("push", "a plane figure, whose steps it pushes out");
    else if (plane?.inner.length) {
      refuse("push", "a figure with no side inside it, which a push would leave behind");
    } else if (plane?.inside.length) {
      refuse("push", "a figure with no rectangle inside it, which a push would leave behind");
    } else if (plane !== undefined && plane !== null && !pushes(plane)) {
      refuse(
        "push",
        "a staircase: every side across or down, and the sides that face each side of its box end to end",
      );
    }
  }
}

/** Whether an option may take the halves of the sheet each way: one figure, of an even count of them. */
function halved(squares: Squares): boolean {
  const { length } = allHalves(squares);
  const [figure, ...more] = squares.figures;
  return more.length === 0 && figure?.rest.length === 0 && length >= 2 && length % 2 === 0;
}

/**
 * What the additions of squared paper, of an option's supposition and of a stick that goes across
 * need: halves to join two by two; a picture an option reads another way, a plane figure, halves of
 * squares, or a text whose goal is one stick moved across it, or two, with no tap that moves its
 * sticks, since the supposition stands in their place; and the two places that say a stick goes
 * across saying one thing.
 */
function checkReadings(
  root: Readonly<Record<string, unknown>>,
  ground: Ground,
  plays: ReadonlySet<OperationName>,
  read: Drawn | undefined,
  refuse: (name: OperationName, message: string) => void,
  errors: SceneError[],
): void {
  const squares = read?.squares ?? null;
  if (plays.has("join")) {
    if (ground !== "squares") refuse("join", "a figure on squared paper, whose halves it joins");
    const why = squares === null ? undefined : unjoined(squares);
    if (why !== undefined) refuse("join", why);
  }
  const across = acrossAt(root);
  if (plays.has("suppose")) {
    const readings: readonly Ground[] = ["plane", "squares", "text", "stroke", ...figured];
    if (!readings.includes(ground)) {
      refuse(
        "suppose",
        "a plane figure, a figure on squared paper, a text, a figure to draw, a sheet cut apart, a triangle in its rectangle, a ring of points, a picture of angles or of areas, or one of half circles, which it reads",
      );
    } else if (ground === "stroke" && plays.has("draw")) {
      refuse("suppose", "no draw beside it: it lays its stroke where the learner's would lie");
    } else if (
      ground === "text" &&
      !["/goal/move-one", "/goal/move-two"].some((path) => across.get(path) === true)
    ) {
      refuse(
        "suppose",
        "the goal of one stick moved across the text, or of two, whose sticks it moves",
      );
    } else if (ground === "text" && (plays.has("move") || plays.has("lay"))) {
      refuse("suppose", "no move and no lay beside it: it lays the sticks where they would lie");
    } else if (squares !== null && !halved(squares)) {
      refuse(
        "suppose",
        "one figure of whole squares and halves alone, the halves an even count, two or more",
      );
    } else if (read?.sheet && new Set(read.sheet.cuts.map((cut) => cut.way)).size > 1) {
      refuse("suppose", "cuts that all run one way, for which it takes one length");
    }
  }
  if (new Set(across.values()).size === 2) {
    const [path] = [...across].find(([, said]) => !said) as [string, boolean];
    errors.push({
      path,
      message: across.has("/goal/move-two")
        ? '"across", true: two sticks moved go from any symbol to any other'
        : '"across" on both, the move and the goal of one stick moved, or on neither',
    });
  }
}

/** What an operation needs of the scene, which the reading names at the operation where it lacks it. */
function checkOperations(
  root: Readonly<Record<string, unknown>>,
  operations: Operations,
  read: Drawn | undefined,
  goal: Goal | null | undefined,
  things: Box | undefined,
  errors: SceneError[],
): void {
  const { plays } = operations;
  const drawing = read?.drawing;
  const refuse = (name: OperationName, message: string) =>
    errors.push({ path: pointer("/operations", name), message });
  const ground = groundOf(root);
  // Whether the scene names pick, well formed or not: one refused is told so at its own place.
  const picks = isObject(root.operations) && Object.hasOwn(root.operations, "pick");
  if (ground !== "drawing") {
    // Each operation of pieces is told that, and a keep nothing of the pick it would need.
    for (const name of (["pick", "keep"] as const).filter((one) => plays.has(one))) {
      refuse(name, `the pieces of a drawing or of a sheet of paper: ${noPieces[ground]} has none`);
    }
  } else if (plays.has("keep") && !picks) {
    refuse("keep", "the operation pick, whose pieces shaded a copy keeps");
  }
  if (plays.has("keep") && drawing !== undefined && drawing.pieces.length > maxKeptPieces) {
    refuse(
      "keep",
      `a drawing of at most ${maxKeptPieces} pieces, a copy of which is a part by its ID`,
    );
  }
  if (plays.has("check") && ground !== "bands" && ground !== "lattice") {
    refuse("check", "the scene's bands, whose sides and corners the operation lays");
  } else if (plays.has("check") && goal?.of === "triangle") {
    // What a check lays tells a square: beside a count of triangles it would ring a triangle.
    refuse("check", "a goal of squares, or none: a check lays what makes a band a square");
  }
  const laysOn = ground === "text" || (ground === "sticks" && root.empty !== undefined);
  if (plays.has("lay") && ground !== "lattice" && !laysOn) {
    refuse("lay", "the scene's empty places or its text, on a place of which the operation lays");
  }
  if (plays.has("move") && ground !== "text") {
    refuse("move", "the scene's text, a stick of whose digits the operation moves");
  }
  if (plays.has("choose") && root.box === undefined) {
    refuse("choose", "the scene's box, whose things the operation takes");
  }
  checkLengths(
    goal,
    ground,
    operations,
    read === undefined ? undefined : read.plane,
    root.box !== undefined,
    refuse,
  );
  checkReadings(root, ground, plays, read, refuse, errors);
  checkFigured(ground, plays, read, goal, refuse, errors);
  if (ground === "angles") {
    const asked = goal && "angles" in goal ? goal.angles : null;
    checkAngles(read?.angles, plays, root.box !== undefined, asked, refuse, errors);
  } else {
    for (const name of angleOperations.filter((one) => plays.has(one))) {
      refuse(name, "a picture of angles, on whose sides and angles it is played");
    }
  }
  if (ofAreas(ground)) {
    const asked = goal && "regions" in goal ? goal.regions : null;
    checkRegions(read?.regions, plays, asked, refuse, errors);
  } else if (plays.has("pass")) {
    refuse("pass", "a picture of areas by shares, whose pieces it passes an area between");
  }
  const round = goal && "rounds" in goal ? goal.rounds : null;
  checkRounds(
    ofRounds(ground) ? read?.rounds : null,
    plays,
    root.box === undefined || (things?.sums ?? []).length > 0 ? null : (things?.box ?? []),
    round,
    refuse,
    errors,
  );
  if (plays.has("draw") && ground !== "stroke") {
    refuse("draw", "the points and the lines of a figure, which it draws in one stroke");
  }
  // A figure drawn whole with nothing to draw it by is a goal no tap meets.
  if (goal && "stroke" in goal && goal.stroke === "one-stroke" && !plays.has("draw")) {
    errors.push({
      path: "/goal/one-stroke",
      message: "the operation draw, which draws the figure",
    });
  }
  if (goal && "pairs" in goal && !plays.has("join")) {
    errors.push({
      path: "/goal/pairs",
      message: "the operation join, which joins the halves two by two",
    });
  }
  // A text to reach with no stick to move or lay is a goal no tap meets.
  if (goal && "reach" in goal && !plays.has("move") && !plays.has("lay")) {
    errors.push({
      path: "/goal/reach",
      message: "the operation move or lay, by which the sticks come to read as the text",
    });
  }
  // So is a walk all round with no walk, and a rectangle with no push.
  if (goal && "round" in goal && !plays.has("walk")) {
    errors.push({
      path: "/goal/round",
      message: "the operation walk, which goes round the figure",
    });
  }
  const unmet = goal && "rectangle" in goal ? noRectangle(plays, read?.plane) : undefined;
  if (unmet !== undefined) errors.push({ path: "/goal/rectangle", message: unmet });
}

/** What the goal of a staircase's rectangle lacks for the learner's taps to meet it, if anything. */
function noRectangle(
  plays: ReadonlySet<OperationName>,
  plane: Plane | null | undefined,
): string | undefined {
  if (!plays.has("push")) return "the operation push, which pushes the steps out";
  if (plays.has("walk") || plays.has("write")) {
    return "no walk and no write beside it, which take the taps that push the steps out";
  }
  // A figure that pushes nothing out is refused at the operation.
  if (plane === undefined || plane === null || !pushes(plane)) return undefined;
  const steps = stepsOf(plane);
  return ways.every((way) => steps.includes(way))
    ? undefined
    : "steps of both ways, across and down, to push out";
}

/**
 * The row a goal asks grows from the sticks the scene gives: they are a row of squares side by
 * side, one square or more and no more than the row asked, so that the picture is of the question.
 * Where the scene lays sticks, they can grow the row to the one asked: a scene whose empty places
 * lack a place of it, by a slip of its author, would have a learner lay every stick and never
 * make the row.
 */
function checkRow(
  sticks: Sticks | null,
  goal: Goal | null,
  plays: ReadonlySet<OperationName> | undefined,
  errors: SceneError[],
): void {
  if (sticks === null || goal?.of !== "sticks" || goal.row === null) return;
  const squares = rowOf(sticks.lying);
  if (squares === null || squares > goal.row) {
    errors.push({
      path: "/goal/count/row",
      message: `the scene's sticks as a row of 1 to ${goal.row} squares side by side, which the row asked grows from`,
    });
  } else if (plays?.has("lay") && !growsTo(sticks, goal.row)) {
    errors.push({
      path: "/operations/lay",
      message: `a row shorter than the ${goal.row} squares asked, and empty places that hold every place it still lacks: sticks laid grow the row`,
    });
  }
}

/**
 * The goal of two sticks moved is of a sum, beside a box of sums or a move that lays the sum
 * itself.
 */
function checkTwo(
  digits: Digits,
  things: Box | undefined,
  moves: boolean,
  errors: SceneError[],
): void {
  const path = "/goal/move-two";
  if (!digits.text.includes("=")) {
    errors.push({ path, message: "a sum with its =, which two sticks moved make true" });
  } else if (things !== undefined && things.box.length > 0) {
    errors.push({ path: "/box", message: 'sums, each {"id", "sum"}: two sticks moved make a sum' });
  } else if (things !== undefined && things.sums.length === 0 && !moves) {
    errors.push({ path, message: "the operation move, or the scene's box of sums" });
  }
}

/**
 * What a box of sums and the goal of one stick moved, or of two, need of the scene. Sums stand
 * beside a sum alone, a text with its =, and beside no count, whose answer is a number. One stick
 * moved makes a number of a text of digits alone, and a sum of a sum, so the goal is of one of the
 * two, beside a box, of sums beside a sum.
 */
function checkThings(
  digits: Digits | null,
  goal: Goal | null | undefined,
  things: Box | undefined,
  moves: boolean,
  errors: SceneError[],
): void {
  const sum = digits?.text.includes("=") ?? false;
  const moved = (["moveOne", "moveTwo", "reach"] as const).some((name) => goal && name in goal);
  const counts = goal !== undefined && goal !== null && !moved;
  if (things !== undefined && things.sums.length > 0 && !sum) {
    errors.push({ path: "/box", message: "numbers: sums stand beside a text that is a sum" });
  } else if (things !== undefined && things.sums.length > 0 && counts) {
    errors.push({ path: "/box", message: "numbers: a count is a number of the box" });
  }
  if (digits !== null && goal && "moveTwo" in goal) checkTwo(digits, things, moves, errors);
  if (digits === null || !goal || !("moveOne" in goal)) return;
  if (!sum && digits.symbols.some((symbol) => symbol.number === null)) {
    errors.push({
      path: "/goal/move-one",
      message: "a text of digits alone, or a sum with its =: one stick moved makes one of the two",
    });
  } else if (things !== undefined && things.box.length + things.sums.length === 0) {
    errors.push({
      path: "/goal/move-one",
      message: "the scene's box, a thing of which one stick moved makes",
    });
  } else if (things !== undefined && sum && things.sums.length === 0) {
    errors.push({ path: "/box", message: 'sums, each {"id", "sum"}: one stick moved makes a sum' });
  }
}

/**
 * The tally a scene asks: only true, and only beside a goal that asks a row of sticks, under whose
 * squares the panel writes it as they are laid. Undefined with its error added where it is
 * refused, or where the goal was not read, which is told its own errors; false where it is left
 * out.
 */
function readTally(
  root: Readonly<Record<string, unknown>>,
  goal: Goal | null | undefined,
  errors: SceneError[],
): boolean | undefined {
  if (!Object.hasOwn(root, "tally")) return false;
  if (root.tally !== true) {
    errors.push({ path: "/tally", message: "true, or left out" });
    return undefined;
  }
  if (goal === undefined) return undefined;
  if (goal?.of !== "sticks" || goal.row === null) {
    errors.push({
      path: "/tally",
      message: "a goal that asks a row of sticks, under whose squares the tally stands",
    });
    return undefined;
  }
  return true;
}

/**
 * A scene read by the kind's schema, and refused where the schema cannot say it: what the drawing
 * refuses, as kinds/dots/pieces.ts lists it, the sheet of paper, as kinds/dots/paper.ts does, the
 * bands, as kinds/dots/bands.ts does, a figure on squared paper, as kinds/dots/squares.ts does, a
 * figure to draw in one stroke, as kinds/dots/stroke.ts does, the
 * sticks, as kinds/dots/sticks.ts does, and a text to
 * reach, as kinds/dots/digits.ts does; copies kept on a drawing of more pieces than a copy's part
 * names; a row asked of sticks that are no row of squares, or a longer one than asked; sticks
 * laid under a row asked that no laying makes; and an ID or a sum that two sums of a box have.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const root = object(
    input,
    "",
    errors,
    [],
    [
      ...drawn,
      "paper",
      ...banded,
      "sticks",
      "empty",
      "text",
      "plane",
      "squares",
      ...figured,
      "box",
      "operations",
      "goal",
      "tally",
    ],
  );
  if (root === undefined) return { ok: false, errors };
  const read = readDrawn(root, errors);
  const things: Box | undefined =
    root.box === undefined ? { box: [], sums: [] } : readBox(root.box, errors);
  const operations: Operations | undefined =
    root.operations === undefined
      ? { plays: new Set(), sideNumbers: null }
      : readOperations(root.operations, errors);
  const plays = operations?.plays;
  const paper = Object.hasOwn(root, "paper");
  const goal =
    root.goal === undefined
      ? null
      : readGoal(root.goal, groundOf(root), paper, read?.digits, read, errors);
  if (operations !== undefined) checkOperations(root, operations, read, goal, things, errors);
  if (read?.plane && goal && "sideLength" in goal && read.plane.asked === null) {
    errors.push({ path: "/goal/side-length", message: 'a figure with a side whose length is "?"' });
  }
  if (read !== undefined && goal !== undefined) checkRow(read.sticks, goal, plays, errors);
  const moves = plays?.has("move") ?? false;
  if (read !== undefined) checkThings(read.digits, goal, things, moves, errors);
  if (read !== undefined) checkPart(read.plane, goal, errors);
  if (read !== undefined && goal !== undefined) checkTold(read.plane, goal, errors);
  if (read !== undefined) checkArea(root, goal, read.squares, errors);
  const tally = readTally(root, goal, errors);
  if (
    read === undefined ||
    tally === undefined ||
    things === undefined ||
    operations === undefined ||
    goal === undefined ||
    errors.length > 0
  ) {
    return { ok: false, errors };
  }
  return { ok: true, scene: { ...read, ...things, ...operations, goal, tally } };
}
