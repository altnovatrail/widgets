// The core of constraints: every solution of a problem of variables over small whole numbers and
// the constraints between them — a name's place, a person's thing, a number in a cell —, found by
// trying the values of each variable in turn, in a fixed order, so that a problem gives the same
// solutions in the same order at a module's build and on every device. The names, places and
// things are the kind's: the core sees only the variables' numbers. It counts its work and stops
// past the limit its caller gives, as the search core does.

/**
 * A constraint on the variables, each by its index in the problem's domains:
 * - `in`, the variable takes one of the values, `out`, none of them: Mei is at the right end, Kim
 *   is not first;
 * - `distinct`, no two of the variables take one value: names on places, a row of a square;
 * - `less`, a takes a smaller value than b: older, taller, stands in front;
 * - `next`, b takes a's value and one more: Leo stands just in front of Eva;
 * - `adjacent`, a's and b's values differ by one, `apart`, by anything else: neighbours and not;
 * - `sum`, the variables' values add up to the total: the two squares of a frame.
 */
export type Constraint =
  | { readonly kind: "in" | "out"; readonly variable: number; readonly values: readonly number[] }
  | { readonly kind: "distinct"; readonly variables: readonly number[] }
  | {
      readonly kind: "less" | "next" | "adjacent" | "apart";
      readonly a: number;
      readonly b: number;
    }
  | { readonly kind: "sum"; readonly variables: readonly number[]; readonly total: number };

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
  // What the check reads: the count of the constraint's variables.
  readonly work: number;
  holds(values: readonly number[], at: number): boolean;
}

/**
 * Every solution of the problem in the order of the search — the variables given values in their
 * order, each variable's values in ascending order —, or the first two where all is false, which
 * tells one solution from many; undecided where the work passes workLimit. The work counts each
 * value tried as one, and each constraint checked as the count of its variables, what its check
 * reads; it is added in full before the value is checked, whichever check refuses it, so the
 * search stops at the same value on every run. Throws where the problem is no problem — a
 * variable out of range, a domain not ascending, a value no safe integer —: a fault of the kind,
 * not of its scene.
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
      case "sum": {
        const members = ordered(constraint.variables.map(variable));
        if (members.length === 0) {
          throw new RangeError("a sum has variables");
        }
        const bound = members.reduce(
          (sum, at) => sum + Math.max(-(least[at] as number), most[at] as number),
          0,
        );
        if (!Number.isSafeInteger(constraint.total) || !Number.isSafeInteger(bound)) {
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

// The variables in ascending order, each once: a constraint that names one twice is a fault.
function ordered(variables: readonly number[]): number[] {
  const sorted = [...variables].sort((x, y) => x - y);
  if (sorted.some((at, index) => index > 0 && at === sorted[index - 1])) {
    throw new RangeError("a constraint names a variable twice");
  }
  return sorted;
}
