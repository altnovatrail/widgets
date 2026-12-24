// The goals of a figure, each answered on the core of constraints, never by a search or an
// arithmetic of the kind's own: a variable for each place to fill, its values the numbers a place
// holds or, where the box is a pool of cards each to use once, the box's numbers; a constraint for
// each rule, the numbers given taken to its total, named by its clue — for a brick above the
// bottom row a constraint `linear`, itself less the two under it equal to 0, for a line a `sum`;
// and for a pool a constraint `pool` of every place, named by the box. The "?" is the question of
// the core's `tell`, and the whole filling the derivation's end, so each answer comes with the
// steps that a hint and a walkthrough show.
import {
  type Constraint,
  constraintsLimit,
  type Derived,
  derive,
  type Problem,
  type Step,
  type Term,
  tell,
} from "../../cores/constraints.js";
import { integer, isObject, object, pointer } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { type Rule, type Spot, toFill } from "./figure.js";
import { commonNumber, maxNumber } from "./wall.js";

/** The forms of a figure, as its errors name it. */
export type Form = "wall" | "magic" | "grid" | "column";

/** The clue of a place tried, as a step names it. */
export const TRY = "try";

/** The clue of a pool of cards each to use once: the row of options, by its part. */
export const POOL = "box";

/** The numbers from 0 to the largest, ascending: of them a place to fill takes its domain. */
const numbers = Array.from({ length: maxNumber + 1 }, (_, n) => n);

/** What the goals and a supposition read of a scene: its places, its rules and its box. */
export interface Figure {
  readonly places: readonly Spot[];
  readonly rules: readonly Rule[];
  /** The row of options, its numbers in the order it shows them; null where none. */
  readonly box: readonly number[] | null;
  /** Whether the box is a pool of cards, each to go into one place. */
  readonly once: boolean;
  /** The figure's form, as its errors name it. */
  readonly form: Form;
  /**
   * Places whose numbers differ, each a letter's first cell of a column, with the clue a step names
   * them by; null where none.
   */
  readonly distinct: { readonly clue: string; readonly places: readonly number[] } | null;
}

/**
 * The largest number a place to fill may take: the common one, or the kind's largest where a
 * number given, a line's sum or a card of the box passes the common one.
 */
export function largestOf(figure: Pick<Figure, "places" | "rules" | "box">): number {
  const past = (n: unknown): boolean => typeof n === "number" && n > commonNumber;
  return figure.places.some((spot) => past(spot.holds)) ||
    figure.rules.some((rule) => past(rule.total)) ||
    (figure.box ?? []).some(past)
    ? maxNumber
    : commonNumber;
}

/** A figure as a problem of the core: the places to fill, its variables, and each clue's name. */
export interface FigureProblem {
  readonly problem: Problem;
  /** The clue of each constraint, by its index: a brick's or a line's part, TRY or POOL. */
  readonly clues: readonly string[];
  /** The index of the place each variable stands for, in the places' order. */
  readonly places: readonly number[];
}

/** The box's numbers, ascending, each once. */
export const cardsOf = (box: readonly number[]): number[] =>
  [...new Set(box)].sort((a, b) => a - b);

/**
 * The figure as a problem of the core. A place to fill takes the numbers from 0 to the figure's
 * largest, or those its spot allows, a column's digit or carry; and of them only the box's where it
 * is a pool, or
 * where cards is true, as a supposition lays only what a card can fill; one of fixed takes its one
 * number. The places a figure keeps distinct, a column's letters, are a constraint `distinct`. With places tried, each is held to its
 * number by a constraint `in`, the clue TRY, and a rule whose brick above is given keeps none: the
 * wall is filled up from the number tried, and a given brick the filling breaks is the child's to
 * see. A rule with no place to fill is held as the scene is read, not by the core.
 */
