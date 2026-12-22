// The core of constraints: every solution of a problem of variables over small whole numbers and
// the constraints between them — a name's place, a person's thing, a number in a cell —, found by
// trying the values of each variable in turn, in a fixed order, so that a problem gives the same
// solutions in the same order at a module's build and on every device. The names, places and
// things are the kind's: the core sees only the variables' numbers. It derives the answer by steps,
// as a child solves such a task, for a hint and a walkthrough. It counts its work and stops past
// the limit its caller gives, as the search core does.

import type { Json } from "./kind.js";

/**
 * The limit of work of every kind on this core, which the kind gives to solve, derive and tell: the
 * time of a unit of work, at its slowest over the calls measured of 100,000 units and more, times
 * the limit is under a second on the stand-in for a phone, and the course's tasks measured decide at
 * a small part of it (measurements 10.1). The core does all the work it counts, whatever the kind,
 * so one limit holds for every kind; a change of it, or of how the core counts work, proves every
 * scene again.
 */
export const constraintsLimit = 15_000_000;

/**
 * The form of the key this core adds, as the scene schema of a kind on it declares it under
 * $defs/key beside the form of a told answer — a whole number, or a part as `line` and `cards`
 * declare theirs —: "untold", where two solutions answer apart.
 */
export const untoldKeySchema: Json = {
  description: "The scene's clues leave the answer open: two of their solutions answer apart.",
  const: "untold",
};

/**
 * A constraint on the variables, each by its index in the problem's domains:
 * - `in`, the variable takes one of the values, `out`, none of them: Mei is at the right end, Kim
 *   is not first;
 * - `match`, the variable takes a value whose row is like the pattern, as `matches` reads it: a
 *   code drawn read against a key's lines, a smudged sign of it any, a wrong code mended by one;
 * - `distinct`, no two of the variables take one value: names on places, a row of a square;
 * - `pool`, the variables take values of the list, none more often than the list holds it: cards
 *   each to use once, two cards of one number among them;
 * - `less`, a takes a smaller value than b: older, taller, stands in front;
 * - `next`, b takes a's value and one more: Leo stands just in front of Eva;
 * - `adjacent`, a's and b's values differ by one, `apart`, by anything else: neighbours and not;
 * - `around`, on a ring of so many places, the values the numbers of its places, b stands one of the
 *   counts of places on from a: next to it, half the ring away, or, by every other count, neither;
 * - `sum`, the variables' values add up to the total: the two squares of a frame;
 * - `linear`, the values, each times its factor, add up to the total, or with `less` to less
 *   than it: the things on two pans of a balance, a pan's things times one and the other's times
 *   minus one, level or tipped;
 * - `together`, the variables take, in their order, the values of one of the rows: a sign on a box
 *   that is true exactly where what it says of the prize holds.
 */
export type Constraint =
  | { readonly kind: "in" | "out"; readonly variable: number; readonly values: readonly number[] }
  | {
      readonly kind: "match";
      readonly variable: number;
      /** Each value's row, by the value: a value with no row is like no pattern. */
      readonly rows: readonly (readonly number[])[];
      /** The row a value's is held to; null at a place any member matches. */
      readonly pattern: readonly (number | null)[];
      /** How many places of the pattern, at most, a row may differ at. */
      readonly most: number;
    }
  | { readonly kind: "distinct"; readonly variables: readonly number[] }
  | {
      readonly kind: "pool";
      readonly variables: readonly number[];
      readonly values: readonly number[];
    }
  | {
      readonly kind: "less" | "next" | "adjacent" | "apart";
      readonly a: number;
      readonly b: number;
    }
  | {
      readonly kind: "around";
      readonly a: number;
      readonly b: number;
      /** The ring's count of places. */
      readonly places: number;
      /** How many places on, the way the numbers grow, b may stand from a: each 0 to places - 1. */
      readonly by: readonly number[];
    }
  | { readonly kind: "sum"; readonly variables: readonly number[]; readonly total: number }
  | {
      readonly kind: "linear";
      readonly terms: readonly Term[];
      readonly relation: "equal" | "less";
      readonly total: number;
    }
  | {
      readonly kind: "together";
      readonly variables: readonly number[];
      /** Each row a value for each variable, in the order of the variables. */
      readonly rows: readonly (readonly number[])[];
    };

/**
 * Whether a row is like the pattern: as long as it, and differing from it at most places at most,
 * a null of the pattern differing from no member. No row is like none.
 */
export function matches(
  row: readonly number[] | undefined,
  pattern: readonly (number | null)[],
  most: number,
): boolean {
  if (row?.length !== pattern.length) return false;
  let differ = 0;
  pattern.forEach((member, place) => {
    if (member !== null && member !== row[place]) differ += 1;
  });
  return differ <= most;
}

