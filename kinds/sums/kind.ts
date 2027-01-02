// The kind sums: a figure of number places — a wall of bricks, a magic triangle or cross of
// circles or a grid of boxes — with the row of options of number cards under it. A tap on a place to fill, then on a card, puts
// the card's number there, fill, or, where the place holds that very number, takes it out, take, a
// move of its own, so that a fill made twice never empties a place; where the box is a pool of
// cards each to use once, a card put into a second place leaves the first. A tap on a card with no place chosen chooses it, choose, the
// guess of a riddle, another card moving the choice and the one chosen letting it go, but on a
// scene that takes no choice, where a state holds fills alone. A fork's
// option supposes a number in a place, suppose, which the next move takes away. Undo is the
// shell's. The goal value asks the number on the "?", the goal fill the figure filled; on a
// column the goal letter asks a letter's digit, number a row's number, met where the row's cells
// hidden hold its digits, and hidden-sum and fillings what the hidden digits add up to and how many
// fillings hold, which no state meets: the task's option answers them, outside the widget. A letter
// of a column is one digit, so a fill or a take of one cell of it is of every one. On a number laid
// from digits the goals largest and smallest are met by the places' digits, value by the "?", and a 0 goes into
// no first place; the sum of equal lines is the task's option too, but the largest or the smallest
// sum a pool's cards make, met by any laying of them that reaches it. In a product in one line,
// whose digits go as a column's, a result of one digit three times is taken apart, take-apart. On a
// target, a dart is thrown into a ring, throw, and an option chosen, choose; its goals ask a
// board's score, the total the darts cannot make, or the board that scores the most or the fewest.
// A picture of its own — digits by their weights, a frame along a row, a tally of sums — plays the
// moves and keeps the state under its name by its own module.
import { isObject } from "../../cores/json.js";
import type { Ask, Kind, Played, Read } from "../../cores/kind.js";
import { columnOf, isLetter } from "./column.js";
import { optionOf, playTarget, targetMoves, targetState } from "./darts.js";
import { numbersGiven } from "./equal.js";
import { type Spot, toFill } from "./figure.js";
import { reachesSum } from "./lineSum.js";
import {
  askAlone,
  graphAlone,
  type Held,
  type Laid,
  meetsAlone,
  movesAlone,
  playAlone,
  startAlone,
} from "./pictures.js";
import { readScene, type Scene } from "./scene.js";

export type { Scene } from "./scene.js";

/** A number supposed in a place, by the place's part. */
export type Supposed = {
  readonly at: string;
  readonly number: number;
};

/**
 * Where the scene has the row of options: the number in each place filled, by its part, in the places'
 * order, so that two orders of the same fills are one JSON; the card chosen, by its number, or
 * null; and the number supposed, only while a supposition stands. On a target: the rings of the
 * darts thrown, by the board's ID, ascending, where the scene throws any; and the option chosen,
 * where it has options. Of a product whose result may be taken apart, whether it is. A scene that
 * plays nothing has the state {}. Of a picture of its own, what it holds, under its name alone.
 */
export type State = {
  readonly filled?: { readonly [place: string]: number };
  readonly darts?: { readonly [board: string]: readonly number[] };
  readonly chosen?: number | null;
  readonly apart?: boolean;
  readonly supposed?: Supposed;
} & Held;

/**
 * A number of the box put into a place, by the place's part; the number a place holds taken out of
 * it, named so that the move alone tells the two taps that make it; a card, or an option of a
 * target, chosen by its number; a number supposed in a place, a fork's option; a product's result
 * taken apart; or a dart thrown into a ring of a board, by its ID, the ring from 1, the centre. Of a
 * picture of its own, its one move, under its name.
 */
export type Move =
  | { readonly fill: { readonly at: string; readonly number: number } }
  | { readonly take: { readonly at: string; readonly number: number } }
  | { readonly choose: number }
  | { readonly suppose: Supposed }
  | { readonly "take-apart": true }
  | { readonly throw: { readonly board: string; readonly ring: number } }
  | Laid;

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** How many cards of a number the box holds. */
const cardsOf = (scene: Scene, number: number): number =>
  scene.box?.filter((card) => card === number).length ?? 0;