export function figureProblem(
  figure: Figure,
  options: {
    readonly tried?: ReadonlyMap<number, number>;
    readonly fixed?: ReadonlyMap<number, number>;
    readonly cards?: boolean;
  } = {},
): FigureProblem {
  const { tried, fixed } = options;
  const places = figure.places.flatMap((spot, index) => (toFill(spot) ? [index] : []));
  const variable = new Map(places.map((place, index) => [place, index]));
  const common = numbers.slice(0, largestOf(figure) + 1);
  const cards =
    figure.box !== null && (figure.once || options.cards === true)
      ? new Set(cardsOf(figure.box))
      : null;
  // A carry of 0 is no carry written, so it needs no card of 0.
  const own = (spot: Spot): readonly number[] => {
    const values = spot.values ?? common;
    if (cards === null) return values;
    return values.filter((n) => cards.has(n) || (spot.carry === true && n === 0));
  };
  const constraints: Constraint[] = [];
  const clues: string[] = [];
  for (const [place, number] of tried ?? []) {
    constraints.push({ kind: "in", variable: variable.get(place) as number, values: [number] });
    clues.push(TRY);
  }
  for (const rule of figure.rules) {
    if (tried !== undefined && rule.head !== null && !toFill(figure.places[rule.head] as Spot)) {
      continue;
    }
    const terms: Term[] = [];
    let total = rule.total;
    for (const { at, factor } of rule.terms) {
      const v = variable.get(at);
      if (v === undefined) total -= factor * ((figure.places[at] as Spot).holds as number);
      else terms.push({ variable: v, factor });
    }
    if (terms.length === 0) continue;
    constraints.push(
      terms.every((term) => term.factor === 1)
        ? { kind: "sum", variables: terms.map((term) => term.variable), total }
        : { kind: "linear", terms, relation: "equal", total },
    );
    clues.push(rule.clue);
  }
  if (figure.distinct !== null) {
    const variables = figure.distinct.places.map((place) => variable.get(place) as number);
    constraints.push({ kind: "distinct", variables });
    clues.push(figure.distinct.clue);
  }
  if (figure.once && figure.box !== null && places.length > 0) {
    constraints.push({ kind: "pool", variables: places.map((_, v) => v), values: figure.box });
    clues.push(POOL);
  }
  const domains = places.map((place) => {
    const number = fixed?.get(place);
    return number === undefined ? own(figure.places[place] as Spot) : [number];
  });
  return { problem: { domains, constraints }, clues, places };
}

/** A step of the derivation as the witness writes it: places and clues by their parts. */
export function stepJson(places: readonly Spot[], figure: FigureProblem, step: Step): Json {
  const json: Record<string, Json> = {
    place: (places[figure.places[step.variable] as number] as Spot).id,
    lost: [...step.lost],
    left: [...step.left],
  };
  if ("by" in step) json.by = [...new Set(step.by.map((index) => figure.clues[index] as string))];
  else json.tried = step.tried.map((inner) => stepJson(places, figure, inner));
  return json;
}

/**
 * The goal of a scene: the number on the "?", or every place to fill filled — to the figure's one
 * filling, from the places tried by the rule alone, or those of one line or column —; each with its key, read off the scene by
 * the core, and the witness that shows it.
 */
export type Goal =
  | {
      readonly asks: "value";
      /** The "?", by its index. */
      readonly at: number;
      readonly answer: number;
      readonly witness: { readonly [member: string]: Json };
    }
  | {
      readonly asks: "fill";
      /**
       * The number each place the goal names holds once filled, by the place's index, in its
       * order: every place to fill, or those of one line or one column.
       */
      readonly filling: ReadonlyMap<number, number>;
      readonly witness: { readonly [member: string]: Json };
    };

export const valueOk = (n: number, box: readonly number[]): boolean => box.includes(n);

/** Whether a place is a column's carry place. */
export const isCarry = (figure: Pick<Figure, "places">, place: number): boolean =>
  (figure.places[place] as Spot).carry === true;

/** The words of a figure's errors, a wall's, a magic figure's, a grid's or a column's, and its places'. */
export const words = (figure: Figure) =>
  ({
    wall: {
      part: "",
      figure: "wall",
      place: "brick",
      rule: "the sum of the two under it",
      numbers: `numbers from 0 to ${largestOf(figure)}`,
    },
    magic: {
      part: "a line by its part, as line-row, with a circle to fill",
      figure: "figure",
      place: "circle",
      rule: "its line's sum",
      numbers: `numbers from 0 to ${largestOf(figure)}`,
    },
    grid: {
      part: "a line by its part, line-row-1 the top row, with a box to fill",
      figure: "grid",
      place: "box",
      rule: "its line's sum",
      numbers: `numbers from 0 to ${largestOf(figure)}`,
    },
    column: {
      part: "a column by its part, column-1 the ones, with a cell or a carry to fill",
      figure: "column",
      place: "cell",
      rule: "its column's sum",
      numbers: "digits",
    },
  })[figure.form];

