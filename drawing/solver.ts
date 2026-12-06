// What a kind's drawing shows of the solver, the same for every kind and worked out with no DOM:
// the marks of the best path and of each move's outcome on the parts the kind says a move acts on,
// the layer of the graph a state lies in, and the lines its bar says of the distance and the
// graph, a lesson's step's or the tutor's. A kind gives the parts of a move and the words; the
// drawing lays the marks and the lines.
import { canonicalKey } from "../cores/key.js";
import type { Json } from "../cores/kind.js";
import type { Answers, Lesson, Outcome, Placed, Solver, Stage } from "../shell/widget.js";

/** A showing of the solver that a handle asks the drawing for. */
export type Shown = "best_path" | "outcomes" | "distance" | "graph";

/** A mark on a part: what it says, as a class of the look, and a label written beside it. */
export interface Mark {
  readonly id: string;
  readonly kind: string;
  readonly label?: string;
}

/**
 * The parts a move acts on, given with the state it leads to, by the IDs the drawing gives them;
 * and the state it is played from where that is not the state the drawing lays, as a later move of
 * the best path is played from the state the one before it leads to.
 */
export type PartsOf<State extends Json, Move extends Json> = (
  stage: Stage<State, Move>,
  from?: State,
) => readonly string[];

// Best first: a part that several moves act on shows the best of their outcomes.
const rank: Record<Outcome, number> = { closer: 0, same: 1, farther: 2, unreachable: 3 };

/**
 * The marks of the solver's showings: each move's outcome on the parts it acts on, then the best
 * path, each part with the places of its moves along the path.
 */
export function solverMarks<State extends Json, Move extends Json>(
  partsOf: PartsOf<State, Move>,
  answers: Answers<State, Move>,
  shows: ReadonlySet<Shown>,
): readonly Mark[] {
  const marks: Mark[] = [];
  if (shows.has("outcomes")) {
    const best = new Map<string, Outcome>();
    for (const next of answers.next) {
      for (const id of partsOf(next)) {
        const had = best.get(id);
        if (had === undefined || rank[next.outcome] < rank[had]) best.set(id, next.outcome);
      }
    }
    for (const [id, outcome] of best) marks.push({ id, kind: `outcome ${outcome}` });
  }
  if (shows.has("best_path")) {
    const numbers = new Map<string, number[]>();
    answers.best.forEach((stage, i) => {
      for (const id of partsOf(stage, answers.best[i - 1]?.state)) {
        numbers.set(id, [...(numbers.get(id) ?? []), i + 1]);
      }
    });
    for (const [id, at] of numbers) marks.push({ id, kind: "path", label: at.join(" ") });
  }
  return marks;
}

/** What the tutor showed of the solver at a version: its answers and which showings it asked. */
export interface Tutor<State extends Json, Move extends Json> {
  readonly answers: Answers<State, Move>;
  readonly shows: ReadonlySet<Shown>;
}

/**
 * Every mark a drawing shows, in the order it lays them, the last over the others: the lesson's
 * parts, its next move where the step shows the best path, the solver's showings, the tutor's
 * highlights, and the keyboard's part.
 */
export function allMarks<State extends Json, Move extends Json>(
  partsOf: PartsOf<State, Move>,
  lesson: Lesson<State, Move> | undefined,
  tutor: Tutor<State, Move> | undefined,
  highlights: readonly string[],
  cursor: string | undefined,
): readonly Mark[] {
  const marks: Mark[] = (lesson?.parts ?? []).map((id) => ({ id, kind: "lesson" }));
  const next = lesson?.solver?.shows.includes("best_path") ? lesson.solver.best[0] : undefined;
  if (next !== undefined) {
    for (const id of partsOf(next)) marks.push({ id, kind: "hint" });
  }
  if (tutor !== undefined) marks.push(...solverMarks(partsOf, tutor.answers, tutor.shows));
  for (const id of highlights) marks.push({ id, kind: "highlight" });
  if (cursor !== undefined) marks.push({ id: cursor, kind: "cursor" });
  return marks;
}

/** The layer of the graph a state lies in, by its canonical key; -1 where none holds it. */
export function layerOf<State extends Json>(
  layers: readonly (readonly Placed<State>[])[],
  state: State,
): number {
  const key = canonicalKey(state);
  return layers.findIndex((layer) => layer.some((placed) => canonicalKey(placed.state) === key));
}

