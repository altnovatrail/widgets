// The game of a scene against its opponent, on the core of games: so many left, whose turn it is,
// and the numbers one may take at a time, from one heap or, of two heaps, from one of them. A number
// left or taken stands alone where there is one heap, and names its heap where there are two, as the
// state and the moves write them. Every move of the child is answered within it — a take by
// the opponent's take, or by none where the game is over; the opponent's own turn, at the scene's
// start or after a supposition, by its take. The goal is the child's win, so the opponent's answer
// is the one that keeps the win away, or the longest away where it cannot; of answers as good, the
// one that ends the game at once, else the smallest, of two heaps the first's. A number is bad where
// whoever finds it cannot be sure to win.
import {
  type Game,
  type GameGraph,
  type GameNode,
  gameGraph,
  gameKey,
  gameLimits,
  line,
  reply,
} from "../../cores/games.js";
import type { GameKey } from "../../cores/kind.js";

/**
 * The numbers one may take at a time, ascending, 1 among them, or any number, from one of two heaps
 * alone; and what the last one brings.
 */
export interface Rule {
  readonly take: readonly number[] | "any";
  readonly last: "wins" | "loses";
}

/** How many are left: of one heap a number, of two one for each. */
export type Left = number | readonly [number, number];

/** Which of two heaps, from the first. */
export type Heap = 1 | 2;

/** What one takes: so many, of two heaps from one of them. */
export type Take = number | { readonly heap: Heap; readonly count: number };

/** How many are left in all, and in one of the heaps. */
export const total = (left: Left): number => (typeof left === "number" ? left : left[0] + left[1]);
export const leftIn = (left: Left, heap: Heap): number =>
  typeof left === "number" ? left : left[heap === 1 ? 0 : 1];

/** How many a take is, and the heap it is from, the first where there is one. */
export const countOf = (take: Take): number => (typeof take === "number" ? take : take.count);
export const heapOf = (take: Take): Heap => (typeof take === "number" ? 1 : take.heap);

/** What a take leaves. */
export function without(left: Left, take: Take): Left {
  const count = countOf(take);
  if (typeof left === "number") return left - count;
  return heapOf(take) === 1 ? [left[0] - count, left[1]] : [left[0], left[1] - count];
}

const counts = ({ take }: Rule, of: number): readonly number[] =>
  take === "any" ? Array.from({ length: of }, (_, i) => i + 1) : take.filter((n) => n <= of);

/** Every take the rule lets one make, the fewest first, of as many the first heap's. */
export function takesFrom(rule: Rule, left: Left): readonly Take[] {
  if (typeof left === "number") return counts(rule, left);
  return ([1, 2] as const)
    .flatMap((heap) => counts(rule, leftIn(left, heap)).map((count) => ({ heap, count })))
    .sort((a, b) => a.count - b.count || a.heap - b.heap);
}

/** Who moves: the child or the opponent. */
export const turns = ["child", "other"] as const;
export type Turn = (typeof turns)[number];

/** How many are left and whose turn it is; once none is left, the turn of the one who did not take the last. */
export type Position = { readonly left: Left; readonly turn: Turn };

/** One take: whose, how many, and how many it leaves. */
export interface Ply {
  readonly who: Turn;
  readonly take: Take;
  readonly left: Left;
}

/** The child's take, or word that the opponent, whose turn it is, takes. */
type Played = { readonly take: Take } | { readonly answer: 1 };

const answer: Played = { answer: 1 };

/** Whether the child has won: the last one is taken, and by the one whom the rule makes win. */
export const won = (rule: Rule, { left, turn }: Position): boolean =>
  total(left) === 0 && (turn === "other") === (rule.last === "wins");

// The opponent's takes from a number, the one that ends the game to its own good first, then ascending.
function takes(rule: Rule, left: Left): readonly Take[] {
  const all = takesFrom(rule, left);
  const ends = (take: Take) => countOf(take) === total(left) && rule.last === "wins";
  return [...all.filter(ends), ...all.filter((take) => !ends(take))];
}

const answers = (rule: Rule, left: Left) =>
  takes(rule, left).map((take): { answer: Take; state: Position } => ({
    answer: take,
    state: { left: without(left, take), turn: "child" },
  }));

const gameOf = (rule: Rule): Game<Position, Played> => ({
  moves: ({ left, turn }) => {
    if (total(left) === 0) return [];
    return turn === "other" ? [answer] : takesFrom(rule, left).map((take) => ({ take }));
  },
  answers: ({ left }, move) => {
    if ("answer" in move) return answers(rule, left);
    const rest = without(left, move.take);
    return total(rest) === 0
      ? [{ answer: null, state: { left: rest, turn: "other" } }]
      : answers(rule, rest);
  },
  meets: (position) => won(rule, position),
});

// The graphs of a scene's rule by the position each is laid from, each laid once.
const graphs = new WeakMap<Rule, Map<string, GameGraph<Position, Played>>>();

