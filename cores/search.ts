// The core of search over states: a scene's whole state graph by layers of moves, each state with
// whether it meets the goal and its distance to it, and from the graph the scene's proof, a key the
// goal asks read off it by the core of enumeration where it is a count, a maximum or a minimum. It
// serves a kind whose moves draw nothing at random — one state for each move —; a kind where an
// adversary answers a move needs the core of games, cores/games.ts, whose witness is a line of
// moves and answers.
import { counted, extreme, ways } from "./enumerate.js";
import { canonicalKey } from "./key.js";
import type { Ask, GameStep, Json, Kind, ProofJson, SceneError, Undecided } from "./kind.js";

/**
 * The work of trying one move beyond the length of its state's canonical key, by which a kind's
 * limit of work counts: about what listing, playing and keying a move costs whatever its state.
 */
export const moveWork = 64;

/** A move from a state and the index of the state it leads to. */
export interface Edge<Move> {
  readonly move: Move;
  readonly to: number;
}

export interface StateNode<State, Move> {
  /** The state's place in StateGraph.nodes, in the order the search found it. */
  readonly index: number;
  readonly key: string;
  readonly state: State;
  /** The fewest moves from the scene to the state. */
  readonly layer: number;
  readonly goal: boolean;
  /**
   * The fewest moves from the state to a state the key aims at — one that meets the goal, and where
   * the goal asks a maximum or a minimum, one of that measure —; null where none can be reached.
   */
  readonly distance: number | null;
  /**
   * The fewest moves from the state to any state that meets the goal, whatever its measure; null
   * where none can be reached. It is the distance but where the goal asks a maximum or a minimum,
   * so that a state met short of the extreme measure, or one that can still meet the goal only
   * short of it, is told from one where the goal cannot be met at all.
   */
  readonly nearest: number | null;
  /** Every move the rules take from the state, in the kind's order, a move that changes nothing among them. */
  readonly next: readonly Edge<Move>[];
  /** The state and move it was first reached by; null for the scene's own state. */
  readonly parent: { readonly from: number; readonly move: Move } | null;
}

export interface StateGraph<State, Move> {
  /** What the key asks, the fewest moves where the kind does not say: what the distances serve. */
  readonly asks: Ask<State>["key"];
  readonly nodes: readonly StateNode<State, Move>[];
  /** The indices of the states of each layer, the scene's own state alone in layer 0. */
  readonly layers: readonly (readonly number[])[];
  /** The graph's work, as the kind's limit of work counts it. */
  readonly work: number;
  /**
   * The node of a state, or undefined where the scene cannot reach it or it is no state: of a state
   * that holds a showing made a move, the node of the state without it, as the kind gives it.
   */
  at(state: State): StateNode<State, Move> | undefined;
}

export type GraphResult<State, Move> =
  | { readonly ok: true; readonly graph: StateGraph<State, Move> }
  | ({ readonly ok: false } & (
      | { readonly undecided: "limit"; readonly passes: "states" | "work" }
      | { readonly undecided: "invalid"; readonly errors: readonly SceneError[] }
    ));

/**
 * A scene's proof with its whole state graph: the key the goal asks with its witness — the path to
 * the state it ends in, or for a count a path to each state counted — and those states; or the parts
 * or the whole number or numbers a kind reads off its scene, or that its clues leave the answer
 * open, with its own witness.
 */
export type Proof<State, Move> =
  | {
      readonly key: number;
      readonly asks: "fewest" | "paths" | "max" | "min";
      readonly path: readonly Move[];
      readonly ends: readonly State[];
      readonly graph: StateGraph<State, Move>;
    }
  | {
      readonly key: number;
      readonly asks: "count";
      readonly paths: readonly (readonly Move[])[];
      readonly ends: readonly State[];
      readonly graph: StateGraph<State, Move>;
    }
  | {
      readonly key: readonly number[];
      readonly asks: "measures";
      readonly path: readonly Move[];
      readonly ends: readonly State[];
      readonly graph: StateGraph<State, Move>;
    }
  | {
      readonly key: readonly string[];
      readonly asks: "parts";
      readonly witness: { readonly [member: string]: Json };
      readonly graph: StateGraph<State, Move>;
    }
  | {
      readonly key: number;
      readonly asks: "value";
      readonly witness: { readonly [member: string]: Json };
      readonly graph: StateGraph<State, Move>;
    }
  | {
      readonly key: readonly number[];
      readonly asks: "values";
      readonly witness: { readonly [member: string]: Json };
      readonly graph: StateGraph<State, Move>;
    }
  | {
      readonly key: "untold";
      readonly witness: { readonly [member: string]: Json };
      readonly graph: StateGraph<State, Move>;
    }
  | {
      readonly key: "unreachable";
      readonly ends: readonly [];
      readonly graph: StateGraph<State, Move>;
    }
  | {
      readonly key: number;
      readonly asks: "game";
      readonly line: readonly GameStep[];
      readonly ends: readonly State[];
      readonly graph: StateGraph<State, Move>;
    }
  | {
      readonly key: "unreachable";
      readonly asks: "game";
      /** The count of the game's states in each of its layers. */
      readonly layers: readonly number[];
      readonly ends: readonly [];
      readonly graph: StateGraph<State, Move>;
    }
  | Undecided;

