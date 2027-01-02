// The solver's showings of sticks and of digits on the panel of dots, worked out with no DOM: the
// sticks that lie as a side of two whole squares; the squares the goal counts, from its witness;
// the move that makes the answer — of a goal of one stick moved from its witness, of a text to
// reach from the solver's best path at the state now —; and the answer of any goal of sticks or
// digits — the row continued on its room, the squares, the move, and the thing framed in the row of
// options; and the answer of a plane figure, the lengths its picture does not give on their sides,
// or a staircase's steps pushed; and the answer of a figure on squared paper, its squares counted, the
// halves two by two; and the next line of a ring of points, and the answers of a ring, of a sheet cut
// apart, of a triangle and of a picture of angles, of areas or of half circles, with the move it
// asks. A showing that would lay nothing is refused with its reason, never laid empty: a reach past
// the limit of work has no graph, and the solver says so.

import { nextMark } from "../../kinds/dots/anglesPlay.js";
import { completion, wantsOf } from "../../kinds/dots/degrees.js";
import { type Digits, type Layout, placePart } from "../../kinds/dots/digits.js";
import type { Move, Scene, State } from "../../kinds/dots/kind.js";
import {
  answersOf,
  layoutAt,
  linksOf,
  lyingAt,
  marksAt,
  topsOf,
  turnedAt,
  workedAt,
} from "../../kinds/dots/kind.js";
import { roundShorts } from "../../kinds/dots/measured.js";
import { pushes, ways } from "../../kinds/dots/plane.js";
import { nextWorked } from "../../kinds/dots/regionsPlay.js";
import { turnsOn } from "../../kinds/dots/rounds.js";
import {
  grownRow,
  inOrder,
  type Place,
  placeName,
  placeOf,
  type Square,
} from "../../kinds/dots/sticks.js";
import type { Solved } from "../../shell/widget.js";
import { saysLength } from "./plane.js";
import { answerShown, NOTHING, type Showing } from "./shown.js";
import { strokeAnswer, strokeMove } from "./strokeShown.js";

/** What the solver computes at the state now, asked only where a showing needs it. */
export type Solver = () => Solved<State, Move>;

/** The places of a cell's four sides, by its top left point. */
const sidesOf = (x: number, y: number): string[] =>
  [
    { x, y, across: true },
    { x, y: y + 1, across: true },
    { x, y, across: false },
    { x: x + 1, y, across: false },
  ].map(placeName);

/** The two cells a place is a side of: above and below one across, left and right of one upright. */
const cellsBeside = ({ x, y, across }: Place): [number, number][] =>
  across
    ? [
        [x, y - 1],
        [x, y],
      ]
    : [
        [x - 1, y],
        [x, y],
      ];

/**
 * The sticks that lie at the state, the scene's and those laid, that are a side of two small
 * squares whose every side lies, in the order a child counts them: those across, then those
 * upright, each in rows from the top. Refused on a scene with no sticks on a lattice, `no-sticks`,
 * and where no stick is shared, `no-shared`.
 */
export function sharedShown(scene: Scene, state: State): Showing | string {
  if (scene.sticks === null) return "no-sticks";
  const lying = lyingAt(scene, state);
  const lies = new Set(lying);
  const whole = ([x, y]: [number, number]) => sidesOf(x, y).every((side) => lies.has(side));
  const shared = lying.filter((name) => cellsBeside(placeOf(name) as Place).every(whole));
  if (shared.length === 0) return "no-shared";
  const { across, upright } = inOrder(shared);
  return { ...NOTHING, shared: [...across, ...upright] };
}

/**
 * The squares the goal counts, as its witness lists them, small then big: every one, or the one of
 * a number from 1 in that order. Refused where the scene has no goal, `no-goal`; no sticks on a
 * lattice, `no-sticks`; a goal that counts no squares, `no-squares`; and where no square is of that
 * number, or none is whole, `no-square`.
 */
export function squaresShown(scene: Scene, square: unknown): Showing | string {
  if (scene.goal === null) return "no-goal";
  if (scene.sticks === null) return "no-sticks";
  const counted = scene.goal.of === "square" ? scene.stickCount : null;
  if (counted === null) return "no-squares";
  const all = counted.witness.squares as unknown as readonly Square[];
  const squares = square === undefined ? all : all.filter((_, i) => i + 1 === square);
  return squares.length === 0 ? "no-square" : { ...NOTHING, squares };
}

