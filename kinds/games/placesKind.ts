// The rules of the kind games on places: a cover of a free square, answered by the opponent in the
// same move; the opponent's own turn; and a square lit with its partner, which plays nothing. The
// state holds who covered which squares, so that a picture of it says all without the way that led
// to it; the order of the covers it leaves out, since two orders that cover alike are one position.

import { gameKey } from "../../cores/games.js";
import { isObject } from "../../cores/json.js";
import { canonicalKey } from "../../cores/key.js";
import type { Ask, Json, Played } from "../../cores/kind.js";
import type { Turn } from "./game.js";
import {
  type By,
  beside,
  bestCover,
  bys,
  type Cover,
  countOf,
  coversMade,
  coversOf,
  firstOf,
  free,
  graphOf,
  type Position,
  partnerOf,
  reaches,
  winning,
  won,
} from "./places.js";
import type { PlacesGoal, PlacesOperation, PlacesScene } from "./placesScene.js";

/** The most right states a proof lists: as many as a lesson's step takes. */
export const maxRight = 64;

/**
 * Where the scene plays covers, the squares each has covered, ascending, and whose turn it is, once
 * nothing is free that of the one who cannot move; where it plays partners, the two squares lit, the
 * one asked of first, or none.
 */
export type PlacesState = {
  readonly child?: readonly number[];
  readonly other?: readonly number[];
  readonly turn?: Turn;
  readonly pair?: readonly number[];
};

/**
 * A square covered; the opponent's own turn; or a square lit with its partner, by half a turn or
 * over a line, as a lesson's fork lights it, or with a square the learner taps, the same two let go.
 */
export type PlacesMove =
  | { readonly cover: number }
  | { readonly answer: 1 }
  | {
      readonly partner:
        | { readonly of: number; readonly by: By }
        | { readonly of: number; readonly to: number };
    };

/** What a state says: who covered what, whose turn it is, and the two squares lit. */
export interface Standing {
  readonly child: readonly number[];
  readonly other: readonly number[];
  readonly turn: Turn;
  readonly pair: readonly number[];
}

const sorted = (squares: readonly number[]): readonly number[] =>
  [...squares].sort((a, b) => a - b);

const by = (covers: readonly Cover[], who: Turn): readonly number[] =>
  sorted(covers.filter((cover) => cover.who === who).map(({ square }) => square));

const start = ({ ground }: PlacesScene): Standing => {
  const covers = coversOf(ground);
  return { child: by(covers, "child"), other: by(covers, "other"), turn: ground.starts, pair: [] };
};

export const positionIn = ({ child, other, turn }: Standing): Position => ({
  covered: sorted([...child, ...other]),
  turn,
});

const isSquares = (value: unknown, most: number): value is readonly number[] =>
  Array.isArray(value) &&
  value.every((n, i) => Number.isInteger(n) && n >= 1 && n <= most && value.indexOf(n) === i);

// The squares a state names for each of the two, where the game may come to them: the scene's own
// among them, and as many more for each as the turns give.
function gameIn(scene: PlacesScene, state: PlacesState): Omit<Standing, "pair"> | undefined {
  const { child, other, turn } = state;
  const count = countOf(scene.ground.places);
  if (!isSquares(child, count) || !isSquares(other, count)) return undefined;
  if (turn !== "child" && turn !== "other") return undefined;
  const from = start(scene);
  const [mine, theirs] = [child.length - from.child.length, other.length - from.other.length];
  const held =
    from.child.every((n) => child.includes(n)) && from.other.every((n) => other.includes(n));
  const first = scene.ground.starts === "child" ? 1 : -1;
  if (!held || mine - theirs !== (turn === scene.ground.starts ? 0 : first)) return undefined;
  const covered = sorted([...child, ...other]);
  if (new Set(covered).size !== covered.length || !reaches(scene.ground, { covered, turn })) {
    return undefined;
  }
  return { child: sorted(child), other: sorted(other), turn };
}

/** What a state says, the start for what it does not; from outside, what no game reaches is the start. */
export function standingOf(scene: PlacesScene, state: PlacesState): Standing {
  const from = start(scene);
  if (!isObject(state)) return from;
  const game = scene.plays.has("cover") ? gameIn(scene, state) : undefined;
  const { pair } = state;
  const lit =
    scene.plays.has("partner") &&
    isSquares(pair, countOf(scene.ground.places)) &&
    pair.length === 2;
  return { ...from, ...game, pair: lit ? pair : [] };
}

/** A state of the scene: a member for what it plays, so that one position is one JSON. */
const stateOf = ({ plays }: PlacesScene, { child, other, turn, pair }: Standing): PlacesState => ({
  ...(plays.has("cover") ? { child, other, turn } : {}),
  ...(plays.has("partner") ? { pair } : {}),
});

