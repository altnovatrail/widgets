// The goals of a figure, each answered on the core of constraints, but on a figure of thousands by
// `large.ts`: a variable for each place to fill, its values the numbers a place
// holds or, where the box is a pool of cards each to use once, the box's numbers; a constraint for
// each rule, the numbers given taken to its total, named by its clue — for a brick above the
// bottom row a constraint `linear`, itself less the two under it equal to 0, for a line a `sum`;
// and for a pool a constraint `pool` of every place, named by the box. The "?" is the question of
// the core's `tell`, and the whole filling the derivation's end, so each answer comes with the
// steps that a hint and a walkthrough show. The core would pass its limit of work on a
// figure of thousands, and on a grid whose lines make a sum nobody tells, whose rules are taken as
// equations. Of such a grid the goal `sum` asks that sum too. A pool with a card for every
// place makes one rule more, all the places against all the cards: where the core is left
// undecided, as on a cross of nine circles with none given, it and the lines tell the circle they
// share.
import {
  type Constraint,
  constraintsLimit,
  derive,
  type Problem,
  type Step,
  solve,
  type Term,
  tell,
} from "../../cores/constraints.js";
import { integer, isObject, object, pointer } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { numbersGiven } from "./equal.js";
import { type Rule, type Spot, toFill } from "./figure.js";
import { type Equation, narrowed, type Range, settle } from "./large.js";
import type { Line } from "./magic.js";
import { commonNumber, largeNumber, maxNumber } from "./wall.js";

/** The forms of a figure, as its errors name it. */
export type Form = "wall" | "magic" | "grid" | "column" | "product";

/** The clue of a place tried, as a step names it. */
export const TRY = "try";

/** The clue of a pool of cards each to use once: the row of options, by its part. */
export const POOL = "box";

/** The numbers from 0 to the largest, ascending: of them a place to fill takes its domain. */
const numbers = Array.from({ length: maxNumber + 1 }, (_, n) => n);

/** Whether a figure's places hold digits: a column's and a product's. */
const isOfDigits = ({ form }: { readonly form?: Form }): boolean =>
  form === "column" || form === "product";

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
  /** The lines of a magic figure that make one sum nobody tells; null where every sum is told. */
  readonly equal: readonly Line[] | null;
}

/** A rule over the places to fill, perhaps by the rows its places' numbers are one of. */
interface OpenRule extends Equation {
  readonly rows?: readonly (readonly number[])[];
}

/** The clues of a rule: its own, and the line it holds its line against. */
const cluesOf = ({ clue, against }: Rule): readonly string[] =>
  against === undefined ? [clue] : [clue, against];

/** The rows that hold the numbers given, less their columns. */
function openRows(
  { terms, rows = [] }: Rule,
  places: readonly Spot[],
  variable: ReadonlyMap<number, number>,
): number[][] {
  const open = terms.map(({ at }) => variable.has(at));
  return rows
    .filter((row) => row.every((n, i) => open[i] || n === places[terms[i]?.at as number]?.holds))
    .map((row) => row.filter((_, i) => open[i]));
}

/**
 * The rules with a place to fill, over the places' variables, the numbers given or known taken to
 * the totals: a rule whose brick above is given is left out beside a try, as figureProblem says.
 */
function rulesOf(
  figure: Pick<Figure, "places" | "rules">,
  variable: ReadonlyMap<number, number>,
  tried = false,
): OpenRule[] {
  return figure.rules.flatMap((rule) => {
    if (tried && rule.head !== null && !toFill(figure.places[rule.head] as Spot)) return [];
    const terms: Term[] = [];
    let total = rule.total;
    for (const { at, factor } of rule.terms) {
      const v = variable.get(at);
      if (v === undefined) total -= factor * ((figure.places[at] as Spot).holds as number);
      else terms.push({ variable: v, factor });
    }
    if (terms.length === 0) return [];
    const by = cluesOf(rule);
    return rule.rows === undefined
      ? [{ terms, total, by }]
      : [{ terms, total, by, rows: openRows(rule, figure.places, variable) }];
  });
}

