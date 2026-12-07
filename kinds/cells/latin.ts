// The goal of a latin square: each thing of Pip's box once in every row and every column of a
// square sheet, some given, the rest to fill, and one empty cell asked, the "?". What goes on the
// "?" is a problem of the core of constraints — a variable for each cell the sheet leaves empty,
// its values the things of the box; no two alike in a row or a column, the things given kept out;
// the cells of a frame adding up to its sum —, so the answer comes with the derivation by steps
// that a hint and a walkthrough show: a cell by its name and the lines that fix it. The key is the
// thing's part, or its number where the things are cards of numbers.
import {
  type Constraint,
  constraintsLimit,
  type Problem,
  type Step,
  tell,
} from "../../cores/constraints.js";
import { object } from "../../cores/json.js";
import { canonicalKey } from "../../cores/key.js";
import type { Json } from "../../cores/kind.js";
import { columnCells, FILL, type FillOptions, filledOf, heldAt, rowCells, toFill } from "./fill.js";
import type { Goal } from "./operation.js";
import { thingKey } from "./position.js";
import { cellName, type Sheet } from "./sheet.js";
import { cardOf, framePart } from "./square.js";
import { thingIn, thingPart } from "./things.js";

/** A row or a column of the square: its ID, which a step names it by, and its cells. */
interface Line {
  readonly id: string;
  readonly cells: readonly number[];
}

/** The rows from the top, "row-A", then the columns from the left, "column-1". */
function linesOf(sheet: Sheet): Line[] {
  const rows = Array.from({ length: sheet.rows }, (_, row) => ({
    id: `row-${cellName(sheet, row * sheet.cols).charAt(0)}`,
    cells: rowCells(sheet, row),
  }));
  const columns = Array.from({ length: sheet.cols }, (_, column) => ({
    id: `column-${column + 1}`,
    cells: columnCells(sheet, column),
  }));
  return [...rows, ...columns];
}

/** A square as the goal reads it: the box, its things as the core's numbers, and the "?". */
export interface Square {
  readonly box: readonly string[];
  /**
   * The number each thing of the box is to the core, in the box's order: a card's own number where
   * every thing is a card, so that a frame adds them up, else the thing's place in the box from 1.
   */
  readonly values: readonly number[];
  /** Whether the things are cards of numbers: the key is then a number, not a part. */
  readonly digits: boolean;
  /** The cell asked, by its index. */
  readonly asked: number;
}

/** The core's number of a thing of the box, by its ID. */
const numberOf = (square: Square, id: string): number =>
  square.values[square.box.indexOf(id)] as number;

/**
 * The square as a problem of the core: a variable for each cell to fill, in reading order, whose
 * values are the box's things; for each row, then each column, the things it gives kept out of
 * each of its cells to fill, `out`, and no two of those alike, `distinct`, each a clue named by
 * the line; then for each frame the sum left to its cells to fill, `sum`, named by the frame. The
 * things a line gives are a clue of the line, not a narrowed domain, so a step names the line.
 */
export function latinProblem(
  sheet: Sheet,
  square: Square,
): { problem: Problem; clues: string[]; cells: number[] } {
  const number = (id: string): number => numberOf(square, id);
  const cells = Array.from({ length: sheet.rows * sheet.cols }, (_, cell) => cell).filter((cell) =>
    toFill(sheet, cell),
  );
  const variable = new Map(cells.map((cell, index) => [cell, index]));
  const free = (line: readonly number[]): number[] =>
    line.flatMap((cell) => variable.get(cell) ?? []);
  const given = (line: readonly number[]): number[] =>
    line.flatMap((cell) => {
      const id = thingIn(sheet, cell);
      return id === undefined ? [] : [number(id)];
    });
  const constraints: Constraint[] = [];
  const clues: string[] = [];
  for (const line of linesOf(sheet)) {
    const values = given(line.cells).sort((a, b) => a - b);
    const variables = free(line.cells);
    for (const each of values.length > 0 ? variables : []) {
      constraints.push({ kind: "out", variable: each, values });
      clues.push(line.id);
    }
    if (variables.length > 1) {
      constraints.push({ kind: "distinct", variables });
      clues.push(line.id);
    }
  }
  for (const frame of sheet.frames ?? []) {
    const variables = free(frame.cells);
    if (variables.length === 0) continue;
    const total = given(frame.cells).reduce((sum, value) => sum - value, frame.sum);
    constraints.push({ kind: "sum", variables, total });
    clues.push(framePart(frame.id));
  }
  const domain = [...square.values].sort((a, b) => a - b);
  return { problem: { domains: cells.map(() => domain), constraints }, clues, cells };
}