export const placesStart = (scene: PlacesScene): PlacesState => stateOf(scene, start(scene));

/** What stands after covers, the partners let go. */
function after({ child, other, turn }: Standing, covers: readonly Cover[]): Standing {
  const last = covers.at(-1);
  return {
    child: sorted([...child, ...by(covers, "child")]),
    other: sorted([...other, ...by(covers, "other")]),
    turn: last === undefined ? turn : last.who === "child" ? "other" : "child",
    pair: [],
  };
}

/** The covers a move makes, one after another; none for partners lit. */
export function placesCovers(
  scene: PlacesScene,
  state: PlacesState,
  move: PlacesMove,
): readonly Cover[] {
  return "partner" in move
    ? []
    : coversMade(scene.ground, positionIn(standingOf(scene, state)), move);
}

const refuse = (reason: string): Played<PlacesState> => ({ ok: false, reason });

/** Why the rules take no cover of a square; none where they take it. */
function stopped({ ground }: PlacesScene, { covered, turn }: Position, square: unknown) {
  const { places } = ground;
  if (!Number.isInteger(square)) return "not-a-move";
  const n = square as number;
  if (free(places, covered).length === 0) return "over";
  if (turn === "other") return "other-turn";
  if (n < 1 || n > countOf(places)) return "no-square";
  if (covered.includes(n)) return "covered";
  return covered.some((c) => beside(places, c, n)) ? "beside" : undefined;
}

/** The partner a move names of a square, or why it names none. */
function lit({ ground }: PlacesScene, value: unknown): readonly [number, number] | string {
  if (!isObject(value) || Object.keys(value).length !== 2 || !Number.isInteger(value.of)) {
    return "not-a-move";
  }
  const count = countOf(ground.places);
  const isSquare = (n: number) => n >= 1 && n <= count;
  const of = value.of as number;
  if (value.by !== undefined) {
    if (!(bys as readonly unknown[]).includes(value.by)) return "not-a-move";
    if (!isSquare(of)) return "no-square";
    const to = partnerOf(ground.places, of, value.by as By);
    return to === null ? "no-partner" : [of, to];
  }
  if (!Number.isInteger(value.to)) return "not-a-move";
  const to = value.to as number;
  if (!isSquare(of) || !isSquare(to)) return "no-square";
  return of === to ? "no-partner" : [of, to];
}

export function playPlaces(
  scene: PlacesScene,
  state: PlacesState,
  played: PlacesMove,
): Played<PlacesState> {
  const move: unknown = played;
  const named = isObject(move) ? Object.keys(move) : [];
  const [name] = named;
  if (!isObject(move) || named.length !== 1) return refuse("not-a-move");
  const now = standingOf(scene, state);
  if (name === "partner") {
    if (!scene.plays.has("partner")) return refuse("op-not-in-scene");
    const pair = lit(scene, move.partner);
    if (typeof pair === "string") return refuse(pair);
    const gone = "to" in (move.partner as object) && String(pair) === String(now.pair);
    return { ok: true, state: stateOf(scene, { ...now, pair: gone ? [] : pair }) };
  }
  if (name !== "cover" && name !== "answer") return refuse("not-a-move");
  if (!scene.plays.has("cover" satisfies PlacesOperation)) return refuse("op-not-in-scene");
  const position = positionIn(now);
  if (name === "answer") {
    if (move.answer !== 1) return refuse("not-a-move");
    if (free(scene.ground.places, position.covered).length === 0) return refuse("over");
    if (position.turn === "child") return refuse("your-turn");
  } else {
    const why = stopped(scene, position, move.cover);
    if (why !== undefined) return refuse(why);
  }
  const covers = coversMade(
    scene.ground,
    position,
    played as Exclude<PlacesMove, { partner: unknown }>,
  );
  return { ok: true, state: stateOf(scene, after(now, covers)) };
}

/** Whether the two squares lit are those the goal asks, in either order. */
const isPair = ({ of, to }: PlacesGoal & { asks: "partner" }, pair: readonly number[]): boolean =>
  pair.length === 2 && pair.includes(of) && pair.includes(to);

/**
 * The moves the search tries: each free square or the opponent's turn; toward a partner the one tap
 * that lights it. Partners a fork lights are a lesson's, not among them.
 */
export function placesMoves(scene: PlacesScene, state: PlacesState): readonly PlacesMove[] {
  const { goal, ground, plays } = scene;
  const now = standingOf(scene, state);
  if (goal?.asks === "partner") {
    return isPair(goal, now.pair) ? [] : [{ partner: { of: goal.of, to: goal.to } }];
  }
  if (!plays.has("cover")) return [];
  const open = free(ground.places, positionIn(now).covered);
  if (now.turn === "other") return open.length > 0 ? [{ answer: 1 }] : [];
  return open.map((cover) => ({ cover }));
}

