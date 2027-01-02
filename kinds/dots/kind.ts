// The kind dots: a drawing of points and straight lines, and the figures hidden in it, or bands
// stretched on a lattice of pegs, or sticks laid on the sides of a lattice of points, or digits and
// signs laid with sticks. A learner taps a piece the lines cut, pick, which shades it or lets it
// go, so that the pieces shaded show one figure; taps the empty copy, keep, which keeps the pieces
// shaded as a copy and lets them go, and a copy, drop, which lets it go, as a notebook draws the
// figure again for each one found; taps an empty place of sticks, lay, which lays a stick there;
// lifts a stick of a digit and puts it on another place of its number, or, where a stick goes
// across the text, of any digit or sign, move; and taps a thing of the row of options, choose, the
// guess of a riddle or the answer of a task. On a scene of bands, check lays the sides and the
// square corners of the bands it names, as a fork's option plays it. On a plane figure a learner
// taps the side that leads on from the ladybird, walk, which takes her along it to its far corner,
// till she is back where she began; taps a side and then a length of the box, write, which writes
// it on the side, or, on a figure drawn to scale, a side and how many of the short ones it is,
// measure; and taps a step of a staircase, push, which pushes every step of its way out to the side
// of the figure's box they face, as a fork's option does too. On a figure drawn on squared paper
// she taps a half of a square and then another, join, and the two make a square. A fork's option
// lays how it reads the picture over it, suppose: the sides it counts, the outer rectangle it
// reckons with, the way it takes the halves, or the sticks it moves. The goal asks how many
// triangles, squares or rectangles the drawing holds, the big ones made of several pieces too, or
// only those made of so many pieces, as a lesson's step asks the small ones or the halves: its
// answer is the count of count.ts, read as the scene is read, on a graph of picks alone, so that
// the key is the same whatever the scene plays, with every figure in the order a child counts them
// as its witness; or how many of the bands are the shape, read off their corners; or, of sticks,
// how many lie, how many a row of squares takes or how many squares they make, read off the sticks
// the scene gives, whatever is laid since; or, of digits, which thing of the box one stick moved
// makes, or two, read off the text; or the fewest moves to another text, which the search finds; or
// the perimeter of a plane figure, or the length of its side asked, from the lengths the scene
// writes on it, as plane.ts tells them, or as scaled.ts does where it is drawn to scale, the part
// of it too, and how many short sides go round; or the perimeter of a sheet of squared paper, its
// cells' sides all round it; or the area of a figure on squared paper, its whole squares and its
// halves two by two, or of a plane figure by its lengths, as areas.ts works it out. A state meets a
// goal where the thing chosen is the answer, where the copies kept are every figure the goal counts
// and nothing else, where the sticks laid have grown the row asked, where the sticks read as the
// text to reach or as the sum two of them moved make, where the lengths written are every side's
// the figure tells, or the side's asked, or where every side is said by the short ones it is. Three
// goals ask for the moves themselves, their key the fewest: every side of a plane figure walked,
// round, the steps of both ways pushed out, rectangle, and every half joined, pairs. On a figure of
// points and lines a tap on a point, draw, sets the pencil down, and one on a neighbour draws the
// line there, never twice. The goal asks the figure drawn whole in one stroke, its key how many
// lines the stroke draws, or that none does; or the two points it begins and ends at, how many
// points an odd number of lines meets at, or the fewest strokes, all three read off how many lines
// meet at each point, as stroke.ts tells them. On a picture of angles a tap on a side leads
// it on, prolong, or ticks it as equal, tick; a tap on an angle and then on one equal to it carries
// it there, carry, or then on a number of the box writes it, fill, as anglesPlay.ts has them. On a
// picture of areas a tap slides a triangle's tip, slide, two join two points, link, and two on pieces
// pass an area on, pass, as regionsPlay.ts has them. On a figure with half circles a tap on a bulge
// and one on a hollow moves it there, fit, and back takes it out; on a line with them a dividing
// point is moved, shift, and a half circle's length written, arc, as rounds.ts has them.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read, SceneError } from "../../cores/kind.js";
import type { Angles } from "./angles.js";
import {
  type AnglesMove,
  angleOperations,
  anglesAnswer,
  type Marks,
  type MarksState,
  mark,
  marksOf,
  marksState,
  meetsMark,
  nextMark,
  unmarked,
} from "./anglesPlay.js";
import { type AreaOf, areaAsked, misfit, sideByArea } from "./areas.js";
import { bandIs, type Laid, laidOf } from "./bands.js";
import { byPieces, type Copy, holds, isCopy } from "./copies.js";
import { type Figure, figuresOf } from "./count.js";
import {
  allDrawn,
  endsOf,
  link,
  linksOf as linksIn,
  nextLink,
  type Ring,
  ringAnswer,
} from "./degrees.js";
import {
  type Changed,
  countedSticks,
  type Digits,
  given,
  type Layout,
  layStick,
  moveStick,
  oneMoves,
  readsAs,
  sameLayout,
  sumHolds,
  towards,
} from "./digits.js";
import {
  allMeasured,
  type Measures,
  measure,
  measuresOf,
  nextMeasure,
  roundShorts,
  unmeasuredOf,
} from "./measured.js";
import { cornersOf, outlineOf, toggled } from "./pieces.js";
import {
  isLength,
  isWay,
  type Plane,
  perimeterOf,
  stepJson,
  type Told,
  told,
  unlaid,
  type Way,
  ways,
} from "./plane.js";
import type { Regions } from "./regions.js";
import {
  linkRegions,
  meetsWorked,
  movesOn,
  type PassMove,
  pass,
  regionsAnswer,
  type Worked,
  workedOf,
} from "./regionsPlay.js";
import {
  dotsJson,
  meetsTurned,
  playRounds,
  type Rounds,
  type RoundsMove,
  roundsAnswer,
  roundsOperations,
  type Turned,
  turnedOf,
  waysOn,
} from "./rounds.js";
import { measuredSides, roundAsked } from "./scaled.js";
import {
  type Area,
  boxPart,
  type Count,
  maxNumber,
  type OperationName,
  operationNames,
  type Round,
  readScene,
  type Scene as SceneRead,
  type SideLength,
} from "./scene.js";
import { sheetAnswer } from "./sheet.js";
import { allHalves, halvesOf, join, type Squares, type SquaresFigure } from "./squares.js";
import {
  byCodeUnits,
  inOrder,
  rowOf,
  type Sticks,
  squaresOf,
  sticksDrawing,
  type Tallied,
  tallyOf,
  tallyUnder,
} from "./sticks.js";
import {
  countedLines,
  type Drawn,
  drawTo,
  endParts,
  fewestStrokes,
  isWhole,
  nextPoint,
  oddPoints,
  readDrawn,
  undrawnYet,
} from "./stroke.js";
import { movedOf, type Supposed, sameSupposed, supposition } from "./suppose.js";
import { topAt, triangleAnswer } from "./triangle.js";
import { type Mended, twoMoves } from "./twoSticks.js";

/**
 * What a goal counts on a scene of sticks or of digits, or the area it asks of a figure on squared
 * paper: the count, and the witness that shows it.
 */
export interface StickCount {
  readonly value: number;
  readonly witness: { readonly [member: string]: Json };
}

/**
 * What one stick moved makes on a scene of digits, or two: the thing of the box, a number or a sum
 * by its ID, and the witness that shows it, the move or the two and the text they make.
 */
export interface Made {
  readonly thing: number | string;
  readonly witness: { readonly [member: string]: Json };
}

/**
 * A scene of dots as the kind reads it, with what its goal counts: the figures of a drawing, or the
 * bands that are the shape asked, by their IDs in the scene's order, or the count of a scene of
 * sticks or of digits with its witness, or the thing one stick moved makes, or two, and the one sum
 * two of them make, or the fewest strokes that draw a figure or how many of its points an odd number
 * of lines meets at, both `strokes`, or the two ends of the one stroke that draws it or the two equal
 * sides of a triangle, both `ends`, or what a goal asks of a sheet cut apart, of a triangle, of a
 * ring of points, of angles, of areas or of half circles, `figured`; each null with no goal and
 * where the goal asks another.
 */
export type Scene = SceneRead & {
  readonly figures: readonly Figure[] | null;
  readonly counted: readonly string[] | null;
  readonly stickCount: StickCount | null;
  readonly made: Made | null;
  readonly mended: Mended | null;
  readonly lengths: Measured | null;
  readonly area: StickCount | null;
  readonly strokes: StickCount | null;
  readonly ends: Ends | null;
  readonly figured: StickCount | null;
};

/** The points a figure's one stroke begins and ends at, or two equal sides, by their parts, and the witness. */
export interface Ends {
  readonly parts: readonly string[];
  readonly witness: { readonly [member: string]: Json };
}

/**
 * What a goal of lengths asks: the perimeter, the side's length, the short sides round or the area
 * by the lengths, with the witness that shows
 * it; and on a plane figure each side's length the scene's lengths tell, null where they do not,
 * which a state's lengths written are held to.
 */
export interface Measured {
  readonly value: number;
  readonly witness: { readonly [member: string]: Json };
  readonly told: readonly (number | null)[];
}

/**
 * The pieces shaded, by their numbers, ascending, where the scene plays pick; the copies kept, in
 * their order, where it plays keep; the bands checked, by their IDs in the scene's order, where it
 * plays check; the places a stick was laid on, by their names in the order of their code units,
 * where it plays lay on a lattice; where it plays lay or move on a text, each symbol's places that
 * hold a stick, in that order too, and the count of sticks moved and laid; the sides of a plane
 * figure walked, by their numbers in the order walked, where it plays walk; the lengths written,
 * one for each side, and the ways pushed, where it plays write and push; how many short sides each
 * side round the part, or the figure, is said to be, or null, where it plays measure; the halves of
 * squares joined, by their cells' parts in rows, where it plays join, as a set that names no pair;
 * the lines drawn, by their parts in the scene's order, and the point the pencil stands at, or
 * null, where it plays draw; whether a sheet's parts are drawn apart, whether a triangle's height is
 * drawn, and where its top stands, where it plays apart, height and slide; the lines between the
 * points of a ring, by their parts in the ring's order, where it plays link; the marks on a picture of angles, as anglesPlay.ts has
 * them, where it plays their operations; the pieces of a picture of areas an area was passed on to,
 * where it plays pass; the bulge in each hollow, where a line's dividing points stand, and the
 * lengths written on its half circles, where it plays fit, shift and arc; the supposition laid over
 * the picture, or null, where it plays suppose; and the thing of the box chosen, a number or a sum
 * by its ID, or null, where it plays choose.
 */
