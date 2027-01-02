// The game of places of the kind games: the squares of a row, a ring or a board, which two cover in
// turn, one each, never beside a covered one; whoever cannot move loses. It lies on the core of
// games, as the game of a heap does: the learner's cover has the opponent's answer in it, the one
// that keeps the win away, or the longest away where it cannot, of answers as good one that ends
// the game at once, then the smallest square. Here too are the partner of a square, across the
// middle or over one of the two lines through it, and everything of a position the rules, the goals
// and the showings read.
import {
  type Game,
  type GameGraph,
  type GameNode,
  gameGraph,
  gameLimits,
  line,
  reply,
} from "../../cores/games.js";
import type { Turn } from "./game.js";

/** What the squares lie in, numbered from 1: along a row, round a ring from its top, or row by row. */
export type Places =
  | { readonly of: "row"; readonly count: number }
  | { readonly of: "ring"; readonly count: number }
  | { readonly of: "board"; readonly rows: number; readonly columns: number };

/** A game as its scene lays it: the squares, those covered already in the order of play, and who moves now. */
export interface Ground {
  readonly places: Places;
  readonly covered: readonly number[];
  readonly starts: Turn;
}

/**
 * The squares covered, by whomever, ascending, and whose turn it is: once nothing is free, the turn
 * of the one who cannot move and has lost.
 */
export type Position = { readonly covered: readonly number[]; readonly turn: Turn };

/** One cover: whose, and of which square. */
export interface Cover {
  readonly who: Turn;
  readonly square: number;
}

/**
 * By what two squares are partners: half a turn about the middle; over the upright line through it,
 * left with right; over the level one, top with bottom.
 */
export const bys = ["turn", "upright", "level"] as const;
export type By = (typeof bys)[number];

const upTo = (n: number): readonly number[] => Array.from({ length: n }, (_, i) => i + 1);

export const countOf = (places: Places): number =>
  places.of === "board" ? places.rows * places.columns : places.count;

const sorted = (squares: readonly number[]): readonly number[] =>
  [...squares].sort((a, b) => a - b);

/** Whether two squares touch: next to each other in a row or a ring, sharing a side on a board. */
export function beside(places: Places, a: number, b: number): boolean {
  const apart = Math.abs(a - b);
  if (places.of === "row") return apart === 1;
  if (places.of === "ring") return apart === 1 || apart === places.count - 1;
  const { columns } = places;
  if (apart === columns) return true;
  return apart === 1 && Math.floor((a - 1) / columns) === Math.floor((b - 1) / columns);
}

/** The squares not covered that lie beside a covered one, ascending. */
export const barred = (places: Places, covered: readonly number[]): readonly number[] =>
  upTo(countOf(places)).filter(
    (n) => !covered.includes(n) && covered.some((c) => beside(places, c, n)),
  );

/** The squares one may cover now, ascending. */
export const free = (places: Places, covered: readonly number[]): readonly number[] =>
  upTo(countOf(places)).filter((n) => !covered.some((c) => c === n || beside(places, c, n)));

/**
 * The partner of a square; null where it is its own, and by what the squares have no two halves of:
 * a ring of an odd number, and a ring or a row over a line, since a ring has no one such line and a
 * row's halves are those of half a turn.
 */
export function partnerOf(places: Places, square: number, by: By): number | null {
  const count = countOf(places);
  if (places.of !== "board") {
    if (by !== "turn") return null;
    if (places.of === "ring") {
      return count % 2 === 0 ? ((square - 1 + count / 2) % count) + 1 : null;
    }
    return square * 2 === count + 1 ? null : count + 1 - square;
  }
  const { rows, columns } = places;
  const [row, column] = [Math.floor((square - 1) / columns), (square - 1) % columns];
  const to = {
    turn: [rows - 1 - row, columns - 1 - column],
    upright: [row, columns - 1 - column],
    level: [rows - 1 - row, column],
  }[by] as [number, number];
  const partner = to[0] * columns + to[1] + 1;
  return partner === square ? null : partner;
}

/** The position the scene is given at. */
export const firstOf = ({ covered, starts }: Ground): Position => ({
  covered: sorted(covered),
  turn: starts,
});

/** Who covered each square the scene gives covered: the last the one who does not move now. */
export const coversOf = ({ covered, starts }: Ground): readonly Cover[] => {
  const other: Turn = starts === "child" ? "other" : "child";
  return covered.map((square, i) => ({
    who: (covered.length - i) % 2 === 1 ? other : starts,
    square,
  }));
};