/** The places to fill, by their index, each with its variable. */
const variablesOf = (places: readonly Spot[]): ReadonlyMap<number, number> =>
  new Map(
    places
      .flatMap((spot, index) => (toFill(spot) ? [index] : []))
      .map((place, index) => [place, index]),
  );

/**
 * The largest number a place to fill may take: the least of the common one, the large one and the
 * kind's largest that no number given, no line's sum and no card of the box passes, and among whose
 * numbers the rules leave each place some — the brick over 900 and 800 is past a thousand though no
 * number told is. A pool's places take its cards alone, a column's and a product's digits; where nobody tells the
 * sum of the lines, the numbers told say nothing of how large the rest are.
 */
export function largestOf(
  figure: Pick<Figure, "places" | "rules" | "box"> &
    Partial<Pick<Figure, "once" | "form" | "equal">>,
): number {
  const given = [
    ...figure.places.map((spot) => spot.holds),
    ...figure.rules.map((rule) => rule.total),
    ...(figure.box ?? []),
  ];
  const holds = (most: number) => given.every((n) => typeof n !== "number" || n <= most);
  const enough = [commonNumber, largeNumber, maxNumber].filter(holds);
  const least = enough[0] ?? maxNumber;
  if (figure.once === true || isOfDigits(figure)) return least;
  if (figure.equal != null) return maxNumber;
  const variable = variablesOf(figure.places);
  const rules = rulesOf(figure, variable);
  const fits = (most: number) =>
    narrowed(
      rules,
      [...variable].map(() => [0, most]),
    ) !== null;
  return enough.find(fits) ?? least;
}