interface Building<State, Move> {
  readonly index: number;
  readonly key: string;
  readonly state: State;
  readonly layer: number;
  readonly goal: boolean;
  distance: number | null;
  nearest: number | null;
  readonly next: Edge<Move>[];
  readonly parent: { readonly from: number; readonly move: Move } | null;
}

/**
 * The whole state graph of a scene, read from its JSON by the kind's schema: every state the
 * scene's moves reach, layer by layer, states that are equal by their canonical key merged. A
 * graph with more states than the kind's limit, or more work than its limit of work, is
 * undecided, wherever its goal lies: the limits hold every state a learner can reach, not only the
 * search from the scene to the goal. A
 * measure the goal asks that is no safe integer throws, as a state that is no JSON of integers
 * does: either is a fault of the kind, not of the scene.
 */
export function stateGraph<Scene, State extends Json, Move extends Json>(
  kind: Kind<Scene, State, Move>,
  input: unknown,
  seed: string,
): GraphResult<State, Move> {
  const read = kind.read(input);
  if (!read.ok) {
    return { ok: false, undecided: "invalid", errors: read.errors };
  }
  return search(kind, read.scene, seed);
}

function search<Scene, State extends Json, Move extends Json>(
  kind: Kind<Scene, State, Move>,
  scene: Scene,
  seed: string,
): GraphResult<State, Move> {
  if (!Number.isSafeInteger(kind.limit) || kind.limit < 1) {
    throw new RangeError(
      `a kind's limit of states is a whole number from 1: ${String(kind.limit)}`,
    );
  }
  if (!Number.isSafeInteger(kind.workLimit) || kind.workLimit < 1) {
    throw new RangeError(
      `a kind's limit of work is a whole number from 1: ${String(kind.workLimit)}`,
    );
  }
  // The work is a sum over the states, whatever order they are found in, so a graph passes the
  // limit at a build exactly where it does on a device. A state's work is counted before its moves
  // are played, so one with too many moves to try stops the search before they cost anything more;
  // where the kind counts them before it lists them, before they are listed too, and since that
  // count is never more than the list, the search stops at the same state either way.
  let work = 0;
  const nodes: Building<State, Move>[] = [];
  const byKey = new Map<string, number>();
  const add = (
    state: State,
    key: string,
    layer: number,
    parent: Building<State, Move>["parent"],
  ): number => {
    const index = nodes.length;
    nodes.push({
      index,
      key,
      state,
      layer,
      goal: kind.meets(scene, state),
      distance: null,
      nearest: null,
      next: [],
      parent,
    });
    byKey.set(key, index);
    return index;
  };

  const start = kind.start(scene);
  const layers: number[][] = [[add(start, canonicalKey(start), 0, null)]];
  for (let current = layers[0]; current !== undefined && current.length > 0; ) {
    const layer = layers.length;
    const found: number[] = [];
    for (const from of current) {
      const node = nodes[from] as Building<State, Move>;
      // The version a state is played at is its layer, though a widget may reach the state at a
      // later version, by an undo or a longer way: a kind on this core reads nothing of `at`.
      const at = { version: node.layer, seed };
      const listed = listMoves(kind, scene, node.state, node.key, work);
      if (listed === null) {
        return { ok: false, undecided: "limit", passes: "work" };
      }
      work = listed.work;
      for (const move of listed.moves) {
        const played = kind.play(scene, node.state, move, at);
        if (!played.ok) {
          continue;
        }
        if (played.state === node.state) {
          // A move that changes nothing may give back the state itself, which needs no new key.
          node.next.push({ move, to: from });
          continue;
        }
        const key = canonicalKey(played.state);
        let to = byKey.get(key);
        if (to === undefined) {
          if (nodes.length >= kind.limit) {
            return { ok: false, undecided: "limit", passes: "states" };
          }
          to = add(played.state, key, layer, { from, move });
          found.push(to);
        }
        node.next.push({ move, to });
      }
    }
    if (found.length > 0) {
      layers.push(found);
    }
    current = found;
  }

  const ask = asked(kind, scene);
  const before = movesInto(nodes);
  const nearest = distances(
    before,
    nodes.filter((node) => node.goal).map((node) => node.index),
  );
  const distance =
    ask.key === "max" || ask.key === "min"
      ? distances(before, extreme(nodes, ask.key, ask.measure)?.at ?? [])
      : nearest;
  for (const node of nodes) {
    node.distance = distance[node.index] ?? null;
    node.nearest = nearest[node.index] ?? null;
  }
  const graph: StateGraph<State, Move> = {
    asks: ask.key,
    nodes,
    layers,
    work,
    at: (state) => {
      let key: string;
      try {
        // A showing made a move is no state of the graph: the kind gives the state without it.
        key = canonicalKey(kind.graphState?.(scene, state) ?? state);
      } catch {
        // A value that is no JSON of integers is no state the scene reaches.
        return undefined;
      }
      const index = byKey.get(key);
      return index === undefined ? undefined : nodes[index];
    },
  };
  return { ok: true, graph };
}

