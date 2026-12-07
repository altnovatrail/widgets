// The core of games against an adversary: a move of the child that an adversary answers by one of
// its outcomes — a bag that gives the ball the child least wants, the pan a weighing tips. It lays
// the game's own graph, every answer of every move, since the adversary's answer is the one of the
// greatest value, known only once every state's is; it gives each state's value, the fewest moves
// to the goal against every answer, or "unreachable"; the answer the adversary plays, ties broken
// by the kind's order of answers, never at random, so a draw is the same at a module's build and on
// every device; and the line of moves and answers from a state to the goal. It counts its work as
// the search core does and stops past the limits its caller gives, gameLimits for every kind.
import { canonicalKey } from "./key.js";
import type { GameKey, GameStep, Json, ProofJson } from "./kind.js";
import { moveWork } from "./search.js";

/** An answer of the adversary to a move, named as the kind names it, and the state it leads to. */
export interface Outcome<State> {
  readonly answer: Json;
  readonly state: State;
}

/** What a kind gives the core of its game, its scene already read. */
export interface Game<State extends Json, Move extends Json> {
  /** The child's moves from the state that the adversary answers, in the kind's order. */
  moves(state: State): readonly Move[];
  /**
   * The adversary's answers to the move from the state, in the kind's order, by which a tie
   * between answers of one value is broken; none where the move cannot be played. A state is never
   * changed in place once made.
   */
  answers(state: State, move: Move): readonly Outcome<State>[];
  meets(state: State): boolean;
}

/** The most states the game's graph may hold and the most work it may take. */
export interface GameLimits {
  readonly states: number;
  readonly work: number;
}

/**
 * The core's limits, which every kind on it gives, at a module's build and on the device alike: a
 * game within them is laid and solved within a second on the stand-in for a phone. A change of
 * them, or of the count of work, proves every scene of a game again.
 */
export const gameLimits: GameLimits = { states: 20_000, work: 15_000_000 };

/** The fewest moves to the goal against every answer, or "unreachable" where the adversary keeps it. */
export type GameValue = number | "unreachable";

/** A move and its answers, each with the index of the state it leads to, in the kind's order. */
export interface GameEdge<Move> {
  readonly move: Move;
  readonly answers: readonly { readonly answer: Json; readonly to: number }[];
}

export interface GameNode<State, Move> {
  /** The state's place in GameGraph.nodes, in the order the core found it. */
  readonly index: number;
  readonly key: string;
  readonly state: State;
  /** The fewest moves and answers from the start to the state. */
  readonly layer: number;
  readonly goal: boolean;
  readonly value: GameValue;
  /**
   * The place in next of the child's first move, in the kind's order, of the state's value; null
   * where the state meets the goal or its value is unreachable.
   */
  readonly best: number | null;
  /** Every move with an answer, in the kind's order. */
  readonly next: readonly GameEdge<Move>[];
}

export interface GameGraph<State, Move> {
  readonly nodes: readonly GameNode<State, Move>[];
  /** The indices of the states of each layer, the start alone in layer 0. */
  readonly layers: readonly (readonly number[])[];
  /** The graph's work, as the limit of work counts it. */
  readonly work: number;
  /** The node of a state, or undefined where the start cannot reach it or it is no state. */
  at(state: State): GameNode<State, Move> | undefined;
}

export type GameResult<State, Move> =
  | { readonly ok: true; readonly graph: GameGraph<State, Move> }
  | {
      readonly ok: false;
      readonly undecided: "limit";
      readonly passes: "states" | "work";
      /** The work counted where the graph stopped, the same on every run. */
      readonly work: number;
    };

/** The moves and answers from a state to the goal on the unluckiest line, and where it ends. */
export interface GameLine<State> {
  readonly steps: readonly GameStep[];
  readonly end: State;
}

interface Building<State, Move> {
  readonly index: number;
  readonly key: string;
  readonly state: State;
  readonly layer: number;
  readonly goal: boolean;
  value: GameValue;
  best: number | null;
  readonly next: GameEdge<Move>[];
}

/**
 * The whole graph of the game from the start: every state its moves and their answers reach,
 * layer by layer, states equal by their canonical key merged, each with its value. Past either
 * limit it is undecided. A state's work is the length of its canonical key and moveWork of the
 * search core, for each move listed from it and each answer given, counted before the next is
 * asked for, so the graph stops at the same state on every run. Limits that are no whole number
 * from 1 throw, a fault of the caller.
 */
