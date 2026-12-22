// The goals a column asks beside the figure's own, the digit on the "?" and the column filled: one
// of its columns filled, as a child works a column out from the ones; the digit a letter stands for, the whole number of a row, what the hidden digits add up to, and how
// many fillings make the column hold. Each is answered on the core of constraints, never by a
// search of the kind's own: a letter by the core's tell, as the "?", and the others read off the
// solutions the core's search lists, the same on every one of them, as an answer of a task of
// clues is.
import { constraintsLimit, derive, type Solution, solve, tell } from "../../cores/constraints.js";
import { integer, object } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { columnPattern, isCell, isLetter, letterPattern, STAR } from "./column.js";
import { type Spot, toFill } from "./figure.js";
import {
  type Figure,
  figureProblem,
  fillingGoal,
  type Goal,
  goalNames,
  readGoal,
  stepJson,
  valueFault,
  valueOk,
} from "./goals.js";

/** The most fillings the goal fillings counts: a count a child lists, within the numbers to 100. */
export const maxFillings = 100;

/** The goals a column asks beyond a figure's, by their names. */
export const columnGoalNames = ["letter", "number", "hidden-sum", "fillings"] as const;

/** A row a goal names: "result", or an operand by its row from the top, from 1. */
export type RowName = "result" | number;

/** A goal of a column beyond a figure's, with its key, the places a state meets it by, and its witness. */
export type ColumnGoal =
  | {
      readonly asks: "letter";
      readonly letter: string;
      /** The cells of the letter, by their index. */
      readonly cells: readonly number[];
      readonly answer: number;
      readonly witness: { readonly [member: string]: Json };
    }
  | {
      readonly asks: "number";
      /** Each cell to fill of the row, by its index, with its digit. */
      readonly digits: ReadonlyMap<number, number>;
      readonly answer: number;
      readonly witness: { readonly [member: string]: Json };
    }
  | ColumnCount<"hidden-sum">
  | ColumnCount<"fillings">;

/** A goal of a column whose key is a count read off its fillings, which no state meets. */
interface ColumnCount<Asks extends string> {
  readonly asks: Asks;
  readonly answer: number;
  readonly witness: { readonly [member: string]: Json };
}

/** Every solution of the column's problem, or why not with its error added. */
function solutionsOf(
  figure: Figure,
  path: string,
  errors: SceneError[],
): { readonly all: readonly Solution[]; readonly places: readonly number[] } | undefined {
  const made = figureProblem(figure);
  const solved = solve(made.problem, constraintsLimit, true);
  if ("undecided" in solved) {
    errors.push({ path, message: valueFault(figure, "undecided") });
    return undefined;
  }
  if (solved.solutions.length === 0) {
    errors.push({ path, message: "a column some digits fill" });
    return undefined;
  }
  return { all: solved.solutions, places: made.places };
}

/** The one value read gives on every solution, or undefined with its error added. */
function oneOf(
  found: { readonly all: readonly Solution[] },
  read: (solution: Solution) => number,
  what: string,
  path: string,
  errors: SceneError[],
): number | undefined {
  const values = [...new Set(found.all.map(read))].sort((a, b) => a - b);
  if (values.length === 1) return values[0];
  errors.push({
    path,
    message: `a column that tells ${what}: its fillings make ${values.join(" or ")}`,
  });
  return undefined;
}

/**
 * One column filled, by its part: each place to fill its rule holds — its cells, the carry over it
 * and the carry it sends over the next —, each the same number on every filling, whatever the other
 * columns leave open; or undefined with its error added.
 */
function readColumnFill(
  value: string,
  figure: Figure,
  box: readonly number[],
  errors: SceneError[],
): Goal | undefined {
  const path = "/goal/fill";
  const rule = columnPattern.test(value) ? figure.rules.find((r) => r.clue === value) : undefined;
  const open = (rule?.terms ?? [])
    .map((term) => term.at)
    .filter((at) => toFill(figure.places[at] as Spot))
    .sort((a, b) => a - b);
  if (open.length === 0) {
    errors.push({
      path,
      message: "a column by its part, column-1 the ones, with a cell or a carry to fill",
    });
    return undefined;
  }
  const made = figureProblem(figure);
  const derived = derive(made.problem, constraintsLimit);
  if ("undecided" in derived || derived.end === "contradiction") {
    const outcome = "undecided" in derived ? "undecided" : "none";
    errors.push({ path, message: valueFault(figure, outcome) });
    return undefined;
  }
  const loose = open.filter((at) => derived.domains[made.places.indexOf(at)]?.length !== 1);
  if (loose.length > 0) {
    const ids = loose.map((at) => (figure.places[at] as Spot).id).join(", ");
    errors.push({ path, message: `a column with one filling: two fillings differ at ${ids}` });
    return undefined;
  }
  return fillingGoal(figure, made, derived, open, box, errors);
}