/**
 * The moves the kind lists from a state and the work so far with theirs, or null where the work
 * passes the kind's limit: before the moves are listed, where the kind counts them first. It stays
 * out of the search's loop: a closure over the loop's state there slowed every graph by half on the
 * stand-in for a phone (measurements 2.5).
 */
function listMoves<Scene, State extends Json, Move extends Json>(
  kind: Kind<Scene, State, Move>,
  scene: Scene,
  state: State,
  key: string,
  before: number,
): { readonly moves: readonly Move[]; readonly work: number } | null {
  const least = kind.leastMoves?.(scene, state) ?? 0;
  if (!Number.isSafeInteger(least) || least < 0) {
    throw new RangeError(`a kind's count of a state's moves is a whole number: ${least}`);
  }
  let weight = 0;
  if (least > 0) {
    weight = key.length + (kind.implied?.(scene, state) ?? 0) + moveWork;
    if (before + least * weight > kind.workLimit) {
      return null;
    }
  }
  const moves = kind.moves(scene, state);
  if (moves.length < least) {
    throw new RangeError(
      `the kind listed ${moves.length} moves from a state it counted at least ${least} from`,
    );
  }
  let work = before;
  if (moves.length > 0) {
    weight ||= key.length + (kind.implied?.(scene, state) ?? 0) + moveWork;
    work += moves.length * weight;
  }
  return work > kind.workLimit ? null : { moves, work };
}

/** What the scene's goal asks: the fewest moves where the kind does not say, or the scene has no goal. */
function asked<Scene, State extends Json, Move extends Json>(
  kind: Kind<Scene, State, Move>,
  scene: Scene,
): Ask<State> {
  return (kind.hasGoal(scene) ? kind.asks?.(scene) : undefined) ?? { key: "fewest" };
}

// The states each state is reached from by one move, by its index.
function movesInto<State, Move>(nodes: readonly Building<State, Move>[]): number[][] {
  const before: number[][] = nodes.map(() => []);
  for (const node of nodes) {
    for (const edge of node.next) {
      (before[edge.to] as number[]).push(node.index);
    }
  }
  return before;
}

// Each state's fewest moves to the targets, by its index, null where none can be reached: a search
// by layers backwards from them.
function distances(
  before: readonly (readonly number[])[],
  targets: readonly number[],
): (number | null)[] {
  const found: (number | null)[] = before.map(() => null);
  let current: number[] = [...targets];
  for (const index of current) {
    found[index] = 0;
  }
  for (let distance = 1; current.length > 0; distance++) {
    const next: number[] = [];
    for (const to of current) {
      for (const from of before[to] as readonly number[]) {
        if (found[from] === null) {
          found[from] = distance;
          next.push(from);
        }
      }
    }
    current = next;
  }
  return found;
}