/** A variable of a constraint `linear` and its factor, a safe integer other than 0. */
export interface Term {
  readonly variable: number;
  readonly factor: number;
}

export interface Problem {
  /**
   * Each variable's values, in the order the kind gives the variables, each list safe integers in
   * strictly ascending order: the order in which the search tries them.
   */
  readonly domains: readonly (readonly number[])[];
  readonly constraints: readonly Constraint[];
}

/** A solution: the value of each variable, in the problem's order. */
export type Solution = readonly number[];

export type Solved =
  | {
      /** The solutions in the order of the search, at most two unless all were asked for. */
      readonly solutions: readonly Solution[];
      /** Whether the problem has no solution, exactly one or more than one. */
      readonly outcome: "none" | "one" | "many";
      readonly work: number;
    }
  | { readonly undecided: "limit"; readonly work: number };

// A constraint as the search checks it: whether the values of the variables up to the one just
// given, by index, can still meet it, the variables after it free within their domains.
interface Check {
  // What the check reads: the count of the constraint's variables, or of its rows.
  readonly work: number;
  holds(values: readonly number[], at: number): boolean;
}

/**
 * Every solution of the problem in the order of the search — the variables given values in their
 * order, each variable's values in ascending order —, or the first two where all is false, which
 * tells one solution from many; undecided where the work passes workLimit. The work counts each
 * value tried as one, and each constraint checked as the count of its variables — of its rows for
 * `together` —, what its check reads; it is added in full before the value is checked, whichever
 * check refuses it, so the search stops at the same value on every run. Throws where the problem
 * is no problem — a variable out of range, a domain not ascending, a value no safe integer —: a
 * fault of the kind, not of its scene.
 */
export function solve(problem: Problem, workLimit: number, all = false): Solved {
  if (!(workLimit >= 0)) {
    throw new RangeError("the limit of work is a number from 0");
  }
  const { domains } = problem;
  const watch = watched(problem);
  const values: number[] = domains.map(() => 0);
  const solutions: Solution[] = [];
  let work = 0;
  // Whether the search is to go on: false once it found enough solutions or passed the limit.
  const go = (at: number): boolean => {
    if (at === domains.length) {
      solutions.push([...values]);
      return all || solutions.length < 2;
    }
    const checks = watch[at] as readonly Check[];
    const cost = 1 + checks.reduce((sum, check) => sum + check.work, 0);
    for (const value of domains[at] as readonly number[]) {
      work += cost;
      if (work > workLimit) {
        return false;
      }
      values[at] = value;
      if (checks.every((check) => check.holds(values, at)) && !go(at + 1)) {
        return false;
      }
    }
    return true;
  };
  go(0);
  if (work > workLimit) {
    return { undecided: "limit", work };
  }
  const outcome = solutions.length === 0 ? "none" : solutions.length === 1 ? "one" : "many";
  return { solutions, outcome, work };
}

/**
 * What read gives on every solution, where it gives one value on them all; undefined where two
 * solutions differ on it, or there is none. A variable's value is read as `(s) => s[variable]`, the
 * variable that holds a value as `(s) => s.indexOf(value)`, -1 where none does: the kind reads it
 * as nobody.
 */
export function shared(
  solutions: readonly Solution[],
  read: (solution: Solution) => number,
): number | undefined {
  const [first, ...rest] = solutions;
  if (first === undefined) {
    return undefined;
  }
  const value = read(first);
  return rest.every((solution) => read(solution) === value) ? value : undefined;
}