/**
 * The game's graph from a position: a position a number left, so a game of 36 has some 70 states, and
 * one of two heaps of 20 some 880.
 */
function graphFrom(rule: Rule, from: Position): GameGraph<Position, Played> {
  const laid = graphs.get(rule) ?? new Map<string, GameGraph<Position, Played>>();
  graphs.set(rule, laid);
  const at = keyOf(from);
  const known = laid.get(at);
  if (known !== undefined) return known;
  const result = gameGraph(gameOf(rule), { left: from.left, turn: from.turn }, gameLimits);
  // Every game the scene's limits take has a state for each number left and each turn alone.
  if (!result.ok) throw new Error(`a game of ${at} passes the limit of ${result.passes}`);
  laid.set(at, result.graph);
  return result.graph;
}

const keyOf = ({ turn, left }: Position): string => `${turn} ${String(left)}`;

/**
 * A graph that holds a position: one laid already, since what is best from a position hangs on
 * nothing before it, else the one from it. So a game played on from its start lays one graph.
 */
function graphWith(rule: Rule, from: Position): GameGraph<Position, Played> {
  for (const graph of graphs.get(rule)?.values() ?? []) {
    if (graph.at(from) !== undefined) return graph;
  }
  return graphFrom(rule, from);
}

const startOf = (rule: Rule, from: Position) =>
  graphWith(rule, from).at(from) as GameNode<Position, Played>;

/** Whether a number is bad: the child who finds it cannot be sure to win, whatever they take. */
export const isBad = (rule: Rule, left: Left): boolean =>
  startOf(rule, { left, turn: "child" }).value === "unreachable";

/** The child's takes from a number that are sure to win, ascending; none from a bad one. */
export function sureTakes(rule: Rule, left: Left): readonly Take[] {
  const graph = graphWith(rule, { left, turn: "child" });
  const sure = (to: number) => graph.nodes[to]?.value !== "unreachable";
  return startOf(rule, { left, turn: "child" }).next.flatMap(({ move, answers: all }) =>
    "take" in move && all.every(({ to }) => sure(to)) ? [move.take] : [],
  );
}

/** The child's best take from a number, on the shortest line to a win; none from a bad one. */
export function bestTake(rule: Rule, left: Left): Take | null {
  const { best, next } = startOf(rule, { left, turn: "child" });
  const move = best === null ? undefined : next[best]?.move;
  return move !== undefined && "take" in move ? move.take : null;
}

/** The opponent's take from a number, its turn to move: its best answer. */
function answered(rule: Rule, left: Left, taken: Played, from: Position): readonly Ply[] {
  const found = reply(graphWith(rule, from), from, taken);
  if (found === undefined || found.answer === null) return [];
  const take = found.answer as Take;
  return [{ who: "other", take, left: without(left, take) }];
}

/** The takes of the opponent's own turn from a number: its one take. */
export const othersTurn = (rule: Rule, left: Left): readonly Ply[] =>
  answered(rule, left, answer, { left, turn: "other" });

/** The takes of a round from a number: the child's, and the opponent's answer where one is left. */
export function round(rule: Rule, left: Left, take: Take): readonly Ply[] {
  const rest = without(left, take);
  return [
    { who: "child", take, left: rest },
    ...answered(rule, rest, { take }, { left, turn: "child" }),
  ];
}

/**
 * The takes of a supposition: a round, and the child's reply to the answer where one is sure to win,
 * so that it ends at the number one of the two is left with.
 */
export function supposed(rule: Rule, left: Left, take: Take): readonly Ply[] {
  const plies = round(rule, left, take);
  const last = plies.at(-1) as Ply;
  if (last.who === "child" || total(last.left) === 0) return plies;
  const next = bestTake(rule, last.left);
  return next === null
    ? plies
    : [...plies, { who: "child", take: next, left: without(last.left, next) }];
}

/** The position a take leaves: the turn is the other's. */
export const after = ({ who, left }: Ply): Position => ({
  left,
  turn: who === "child" ? "other" : "child",
});

/** The takes from a position to the child's win on the longest line; null where nothing is sure. */
export function winning(rule: Rule, from: Position): readonly Ply[] | null {
  const found = line(graphWith(rule, from), from);
  if (found === undefined) return null;
  const plies: Ply[] = [];
  let { left } = from;
  for (const { move, answer: taken } of found.steps) {
    const own = (move as { readonly take?: Take }).take;
    if (own !== undefined) {
      left = without(left, own);
      plies.push({ who: "child", take: own, left });
    }
    if (taken !== null) {
      const take = taken as Take;
      left = without(left, take);
      plies.push({ who: "other", take, left });
    }
  }
  return plies;
}

/** The key of a win from a position, its end made a state of the kind. */
export const winKey = <State>(
  rule: Rule,
  from: Position,
  stateOf: (position: Position) => State,
): GameKey<State> => gameKey(graphFrom(rule, from), stateOf);