/** The places a digit goes into together: each cell of a column's or a product's letter; any other place alone. */
export function togetherWith(scene: Scene, index: number): readonly number[] {
  const holds = (scene.places[index] as Spot).holds;
  if ((scene.column === null && scene.product === null) || !isLetter(holds)) return [index];
  return scene.places.flatMap((spot, i) => (spot.holds === holds ? [i] : []));
}

/** The places a tap's digit goes into together with the place given, each by its part. */
export function placesTogether(scene: Scene, place: string): readonly string[] {
  const index = scene.places.findIndex((spot) => spot.id === place);
  if (index < 0) return [];
  return togetherWith(scene, index).map((i) => (scene.places[i] as Spot).id);
}

/** Whether a number may not stand in a place: a 0 in the first place of a number of digit cards. */
const firstZero = (scene: Scene, index: number, number: number): boolean =>
  scene.number !== null && index === 0 && number === 0;

/**
 * The number in each place a state fills, by the place's index, a letter's digit in each of its
 * cells, the first that holds one its digit; from outside, a 0 first in a number, a place that is none
 * to fill, a number the box lacks, or, in a pool, a number past its cards in the places' order,
 * counts as not filled.
 */
export function filledOf(scene: Scene, state: State): ReadonlyMap<number, number> {
  const value: unknown = isObject(state) ? state.filled : undefined;
  const filled = new Map<number, number>();
  if (!isObject(value)) return filled;
  const spent = new Map<number, number>();
  scene.places.forEach((spot, index) => {
    const number = value[spot.id];
    if (!toFill(spot) || typeof number !== "number" || scene.box?.includes(number) !== true) return;
    if (firstZero(scene, index, number)) return;
    const used = spent.get(number) ?? 0;
    if (scene.once && used >= cardsOf(scene, number)) return;
    spent.set(number, used + 1);
    filled.set(index, number);
  });
  for (const index of [...filled.keys()]) {
    const cells = togetherWith(scene, index);
    const digit = filled.get(cells.find((cell) => filled.has(cell)) as number) as number;
    for (const cell of cells) filled.set(cell, digit);
  }
  return filled;
}

/**
 * The card a state holds chosen; a number the box lacks, in a pool one whose every card is in a
 * place, or any on a scene that takes no choice, counts as none.
 */
export function chosenOf(scene: Scene, state: State): number | null {
  if (!scene.chooses) return null;
  const value: unknown = isObject(state) ? state.chosen : undefined;
  if (typeof value !== "number" || scene.box?.includes(value) !== true) return null;
  return spent(scene, filledOf(scene, state), value) ? null : value;
}

/**
 * Whether every card of the number is in a place other than the one given, in a pool: the card is
 * spent, and the number cannot be chosen or supposed there.
 */
function spent(scene: Scene, filled: ReadonlyMap<number, number>, number: number, at = -1) {
  const elsewhere = [...filled].filter(([index, n]) => index !== at && n === number).length;
  return scene.once && elsewhere >= cardsOf(scene, number);
}

/** Whether a state holds a product's result taken apart. */
export const isApart = (scene: Scene, state: State): boolean =>
  scene.product?.apart === true && isObject(state) && state.apart === true;

/**
 * A state of the scene: the fills in the places' order, the card chosen, whether a product's result
 * is taken apart, the number supposed.
 */
function stateOf(
  scene: Scene,
  filled: ReadonlyMap<number, number>,
  chosen: number | null,
  apart: boolean,
  supposed: Supposed | null = null,
): State {
  if (scene.box === null) return {};
  const fills: Record<string, number> = {};
  scene.places.forEach((spot, index) => {
    const number = filled.get(index);
    if (number !== undefined) fills[spot.id] = number;
  });
  // A fill that spends the card chosen in a pool lets the choice go.
  const kept = chosen !== null && spent(scene, filled, chosen) ? null : chosen;
  return {
    filled: fills,
    chosen: kept,
    ...(scene.product?.apart === true ? { apart } : {}),
    ...(supposed === null ? {} : { supposed }),
  };
}

/**
 * A place and a number as fill, take and suppose name them, by the place's index: a place to fill
 * and a number of the box; or why not.
 */