// Each variable's checks, in the order of the constraints: a constraint is checked as each of its
// variables is given a value, from the first whose value it can refuse.
function watched(problem: Problem): (readonly Check[])[] {
  const { domains, constraints } = problem;
  const least: number[] = [];
  const most: number[] = [];
  domains.forEach((domain, variable) => {
    domain.forEach((value, index) => {
      if (!Number.isSafeInteger(value) || (index > 0 && value <= (domain[index - 1] as number))) {
        throw new RangeError(
          `the domain of variable ${variable} is no ascending list of safe integers`,
        );
      }
    });
    least.push(domain[0] ?? 0);
    most.push(domain[domain.length - 1] ?? 0);
  });
  const watch: Check[][] = domains.map(() => []);
  const variable = (index: number): number => {
    if (!Number.isInteger(index) || index < 0 || index >= domains.length) {
      throw new RangeError(`no variable ${index}`);
    }
    return index;
  };
  for (const constraint of constraints) {
    switch (constraint.kind) {
      case "in":
      case "out": {
        const at = variable(constraint.variable);
        if (!constraint.values.every((value) => Number.isSafeInteger(value))) {
          throw new RangeError("the values of in and out are safe integers");
        }
        const among = new Set(constraint.values);
        const inside = constraint.kind === "in";
        watch[at]?.push({ work: 1, holds: (values) => among.has(values[at] as number) === inside });
        break;
      }
      case "match": {
        const at = variable(constraint.variable);
        const { rows, pattern, most } = constraint;
        const whole = (value: unknown): boolean => Number.isSafeInteger(value);
        if (
          !rows.every((row) => row.every(whole)) ||
          !pattern.every((member) => member === null || whole(member)) ||
          !whole(most) ||
          most < 0
        ) {
          throw new RangeError("the rows and pattern of match are safe integers, its most from 0");
        }
        watch[at]?.push({
          work: 1,
          holds: (values) => matches(rows[values[at] as number], pattern, most),
        });
        break;
      }
      case "distinct": {
        const members = ordered(constraint.variables.map(variable));
        // The first member alone can clash with none.
        for (const at of members.slice(1)) {
          const before = members.filter((member) => member < at);
          watch[at]?.push({
            work: members.length,
            holds: (values) => before.every((member) => values[member] !== values[at]),
          });
        }
        break;
      }
      case "pool": {
        const members = ordered(constraint.variables.map(variable));
        const counts = countsOf(constraint.values);
        for (const at of members) {
          const before = members.filter((member) => member < at);
          watch[at]?.push({
            work: members.length,
            holds: (values) => {
              const value = values[at] as number;
              const taken = before.filter((member) => values[member] === value).length;
              return taken < (counts.get(value) ?? 0);
            },
          });
        }
        break;
      }
      case "less":
      case "next":
      case "adjacent":
      case "apart": {
        const { a, b } = constraint;
        const [, later] = ordered([variable(a), variable(b)]);
        const pair = pairs[constraint.kind];
        watch[later as number]?.push({
          work: 2,
          holds: (values) => pair(values[a] as number, values[b] as number),
        });
        break;
      }
      case "around": {
        const { a, b, places, by } = constraint;
        const [, later] = ordered([variable(a), variable(b)]);
        if (!Number.isSafeInteger(places) || places < 1) {
          throw new RangeError("a ring's places are a whole number from 1");
        }
        if (!by.every((on) => Number.isInteger(on) && on >= 0 && on < places)) {
          throw new RangeError("the counts of around are places of its ring");
        }
        watch[later as number]?.push({
          work: 2,
          holds: (values) => around(constraint, values[a] as number, values[b] as number),
        });
        break;
      }
      case "sum": {
        const members = ordered(constraint.variables.map(variable));
        if (members.length === 0) {
          throw new RangeError("a sum has variables");
        }
        const bound = members.reduce(
          (sum, at) => sum + Math.max(-(least[at] as number), most[at] as number),
          0,
        );
        // What a check works out, the total less what the members add, stays a safe integer too.
        if (
          !Number.isSafeInteger(constraint.total) ||
          !Number.isSafeInteger(Math.abs(constraint.total) + bound)
        ) {
          throw new RangeError("a sum and its variables' values are safe integers");
        }
        for (const at of members) {
          // The members after the one given are free within their domains: the sum can still be
          // met while the total lies between the least and the most they can add.
          watch[at]?.push({
            work: members.length,
            holds: (values) => {
              let low = 0;
              let high = 0;
              for (const member of members) {
                low += member <= at ? (values[member] as number) : (least[member] as number);
                high += member <= at ? (values[member] as number) : (most[member] as number);
              }
              return low <= constraint.total && constraint.total <= high;
            },
          });
        }
        break;
      }
      case "linear": {
        const { terms, relation, total } = constraint;
        const members = ordered(terms.map((term) => variable(term.variable)));
        if (members.length === 0) {
          throw new RangeError("a linear constraint has variables");
        }
        if (!terms.every((term) => Number.isSafeInteger(term.factor) && term.factor !== 0)) {
          throw new RangeError("a linear constraint's factors are safe integers other than 0");
        }
        if (relation !== "equal" && relation !== "less") {
          throw new RangeError("a linear constraint's relation is equal or less");
        }
        const bound = terms.reduce(
          (sum, { variable: at, factor }) =>
            sum + Math.abs(factor) * Math.max(-(least[at] as number), most[at] as number),
          0,
        );
        // What a check works out, the total less what the terms add, stays a safe integer too.
        if (!Number.isSafeInteger(total) || !Number.isSafeInteger(Math.abs(total) + bound)) {
          throw new RangeError("a linear constraint and its terms' values are safe integers");
        }
        for (const at of members) {
          // The terms after the one given are free within their domains, each times its factor.
          watch[at]?.push({
            work: members.length,
            holds: (values) => {
              let low = 0;
              let high = 0;
              for (const { variable: member, factor } of terms) {
                const [a, b] =
                  member <= at
                    ? [values[member] as number, values[member] as number]
                    : [least[member] as number, most[member] as number];
                low += Math.min(factor * a, factor * b);
                high += Math.max(factor * a, factor * b);
              }
              return relation === "equal" ? low <= total && total <= high : low < total;
            },
          });
        }
        break;
      }
      case "together": {
        const { variables, rows } = constraint;
        const members = ordered(variables.map(variable));
        if (members.length === 0) {
          throw new RangeError("a constraint together has variables");
        }
        if (
          !rows.every(
            (row) =>
              row.length === variables.length && row.every((value) => Number.isSafeInteger(value)),
          )
        ) {
          throw new RangeError("a row of together has a safe integer for each of its variables");
        }
        for (const at of members) {
          // The members after the one given are free within their domains.
          watch[at]?.push({
            work: rows.length,
            holds: (values) =>
              rows.some((row) =>
                variables.every((member, place) =>
                  member <= at
                    ? values[member] === row[place]
                    : domains[member]?.includes(row[place] as number),
                ),
              ),
          });
        }
        break;
      }
    }
  }
  return watch;
}

