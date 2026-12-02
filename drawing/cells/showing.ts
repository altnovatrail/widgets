// What the tutor's handles of cells show on the sheet, worked out with no DOM: the parts each move
// acts on, the solver's best path numbered and each move's outcome as marks, and the words the bar
// says of the distance and the graph. The drawing lays them; the shell decides who may ask.
import { canonicalKey } from "../../cores/key.js";
import type { Move } from "../../kinds/cells/kind.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { Answers, Outcome, Placed, Solver } from "../../shell/widget.js";
import type { Picture } from "./picture.js";

/** A showing of the solver that a handle asks the drawing for. */
export type Shown = "best_path" | "outcomes" | "distance" | "graph";

/** What the drawing of cells shows for its kind's handles, beside the shell's highlights. */
export interface Showings {
  /** Writes each cell's name in it, until clear. */
  names(): void;
  /**
   * Shows what the solver computed at the state of a version: it goes once the drawing lays
   * another version, and at clear.
   */
  solver(shown: Shown, answers: Answers<State, Move>, version: number): void;
}

/** A mark on a part: what it says, as a class of the look, and a label written beside it. */
export interface Mark {
  readonly id: string;
  readonly kind: string;
  readonly label?: string;
}

/** The parts a move acts on: the line a fold follows, the cell painted, punched or gone to. */
export function moveParts(shown: Picture, move: Move): readonly string[] {
  const [name] = Object.keys(move);
  const inner = (move as Record<string, Record<string, unknown>>)[name as string] ?? {};
  const fold = inner.fold as { line?: unknown } | undefined;
  const punch = inner.punch as { cell?: unknown } | undefined;
  const found = [inner.line, inner.cell, inner.to, fold?.line, punch?.cell].find(
    (value): value is string => typeof value === "string",
  );
  return found === undefined ||
    (!shown.places.some((p) => p.name === found) && !shown.lines.some((l) => l.name === found))
    ? []
    : [found];
}

// Best first: a part that several moves act on — a line folded either way, a cell painted or
// punched — shows the best of their outcomes.
const rank: Record<Outcome, number> = { closer: 0, same: 1, farther: 2, unreachable: 3 };

/**
 * The marks of the solver's showings: each move's outcome on the parts it acts on, then the best
 * path, each part with the places of its moves along the path.
 */
export function solverMarks(
  shown: Picture,
  answers: Answers<State, Move>,
  shows: ReadonlySet<Shown>,
): readonly Mark[] {
  const marks: Mark[] = [];
  if (shows.has("outcomes")) {
    const best = new Map<string, Outcome>();
    for (const next of answers.next) {
      for (const id of moveParts(shown, next.move)) {
        const had = best.get(id);
        if (had === undefined || rank[next.outcome] < rank[had]) best.set(id, next.outcome);
      }
    }
    for (const [id, outcome] of best) marks.push({ id, kind: `outcome ${outcome}` });
  }
  if (shows.has("best_path")) {
    const numbers = new Map<string, number[]>();
    answers.best.forEach((stage, i) => {
      for (const id of moveParts(shown, stage.move)) {
        numbers.set(id, [...(numbers.get(id) ?? []), i + 1]);
      }
    });
    for (const [id, at] of numbers) marks.push({ id, kind: "path", label: at.join(" ") });
  }
  return marks;
}

/** The layer of the graph a state lies in, by its canonical key; -1 where none holds it. */
export function layerOf(layers: readonly (readonly Placed<State>[])[], state: State): number {
  const key = canonicalKey(state);
  return layers.findIndex((layer) => layer.some((placed) => canonicalKey(placed.state) === key));
}

/** The bar's words of the solver: what a lesson's step or the tutor asks it to say. */
export interface SolverWords {
  distance(n: number): string;
  readonly unreachable: string;
  readonly layered: string;
}

/**
 * What the bar says of the solver, where a lesson's step or the tutor asks: the tutor's answers
 * where it showed any, else the step's; the layer the state lies in looked up only where the graph
 * is said, since a graph may hold the kind's limit of states.
 */
export function barLines(
  said: SolverWords,
  lesson: Solver<State, Move> | undefined,
  tutor: { readonly answers: Answers<State, Move>; readonly shows: ReadonlySet<Shown> } | undefined,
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

/**
 * What the bar says of the solver: the distance to the goal, and the count of states in each layer
 * of the graph, the layer the state lies in bracketed.
 */
export function solverLines(
  said: SolverWords,
  answers: Answers<State, Move> | undefined,
  say: { readonly distance: boolean; readonly graph: boolean },
  here: number,
): readonly string[] {
  if (answers === undefined) return [];
  const lines: string[] = [];
  if (say.distance) {
    lines.push(answers.distance === null ? said.unreachable : said.distance(answers.distance));
  }
  if (say.graph) {
    const counts = answers.layers.map((layer, i) =>
      i === here ? `[${layer.length}]` : String(layer.length),
    );
    lines.push(`${said.layered}: ${counts.join(" · ")}`);
  }
  return lines;
}
