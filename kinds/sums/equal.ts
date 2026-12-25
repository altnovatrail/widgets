// A grid whose lines make one sum nobody tells, read as a child reads it: two lines that share a
// place are held against each other, the place crossed out of both, and what is left of one equals
// what is left of the other; so one place left open in the two gets its number by taking away. No
// value is tried and none searched for: what no two lines give stays open.
import type { Rule, Spot } from "./figure.js";
import type { Line } from "./magic.js";

/** A number two equal lines give a place, by the places' indexes. */
export interface EqualStep {
  readonly place: number;
  readonly number: number;
  readonly rule: Rule;
}

/** What the numbers laid give, and the first two lines that then differ, or null where none do. */
export interface EqualForced {
  readonly steps: readonly EqualStep[];
  readonly differ: Rule | null;
}

/** The numbers a figure gives, by the places' indexes. */
export const numbersGiven = (places: readonly Spot[]): ReadonlyMap<number, number> =>
  new Map(places.flatMap(({ holds }, i) => (typeof holds === "number" ? [[i, holds]] : [])));

/** What the first line of a rule has left past what both share, less what the second has. */
const over = (rule: Rule, laid: ReadonlyMap<number, number>): number =>
  rule.terms.reduce((all, { at, factor }) => all + factor * (laid.get(at) ?? 0), 0);

/** The rule's places with no number laid. */
const openOf = (rule: Rule, laid: ReadonlyMap<number, number>) =>
  rule.terms.filter(({ at }) => !laid.has(at));

/**
 * What the numbers laid give the rest, step by step, each by the first two lines with one place
 * open past what they share; until two lines differ, by numbers laid or by asking one below 0 or
 * past the most a place holds.
 */
export function forcedEqual(
  rules: readonly Rule[],
  given: ReadonlyMap<number, number>,
  most: number,
): EqualForced {
  const laid = new Map(given);
  const steps: EqualStep[] = [];
  for (;;) {
    const broken = rules.find((r) => openOf(r, laid).length === 0 && over(r, laid) !== 0);
    if (broken !== undefined) return { steps, differ: broken };
    const rule = rules.find((r) => openOf(r, laid).length === 1);
    if (rule === undefined) return { steps, differ: null };
    const [{ at, factor }] = openOf(rule, laid) as [Rule["terms"][number]];
    const number = -factor * over(rule, laid);
    if (number < 0 || number > most) return { steps, differ: rule };
    laid.set(at, number);
    steps.push({ place: at, number, rule });
  }
}

/** The two lines of a rule as the numbers laid leave them. */
export interface Against {
  /** Each line, by its part, and what its numbers come to. */
  readonly lines: readonly { readonly line: string; readonly sum: number }[];
  /** The place both hold that has no number yet, crossed out of both; null where it has one. */
  readonly without: string | null;
}

/**
 * Two lines held against each other written out: those that differ, else the first two that a place
 * tells apart, held by one of them alone. Null where something else of them is open yet.
 */
export function heldAgainst(
  {
    places,
    rules,
    lines,
  }: { places: readonly Spot[]; rules: readonly Rule[]; lines: readonly Line[] },
  laid: ReadonlyMap<number, number>,
  differ: Rule | null,
  place: number,
): Against | null {
  const whole = (rule: Rule): boolean => openOf(rule, laid).length === 0;
  const rule =
    differ ?? rules.find((r) => whole(r) && r.terms.some(({ at }) => at === place)) ?? null;
  if (rule === null || !whole(rule)) return null;
  const slotsOf = (id: string | undefined) => lines.find((line) => line.id === id)?.slots ?? [];
  const [a, b] = [slotsOf(rule.clue), slotsOf(rule.against)];
  const without = a.find((at) => b.includes(at) && !laid.has(at));
  const sum = (slots: readonly number[]): number =>
    slots.reduce((all, at) => all + (laid.get(at) ?? 0), 0);
  return {
    lines: [
      { line: rule.clue, sum: sum(a) },
      { line: rule.against as string, sum: sum(b) },
    ],
    without: without === undefined ? null : (places[without] as Spot).id,
  };
}