/**
 * Why the sheet and the box make no latin square, told before the core is asked: the core's
 * problem holds the things given as clues of the cells to fill, so what the given things break by
 * themselves it would not see. Undefined where they make one.
 */
function squareFault(sheet: Sheet, box: readonly string[]): string | undefined {
  if (sheet.rows !== sheet.cols || sheet.rows !== box.length) {
    return `a square of as many rows and columns as the box has things: a sheet of ${sheet.rows} × ${sheet.cols} and a box of ${box.length}`;
  }
  if (sheet.holes.size > 0) return "a hole in the square: every row and column holds each thing";
  const alike = alikeIn(sheet, box);
  if (alike !== undefined) {
    return `${alike[0]} and ${alike[1]} of the box look alike: a line would show one look twice`;
  }
  for (const [cell, id] of sheet.holds ?? []) {
    if (!box.includes(id)) {
      return `${cellName(sheet, cell)} holds ${id}, no thing of the box: a line holds each thing of the box once`;
    }
  }
  for (const line of linesOf(sheet)) {
    const held = line.cells.flatMap((cell) => thingIn(sheet, cell) ?? []);
    const twice = held.find((id, i) => held.indexOf(id) < i);
    if (twice !== undefined) return `${line.id} gives ${twice} twice`;
  }
  return undefined;
}

/**
 * Two things of the box no learner tells apart, or undefined: two cards of one number, dots or a
 * numeral, or two of one look. A filling would hold each once and show the look twice in a line.
 */
function alikeIn(sheet: Sheet, box: readonly string[]): [string, string] | undefined {
  const looks = box.map((id) => {
    const thing = sheet.things?.get(id);
    const card = cardOf(thing);
    return card === undefined ? canonicalKey(thing as Json) : `card ${card}`;
  });
  const second = looks.findIndex((look, i) => looks.indexOf(look) < i);
  return second < 0
    ? undefined
    : [box[looks.indexOf(looks[second] as string)] as string, box[second] as string];
}

/** The box's things as the core's numbers: see Square. */
function valuesOf(sheet: Sheet, box: readonly string[]): { values: number[]; digits: boolean } {
  const numbers = box.flatMap((id) => cardOf(sheet.things?.get(id)) ?? []);
  const digits = numbers.length === box.length;
  return { values: digits ? numbers : box.map((_, i) => i + 1), digits };
}

/** A frame the sheet fills whole with numbers that add up to another sum, or undefined. */
function frameFault(sheet: Sheet): string | undefined {
  for (const frame of sheet.frames ?? []) {
    const held = frame.cells.flatMap((cell) => thingIn(sheet, cell) ?? []);
    if (held.length < frame.cells.length) continue;
    // A sheet with frames holds cards of numbers alone, as it is read.
    const sum = held.reduce((total, id) => total + (cardOf(sheet.things?.get(id)) as number), 0);
    if (sum !== frame.sum) return `the frame ${frame.id} holds ${sum}, not ${frame.sum}`;
  }
  return undefined;
}

export interface Latin extends Square {
  /** The clue of each constraint of the problem, by its index: a line's ID or a frame's part. */
  readonly clues: readonly string[];
  /** The cells to fill, the problem's variables, in reading order. */
  readonly cells: readonly number[];
  /** The thing on the "?", as the core's number, and the derivation that tells it. */
  readonly answer: number;
  readonly steps: readonly Step[];
}

/** The ID of the thing a number of the core stands for. */
const thingOf = (square: Square, value: number): string =>
  square.box[square.values.indexOf(value)] as string;

