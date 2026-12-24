// A lesson's segment interactive as the shell takes it: its scenes read by the kind, each step's
// view played by the kind's rules, and the whole state graph of each scene with a goal that a step
// names, built once by the search core, from which the shell tells the drawing what depends on
// where the learner is. A step's view is the author's: what it plays is checked here, so that a
// segment the rules refuse is refused at init rather than failing the widget later.
import { canonicalKey } from "../cores/key.js";
import type { Json, Kind } from "../cores/kind.js";
import { type Edge, type StateGraph, type StateNode, stateGraph } from "../cores/search.js";
import type { Segment, StepView } from "./messages.js";
import type {
  Answers,
  ForkStage,
  Lesson,
  Next,
  Outcome,
  Placed,
  Showing,
  Solver,
  Stage,
  Trail,
} from "./widget.js";

/** A step's view laid: its scene, and the state it lays, the fork's option's move played. */
export interface Laid<Scene, State extends Json, Move extends Json> {
  readonly step: number;
  readonly option?: number;
  /** The scene's name in the segment. */
  readonly name: string;
  readonly scene: Scene;
  readonly state: State;
  /** The moves from the scene's own state to it: the step's, then the fork's option's. */
  readonly trail: Trail<State, Move>;
}

/** A scene's whole state graph with its layers as the drawing takes them, worked out once. */
export interface Graph<State extends Json, Move extends Json> {
  readonly graph: StateGraph<State, Move>;
  readonly layers: readonly (readonly Placed<State>[])[];
}

interface Step<Scene, State extends Json, Move extends Json> {
  readonly name: string;
  readonly scene: Scene;
  readonly position: State;
  /** The step's moves, from the scene's own state to the position. */
  readonly trail: Trail<State, Move>;
  readonly fork: ReadonlyMap<number, Stage<State, Move>>;
  readonly path: readonly Stage<State, Move>[];
  readonly shows: readonly Showing[];
  readonly parts: readonly string[];
  readonly hidden: readonly string[];
  readonly graph?: Graph<State, Move>;
}

export type Taken<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly message: string };

const at = (pointer: string): string => `#/params/segment${pointer}`;

/** What a move does to the distance to the goal, from a state at a distance to one at another. */
export function outcome(from: number | null, to: number | null): Outcome {
  if (to === null) return "unreachable";
  if (from === null || to < from) return "closer";
  return to === from ? "same" : "farther";
}

/**
 * The whole state graph of a scene, read from its JSON, with its layers; undefined where the kind
 * refuses the scene or its graph passes one of the kind's limits.
 */
export function sceneGraph<Scene, State extends Json, Move extends Json>(
  kind: Kind<Scene, State, Move>,
  input: unknown,
  seed: string,
): Graph<State, Move> | undefined {
  const built = stateGraph(kind, input, seed);
  if (!built.ok) return undefined;
  const { graph } = built;
  const layers = graph.layers.map((layer) =>
    layer.map((index) => {
      const node = graph.nodes[index] as StateNode<State, Move>;
      return { state: node.state, distance: node.distance };
    }),
  );
  return { graph, layers };
}

/**
 * What the solver computes at a state from its scene's whole graph: what the key asks, the distance
 * to the goal and to any state that meets it, each move with its outcome, the best path and the
 * layers; undefined where the graph lacks the state.
 */
export function answersAt<State extends Json, Move extends Json>(
  { graph, layers }: Graph<State, Move>,
  state: State,
): Answers<State, Move> | undefined {
  const node = graph.at(state);
  if (node === undefined) return undefined;
  const next: Next<State, Move>[] = node.next.map(({ move, to }) => {
    const reached = graph.nodes[to] as StateNode<State, Move>;
    return {
      move,
      state: reached.state,
      distance: reached.distance,
      outcome: outcome(node.distance, reached.distance),
    };
  });
  // The best path takes, from each state, the first move in the kind's order that brings the
  // goal one move closer, as a proof's path follows the kind's order.
  const best: Stage<State, Move>[] = [];
  for (let current = node; current.distance !== null && current.distance > 0; ) {
    const distance = current.distance;
    // A state at a distance has a move to one a move closer: its distance was found by one.
    const edge = current.next.find(
      ({ to }) => graph.nodes[to]?.distance === distance - 1,
    ) as Edge<Move>;
    current = graph.nodes[edge.to] as StateNode<State, Move>;
    best.push({ move: edge.move, state: current.state });
  }
  return {
    asks: graph.asks,
    distance: node.distance,
    nearest: node.nearest,
    next,
    best,
    layers,
  };
}

