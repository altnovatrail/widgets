// What the tutor's handles of cells show on the sheet, worked out with no DOM: the parts each move
// acts on, the solver's best path numbered and each move's outcome as marks, and the words the bar
// says of the distance and the graph. The drawing lays them; the shell decides who may ask.
import { canonicalKey } from "../../cores/key.js";
import type { Move } from "../../kinds/cells/kind.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { Answers, Lesson, Outcome, Placed, Solver } from "../../shell/widget.js";
import type { Picture } from "./picture.js";

/**
 * Where the tutor turns the canvas's eye: to a place, on the table or above, then to an azimuth or
 * an elevation, in radians.
 */
export interface TurnTo {
  readonly place?: "table" | "above";
  readonly azimuth?: number;
  readonly elevation?: number;
}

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
  /** Turns the eye, which stays where it is turned until the learner or the tutor turns it again. */
  turn(to: TurnTo): void;
}

/** A mark on a part: what it says, as a class of the look, and a label written beside it. */
export interface Mark {
  readonly id: string;
  readonly kind: string;
  readonly label?: string;
}

/**
 * The parts a move acts on: the line a fold follows, the cell painted, punched or gone to, the
 * cells a figure is laid on or the cell it is lifted off, the two cells either side of a side cut,
 * the cell whose number a sieve counts out by, which a tap on it plays.
 */
export function moveParts(shown: Picture, move: Move): readonly string[] {
  const [name] = Object.keys(move);
  const inner = (move as Record<string, Record<string, unknown>>)[name as string] ?? {};
  if (typeof inner.by === "number") {
    const width = shown.first === undefined ? undefined : shown.places[inner.by - shown.first];
    return width === undefined ? [] : [width.name];
  }
  const lay = inner.lay as { cells?: unknown } | undefined;
  if (Array.isArray(lay?.cells)) {
    return lay.cells.filter(
      (cell): cell is string =>
        typeof cell === "string" && shown.places.some((p) => p.name === cell),
    );
  }
  if (typeof inner.side === "string") return sideParts(shown, inner.side);
  const fold = inner.fold as { line?: unknown } | undefined;
  const punch = inner.punch as { cell?: unknown } | undefined;
  const lift = inner.lift as { cell?: unknown } | undefined;
  const found = [inner.line, inner.cell, inner.to, fold?.line, punch?.cell, lift?.cell].find(
    (value): value is string => typeof value === "string",
  );
  return found === undefined ||
    (!shown.places.some((p) => p.name === found) && !shown.lines.some((l) => l.name === found))
    ? []
    : [found];
}

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// The cells either side of a side by its name, "v2:B" between B2 and B3, those on the sheet.
function sideParts(shown: Picture, side: string): readonly string[] {
  const [line = "", place = ""] = side.split(":");
  const k = Number(line.slice(1));
  const [rows, cols] = [shown.rows, shown.cols];
  const at = (row: number, col: number) =>
    row >= 0 && row < rows && col >= 0 && col < cols ? [shown.places[row * cols + col]?.name] : [];
  const cells = line.startsWith("v")
    ? [...at(letters.indexOf(place), k - 1), ...at(letters.indexOf(place), k)]
    : [...at(k - 1, Number(place) - 1), ...at(k, Number(place) - 1)];
  return cells.filter((cell): cell is string => cell !== undefined);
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
  /** The moves to the nearest state a count counts, 0 on one. */
  counted(n: number): string;
  readonly noneCounted: string;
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
 * still within reach, it says so rather than that the goal cannot be reached.
 */
export function distanceLine(said: SolverWords, answers: Answers<State, Move>): string {
  const { asks, distance, nearest } = answers;
  if (asks === "count") return distance === null ? said.noneCounted : said.counted(distance);
  if (asks === "max" || asks === "min") {
    if (distance !== null) return said.best(distance);
    if (nearest !== null) return nearest === 0 ? said.metShort : said.short;
  }
  return distance === null ? said.unreachable : said.distance(distance);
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

/** What the tutor showed of the solver at a version: its answers and which showings it asked. */
export interface Tutor {
  readonly answers: Answers<State, Move>;
  readonly shows: ReadonlySet<Shown>;
}

/**
 * Every mark the sheet shows, in the order it lays them, the last over the others: the lesson's
 * parts, its next move where the step shows the best path, the solver's showings, the tutor's
 * highlights, and the keyboard's cell.
 */
export function sheetMarks(
  shown: Picture,
  lesson: Lesson<State, Move> | undefined,
  tutor: Tutor | undefined,
  highlights: readonly string[],
  cursor: string | undefined,
): readonly Mark[] {
  const marks: Mark[] = (lesson?.parts ?? []).map((id) => ({ id, kind: "lesson" }));
  const next = lesson?.solver?.shows.includes("best_path")
    ? lesson.solver.best[0]?.move
    : undefined;
  if (next !== undefined) {
    for (const id of moveParts(shown, next)) marks.push({ id, kind: "hint" });
  }
  if (tutor !== undefined) marks.push(...solverMarks(shown, tutor.answers, tutor.shows));
  for (const id of highlights) marks.push({ id, kind: "highlight" });
  if (cursor !== undefined) marks.push({ id: cursor, kind: "cursor" });
  return marks;
}

/**
 * The layer of a graph the state of a view lies in, found once for each view and graph: a graph
 * may hold the kind's limit of states, too many to key again at each frame.
 */
export function layerKeeper(): (
  view: object,
  state: State,
  layers: Answers<State, Move>["layers"],
) => number {
  let kept: { view: object; layers: Answers<State, Move>["layers"]; index: number } | undefined;
  return (view, state, layers) => {
    if (kept?.view !== view || kept.layers !== layers) {
      kept = { view, layers, index: layerOf(layers, state) };
    }
    return kept.index;
  };
}
