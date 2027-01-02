// What a learner does with the areas of a picture, a scene of dots: slides a triangle's tip along its
// line, joins two points by a line, and passes an area on from a piece that is known to its neighbour.
// An option of a fork shows the areas it adds and takes away. The goals, what answers them, and the
// moves that lead to each are here too, every area compared as an exact fraction.
import {
  add,
  compare,
  divide,
  type Fraction,
  fraction,
  fractionText,
  multiply,
  subtract,
} from "../../cores/arith.js";
import { integer, isObject, object, pointer } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { turn } from "./pieces.js";
import {
  areaOfFigure,
  crossing,
  figureRound,
  isDrawn,
  type OfPoints,
  pairsOf,
  pointOf,
  type Regions,
  regionFigure,
  sideOf,
  sidePartOf,
  stretchesAlong,
  stretchesOver,
} from "./regions.js";
import { readFigure, readList, readSide } from "./regionsRead.js";
import { neighbours } from "./shares.js";
import { maxSteps, type Slider } from "./slide.js";

/** The operation of a picture of areas that no other picture has. */
export const regionOperations = ["pass"] as const;

/** What a goal asks of a picture of areas, by the name of its one member, but the area itself. */
export const regionGoals = ["difference", "times", "parallel", "tip", "drawn-line"] as const;
export type RegionGoalName = "area" | (typeof regionGoals)[number];

/** The most figures an area asked is of, the most lines that answer, and the most areas an option adds. */
export const maxOf = 4;
export const maxAlternatives = 4;
export const maxAdded = 6;
/** The most pieces among which an area is passed on. */
export const maxPassed = 8;

/** The area of some figures together, or of the triangle whose tip slides, null; two figures compared; or a move made. */
export type RegionsGoal =
  | { readonly area: readonly string[] | null }
  | { readonly difference: readonly [string, string] }
  | { readonly times: readonly [string, string] }
  | { readonly parallel: string }
  | { readonly tip: number }
  | { readonly line: readonly string[] };

/** What a state holds of the picture: the place of the tip, the lines drawn by their parts, and the pieces passed to. */
export interface Worked {
  readonly top: number;
  readonly links: readonly string[];
  readonly passed: readonly string[];
}

export type PassMove = { readonly pass: { readonly from: string; readonly to: string } };
export type RegionsMove =
  PassMove | { readonly slide: number } | { readonly link: readonly [string, string] };

/** How an option reads the picture: the areas it adds, and those it takes away. */
export type RegionsSupposed = {
  readonly areas: { readonly add: readonly string[]; readonly less?: readonly string[] };
};

type Plays = { has(name: "slide" | "link" | "pass" | "choose"): boolean };

const sliderOf = (regions: Regions): Slider | null => regions.slide?.triangle ?? null;

/** The lines a tap may draw: two points of the picture with no line drawn from the one to the other. */
export const openPairs = (regions: Regions): string[] =>
  pairsOf(regions).filter((side) => !isDrawn(regions, regions.stretches, side));

/** The stretches drawn, the learner's lines among them. */
export const drawnWith = (regions: Regions, sides: readonly string[]): string[] => [
  ...new Set([...regions.stretches, ...stretchesOver(regions, sides)]),
];

/** A line by its part, as its two points. */
export const sideOfPart = (part: string): string => part.slice(4).split("-").join("");

/** Why a line may not be drawn beside others: one is there, or it crosses one where no point is. */
function unlinked(regions: Regions, sides: readonly string[], side: string): string | undefined {
  const stretches = drawnWith(regions, sides);
  if (isDrawn(regions, stretches, side)) return "line-there";
  const all = [...stretches, ...stretchesAlong(regions, side)];
  return regions.shares !== null && crossing(regions, [...new Set(all)]) !== undefined
    ? "crosses"
    : undefined;
}

/** Some lines without those that lie whole on another of them. */
const uncovered = (regions: Regions, sides: readonly string[]): string[] =>
  sides.filter(
    (side) =>
      !sides.some((one) => one !== side && isDrawn(regions, stretchesAlong(regions, one), side)),
  );

/** The lines drawn, each allowed beside those before it: one alone where a tip slides, or may. */
function linesAllowed(regions: Regions, sides: readonly string[]): string[] {
  if (regions.slide !== null) return sides.slice(0, 1);
  const held: string[] = [];
  for (const side of uncovered(regions, sides)) {
    if (unlinked(regions, held, side) === undefined) held.push(side);
  }
  return held;
}