/** The goal reads the game or the two squares lit, never both, so the other is set back. */
export function placesGraphState(scene: PlacesScene, state: PlacesState): PlacesState {
  if (scene.goal === null) return state;
  const now = standingOf(scene, state);
  return stateOf(
    scene,
    scene.goal.asks === "partner" ? { ...start(scene), pair: now.pair } : { ...now, pair: [] },
  );
}

export function placesMeet(scene: PlacesScene, state: PlacesState): boolean {
  const { goal, ground } = scene;
  if (goal === null) return false;
  const now = standingOf(scene, state);
  if (goal.asks === "partner") return isPair(goal, now.pair);
  if (goal.asks === "win") return won(ground.places, positionIn(now));
  const from = start(scene);
  const own = now.child.filter((n) => !from.child.includes(n));
  return own.length === 1 && goal.squares.includes(own[0] as number);
}

/** The state a cover leads to from the start, the opponent's answer in it. */
const covering = (scene: PlacesScene, square: number): Standing => {
  const from = start(scene);
  return after(from, coversMade(scene.ground, positionIn(from), { cover: square }));
};

/** For each free square that is not sure to win, the opponent's cover that beats it. */
function beaten(scene: PlacesScene, sure: readonly number[]): { readonly [square: string]: Json } {
  const { ground } = scene;
  const at = firstOf(ground);
  return Object.fromEntries(
    free(ground.places, at.covered)
      .filter((n) => !sure.includes(n))
      .map((n) => [String(n), coversMade(ground, at, { cover: n }).at(-1)?.square ?? null]),
  );
}

/** Every state in which the learner has won, whatever they cover on the way, in the order found. */
function wins(scene: PlacesScene): readonly PlacesState[] {
  const found = new Map<string, Standing>();
  const first = start(scene);
  const todo: Standing[] = [first];
  const seen = new Set([canonicalKey(stateOf(scene, first))]);
  for (let now = todo.shift(); now !== undefined; now = todo.shift()) {
    const at = positionIn(now);
    for (const move of placesMoves(scene, stateOf(scene, now))) {
      const next = after(
        now,
        coversMade(scene.ground, at, move as Exclude<PlacesMove, { partner: unknown }>),
      );
      const key = canonicalKey(stateOf(scene, next));
      if (seen.has(key)) continue;
      seen.add(key);
      todo.push(next);
      if (won(scene.ground.places, positionIn(next))) found.set(key, next);
    }
  }
  return [...found.values()].map((each) => stateOf(scene, each));
}

/** What a proof says of the right states: how many, and each, where a lesson's step may list them. */
const right = (states: readonly PlacesState[]): { readonly [member: string]: Json } => ({
  ways: states.length,
  ...(states.length <= maxRight ? { right: states } : {}),
});

/**
 * What the goal asks: the square, or the squares, sure to win, with what beats each other one; the
 * partner, and whether it touches; or how many covers of the learner's win against the best
 * answers, `unreachable` where the opponent can always win. Each names the states that meet it.
 */
export function placesAsk(scene: PlacesScene): Ask<PlacesState> {
  const { goal, ground } = scene;
  if (goal === null) return { key: "fewest" };
  if (goal.asks === "partner") {
    const { of, by: rule, to } = goal;
    const state = stateOf(scene, { ...start(scene), pair: [of, to] });
    const witness = { by: rule, touch: beside(ground.places, of, to), ...right([state]) };
    return { key: "value", value: to, witness };
  }
  if (goal.asks === "win") {
    const at = firstOf(ground);
    const covers = winning(ground, at);
    if (covers === null) {
      // The end of a line there is not is asked for by nobody.
      return { key: "game", game: gameKey(graphOf(ground), () => placesStart(scene)) };
    }
    const line = covers.map(({ who, square }) => ({ [who]: square }));
    const value = covers.filter(({ who }) => who === "child").length;
    return { key: "value", value, witness: { line, ...right(wins(scene)) } };
  }
  const states = goal.squares.map((square) => stateOf(scene, covering(scene, square)));
  const witness = { beaten: beaten(scene, goal.squares), ...right(states) };
  return goal.asks === "first"
    ? { key: "value", value: goal.squares[0] as number, witness }
    : { key: "values", values: goal.squares, witness };
}

/** The learner's cover, or the opponent's turn, that is best at a state; none where nothing is sure. */
export function nextPlace(scene: PlacesScene, state: PlacesState): PlacesMove | undefined {
  const at = positionIn(standingOf(scene, state));
  if (free(scene.ground.places, at.covered).length === 0) return undefined;
  if (at.turn === "other") return { answer: 1 };
  const cover = bestCover(scene.ground, at);
  return cover === null ? undefined : { cover };
}