export type State = MarksState & {
  readonly passed?: readonly string[];
  readonly fitted?: Turned["fitted"];
  readonly dots?: ReturnType<typeof dotsJson>;
  readonly arcs?: Turned["arcs"];
  readonly picked?: readonly number[];
  readonly kept?: readonly Copy[];
  readonly checked?: readonly string[];
  readonly laid?: readonly string[];
  readonly symbols?: { readonly [symbol: string]: readonly string[] };
  readonly moves?: number;
  readonly walked?: readonly number[];
  readonly written?: readonly (number | null)[];
  readonly measured?: Measures;
  readonly pushed?: readonly Way[];
  readonly joined?: readonly string[];
  readonly drawn?: readonly string[];
  readonly pencil?: string | null;
  readonly apart?: boolean;
  readonly height?: boolean;
  readonly top?: number;
  readonly links?: readonly string[];
  readonly supposed?: Supposed | null;
  readonly chosen?: number | string | null;
};

/**
 * A tap on a piece, by its number; a tap on the empty copy; a tap on a copy, by its pieces as the
 * state holds them; bands checked, by their IDs; a tap on an empty place, by its name; a stick
 * lifted from one place of a text and put on another; a side of a plane figure walked, by its
 * number, a length written on one, one said by the short ones, a staircase's steps of a way pushed
 * out; two halves of squares joined, by their cells' parts; the point of a figure the pencil is set
 * down at or led to; a sheet's parts drawn apart or back, a triangle's height drawn or taken away,
 * its top slid to a place of its side, two points of a ring joined or parted; a side led on or ticked,
 * an angle carried to another or its number written; an area passed on to a piece; a bulge moved
 * into a hollow or back, a dividing point moved, a half circle's length written; how an option
 * reads the picture; a tap on a thing of the box.
 */
export type Move =
  | { readonly pick: number }
  | { readonly keep: { readonly [member: string]: never } }
  | { readonly drop: Copy }
  | { readonly check: readonly string[] }
  | { readonly lay: string }
  | { readonly move: { readonly from: string; readonly to: string } }
  | { readonly walk: number }
  | { readonly write: { readonly side: number; readonly length: number } }
  | { readonly measure: { readonly side: string; readonly shorts: number } }
  | { readonly push: Way }
  | { readonly join: readonly [string, string] }
  | { readonly draw: string }
  | { readonly apart: { readonly [member: string]: never } }
  | { readonly height: { readonly [member: string]: never } }
  | { readonly slide: number }
  | { readonly link: readonly [string, string] }
  | AnglesMove
  | PassMove
  | RoundsMove
  | { readonly suppose: Supposed }
  | { readonly choose: number | string };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

const isPiece = (scene: Scene, value: unknown): value is number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= 1 &&
  value <= scene.drawing.pieces.length;

/** The pieces a list holds, ascending: what is no piece of the drawing counts as none, a piece twice once. */
const piecesOf = (scene: Scene, list: readonly unknown[]): number[] =>
  [...new Set(list.filter((piece) => isPiece(scene, piece)))].sort((a, b) => a - b);

/**
 * The pieces a state holds shaded, ascending. A state reported from outside the kind may hold
 * anything under "picked": what is no piece of the drawing counts as none, and a piece twice once.
 */
export function pickedOf(scene: Scene, state: State): number[] {
  const value: unknown = isObject(state) ? state.picked : undefined;
  return scene.plays.has("pick") && Array.isArray(value) ? piecesOf(scene, value) : [];
}

/**
 * The copies a state holds kept, in their order. From outside the kind, a copy is read as the
 * pieces shaded are, one of no piece counts as none and a copy twice once.
 */
export function keptOf(scene: Scene, state: State): Copy[] {
  const value: unknown = isObject(state) ? state.kept : undefined;
  if (!scene.plays.has("keep") || !Array.isArray(value)) return [];
  const copies: Copy[] = [];
  for (const item of value) {
    const copy = Array.isArray(item) ? piecesOf(scene, item) : [];
    if (copy.length > 0 && !holds(copies, copy)) copies.push(copy);
  }
  return copies.sort(byPieces);
}

/** The bands a list names, by their IDs in the scene's order: what is no band counts as none. */
const bandsOf = (scene: Scene, list: readonly unknown[]): string[] =>
  scene.bands.filter((band) => list.includes(band.id)).map((band) => band.id);

/**
 * The bands a state holds checked, by their IDs in the scene's order. From outside the kind, what
 * is no band of the scene counts as none, and a band twice once.
 */
export function checkedOf(scene: Scene, state: State): string[] {
  const value: unknown = isObject(state) ? state.checked : undefined;
  return scene.plays.has("check") && Array.isArray(value) ? bandsOf(scene, value) : [];
}

/**
 * The places a state holds a stick laid on, by their names in the order of their code units. From
 * outside the kind, what is no empty place of the scene counts as none, and a place twice once.
 */
export function laidPlaces(scene: Scene, state: State): string[] {
  const value: unknown = isObject(state) ? state.laid : undefined;
  if (scene.sticks === null || !scene.plays.has("lay") || !Array.isArray(value)) return [];
  return scene.sticks.empty.filter((place) => value.includes(place)).sort(byCodeUnits);
}

/**
 * The places that hold a stick at a state of a scene of sticks: the scene's, in its order, then
 * those laid; none on any other scene.
 */
export function lyingAt(scene: Scene, state: State): string[] {
  return scene.sticks === null ? [] : [...scene.sticks.lying, ...laidPlaces(scene, state)];
}

/**
 * The numbers the panel writes under the squares of a row at a state, where the scene asks the
 * tally, from the left: each by the cell of its square, as kinds/dots/sticks.ts works them out
 * from the sticks that lie; none where the scene asks none. They are a drawing of the state, no
 * part and nothing the state holds.
 */
export function tallyAt(scene: Scene, state: State): Tallied[] {
  return scene.tally && scene.sticks !== null
    ? tallyUnder(scene.sticks.lying, lyingAt(scene, state))
    : [];
}

/** Whether the sticks of a scene's text change place: it plays lay or move. */
const shifts = (scene: Scene): boolean =>
  scene.digits !== null && (scene.plays.has("lay") || scene.plays.has("move"));

/**
 * Where the sticks of a scene's text lie at a state, each symbol's places in the order of their
 * code units; of no symbol on any other scene. From outside the kind, a symbol the state does not
 * name by a list lies as the text gives it, what is no place of the symbol counts as none, and a
 * place twice once.
 */
export function layoutAt(scene: Scene, state: State): Layout {
  if (scene.digits === null) return [];
  const start = given(scene.digits);
  const value: unknown = isObject(state) ? state.symbols : undefined;
  if (!shifts(scene) || !isObject(value)) return start;
  return scene.digits.symbols.map((symbol, i) => {
    const held: unknown = Object.hasOwn(value, symbol.id) ? value[symbol.id] : undefined;
    return Array.isArray(held)
      ? symbol.places.filter((place) => held.includes(place)).sort(byCodeUnits)
      : (start[i] as readonly string[]);
  });
}

/** How many sticks a state holds moved and laid on a text; what is no whole number from 0 counts as 0. */
export function movesOf(scene: Scene, state: State): number {
  const value: unknown = isObject(state) ? state.moves : undefined;
  return shifts(scene) && Number.isSafeInteger(value) && (value as number) > 0
    ? (value as number)
    : 0;
}

/**
 * What the panel reads of each symbol of a text at a state, in the text's order: its part, the
 * places that hold a stick, and the digit or the sign they read as, null where they are neither.
 */
export function symbolsAt(
  scene: Scene,
  state: State,
): { readonly id: string; readonly held: readonly string[]; readonly reads: string | null }[] {
  const layout = layoutAt(scene, state);
  return (scene.digits?.symbols ?? []).map((symbol, i) => {
    const held = layout[i] as readonly string[];
    return { id: symbol.id, held, reads: readsAs(symbol, held) };
  });
}

/**
 * The sides of a plane figure a state holds walked, by their numbers in the order walked: the walk
 * begins at the first corner and goes on side by side in the scene's order, so from outside the
 * kind the sides count as far as they go so, and none after.
 */
export function walkedOf(scene: Scene, state: State): number[] {
  const value: unknown = isObject(state) ? state.walked : undefined;
  if (scene.plane === null || !scene.plays.has("walk") || !Array.isArray(value)) return [];
  const off = scene.plane.sides.findIndex((side, i) => value[i] !== side.number);
  const walked = off === -1 ? scene.plane.sides : scene.plane.sides.slice(0, off);
  return walked.map((side) => side.number);
}

/** Whether every side of the plane figure is walked, the ladybird back at the corner she began at. */
export const isRound = (scene: Scene, walked: readonly number[]): boolean =>
  scene.plane !== null && walked.length === scene.plane.sides.length;

/**
 * Whether the scene waits for the walk all round before a length is written: it plays walk, and a
 * side is still to walk.
 */
export const walkFirst = (scene: Scene, walked: readonly number[]): boolean =>
  scene.plays.has("walk") && !isRound(scene, walked);

/**
 * The lengths a state holds written on the sides of a plane figure, one for each side in order,
 * null where none is. From outside the kind, a length is read only on a side whose length the
 * scene does not give, only where it is a number of the box, and on a scene that plays walk only
 * once every side is walked; any other counts as none.
 */
export function writtenOf(scene: Scene, state: State): (number | null)[] {
  const { plane } = scene;
  if (plane === null || !scene.plays.has("write")) return [];
  const waits = walkFirst(scene, walkedOf(scene, state));
  const value: unknown = isObject(state) && !waits ? state.written : undefined;
  return plane.sides.map((side, i) => {
    const length: unknown = Array.isArray(value) ? value[i] : null;
    return typeof side.length !== "number" && isLength(length) && scene.box.includes(length)
      ? length
      : null;
  });
}

/**
 * How many short sides a state holds each side said to be; none on a scene that plays no measure.
 */
export const measuredOf = (scene: Scene, state: State): Measures =>
  measuresOf(scene, isObject(state) ? state.measured : undefined);