// The moves by which the search first reached a state, from the scene: a path of the fewest moves.
function pathTo<State, Move>(graph: StateGraph<State, Move>, end: StateNode<State, Move>): Move[] {
  const path: Move[] = [];
  for (let node = end; node.parent !== null; ) {
    path.push(node.parent.move);
    node = graph.nodes[node.parent.from] as StateNode<State, Move>;
  }
  return path.reverse();
}

/**
 * The proof of a scene, read from its JSON by the kind's schema. For a scene with a goal, the key
 * it asks: the fewest moves to the goal, with the path of the first state in the graph's order that
 * meets it; how many states meet it, with a path to each, the first of each class where the scene
 * gives symmetries; how many ways of the fewest moves reach it, with the first; or the greatest or
 * least measure of a state that meets it, with the path to the first state of it; the measures of
 * the states that meet it, which are the same on each, with the path to the first; or the parts or
 * the whole number or numbers the kind reads off its scene, or "untold" where its clues leave the
 * answer open, with its own witness, whatever states the graph reaches; or the key of a game
 * against an adversary the kind proves on the core of games, with its line, whatever states the
 * graph reaches, a number that is no whole
 * number, no number where the kind gives several, or a measure no whole number from 0, thrown on as
 * a fault of the kind. Where no state
 * of the graph meets any other goal, the key is "unreachable", the whole graph its witness. The
 * order of the graph follows the kind's order of moves, so the same scene gives the same proof on
 * every run, and a key of parts gives each ID once, sorted by UTF-16 code units. A scene with no
 * goal has nothing to prove once its graph is within the limit; past the limit it does not
 * decide, as any scene, nor where a count of ways passes what a key holds exactly.
 */