/** Lines that finish a ring from those drawn; undefined where none do, or a number is asked. */
function finished(scene: Scene, links: readonly string[]): readonly string[] | undefined {
  const wants = scene.ring === null ? null : wantsOf(scene.ring.wants);
  return wants === null ? undefined : completion(wants, links);
}

/**
 * The next line of a ring of points that leads to each having its number, from the lines drawn now.
 * Refused, `no-move`, where the scene draws none, where every point has its number, and where none
 * leads there: the numbers are met by no lines, or not with those drawn.
 */
function linkMove(scene: Scene, state: State): Showing | string {
  const [next] = scene.plays.has("link") ? (finished(scene, linksOf(scene, state)) ?? []) : [];
  return next === undefined ? "no-move" : { ...NOTHING, links: [next] };
}

/**
 * The move a goal asks on a picture of angles — a side led on, an angle carried, sides ticked, a
 * number written —, as it would lie. Refused, `no-move`, where the state has made it, and where the
 * goal is answered by a number of the row of options or by nothing the scene plays.
 */
function angleMove(scene: Scene, state: State): Showing | string {
  const { angles, goal, plays } = scene;
  if (angles === null || goal === null || !("angles" in goal)) return "no-move";
  const next = nextMark(angles, plays, marksAt(scene, state), goal.angles);
  return next.length === 0 ? "no-move" : { ...NOTHING, worked: true };
}

/**
 * The move a goal asks on a picture of areas: the tip slid to its place, the line drawn, or the next
 * area passed on. Refused as angleMove is.
 */
function regionMove(scene: Scene, state: State): Showing | string {
  const { regions, goal, plays } = scene;
  if (regions === null || goal === null || !("regions" in goal)) return "no-move";
  const next = nextWorked(regions, plays, workedAt(scene, state), goal.regions);
  return next === undefined ? "no-move" : { ...NOTHING, worked: "next" };
}

/**
 * The move a goal asks of half circles: a bulge into its hollow, a dividing point to its place, or
 * a length written. Refused as angleMove is.
 */
function roundMove(scene: Scene, state: State): Showing | string {
  const { rounds, goal } = scene;
  if (rounds === null || goal === null || !("rounds" in goal)) return "no-move";
  const [next] = turnsOn(rounds, turnedAt(scene, state), goal.rounds);
  return next === undefined ? "no-move" : { ...NOTHING, worked: "next" };
}

/**
 * The answer of a sheet cut apart, of a triangle, of a ring of points or of a picture of angles, of
 * areas or of half circles: the sum that gives it, under the picture, with the cuts' lengths or the
 * area tinted on it, and the number framed where the row of options holds it and a tap on it
 * answers, no number being written by it; of a ring to be drawn, its lines: the learner's finished,
 * or, where they cannot be, a whole way in their place; and none where no lines give the numbers,
 * the sum said to be one that never does.
 */
function figuredAnswer(scene: Scene, state: State): Showing {
  const { goal, figured } = scene;
  const value = figured?.value ?? -1;
  const writes = scene.plays.has("fill") || scene.plays.has("arc");
  const shown = {
    ...NOTHING,
    worked: true,
    framed: scene.box.includes(value) && !writes ? value : null,
  } as const;
  if (goal !== null && "triangle" in goal) {
    return { ...shown, area: { of: goal.triangle, tops: topsOf(scene, state) } };
  }
  if (goal === null || !("ring" in goal) || goal.ring !== "possible") return shown;
  const links = linksOf(scene, state);
  const rest = finished(scene, links);
  const whole = rest === undefined ? (scene.ring?.drawn ?? []) : [...links, ...rest];
  return { ...shown, links: whole, drawn: whole.length > 0 ? true : null };
}

/** The places sticks go to and leave along moves: a stick moved, or one laid. */
function moved(moves: readonly Move[]): Pick<Showing, "put" | "left"> {
  const put: string[] = [];
  const left: string[] = [];
  for (const move of moves) {
    if ("move" in move) {
      put.push(move.move.to);
      left.push(move.move.from);
    } else if ("lay" in move) put.push(move.lay);
  }
  return { put, left };
}