/** The ways whose steps a state holds pushed out, in their order; from outside what is no way counts as none. */
export function pushedOf(scene: Scene, state: State): Way[] {
  const value: unknown = isObject(state) ? state.pushed : undefined;
  return scene.plays.has("push") && Array.isArray(value)
    ? ways.filter((way) => value.includes(way))
    : [];
}

/** The halves a state holds joined, by their cells' parts in rows; from outside what is no half counts as none. */
export function joinedOf(scene: Scene, state: State): string[] {
  const value: unknown = isObject(state) ? state.joined : undefined;
  if (scene.squares === null || !scene.plays.has("join") || !Array.isArray(value)) return [];
  const joined = halvesOf(scene.squares, value);
  // Halves are joined two by two: an odd one, from outside the kind, is joined to none.
  return joined.slice(0, joined.length - (joined.length % 2));
}

/**
 * What a state holds drawn of a figure; from outside what no one stroke draws counts as nothing.
 */
export function drawnOf(scene: Scene, state: State): Drawn {
  if (!scene.plays.has("draw") || !isObject(state)) return undrawnYet;
  return readDrawn(scene.drawing, state.drawn, state.pencil);
}

/** Whether a state holds a sheet's parts drawn apart. */
export const apartOf = (scene: Scene, state: State): boolean =>
  scene.plays.has("apart") && isObject(state) && state.apart === true;

/** Whether a state holds the height of a triangle drawn. */
export const heightOf = (scene: Scene, state: State): boolean =>
  scene.plays.has("height") && isObject(state) && state.height === true;

/**
 * Where each top of a scene's triangles stands at a state, from the left, the first the one that
 * slides; none on any other scene.
 */
export function topsOf(scene: Scene, state: State): readonly number[] {
  if (scene.triangle === null) return [];
  if (!scene.plays.has("slide")) return scene.triangle.tops;
  const [, ...others] = scene.triangle.tops;
  return [topAt(scene.triangle, isObject(state) ? state.top : undefined), ...others];
}

/** What a state holds of a picture of areas: the tip's place, the lines drawn, the pieces passed to. */
export const workedAt = (scene: Scene, state: State): Worked =>
  workedOf(scene.regions, scene.plays, state);

/** The lines a state holds between the points of a ring or of a picture of areas, by their parts. */
export function linksOf(scene: Scene, state: State): readonly string[] {
  if (scene.regions !== null) return workedAt(scene, state).links;
  return scene.ring !== null && scene.plays.has("link") && isObject(state)
    ? linksIn(scene.ring, state.links)
    : [];
}

/** What a state holds of a picture of half circles; nothing on any other scene. */
export const turnedAt = (scene: Scene, state: State): Turned =>
  turnedOf(scene.rounds, scene.plays, scene.box, isObject(state) ? state : {});

/** What a state holds marked on a picture of angles; nothing on any other scene. */
export const marksAt = (scene: Scene, state: State): Marks =>
  marksOf(scene.angles, scene.plays, scene.box, state);

/** The supposition a state holds laid over the picture; from outside what is none counts as none. */
export function supposedOf(scene: Scene, state: State): Supposed | null {
  const value: unknown = isObject(state) ? state.supposed : undefined;
  if (!scene.plays.has("suppose")) return null;
  const read = supposition(scene, value);
  return typeof read === "string" ? null : read;
}

/** Whether a value is a thing of the scene's box: one of its numbers, or the ID of one of its sums. */
const inBox = (scene: Scene, value: unknown): value is number | string =>
  scene.box.includes(value as number) || scene.sums.some((sum) => sum.id === value);

/** The thing of the box a state holds chosen, a number or a sum by its ID; one the box lacks counts as none. */
export function chosenOf(scene: Scene, state: State): number | string | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return scene.plays.has("choose") &&
    inBox(scene, value) &&
    !scene.sideNumbers?.includes(value as number)
    ? value
    : null;
}

/**
 * What the panel lays on the bands a state holds checked, each in the scene's order: its sides by
 * their steps from peg to peg, its square corners, and the first side or corner that breaks a
 * square, as kinds/dots/bands.ts works them out.
 */
export function checks(scene: Scene, state: State): Laid[] {
  const checked = checkedOf(scene, state);
  const of = scene.goal?.of === "sticks" ? null : (scene.goal?.of ?? null);
  return scene.bands.filter((band) => checked.includes(band.id)).map((band) => laidOf(band, of));
}

/** What a state holds, a member for every operation of the kind. */
interface Held {
  readonly picked: readonly number[];
  readonly kept: readonly Copy[];
  readonly checked: readonly string[];
  readonly laid: readonly string[];
  readonly layout: Layout;
  readonly moves: number;
  readonly walked: readonly number[];
  readonly written: readonly (number | null)[];
  readonly measured: Measures;
  readonly pushed: readonly Way[];
  readonly joined: readonly string[];
  readonly drawn: Drawn;
  readonly apart: boolean;
  readonly height: boolean;
  readonly top: number;
  readonly links: readonly string[];
  readonly marks: Marks;
  readonly passed: readonly string[];
  readonly turned: Turned;
  readonly supposed: Supposed | null;
  readonly chosen: number | string | null;
}

const heldOf = (scene: Scene, state: State): Held => ({
  picked: pickedOf(scene, state),
  kept: keptOf(scene, state),
  checked: checkedOf(scene, state),
  laid: laidPlaces(scene, state),
  layout: layoutAt(scene, state),
  moves: movesOf(scene, state),
  walked: walkedOf(scene, state),
  written: writtenOf(scene, state),
  measured: measuredOf(scene, state),
  pushed: pushedOf(scene, state),
  joined: joinedOf(scene, state),
  drawn: drawnOf(scene, state),
  apart: apartOf(scene, state),
  height: heightOf(scene, state),
  top: topsOf(scene, state)[0] ?? workedAt(scene, state).top,
  links: linksOf(scene, state),
  marks: marksAt(scene, state),
  passed: workedAt(scene, state).passed,
  turned: turnedAt(scene, state),
  supposed: supposedOf(scene, state),
  chosen: chosenOf(scene, state),
});

/** A state of the scene: a member for each operation it plays, so that one position is one JSON. */
function stateOf(scene: Scene, held: Held): State {
  const symbols = (scene.digits?.symbols ?? []).map((symbol, i) => [symbol.id, held.layout[i]]);
  return {
    ...(scene.plays.has("pick") ? { picked: held.picked } : {}),
    ...(scene.plays.has("keep") ? { kept: held.kept } : {}),
    ...(scene.plays.has("check") ? { checked: held.checked } : {}),
    ...(scene.plays.has("lay") && scene.digits === null ? { laid: held.laid } : {}),
    ...(shifts(scene) ? { symbols: Object.fromEntries(symbols), moves: held.moves } : {}),
    ...(scene.plays.has("walk") ? { walked: held.walked } : {}),
    ...(scene.plays.has("write") ? { written: held.written } : {}),
    ...(scene.plays.has("measure") ? { measured: held.measured } : {}),
    ...(scene.plays.has("push") ? { pushed: held.pushed } : {}),
    ...(scene.plays.has("join") ? { joined: held.joined } : {}),
    ...(scene.plays.has("draw") ? { drawn: held.drawn.lines, pencil: held.drawn.pencil } : {}),
    ...(scene.plays.has("apart") ? { apart: held.apart } : {}),
    ...(scene.plays.has("height") ? { height: held.height } : {}),
    ...(scene.plays.has("slide") ? { top: held.top } : {}),
    ...(scene.plays.has("link") ? { links: held.links } : {}),
    ...marksState(scene.plays, held.marks),
    ...(scene.plays.has("pass") ? { passed: held.passed } : {}),
    ...(scene.plays.has("fit") ? { fitted: held.turned.fitted } : {}),
    ...(scene.plays.has("shift") ? { dots: dotsJson(held.turned.dots) } : {}),
    ...(scene.plays.has("arc") ? { arcs: held.turned.arcs } : {}),
    ...(scene.plays.has("suppose") ? { supposed: held.supposed } : {}),
    ...(scene.plays.has("choose") ? { chosen: held.chosen } : {}),
  };
}

/** How many the goal counts, figures of the drawing, bands or sticks' own; null where it counts none. */
const countOf = (scene: Scene): number | null =>
  scene.figures?.length ??
  scene.counted?.length ??
  scene.stickCount?.value ??
  scene.lengths?.value ??
  scene.area?.value ??
  scene.strokes?.value ??
  scene.figured?.value ??
  null;

/**
 * The sides a state's lengths written are held to: on the goal of a side's length the side asked,
 * on the perimeter every side whose length the scene does not give; none on any other goal.
 */
function toWrite(scene: Scene): number[] {
  const { plane, goal } = scene;
  if (plane === null || goal === null) return [];
  if ("sideLength" in goal) return plane.asked === null ? [] : [plane.asked];
  if (!("perimeter" in goal)) return [];
  return plane.sides.filter((side) => typeof side.length !== "number").map((side) => side.number);
}

/**
 * Why a scene that writes lengths could never meet its goal by them: a side held to whose length
 * the figure does not tell, or tells as a length its box lacks; undefined where none is.
 */
function unwritableOf(scene: Scene): SceneError | undefined {
  const { lengths } = scene;
  if (lengths === null || !scene.plays.has("write")) return undefined;
  for (const side of toWrite(scene)) {
    const length = lengths.told[side - 1] ?? null;
    if (length === null) {
      return {
        path: "/operations/write",
        message: `sides whose lengths the figure tells: side ${side} is not told`,
      };
    }
    if (!scene.box.includes(length)) {
      return {
        path: "/box",
        message: `a box that holds each length to write: side ${side} takes ${length}`,
      };
    }
  }
  return undefined;
}

/**
 * Whether the lengths written meet the goal: each side held to is written with the length the
 * figure tells, where it tells every one of them; never on a scene that plays no write.
 */
function writtenMeets(scene: Scene, state: State): boolean {
  const { lengths } = scene;
  const sides = toWrite(scene);
  if (lengths === null || !scene.plays.has("write") || sides.length === 0) return false;
  const written = writtenOf(scene, state);
  return sides.every((side) => {
    const length = lengths.told[side - 1] ?? null;
    return length !== null && written[side - 1] === length;
  });
}