/** Why a figure gives the "?" no one number, by what the core's tell answers. */
export function valueFault(figure: Figure, outcome: "undecided" | "untold" | "none"): string {
  const w = words(figure);
  if (outcome === "undecided") {
    // Past the core's one limit of work: a figure a task gives, its numbers narrowing its rules,
    // stays far within it, but one of nine places with little given and no pool may not, and a
    // reading names what it could not decide rather than a fault the figure does not have.
    return `a ${w.figure} the core of constraints decides within its limit of work`;
  }
  return outcome === "untold"
    ? `a ${w.figure} that tells the number on "?": two fillings differ there`
    : none(figure);
}

const none = (figure: Figure): string =>
  figure.once
    ? `a ${words(figure).figure} the cards of the box fill, each once`
    : `a ${words(figure).figure} some ${words(figure).numbers} fill`;

/** Why a figure, or a try on it, gives no one filling, by how the core's derivation ends. */
function fillFault(
  figure: Figure,
  tried: boolean,
  why: "undecided" | "open" | "contradiction",
): string {
  const w = words(figure);
  if (why === "undecided") return valueFault(figure, why);
  if (!tried) {
    return why === "open" ? `a ${w.figure} with one filling: two fillings differ` : none(figure);
  }
  if (why === "open") return `a try that fills every empty ${w.place}, each ${w.rule}`;
  const within = figure.once ? "the cards of the box each once" : w.numbers;
  return `a try the rule fills the ${w.figure} from, with ${within}`;
}

/** The number on the "?" and its derivation, or undefined with its error added. */
function readValue(
  value: unknown,
  figure: Figure,
  box: readonly number[],
  errors: SceneError[],
): Goal | undefined {
  const path = "/goal/value";
  const asked = figure.places.findIndex((spot) => spot.holds === "?");
  const id = figure.places[asked]?.id;
  if (id === undefined || value !== id) {
    const w = words(figure).figure;
    errors.push({
      path,
      message:
        id === undefined ? `a ${w} with a "?", which the goal asks` : `the "?" of the ${w}, ${id}`,
    });
    return undefined;
  }
  const made = figureProblem(figure);
  const told = tell(made.problem, { variable: made.places.indexOf(asked) }, constraintsLimit);
  if ("undecided" in told || told.outcome !== "told") {
    errors.push({
      path,
      message: valueFault(figure, "undecided" in told ? "undecided" : told.outcome),
    });
    return undefined;
  }
  if (!valueOk(told.value, box)) {
    errors.push({ path: "/box", message: `a box that holds the answer, ${told.value}` });
    return undefined;
  }
  const steps = told.steps.map((step) => stepJson(figure.places, made, step));
  return { asks: "value", at: asked, answer: told.value, witness: { at: id, steps } };
}

/** The places tried, each a place to fill and a number of the box; null where it is true. */
function readTried(
  value: unknown,
  figure: Figure,
  box: readonly number[],
  errors: SceneError[],
): ReadonlyMap<number, number> | null | undefined {
  const path = "/goal/fill";
  if (value === true) return null;
  const w = words(figure);
  if (!isObject(value) || Object.keys(value).length === 0) {
    errors.push({
      path,
      message: `true, or the ${w.place}s tried, at least one, each with its number`,
    });
    return undefined;
  }
  const before = errors.length;
  const tried = new Map<number, number>();
  for (const [id, number] of Object.entries(value)) {
    const at = pointer(path, id);
    const place = figure.places.findIndex((spot) => spot.id === id);
    if (place < 0 || !toFill(figure.places[place] as Spot)) {
      errors.push({ path: at, message: `an empty ${w.place} or the "?" of the ${w.figure}` });
      continue;
    }
    const n = integer(number, at, errors, 0, maxNumber);
    if (n !== undefined && !valueOk(n, box)) {
      errors.push({ path: at, message: "a number of the box" });
    } else if (n !== undefined) {
      tried.set(place, n);
    }
  }
  return errors.length > before ? undefined : tried;
}

/**
 * One line of a magic figure or one column filled, by its part: each place to fill its rule holds —
 * of a column its cells, the carry over it and the carry it sends over the next —, each the same
 * number on every filling, whatever the other lines leave open; or undefined with its error added.
 */