/** The digit a letter stands for, by the core's tell, or undefined with its error added. */
function readLetter(
  value: unknown,
  figure: Figure,
  box: readonly number[],
  errors: SceneError[],
): ColumnGoal | undefined {
  const path = "/goal/letter";
  const cells = figure.places.flatMap((spot, index) => (spot.holds === value ? [index] : []));
  const first = cells[0];
  if (typeof value !== "string" || !letterPattern.test(value) || first === undefined) {
    errors.push({ path, message: "a letter the column holds" });
    return undefined;
  }
  const made = figureProblem(figure);
  const told = tell(made.problem, { variable: made.places.indexOf(first) }, constraintsLimit);
  if ("undecided" in told || told.outcome !== "told") {
    const outcome = "undecided" in told ? "undecided" : told.outcome;
    const message =
      outcome === "untold"
        ? `a column that tells the letter ${value}: two fillings differ there`
        : valueFault(figure, outcome);
    errors.push({ path, message: outcome === "none" ? "a column some digits fill" : message });
    return undefined;
  }
  if (!valueOk(told.value, box)) {
    errors.push({ path: "/box", message: `a box that holds the answer, ${told.value}` });
    return undefined;
  }
  const at = (figure.places[first] as Spot).id;
  const steps = told.steps.map((step) => stepJson(figure.places, made, step));
  return {
    asks: "letter",
    letter: value,
    cells,
    answer: told.value,
    witness: { at, steps },
  };
}

/** The row's cells, by their index, from the left; empty where the column lacks the row. */
function rowCells(figure: Figure, row: RowName): number[] {
  const rows = Math.max(0, ...figure.places.filter(isCell).map((spot) => spot.row));
  const at = row === "result" ? rows : row;
  return figure.places.flatMap((spot, index) => (isCell(spot) && spot.row === at ? [index] : []));
}

/** The whole number of a row, the same on every filling, or undefined with its error added. */
function readNumber(
  value: unknown,
  figure: Figure,
  box: readonly number[],
  errors: SceneError[],
): ColumnGoal | undefined {
  const path = "/goal/number";
  const operands = Math.max(0, ...figure.places.filter(isCell).map((spot) => spot.row)) - 1;
  const row = value === "result" ? "result" : integer(value, path, [], 1, operands);
  const cells = row === undefined ? [] : rowCells(figure, row);
  const open = cells.filter((index) => typeof (figure.places[index] as Spot).holds !== "number");
  if (row === undefined || open.length === 0) {
    errors.push({
      path,
      message:
        '"result", or an operand by its row from the top, that holds a cell hidden or a letter',
    });
    return undefined;
  }
  const found = solutionsOf(figure, path, errors);
  if (found === undefined) return undefined;
  const digitOf = (solution: Solution, index: number): number => {
    const holds = (figure.places[index] as Spot).holds;
    return typeof holds === "number" ? holds : (solution[found.places.indexOf(index)] as number);
  };
  const read = (solution: Solution): number =>
    cells.reduce((all, index) => all * 10 + digitOf(solution, index), 0);
  const answer = oneOf(found, read, "the row's number", path, errors);
  if (answer === undefined) return undefined;
  const first = found.all[0] as Solution;
  const digits = new Map(open.map((index) => [index, digitOf(first, index)] as const));
  const lacks = [...new Set(digits.values())].filter((n) => !valueOk(n, box));
  if (lacks.length > 0) {
    errors.push({
      path: "/box",
      message: `a box that holds each digit of the row: it lacks ${lacks.join(", ")}`,
    });
    return undefined;
  }
  const ids = cells.map((index) => (figure.places[index] as Spot).id);
  return { asks: "number", digits, answer, witness: { cells: ids, fillings: found.all.length } };
}

