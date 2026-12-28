// The kind games: a game of two in which the opponent answers every move of the learner's at once
// with its best. A learner takes so many from the heap, or from one of two, or moves the counter so
// many cells on, and the state is already the one after the answer, so that one move leads to one state and a lesson's
// step can expect it. A learner marks numbers of the table, or cells of the strip, bad or lets the
// mark go. A lesson's fork supposes a first take: it plays the take, the answer and the reply that
// keeps the win, where there is one. What each took is no part of the state: the drawing writes it
// from the moves made. Undo is the shell's.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read } from "../../cores/kind.js";
import {
  after,
  bestTake,
  countOf,
  heapOf,
  type Left,
  leftIn,
  othersTurn,
  type Ply,
  type Position,
  round,
  supposed,
  sureTakes,
  type Take,
  takesFrom,
  total,
  winKey,
  without,
  won,
} from "./game.js";
import {
  across,
  badAt,
  leftAtFirst,
  marked,
  type Operation,
  playsGame,
  readScene,
  type Scene,
  startOf,
} from "./scene.js";

export type { Scene } from "./scene.js";

/**
 * Where the scene plays the game, how many are left, of two heaps in each, or on a strip the cell the
 * counter stands on, and whose turn it is — once the game is over, the turn of the one who did not make the last move —;
 * where it plays mark, the numbers or cells marked bad, ascending.
 */
export type State = {
  readonly left?: Left;
  readonly at?: number;
  readonly turn?: Position["turn"];
  readonly bad?: readonly number[];
};

/**
 * So many taken, of two heaps from the one named, or cells moved; the opponent's take where the turn is its own; a number marked bad,
 * the one marked let go; or a first take supposed.
 */
export type Move =
  | { readonly take: Take }
  | { readonly answer: 1 }
  | { readonly mark: number }
  | { readonly suppose: Take };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** How many are left at a state and whose turn it is; from outside, what no game reaches is the start. */
export function positionOf(scene: Scene, state: State): Position {
  const start = startOf(scene);
  if (!isObject(state)) return start;
  const { turn } = state;
  if (turn !== "child" && turn !== "other") return start;
  const shown: unknown = scene.board.of === "strip" ? state.at : state.left;
  if (scene.board.of === "heaps") {
    const [one, two, ...more]: readonly unknown[] = Array.isArray(shown) ? shown : [];
    const { counts } = scene.board;
    const reads = isLeft(one, counts[0]) && isLeft(two, counts[1]) && more.length === 0;
    return reads ? { left: [one, two], turn } : start;
  }
  if (typeof shown !== "number") return start;
  const left = across(scene.board, shown);
  return isLeft(left, total(start.left)) ? { left, turn } : start;
}

const isLeft = (n: unknown, most: number): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= most;

/** The numbers a state holds marked bad, ascending; one that no tap marks counts as none marked. */
export function badOf(scene: Scene, state: State): readonly number[] {
  const bad: unknown = isObject(state) ? state.bad : undefined;
  if (!scene.plays.has("mark") || !Array.isArray(bad)) return [];
  const known = marked(scene.board).filter((n) => bad.includes(n));
  return known.length === bad.length ? known : [];
}

/** A state of the scene: a member for what it plays, so that one position is one JSON. */
function stateOf(scene: Scene, { left, turn }: Position, bad: readonly number[]): State {
  const { board } = scene;
  const game = board.of === "strip" ? { at: across(board, total(left)), turn } : { left, turn };
  return { ...(playsGame(scene) ? game : {}), ...(scene.plays.has("mark") ? { bad } : {}) };
}

/** Every take a move makes from a position, one after another; none for a mark. */
export function pliesOf(scene: Scene, { left }: Position, move: Move): readonly Ply[] {
  if ("take" in move) return round(scene.rule, left, move.take);
  if ("answer" in move) return othersTurn(scene.rule, left);
  return "suppose" in move ? supposed(scene.rule, left, move.suppose) : [];
}

function mark(scene: Scene, state: State, n: unknown): Played<State> {
  if (!scene.plays.has("mark")) return refuse("op-not-in-scene");
  if (typeof n !== "number") return refuse("not-a-move");
  if (!marked(scene.board).includes(n)) return refuse("no-number");
  const had = badOf(scene, state);
  const bad = had.includes(n) ? had.filter((m) => m !== n) : [...had, n].sort((a, b) => a - b);
  return { ok: true, state: stateOf(scene, positionOf(scene, state), bad) };
}

/** Whether a value is a take in form: a number, or beside two heaps one with its heap. */
function isTake({ board }: Scene, value: unknown): value is Take {
  if (board.of !== "heaps") return Number.isInteger(value);
  if (!isObject(value) || Object.keys(value).length !== 2) return false;
  return Number.isInteger(value.heap) && Number.isInteger(value.count);
}

/** Why the rules take no such take from a position; none where they take it. */
function stopped(scene: Scene, { left, turn }: Position, take: unknown): string | undefined {
  if (!isTake(scene, take)) return "not-a-move";
  if (total(left) === 0) return "over";
  if (turn === "other") return "other-turn";
  if (!([1, 2] as readonly number[]).includes(heapOf(take))) return "no-heap";
  const count = countOf(take);
  const { take: named } = scene.rule;
  if (named === "any" ? count < 1 : !named.includes(count)) return "not-allowed";
  return count > leftIn(left, heapOf(take)) ? "not-enough" : undefined;
}