export function prove<Scene, State extends Json, Move extends Json>(
  kind: Kind<Scene, State, Move>,
  input: unknown,
  seed: string,
): Proof<State, Move> {
  const read = kind.read(input);
  if (!read.ok) {
    return { undecided: "invalid", errors: read.errors };
  }
  const result = search(kind, read.scene, seed);
  if (!result.ok) {
    return { undecided: "limit" };
  }
  if (!kind.hasGoal(read.scene)) {
    return { undecided: "no-goal" };
  }
  const graph = result.graph;
  const ask = asked(kind, read.scene);
  if (ask.key === "parts") {
    // The parts are read off the scene, whatever states its moves reach; a module's build compares
    // keys as written, so the order is the proof's, not the kind's.
    const key = [...new Set(ask.parts)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    return { key, asks: "parts", witness: ask.witness, graph };
  }
  if (ask.key === "value") {
    if (!Number.isSafeInteger(ask.value)) {
      throw new RangeError(`a value read off a scene is a whole number: ${ask.value}`);
    }
    return { key: ask.value, asks: "value", witness: ask.witness, graph };
  }
  if (ask.key === "values") {
    if (ask.values.length === 0 || ask.values.some((n) => !Number.isSafeInteger(n))) {
      throw new RangeError(
        `values read off a scene are whole numbers, at least one: ${ask.values.join(", ")}`,
      );
    }
    return { key: [...ask.values], asks: "values", witness: ask.witness, graph };
  }
  if (ask.key === "untold") {
    return { key: "untold", witness: ask.witness, graph };
  }
  if (ask.key === "game") {
    // The game's key is its own, whatever states the scene's moves reach.
    const game = ask.game;
    if ("undecided" in game) {
      return game;
    }
    return game.key === "unreachable"
      ? { key: "unreachable", asks: "game", layers: game.layers, ends: [], graph }
      : { key: game.key, asks: "game", line: game.line, ends: [game.end], graph };
  }
  const first = graph.nodes.find((node) => node.goal);
  if (first === undefined) {
    return { key: "unreachable", ends: [], graph };
  }
  switch (ask.key) {
    case "count": {
      const ends = counted(graph, ask.images);
      return {
        key: ends.length,
        asks: "count",
        paths: ends.map((end) => pathTo(graph, end)),
        ends: ends.map((end) => end.state),
        graph,
      };
    }
    case "paths": {
      const { count, ends } = ways(graph) as NonNullable<ReturnType<typeof ways>>;
      if (!Number.isSafeInteger(count)) {
        return { undecided: "limit" };
      }
      const end = ends[0] as StateNode<State, Move>;
      return { key: count, asks: "paths", path: pathTo(graph, end), ends: [end.state], graph };
    }
    case "max":
    case "min": {
      // The states of the extreme measure are the ones at distance 0.
      const end = graph.nodes.find((node) => node.distance === 0) as StateNode<State, Move>;
      const key = ask.measure(end.state);
      return { key, asks: ask.key, path: pathTo(graph, end), ends: [end.state], graph };
    }
    case "measures":
      return {
        key: sameMeasures(graph, ask.measures),
        asks: "measures",
        path: pathTo(graph, first),
        ends: [first.state],
        graph,
      };
    default:
      return {
        key: first.layer,
        asks: "fewest",
        path: pathTo(graph, first),
        ends: [first.state],
        graph,
      };
  }
}

/**
 * The measures of the states of the graph that meet the goal, which are one list of whole numbers
 * for them all, so that the key does not hang on the graph's order. Throws a RangeError where a
 * state gives no measure or one that is no whole number from 0, or where two such states measure
 * apart: the kind refuses a scene
 * whose states would, so either is a fault of the kind.
 */
function sameMeasures<State, Move>(
  graph: StateGraph<State, Move>,
  measures: (state: State) => readonly number[],
): readonly number[] {
  let key: readonly number[] | undefined;
  for (const node of graph.nodes) {
    if (!node.goal) {
      continue;
    }
    const measured = measures(node.state);
    if (measured.length === 0 || measured.some((n) => !Number.isSafeInteger(n) || n < 0)) {
      throw new RangeError(`a measure is a whole number from 0: ${measured.join(", ")}`);
    }
    key ??= measured;
    if (measured.length !== key.length || measured.some((n, i) => n !== key?.[i])) {
      throw new RangeError(
        `the states that meet the goal measure apart: ${key.join(", ")} and ${measured.join(", ")}`,
      );
    }
  }
  return key as readonly number[];
}

/**
 * The form of a key this core proves, as the scene schema of a kind on it declares it under
 * $defs/key: a module's build compares the key of the proof with a scene's key as they are, so the
 * form is the proof's own, whatever the goal asks.
 */
export const searchKeySchema: Json = {
  description:
    "The key of a scene, the form of the kind solver's proof: a whole number, whatever the goal asks — the fewest moves, a count, a maximum or a minimum —, or unreachable, where no state meets the goal.",
  oneOf: [
    {
      description: "What the goal asks, a whole number.",
      type: "integer",
      minimum: 0,
      maximum: Number.MAX_SAFE_INTEGER,
    },
    { description: "No state of the scene's state graph meets the goal.", const: "unreachable" },
  ],
};

/** A proof as JSON, as the scene vectors and a module's build take it. */
export function proofJson<State extends Json, Move extends Json>(
  proof: Proof<State, Move>,
): ProofJson {
  if ("undecided" in proof) {
    return proof;
  }
  if ("asks" in proof && proof.asks === "game") {
    return proof.key === "unreachable"
      ? { key: "unreachable", witness: { layers: proof.layers }, ends: [] }
      : { key: proof.key, witness: { line: proof.line }, ends: proof.ends };
  }
  if (proof.key === "unreachable") {
    return {
      key: "unreachable",
      witness: { layers: proof.graph.layers.map((layer) => layer.length) },
      ends: [],
    };
  }
  if (proof.key === "untold") {
    return { key: "untold", witness: proof.witness };
  }
  if (proof.asks === "parts") {
    return { key: proof.key, asks: "parts", witness: proof.witness };
  }
  if (proof.asks === "value") {
    return { key: proof.key, asks: "value", witness: proof.witness };
  }
  if (proof.asks === "values") {
    return { key: proof.key, asks: "values", witness: proof.witness };
  }
  if (proof.asks === "count") {
    return { key: proof.key, asks: "count", witness: { paths: proof.paths }, ends: proof.ends };
  }
  if (proof.asks === "measures") {
    return { key: proof.key, asks: "measures", witness: { path: proof.path }, ends: proof.ends };
  }
  if (proof.asks === "fewest") {
    // A key with no member asks is read as the fewest moves, so vectors written so stand.
    return { key: proof.key, witness: { path: proof.path }, ends: proof.ends };
  }
  return { key: proof.key, asks: proof.asks, witness: { path: proof.path }, ends: proof.ends };
}