/** A lesson's segment, read and played. */
export class Walkthrough<Scene, State extends Json, Move extends Json> {
  readonly #steps: readonly Step<Scene, State, Move>[];

  private constructor(steps: readonly Step<Scene, State, Move>[]) {
    this.#steps = steps;
  }

  /**
   * Reads a segment by the kind: each scene by its schema, each step's moves, its fork's moves and
   * its path by its rules, and on each scene with a goal that a step names its whole state graph,
   * which must be within the kind's limits. A move is played at the count of moves before it, as a
   * module's build plays it, so the state a view lays is the one the build checked, whatever the
   * widget's version. Gives the first thing the kind refuses, with its JSON Pointer in init.
   */
  static read<Scene, State extends Json, Move extends Json>(
    kind: Kind<Scene, State, Move>,
    segment: Segment,
    seed: string,
  ): Taken<Walkthrough<Scene, State, Move>> {
    const scenes = new Map<string, Scene>();
    for (const [name, input] of Object.entries(segment.scenes)) {
      const read = kind.read(input);
      if (!read.ok) {
        const [error] = read.errors;
        const where =
          error === undefined ? "" : `: ${error.message} at ${at(`/scenes/${name}${error.path}`)}`;
        return { ok: false, message: `the scene ${name} fails the kind's schema${where}` };
      }
      scenes.set(name, read.scene);
    }
    const graphs = new Map<string, Graph<State, Move> | undefined>();
    const steps: Step<Scene, State, Move>[] = [];
    for (const [index, view] of segment.steps.entries()) {
      const step = Walkthrough.#step(kind, scenes, graphs, segment, index, view, seed);
      if (!step.ok) return step;
      steps.push(step.value);
    }
    return { ok: true, value: new Walkthrough(steps) };
  }