function placed(
  scene: Scene,
  value: unknown,
): { readonly index: number; readonly number: number } | string {
  if (
    !isObject(value) ||
    Object.keys(value).length !== 2 ||
    typeof value.at !== "string" ||
    typeof value.number !== "number"
  ) {
    return "not-a-move";
  }
  const index = scene.places.findIndex((spot) => spot.id === value.at);
  if (index < 0) return "no-place";
  if (!toFill(scene.places[index] as Spot)) return "given";
  if (scene.box?.includes(value.number) !== true) return "not-in-box";
  return { index, number: value.number };
}

/**
 * The number supposed in a state, by the place's index; from outside, one no move could suppose
 * counts as none.
 */
export function supposedOf(
  scene: Scene,
  state: State,
): { readonly index: number; readonly number: number } | null {
  const value: unknown = isObject(state) ? state.supposed : undefined;
  if (value === undefined || scene.box === null) return null;
  const at = placed(scene, value);
  if (typeof at === "string" || spent(scene, filledOf(scene, state), at.number, at.index)) {
    return null;
  }
  return at;
}

function fill(scene: Scene, state: State, value: unknown): Played<State> {
  const at = placed(scene, value);
  if (typeof at === "string") return refuse(at);
  if (firstZero(scene, at.index, at.number)) return refuse("first-zero");
  const filled = new Map(filledOf(scene, state));
  if (spent(scene, filled, at.number, at.index)) {
    // The card leaves the first place that holds it, as a tap moves a card of a pool.
    const first = [...filled.keys()].find(
      (index) => index !== at.index && filled.get(index) === at.number,
    );
    filled.delete(first as number);
  }
  for (const index of togetherWith(scene, at.index)) filled.set(index, at.number);
  return { ok: true, state: stateOf(scene, filled, chosenOf(scene, state), isApart(scene, state)) };
}

function take(scene: Scene, state: State, value: unknown): Played<State> {
  const at = placed(scene, value);
  if (typeof at === "string") return refuse(at);
  const filled = new Map(filledOf(scene, state));
  if (filled.get(at.index) !== at.number) return refuse("not-there");
  for (const index of togetherWith(scene, at.index)) filled.delete(index);
  return { ok: true, state: stateOf(scene, filled, chosenOf(scene, state), isApart(scene, state)) };
}

/**
 * The number a place shows as put there, by the place's part: what a tap on its card takes out;
 * null where the place is empty or shows a number supposed.
 */
export function heldAt(scene: Scene, state: State, place: string): number | null {
  const index = scene.places.findIndex((spot) => spot.id === place);
  const supposed = supposedOf(scene, state);
  // A letter's cells all show the digit supposed in one.
  if (supposed !== null && togetherWith(scene, supposed.index).includes(index)) return null;
  return filledOf(scene, state).get(index) ?? null;
}

function suppose(scene: Scene, state: State, value: unknown): Played<State> {
  const at = placed(scene, value);
  if (typeof at === "string") return refuse(at);
  const filled = filledOf(scene, state);
  if (spent(scene, filled, at.number, at.index)) return refuse("used");
  const supposed = { at: (scene.places[at.index] as Spot).id, number: at.number };
  const apart = isApart(scene, state);
  return { ok: true, state: stateOf(scene, filled, chosenOf(scene, state), apart, supposed) };
}

function takeApart(scene: Scene, state: State, value: unknown): Played<State> {
  if (value !== true) return refuse("not-a-move");
  if (scene.product?.apart !== true) return refuse("op-not-in-scene");
  if (isApart(scene, state)) return refuse("already-apart");
  return { ok: true, state: stateOf(scene, filledOf(scene, state), chosenOf(scene, state), true) };
}

const moveNames = ["fill", "take", "choose", "suppose", "take-apart", "throw"] as const;

function play(scene: Scene, state: State, played: Move): Played<State> {
  if (scene.alone !== null) return playAlone(scene.alone, state, played);
  const m: unknown = played;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  const named = moveNames.find((name) => Object.hasOwn(m, name));
  if (named === undefined) return refuse("not-a-move");
  if (scene.targets !== null) return playTarget(scene, state, named, played);
  if (scene.box === null || named === "throw") return refuse("op-not-in-scene");
  if (named === "fill") return fill(scene, state, m.fill);
  if (named === "take") return take(scene, state, m.take);
  if (named === "suppose") return suppose(scene, state, m.suppose);
  if (named === "take-apart") return takeApart(scene, state, m["take-apart"]);
  if (!scene.chooses) return refuse("op-not-in-scene");
  if (typeof m.choose !== "number") return refuse("not-a-move");
  if (!scene.box.includes(m.choose)) return refuse("not-in-box");
  const filled = filledOf(scene, state);
  const lets = chosenOf(scene, state) === m.choose;
  if (!lets && spent(scene, filled, m.choose)) return refuse("used");
  const chosen = lets ? null : m.choose;
  return { ok: true, state: stateOf(scene, filled, chosen, isApart(scene, state)) };
}