const known = (regions: Regions, passed: readonly string[], piece: string): boolean =>
  passed.includes(piece) || regions.told.some(({ figure }) => figure === piece);

/** The pieces no area is told of, to which one can be passed. */
export const openPieces = (regions: Regions): string[] =>
  (regions.shares?.pieces ?? []).filter((piece) => !known(regions, [], piece));

/** What a state holds of the picture. From outside the kind, what the scene has not counts as none. */
export function workedOf(regions: Regions | null, plays: Plays, state: unknown): Worked {
  const slider = regions === null ? null : sliderOf(regions);
  const start = slider?.tips[0] ?? 0;
  if (regions === null || !isObject(state)) return { top: start, links: [], passed: [] };
  const { top, links, passed } = state;
  const isPlace = Number.isInteger(top) && slider?.places[top as number] !== undefined;
  const named = Array.isArray(links)
    ? openPairs(regions).filter((side) => links.includes(sidePartOf(side)))
    : [];
  return {
    top: plays.has("slide") && isPlace ? (top as number) : start,
    links: plays.has("link") ? linesAllowed(regions, named).map(sidePartOf) : [],
    passed:
      plays.has("pass") && Array.isArray(passed)
        ? openPieces(regions).filter((piece) => passed.includes(piece))
        : [],
  };
}

/** Two points joined by a line, or parted where a line of the learner's joins them. */
export function linkRegions(
  regions: Regions,
  links: readonly string[],
  value: unknown,
): string[] | string {
  if (!Array.isArray(value) || value.length !== 2) return "not-a-move";
  const names = regions.points.map(({ name }) => name);
  const [a, b] = value as [string, string];
  if (!names.includes(a) || !names.includes(b)) return "no-point";
  if (a === b) return "itself";
  const side = sideOf(a, b);
  const part = sidePartOf(side);
  if (links.includes(part)) return links.filter((one) => one !== part);
  // Where a tip may slide, one line lies at a time, and another takes its place.
  const beside = regions.slide === null ? links : [];
  const why = unlinked(regions, beside.map(sideOfPart), side);
  if (why !== undefined) return why;
  const all = [...beside, part];
  const sides = pairsOf(regions).filter((one) => all.includes(sidePartOf(one)));
  return uncovered(regions, sides).map(sidePartOf);
}

/** The triangle, known whole, whose area a pass takes to a piece from one it is made of; the smallest. */
export const sourceOfPass = (
  regions: Regions,
  passed: readonly string[],
  from: string,
  to: string,
): string | undefined =>
  regions.shares?.triangles.find(
    ({ figure, pieces }) =>
      pieces.includes(from) &&
      pieces.every((piece) => known(regions, passed, piece)) &&
      neighbours(regions, figure, to) !== undefined,
  )?.figure;

/** A piece as the picture spells it, from any order of its points round. */
export const pieceOf = (regions: Regions, value: unknown): string | undefined => {
  if (typeof value !== "string" || value.search(new RegExp(regionFigure)) === -1) return undefined;
  if ([...value].some((name) => !regions.points.some((point) => point.name === name))) {
    return undefined;
  }
  const figure = figureRound(regions, [...value]);
  return regions.shares?.pieces.find((piece) => piece === figure);
};

/** An area passed on between two pieces, whichever of them is named first; or the code of its refusal. */
export function pass(
  regions: Regions,
  passed: readonly string[],
  value: unknown,
): string[] | string {
  const two = isObject(value) && Object.keys(value).sort().join() === "from,to";
  if (!two) return "not-a-move";
  const named = [pieceOf(regions, value.from), pieceOf(regions, value.to)] as const;
  const [a, b] = named;
  if (a === undefined || b === undefined) return "no-piece";
  if (a === b) return "itself";
  const [from, to] = known(regions, passed, a) ? [a, b] : [b, a];
  if (!known(regions, passed, from)) return "no-area";
  if (known(regions, passed, to)) return "has-area";
  if (sourceOfPass(regions, passed, from, to) === undefined) return "no-base";
  const all = [...passed, to];
  return openPieces(regions).filter((piece) => all.includes(piece));
}

/** The passes that write a piece more, one for each piece an area reaches. */
export function passesOn(regions: Regions, passed: readonly string[]): PassMove[] {
  const pieces = regions.shares?.pieces ?? [];
  const from = pieces.filter((piece) => known(regions, passed, piece));
  return openPieces(regions)
    .filter((piece) => !passed.includes(piece))
    .flatMap((to): PassMove[] => {
      const one = from.find((each) => sourceOfPass(regions, passed, each, to) !== undefined);
      return one === undefined ? [] : [{ pass: { from: one, to } }];
    });
}