/**
 * The write the solver tries: the first side held to, in order, whose length written is not the
 * one the figure tells, written with it where the box holds it. So the scene's graph grows by the
 * sides written in order, not by every length on every side, and a state with another length
 * written is outside it, as a copy kept out of the count's order is.
 */
function nextWrite(scene: Scene, state: State): Move[] {
  const { lengths } = scene;
  if (lengths === null || !scene.plays.has("write")) return [];
  if (walkFirst(scene, walkedOf(scene, state))) return [];
  const written = writtenOf(scene, state);
  const side = toWrite(scene).find((one) => written[one - 1] !== lengths.told[one - 1]);
  const length = side === undefined ? null : (lengths.told[side - 1] ?? null);
  return side === undefined || length === null || !scene.box.includes(length)
    ? []
    : [{ write: { side, length } }];
}

/** The side that leads on from the ladybird, the one walk of a state; none once she is back. */
function nextWalk(scene: Scene, state: State): Move[] {
  const walked = walkedOf(scene, state);
  return walkFirst(scene, walked) ? [{ walk: walked.length + 1 }] : [];
}

/** The steps not pushed yet, a way a move, under the goal of the rectangle they make, and else none. */
function nextPushes(scene: Scene, state: State): Move[] {
  if (scene.goal === null || !("rectangle" in scene.goal)) return [];
  const pushed = pushedOf(scene, state);
  return ways.filter((way) => !pushed.includes(way)).map((push): Move => ({ push }));
}

/**
 * Two halves joined, each two not joined yet, under the goal of every half joined, and else none:
 * any two make a square, so every such pair is one of the fewest.
 */
function nextJoins(scene: Scene, state: State): Move[] {
  const { goal, squares } = scene;
  if (goal === null || !("pairs" in goal) || squares === null) return [];
  const joined = joinedOf(scene, state);
  const open = allHalves(squares).filter((cell) => !joined.includes(cell));
  return open.flatMap((a, i) => open.slice(i + 1).map((b): Move => ({ join: [a, b] })));
}

/**
 * Whether a state meets the goal by the figure drawn whole: it is the goal itself, and it shows the
 * two points a stroke begins and ends at where the goal asks them. The fewest strokes and the
 * points of an odd number of lines are a number, which no one stroke shows.
 */
const drawsWhole = (scene: Scene): boolean =>
  scene.goal !== null &&
  "stroke" in scene.goal &&
  ["one-stroke", "ends"].includes(scene.goal.stroke);

/**
 * The next point of a stroke that draws the rest of the figure, under a goal the figure drawn whole
 * meets, and else none: one of the many such strokes, so that the graph grows by the lines drawn
 * and not by every way round them. A state off it, as one begun at another point, is no state of
 * the graph.
 */
function nextDraws(scene: Scene, state: State): Move[] {
  if (!drawsWhole(scene) || !scene.plays.has("draw")) return [];
  const next = nextPoint(scene.drawing, drawnOf(scene, state));
  return next === undefined ? [] : [{ draw: next }];
}

/**
 * Whether the sticks laid have grown the row the goal asks: one stick or more is laid, and the
 * sticks that lie are those of a row of that many squares side by side and no other. A row the
 * scene gives whole is met by the choice alone, never before a move.
 */
function rowGrown(scene: Scene, state: State): boolean {
  const { goal } = scene;
  if (goal?.of !== "sticks" || goal.row === null) return false;
  return laidPlaces(scene, state).length > 0 && rowOf(lyingAt(scene, state)) === goal.row;
}

/** Whether the copies are every figure the goal counts and nothing else; never of a count of 0. */
const everyFigure = (figures: readonly Figure[], kept: readonly Copy[]): boolean =>
  figures.length > 0 &&
  kept.length === figures.length &&
  figures.every((figure) => holds(kept, figure.pieces));

/**
 * Whether the solver keeps at the state: the copies kept are the first figures of the count in
 * order, and the pieces shaded the next. It keeps no other copy and drops none, so that the
 * scene's graph grows by the figures counted, not by every set of copies. The graph's distance of
 * a state is then the taps left along the count in order, not the fewest: a figure shaded out of
 * that order reads as farther, so the kind's handles show no distance and no outcome of a move.
 */
function keepsNext(scene: Scene, state: State): boolean {
  const { figures } = scene;
  if (figures === null || !scene.plays.has("keep")) return false;
  const kept = keptOf(scene, state);
  const next = figures[kept.length];
  return (
    next !== undefined &&
    figures.slice(0, kept.length).every((figure) => holds(kept, figure.pieces)) &&
    isCopy(next.pieces, pickedOf(scene, state))
  );
}

/**
 * The ladybird led along a side, by its number: the side that leads on from her in the scene's
 * order, which begins at the first corner. Refused at what is no side of the figure, no-side; once
 * she is back at the corner she began at, walked-round; and along any other side, not-next. A side
 * walked stays walked.
 */
function walk(scene: Scene, held: Held, value: unknown): Played<State> {
  // A scene plays walk on a plane figure alone, as it is read.
  const side = (scene.plane as Plane).sides.find((one) => one.number === value);
  if (side === undefined) return refuse("no-side");
  if (isRound(scene, held.walked)) return refuse("walked-round");
  if (side.number !== held.walked.length + 1) return refuse("not-next");
  return { ok: true, state: stateOf(scene, { ...held, walked: [...held.walked, side.number] }) };
}

/**
 * A length written on a side of a plane figure, `{side, length}`: in place of the one written
 * there, and the very length written there let go. Refused where the move has another form, at a
 * side the figure lacks, no-side, on a side whose length the scene gives, given, and with a length
 * the box lacks, not-in-box; and, on a scene that plays walk, before every side is walked,
 * walk-first.
 */
function write(scene: Scene, held: Held, value: unknown): Played<State> {
  const named = isObject(value) ? Object.keys(value) : [];
  if (
    !isObject(value) ||
    named.length !== 2 ||
    !named.every((n) => n === "side" || n === "length")
  ) {
    return refuse("not-a-move");
  }
  // A scene plays write on a plane figure alone, as it is read.
  const plane = scene.plane as Plane;
  const { side, length } = value;
  const at = typeof side === "number" ? plane.sides[side - 1] : undefined;
  if (at === undefined || !Number.isInteger(side)) return refuse("no-side");
  if (typeof at.length === "number") return refuse("given");
  if (!isLength(length) || !scene.box.includes(length)) return refuse("not-in-box");
  if (walkFirst(scene, held.walked)) return refuse("walk-first");
  const written = [...held.written];
  written[at.number - 1] = written[at.number - 1] === length ? null : length;
  return { ok: true, state: stateOf(scene, { ...held, written }) };
}

/** A side said by the short ones, as measured.ts holds the rule. */
function measureSide(scene: Scene, held: Held, value: unknown): Played<State> {
  const measured = measure(scene, held.measured, value);
  return typeof measured === "string"
    ? refuse(measured)
    : { ok: true, state: stateOf(scene, { ...held, measured }) };
}

/** Whether the goal is the short sides round, which every side said by them meets. */
const asksShorts = ({ goal }: Scene): boolean => goal !== null && "shorts" in goal;

/** Whether every side is said by the short ones it is, on a scene whose goal that answers. */
const saysAll = (scene: Scene, state: State): boolean =>
  asksShorts(scene) && allMeasured(scene, measuredOf(scene, state));

/** The numbers of the box a tap chooses: every one, but those measure lists for the sides. */
export const answersOf = (scene: Pick<Scene, "box" | "sideNumbers">): readonly number[] =>
  scene.box.filter((number) => !scene.sideNumbers?.includes(number));

/** Whether the lines a state holds give each point of a ring its number, by whichever lines. */
const linked = (scene: Scene, state: State): boolean =>
  scene.ring !== null && scene.plays.has("link") && allDrawn(scene.ring, linksOf(scene, state));

/**
 * The next line of one way to give each point of a ring its number, and none off that way, as where
 * a learner drew another: any lines that do meet the goal, and the graph grows by one way's alone.
 */
function nextLinks(scene: Scene, state: State): Move[] {
  if (scene.ring === null || !scene.plays.has("link")) return [];
  const line = nextLink(scene.ring, linksOf(scene, state));
  return line === undefined ? [] : [{ link: endsOf(line) }];
}

/** The one mark on a picture of angles that leads to its goal, where one does. */
const nextMarks = (scene: Scene, state: State): Move[] =>
  scene.angles !== null && scene.goal !== null && "angles" in scene.goal
    ? nextMark(scene.angles, scene.plays, marksAt(scene, state), scene.goal.angles)
    : [];

/** Every move on a picture of areas that may lead to its goal. */
const nextOnRegions = (scene: Scene, state: State): readonly Move[] =>
  scene.regions !== null && scene.goal !== null && "regions" in scene.goal
    ? movesOn(scene.regions, scene.plays, workedAt(scene, state), scene.goal.regions)
    : [];

/** Every move on a picture of half circles that leads to its goal. */
const nextTurns = (scene: Scene, state: State): readonly Move[] =>
  scene.rounds !== null && scene.goal !== null && "rounds" in scene.goal
    ? waysOn(scene.rounds, turnedAt(scene, state), scene.goal.rounds)
    : [];

/** The next side in order said by the short ones it is, the one measure the solver tries. */
function nextMeasured(scene: Scene, state: State): Move[] {
  // Beside an answer to choose, the sides said bring a state no nearer to another goal than theirs.
  if (scene.sideNumbers !== null && !asksShorts(scene)) return [];
  const next = nextMeasure(scene, measuredOf(scene, state));
  return scene.plays.has("measure") && next !== undefined ? [{ measure: next }] : [];
}

/** A staircase's steps of a way pushed out, or brought back where they were pushed already. */
function push(scene: Scene, held: Held, value: unknown): Played<State> {
  if (!isWay(value)) return refuse("not-a-move");
  const pushed = held.pushed.includes(value)
    ? held.pushed.filter((way) => way !== value)
    : ways.filter((way) => way === value || held.pushed.includes(way));
  return { ok: true, state: stateOf(scene, { ...held, pushed }) };
}

/** Two halves joined into a square, by their cells; they stay joined. */
function joinHalves(scene: Scene, held: Held, value: unknown): Played<State> {
  // A scene plays join on squared paper alone, as it is read.
  const joined = join(scene.squares as Squares, held.joined, value);
  return typeof joined === "string"
    ? refuse(joined)
    : { ok: true, state: stateOf(scene, { ...held, joined }) };
}

