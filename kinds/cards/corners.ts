// Counts told by sums alone, as the parts of circles are: each a whole number from none up, and
// some of them together a total. The least and the most a count can be stand at the corners of the
// sums, where as many counts are none as the sums let be, so they are worked out from the sums,
// exactly, and take no longer for a school of 1000 than for a class of 20: a search over the counts
// would try each of them. A corner may lie between whole counts, so a way is found by fixing the
// counts one after another, each at the least the corners allow; that is seldom taken back. Nothing
// here knows of circles.
import { compare, divideWithRemainder, type Fraction, fraction } from "../../cores/arith.js";

/** A total of some of the counts, each by its place. */
export interface Told {
  readonly of: readonly number[];
  readonly total: number;
}

/** What some of the counts together are held to. */
export interface Held {
  readonly of: readonly number[];
  readonly is: "exactly" | "at most" | "at least";
  readonly n: number;
}

/**
 * The most work an answer takes, a unit a sum taken off another. Three circles in a box with every
 * total told, the most a scene of circles leaves open, take under a tenth of it.
 */
export const cornersLimit = 2_000_000;

/** What a caller has spent of the limit, over every question it asks of one scene. */
export interface Spent {
  work: number;
}

/** Thrown where the work passes the limit, so that no caller takes an answer cut short for one. */
export class PastLimit extends Error {}

/** A sum as whole numbers: how many times each count, and each remainder after them, then its total. */
type Row = readonly number[];

const common = (a: number, b: number): number => (b === 0 ? Math.abs(a) : common(b, a % b));

/** A sum divided by what all its numbers share, so that its numbers stay small and exact. */
function lowest(row: Row): Row {
  const shared = row.reduce((a, b) => common(a, b), 0);
  return shared > 1 ? row.map((n) => n / shared) : row;
}

/** A sum less so many of another that the count at a place drops out of it. */
const without = (row: Row, by: Row, at: number): Row => {
  const [times, own] = [by[at] as number, row[at] as number];
  return own === 0 ? row : lowest(row.map((n, i) => n * times - (by[i] as number) * own));
};

interface Range {
  readonly least: Fraction;
  readonly most: Fraction;
}

/**
 * The least and the most of each of the counts at the corners of the sums; null where no counts
 * agree with them. Every count is in a sum, so none grows without end.
 */
function rangesOf(given: readonly Row[], counts: number, spent: Spent): Range[] | null {
  const found: { least: Fraction | null; most: Fraction | null }[] = Array.from(
    { length: counts },
    () => ({ least: null, most: null }),
  );
  let any = false;
  const none = fraction(0);
  const corner = (rows: readonly Row[], leads: readonly number[]) => {
    const at = Array.from({ length: counts }, () => none);
    for (const [i, row] of rows.entries()) {
      const lead = leads[i];
      const total = row[counts] as number;
      if (lead === undefined || lead === -1) {
        if (total !== 0) return;
        continue;
      }
      const times = row[lead] as number;
      if (total !== 0 && total > 0 !== times > 0) return;
      at[lead] = fraction(Math.abs(total), Math.abs(times));
    }
    any = true;
    at.forEach((n, i) => {
      const range = found[i] as (typeof found)[number];
      if (range.least === null || compare(n, range.least) < 0) range.least = n;
      if (range.most === null || compare(n, range.most) > 0) range.most = n;
    });
  };
  // Every choice of counts the sums tell once the others are none, each choice once, in order.
  const lead = (rows: readonly Row[], leads: readonly number[], from: number) => {
    let whole = true;
    for (let at = 0; at < counts; at += 1) {
      const by = rows.findIndex((row, i) => leads[i] === -1 && row[at] !== 0);
      if (by === -1) continue;
      whole = false;
      if (at < from) continue;
      spent.work += rows.length;
      if (spent.work > cornersLimit) throw new PastLimit();
      const row = rows[by] as Row;
      lead(
        rows.map((other, i) => (i === by ? other : without(other, row, at))),
        leads.map((held, i) => (i === by ? at : held)),
        at + 1,
      );
    }
    if (whole) corner(rows, leads);
  };
  lead(
    given,
    given.map(() => -1),
    0,
  );
  return any ? (found as Range[]) : null;
}