/** The fewest passes that write a piece, from those written; undefined where none lead there. */
export function passesTo(
  regions: Regions,
  passed: readonly string[],
  piece: string,
): PassMove[] | undefined {
  let ways: { readonly passed: readonly string[]; readonly moves: PassMove[] }[] = [
    { passed, moves: [] },
  ];
  const met = new Set([passed.join()]);
  while (ways.length > 0) {
    const done = ways.find((way) => known(regions, way.passed, piece));
    if (done !== undefined) return done.moves;
    ways = ways.flatMap((way) =>
      passesOn(regions, way.passed).flatMap((move) => {
        const next = pass(regions, way.passed, move.pass) as string[];
        if (met.has(next.join())) return [];
        met.add(next.join());
        return [{ passed: next, moves: [...way.moves, move] }];
      }),
    );
  }
  return undefined;
}

/** Whether a line between two points runs a side's way, and is not on its line. */
export function runsAlong(on: OfPoints, side: string, line: string): boolean {
  const [a, b, c, d] = [...side, ...line].map((name) => pointOf(on, name)) as [
    ReturnType<typeof pointOf>,
    ReturnType<typeof pointOf>,
    ReturnType<typeof pointOf>,
    ReturnType<typeof pointOf>,
  ];
  return (b.x - a.x) * (d.y - c.y) === (b.y - a.y) * (d.x - c.x) && turn(a, b, c) !== 0;
}

/** The lines a goal of a line drawn is met by, as sides, in the picture's order. */
export function linesFor(regions: Regions, goal: RegionsGoal): string[] {
  if ("line" in goal) return [...goal.line];
  return "parallel" in goal
    ? openPairs(regions).filter((line) => runsAlong(regions, goal.parallel, line))
    : [];
}

/** The areas the option adds less those it takes away. */
export function comesTo(
  regions: Regions,
  plus: readonly string[],
  less: readonly string[] = [],
): Fraction {
  const sum = (figures: readonly string[]) =>
    figures.reduce((all, figure) => add(all, areaOfFigure(regions, figure)), fraction(0));
  return subtract(sum(plus), sum(less));
}

/** How an option reads the picture, its figures as the picture spells them, or the code of its refusal. */
export function supposedRegions(
  regions: Regions,
  value: Readonly<Record<string, unknown>>,
): RegionsSupposed | string {
  const { areas } = value;
  if (!isObject(areas) || Object.keys(areas).some((name) => name !== "add" && name !== "less")) {
    return "not-a-move";
  }
  const lists = [areas.add, areas.less ?? []];
  const [plus, less] = lists;
  if (!Array.isArray(plus) || !Array.isArray(less) || plus.length === 0) return "not-a-move";
  if (plus.length + less.length > maxAdded) return "not-a-move";
  if (Object.hasOwn(areas, "less") && less.length === 0) return "not-a-move";
  const errors: SceneError[] = [];
  const read = [plus, less].map((figures) =>
    figures.map((one) => readFigure(one, "", regions, errors)),
  ) as [string[], string[]];
  const all = read.flat();
  if (errors.length > 0 || new Set(all).size < all.length) return "no-figure";
  if (all.some((figure) => areaOfFigure(regions, figure).den !== 1)) return "no-whole";
  const [adds, takes] = read;
  if (comesTo(regions, adds, takes).num < 0) return "no-whole";
  return { areas: { add: adds, ...(takes.length === 0 ? {} : { less: takes }) } };
}

/** The triangle whose tip slides, its area the same at every place. */
export const slidingArea = (regions: Regions, slider: Slider): Fraction => {
  const [a, b] = [...slider.base].map((name) => pointOf(regions, name));
  const twice = turn(a as never, b as never, slider.places[0] as never);
  return multiply(fraction(twice < 0 ? -twice : twice), regions.half);
};

/**
 * A goal of a picture of areas, its figures as the picture spells them; undefined with its error
 * added where it is ill formed or the picture, where it was read, cannot be asked it.
 */