// How each constraint of two variables holds, on a's value and b's.
const pairs: Readonly<
  Record<"less" | "next" | "adjacent" | "apart", (a: number, b: number) => boolean>
> = {
  less: (a, b) => a < b,
  next: (a, b) => b === a + 1,
  adjacent: (a, b) => Math.abs(a - b) === 1,
  apart: (a, b) => Math.abs(a - b) !== 1,
};

// Whether b's value stands one of the constraint's counts of places on from a's round its ring. The
// remainder is worked out here, not by arith.ts: Node loads this source as it is for its
// measurement, and an import of another module's code would not resolve there.
function around(
  { places, by }: Extract<Constraint, { kind: "around" }>,
  a: number,
  b: number,
): boolean {
  return by.includes((((b - a) % places) + places) % places);
}

// How often a pool holds each of its values; a value that is no safe integer is a fault.
function countsOf(values: readonly number[]): Map<number, number> {
  if (!values.every((value) => Number.isSafeInteger(value))) {
    throw new RangeError("the values of a pool are safe integers");
  }
  const counts = new Map<number, number>();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return counts;
}

// The variables in ascending order, each once: a constraint that names one twice is a fault.
function ordered(variables: readonly number[]): number[] {
  const sorted = [...variables].sort((x, y) => x - y);
  if (sorted.some((at, index) => index > 0 && at === sorted[index - 1])) {
    throw new RangeError("a constraint names a variable twice");
  }
  return sorted;
}

/**
 * A step of a derivation, which a hint and a walkthrough show: the variable and the values it
 * loses, its values left — one where it got its value, none where the clues disagree — and why:
 * - `by`, the constraints, by their index in the problem, in its order, each of which refuses a
 *   value lost, no values left to its other variables meeting it with that one;
 * - `tried`, the one value lost was supposed, and these steps from it reach a variable with no
 *   value left: a try, refused.
 * The words of a step, and which steps a hint or a walkthrough shows, are the kind's: the core
 * names a constraint by its index alone, which the kind reads as its clue.
 */
export type Step =
  | {
      readonly variable: number;
      readonly lost: readonly number[];
      readonly left: readonly number[];
      readonly by: readonly number[];
    }
  | {
      readonly variable: number;
      readonly lost: readonly [number];
      readonly left: readonly number[];
      readonly tried: readonly Step[];
    };

export type Derived =
  | {
      readonly steps: readonly Step[];
      /**
       * solved, every variable has one value left, the one solution; contradiction, a variable has
       * none, so there is no solution; open, every value left is some solution's, so there are more.
       */
      readonly end: "solved" | "contradiction" | "open";
      /** Each variable's values left once the steps are taken. */
      readonly domains: readonly (readonly number[])[];
      readonly work: number;
    }
  | { readonly undecided: "limit"; readonly work: number };

/**
 * What a task asks of the solutions: a variable's value, as Bisi's island, or the variable that
 * holds a value, as who is first, -1 where none does.
 */
export type Question = { readonly variable: number } | { readonly holder: number };

export type Told =
  | {
      /** The one answer every solution gives, and the derivation that reaches it. */
      readonly outcome: "told";
      readonly value: number;
      readonly steps: readonly Step[];
      readonly work: number;
    }
  | {
      /** Two solutions whose answers differ: "It cannot be told". */
      readonly outcome: "untold";
      readonly solutions: readonly [Solution, Solution];
      readonly work: number;
    }
  | {
      /** No solution, and the derivation that reaches a variable with no value left. */
      readonly outcome: "none";
      readonly steps: readonly Step[];
      readonly work: number;
    }
  | { readonly undecided: "limit"; readonly work: number };