/** Whether a stick lies on a place of a text, `s1:top`, at a state. */
function liesOn(scene: Scene, state: State, part: string): boolean {
  const [symbol, place] = part.split(":") as [string, string];
  const at = (scene.digits?.symbols ?? []).findIndex((one) => one.id === symbol);
  return (layoutAt(scene, state)[at] ?? []).includes(place);
}

/**
 * The places that hold a stick in one layout of a text and none in another, by their parts, from
 * the left.
 */
const placesOff = (digits: Digits, held: Layout, other: Layout): string[] =>
  digits.symbols.flatMap((symbol, i) =>
    symbol.places
      .filter((place) => held[i]?.includes(place) && !other[i]?.includes(place))
      .map((place) => placePart(symbol, place)),
  );

/**
 * The move that makes the answer on a text: of two sticks moved, the places that differ at the
 * state now from the sum they make; of one stick moved, the one the witness gives, read off the
 * text as the scene gives it, while its stick still lies where it was and its place is empty; of a
 * text to reach, every move of the solver's best path from the state now. Refused where the scene
 * has no goal, `no-goal`; no text, `no-text`; a goal no move meets, a count, or no move left — the
 * witness's stick moved since, the sticks reading as the text already, or no move making it —,
 * `no-move`; on a figure to draw as its own move is, strokeShown.ts's; and where the solver has no
 * graph, `no-graph`: a reach past the limit of work, or a state off the graph's ways to the text.
 */
export function moveShown(scene: Scene, state: State, solver: Solver): Showing | string {
  const { goal, made, mended } = scene;
  if (goal === null) return "no-goal";
  if (scene.stroke) return strokeMove(scene, state);
  if (scene.ring !== null) return linkMove(scene, state);
  if (scene.angles !== null) return angleMove(scene, state);
  if (scene.regions !== null) return regionMove(scene, state);
  if (scene.rounds !== null) return roundMove(scene, state);
  if (scene.digits === null) return "no-text";
  if (mended !== null) {
    const lying = layoutAt(scene, state);
    const put = placesOff(scene.digits, mended.layout, lying);
    const left = placesOff(scene.digits, lying, mended.layout);
    return put.length === 0 ? "no-move" : { ...NOTHING, put, left };
  }
  if (made !== null) {
    const { from, to } = made.witness.move as { from: string; to: string };
    if (!liesOn(scene, state, from) || liesOn(scene, state, to)) return "no-move";
    return { ...NOTHING, put: [to], left: [from] };
  }
  if (!("reach" in goal)) return "no-move";
  const solved = solver();
  if (!solved.ok) return solved.reason;
  const path = moved(solved.answers.best.map((stage) => stage.move));
  return path.put.length === 0 ? "no-move" : { ...NOTHING, ...path };
}

/**
 * The answer of a goal of sticks or digits, the thing framed where the row of options holds it: of
 * a row, the places it still lacks at the state now laid in green, where the scene has its room; of
 * squares, each square shaded; of a move, the move, or the thing alone once the witness's stick has
 * moved; of a count of sticks, the count alone. Refused as the move of a text to reach is, and,
 * where it would lay nothing — a count with no box to frame it —, `no-answer`.
 */
export function sticksAnswer(scene: Scene, state: State, solver: Solver): Showing | string {
  const { goal, sticks, stickCount, made } = scene;
  if (goal === null) return "no-goal";
  if (made !== null) {
    const move = moveShown(scene, state, solver);
    return { ...(typeof move === "string" ? NOTHING : move), framed: made.thing };
  }
  if ("reach" in goal || "moveTwo" in goal) return moveShown(scene, state, solver);
  const value = stickCount?.value ?? -1;
  const framed = scene.box.includes(value) ? value : null;
  const row = goal.of === "sticks" && sticks !== null ? goal.row : null;
  const lying = lyingAt(scene, state);
  const grown = row === null ? null : grownRow(sticks as NonNullable<typeof sticks>, row);
  const put = (grown ?? []).filter((place) => !lying.includes(place));
  const witnessed = stickCount?.witness.squares as unknown as Square[] | undefined;
  const squares = goal.of === "square" ? (witnessed ?? []) : [];
  if (framed === null && put.length === 0 && squares.length === 0) return "no-answer";
  return { ...NOTHING, framed, put, squares };
}