/** The pencil set down at a point of the figure, or led along a line to it. */
function drawLine(scene: Scene, held: Held, value: unknown): Played<State> {
  const drawn = drawTo(scene.drawing, held.drawn, value);
  return typeof drawn === "string"
    ? refuse(drawn)
    : { ok: true, state: stateOf(scene, { ...held, drawn }) };
}

/** A move with no parameters that lays a thing over the picture, or takes it away where it lies. */
function toggle(scene: Scene, held: Held, name: "apart" | "height", value: unknown): Played<State> {
  if (!isObject(value) || Object.keys(value).length > 0) return refuse("not-a-move");
  return { ok: true, state: stateOf(scene, { ...held, [name]: !held[name] }) };
}

/** The top of a triangle slid to a whole place of its side, or a tip to one of its line. */
function slide(scene: Scene, held: Held, value: unknown): Played<State> {
  if (typeof value !== "number" || !Number.isInteger(value)) return refuse("not-a-move");
  const last = scene.triangle?.base ?? (scene.regions?.slide?.triangle?.places.length ?? 1) - 1;
  if (value < 0 || value > last) return refuse("no-place");
  if (value === held.top) return refuse("there");
  // The triangle of areas is not drawn under an option's, which goes.
  const supposed = scene.regions === null ? held.supposed : null;
  return { ok: true, state: stateOf(scene, { ...held, top: value, supposed }) };
}

/** Two points of a ring, or of a picture of areas, joined by a line, or parted where one joins them. */
function linkPoints(scene: Scene, held: Held, value: unknown): Played<State> {
  // A scene plays link on a ring and on areas alone, as it is read.
  const links =
    scene.regions === null
      ? link(scene.ring as Ring, held.links, value)
      : linkRegions(scene.regions, held.links, value);
  return typeof links === "string"
    ? refuse(links)
    : // The learner's lines would lie unseen under an option's, which goes.
      { ok: true, state: stateOf(scene, { ...held, links, supposed: null }) };
}

/** A mark made on a picture of angles by one of its operations, or taken back. */
function markAngles(
  scene: Scene,
  held: Held,
  name: (typeof angleOperations)[number],
  value: unknown,
): Played<State> {
  // A scene plays these on a picture of angles alone, as it is read.
  const marks = mark(scene.angles as Angles, held.marks, scene.box, name, value);
  return typeof marks === "string"
    ? refuse(marks)
    : // The learner's marks would be taken for an option's, which goes.
      { ok: true, state: stateOf(scene, { ...held, marks, supposed: null }) };
}

/** An area passed on between two pieces of a picture, and written on the one that had none. */
function passArea(scene: Scene, held: Held, value: unknown): Played<State> {
  // A scene plays pass on a picture of areas alone, as it is read.
  const passed = pass(scene.regions as Regions, held.passed, value);
  return typeof passed === "string"
    ? refuse(passed)
    : { ok: true, state: stateOf(scene, { ...held, passed, supposed: null }) };
}

/**
 * A bulge moved into a hollow or back, a dividing point moved, or a half circle's length written.
 */
function turn(
  scene: Scene,
  held: Held,
  name: (typeof roundsOperations)[number] | "back",
  value: unknown,
): Played<State> {
  // A scene plays these on a picture of half circles alone, as it is read.
  const turned = playRounds(scene.rounds as Rounds, held.turned, scene.box, name, value);
  return typeof turned === "string"
    ? refuse(turned)
    : // What the learner made would be taken for an option's, which goes.
      { ok: true, state: stateOf(scene, { ...held, turned, supposed: null }) };
}

/** How an option reads the picture laid over it, in place of any before; the very same let go. */
function suppose(scene: Scene, held: Held, value: unknown): Played<State> {
  const read = supposition(scene, value);
  if (typeof read === "string") return refuse(read);
  const supposed = sameSupposed(held.supposed, read) ? null : read;
  return { ok: true, state: stateOf(scene, { ...held, supposed }) };
}

/**
 * The operation a move is of, by its one member's name: a copy let go is of keep, a bulge taken
 * back of fit.
 */
function operationOf(name: string | undefined): OperationName | undefined {
  const operation = name === "drop" ? "keep" : name === "back" ? "fit" : name;
  return operationNames.find((known) => known === operation);
}

/**
 * Bands checked: those the move names, in place of any checked before, and none where it names
 * the very bands checked. The move is a list of one or more bands of the scene, each once.
 */
function check(scene: Scene, held: Held, value: unknown): Played<State> {
  if (!Array.isArray(value) || value.length === 0 || new Set(value).size < value.length) {
    return refuse("not-a-move");
  }
  const bands = bandsOf(scene, value);
  if (bands.length < value.length) return refuse("no-band");
  const again =
    bands.length === held.checked.length && bands.every((id, i) => id === held.checked[i]);
  return { ok: true, state: stateOf(scene, { ...held, checked: again ? [] : bands }) };
}

/**
 * A stick laid on an empty place of the scene, by the place's name: refused where a stick lies
 * there, the scene's or one laid, and at what is no empty place of the scene.
 */
function lay(scene: Scene, held: Held, value: unknown): Played<State> {
  // A scene with no text plays lay on sticks alone, as it is read.
  const { lying, empty } = scene.sticks as Sticks;
  if (lying.includes(value as string) || held.laid.includes(value as string)) {
    return refuse("taken");
  }
  if (!empty.includes(value as string)) return refuse("no-place");
  const laid = [...held.laid, value as string].sort(byCodeUnits);
  return { ok: true, state: stateOf(scene, { ...held, laid }) };
}

/**
 * The state a stick laid or moved on a text leads to, one more counted, or its refusal. A count a
 * state from outside gives at the greatest safe integer stays there: one more is no number the
 * state's schema holds.
 */
function shifted(scene: Scene, held: Held, changed: Changed): Played<State> {
  if (!changed.ok) return refuse(changed.reason);
  const moves = held.moves < Number.MAX_SAFE_INTEGER ? held.moves + 1 : held.moves;
  return { ok: true, state: stateOf(scene, { ...held, layout: changed.layout, moves }) };
}

/** A stick of a text lifted and put elsewhere: the move is its two places, `{from, to}`. */
function move(scene: Scene, held: Held, value: unknown): Played<State> {
  const moved = movedOf(value);
  if (moved === undefined) return refuse("not-a-move");
  // A scene plays move on a text alone, as it is read.
  const digits = scene.digits as Digits;
  return shifted(scene, held, moveStick(digits, held.layout, moved.from, moved.to));
}

function play(scene: Scene, state: State, played: Move): Played<State> {
  const m: unknown = played;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  const operation = operationOf(Object.keys(m)[0]);
  if (operation === undefined) return refuse("not-a-move");
  if (!scene.plays.has(operation)) return refuse("op-not-in-scene");
  const held = heldOf(scene, state);
  const { picked, kept, chosen } = held;
  if ("lay" in m) {
    return scene.digits === null
      ? lay(scene, held, m.lay)
      : shifted(scene, held, layStick(scene.digits, held.layout, m.lay));
  }
  if ("move" in m) return move(scene, held, m.move);
  if ("walk" in m) return walk(scene, held, m.walk);
  if ("write" in m) return write(scene, held, m.write);
  if ("measure" in m) return measureSide(scene, held, m.measure);
  if ("push" in m) return push(scene, held, m.push);
  if ("join" in m) return joinHalves(scene, held, m.join);
  if ("draw" in m) return drawLine(scene, held, m.draw);
  if ("apart" in m) return toggle(scene, held, "apart", m.apart);
  if ("height" in m) return toggle(scene, held, "height", m.height);
  if ("slide" in m) return slide(scene, held, m.slide);
  if ("link" in m) return linkPoints(scene, held, m.link);
  const marks = angleOperations.find((name) => name === operation);
  if (marks !== undefined) return markAngles(scene, held, marks, m[marks]);
  if ("pass" in m) return passArea(scene, held, m.pass);
  if ("back" in m) return turn(scene, held, "back", m.back);
  const turned = roundsOperations.find((name) => name === operation);
  if (turned !== undefined) return turn(scene, held, turned, m[turned]);
  if ("suppose" in m) return suppose(scene, held, m.suppose);
  if ("pick" in m) {
    if (!isPiece(scene, m.pick)) return refuse("no-piece");
    return { ok: true, state: stateOf(scene, { ...held, picked: toggled(picked, m.pick) }) };
  }
  if ("keep" in m) {
    if (!isObject(m.keep) || Object.keys(m.keep).length > 0) return refuse("not-a-move");
    if (picked.length === 0) return refuse("none-picked");
    if (holds(kept, picked)) return refuse("kept");
    const copies = [...kept, picked].sort(byPieces);
    return { ok: true, state: stateOf(scene, { ...held, picked: [], kept: copies }) };
  }
  if ("drop" in m) {
    const copy: unknown = m.drop;
    const left = kept.filter((one) => !(Array.isArray(copy) && isCopy(one, copy)));
    if (left.length === kept.length) return refuse("no-copy");
    return { ok: true, state: stateOf(scene, { ...held, kept: left }) };
  }
  if ("check" in m) return check(scene, held, m.check);
  if (!inBox(scene, m.choose)) return refuse("not-in-box");
  if (scene.sideNumbers?.includes(m.choose as number)) return refuse("a-side");
  return {
    ok: true,
    state: stateOf(scene, { ...held, chosen: chosen === m.choose ? null : m.choose }),
  };
}

/** Whether a goal asks the lines of a ring drawn, whose key is how many they are, or that none do. */
const asksDrawing = (goal: Scene["goal"]): boolean =>
  goal !== null && "ring" in goal && goal.ring === "possible";