// Thrown once the work passes its limit, and caught where the derivation began.
class Passed extends Error {}

// The work of a derivation, the searches' within it included, against its limit.
class Budget {
  work = 0;
  readonly limit: number;

  constructor(limit: number) {
    this.limit = limit;
  }

  count(work = 1): void {
    this.work += work;
    if (this.work > this.limit) {
      throw new Passed("the limit of work");
    }
  }

  solve(problem: Problem): Exclude<Solved, { undecided: "limit" }> {
    const result = solve(problem, this.limit - this.work);
    this.count(result.work);
    // The search passes what is left only where the count above throws.
    return result as Exclude<Solved, { undecided: "limit" }>;
  }
}

// Each member of a union without its work.
type Unworked<T> = T extends unknown ? Omit<T, "work"> : never;

// What a derivation gives, or undecided where its work passed the limit; any other error thrown on.
function within<T>(
  budget: Budget,
  run: () => T,
): (T & { readonly work: number }) | { readonly undecided: "limit"; readonly work: number } {
  try {
    return { ...run(), work: budget.work };
  } catch (error) {
    if (error instanceof Passed) {
      return { undecided: "limit", work: budget.work };
    }
    throw error;
  }
}

/**
 * The derivation of a problem by steps, in a fixed order, as a child solves a task of clues: the
 * first variable, in the problem's order, one of whose values a constraint refuses — no values left
 * to the constraint's other variables meet it with that one — loses every value its constraints so
 * refuse, and the steps begin again from the first variable. Where no constraint refuses a value, a
 * value that no solution holds is tried — of the variable with the fewest values left, the first in
 * order of those with as many, its values ascending — and its own steps, down to a variable with no
 * value left, refuse it. The steps end where every variable has one value, where one has none, or
 * where every value left is some solution's. The work counts each value a constraint's check tries
 * as one, and the search's work for each try; past workLimit the derivation is undecided. Throws
 * where the problem is no problem, as solve does.
 */
export function derive(problem: Problem, workLimit: number): Derived {
  const budget = begin(problem, workLimit);
  const domains = problem.domains.map((domain) => [...domain]);
  return within<Unworked<Extract<Derived, { end: string }>>>(budget, () => ({
    ...steady(problem, domains, budget),
    domains,
  }));
}

/**
 * What the problem's solutions answer to the question: the one answer every solution gives, with
 * the derivation that reaches it; two solutions whose answers differ, the first in the order of the
 * search and one that searches with a constraint more find, in a fixed order, never listing every
 * solution; or no solution, with the derivation that finds
 * none. The work is the searches' and the derivation's, each counted as solve and derive count it,
 * and past workLimit the answer is undecided. Throws where the problem or the question is none.
 */
export function tell(problem: Problem, question: Question, workLimit: number): Told {
  const budget = begin(problem, workLimit);
  const asked = "variable" in question ? question.variable : question.holder;
  if (
    "variable" in question
      ? !Number.isInteger(asked) || asked < 0 || asked >= problem.domains.length
      : !Number.isSafeInteger(asked)
  ) {
    throw new RangeError(`no question of ${asked}`);
  }
  const read = (solution: Solution): number =>
    "variable" in question ? (solution[asked] as number) : solution.indexOf(asked);
  const fresh = (): number[][] => problem.domains.map((domain) => [...domain]);
  return within<Unworked<Exclude<Told, { undecided: "limit" }>>>(budget, () => {
    const { solutions, outcome } = budget.solve(problem);
    const first = solutions[0];
    if (first === undefined) {
      return { outcome: "none", steps: steady(problem, fresh(), budget).steps };
    }
    const other =
      solutions.find((solution) => read(solution) !== read(first)) ??
      (outcome === "many" ? apart(problem, question, read(first), budget) : undefined);
    if (other !== undefined) {
      return { outcome: "untold", solutions: [first, other] };
    }
    return { outcome: "told", value: read(first), steps: steady(problem, fresh(), budget).steps };
  });
}

/** A value a constraint gives a variable: every other variable it names has one value left. */
export interface Forcing {
  readonly variable: number;
  readonly value: number;
  /** The constraint, by its index in the problem. */
  readonly by: number;
}

export type Forced =
  | {
      readonly steps: readonly Forcing[];
      /**
       * held, every variable has one value and every constraint holds; open, some variable has more
       * and no constraint breaks or leaves a variable with no value.
       */
      readonly end: "held" | "open";
      readonly work: number;
    }
  | {
      readonly steps: readonly Forcing[];
      /** The first constraint, in the problem's order, whose variables all have one value and that breaks. */
      readonly end: "broken";
      readonly constraint: number;
      readonly work: number;
    }
  | {
      readonly steps: readonly Forcing[];
      /** The first constraint that leaves its one variable with more than one value none it may take. */
      readonly end: "stuck";
      readonly constraint: number;
      readonly variable: number;
      readonly work: number;
    }
  | { readonly undecided: "limit"; readonly work: number };