export function readRegionsGoal(
  name: RegionGoalName,
  value: unknown,
  regions: Regions | null | undefined,
  errors: SceneError[],
): RegionsGoal | undefined {
  const path = pointer("/goal", name);
  if (regions === undefined || regions === null) return undefined;
  const figure = (one: unknown, at: string) => readFigure(one, at, regions, errors);
  const own = (one: string) => one;
  const refused = (message: string) => {
    errors.push({ path, message });
    return undefined;
  };
  if (name === "area") {
    const asked = object(value, path, errors, [], ["of"]);
    if (asked === undefined) return undefined;
    if (!Object.hasOwn(asked, "of")) {
      return sliderOf(regions) === null
        ? refused("the figure whose area it asks: no triangle's tip slides here")
        : { area: null };
    }
    const many = Array.isArray(asked.of) ? asked.of : [asked.of];
    const of = readList(many, `${path}/of`, maxOf, errors, figure, own);
    return of && { area: of };
  }
  if (name === "difference" || name === "times") {
    const two = readList(value, path, 2, errors, figure, own);
    if (two === undefined) return undefined;
    const [a, b] = two;
    if (a === undefined || b === undefined) return refused("two figures");
    if (compare(areaOfFigure(regions, a), areaOfFigure(regions, b)) < 0) {
      return refused("the larger of the two first");
    }
    return name === "times" ? { times: [a, b] } : { difference: [a, b] };
  }
  if (name === "tip") {
    const slider = sliderOf(regions);
    const at = integer(value, path, errors, 0, maxSteps);
    if (at === undefined) return undefined;
    if (slider?.places[at] === undefined) return refused("a place of the tip that slides");
    return at === slider.tips[0] ? refused("another place than the tip begins at") : { tip: at };
  }
  if (name === "parallel") {
    const side = readSide(value, path, regions, errors);
    if (side === undefined) return undefined;
    return linesFor(regions, { parallel: side }).length === 0
      ? refused("a side that a line between two other points, not drawn yet, runs beside")
      : { parallel: side };
  }
  const line = readList(
    value,
    path,
    maxAlternatives,
    errors,
    (one, at) => readSide(one, at, regions, errors),
    own,
  );
  if (line === undefined) return undefined;
  return line.every((side) => unlinked(regions, [], side) === undefined)
    ? { line: pairsOf(regions).filter((side) => line.includes(side)) }
    : refused("lines not drawn yet that cross the others at points of the scene alone");
}

/** What a goal of an area, or of two compared, comes to; undefined of a move. */
export function askedArea(regions: Regions, goal: RegionsGoal): Fraction | undefined {
  if ("area" in goal) {
    const slider = sliderOf(regions);
    if (goal.area !== null) return comesTo(regions, goal.area);
    return slider === null ? undefined : slidingArea(regions, slider);
  }
  if ("difference" in goal) return comesTo(regions, [goal.difference[0]], [goal.difference[1]]);
  if (!("times" in goal)) return undefined;
  const [a, b] = goal.times;
  return divide(areaOfFigure(regions, a), areaOfFigure(regions, b));
}

/** What answers a goal of an area, a whole number, with the areas it is of; null where a move does. */
export function regionsAnswer(
  regions: Regions,
  goal: RegionsGoal,
  errors: SceneError[],
):
  | { readonly value: number; readonly witness: { readonly [member: string]: Json } }
  | null
  | undefined {
  const value = askedArea(regions, goal);
  if (value === undefined) return null;
  if (value.den === 1) {
    const figures =
      "area" in goal
        ? (goal.area ?? [])
        : "times" in goal
          ? goal.times
          : Object.values(goal).flat();
    const areas = Object.fromEntries(
      (figures as string[]).map((one) => [one, fractionText(areaOfFigure(regions, one))]),
    );
    return { value: value.num, witness: figures.length === 0 ? { area: value.num } : { areas } };
  }
  const message = `a whole number: it comes to ${fractionText(value)}`;
  errors.push({
    path: `/goal/${"area" in goal ? "area" : "times" in goal ? "times" : "difference"}`,
    message,
  });
  return undefined;
}

/** The one piece whose area a goal asks, which a pass may write; undefined of any other goal. */
export const pieceAsked = (regions: Regions, goal: RegionsGoal): string | undefined => {
  const [piece, ...more] = ("area" in goal ? goal.area : null) ?? [];
  return more.length === 0 && piece !== undefined && openPieces(regions).includes(piece)
    ? piece
    : undefined;
};

/** What some lines add to the picture from the start, whichever lines draw it. */
const addedBy = (regions: Regions, sides: readonly string[]): string[] =>
  stretchesOver(regions, sides)
    .filter((one) => !regions.stretches.includes(one))
    .sort();