function asks(scene: Scene): Ask<State> {
  const { figures, counted, stickCount, made, lengths, area, strokes, ends, figured, goal } = scene;
  if (asksDrawing(goal)) {
    // Every state that meets it has a line for every two of the ends the points want.
    return { key: "max", measure: (state) => linksOf(scene, state).length };
  }
  if (figured !== null) return { key: "value", ...figured };
  if (goal !== null && "rounds" in goal && ends === null) {
    // Each way to fill the hollows asked, and each order of the pieces, answers as well as another.
    return { key: "count" };
  }
  if (goal !== null && "stroke" in goal && goal.stroke === "one-stroke") {
    // Every state that meets it has every line drawn: the greatest count is the only one.
    return { key: "max", measure: (state) => drawnOf(scene, state).lines.length };
  }
  if (strokes !== null) return { key: "value", ...strokes };
  if (ends !== null) return { key: "parts", ...ends };
  if (area !== null) return { key: "value", ...area };
  if (lengths !== null) return { key: "value", value: lengths.value, witness: lengths.witness };
  if (figures !== null) {
    return {
      key: "value",
      value: figures.length,
      witness: { figures: figures.map(({ pieces, corners }) => ({ pieces, corners })) },
    };
  }
  if (counted !== null) return { key: "value", value: counted.length, witness: { bands: counted } };
  if (stickCount !== null) return { key: "value", ...stickCount };
  if (made !== null) return { key: "parts", parts: [boxPart(made.thing)], witness: made.witness };
  return { key: "fewest" };
}

type Counted = Pick<
  Scene,
  | "figures"
  | "counted"
  | "stickCount"
  | "made"
  | "mended"
  | "lengths"
  | "area"
  | "strokes"
  | "ends"
  | "figured"
>;

const nothing: Counted = {
  figures: null,
  counted: null,
  stickCount: null,
  made: null,
  mended: null,
  lengths: null,
  area: null,
  strokes: null,
  ends: null,
  figured: null,
};

/**
 * What a goal of a figure to draw asks by how many lines meet at each point: the fewest strokes,
 * how many of the points have an odd number, or the two points one stroke begins and ends at, each
 * with those counts as its witness.
 * Undefined with its error added where the ends are asked of a figure that has no such two.
 */
function strokesOf(
  scene: SceneRead,
  asked: "ends" | "odd" | "strokes",
  errors: SceneError[],
): Pick<Counted, "strokes" | "ends"> | undefined {
  const odd = oddPoints(scene.drawing);
  const witness = { lines: countedLines(scene.drawing), odd };
  if (asked !== "ends") {
    const value = asked === "odd" ? odd.length : fewestStrokes(scene.drawing);
    return { ends: null, strokes: { value, witness } };
  }
  if (odd.length !== 2) {
    errors.push({
      path: "/goal/ends",
      message: `a figure with two points of an odd number of lines, where its one stroke begins and ends: it has ${odd.length === 0 ? "none, and begins at any" : odd.length}`,
    });
    return undefined;
  }
  return { strokes: null, ends: { parts: endParts(scene.drawing), witness } };
}

/**
 * The area of a figure on squared paper, in its squares, or how many more one takes than the other,
 * with what a child counts to it as the witness: of each figure asked its area, the squares wholly
 * in it, its halves, and the squares some other part of which it covers. Undefined with its error
 * added where the answer is no whole number of squares, or the figure said to be the larger is not.
 */
function areaOf(squares: Squares, asked: Area, errors: SceneError[]): StickCount | undefined {
  const figure = (number: number) => squares.figures[number - 1] as SquaresFigure;
  const of = [asked.figure, ...(asked.than === null ? [] : [asked.than])].map(figure);
  const [one, other] = of as [SquaresFigure, SquaresFigure | undefined];
  const twice = one.twice - (other?.twice ?? 0);
  if (twice <= 0 || twice % 2 === 1) {
    errors.push({
      path: "/goal/area",
      message:
        twice <= 0
          ? "the larger of the two figures and then the smaller"
          : `a whole number of squares: it comes to ${(twice - 1) / 2} and a half`,
    });
    return undefined;
  }
  const figures = of.map(({ number, wholes, halves, rest, twice }) => ({
    figure: number,
    // Twice the area is whole where the area is not: each of two may take a half more.
    twice,
    wholes: wholes.length,
    halves: halves.length,
    ...(rest.length > 0 ? { rest: rest.length } : {}),
  }));
  return { value: twice / 2, witness: { figures } };
}

/**
 * The perimeter of a sheet of squared paper: its cells' sides all round the shape they make, each
 * 1, with the corners of the outline from the top left clockwise and the runs between them as its
 * witness. Undefined with its error added where the cells make no one shape: parts apart, cells
 * that touch at a corner alone, or a ring round a place left out.
 */
function paperPerimeter(scene: SceneRead, errors: SceneError[]): Measured | undefined {
  const { drawing } = scene;
  const outline = outlineOf(
    drawing,
    drawing.pieces.map((piece) => piece.number),
  );
  if (outline === undefined) {
    errors.push({
      path: "/paper",
      message:
        "cells that make one shape: no part apart, no hole, no cell touching another at a corner alone",
    });
    return undefined;
  }
  const corners = cornersOf(outline);
  const runs = corners.map((p, i) => {
    const q = corners[(i + 1) % corners.length] as typeof p;
    return Math.abs(q.x - p.x) + Math.abs(q.y - p.y);
  });
  const value = runs.reduce((a, b) => a + b, 0);
  return { value, witness: { corners: corners.map((p) => p.name), runs }, told: [] };
}

/** The sides' lengths told and the steps that told them, as a goal's witness gives them. */
const witnessed = (read: Told) => ({
  sides: [...read.lengths],
  steps: read.steps.map(stepJson),
});

/**
 * What the lengths of a figure tell with the ways round the statement gives; undefined with its
 * error added where the two do not fit.
 */
function toldWith(
  plane: Plane,
  whole: number | null,
  part: number | null,
  path: string,
  errors: SceneError[],
): Told | undefined {
  const read = told(plane, whole, part);
  if (typeof read !== "string") return read;
  errors.push({ path, message: read });
  return undefined;
}

/**
 * How many short sides go round a figure drawn to scale, or round the part of it the scene names,
 * with each side's own as the witness: undefined with its error added where one is no whole number
 * of them.
 */
function shortsRound(plane: Plane, errors: SceneError[]): Measured | undefined {
  const shorts = roundShorts(plane);
  const read = toldWith(plane, null, null, "/plane", errors);
  if (shorts === null || read === undefined) {
    errors.push({ path: "/goal/shorts", message: "sides each a whole number of the shortest" });
    return undefined;
  }
  const sides = measuredSides(plane).map(({ id }) => id);
  const value = shorts.reduce((a, b) => a + b, 0);
  return { value, witness: { sides, shorts: [...shorts] }, told: read.lengths };
}

/** The area of a plane figure the goal asks, by the lengths told. */
function planeArea(plane: Plane, of: AreaOf, errors: SceneError[]): Measured | undefined {
  const read = toldWith(plane, null, null, "/plane", errors);
  const asked = read && areaAsked(plane, read, of, errors);
  if (read === undefined || asked === undefined) return undefined;
  return {
    value: asked.value,
    witness: { ...witnessed(read), ...asked.witness },
    told: read.lengths,
  };
}

/**
 * The length of the side asked, from the lengths given and what the statement gives beside: the way
 * round the figure or its part, or the area of a rectangle.
 */
function sideAsked(plane: Plane, given: SideLength, errors: SceneError[]): Measured | undefined {
  const path = `/goal/side-length/${given.part === null ? "perimeter" : "part"}`;
  const round = toldWith(plane, given.perimeter, given.part, path, errors);
  if (round === undefined) return undefined;
  const read = given.area === null ? round : sideByArea(plane, round, given.area, errors);
  if (read === undefined) return undefined;
  const side = plane.asked as number;
  const length = read.lengths[side - 1] ?? null;
  if (length === null) {
    errors.push({ path: "/goal/side-length", message: 'a "?" the lengths given tell' });
    return undefined;
  }
  return { value: length, witness: { side, ...witnessed(read) }, told: read.lengths };
}

/**
 * What a goal of the way round asks of a plane figure: its perimeter, or its part's, from what the
 * lengths the scene writes tell, as plane.ts works it out, with each side's length told and the
 * steps that told it as the witness, and on a figure whose every side runs across or down what
 * the sides of each way add up to all round. Undefined with its error added where they do not
 * tell it.
 */
function planeRound(plane: Plane, asked: Round, errors: SceneError[]): Measured | undefined {
  const read = toldWith(plane, asked.whole, asked.part, "/goal/perimeter", errors);
  if (read === undefined) return undefined;
  if (plane.scaled) {
    const round = roundAsked(plane, read, asked.of, asked, errors);
    return round && { ...round, told: read.lengths };
  }
  const perimeter = perimeterOf(plane, read);
  if (perimeter === undefined) {
    errors.push({
      path: "/goal/perimeter",
      message: "a figure whose lengths given tell its perimeter",
    });
    return undefined;
  }
  const ways: { [member: string]: Json } =
    perimeter.across === null ? {} : { across: perimeter.across, down: perimeter.down as number };
  return { value: perimeter.value, witness: { ...witnessed(read), ...ways }, told: read.lengths };
}

/**
 * What a goal of lengths asks of a scene: of a sheet of squared paper its perimeter, of a plane
 * figure any.
 */
function lengthsOf(
  scene: SceneRead,
  goal: Extract<
    SceneRead["goal"],
    { perimeter: Round } | { sideLength: SideLength } | { shorts: true } | { planeArea: AreaOf }
  >,
  errors: SceneError[],
): Measured | undefined {
  const { plane } = scene;
  if (plane === null) return paperPerimeter(scene, errors);
  if ("shorts" in goal) return shortsRound(plane, errors);
  const measured =
    "sideLength" in goal
      ? sideAsked(plane, goal.sideLength, errors)
      : "planeArea" in goal
        ? planeArea(plane, goal.planeArea, errors)
        : planeRound(plane, goal.perimeter, errors);
  if (measured === undefined) return undefined;
  // What the goal gives, a perimeter or an area, may tell a length the figure alone does not.
  const unfit = misfit(plane, measured.told);
  const error =
    unfit === undefined
      ? unlaid(plane, measured.told)
      : { path: `/goal/${"sideLength" in goal ? "side-length" : "perimeter"}`, message: unfit };
  if (error === undefined) return measured;
  errors.push(error);
  return undefined;
}

/** What the kind's limits do not hold, said at the goal. */
const pastLimits: SceneError = {
  path: "/goal/count",
  message: "a drawing whose sets of pieces the kind's limits hold, as the count reads each",
};

