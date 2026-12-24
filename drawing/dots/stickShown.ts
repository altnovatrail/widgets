// The solver's showings of sticks and of digits on the panel of dots, worked out with no DOM: the
// sticks that lie as a side of two whole squares; the squares the goal counts, from its witness;
// the move that makes the answer — of a goal of one stick moved from its witness, of a text to
// reach from the solver's best path at the state now —; and the answer of any goal of sticks or
// digits — the row continued on its room, the squares, the move, and the thing framed in the row of
// options; and the answer of a plane figure, the lengths its picture does not give on their sides,
// or a staircase's steps pushed; and the answer of a figure on squared paper, its squares counted, the
// halves two by two. A showing that would lay nothing is refused with its reason, never
// laid empty: a reach past the limit of work has no graph, and the solver says so.
import type { Move, Scene, State } from "../../kinds/dots/kind.js";
import { layoutAt, lyingAt } from "../../kinds/dots/kind.js";
import { pushes, ways } from "../../kinds/dots/plane.js";
import {
  grownRow,
  inOrder,
  type Place,
  placeName,
  placeOf,
  type Square,
} from "../../kinds/dots/sticks.js";
import type { Solved } from "../../shell/widget.js";
import { answerShown, NOTHING, type Showing } from "./shown.js";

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
 * The move that makes the answer on a text: of one stick moved, the one the witness gives, read off
 * the text as the scene gives it, while its stick still lies where it was and its place is empty;
 * of a text to reach, every move of the solver's best path from the state now. Refused where the
 * scene has no goal, `no-goal`; no text, `no-text`; a goal no move meets, a count, or no move
 * left — the witness's stick moved since, the sticks reading as the text already, or no move making
 * it —, `no-move`; and where the solver has no graph, `no-graph`: a reach past the limit of work,
 * or a state off the graph's ways to the text.
 */
export function moveShown(scene: Scene, state: State, solver: Solver): Showing | string {
  const { goal, made } = scene;
  if (goal === null) return "no-goal";
  if (scene.digits === null) return "no-text";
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
  if ("reach" in goal) return moveShown(scene, state, solver);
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
 * The answer of a plane figure or of a sheet's perimeter. Of a perimeter, each length told of a side
 * the picture leaves blank, on its side, or, of a staircase whose steps' lengths are not told, its
 * steps pushed out to its long and tall sides; of a side's length, that length on its side; of the
 * rectangle of the steps, the steps pushed. The length asked is framed too where the row of options
 * holds it and a tap on it chooses it, never on a scene that writes lengths, whose numbers go on the
 * sides. Refused, `no-answer`, where nothing would be laid: a figure whose every length is given, or
 * a sheet, with no such box, and the walk all round, which each tap shows.
 */
function lengthsAnswer(scene: Scene): Showing | string {
  const { goal, lengths, plane } = scene;
  const value = lengths?.value ?? -1;
  const framed = scene.box.includes(value) && !scene.plays.has("write") ? value : null;
  const asked = goal !== null && "sideLength" in goal ? plane?.asked : undefined;
  const open = (plane?.sides ?? []).filter(
    (side) => typeof side.length !== "number" && (asked === undefined || side.number === asked),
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
    pushes(plane) &&
    ("rectangle" in goal ||
      ("perimeter" in goal && open.some((side) => told(side.number) === null)));
  const pushed = steps ? ways : [];
  return framed === null && shown.length === 0 && pushed.length === 0
    ? "no-answer"
    : { ...NOTHING, framed, lengths: pushed.length > 0 ? [] : shown, pushed };
}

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
 * The answer of any scene: of sticks or digits their own, of lengths theirs, of squared paper its
 * count, else of a drawing or of bands.
 */
export function answerOf(scene: Scene, state: State, solver: Solver): Showing | string {
  if (scene.sticks !== null || scene.digits !== null) return sticksAnswer(scene, state, solver);
  const { goal, plane, lengths } = scene;
  if (goal !== null && scene.squares !== null) return squaresAnswer(scene);
  return goal !== null && (plane !== null || lengths !== null)
    ? lengthsAnswer(scene)
    : answerShown(scene);
}