/** Whether what a state holds of the picture meets a goal by itself. */
export function meetsWorked(
  regions: Regions,
  plays: Plays,
  worked: Worked,
  goal: RegionsGoal,
): boolean {
  if ("tip" in goal) return plays.has("slide") && worked.top === goal.tip;
  if ("parallel" in goal || "line" in goal) {
    const drawn = addedBy(regions, worked.links.map(sideOfPart)).join();
    return linesFor(regions, goal).some((line) => addedBy(regions, [line]).join() === drawn);
  }
  const piece = pieceAsked(regions, goal);
  return plays.has("pass") && piece !== undefined && worked.passed.includes(piece);
}

/** Every move of the picture's own that the solver tries towards a goal: each way there, not one alone. */
export function movesOn(
  regions: Regions,
  plays: Plays,
  worked: Worked,
  goal: RegionsGoal,
): RegionsMove[] {
  if (meetsWorked(regions, plays, worked, goal)) return [];
  if ("tip" in goal) return [{ slide: goal.tip }];
  const link = (side: string): RegionsMove => ({ link: [...side] as [string, string] });
  if ("parallel" in goal || "line" in goal) {
    const lines = linesFor(regions, goal);
    const held = regions.slide === null ? worked.links.map(sideOfPart) : [];
    // A part of a line asked is led on to the whole of it.
    const on = lines.filter((line) =>
      held.every((one) => isDrawn(regions, stretchesAlong(regions, line), one)),
    );
    return (on.length > 0 ? on : held).map(link);
  }
  return plays.has("pass") && pieceAsked(regions, goal) !== undefined
    ? passesOn(regions, worked.passed)
    : [];
}

/** The next move on the shortest way to a goal; undefined where no move of the picture's own leads there. */
export function nextWorked(
  regions: Regions,
  plays: Plays,
  worked: Worked,
  goal: RegionsGoal,
): RegionsMove | undefined {
  const piece = plays.has("pass") ? pieceAsked(regions, goal) : undefined;
  return piece === undefined
    ? movesOn(regions, plays, worked, goal)[0]
    : passesTo(regions, worked.passed, piece)?.[0];
}

/** What the operations of the picture need of it, each refused where it is missing. */
export function checkRegions(
  regions: Regions | null | undefined,
  plays: Plays,
  goal: RegionsGoal | null,
  refuse: (name: "slide" | "link" | "pass", message: string) => void,
  errors: SceneError[],
): void {
  const unmet = (name: string, message: string) => errors.push({ path: `/goal/${name}`, message });
  if (goal !== null && "tip" in goal && !plays.has("slide")) {
    unmet("tip", "the operation slide, which slides the tip there");
  }
  for (const name of ["parallel", "line"] as const) {
    if (goal !== null && name in goal && !plays.has("link")) {
      unmet(name === "line" ? "drawn-line" : name, "the operation link, which draws the line");
    }
  }
  if (plays.has("link") && plays.has("slide")) {
    refuse("link", "no slide beside it: a tap on a point is its own");
  }
  if (plays.has("link") && plays.has("pass")) {
    refuse("link", "no pass beside it: a line drawn cuts the pieces an area is passed to");
  }
  if (regions === null || regions === undefined) return;
  if (plays.has("slide") && sliderOf(regions) === null) {
    refuse("slide", "a triangle whose tip has a line to slide along");
  }
  if (plays.has("link") && openPairs(regions).length === 0) {
    refuse("link", "two points with no line between them");
  }
  if (plays.has("pass")) checkPass(regions, plays, goal, refuse, errors);
}

function checkPass(
  regions: Regions,
  plays: Plays,
  goal: RegionsGoal | null,
  refuse: (name: "pass", message: string) => void,
  errors: SceneError[],
): void {
  const pieces = regions.shares?.pieces;
  if (pieces === undefined) {
    refuse("pass", "a picture of areas by shares, whose pieces it passes an area between");
    return;
  }
  const broken = pieces.find((piece) => areaOfFigure(regions, piece).den !== 1);
  if (pieces.length > maxPassed) {
    refuse("pass", `at most ${maxPassed} pieces`);
  } else if (broken !== undefined) {
    const area = fractionText(areaOfFigure(regions, broken));
    refuse("pass", `pieces of whole numbers: ${broken} comes to ${area}`);
  } else if (passesOn(regions, []).length === 0) {
    refuse("pass", "a piece whose area is told, and one beside it of the same tip that is not");
  } else if (goal !== null && !plays.has("choose")) {
    const piece = pieceAsked(regions, goal);
    if (piece !== undefined && passesTo(regions, [], piece) === undefined) {
      errors.push({ path: "/goal/area", message: "a piece to which an area can be passed on" });
    }
  }
}