/**
 * What a goal counts on a scene of sticks, read off the sticks the scene gives: the sticks that
 * lie, in the order a child counts them; the sticks of the row asked, counted under each of its
 * squares; or the squares whose every side lies, each by its cells. Undefined with its error
 * added where the pieces the sticks cut are none the count of squares reads.
 */
function stickCountOf(
  sticks: Sticks,
  goal: Count,
  limit: number,
  workLimit: number,
  errors: SceneError[],
): StickCount | undefined {
  if (goal.of === "sticks") {
    if (goal.row === null) return { value: sticks.lying.length, witness: inOrder(sticks.lying) };
    const tally = tallyOf(goal.row);
    return { value: tally[tally.length - 1] as number, witness: { tally } };
  }
  const drawing = sticksDrawing(sticks.lying, "/sticks", errors);
  if (drawing === undefined) return undefined;
  const squares = squaresOf(drawing, limit, workLimit);
  if (squares === undefined) {
    errors.push(pastLimits);
    return undefined;
  }
  return { value: squares.length, witness: { squares } };
}

/**
 * The thing of the box one stick moved makes, read off the text: a number of a text of digits, a
 * sum that is true of a sum. Every stick is tried in every empty place of every symbol, and the
 * scene is one a learner can answer only where the box holds one thing so made and no more, and a
 * stick moved within one number makes it, as the scene's own move does, or, where a stick goes
 * across the text, any stick moved. Undefined with its error
 * added where the box holds none, where it holds two, or where only a stick carried to another
 * number makes the one.
 */
function madeOf(scene: SceneRead, errors: SceneError[]): Made | undefined {
  // The goal is read on a text alone, beside a box.
  const digits = scene.digits as Digits;
  const sum = digits.text.includes("=");
  const things = sum
    ? scene.sums.map(({ id, sum: text }) => ({ thing: id, text }))
    : scene.box.map((number) => ({ thing: number, text: String(number) }));
  const made = oneMoves(digits)
    .filter(({ text }) => !sum || sumHolds(text))
    .flatMap(({ from, to, text, within }) =>
      things
        .filter((one) => one.text === text)
        .map(({ thing }) => ({ thing, within, witness: { move: { from, to }, text } })),
    );
  const [thing, ...more] = [...new Set(made.map((one) => one.thing))];
  const texts = [...new Set(made.map((one) => one.witness.text))].join(" and ");
  if (thing === undefined || more.length > 0) {
    errors.push({
      path: "/box",
      message:
        thing === undefined
          ? "a box that holds what one stick moved makes"
          : `a box that holds one thing a stick moved makes: it makes ${texts}`,
    });
    return undefined;
  }
  const own = made.find(({ within }) => within || digits.across);
  if (own === undefined) {
    errors.push({
      path: "/goal/move-one",
      message: `a thing a stick moved within one number makes: only a stick carried to another number makes ${texts}`,
    });
    return undefined;
  }
  return { thing, witness: own.witness };
}

/**
 * The sum two sticks moved make true, and the thing of the box it is where the scene has one: the
 * scene is one a learner can answer only where the text is not true as it stands, no one stick
 * mends it, and two make one sum, of the box where there is one. Undefined with its error added
 * otherwise.
 */
function mendedOf(
  scene: SceneRead,
  errors: SceneError[],
): Pick<Scene, "made" | "mended"> | undefined {
  // The goal is read on a sum alone.
  const digits = scene.digits as Digits;
  const refused = (path: string, message: string) => {
    errors.push({ path, message });
    return undefined;
  };
  const one = oneMoves(digits).find(({ text }) => sumHolds(text));
  if (sumHolds(digits.text)) return refused("/text", "a sum that is not true yet");
  if (one !== undefined) {
    return refused("/text", `a sum one stick moved leaves untrue: one makes ${one.text}`);
  }
  const boxed = scene.sums.length > 0;
  const things = (text: string) => scene.sums.filter(({ sum }) => sum === text);
  const made = twoMoves(digits).filter(({ text }) => !boxed || things(text).length > 0);
  const [mended, ...more] = made;
  if (mended === undefined || more.length > 0) {
    const makes =
      mended === undefined ? "" : `: they make ${made.map(({ text }) => text).join(" and ")}`;
    return boxed
      ? refused("/box", `a box that holds one sum two sticks moved make${makes}`)
      : refused("/goal/move-two", `a sum two sticks moved make true one way${makes}`);
  }
  const { text, moves } = mended;
  const [thing] = things(text);
  const witness = { moves: moves.map(({ from, to }) => ({ from, to })), text };
  return { mended, made: thing === undefined ? null : { thing: thing.id, witness } };
}

/**
 * What a goal asks of a picture of angles: an angle or a side, its number; two equal sides, which
 * they are; and a move made, nothing beside it.
 */
function anglesOf(
  scene: SceneRead,
  goal: Extract<SceneRead["goal"], { angles: unknown }>,
  errors: SceneError[],
): Counted | undefined {
  // The goal is read on a picture of angles alone.
  const answer = anglesAnswer(scene.angles as Angles, goal.angles, errors);
  if (answer === undefined) return undefined;
  if (answer === null) return nothing;
  return "parts" in answer ? { ...nothing, ends: answer } : { ...nothing, figured: answer };
}

/** What a goal asks of a sheet cut apart, of a triangle or of a ring of points, each told by its own. */
function figuredOf(
  scene: SceneRead,
  goal: NonNullable<SceneRead["goal"]>,
  errors: SceneError[],
): StickCount | null | undefined {
  if ("sheet" in goal && scene.sheet !== null) return sheetAnswer(scene.sheet, goal.sheet, errors);
  if ("triangle" in goal && scene.triangle !== null) {
    return triangleAnswer(scene.triangle, goal.triangle, scene.plays.has("slide"), errors);
  }
  return "ring" in goal && scene.ring !== null ? ringAnswer(scene.ring, goal.ring, errors) : null;
}

/**
 * What the goal counts or makes, as the scene is read; undefined with its error added where the
 * kind's limits do not hold the count, the sticks cut pieces it does not read, or one stick moved,
 * or two, make no one thing.
 */
function countedOf(
  scene: SceneRead,
  limit: number,
  workLimit: number,
  errors: SceneError[],
): Counted | undefined {
  const { goal } = scene;
  if (goal === null || "reach" in goal || "round" in goal || "rectangle" in goal) return nothing;
  if ("pairs" in goal) return nothing;
  if ("angles" in goal) return anglesOf(scene, goal, errors);
  if ("regions" in goal) {
    // The goal is read on a picture of areas alone.
    const figured = regionsAnswer(scene.regions as Regions, goal.regions, errors);
    return figured === undefined ? undefined : { ...nothing, figured };
  }
  if ("rounds" in goal) {
    // The goal is read on a picture of half circles alone.
    const answer = roundsAnswer(scene.rounds as Rounds, goal.rounds, errors);
    if (answer === undefined) return undefined;
    if (answer === null) return nothing;
    return "parts" in answer ? { ...nothing, ends: answer } : { ...nothing, figured: answer };
  }
  if ("sheet" in goal || "triangle" in goal || "ring" in goal) {
    const figured = figuredOf(scene, goal, errors);
    return figured === undefined ? undefined : { ...nothing, figured };
  }
  if ("stroke" in goal) {
    if (goal.stroke === "one-stroke") return nothing;
    const read = strokesOf(scene, goal.stroke, errors);
    return read === undefined ? undefined : { ...nothing, ...read };
  }
  if ("area" in goal) {
    // The goal is read on squared paper alone.
    const area = areaOf(scene.squares as Squares, goal.area, errors);
    return area === undefined ? undefined : { ...nothing, area };
  }
  if ("perimeter" in goal || "sideLength" in goal || "shorts" in goal || "planeArea" in goal) {
    const lengths = lengthsOf(scene, goal, errors);
    return lengths === undefined ? undefined : { ...nothing, lengths };
  }
  if ("moveTwo" in goal) {
    const mended = mendedOf(scene, errors);
    return mended === undefined ? undefined : { ...nothing, ...mended };
  }
  if ("moveOne" in goal) {
    const made = madeOf(scene, errors);
    return made === undefined ? undefined : { ...nothing, made };
  }
  if (scene.digits !== null) {
    // A text counts its sticks alone, as it is read.
    const symbols = countedSticks(scene.digits);
    return { ...nothing, stickCount: { value: symbols.flat().length, witness: { symbols } } };
  }
  if (scene.sticks !== null) {
    const stickCount = stickCountOf(scene.sticks, goal, limit, workLimit, errors);
    return stickCount === undefined ? undefined : { ...nothing, stickCount };
  }
  // A scene with no sticks counts none, as it is read.
  const of = goal.of as Exclude<typeof goal.of, "sticks">;
  if (scene.lattice !== null) {
    const counted = scene.bands.filter((band) => bandIs(band, of)).map((band) => band.id);
    return { ...nothing, counted };
  }
  const figures = figuresOf(scene.drawing, of, limit, workLimit);
  if (figures === undefined) {
    errors.push(pastLimits);
    return undefined;
  }
  const sizes = "sizes" in goal ? goal.sizes : undefined;
  const first = "first" in goal ? goal.first : undefined;
  // A size or a first piece no figure has is a slip of the author's: the goal would count none of it.
  const lacking = sizes?.findIndex((size) => !figures.some(({ pieces }) => pieces.length === size));
  if (sizes !== undefined && lacking !== undefined && lacking !== -1) {
    errors.push({
      path: `/goal/count/sizes/${lacking}`,
      message: `a size of which the drawing holds a figure: none is made of ${sizes[lacking]} pieces`,
    });
    return undefined;
  }
  const sized = figures.filter(({ pieces }) => sizes?.includes(pieces.length) ?? true);
  const missing = first?.findIndex((piece) => !sized.some(({ pieces }) => pieces[0] === piece));
  if (first !== undefined && missing !== undefined && missing !== -1) {
    errors.push({
      path: `/goal/count/first/${missing}`,
      message: `a first piece of a figure counted: none starts at piece ${first[missing]}`,
    });
    return undefined;
  }
  return {
    ...nothing,
    figures: sized.filter(({ pieces }) => first?.includes(pieces[0] as number) ?? true),
  };
}