// The constraints that say which values a variable may take, not which one it takes: a card of a
// pool, a value kept in or out, a row like a pattern. The others give a variable its value.
const allows = (constraint: Constraint): boolean =>
  constraint.kind === "in" ||
  constraint.kind === "out" ||
  constraint.kind === "match" ||
  constraint.kind === "distinct" ||
  constraint.kind === "pool";

/**
 * What the values fixed — each variable with one value in its domain, a supposition among them —
 * force, step by step, as a child fills a figure from a number tried. A constraint that is not
 * `in`, `out`, `match`, `distinct` or `pool` and leaves one variable with more than one value, every other
 * it names having one, gives it its value where exactly one value of its domain meets it and the
 * constraints of what values it may take let it, as the side of a triangle with one empty circle
 * gives the circle its number while a card is left for it; each step is the first such, in the
 * problem's order, and one that gives nothing is passed for the next. The
 * steps end where no constraint gives a value: then at the first constraint whose variables all
 * have one value and that breaks, as a side whose three numbers do not make its sum; else at the
 * first that leaves its one variable none it may take, as a side that needs a number no card
 * left holds; else held or open. Unlike derive, it never narrows a variable to a range and never
 * tries a value: it lays what a supposition gives, not the answer. The work counts each value a
 * constraint's check tries as one; past workLimit it is undecided. Throws where the problem is
 * none, as solve does.
 */
export function force(problem: Problem, workLimit: number): Forced {
  const budget = begin(problem, workLimit);
  const domains = problem.domains.map((domain) => [...domain]);
  const fixed = (variable: number): boolean => (domains[variable] as number[]).length === 1;
  const lets = (variable: number, value: number): boolean =>
    problem.constraints.every(
      (constraint) =>
        !allows(constraint) ||
        !members(constraint).includes(variable) ||
        holds(constraint, variable, value, domains, budget),
    );
  // The rules, by their index, that leave one variable free: that variable, and the values of its
  // domain each meets, the values it may take among them.
  const free = (): { index: number; variable: number; meets: number[]; let: number[] }[] =>
    problem.constraints.flatMap((constraint, index) => {
      if (allows(constraint)) return [];
      const open = members(constraint).filter((member) => !fixed(member));
      const variable = open[0];
      if (variable === undefined || open.length > 1) return [];
      const meets = (domains[variable] as number[]).filter((value) =>
        holds(constraint, variable, value, domains, budget),
      );
      return [{ index, variable, meets, let: meets.filter((value) => lets(variable, value)) }];
    });
  return within<Unworked<Exclude<Forced, { undecided: "limit" }>>>(budget, () => {
    const steps: Forcing[] = [];
    for (;;) {
      const gives = free().find((rule) => rule.meets.length === 1 && rule.let.length === 1);
      if (gives === undefined) break;
      const value = gives.let[0] as number;
      domains[gives.variable] = [value];
      steps.push({ variable: gives.variable, value, by: gives.index });
    }
    const broken = problem.constraints.findIndex((constraint) => {
      const named = members(constraint);
      const first = named[0];
      return (
        first !== undefined &&
        named.every(fixed) &&
        !holds(constraint, first, (domains[first] as number[])[0] as number, domains, budget)
      );
    });
    if (broken >= 0) return { steps, end: "broken", constraint: broken };
    const stuck = free().find((rule) => rule.let.length === 0);
    if (stuck !== undefined) {
      return { steps, end: "stuck", constraint: stuck.index, variable: stuck.variable };
    }
    return { steps, end: domains.every((_, variable) => fixed(variable)) ? "held" : "open" };
  });
}

// The limit checked and the problem read as the search reads it, which throws on one that is none.
function begin(problem: Problem, workLimit: number): Budget {
  if (!(workLimit >= 0)) {
    throw new RangeError("the limit of work is a number from 0");
  }
  watched(problem);
  return new Budget(workLimit);
}