  static #step<Scene, State extends Json, Move extends Json>(
    kind: Kind<Scene, State, Move>,
    scenes: ReadonlyMap<string, Scene>,
    graphs: Map<string, Graph<State, Move> | undefined>,
    segment: Segment,
    index: number,
    view: StepView,
    seed: string,
  ): Taken<Step<Scene, State, Move>> {
    const here = `/steps/${index}`;
    const scene = scenes.get(view.scene);
    if (scene === undefined) {
      return {
        ok: false,
        message: `the segment has no scene ${view.scene} at ${at(`${here}/scene`)}`,
      };
    }
    const refused = (pointer: string, reason: string): Taken<never> => ({
      ok: false,
      message: `the kind's rules refuse the move, ${reason}, at ${at(pointer)}`,
    });
    const from = kind.start(scene);
    let position = from;
    const made: Stage<State, Move>[] = [];
    const moves = view.moves as Move[];
    for (const [i, move] of moves.entries()) {
      const played = kind.play(scene, position, move, { version: i, seed });
      if (!played.ok) return refused(`${here}/moves/${i}`, played.reason);
      position = played.state;
      made.push({ move, state: position });
    }
    const trail = { from, moves: made };
    const fork = new Map<number, Stage<State, Move>>();
    for (const [i, { option, move }] of (view.fork ?? []).entries()) {
      if (fork.has(option)) {
        return {
          ok: false,
          message: `the fork gives the option ${option} twice at ${at(`${here}/fork/${i}`)}`,
        };
      }
      const played = kind.play(scene, position, move as Move, { version: moves.length, seed });
      if (!played.ok) return refused(`${here}/fork/${i}/move`, played.reason);
      fork.set(option, { move: move as Move, state: played.state });
    }
    const path: Stage<State, Move>[] = [];
    let state = position;
    for (const [i, move] of ((view.path ?? []) as Move[]).entries()) {
      const played = kind.play(scene, state, move, { version: moves.length + i, seed });
      if (!played.ok) return refused(`${here}/path/${i}`, played.reason);
      state = played.state;
      path.push({ move, state });
    }
    const shows = view.solver ?? [];
    if (!kind.hasGoal(scene)) {
      if (shows.length > 0) {
        return {
          ok: false,
          message: `the solver has nothing to show on a scene with no goal at ${at(`${here}/solver`)}`,
        };
      }
      return {
        ok: true,
        value: {
          name: view.scene,
          scene,
          position,
          trail,
          fork,
          path,
          shows,
          parts: view.parts ?? [],
          hidden: view.hidden ?? [],
        },
      };
    }
    if (!graphs.has(view.scene)) {
      graphs.set(view.scene, sceneGraph(kind, segment.scenes[view.scene], seed));
    }
    const graph = graphs.get(view.scene);
    if (graph === undefined) {
      return {
        ok: false,
        message: `the scene ${view.scene} passes the kind's limit of states or of work at ${at(`/scenes/${view.scene}`)}`,
      };
    }
    return {
      ok: true,
      value: {
        name: view.scene,
        scene,
        position,
        trail,
        fork,
        path,
        shows,
        parts: view.parts ?? [],
        hidden: view.hidden ?? [],
        graph,
      },
    };
  }

  /** The number of steps. */
  get length(): number {
    return this.#steps.length;
  }

  /**
   * The view of a step laid, with the move of the fork's option picked; undefined where the
   * segment has no such step, or the step's fork no option of the place with a move.
   */
  lay(step: number, option?: number): Laid<Scene, State, Move> | undefined {
    const found = this.#steps[step];
    if (found === undefined) return undefined;
    const base = { step, name: found.name, scene: found.scene };
    if (option === undefined) return { ...base, state: found.position, trail: found.trail };
    const played = found.fork.get(option);
    if (played === undefined) return undefined;
    const { from, moves } = found.trail;
    return { ...base, option, state: played.state, trail: { from, moves: [...moves, played] } };
  }

  /** The lesson the drawing shows at a state, on the view laid. */
  lesson(laid: Laid<Scene, State, Move>, state: State): Lesson<State, Move> {
    const step = this.#steps[laid.step] as Step<Scene, State, Move>;
    const key = canonicalKey(state);
    const graph = step.graph;
    const from = graph?.graph.at(step.position);
    const fork: ForkStage<State, Move>[] = [...step.fork].map(([option, played]) => {
      const to = graph?.graph.at(played.state);
      return from === undefined || to === undefined
        ? { option, ...played }
        : { option, ...played, outcome: outcome(from.distance, to.distance) };
    });
    const solver = graph === undefined ? undefined : Walkthrough.#solver(graph, step.shows, state);
    return {
      step: laid.step,
      scene: laid.name,
      ...(laid.option === undefined ? {} : { option: laid.option }),
      position: step.position,
      path: step.path,
      fork,
      parts: key === canonicalKey(laid.state) ? step.parts : [],
      hidden: step.hidden,
      ...(solver === undefined ? {} : { solver }),
    };
  }

  /**
   * The graph of the scene a view laid, built at init where a step names the scene and the scene
   * has a goal; undefined on a scene with no goal.
   */
  graph(laid: Laid<Scene, State, Move>): Graph<State, Move> | undefined {
    return this.#steps[laid.step]?.graph;
  }

  static #solver<State extends Json, Move extends Json>(
    graph: Graph<State, Move>,
    shows: readonly Showing[],
    state: State,
  ): Solver<State, Move> | undefined {
    const answers = answersAt(graph, state);
    return answers === undefined ? undefined : { shows, ...answers };
  }
}