/** A step of the derivation as the witness writes it: the cell, things by their IDs or numbers. */
function stepJson(sheet: Sheet, goal: Latin, step: Step): Json {
  const shown = (values: readonly number[]): Json =>
    goal.digits ? [...values] : values.map((value) => thingOf(goal, value));
  const json: Record<string, Json> = {
    cell: cellName(sheet, goal.cells[step.variable] as number),
    lost: shown(step.lost),
    left: shown(step.left),
  };
  if ("by" in step) json.by = [...new Set(step.by.map((index) => goal.clues[index] as string))];
  else json.tried = step.tried.map((inner) => stepJson(sheet, goal, inner));
  return json;
}

export const latin: Goal<Latin> = {
  name: "latin",
  schema: {
    description:
      'The thing that goes on the "?" of a latin square: the sheet a square of as many rows and columns as the box of fill has things, with no hole, each thing of the box once in every row and every column, the cells of a frame adding up to its sum. The key is read off the scene by the core of constraints with the derivation that tells it: the thing\'s part, thing-<id>, or its number where the things of the box are cards of numbers. A square no filling fits, or two fillings that differ on the "?", is refused. A state meets the goal where the "?" holds the thing, no row or column holds a thing twice and no frame filled whole adds up to another sum. The scene allows the operation fill; no parameters.',
    type: "object",
    unevaluatedProperties: false,
  },
  key: thingKey,

  read(value, sheet, path, errors, operations) {
    const before = errors.length;
    object(value, path, errors, []);
    const filling = operations.get(FILL) as FillOptions | undefined;
    if (!operations.has(FILL)) {
      errors.push({
        path,
        message: "the scene allows no operation fill, whose box fills the square",
      });
    }
    if (filling === undefined || errors.length > before) return undefined;
    const asked = sheet.asked;
    const fault =
      asked === undefined
        ? 'the sheet asks no cell: the goal answers what goes on "?"'
        : (squareFault(sheet, filling.box) ?? frameFault(sheet));
    if (asked === undefined || fault !== undefined) {
      errors.push({ path, message: fault as string });
      return undefined;
    }
    const square: Square = { box: filling.box, ...valuesOf(sheet, filling.box), asked };
    const { problem, clues, cells } = latinProblem(sheet, square);
    const told = tell(problem, { variable: cells.indexOf(square.asked) }, constraintsLimit);
    if ("undecided" in told) {
      errors.push({
        path,
        message: "a square the core of constraints decides within its limit of work",
      });
      return undefined;
    }
    if (told.outcome !== "told") {
      errors.push({
        path,
        message:
          told.outcome === "none"
            ? `a square some filling fits: no filling holds each thing once in every line${sheet.frames === undefined ? "" : " and each frame's sum"}`
            : 'a square that tells the thing on "?": two fillings that fit differ there',
      });
      return undefined;
    }
    return { ...square, clues, cells, answer: told.value, steps: told.steps };
  },

  meets(sheet, goal, state) {
    const filled = filledOf(sheet, goal.box, state);
    if (filled.get(goal.asked) !== thingOf(goal, goal.answer)) return false;
    const held = (cells: readonly number[]): string[] =>
      cells.flatMap((cell) => heldAt(sheet, filled, cell) ?? []);
    const lines = linesOf(sheet).every((line) => {
      const things = held(line.cells);
      return new Set(things).size === things.length;
    });
    // A frame is held to its sum once every cell of it holds a number, as a line to its things.
    const frames = (sheet.frames ?? []).every((frame) => {
      const things = held(frame.cells);
      return (
        things.length < frame.cells.length ||
        things.reduce((sum, id) => sum + numberOf(goal, id), 0) === frame.sum
      );
    });
    return lines && frames;
  },

  asks: (sheet, goal) => {
    const witness = {
      at: cellName(sheet, goal.asked),
      steps: goal.steps.map((step) => stepJson(sheet, goal, step)),
    };
    return goal.digits
      ? { key: "value", value: goal.answer, witness }
      : { key: "parts", parts: [thingPart(thingOf(goal, goal.answer))], witness };
  },
};