/** A figure as a problem of the core: the places to fill, its variables, and each clue's name. */
export interface FigureProblem {
  readonly problem: Problem;
  /** The clue of each constraint, by its index: a brick's or a line's part, TRY or POOL. */
  readonly clues: readonly string[];
  /** The second line of each constraint that holds two lines equal, by the constraint's index. */
  readonly against: ReadonlyMap<number, string>;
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
  const variable = variablesOf(figure.places);
  const places = [...variable.keys()];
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
  const against = new Map<number, string>();
  for (const [place, number] of tried ?? []) {
    constraints.push({ kind: "in", variable: variable.get(place) as number, values: [number] });
    clues.push(TRY);
  }
  for (const { terms, total, by, rows } of rulesOf(figure, variable, tried !== undefined)) {
    const variables = terms.map((term) => term.variable);
    const [clue, other] = by as [string, string?];
    if (other !== undefined) against.set(constraints.length, other);
    if (rows !== undefined) constraints.push({ kind: "together", variables, rows });
    else {
      constraints.push(
        terms.every((term) => term.factor === 1)
          ? { kind: "sum", variables, total }
          : { kind: "linear", terms, relation: "equal", total },
      );
    }
    clues.push(clue);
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
  return { problem: { domains, constraints }, clues, against, places };
}

/** A step of the derivation as the witness writes it: places and clues by their parts. */
export function stepJson(places: readonly Spot[], figure: FigureProblem, step: Step): Json {
  const json: Record<string, Json> = {
    place: (places[figure.places[step.variable] as number] as Spot).id,
    lost: [...step.lost],
    left: [...step.left],
  };
  if ("by" in step) {
    const named = step.by.flatMap((index) => [
      figure.clues[index] as string,
      ...[figure.against.get(index) ?? []].flat(),
    ]);
    json.by = [...new Set(named)];
  } else json.tried = step.tried.map((inner) => stepJson(places, figure, inner));
  return json;
}

/** What a figure's rules make of its places to fill. */
export interface Worked {
  readonly end: "undecided" | "contradiction" | "open" | "solved";
  /** The number of each place every filling gives one, by the place's index. */
  readonly numbers: ReadonlyMap<number, number>;
  /** The places two fillings differ at, by their index. */
  readonly apart: ReadonlySet<number>;
  /** The steps that tell the numbers, as the witness writes them. */
  readonly steps: readonly Json[];
}

/**
 * Whether a figure is worked out by its rules as equations: a place of it may take thousands, more
 * than the core weighs against another place's within its limit, as any place may where nobody tells
 * the sum of the lines. A pool's take its few cards.
 */
const isLarge = (figure: Figure): boolean =>
  !figure.once && !isOfDigits(figure) && largestOf(figure) > largeNumber;

/** The rules of equal lines that every other follows from: the first line's with each other. */
const basisOf = (rules: readonly Rule[]): readonly Rule[] =>
  rules.filter(({ clue, against }) => against !== undefined && clue === rules[0]?.clue);

/**
 * What a step told by two equal lines crosses out and what it reads the number from: the places
 * both lines hold, and what each has left past them and the place told; null where something else
 * of them is open yet.
 */
function crossedOut(
  figure: Figure,
  by: readonly string[],
  place: number,
  numberAt: (place: number) => number | undefined,
): { readonly shared: readonly number[]; readonly rests: readonly number[] } | null {
  const lines = by.map((id) => figure.equal?.find((line) => line.id === id));
  const [a, b] = lines;
  if (lines.length !== 2 || a === undefined || b === undefined) return null;
  const shared = a.slots.filter((at) => b.slots.includes(at));
  const rests = [a, b].map(({ slots }) =>
    slots
      .filter((at) => at !== place && !shared.includes(at))
      .reduce((sum, at) => sum + (numberAt(at) ?? Number.NaN), 0),
  );
  return shared.includes(place) || rests.some(Number.isNaN) ? null : { shared, rests };
}

/**
 * A figure of thousands worked out. A step writes how many numbers its place lost, not which: a
 * list of thousands would be most of a module's package and say no more.
 */
function workedLarge(figure: Figure, tried: ReadonlyMap<number, number> | null): Worked {
  const most = largestOf(figure);
  const places = figure.places.map((spot, index) => {
    const holds = tried?.get(index);
    return holds === undefined ? spot : { ...spot, holds };
  });
  const variable = variablesOf(places);
  const open = [...variable.keys()];
  // Which rules a try leaves out is read off the figure as given: a brick tried is none given.
  const rules = figure.rules.filter(
    ({ head }) => tried === null || head === null || toFill(figure.places[head] as Spot),
  );
  const step = (place: number, value: number, by: readonly string[]): Json => ({
    place: (places[place] as Spot).id,
    lost: most,
    left: [value],
    by: [...new Set(by)],
  });
  const laid = [...(tried ?? [])];
  const steps = laid.map(([place, value]) => step(place, value, [TRY]));
  const none = { numbers: new Map(), apart: new Set<number>(), steps };
  const broken = rules.some(
    ({ terms, total }) =>
      terms.every(({ at }) => !variable.has(at)) &&
      terms.reduce(
        (sum, { at, factor }) => sum + factor * ((places[at] as Spot).holds as number),
        0,
      ) !== total,
  );
  if (broken) return { ...none, end: "contradiction" };
  const ranges = open.map((): Range => [0, most]);
  const equations = rulesOf({ places, rules }, variable);
  const settled = settle(
    equations,
    ranges,
    figure.equal === null ? equations : rulesOf({ places, rules: basisOf(rules) }, variable),
  );
  if (settled.end !== "filled") {
    return { ...none, end: settled.end === "none" ? "contradiction" : "undecided" };
  }
  const told = settled.told.map(({ variable: v, value, by }) => ({
    place: open[v] as number,
    value,
    by,
  }));
  const numbers = new Map(laid);
  for (const { place, value, by } of told) {
    const crossed = crossedOut(figure, by, place, (at) => {
      const holds = (figure.places[at] as Spot).holds;
      return typeof holds === "number" ? holds : numbers.get(at);
    });
    steps.push(
      crossed === null
        ? step(place, value, by)
        : {
            ...(step(place, value, by) as { [member: string]: Json }),
            shared: crossed.shared.map((at) => (figure.places[at] as Spot).id),
            rests: [...crossed.rests],
          },
    );
    numbers.set(place, value);
  }
  return {
    end: told.length === open.length ? "solved" : settled.apart.size > 0 ? "open" : "undecided",
    numbers,
    apart: new Set([...settled.apart].map((v) => open[v] as number)),
    steps,
  };
}

/**
 * What all the places to fill make together where a pool has as many cards as they: the cards'
 * total; null where a card may stay over, and on a column, whose carry of no ten takes no card.
 */
function wholePool(figure: Figure, places: number): Equation | null {
  const { box, once, form } = figure;
  if (!once || box === null || form === "column" || box.length !== places) return null;
  return {
    terms: box.map((_, variable) => ({ variable, factor: 1 })),
    total: box.reduce((all, card) => all + card, 0),
    by: [POOL],
  };
}

/**
 * The places told by the rules and the whole pool as equations, for a figure the core leaves
 * undecided: the two lines of a cross count its middle twice, and what they make past the cards'
 * total is the middle. The equations know no card but by its total, so that some filling of the
 * cards holds the numbers told is the core's to say; a place they do not tell stays undecided.
 */
function workedWhole(figure: Figure, workLimit: number): Worked | null {
  const variable = variablesOf(figure.places);
  const open = [...variable.keys()];
  const whole = wholePool(figure, open.length);
  if (whole === null) return null;
  const cards = cardsOf(figure.box as readonly number[]);
  const { places, rules } = figure;
  const basis = figure.equal === null ? rules : basisOf(rules);
  const settled = settle(
    [...rulesOf(figure, variable), whole],
    open.map((): Range => [cards[0] as number, cards.at(-1) as number]),
    [...rulesOf({ places, rules: basis }, variable), whole],
  );
  const none: Worked = { end: "contradiction", numbers: new Map(), apart: new Set(), steps: [] };
  if (settled.end === "none") return none;
  if (settled.end === "undecided" || settled.told.length === 0) return null;
  const numbers = new Map(settled.told.map(({ variable: v, value }) => [open[v] as number, value]));
  const filled = solve(figureProblem(figure, { fixed: numbers }).problem, workLimit);
  if ("undecided" in filled) return null;
  if (filled.outcome === "none") return none;
  const steps = settled.told.map(({ variable: v, value, by }) => ({
    place: (places[open[v] as number] as Spot).id,
    lost: cards.filter((card) => card !== value),
    left: [value],
    by: [...new Set(by)],
  }));
  const end = numbers.size === open.length ? "solved" : "undecided";
  return { end, numbers, apart: new Set(), steps };
}

/** A figure worked out, from the places tried by the rule alone where some are. */
export function workedOut(
  figure: Figure,
  tried: ReadonlyMap<number, number> | null = null,
  workLimit = constraintsLimit,
): Worked {
  if (isLarge(figure)) return workedLarge(figure, tried);
  const made = figureProblem(figure, tried === null ? {} : { tried });
  const derived = derive(made.problem, workLimit);
  const numbers = new Map<number, number>();
  const apart = new Set<number>();
  if ("undecided" in derived) {
    const whole = tried === null ? workedWhole(figure, workLimit) : null;
    return whole ?? { end: "undecided", numbers, apart, steps: [] };
  }
  made.places.forEach((place, v) => {
    const left = derived.domains[v] as readonly number[];
    if (left.length === 1) numbers.set(place, left[0] as number);
    else apart.add(place);
  });
  const steps = derived.steps.map((step) => stepJson(figure.places, made, step));
  return { end: derived.end, numbers, apart, steps };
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
    }
  | {
      /** The sum every line makes, which the scene does not tell; no state meets it. */
      readonly asks: "sum";
      readonly answer: number;
      readonly witness: { readonly [member: string]: Json };
    };

export const valueOk = (n: number, box: readonly number[]): boolean => box.includes(n);

/** Whether a place is a column's carry place. */
export const isCarry = (figure: Pick<Figure, "places">, place: number): boolean =>
  (figure.places[place] as Spot).carry === true;

/** The words of a figure's errors, a wall's, a magic figure's, a grid's, a column's or a product's, and its places'. */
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
    product: {
      part: "",
      figure: "product",
      place: "cell",
      rule: "the product of the two factors",
      numbers: "digits",
    },
  })[figure.form];