/** The learner's cover, or word that the opponent, whose turn it is, covers. */
type Played = { readonly cover: number } | { readonly answer: 1 };
const answer: Played = { answer: 1 };

const gameOf = (places: Places): Game<Position, Played> => {
  const answers = (covered: readonly number[]) => {
    const all = free(places, covered).map((square) => {
      const next = sorted([...covered, square]);
      return { square, next, ends: free(places, next).length === 0 };
    });
    return [...all.filter(({ ends }) => ends), ...all.filter(({ ends }) => !ends)].map(
      ({ square, next }) => ({
        answer: square,
        state: { covered: next, turn: "child" } as Position,
      }),
    );
  };
  return {
    moves: ({ covered, turn }) => {
      const open = free(places, covered);
      if (turn === "child") return open.map((cover) => ({ cover }));
      return open.length > 0 ? [answer] : [];
    },
    answers: ({ covered }, move) => {
      if ("answer" in move) return answers(covered);
      const next = sorted([...covered, move.cover]);
      return free(places, next).length === 0
        ? [{ answer: null, state: { covered: next, turn: "other" } }]
        : answers(next);
    },
    meets: (position) => won(places, position),
  };
};

/** Whether the learner has won: nothing is free, and the turn is the other's. */
export const won = (places: Places, { covered, turn }: Position): boolean =>
  turn === "other" && free(places, covered).length === 0;

const graphs = new WeakMap<Ground, GameGraph<Position, Played>>();

/**
 * The game's graph from the scene's start, laid once: every position the rules let the two reach
 * with the learner to move, and every end. The largest the scene's limits take, four by four, has a
 * thousand or so.
 */
export function graphOf(ground: Ground): GameGraph<Position, Played> {
  const known = graphs.get(ground);
  if (known !== undefined) return known;
  const result = gameGraph(gameOf(ground.places), firstOf(ground), gameLimits);
  if (!result.ok) throw new Error(`a game of places passes the limit of ${result.passes}`);
  graphs.set(ground, result.graph);
  return result.graph;
}

const nodeAt = (ground: Ground, at: Position): GameNode<Position, Played> | undefined =>
  graphOf(ground).at({ covered: at.covered, turn: at.turn });

/** Whether the game may come to a position, the learner to move or the game over. */
export const reaches = (ground: Ground, at: Position): boolean => nodeAt(ground, at) !== undefined;

/** The squares whose cover is sure to win from a position, ascending; none where none is. */
export function sureSquares(ground: Ground, at: Position): readonly number[] {
  const { nodes } = graphOf(ground);
  return (nodeAt(ground, at)?.next ?? []).flatMap(({ move, answers }) =>
    "cover" in move && answers.every(({ to }) => nodes[to]?.value !== "unreachable")
      ? [move.cover]
      : [],
  );
}

/** The learner's best cover from a position, on the shortest line to a win; none where nothing is sure. */
export function bestCover(ground: Ground, at: Position): number | null {
  const node = nodeAt(ground, at);
  const move = node === undefined || node.best === null ? undefined : node.next[node.best]?.move;
  return move !== undefined && "cover" in move ? move.cover : null;
}

/** The covers a move makes from a position: the learner's with the opponent's answer, or that one's own. */
export function coversMade(ground: Ground, at: Position, move: Played): readonly Cover[] {
  const found = reply(graphOf(ground), { covered: at.covered, turn: at.turn }, move);
  if (found === undefined) return [];
  const own: readonly Cover[] = "cover" in move ? [{ who: "child", square: move.cover }] : [];
  return found.answer === null ? own : [...own, { who: "other", square: found.answer as number }];
}

/** The covers of both from a position to the learner's win on the longest line; null where nothing is sure. */
export function winning(ground: Ground, at: Position): readonly Cover[] | null {
  const found = line(graphOf(ground), { covered: at.covered, turn: at.turn });
  if (found === undefined) return null;
  return found.steps.flatMap(({ move, answer: taken }): Cover[] => {
    const { cover } = move as { readonly cover?: number };
    return [
      ...(cover === undefined ? [] : [{ who: "child", square: cover } as const]),
      ...(taken === null ? [] : [{ who: "other", square: taken as number } as const]),
    ];
  });
}