/** The number of each place that a state meets the goal with, where the goal names its places. */
function laidBy(goal: Scene["goal"]): readonly (readonly [index: number, number: number])[] {
  if (goal === null) return [];
  if ("digits" in goal) return [...goal.digits];
  return goal.asks === "letter" ? goal.cells.map((index) => [index, goal.answer] as const) : [];
}

/**
 * The one fill towards a row's number or a letter's digit, as a child writes them from the ones:
 * the goal's cell nearest the ones that does not hold its digit, with the digit, but the "?", whose
 * every fill the moves list; or towards a number of digit cards, from its first place, or the
 * laying that reaches the largest or the smallest sum, in the order of its steps; none for any other
 * goal, or once every place of it holds its own.
 */
function towards(scene: Scene, filled: ReadonlyMap<number, number>): readonly Move[] {
  const { goal } = scene;
  if (goal?.asks === "line-sum") {
    const open = goal.laying.find(
      ({ at }) => at !== scene.asked && filled.get(at) !== goal.example.get(at),
    );
    if (open === undefined) return [];
    const number = goal.example.get(open.at) as number;
    return [{ fill: { at: (scene.places[open.at] as Spot).id, number } }];
  }
  const digits = laidBy(goal);
  const order = (index: number): number =>
    scene.number === null ? columnOf(scene.places[index] as Spot) : index;
  const next = digits
    .filter(([index, digit]) => index !== scene.asked && filled.get(index) !== digit)
    .sort(([a], [b]) => order(a) - order(b) || a - b)[0];
  if (next === undefined) return [];
  const [index, number] = next;
  return [{ fill: { at: (scene.places[index] as Spot).id, number } }];
}

/** Whether a state meets the scene's goal; never for a scene with none. */
function meets(scene: Scene, state: State): boolean {
  if (scene.alone !== null) return meetsAlone(scene.alone, state);
  const goal = scene.goal;
  if (goal === null) return false;
  // A board the goal names is mapped to the task's option by its label, outside the widget: no
  // state of a target meets it.
  if (
    goal.asks === "most" ||
    goal.asks === "fewest" ||
    goal.asks === "hidden-sum" ||
    goal.asks === "sum" ||
    goal.asks === "fillings"
  ) {
    return false;
  }
  if (goal.asks === "score" || goal.asks === "impossible") {
    return optionOf(scene, state) === goal.answer;
  }
  if (goal.asks === "apart") return isApart(scene, state);
  const filled = filledOf(scene, state);
  if (goal.asks === "line-sum") {
    return reachesSum(goal, new Map([...numbersGiven(scene.places), ...filled]));
  }
  if (goal.asks === "fill") {
    // A carry place with no ten carried holds nothing, as the child writes none, or 0.
    return [...goal.filling].every(
      ([index, number]) =>
        filled.get(index) === number ||
        (number === 0 && scene.places[index]?.carry === true && !filled.has(index)),
    );
  }
  if ("digits" in goal) {
    return [...goal.digits].every(([index, digit]) => filled.get(index) === digit);
  }
  if (goal.asks === "letter") {
    const put = goal.cells.filter((index) => filled.has(index));
    return put.length === 0
      ? chosenOf(scene, state) === goal.answer
      : put.length === goal.cells.length && put.every((index) => filled.get(index) === goal.answer);
  }
  const put = filled.get(goal.at);
  return put === undefined ? chosenOf(scene, state) === goal.answer : put === goal.answer;
}