function readPartFill(
  value: string,
  figure: Figure,
  box: readonly number[],
  errors: SceneError[],
): Goal | undefined {
  const path = "/goal/fill";
  // A letter's later cell names a rule too, by a place: no line or column.
  const rule = figure.places.some((spot) => spot.id === value)
    ? undefined
    : figure.rules.find((r) => r.clue === value);
  const open = (rule?.terms ?? [])
    .map((term) => term.at)
    .filter((at) => toFill(figure.places[at] as Spot))
    .sort((a, b) => a - b);
  if (open.length === 0) {
    errors.push({ path, message: words(figure).part });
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
    const part = figure.form === "column" ? "column" : "line";
    errors.push({ path, message: `a ${part} with one filling: two fillings differ at ${ids}` });
    return undefined;
  }
  return fillingGoal(figure, made, derived, open, box, errors);
}

/** Every place to fill filled, and the derivation, or undefined with its error added. */
function readFill(
  value: unknown,
  figure: Figure,
  box: readonly number[],
  errors: SceneError[],
): Goal | undefined {
  const path = "/goal/fill";
  const w = words(figure);
  if (!figure.places.some(toFill)) {
    errors.push({ path, message: `a ${w.figure} with a ${w.place} to fill, empty or the "?"` });
    return undefined;
  }
  // A wall has no line: its rules are its bricks'.
  if (typeof value === "string" && figure.form !== "wall") {
    return readPartFill(value, figure, box, errors);
  }
  const tried = readTried(value, figure, box, errors);
  if (tried === undefined) return undefined;
  const made = figureProblem(figure, tried === null ? {} : { tried });
  const derived = derive(made.problem, constraintsLimit);
  if ("undecided" in derived || derived.end !== "solved") {
    const why = "undecided" in derived ? "undecided" : (derived.end as "open" | "contradiction");
    errors.push({ path, message: fillFault(figure, tried !== null, why) });
    return undefined;
  }
  return fillingGoal(figure, made, derived, made.places, box, errors);
}

/**
 * The goal fill of the places given, each with the one number its derivation leaves it, and the
 * derivation as its witness; or undefined with its error added where the box lacks a number or the
 * places hold nothing to write.
 */
function fillingGoal(
  figure: Figure,
  made: FigureProblem,
  derived: Extract<Derived, { end: string }>,
  asked: readonly number[],
  box: readonly number[],
  errors: SceneError[],
): Goal | undefined {
  const filling = new Map(
    asked.map((place) => [
      place,
      (derived.domains[made.places.indexOf(place)] as readonly number[])[0] as number,
    ]),
  );
  // A carry place a column fills with no ten carried needs no card: it is left empty.
  const written = [...filling].filter(([place, n]) => n !== 0 || !isCarry(figure, place));
  // Carries of no ten alone are nothing to write: the state the scene starts from would meet it.
  if (written.length === 0) {
    errors.push({
      path: "/goal/fill",
      message: `a ${words(figure).figure} with a number to write, not carries of no ten alone`,
    });
    return undefined;
  }
  const lacks = [...new Set(written.map(([, n]) => n))].filter((n) => !valueOk(n, box));
  if (lacks.length > 0) {
    errors.push({
      path: "/box",
      message: `a box that holds each number of the filling: it lacks ${lacks.join(", ")}`,
    });
    return undefined;
  }
  const witness = {
    places: asked.map((place) => (figure.places[place] as Spot).id),
    steps: derived.steps.map((step) => stepJson(figure.places, made, step)),
  };
  return { asks: "fill", filling, witness };
}

/** The names of the goals, one of which a scene's goal gives. */
export const goalNames = ["value", "fill"] as const;

/**
 * The scene's goal, answered on the core, or undefined with its errors added: a goal only beside
 * the row of options, whose numbers a state meets it with, and the box only holding the answer.
 */
export function readGoal(value: unknown, figure: Figure, errors: SceneError[]): Goal | undefined {
  const path = "/goal";
  const before = errors.length;
  const members = object(value, path, errors, [], [...goalNames]);
  if (members === undefined || errors.length > before) return undefined;
  const named = goalNames.filter((name) => Object.hasOwn(members, name));
  const asks = named[0];
  if (asks === undefined || named.length > 1) {
    errors.push({ path, message: `one goal, ${goalNames.join(" or ")}` });
    return undefined;
  }
  const box = figure.box;
  if (box === null) {
    errors.push({ path, message: "a goal only beside the row of options, whose numbers meet it" });
    return undefined;
  }
  return asks === "value"
    ? readValue(members.value, figure, box, errors)
    : readFill(members.fill, figure, box, errors);
}