export function gameGraph<State extends Json, Move extends Json>(
  game: Game<State, Move>,
  start: State,
  limits: GameLimits,
): GameResult<State, Move> {
  for (const [name, limit] of [
    ["states", limits.states],
    ["work", limits.work],
  ] as const) {
    if (!Number.isSafeInteger(limit) || limit < 1) {
      throw new RangeError(`a game's limit of ${name} is a whole number from 1: ${String(limit)}`);
    }
  }
  const nodes: Building<State, Move>[] = [];
  const byKey = new Map<string, number>();
  const add = (state: State, key: string, layer: number): number => {
    const index = nodes.length;
    nodes.push({
      index,
      key,
      state,
      layer,
      goal: game.meets(state),
      value: "unreachable",
      best: null,
      next: [],
    });
    byKey.set(key, index);
    return index;
  };

  let work = 0;
  const layers: number[][] = [[add(start, canonicalKey(start), 0)]];
  for (let current = layers[0]; current !== undefined && current.length > 0; ) {
    const found: number[] = [];
    for (const from of current) {
      const node = nodes[from] as Building<State, Move>;
      const weight = node.key.length + moveWork;
      const moves = game.moves(node.state);
      work += moves.length * weight;
      if (work > limits.work) {
        return { ok: false, undecided: "limit", passes: "work", work };
      }
      for (const move of moves) {
        const outcomes = game.answers(node.state, move);
        work += outcomes.length * weight;
        if (work > limits.work) {
          return { ok: false, undecided: "limit", passes: "work", work };
        }
        const answers: { answer: Json; to: number }[] = [];
        for (const outcome of outcomes) {
          const key = canonicalKey(outcome.state);
          let to = byKey.get(key);
          if (to === undefined) {
            if (nodes.length >= limits.states) {
              return { ok: false, undecided: "limit", passes: "states", work };
            }
            to = add(outcome.state, key, layers.length);
            found.push(to);
          }
          answers.push({ answer: outcome.answer, to });
        }
        if (answers.length > 0) {
          node.next.push({ move, answers });
        }
      }
    }
    if (found.length > 0) {
      layers.push(found);
    }
    current = found;
  }

  solve(nodes);
  return {
    ok: true,
    graph: {
      nodes,
      layers,
      work,
      at: (state) => {
        let key: string;
        try {
          key = canonicalKey(state);
        } catch {
          // A value that is no JSON of integers is no state the game reaches.
          return undefined;
        }
        const index = byKey.get(key);
        return index === undefined ? undefined : nodes[index];
      },
    },
  };
}

/**
 * Each state's value and best move, backwards from the goal with no recursion: the states of
 * value v settle, in turn, every move all of whose answers have settled by then, and the state
 * such a move leaves from, if it has no value yet, takes v + 1 — the greatest of its answers' values
 * and one move more, the least over its moves since the values settle in order. A move one of whose
 * answers never settles, a loop the adversary can keep the child in among them, gives no value.
 */
function solve<State, Move>(nodes: Building<State, Move>[]): void {
  const left = nodes.map((node) => node.next.map((edge) => edge.answers.length));
  const into: { from: number; edge: number }[][] = nodes.map(() => []);
  for (const node of nodes) {
    node.next.forEach((edge, e) => {
      for (const { to } of edge.answers) {
        (into[to] as { from: number; edge: number }[]).push({ from: node.index, edge: e });
      }
    });
  }
  const settled: (number | null)[] = nodes.map((node) => (node.goal ? 0 : null));
  let current = nodes.filter((node) => node.goal).map((node) => node.index);
  for (let value = 0; current.length > 0; value++) {
    const next: number[] = [];
    for (const to of current) {
      for (const { from, edge } of into[to] as { from: number; edge: number }[]) {
        const pending = left[from] as number[];
        pending[edge] = (pending[edge] as number) - 1;
        if (pending[edge] === 0 && settled[from] === null) {
          settled[from] = value + 1;
          next.push(from);
        }
      }
    }
    current = next;
  }
  for (const node of nodes) {
    const value = settled[node.index] ?? null;
    node.value = value ?? "unreachable";
    if (node.goal || value === null) {
      continue;
    }
    node.best = node.next.findIndex((edge) => edgeValue(edge, settled) === value);
  }
}