/**
 * The kind sums with its limits of states and of work. It refuses what is no move, not-a-move; a
 * move on a scene with no box, a choice on a scene that takes none, and a result taken apart where
 * the scene lets none be, op-not-in-scene, and once it is, already-apart; a place
 * the figure lacks, no-place, or one it gives a number, given; a number the box lacks, not-in-box; a
 * number to take out of a place that does not hold it, not-there; and, in a pool, a choice or a
 * supposition of a number whose every card is in another place, used;
 * a 0 into the first place of a number of digit cards, first-zero. On a target, what `playTarget`
 * refuses; on a picture of its own, what its module does, and any move not under its name,
 * op-not-in-scene.
 */
export function sumsKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read: (input: unknown): Read<Scene> => readScene(input),

    start: (scene: Scene): State => {
      if (scene.alone !== null) return startAlone(scene.alone);
      return scene.targets === null
        ? stateOf(scene, new Map(), null, false)
        : targetState(scene, [], null);
    },

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play,

    // The fills of the "?" with each number of the box but the one there, the choice of each
    // number, and, from the start, the supposition on the "?" of each number but the one supposed,
    // a fork's options, and no take, which leads to no goal a fill does not: every fill of every
    // place would make the box's numbers and one more to the power of the places to fill, past the
    // limits on a wall of three rows. A goal's key is read
    // off the scene by the core of constraints, so the graph serves a hint towards the "?" alone,
    // and finds the learner's state after a fork's option. Where a column asks a row's number or a
    // letter's digit, the next cell of the goal but the "?" with its digit, from the ones, so that
    // the graph holds a state that meets it; on a number of digit cards, the next place from the
    // first. On a target, every throw and choice; on a picture of its own, what its module lists.
    moves(scene: Scene, state: State): readonly Move[] {
      if (scene.alone !== null) return movesAlone(scene.alone, state);
      if (scene.targets !== null) return targetMoves(scene, state);
      const numbers = [...new Set(scene.box ?? [])];
      const filled = filledOf(scene, state);
      // In a pool a card in a place is chosen nowhere else; a scene that takes no choice lists none.
      const choices = (scene.chooses ? numbers : [])
        .filter((number) => !spent(scene, filled, number))
        .map((number): Move => ({ choose: number }));
      const asked = scene.asked;
      const parts: Move[] =
        scene.product?.apart === true && !isApart(scene, state) ? [{ "take-apart": true }] : [];
      const steps = [...towards(scene, filled), ...choices, ...parts];
      if (scene.number !== null && asked === null) {
        // A fork plays the first place to fill, a 0 too, from the scene's start.
        const at = scene.places.find(toFill)?.id;
        if (at === undefined) return steps;
        const start = filled.size === 0 && chosenOf(scene, state) === null;
        const now = supposedOf(scene, state)?.number;
        const tried = start ? numbers.filter((n) => n !== now) : [];
        return [...steps, ...tried.map((number): Move => ({ suppose: { at, number } }))];
      }
      if (asked === null) return steps;
      const at = (scene.places[asked] as Spot).id;
      const put = filled.get(asked);
      // A fork plays its options from the scene's start, so only there are they listed: from every
      // state they would make the graph eleven times as large.
      const fresh = filled.size === 0 && chosenOf(scene, state) === null;
      const supposed = supposedOf(scene, state);
      const other = supposed?.index === asked ? supposed.number : undefined;
      const supposing = fresh ? numbers.filter((n) => n !== other) : [];
      return [
        ...numbers.filter((n) => n !== put).map((number): Move => ({ fill: { at, number } })),
        ...steps,
        ...supposing.map((number): Move => ({ suppose: { at, number } })),
      ];
    },

    // A figure's state is its own: every member of it is a goal's, or a move's listed above.
    graphState: (scene: Scene, state: State): State =>
      scene.alone === null ? state : graphAlone(scene.alone, state),

    hasGoal: (scene: Scene) => (scene.alone ?? scene).goal !== null,

    meets,

    asks: (scene: Scene): Ask<State> => {
      if (scene.alone !== null) return askAlone(scene.alone);
      const goal = scene.goal;
      if (goal === null || goal.asks === "apart") return { key: "fewest" };
      if (goal.asks === "most" || goal.asks === "fewest") {
        return { key: "parts", parts: [goal.board], witness: goal.witness };
      }
      return goal.asks === "fill"
        ? { key: "values", values: [...goal.filling.values()], witness: goal.witness }
        : { key: "value", value: goal.answer, witness: goal.witness };
    },
  };
}