// A solution whose answer differs from the first solution's, found by searches each with one
// constraint more, in a fixed order: for a variable, its value kept out; for a holder, the holder
// kept from the value, then each variable before it given the value, since the first variable
// that holds a value answers; for nobody, each variable given the value in turn. The first
// solution of the first search that finds one; undefined where every solution gives the answer.
function apart(
  problem: Problem,
  question: Question,
  answer: number,
  budget: Budget,
): Solution | undefined {
  const more = (constraint: Constraint): Solution | undefined =>
    budget.solve({ domains: problem.domains, constraints: [...problem.constraints, constraint] })
      .solutions[0];
  if ("variable" in question) {
    return more({ kind: "out", variable: question.variable, values: [answer] });
  }
  const values = [question.holder];
  const kept = answer >= 0 ? more({ kind: "out", variable: answer, values }) : undefined;
  if (kept !== undefined) {
    return kept;
  }
  const before = answer >= 0 ? answer : problem.domains.length;
  for (let variable = 0; variable < before; variable += 1) {
    const found = more({ kind: "in", variable, values });
    if (found !== undefined) {
      return found;
    }
  }
  return undefined;
}

// The steps from the domains as they are, which they narrow in place: the constraints' refusals
// until none refuses a value, then a try, until the derivation ends.
function steady(
  problem: Problem,
  domains: number[][],
  budget: Budget,
): { steps: Step[]; end: "solved" | "contradiction" | "open" } {
  const naming = domains.map((): number[] => []);
  problem.constraints.forEach((constraint, index) => {
    for (const variable of members(constraint)) {
      naming[variable]?.push(index);
    }
  });
  const steps: Step[] = [];
  for (;;) {
    if (domains.some((domain) => domain.length === 0)) {
      return { steps, end: "contradiction" };
    }
    const step = refusal(problem, naming, domains, budget) ?? attempt(problem, domains, budget);
    if (step === undefined) {
      return { steps, end: domains.every((domain) => domain.length === 1) ? "solved" : "open" };
    }
    steps.push(step);
  }
}

// The first variable one of whose values a constraint refuses, every value its constraints so
// refuse taken away.
function refusal(
  problem: Problem,
  naming: readonly (readonly number[])[],
  domains: number[][],
  budget: Budget,
): Step | undefined {
  for (const [variable, domain] of domains.entries()) {
    let left = domain;
    const by: number[] = [];
    for (const index of naming[variable] as readonly number[]) {
      const constraint = problem.constraints[index] as Constraint;
      const kept = left.filter((value) => holds(constraint, variable, value, domains, budget));
      if (kept.length < left.length) {
        by.push(index);
        left = kept;
      }
    }
    if (left.length < domain.length) {
      const lost = domain.filter((value) => !left.includes(value));
      domains[variable] = left;
      return { variable, lost, left: [...left], by };
    }
  }
  return undefined;
}

// A try that no solution completes, refused by its own steps; undefined where every value left is
// some solution's.
function attempt(problem: Problem, domains: number[][], budget: Budget): Step | undefined {
  const order = domains
    .map((domain, variable) => ({ variable, size: domain.length }))
    .filter(({ size }) => size > 1)
    .sort((x, y) => x.size - y.size || x.variable - y.variable);
  for (const { variable } of order) {
    const domain = domains[variable] as number[];
    for (const value of domain) {
      const supposed = domains.map((values, at) => (at === variable ? [value] : [...values]));
      if (
        budget.solve({ domains: supposed, constraints: problem.constraints }).outcome !== "none"
      ) {
        continue;
      }
      // With no solution its own steps end in a variable with no value left.
      const { steps } = steady(problem, supposed, budget);
      const left = domain.filter((other) => other !== value);
      domains[variable] = left;
      return { variable, lost: [value], left: [...left], tried: steps };
    }
  }
  return undefined;
}

// Whether some values left to the constraint's other variables meet it with the variable at the
// value; each value tried counts one of the work.
function holds(
  constraint: Constraint,
  variable: number,
  value: number,
  domains: readonly (readonly number[])[],
  budget: Budget,
): boolean {
  switch (constraint.kind) {
    case "in":
    case "out":
      budget.count();
      return constraint.values.includes(value) === (constraint.kind === "in");
    case "match":
      budget.count();
      return matches(constraint.rows[value], constraint.pattern, constraint.most);
    case "less":
    case "next":
    case "adjacent":
    case "apart": {
      const pair = pairs[constraint.kind];
      const first = constraint.a === variable;
      return (domains[first ? constraint.b : constraint.a] as readonly number[]).some((other) => {
        budget.count();
        return first ? pair(value, other) : pair(other, value);
      });
    }
    case "around": {
      const first = constraint.a === variable;
      return (domains[first ? constraint.b : constraint.a] as readonly number[]).some((other) => {
        budget.count();
        return first ? around(constraint, value, other) : around(constraint, other, value);
      });
    }
    case "distinct":
      return distinctFrom(
        constraint.variables.filter((member) => member !== variable),
        new Set([value]),
        domains,
        budget,
      );
    case "pool": {
      budget.count();
      const counts = countsOf(constraint.values);
      const left = counts.get(value) ?? 0;
      if (left === 0) {
        return false;
      }
      counts.set(value, left - 1);
      return pooledFrom(
        constraint.variables.filter((member) => member !== variable),
        counts,
        domains,
        budget,
      );
    }
    case "sum": {
      const others = constraint.variables.filter((member) => member !== variable);
      return reaches(others, constraint.total - value, domains, budget);
    }
    case "linear": {
      const own = constraint.terms.find((term) => term.variable === variable) as Term;
      const others = constraint.terms.filter((term) => term !== own);
      const rest = constraint.total - own.factor * value;
      return constraint.relation === "equal"
        ? reachesLinear(others, rest, domains, budget)
        : lowest(others, domains, budget) < rest;
    }
    case "together":
      return constraint.rows.some((row) => {
        budget.count();
        return constraint.variables.every((member, place) =>
          member === variable
            ? row[place] === value
            : domains[member]?.includes(row[place] as number),
        );
      });
  }
}

