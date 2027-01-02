// What sums of some numbers say of each of them, the numbers whole and from 0: the lines are an
// exact system, reduced in whole numbers, and a number is told where its row holds it alone. The
// sums of every two with nothing said of which two they are take a search of their own.
import { sumOf } from "./alone.js";
import { maxNumber } from "./wall.js";

/** The numbers a line adds, by their places from 0, and what they come to. */
export interface Added {
  readonly of: readonly number[];
  readonly makes: number;
}

const divisor = (a: number, b: number): number => (b === 0 ? Math.abs(a) : divisor(b, a % b));

/** A row with its numbers as small as they go, its first one above 0. */
function small(row: readonly number[]): readonly number[] {
  const by = row.reduce((all, n) => divisor(all, n), 0);
  const first = row.find((n) => n !== 0) ?? 0;
  return by === 0 ? row : row.map((n) => n / (first < 0 ? -by : by));
}

/** One more row without what the other holds at a place. */
const without = (row: readonly number[], by: readonly number[], at: number): readonly number[] => {
  const [own, taken] = [row[at] as number, by[at] as number];
  return own === 0 ? row : small(row.map((n, i) => n * taken - (by[i] as number) * own));
};

/** The lines' rows, each with a place of its own no other row holds, what it makes last. */
function reduced(count: number, lines: readonly Added[]): readonly (readonly number[])[] {
  let rows: (readonly number[])[] = lines.map(({ of, makes }) =>
    small([...Array.from({ length: count }, (_, i) => (of.includes(i) ? 1 : 0)), makes]),
  );
  const own: (readonly number[])[] = [];
  for (let at = 0; at < count; at++) {
    const pivot = rows.find((row) => row[at] !== 0);
    if (pivot === undefined) continue;
    rows = rows.filter((row) => row !== pivot).map((row) => without(row, pivot, at));
    for (const [i, row] of own.entries()) own[i] = without(row, pivot, at);
    own.push(pivot);
  }
  return [...own, ...rows];
}

/** Whether a row can hold with whole numbers from 0, as far as it alone tells. */
function canHold(row: readonly number[]): boolean {
  const held = row.slice(0, -1).filter((n) => n !== 0);
  const makes = row.at(-1) as number;
  if (held.length === 0) return makes === 0;
  if (held.length === 1) return makes >= 0 && makes % (held[0] as number) === 0;
  return makes >= 0 || held.some((n) => n < 0);
}

/**
 * Each number the lines tell, undefined for one they leave open; null where no whole numbers from 0
 * make the lines. Two numbers or more left open are held to each row by itself.
 */
export function toldBy(
  count: number,
  lines: readonly Added[],
): readonly (number | undefined)[] | null {
  const rows = reduced(count, lines);
  if (!rows.every(canHold)) return null;
  const told: (number | undefined)[] = Array.from({ length: count }, () => undefined);
  for (const row of rows) {
    const held = row.slice(0, -1).flatMap((n, i) => (n === 0 ? [] : [i]));
    const [at] = held;
    if (held.length === 1 && at !== undefined) {
      told[at] = (row.at(-1) as number) / (row[at] as number);
    }
  }
  const open = told.flatMap((number, i) => (number === undefined ? [i] : []));
  const [one] = open;
  if (one === undefined || rows.filter((row) => row.some((n) => n !== 0)).length !== count - 1) {
    return told;
  }
  // One number free: the others follow it in step, so each it may be is tried, no larger than any
  // line, until two hold; a number the same in both is the same in all.
  const free = open.at(-1) as number;
  const most = Math.min(
    maxNumber,
    ...lines.filter(({ of }) => of.includes(free)).map(({ makes }) => makes),
  );
  const hold: (readonly (number | undefined)[])[] = [];
  for (let number = 0; number <= most && hold.length < 2; number++) {
    const all = toldBy(count, [...lines, { of: [free], makes: number }]);
    if (all !== null) hold.push(all);
  }
  const [first, second] = hold;
  if (first === undefined) return null;
  return first.map((number, i) =>
    second === undefined || second[i] === number ? number : undefined,
  );
}

/**
 * Every set of numbers whose sums by two are the sums told, in whatever order those stand, each set
 * from the least number up. The two least sums are the least number with the next two; each other sum
 * in turn is tried for those two together, and the least sum left is then the least number with one
 * more.
 */
export function setsByTwos(count: number, sums: readonly number[]): readonly (readonly number[])[] {
  const sorted = [...sums].sort((a, b) => a - b);
  const [first, second] = sorted as [number, number];
  const found = new Map<string, readonly number[]>();
  for (const third of sorted.slice(2)) {
    const least = (first + second - third) / 2;
    if (!Number.isInteger(least) || least < 0) continue;
    const numbers = [least, first - least, second - least];
    const left = [...sorted];
    const spend = (sum: number): boolean => {
      const at = left.indexOf(sum);
      if (at >= 0) left.splice(at, 1);
      return at >= 0;
    };
    let holds = [first, second, third].every(spend);
    while (holds && numbers.length < count) {
      const next = (left[0] as number) - least;
      holds = numbers.every((number) => spend(number + next));
      numbers.push(next);
    }
    if (holds) found.set(numbers.join(), numbers);
  }
  return [...found.values()].filter((numbers) => sumOf(numbers) * (count - 1) === sumOf(sums));
}