/**
 * The moves of sticks the solver tries on a text: under a text to reach, or a sum two sticks make
 * that the learner lays, those that bring the sticks nearer to it, and under any other goal none,
 * since no stick moved brings a state nearer to a thing chosen. A state counts its moves, so every
 * move listed leads to a new state, and a state reached by a longer way than the fewest is outside
 * the scene's graph.
 */
function stickMoves(scene: Scene, state: State): readonly Move[] {
  const { digits, goal } = scene;
  const target =
    goal !== null && "reach" in goal
      ? goal.reach
      : scene.made === null
        ? (scene.mended?.layout ?? null)
        : null;
  if (digits === null || target === null) return [];
  const plays = { move: scene.plays.has("move"), lay: scene.plays.has("lay") };
  return towards(digits, layoutAt(scene, state), target, plays);
}

/**
 * The kind dots with its limits of states and of work, which hold the scene's own graph and the
 * graph of picks the count reads alike. It refuses what is no move, not-a-move — a push of no way
 * and a length written in another form among them —; a side walked, or a length written on one,
 * that the figure lacks, no-side; a side walked that does not lead on from the ladybird, not-next,
 * or once she has gone all round, walked-round; a length written before she has, walk-first, or on
 * a side whose length is given, given; a side said by the short ones that the part has not,
 * not-in-part; a move of an operation the scene does not play, op-not-in-scene, a copy let go being
 * of the operation keep; a pick of no piece of the drawing, no-piece; a copy kept of no piece
 * shaded, none-picked, or of the pieces of a copy kept already, kept; a copy let go that the state
 * does not hold, no-copy; bands checked that are no list of one or more, or name one twice,
 * not-a-move, or name what is no band of the scene, no-band; a stick laid where one lies, taken, or
 * on what is no empty place of the scene and no place of its text, no-place; a stick lifted from a
 * place that holds none, no-stick, or put on a place of another number or of a sign, other-number;
 * where a stick goes across, the stick of an equals, equals-stays, and the last one of a symbol,
 * last-stick; two halves joined that are no two cells of the sheet, not-a-move or no-cell, one of
 * them no half, no-half, or joined already, joined; the pencil led to no point of the figure,
 * no-point, to the one it stands at, here, where no line leads from there, no-line, or along a line
 * drawn, drawn, or to any once the figure is whole, whole; a top slid off its side, no-place, or to
 * where it stands, there; a point of a ring joined to none, no-point, or to itself, itself; a number
 * that answers said of a side, an-answer, and one of the sides chosen, a-side; on a picture of angles,
 * a side led on that has nothing ahead, nothing-ahead, or is led on already, led, an angle the scene
 * does not mark, no-corner, one named twice, itself, or along a stretch not drawn yet, not-led, an
 * angle carried from one not known, no-angle, to one that is, or a number written on that, known,
 * and one carried to another not equal to it, not-equal; on a picture of areas, a line drawn where
 * one lies from the start, line-there, or across one where no point is, crosses, and an area passed
 * to no piece, no-piece, from a piece to itself, itself, between two that are known, has-area, or two that
 * are not, no-area, or to one with no base on its line, no-base; on half circles, a bulge, a
 * hollow, a dividing point or a half circle the picture has not, no-bulge, no-hollow, no-dot and
 * no-arc, a bulge moved already, moved, or into a hollow that is filled, filled, or has another
 * radius, other-radius, one taken back that was not moved, not-moved, a point moved to where it
 * stands, there, off the line, no-place, or past another, past-dot, and a length written where one
 * is told, known, or on an odd piece, half-pi; a supposition of another form than the picture
 * takes, not-a-move, or of a side the figure lacks, no-side, of an outer rectangle no path makes,
 * no-outer, or of a stick or a stroke that cannot go so, by the code of its move; and a choice of a
 * thing the box lacks, not-in-box. A piece picked again is let go, and so are the thing chosen and
 * the very bands checked, and the very supposition laid; a stick laid stays, and so do two halves
 * joined and a line drawn.
 */
export function dotsKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read(input: unknown): Read<Scene> {
      const read = readScene(input);
      if (!read.ok) return read;
      const refused = (error: SceneError): Read<Scene> => ({ ok: false, errors: [error] });
      const errors: SceneError[] = [];
      const counted = countedOf(read.scene, limit, workLimit, errors);
      if (counted === undefined) return { ok: false, errors };
      const scene: Scene = { ...read.scene, ...counted };
      const count = countOf(scene);
      // A box of lengths to write, on sides or on half circles, or of short sides, holds what the
      // sides take, not the answer, but where the numbers of the sides are listed: then the answer
      // is another number of it.
      const { sideNumbers } = scene;
      const boxed =
        scene.box.length + scene.sums.length > 0 &&
        !scene.plays.has("write") &&
        !scene.plays.has("arc") &&
        (!scene.plays.has("measure") || sideNumbers !== null);
      if (count !== null && boxed && count > maxNumber) {
        // No box can hold such a count, so the scene is told that, not that its box lacks it.
        return refused({
          path: "/box",
          message: `no box beside a count past ${maxNumber}, the greatest number a box holds`,
        });
      }
      if (count !== null && boxed && !scene.box.includes(count)) {
        return refused({ path: "/box", message: "a box that holds the count" });
      }
      if (count !== null && sideNumbers?.includes(count)) {
        return refused({
          path: "/operations/measure/shorts",
          message: `numbers said of sides alone: ${count} is the answer, which a tap chooses`,
        });
      }
      const unwritable = unwritableOf(scene) ?? unmeasuredOf(scene);
      return unwritable === undefined ? { ok: true, scene } : refused(unwritable);
    },

    start: (scene: Scene): State =>
      stateOf(scene, {
        picked: [],
        kept: [],
        checked: [],
        laid: [],
        layout: scene.digits === null ? [] : given(scene.digits),
        moves: 0,
        walked: [],
        written: scene.plane?.sides.map(() => null) ?? [],
        measured: measuresOf(scene, null),
        pushed: [],
        joined: [],
        drawn: undrawnYet,
        apart: false,
        height: false,
        top: scene.triangle?.tops[0] ?? scene.regions?.slide?.triangle?.tips[0] ?? 0,
        links: [],
        marks: unmarked(scene.angles),
        passed: [],
        turned: turnedOf(scene.rounds, scene.plays, scene.box, {}),
        supposed: null,
        chosen: null,
      }),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play,

    // Each piece in the order of the numbers; the copy of the next figure of the count in order,
    // where the pieces shaded are it; each empty place with no stick laid, in the order of the
    // names' code units; the moves of a text's sticks towards the text to reach; the side that
    // leads on from the ladybird; the length of the next side to write in order, or the short sides
    // of the next one to say; the steps not pushed yet, where the goal is their rectangle; each two
    // halves not joined yet, where the goal is every one joined; the next point of a stroke that
    // draws the rest of the figure, where the goal is one; the next line of one way to join a ring; the
    // next mark on a picture of angles that leads to its goal; on a picture of areas the slide to the
    // place asked, each line that answers, the wrong ones taken off first, and each pass; each
    // bulge into a hollow asked, each point towards an order of the pieces asked, and the next half
    // circle's length; then each thing of the box in its order. No copy is let go, no band is
    // checked, no reading supposed, no sheet drawn apart, no height drawn, no top slid and under
    // any other goal no step pushed and no half joined: each lays what a figure is and brings no
    // state to the goal.
    moves(scene: Scene, state: State): readonly Move[] {
      const laid = laidPlaces(scene, state);
      return [
        ...(scene.plays.has("pick")
          ? scene.drawing.pieces.map((piece): Move => ({ pick: piece.number }))
          : []),
        ...(keepsNext(scene, state) ? [{ keep: {} } as Move] : []),
        ...(scene.plays.has("lay") && scene.sticks !== null
          ? scene.sticks.empty
              .filter((place) => !laid.includes(place))
              .sort(byCodeUnits)
              .map((place): Move => ({ lay: place }))
          : []),
        ...stickMoves(scene, state),
        ...nextWalk(scene, state),
        ...nextWrite(scene, state),
        ...nextMeasured(scene, state),
        ...nextPushes(scene, state),
        ...nextJoins(scene, state),
        ...nextDraws(scene, state),
        ...nextLinks(scene, state),
        ...nextMarks(scene, state),
        ...nextOnRegions(scene, state),
        ...nextTurns(scene, state),
        ...(scene.plays.has("choose")
          ? [...answersOf(scene), ...scene.sums.map((sum) => sum.id)].map(
              (thing): Move => ({ choose: thing }),
            )
          : []),
      ];
    },

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets(scene: Scene, state: State): boolean {
      const { goal } = scene;
      if (goal !== null && "reach" in goal) return sameLayout(layoutAt(scene, state), goal.reach);
      if (goal !== null && "round" in goal) return isRound(scene, walkedOf(scene, state));
      if (goal !== null && "rectangle" in goal) {
        return pushedOf(scene, state).length === ways.length;
      }
      if (scene.ring !== null && goal !== null && linked(scene, state)) return true;
      if (goal !== null && "angles" in goal && scene.angles !== null) {
        if (meetsMark(scene.angles, scene.plays, marksAt(scene, state), goal.angles)) return true;
      }
      if (goal !== null && "regions" in goal && scene.regions !== null) {
        const worked = workedAt(scene, state);
        if (meetsWorked(scene.regions, scene.plays, worked, goal.regions)) return true;
      }
      if (goal !== null && "rounds" in goal && scene.rounds !== null) {
        if (meetsTurned(scene.rounds, turnedAt(scene, state), goal.rounds)) return true;
      }
      if (asksDrawing(goal)) return false;
      if (drawsWhole(scene)) return isWhole(scene.drawing, drawnOf(scene, state));
      if (goal !== null && "pairs" in goal) {
        return joinedOf(scene, state).length === allHalves(scene.squares as Squares).length;
      }
      // The sum two sticks make is met as they lie, however a learner came to it.
      const { mended } = scene;
      if (mended !== null && shifts(scene) && sameLayout(layoutAt(scene, state), mended.layout)) {
        return true;
      }
      const answer = scene.made?.thing ?? countOf(scene);
      if (answer === null) return false;
      return (
        chosenOf(scene, state) === answer ||
        (scene.figures !== null && everyFigure(scene.figures, keptOf(scene, state))) ||
        rowGrown(scene, state) ||
        saysAll(scene, state) ||
        writtenMeets(scene, state)
      );
    },

    asks,
  };
}