// The least and the most the terms can add, each times its factor, over the values left to them.
function span(
  terms: readonly Term[],
  domains: readonly (readonly number[])[],
): { readonly low: number; readonly high: number } {
  let low = 0;
  let high = 0;
  for (const { variable, factor } of terms) {
    const domain = domains[variable] as readonly number[];
    const a = factor * (domain[0] ?? 0);
    const b = factor * (domain[domain.length - 1] ?? 0);
    low += Math.min(a, b);
    high += Math.max(a, b);
  }
  return { low, high };
}

// The least the terms can add over the values left to them, each term read one of the work. A
// derivation asks it only while every variable has a value left.
function lowest(
  terms: readonly Term[],
  domains: readonly (readonly number[])[],
  budget: Budget,
): number {
  budget.count(terms.length);
  return span(terms, domains).low;
}

// Whether values left to the terms, each times its factor, add up to the total; a total past what
// they can add at least or at most is refused before a value is tried.
function reachesLinear(
  terms: readonly Term[],
  total: number,
  domains: readonly (readonly number[])[],
  budget: Budget,
): boolean {
  const [term, ...rest] = terms;
  if (term === undefined) {
    return total === 0;
  }
  const { low, high } = span(terms, domains);
  if (total < low || total > high) {
    return false;
  }
  return (domains[term.variable] as readonly number[]).some((value) => {
    budget.count();
    return reachesLinear(rest, total - term.factor * value, domains, budget);
  });
}

// Whether the members can take values left to them, no two alike and none of those taken.
function distinctFrom(
  members: readonly number[],
  taken: Set<number>,
  domains: readonly (readonly number[])[],
  budget: Budget,
): boolean {
  const [member, ...rest] = members;
  if (member === undefined) {
    return true;
  }
  return (domains[member] as readonly number[]).some((value) => {
    budget.count();
    if (taken.has(value)) {
      return false;
    }
    taken.add(value);
    const filled = distinctFrom(rest, taken, domains, budget);
    taken.delete(value);
    return filled;
  });
}

// Whether the members can take values left to them, none more often than the pool still holds it.
function pooledFrom(
  members: readonly number[],
  counts: Map<number, number>,
  domains: readonly (readonly number[])[],
  budget: Budget,
): boolean {
  const [member, ...rest] = members;
  if (member === undefined) {
    return true;
  }
  return (domains[member] as readonly number[]).some((value) => {
    budget.count();
    const left = counts.get(value) ?? 0;
    if (left === 0) {
      return false;
    }
    counts.set(value, left - 1);
    const filled = pooledFrom(rest, counts, domains, budget);
    counts.set(value, left);
    return filled;
  });
}

// Whether values left to the members add up to the total; a total past what they can add at least
// or at most is refused before a value is tried.
function reaches(
  members: readonly number[],
  total: number,
  domains: readonly (readonly number[])[],
  budget: Budget,
): boolean {
  const [member, ...rest] = members;
  if (member === undefined) {
    return total === 0;
  }
  let low = 0;
  let high = 0;
  for (const at of members) {
    const domain = domains[at] as readonly number[];
    low += domain[0] ?? 0;
    high += domain[domain.length - 1] ?? 0;
  }
  if (total < low || total > high) {
    return false;
  }
  return (domains[member] as readonly number[]).some((value) => {
    budget.count();
    return reaches(rest, total - value, domains, budget);
  });
}

// The variables a constraint names.
function members(constraint: Constraint): readonly number[] {
  switch (constraint.kind) {
    case "in":
    case "out":
    case "match":
      return [constraint.variable];
    case "distinct":
    case "pool":
    case "sum":
    case "together":
      return constraint.variables;
    case "linear":
      return constraint.terms.map((term) => term.variable);
    default:
      return [constraint.a, constraint.b];
  }
}