/** Why a figure gives the "?" no one number, by what the core's tell answers. */
export function valueFault(figure: Figure, outcome: "undecided" | "untold" | "none"): string {
  const w = words(figure);
  if (outcome === "undecided") {
    // Past the core's one limit of work, and told by no rules put together: a figure a task gives,
    // its numbers narrowing its rules, stays far within it, but one of nine places with little
    // given may not, and a reading names what it could not decide rather than a fault the figure
    // does not have.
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

/** The number every filling gives a place and the steps that tell it, or why there is none. */
function toldOf(
  figure: Figure,
  asked: number,
): { readonly value: number; readonly steps: readonly Json[] } | "undecided" | "untold" | "none" {
  if (isLarge(figure)) {
    const { end, numbers, apart, steps } = workedLarge(figure, null);
    if (end === "contradiction") return "none";
    const value = numbers.get(asked);
    if (value !== undefined) return { value, steps };
    return apart.has(asked) ? "untold" : "undecided";
  }
  const made = figureProblem(figure);
  const told = tell(made.problem, { variable: made.places.indexOf(asked) }, constraintsLimit);
  if ("undecided" in told) {
    const whole = workedWhole(figure, constraintsLimit);
    if (whole?.end === "contradiction") return "none";
    const value = whole?.numbers.get(asked);
    return value === undefined ? "undecided" : { value, steps: whole?.steps ?? [] };
  }
  if (told.outcome !== "told") return told.outcome;
  return {
    value: told.value,
    steps: told.steps.map((step) => stepJson(figure.places, made, step)),
  };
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
  const told = toldOf(figure, asked);
  if (typeof told === "string") {
    errors.push({ path, message: valueFault(figure, told) });
    return undefined;
  }
  if (!valueOk(told.value, box)) {
    errors.push({ path: "/box", message: `a box that holds the answer, ${told.value}` });
    return undefined;
  }
  return { asks: "value", at: asked, answer: told.value, witness: { at: id, steps: told.steps } };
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
  const named = figure.places.some((spot) => spot.id === value);
  const held =
    figure.equal?.find((line) => line.id === value)?.slots ??
    figure.rules.filter((r) => !named && r.clue === value).flatMap((r) => r.terms.map((t) => t.at));
  const open = [...new Set(held)]
    .filter((at) => toFill(figure.places[at] as Spot))
    .sort((a, b) => a - b);
  if (open.length === 0) {
    errors.push({ path, message: words(figure).part });
    return undefined;
  }
  const worked = workedOut(figure);
  // A place neither told nor shown to differ is one the figure's size leaves undecided.
  const loose = open.filter((at) => !worked.numbers.has(at));
  if (worked.end === "contradiction" || loose.some((at) => !worked.apart.has(at))) {
    const outcome = worked.end === "contradiction" ? "none" : "undecided";
    errors.push({ path, message: valueFault(figure, outcome) });
    return undefined;
  }
  if (loose.length > 0) {
    const ids = loose.map((at) => (figure.places[at] as Spot).id).join(", ");
    const part = figure.form === "column" ? "column" : "line";
    errors.push({ path, message: `a ${part} with one filling: two fillings differ at ${ids}` });
    return undefined;
  }
  return fillingGoal(figure, worked, open, box, errors);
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
  // A wall and a product have no line: their rules are the bricks' and the factors'.
  if (typeof value === "string" && figure.form !== "wall" && figure.form !== "product") {
    return readPartFill(value, figure, box, errors);
  }
  const tried = readTried(value, figure, box, errors);
  if (tried === undefined) return undefined;
  const worked = workedOut(figure, tried);
  if (worked.end !== "solved") {
    errors.push({ path, message: fillFault(figure, tried !== null, worked.end) });
    return undefined;
  }
  const places = [...variablesOf(figure.places).keys()];
  return fillingGoal(figure, worked, places, box, errors);
}

/**
 * The goal fill of the places given, each with the one number the figure's rules leave it, and the
 * steps to them as its witness; or undefined with its error added where the box lacks a number or the
 * places hold nothing to write.
 */
function fillingGoal(
  figure: Figure,
  worked: Worked,
  asked: readonly number[],
  box: readonly number[],
  errors: SceneError[],
): Goal | undefined {
  const filling = new Map(asked.map((place) => [place, worked.numbers.get(place) as number]));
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
    steps: worked.steps,
  };
  return { asks: "fill", filling, witness };
}

/**
 * The sum every line makes where the scene does not tell it, or undefined with its error
 * added: a variable of its own beside the places', which each line comes to; where a pool's cards
 * are as many as the places, all of them together are the cards' total.
 */
function readSum(value: unknown, figure: Figure, errors: SceneError[]): Goal | undefined {
  const path = "/goal/sum";
  const lines = figure.equal;
  if (value !== true || lines === null) {
    const w = words(figure).figure;
    errors.push({ path, message: `true, of a ${w} whose equal lines make a sum it does not tell` });
    return undefined;
  }
  const variable = variablesOf(figure.places);
  const open = [...variable.keys()];
  const sum = open.length;
  const given = numbersGiven(figure.places);
  const cards = figure.once ? (figure.box as readonly number[]) : null;
  const equations = lines.map(({ id, slots }): Equation => {
    const [line] = rulesOf(
      {
        places: figure.places,
        rules: [{ clue: id, terms: slots.map((at) => ({ at, factor: 1 })), total: 0, head: null }],
      },
      variable,
    );
    const total = slots.reduce((all, at) => all - (given.get(at) ?? 0), 0);
    return {
      terms: [...(line?.terms ?? []), { variable: sum, factor: -1 }],
      total,
      by: [id],
    };
  });
  const whole = wholePool(figure, open.length);
  if (whole !== null) equations.push(whole);
  const most = cards === null ? maxNumber : Math.max(...cards);
  const settled = settle(equations, [...open.map((): Range => [0, most]), [0, maxNumber]]);
  const told = settled.end === "filled" ? settled.told.find((t) => t.variable === sum) : undefined;
  // The equations know no card, so whether some cards fill the grid is the core's to say.
  const filled =
    cards === null || told === undefined
      ? null
      : solve(figureProblem(figure).problem, constraintsLimit);
  const undecided = filled !== null && "undecided" in filled;
  const none =
    settled.end === "none" || (filled !== null && !undecided && filled.outcome === "none");
  if (told === undefined || none || undecided) {
    // Two fillings that differ in it, or, of a pool, lines alone that leave it open.
    const loose =
      settled.end === "filled" && !undecided && (cards !== null || settled.apart.has(sum));
    errors.push({
      path,
      message:
        loose && !none
          ? `a ${words(figure).figure} that tells the sum of its lines: two fillings differ in it`
          : valueFault(figure, none ? "none" : "undecided"),
    });
    return undefined;
  }
  const before = settled.end === "filled" ? settled.told.slice(0, settled.told.indexOf(told)) : [];
  const steps = before.map(({ variable: v, value: left, by }) => ({
    place: (figure.places[open[v] as number] as Spot).id,
    lost: most,
    left: [left],
    by: [...by],
  }));
  return { asks: "sum", answer: told.value, witness: { steps, by: [...told.by] } };
}

/** The names of the goals, one of which a scene's goal gives. */
export const goalNames = ["value", "fill"] as const;

/** The goal of a figure whose equal lines make a sum it does not tell. */
export const equalGoal = "sum";

/**
 * The scene's goal, answered on the core, or undefined with its errors added: a goal only beside
 * the row of options, whose numbers a state meets it with, and the box only holding the answer.
 */
export function readGoal(value: unknown, figure: Figure, errors: SceneError[]): Goal | undefined {
  const path = "/goal";
  const before = errors.length;
  const names = figure.equal === null ? goalNames : ([...goalNames, equalGoal] as const);
  const members = object(value, path, errors, [], [...names]);
  if (members === undefined || errors.length > before) return undefined;
  const named = names.filter((name) => Object.hasOwn(members, name));
  const asks = named[0];
  if (asks === undefined || named.length > 1) {
    errors.push({ path, message: `one goal, ${names.join(" or ")}` });
    return undefined;
  }
  const box = figure.box;
  if (box === null) {
    errors.push({ path, message: "a goal only beside the row of options, whose numbers meet it" });
    return undefined;
  }
  if (asks === equalGoal) return readSum(members.sum, figure, errors);
  return asks === "value"
    ? readValue(members.value, figure, box, errors)
    : readFill(members.fill, figure, box, errors);
}
