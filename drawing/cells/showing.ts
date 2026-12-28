// What the tutor's handles of cells show on the sheet, worked out with no DOM: the parts each move
// acts on, by which the solver's best path is numbered and each move's outcome marked, as every
// kind's drawing marks them. The drawing lays them; the shell decides who may ask.
import type { Move } from "../../kinds/cells/kind.js";
import type { State } from "../../kinds/cells/sheet.js";
import type { Answers, Lesson, Solver, Stage } from "../../shell/widget.js";
import type { SceneShowings } from "../handles.js";
import {
  allMarks,
  barLines,
  type Mark,
  solverMarks as marksOf,
  type Tutor as Shared,
  type Shown,
  type SolverWords,
} from "../solver.js";
import type { FlatShowing } from "./flatShowing.js";
import type { Picture } from "./picture.js";

import { redraws } from "./tableRectangle.js";

export {
  barLines,
  distanceLine,
  layerKeeper,
  layerOf,
  type Mark,
  type Shown,
  type SolverWords,
  solverLines,
} from "../solver.js";

/**
 * Where the tutor turns the canvas's eye: to a place, on the table or above, then to an azimuth or
 * an elevation, in radians.
 */
export interface TurnTo {
  readonly place?: "table" | "above";
  readonly azimuth?: number;
  readonly elevation?: number;
}

/**
 * What the drawing of cells shows for its kind's handles, beside the shell's highlights: the
 * switch of the names and the solver's answers on either drawing, the eye's turn on the table, and
 * the showings of a goal of things, read off the scene, on the flat panel.
 */
export interface Showings extends SceneShowings<FlatShowing> {
  /** Writes each cell's name in it, until clear. */
  names(): void;
  /**
   * Shows what the solver computed at the state of a version: it goes once the drawing lays
   * another version, and at clear.
   */
  solver(shown: Shown, answers: Answers<State, Move>, version: number): void;
  /**
   * Turns the eye of the table, which stays where it is turned until the learner or the tutor
   * turns it again.
   */
  turn(to: TurnTo): void;
}

/**
 * The parts a move acts on: the line a fold follows, the cell painted, punched or gone to, the
 * cells a figure is laid on or the cell it is lifted off, the two cells either side of a side cut,
 * the cell whose number a sieve counts out by, which a tap on it plays, or, of a width below a table
 * begun late, the cells whose numbers it goes into, and a rectangle's two corners.
 */
export function moveParts(shown: Picture, move: Move): readonly string[] {
  const [name] = Object.keys(move);
  const inner = (move as Record<string, Record<string, unknown>>)[name as string] ?? {};
  if (typeof inner.by === "number") {
    const { by } = inner;
    const { first } = shown;
    if (first === undefined) return [];
    if (by < first) {
      return shown.places
        .filter(({ number }) => number !== undefined && number % by === 0)
        .map(({ name }) => name);
    }
    const width = shown.places[by - first];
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
  if (typeof inner.from === "string" && typeof inner.to === "string") {
    return [...new Set([inner.from, inner.to])].filter((cell) =>
      shown.places.some((p) => p.name === cell),
    );
  }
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

// The parts of a stage's move on the sheet: a part that several moves act on — a line folded
// either way, a cell painted or punched — shows the best of their outcomes.
const partsOn =
  (shown: Picture) =>
  (stage: Stage<State, Move>): readonly string[] =>
    moveParts(shown, stage.move);

/**
 * The marks of the solver's showings on the sheet: each move's outcome on the parts it acts on,
 * then the best path, each part with the places of its moves along the path.
 */
export function solverMarks(
  shown: Picture,
  answers: Answers<State, Move>,
  shows: ReadonlySet<Shown>,
): readonly Mark[] {
  return marksOf(partsOn(shown), answers, shows);
}

/** What the tutor showed of the solver at a version: its answers and which showings it asked. */
export type Tutor = Shared<State, Move>;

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
  return allMarks(partsOn(shown), lesson, tutor, highlights, cursor);
}

/**
 * What the bar of cells says of the solver, as every kind's bar does, but on a rectangle drawn that
 * does not meet the goal where the scene's own state reaches it: the solver tries no move from it,
 * so in place of the goal out of reach, and where the best path or the outcomes are shown, which
 * have no move to mark, it says to draw the rectangle again.
 */
export function cellsBarLines(
  said: SolverWords & { readonly redraw: string },
  lesson: Solver<State, Move> | undefined,
  tutor: Tutor | undefined,
  here: (layers: Answers<State, Move>["layers"]) => number,
  state: State,
): readonly string[] {
  const lines = barLines(said, lesson, tutor, here);
  const answers = tutor?.answers ?? lesson;
  if (answers === undefined || !redraws(answers, state)) return lines;
  const shows: readonly string[] = [...(tutor?.shows ?? []), ...(lesson?.shows ?? [])];
  const asked = ["distance", "best_path", "outcomes"].some((shown) => shows.includes(shown));
  const rest = lines.filter((line) => line !== said.unreachable);
  return asked ? [said.redraw, ...rest] : rest;
}
