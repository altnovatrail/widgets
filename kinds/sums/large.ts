// A figure of thousands worked out by its rules as equations. The core of constraints weighs the
// numbers of two open places against each other one by one, which with ten thousand of each passes
// its limit of work, though a child reads the wall 2000 over 500, "?" and 700 off at once: twice
// the "?" is what is left. So here a place is told, first, by a rule with no other place open, as a
// child fills it; then by rules put together; then by the least and the most its rules leave it;
// and what stays open is shown to be so by two fillings that differ there. A grid whose lines make
// one sum nobody tells is worked out so too, whatever its numbers: no line of it says how much, so
// the core would weigh every number of three places against every other.
import type { Term } from "../../cores/constraints.js";
import { eliminated } from "../balance/reduced.js";

/** A rule over the places to fill: each times its factor, together the total; and its clues. */
export interface Equation {
  readonly terms: readonly Term[];
  readonly total: number;
  readonly by: readonly string[];
}

/** The least and the most a place may hold. */
export type Range = readonly [low: number, high: number];

/** A place every filling gives one number, and the clues of the rules that tell it. */
export interface ToldPlace {
  readonly variable: number;
  readonly value: number;
  readonly by: readonly string[];
}

export type Settled =
  /** No filling keeps the rules within the ranges. */
  | { readonly end: "none" }
  /** Neither a filling was found nor its lack. */
  | { readonly end: "undecided" }
  /**
   * Some filling does: the places told, in the order they were, and those two fillings differ at;
   * a place in neither may hold one number or more.
   */
  | {
      readonly end: "filled";
      readonly told: readonly ToldPlace[];
      readonly apart: ReadonlySet<number>;
    };

/** How often the ranges are gone over, at most: they close in by halves, or not at all. */
const maxPasses = 40;

/** How many choices a search of one filling makes, at most. */
const maxChoices = 300;

/** The ranges as the equations leave them, or null where they leave a place none. */
export function narrowed(
  equations: readonly Equation[],
  given: readonly Range[],
): readonly Range[] | null {
  const ranges = [...given];
  for (let pass = 0, moved = true; moved && pass < maxPasses; pass += 1) {
    moved = false;
    for (const { terms, total } of equations) {
      for (const { variable, factor } of terms) {
        let [least, most] = [total, total];
        for (const other of terms) {
          if (other.variable === variable) continue;
          const [low, high] = ranges[other.variable] as Range;
          least -= Math.max(other.factor * low, other.factor * high);
          most -= Math.min(other.factor * low, other.factor * high);
        }
        const [low, high] = ranges[variable] as Range;
        const ends = [least / factor, most / factor];
        const next: Range = [
          Math.max(low, Math.ceil(Math.min(...ends))),
          Math.min(high, Math.floor(Math.max(...ends))),
        ];
        if (next[0] > next[1]) return null;
        if (next[0] === low && next[1] === high) continue;
        ranges[variable] = next;
        moved = true;
      }
    }
  }
  return ranges;
}

/** A filling within the ranges, its places tried from their least up or from their most down. */
function fillingOf(
  equations: readonly Equation[],
  given: readonly Range[],
  from: "least" | "most",
): readonly number[] | null {
  let choices = 0;
  const search = (within: readonly Range[]): readonly number[] | null => {
    const ranges = narrowed(equations, within);
    if (ranges === null) return null;
    let next = -1;
    let span = Number.POSITIVE_INFINITY;
    ranges.forEach(([low, high], i) => {
      if (high > low && high - low < span) [next, span] = [i, high - low];
    });
    if (next < 0) return ranges.map(([low]) => low);
    const [low, high] = ranges[next] as Range;
    const up = [low, low + 1, Math.floor((low + high) / 2), high - 1, high];
    for (const value of new Set(from === "least" ? up : up.reverse())) {
      choices += 1;
      if (choices > maxChoices) return null;
      const found = search(ranges.map((range, i) => (i === next ? [value, value] : range)));
      if (found !== null) return found;
    }
    return null;
  };
  return search(given);
}

/** The equations put together until each says what it can of a place, each with its clues. */
function together(equations: readonly Equation[], variables: number): Equation[] {
  const rows = equations.map(({ terms, total }, i) => {
    const factors = new Map(terms.map((term) => [term.variable, term.factor]));
    return [
      ...Array.from({ length: variables }, (_, v) => BigInt(factors.get(v) ?? 0)),
      BigInt(total),
      ...equations.map((_, j) => BigInt(Number(i === j))),
    ];
  });
  return eliminated(rows, variables).rows.map((row) => ({
    terms: row
      .slice(0, variables)
      .flatMap((factor, variable) => (factor === 0n ? [] : [{ variable, factor: Number(factor) }])),
    total: Number(row[variables]),
    by: equations.flatMap(({ by }, i) => (row[variables + 1 + i] === 0n ? [] : by)),
  }));
}

/** An equation less the places already told. */
const less = (equation: Equation, values: ReadonlyMap<number, number>): Equation => ({
  by: equation.by,
  terms: equation.terms.filter(({ variable }) => !values.has(variable)),
  total: equation.terms.reduce(
    (total, { variable, factor }) => total - factor * (values.get(variable) ?? 0),
    equation.total,
  ),
});

/**
 * What the equations tell of the places, each within its range. `basis` are those of them, or as
 * good, that are put together, where the rest follow from them and would only cost time.
 */
export function settle(
  equations: readonly Equation[],
  given: readonly Range[],
  basis: readonly Equation[] = equations,
): Settled {
  const told: ToldPlace[] = [];
  const values = new Map<number, number>();
  let ranges = given;
  for (;;) {
    const open = equations.map((equation) => less(equation, values));
    const alone = (list: readonly Equation[]) => list.find(({ terms }) => terms.length === 1);
    const joined = together(
      basis === equations ? open : basis.map((equation) => less(equation, values)),
      given.length,
    );
    if ([...open, ...joined].some(({ terms, total }) => terms.length === 0 && total !== 0)) {
      return { end: "none" };
    }
    const narrow = narrowed([...open, ...joined], ranges);
    if (narrow === null) return { end: "none" };
    ranges = narrow;
    const pinned = narrow.findIndex(([low, high], v) => low === high && !values.has(v));
    const rule =
      alone(open) ??
      alone(joined) ??
      joined.find(({ terms }) => terms.some(({ variable }) => variable === pinned));
    if (rule === undefined) break;
    const variable = rule.terms.length === 1 ? (rule.terms[0] as Term).variable : pinned;
    // Every equation of one place has narrowed it to its number, or to none.
    const [value] = narrow[variable] as Range;
    values.set(variable, value);
    told.push({ variable, value, by: rule.by });
  }
  const first = fillingOf(equations, ranges, "least");
  if (first === null) return { end: "undecided" };
  const last = fillingOf(equations, ranges, "most") ?? first;
  const apart = new Set<number>();
  ranges.forEach(([low, high], v) => {
    if (values.has(v)) return;
    const held = first[v] as number;
    const other = (range: Range) =>
      range[0] <= range[1] &&
      fillingOf(
        equations,
        ranges.map((r, i) => (i === v ? range : r)),
        "least",
      ) !== null;
    if (last[v] !== held || other([held + 1, high]) || other([low, held - 1])) apart.add(v);
  });
  return { end: "filled", told, apart };
}