function play(scene: Scene, state: State, played: Move): Played<State> {
  const move: unknown = played;
  const named = isObject(move) ? Object.keys(move) : [];
  const name = named[0];
  if (!isObject(move) || named.length !== 1) return refuse("not-a-move");
  if (name === "mark") return mark(scene, state, move.mark);
  const position = positionOf(scene, state);
  if (name === "answer") {
    if (move.answer !== 1) return refuse("not-a-move");
    if (!scene.plays.has("take")) return refuse("op-not-in-scene");
    if (total(position.left) === 0) return refuse("over");
    if (position.turn === "child") return refuse("your-turn");
  } else {
    if (name !== "take" && name !== "suppose") return refuse("not-a-move");
    if (!scene.plays.has(name satisfies Operation)) return refuse("op-not-in-scene");
    const why = stopped(scene, position, move[name]);
    if (why !== undefined) return refuse(why);
  }
  const last = pliesOf(scene, position, played).at(-1) as Ply;
  return { ok: true, state: stateOf(scene, after(last), badOf(scene, state)) };
}

/**
 * The next mark towards the goal's bad numbers: a wrong one let go, then the smallest not marked.
 * Wrong is a number that is not bad, wherever it lies, and for the one number to give any other.
 */
export function nextMark(scene: Scene, state: State): number | undefined {
  if (scene.goal?.asks !== "bad" && scene.goal?.asks !== "give") return undefined;
  const { asks, bad } = scene.goal;
  const held = badOf(scene, state);
  const right = (n: number) => bad.includes(n) || (asks === "bad" && badAt(scene, n));
  return held.find((n) => !right(n)) ?? bad.find((n) => !held.includes(n));
}

function moves(scene: Scene, state: State): readonly Move[] {
  const asks = scene.goal?.asks;
  if (asks === "bad" || asks === "give") {
    const n = nextMark(scene, state);
    return n === undefined ? [] : [{ mark: n }];
  }
  const { left, turn } = positionOf(scene, state);
  const takes: Move[] =
    turn === "other" ? [{ answer: 1 }] : takesFrom(scene.rule, left).map((take) => ({ take }));
  const free = scene.goal === null && scene.plays.has("mark") ? marked(scene.board) : [];
  return [
    ...(scene.plays.has("take") && total(left) > 0 ? takes : []),
    ...free.map((n): Move => ({ mark: n })),
  ];
}

function meets(scene: Scene, state: State): boolean {
  const { goal, rule } = scene;
  if (goal === null) return false;
  if (goal.asks === "win") return won(rule, positionOf(scene, state));
  if (goal.asks === "first") {
    // After the one take sure to win and its answer the learner stands at a number that is not bad,
    // which no other first take leads to, as the answer to any other leaves a bad one, and every later
    // take leaves fewer.
    const end = after(round(rule, leftAtFirst(scene.board), goal.take).at(-1) as Ply);
    const { left, turn } = positionOf(scene, state);
    return String(left) === String(end.left) && turn === end.turn;
  }
  return nextMark(scene, state) === undefined;
}

/** For each number that is not bad, the smallest take that leaves a bad one: why each is as it is. */
function whyEach(scene: Scene, of: readonly number[]): { readonly [number: string]: Json } {
  const found = of.flatMap((n) => {
    const [take] = sureTakes(scene.rule, across(scene.board, n));
    return take === undefined ? [] : [[String(n), countOf(take)] as const];
  });
  return Object.fromEntries(found);
}

function asks(scene: Scene): Ask<State> {
  const { goal, rule, board } = scene;
  if (goal === null) return { key: "fewest" };
  if (goal.asks === "win") {
    const end = (position: Position) => stateOf(scene, position, []);
    return { key: "game", game: winKey(rule, startOf(scene), end) };
  }
  if (goal.asks === "first") {
    const rest = without(leftAtFirst(board), goal.take);
    const witness: { readonly [member: string]: Json } =
      typeof goal.take === "number"
        ? { leaves: across(board, total(rest)) }
        : { heap: goal.take.heap, leaves: rest };
    return { key: "value", value: countOf(goal.take), witness };
  }
  const witness = { takes: whyEach(scene, goal.of) };
  if (goal.asks === "bad") return { key: "values", values: goal.bad, witness };
  return { key: "value", value: goal.bad[0] as number, witness };
}

/** The learner's take, or the opponent's turn, that is best at a position; none where nothing is sure. */
export function nextMove(scene: Scene, { left, turn }: Position): Move | undefined {
  if (total(left) === 0) return undefined;
  if (turn === "other") return { answer: 1 };
  const take = bestTake(scene.rule, left);
  return take === null ? undefined : { take };
}

/**
 * The kind games with its limits of states and of work. It refuses what is no move, not-a-move; a
 * move the scene does not play, op-not-in-scene; a take or a turn once nothing is left, over; a take
 * where the opponent moves, other-turn, and its turn where the learner does, your-turn; a heap that
 * is neither of the two, no-heap; a number the rule does not take, not-allowed; more than are left,
 * not-enough; a mark on a number the scene does not lay or that ends the game, no-number.
 */
export function gamesKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,
    read: (input: unknown): Read<Scene> => readScene(input),
    start: (scene: Scene): State => stateOf(scene, startOf(scene), []),
    // The opponent answers by the game, never at random, so the kind reads nothing of the version or
    // the seed.
    play,
    // A supposition is a lesson's, not among them: it plays more than one take at once. Toward bad
    // numbers one mark alone, the next, since the subsets of a table would pass any limit.
    moves,
    // The goal reads the game or the marks, never both, so the other is set back.
    graphState(scene: Scene, state: State): State {
      if (scene.goal === null) return state;
      return scene.goal.asks === "win" || scene.goal.asks === "first"
        ? stateOf(scene, positionOf(scene, state), [])
        : stateOf(scene, startOf(scene), badOf(scene, state));
    },
    hasGoal: (scene: Scene) => scene.goal !== null,
    meets,
    asks,
  };
}