/** The cells hidden whose digits the goal hidden-sum adds: each empty cell and each star. */
const hiddenCells = (figure: Figure): number[] =>
  figure.places.flatMap((spot, index) =>
    isCell(spot) && (spot.holds === null || spot.holds === STAR) ? [index] : [],
  );

/** What the hidden digits add up to, the same on every filling, or undefined with its error added. */
function readHiddenSum(
  value: unknown,
  figure: Figure,
  errors: SceneError[],
): ColumnGoal | undefined {
  const path = "/goal/hidden-sum";
  const cells = hiddenCells(figure);
  if (value !== true || cells.length === 0) {
    errors.push({ path, message: "true, on a column with an empty cell or a star" });
    return undefined;
  }
  const found = solutionsOf(figure, path, errors);
  if (found === undefined) return undefined;
  const read = (solution: Solution): number =>
    cells.reduce((all, index) => all + (solution[found.places.indexOf(index)] as number), 0);
  const answer = oneOf(found, read, "what the hidden digits add up to", path, errors);
  if (answer === undefined) return undefined;
  const ids = cells.map((index) => (figure.places[index] as Spot).id);
  return { asks: "hidden-sum", answer, witness: { cells: ids, fillings: found.all.length } };
}

/** How many fillings make the column hold, at most maxFillings, or undefined with its error added. */
function readFillings(
  value: unknown,
  figure: Figure,
  errors: SceneError[],
): ColumnGoal | undefined {
  const path = "/goal/fillings";
  if (value !== true) {
    errors.push({ path, message: "true" });
    return undefined;
  }
  const made = figureProblem(figure);
  const solved = solve(made.problem, constraintsLimit, true);
  if ("undecided" in solved || solved.solutions.length > maxFillings) {
    errors.push({
      path,
      message: `a column of at most ${maxFillings} fillings, which a child lists`,
    });
    return undefined;
  }
  if (solved.solutions.length === 0) {
    errors.push({ path, message: "a column some digits fill" });
    return undefined;
  }
  // The cells a filling gives, each letter once by its first cell: the carries follow from them.
  const cells = made.places.flatMap((place, v) => {
    const spot = figure.places[place] as Spot;
    return isCell(spot) ? [{ v, spot }] : [];
  });
  const firsts = cells.filter(
    ({ spot }, i) =>
      !isLetter(spot.holds) || cells.findIndex((c) => c.spot.holds === spot.holds) === i,
  );
  const fillings = solved.solutions.map((solution) => firsts.map(({ v }) => solution[v] as number));
  const witness = { cells: firsts.map(({ spot }) => spot.id), fillings };
  return { asks: "fillings", answer: solved.solutions.length, witness };
}

/**
 * A column's goal, or undefined with its errors added: the figure's, value or fill, one column's
 * fill, or one of the column's own; only beside the row of options, the box of digits, as every figure's goal.
 */
export function readColumnGoal(
  value: unknown,
  figure: Figure,
  errors: SceneError[],
): Goal | ColumnGoal | undefined {
  const path = "/goal";
  const before = errors.length;
  const names = [...goalNames, ...columnGoalNames];
  const members = object(value, path, errors, [], names);
  if (members === undefined || errors.length > before) return undefined;
  const named = names.filter((name) => Object.hasOwn(members, name));
  const asks = named[0];
  if (asks === undefined || named.length > 1) {
    errors.push({ path, message: `one goal, ${names.join(", ")}` });
    return undefined;
  }
  const box = figure.box;
  if (box === null) {
    errors.push({ path, message: "a goal only beside the row of options, whose numbers meet it" });
    return undefined;
  }
  if (asks === "fill" && typeof members.fill === "string") {
    return readColumnFill(members.fill, figure, box, errors);
  }
  if (asks === "value" || asks === "fill") return readGoal(value, figure, errors);
  switch (asks) {
    case "letter":
      return readLetter(members.letter, figure, box, errors);
    case "number":
      return readNumber(members.number, figure, box, errors);
    case "hidden-sum":
      return readHiddenSum(members["hidden-sum"], figure, errors);
    default:
      return readFillings(members.fillings, figure, errors);
  }
}