/**
 * The answer of a plane figure or of a sheet's perimeter. Of a perimeter, each length told of a
 * side the picture leaves blank, on its side, or, of a staircase whose steps' lengths are not told,
 * its steps pushed out to its long and tall sides; of a side's length, that length on its side; of
 * the rectangle of the steps, the steps pushed. The length asked is framed too where the row of
 * options holds it and a tap on it chooses it, never on a scene that writes lengths or says sides
 * by the short ones, whose numbers go on the sides, but those it lists no side by. Of short sides, the number of each side; of an
 * area, the lengths told that the picture leaves blank, of the figure or of the rectangles inside.
 * Refused, `no-answer`, where nothing would be laid: a figure whose every length is given, or a
 * sheet, with no such box, and the walk all round, which each tap shows.
 */
function lengthsAnswer(scene: Scene): Showing | string {
  const { goal, lengths, plane } = scene;
  const value = lengths?.value ?? -1;
  const says = scene.plays.has("measure") && scene.sideNumbers === null;
  const framed =
    answersOf(scene).includes(value) && !scene.plays.has("write") && !says ? value : null;
  if (goal !== null && plane !== null && "shorts" in goal) {
    return { ...NOTHING, framed, shorts: roundShorts(plane) ?? [] };
  }
  const area = goal !== null && "planeArea" in goal ? goal.planeArea : null;
  const inside = area !== null && area !== "whole" && blankInside(scene) ? true : null;
  const asked = goal !== null && "sideLength" in goal ? plane?.asked : undefined;
  const open = (plane?.sides ?? []).filter(
    (side) =>
      typeof side.length !== "number" &&
      (asked === undefined || side.number === asked) &&
      area !== "inside" &&
      saysLength(scene, side.number),
  );
  const told = (side: number) => lengths?.told[side - 1] ?? null;
  const shown = open.flatMap(({ number: side }) => {
    const length = told(side);
    return length === null ? [] : [{ side, length }];
  });
  // A side untold beside a perimeter told is a step of a figure whose ways tell the perimeter; one
  // whose steps lie over one another when pushed is no staircase, and shows none.
  const steps =
    goal !== null &&
    plane !== null &&
    !plane.scaled &&
    pushes(plane) &&
    ("rectangle" in goal ||
      ("perimeter" in goal && open.some((side) => told(side.number) === null)));
  const pushed = steps ? ways : [];
  return framed === null && shown.length === 0 && pushed.length === 0 && inside === null
    ? "no-answer"
    : { ...NOTHING, framed, lengths: pushed.length > 0 ? [] : shown, pushed, inside };
}

/** Whether a length of a rectangle inside is told that the picture leaves blank. */
const blankInside = (scene: Scene): boolean =>
  (scene.plane?.inside ?? []).some(({ across, down }) => across === null || down === null);

/**
 * The answer on squared paper: of an area, the squares of each figure asked numbered, two halves by
 * one number, or, of a figure with a side of another slope, the box round each such side, and the
 * answer framed where the row of options holds it; of the halves joined, the halves so numbered
 * alone.
 */
function squaresAnswer(scene: Scene): Showing | string {
  const { goal, area } = scene;
  if (goal === null || !("area" in goal)) return { ...NOTHING, squared: true };
  const value = area?.value ?? -1;
  const { figure, than } = goal.area;
  return {
    ...NOTHING,
    framed: scene.box.includes(value) ? value : null,
    areas: than === null ? [figure] : [figure, than],
  };
}

/**
 * The answer of any scene: of sticks or digits their own, of a figure to draw its own, of lengths
 * theirs, of squared paper its count, of a sheet, a triangle, a ring, angles, areas or half circles
 * its sum, else of a drawing or of bands.
 */
export function answerOf(scene: Scene, state: State, solver: Solver): Showing | string {
  if (scene.sticks !== null || scene.digits !== null) return sticksAnswer(scene, state, solver);
  if (scene.stroke) return strokeAnswer(scene, state);
  const { goal, plane, lengths } = scene;
  if (goal !== null && scene.squares !== null) return squaresAnswer(scene);
  const figured =
    scene.sheet ?? scene.triangle ?? scene.ring ?? scene.angles ?? scene.regions ?? scene.rounds;
  if (goal !== null && figured !== null) return figuredAnswer(scene, state);
  return goal !== null && (plane !== null || lengths !== null)
    ? lengthsAnswer(scene)
    : answerShown(scene);
}