// A move's value: one more than the greatest of its answers', null where one of them has none.
function edgeValue<Move>(edge: GameEdge<Move>, settled: readonly (number | null)[]): number | null {
  let most = 0;
  for (const { to } of edge.answers) {
    const value = settled[to] ?? null;
    if (value === null) {
      return null;
    }
    most = Math.max(most, value);
  }
  return most + 1;
}

// The place of the adversary's answer among the move's: the greatest value, "unreachable" above
// every number, the first in the kind's order where several are as great.
function worst<State, Move>(graph: GameGraph<State, Move>, edge: GameEdge<Move>): number {
  let chosen = 0;
  for (let i = 1; i < edge.answers.length; i++) {
    if (greater(valueAt(graph, edge, i), valueAt(graph, edge, chosen))) {
      chosen = i;
    }
  }
  return chosen;
}

function valueAt<State, Move>(graph: GameGraph<State, Move>, edge: GameEdge<Move>, i: number) {
  const answer = edge.answers[i] as { readonly to: number };
  return (graph.nodes[answer.to] as GameNode<State, Move>).value;
}

function greater(a: GameValue, b: GameValue): boolean {
  if (a === "unreachable") {
    return b !== "unreachable";
  }
  return b !== "unreachable" && a > b;
}

/**
 * The adversary's answer to the move from the state, and the state it leads to: of the move's
 * answers the one of the greatest value, the first in the kind's order where several are as great.
 * Undefined where the graph lacks the state or the move is none of its moves with an answer.
 */
export function reply<State, Move extends Json>(
  graph: GameGraph<State, Move>,
  state: State,
  move: Move,
): Outcome<State> | undefined {
  const node = graph.at(state);
  if (node === undefined) {
    return undefined;
  }
  let key: string;
  try {
    key = canonicalKey(move);
  } catch {
    // A move that is no JSON of integers is none of the game's.
    return undefined;
  }
  const edge = node.next.find((each) => canonicalKey(each.move) === key);
  if (edge === undefined) {
    return undefined;
  }
  const answer = edge.answers[worst(graph, edge)] as { readonly answer: Json; readonly to: number };
  return {
    answer: answer.answer,
    state: (graph.nodes[answer.to] as GameNode<State, Move>).state,
  };
}

/**
 * The unluckiest line from the state to the goal: at each step the child's best move and the
 * adversary's answer to it, each value one less at least, so it ends; no step where the state meets
 * the goal. Undefined where the graph lacks the state or its value is unreachable.
 */
export function line<State, Move extends Json>(
  graph: GameGraph<State, Move>,
  state: State,
): GameLine<State> | undefined {
  let node = graph.at(state);
  if (node === undefined || node.value === "unreachable") {
    return undefined;
  }
  const steps: GameStep[] = [];
  while (node.best !== null) {
    const edge = node.next[node.best] as GameEdge<Move>;
    const answer = edge.answers[worst(graph, edge)] as {
      readonly answer: Json;
      readonly to: number;
    };
    steps.push({ move: edge.move, answer: answer.answer });
    node = graph.nodes[answer.to] as GameNode<State, Move>;
  }
  return { steps, end: node.state };
}

/**
 * The proof of the game from its start as JSON: its value, the line its witness and the state the
 * line ends in; or "unreachable", the whole graph by the count of states in each layer its witness,
 * as a module's build takes a key of the fewest moves.
 */
export function gameProof<State extends Json, Move extends Json>(
  graph: GameGraph<State, Move>,
): ProofJson {
  const key = gameKey(graph, (state) => state);
  return key.key === "unreachable"
    ? { key: "unreachable", witness: { layers: key.layers }, ends: [] }
    : { key: key.key, witness: { line: key.line }, ends: [key.end] };
}

/**
 * The key of the game from its start, as a kind's goal hands it to the search core's proof: its
 * value with the unluckiest line and the state the line ends in, made a state of the kind by end;
 * or "unreachable" with the count of the game's states in each layer.
 */
export function gameKey<State extends Json, Move extends Json, KindState>(
  graph: GameGraph<State, Move>,
  end: (state: State) => KindState,
): Exclude<GameKey<KindState>, { readonly undecided: "limit" }> {
  const start = graph.nodes[0] as GameNode<State, Move>;
  const found = line(graph, start.state);
  if (found === undefined) {
    return { key: "unreachable", layers: graph.layers.map((layer) => layer.length) };
  }
  return { key: start.value as number, line: found.steps, end: end(found.end) };
}