/**
 * The layer of a graph the state of a view lies in, found once for each view and graph: a graph
 * may hold the kind's limit of states, too many to key again at each frame.
 */
export function layerKeeper<State extends Json>(): (
  view: object,
  state: State,
  layers: readonly (readonly Placed<State>[])[],
) => number {
  let kept:
    | { view: object; layers: readonly (readonly Placed<State>[])[]; index: number }
    | undefined;
  return (view, state, layers) => {
    if (kept?.view !== view || kept.layers !== layers) {
      kept = { view, layers, index: layerOf(layers, state) };
    }
    return kept.index;
  };
}

/** The bar's words of the solver: what a lesson's step or the tutor asks it to say. */
export interface SolverWords {
  distance(n: number): string;
  readonly unreachable: string;
  /** The moves to the nearest state a count counts, 0 on one. */
  counted(n: number): string;
  readonly noneCounted: string;
  /**
   * Where the key is read off the scene — a part, a value, values, or that the clues leave the
   * answer open, "It cannot be told" — and no move leads to a state that
   * meets the goal: the answer stands, though no move shows it.
   */
  readonly readOff: string;
  /** The moves to a state of a maximum's or a minimum's extreme measure, 0 on one. */
  best(n: number): string;
  /** The goal met on a maximum or a minimum where its extreme can no longer be reached. */
  readonly metShort: string;
  /** The goal still within reach on a maximum or a minimum, but only short of its extreme. */
  readonly short: string;
  readonly layered: string;
}

/**
 * What the bar says of the distance, in the words of what the key asks: a count leads to a state
 * counted, a maximum or a minimum to its extreme, and where that is lost while the goal is met or
 * still within reach, it says so rather than that the goal cannot be reached; a key read off the
 * scene that no move reaches stands, and it says so.
 */
export function distanceLine<State extends Json, Move extends Json>(
  said: SolverWords,
  answers: Answers<State, Move>,
): string {
  const { asks, distance, nearest } = answers;
  if (asks === "count") return distance === null ? said.noneCounted : said.counted(distance);
  const read = asks === "parts" || asks === "value" || asks === "values" || asks === "untold";
  if (read && distance === null) {
    return said.readOff;
  }
  if (asks === "max" || asks === "min") {
    if (distance !== null) return said.best(distance);
    if (nearest !== null) return nearest === 0 ? said.metShort : said.short;
  }
  return distance === null ? said.unreachable : said.distance(distance);
}

/**
 * What the bar says of the solver: the distance to the goal, and the count of states in each layer
 * of the graph, the layer the state lies in bracketed.
 */
export function solverLines<State extends Json, Move extends Json>(
  said: SolverWords,
  answers: Answers<State, Move> | undefined,
  say: { readonly distance: boolean; readonly graph: boolean },
  here: number,
): readonly string[] {
  if (answers === undefined) return [];
  const lines: string[] = [];
  if (say.distance) {
    lines.push(distanceLine(said, answers));
  }
  if (say.graph) {
    const counts = answers.layers.map((layer, i) =>
      i === here ? `[${layer.length}]` : String(layer.length),
    );
    lines.push(`${said.layered}: ${counts.join(" · ")}`);
  }
  return lines;
}

/**
 * What the bar says of the solver, where a lesson's step or the tutor asks: the tutor's answers
 * where it showed any, else the step's; the layer the state lies in looked up only where the graph
 * is said, since a graph may hold the kind's limit of states.
 */
export function barLines<State extends Json, Move extends Json>(
  said: SolverWords,
  lesson: Solver<State, Move> | undefined,
  tutor: Tutor<State, Move> | undefined,
  here: (layers: Answers<State, Move>["layers"]) => number,
): readonly string[] {
  const answers = tutor?.answers ?? lesson;
  const asked = (shown: "distance" | "graph") =>
    tutor?.shows.has(shown) === true || lesson?.shows.includes(shown) === true;
  const say = { distance: asked("distance"), graph: asked("graph") };
  return solverLines(
    said,
    answers,
    say,
    say.graph && answers !== undefined ? here(answers.layers) : -1,
  );
}
