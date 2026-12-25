// The game of a scene against its opponent, on the core of games: so many left, whose turn it is,
// and the numbers one may take at a time. Every move of the child is answered within it — a take by
// the opponent's take, or by none where the game is over; the opponent's own turn, at the scene's
// start or after a supposition, by its take. The goal is the child's win, so the opponent's answer
// is the one that keeps the win away, or the longest away where it cannot; of answers as good, the
// one that ends the game at once, else the smallest. A number is bad where whoever finds it cannot
// be sure to win.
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

/** The numbers one may take at a time, ascending, 1 among them, and what the last one brings. */
export interface Rule {
  readonly take: readonly number[];
  readonly last: "wins" | "loses";
}

/** Who moves: the child or the opponent. */
export const turns = ["child", "other"] as const;
export type Turn = (typeof turns)[number];

/** How many are left and whose turn it is; once none is left, the turn of the one who did not take the last. */
export type Position = { readonly left: number; readonly turn: Turn };

/** One take: whose, how many, and how many it leaves. */
export interface Ply {
  readonly who: Turn;
  readonly take: number;
  readonly left: number;
}

/** The child's take, or word that the opponent, whose turn it is, takes. */
type Played = { readonly take: number } | { readonly answer: 1 };

const answer: Played = { answer: 1 };

/** Whether the child has won: the last one is taken, and by the one whom the rule makes win. */
export const won = (rule: Rule, { left, turn }: Position): boolean =>
  left === 0 && (turn === "other") === (rule.last === "wins");

// The opponent's takes from a number, the one that ends the game to its own good first, then ascending.
function takes(rule: Rule, left: number): readonly number[] {
  const all = rule.take.filter((n) => n <= left);
  const ends = (n: number) => n === left && rule.last === "wins";
  return [...all.filter(ends), ...all.filter((n) => !ends(n))];
}

const answers = (rule: Rule, left: number) =>
  takes(rule, left).map((n): { answer: number; state: Position } => ({
    answer: n,
    state: { left: left - n, turn: "child" },
  }));

const gameOf = (rule: Rule): Game<Position, Played> => ({
  moves: ({ left, turn }) => {
    if (left === 0) return [];
    return turn === "other"
      ? [answer]
      : rule.take.filter((n) => n <= left).map((n) => ({ take: n }));
  },
  answers: ({ left }, move) => {
    if ("answer" in move) return answers(rule, left);
    const rest = left - move.take;
    return rest === 0 ? [{ answer: null, state: { left: 0, turn: "other" } }] : answers(rule, rest);
  },
  meets: (position) => won(rule, position),
});

// The graphs of a scene's rule by the position each is laid from, each laid once.
const graphs = new WeakMap<Rule, Map<string, GameGraph<Position, Played>>>();

/** The game's graph from a position: a position a number left, so a game of 36 has some 70 states. */
function graphFrom(rule: Rule, from: Position): GameGraph<Position, Played> {
  const laid = graphs.get(rule) ?? new Map<string, GameGraph<Position, Played>>();
  graphs.set(rule, laid);
  const at = `${from.turn} ${from.left}`;
  const known = laid.get(at);
  if (known !== undefined) return known;
  const result = gameGraph(gameOf(rule), { left: from.left, turn: from.turn }, gameLimits);
  // Every game the scene's limits take has a state for each number left and each turn alone.
  if (!result.ok) throw new Error(`a game of ${from.left} passes the limit of ${result.passes}`);
  laid.set(at, result.graph);
  return result.graph;
}

const startOf = (rule: Rule, from: Position) =>
  graphFrom(rule, from).nodes[0] as GameNode<Position, Played>;

/** Whether a number is bad: the child who finds it cannot be sure to win, whatever they take. */
export const isBad = (rule: Rule, left: number): boolean =>
  startOf(rule, { left, turn: "child" }).value === "unreachable";

/** The child's takes from a number that are sure to win, ascending; none from a bad one. */
export function sureTakes(rule: Rule, left: number): readonly number[] {
  const graph = graphFrom(rule, { left, turn: "child" });
  const sure = (to: number) => graph.nodes[to]?.value !== "unreachable";
  return startOf(rule, { left, turn: "child" }).next.flatMap(({ move, answers: all }) =>
    "take" in move && all.every(({ to }) => sure(to)) ? [move.take] : [],
  );
}

/** The child's best take from a number, on the shortest line to a win; none from a bad one. */
export function bestTake(rule: Rule, left: number): number | null {
  const { best, next } = startOf(rule, { left, turn: "child" });
  const move = best === null ? undefined : next[best]?.move;
  return move !== undefined && "take" in move ? move.take : null;
}

/** The opponent's take from a number, its turn to move: its best answer. */
function answered(rule: Rule, left: number, taken: Played, from: Position): readonly Ply[] {
  const found = reply(graphFrom(rule, from), from, taken);
  return typeof found?.answer === "number"
    ? [{ who: "other", take: found.answer, left: left - found.answer }]
    : [];
}

/** The takes of the opponent's own turn from a number: its one take. */
export const othersTurn = (rule: Rule, left: number): readonly Ply[] =>
  answered(rule, left, answer, { left, turn: "other" });

/** The takes of a round from a number: the child's, and the opponent's answer where one is left. */
export function round(rule: Rule, left: number, take: number): readonly Ply[] {
  const rest = left - take;
  return [
    { who: "child", take, left: rest },
    ...answered(rule, rest, { take }, { left, turn: "child" }),
  ];
}

/**
 * The takes of a supposition: a round, and the child's reply to the answer where one is sure to win,
 * so that it ends at the number one of the two is left with.
 */
export function supposed(rule: Rule, left: number, take: number): readonly Ply[] {
  const plies = round(rule, left, take);
  const last = plies.at(-1) as Ply;
  if (last.who === "child" || last.left === 0) return plies;
  const next = bestTake(rule, last.left);
  return next === null ? plies : [...plies, { who: "child", take: next, left: last.left - next }];
}

/** The position a take leaves: the turn is the other's. */
export const after = ({ who, left }: Ply): Position => ({
  left,
  turn: who === "child" ? "other" : "child",
});

/** The takes from a position to the child's win on the longest line; null where nothing is sure. */
export function winning(rule: Rule, from: Position): readonly Ply[] | null {
  const found = line(graphFrom(rule, from), from);
  if (found === undefined) return null;
  const plies: Ply[] = [];
  let { left } = from;
  for (const { move, answer: taken } of found.steps) {
    const own = (move as { readonly take?: number }).take;
    if (own !== undefined) {
      left -= own;
      plies.push({ who: "child", take: own, left });
    }
    if (typeof taken === "number") {
      left -= taken;
      plies.push({ who: "other", take: taken, left });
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