/** The least whole number no less than a fraction from 0 up, and the greatest no more than it. */
const down = ({ num, den }: Fraction): number => divideWithRemainder(num, den).quotient;
const up = (n: Fraction): number => down(n) + (n.den === 1 ? 0 : 1);

/** The sums with one count fixed: its share taken off each total. */
const fixed = (rows: readonly Row[], at: number, n: number, counts: number): Row[] =>
  rows.map((row) =>
    row.map((v, i) => (i === at ? 0 : i === counts ? v - (row[at] as number) * n : v)),
  );

/** The first way the counts agree with the sums, the first count the least it can be, then the next. */
function firstOf(rows: readonly Row[], counts: number, spent: Spent): readonly number[] | null {
  const way = (
    open: readonly Row[],
    held: readonly (number | null)[],
  ): readonly number[] | null => {
    const ranges = rangesOf(open, counts, spent);
    if (ranges === null) return null;
    const next = ranges.map(({ least, most }, i): readonly [number, number] => {
      const n = held[i];
      return n === null || n === undefined ? [up(least), down(most)] : [n, n];
    });
    if (next.some(([least, most]) => least > most)) return null;
    const at = next.findIndex(([least, most]) => least < most);
    if (at === -1) {
      // Counts each rounded into its own range may agree with no sum together.
      const all = next.map(([n]) => n);
      const agrees = rows.every(
        (row) => all.reduce((sum, n, i) => sum + n * (row[i] as number), 0) === row[counts],
      );
      return agrees ? all : null;
    }
    const [least, most] = next[at] as readonly [number, number];
    for (let n = least; n <= most; n += 1) {
      const found = way(
        fixed(open, at, n, counts),
        held.map((h, i) => (i === at ? n : h)),
      );
      if (found !== null) return found;
    }
    return null;
  };
  return way(
    rows,
    Array.from({ length: counts }, () => null),
  );
}

/** The sums as rows, and beside them what some counts are held to, a remainder after it where it is a bound. */
function rowsOf(told: readonly Told[], counts: number, held: Held | null): [Row[], number] {
  const rest = held !== null && held.is !== "exactly" ? 1 : 0;
  const row = (of: readonly number[], total: number, over: number): Row => [
    ...Array.from({ length: counts }, (_, i) => (of.includes(i) ? 1 : 0)),
    ...(rest === 1 ? [over] : []),
    total,
  ];
  const rows = told.map(({ of, total }) => row(of, total, 0));
  if (held !== null) rows.push(row(held.of, held.n, held.is === "at least" ? -1 : 1));
  return [rows, counts + rest];
}

/**
 * The first way so many counts, each in a sum, agree with the sums and with what some of them are
 * held to: the first count the least it can be, then the next, as counting up from none would find
 * it; null where none does. Throws PastLimit past the limit of work.
 */
export function firstWay(
  counts: number,
  told: readonly Told[],
  held: Held | null,
  spent: Spent,
): readonly number[] | null {
  const [rows, all] = rowsOf(told, counts, held);
  return firstOf(rows, all, spent)?.slice(0, counts) ?? null;
}

/**
 * The least or the most some of the counts are together over every way that agrees with the sums,
 * and the first way that reaches it; null where no way agrees. Throws PastLimit past the limit of
 * work.
 */
export function boundOf(
  counts: number,
  told: readonly Told[],
  of: readonly number[],
  bound: "least" | "most",
  spent: Spent,
): { readonly value: number; readonly way: readonly number[] } | null {
  // The sum asked is a count of its own, the last, so that its corners are its least and its most.
  const rows = told.map(({ of: some, total }) => [
    ...Array.from({ length: counts }, (_, i) => (some.includes(i) ? 1 : 0)),
    0,
    total,
  ]);
  const asked = [...Array.from({ length: counts }, (_, i) => (of.includes(i) ? 1 : 0)), -1, 0];
  const range = rangesOf([...rows, asked], counts + 1, spent)?.[counts];
  if (range === undefined) return null;
  const [low, high] = [up(range.least), down(range.most)];
  for (let i = 0; i <= high - low; i += 1) {
    const value = bound === "least" ? low + i : high - i;
    const way = firstWay(counts, told, { of, is: "exactly", n: value }, spent);
    if (way !== null) return { value, way };
  }
  return null;
}
