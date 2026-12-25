// The table of the ways to pay a price, of the kind tree's mode of coins: a way is how many coins of
// each kind it takes, the kinds biggest first, [3, 2] for three coins of 10 and two of 5, so two
// orders of the same coins are one way, and two purses' coins of one value one kind. The ways are
// listed from the most coins of the biggest kind down to none, and beside each the ways to make the
// rest so, as the lesson's table is written; a payment kept is a line of it, in that order whatever
// the order the learner kept them in. Listing them walks only the counts that some way holds, told
// first by the money the smaller kinds can make, so a price no coins pay costs a pass over its money.
import type { Coin, Coins, Taken } from "./coins.js";

/** A way to pay: how many coins of each kind, the kinds as kindsOf gives them. */
export type Line = readonly number[];

/** The fewest and the most lines of the table: past ten a phone's sheet holds no line of the last. */
export const minTable = 2;
export const maxTable = 10;

/** The most kinds of coins beside the table, a column each: four fit a phone beside the tray. */
export const maxColumns = 4;

/** The most ways to pay a goal counts. */
export const maxWays = 99;

/** The kinds of coins a scene shows, in the holders and on the strip, biggest first. */
export const kindsOf = (coins: Coins): number[] =>
  [...new Set<Coin>([...coins.holders.flatMap((h) => h.coins), ...(coins.strip ?? [])])]
    .filter((coin): coin is number => typeof coin === "number")
    .sort((a, b) => b - a);

/** How many coins a line takes. */
export const coinsIn = (line: Line): number => line.reduce((sum, n) => sum + n, 0);

/** A line's coins, biggest first, as the tray lays them. */
export const coinsOf = (kinds: readonly number[], line: Line): number[] =>
  line.flatMap((n, i) => Array.from({ length: n }, () => kinds[i] as number));

/** The line the coins taken are, whichever holder or the strip gave them. */
export function lineOf(kinds: readonly number[], taken: Taken): number[] {
  const all = [...taken.values()].flat();
  return kinds.map((kind) => all.filter((coin) => coin === kind).length);
}

/** Whether two lines take the same coins. */
export const sameLine = (a: Line, b: Line): boolean =>
  a.length === b.length && a.every((n, i) => n === b[i]);

/** Two lines in the table's order: more coins of the biggest kind where they differ first. */
export function inTable(a: Line, b: Line): number {
  const i = a.findIndex((n, k) => n !== b[k]);
  return i < 0 ? 0 : (b[i] as number) - (a[i] as number);
}

/**
 * How many coins of each kind a line may take of a scene: as many as the holders have together, or,
 * of a kind of the strip, as many as the money holds.
 */
export function roomOf(coins: Coins, money: number): number[] {
  const held = coins.holders.flatMap((h) => h.coins);
  return kindsOf(coins).map((kind) => {
    const most = Math.floor(money / kind);
    if (coins.strip?.includes(kind) === true) return most;
    return Math.min(most, held.filter((coin) => coin === kind).length);
  });
}

/**
 * Every way to pay the money exactly with the scene's coins, in the table's order, whatever the
 * tray holds; null past maxWays.
 */
export function waysToPay(coins: Coins, money: number): readonly Line[] | null {
  const kinds = kindsOf(coins);
  const room = roomOf(coins, money);
  // The money the kinds from each one on can make, from the smallest up: a count of a kind is tried
  // only where they make the rest, so every branch of the walk ends in a way.
  const made: ReadonlySet<number>[] = [new Set([0])];
  for (let i = kinds.length - 1; i >= 0; i--) {
    const kind = kinds[i] as number;
    const sums = new Set<number>();
    for (const rest of made[0] as ReadonlySet<number>) {
      for (let n = 0; n <= (room[i] as number) && rest + n * kind <= money; n++) {
        sums.add(rest + n * kind);
      }
    }
    made.unshift(sums);
  }
  const ways: Line[] = [];
  const walk = (line: Line, left: number): void => {
    const i = line.length;
    if (i === kinds.length) {
      ways.push(line);
      return;
    }
    const kind = kinds[i] as number;
    for (let n = Math.min(room[i] as number, Math.floor(left / kind)); n >= 0; n--) {
      if (ways.length > maxWays) return;
      const rest = left - n * kind;
      if (made[i + 1]?.has(rest) === true) walk([...line, n], rest);
    }
  };
  if (made[0]?.has(money) === true) walk([], money);
  return ways.length > maxWays ? null : ways;
}

/** Whether a value from outside is a line of so many kinds: whole numbers from 0. */
const isLine = (value: unknown, kinds: number): value is number[] =>
  Array.isArray(value) &&
  value.length === kinds &&
  value.every((n) => typeof n === "number" && Number.isInteger(n) && n >= 0);

/**
 * The ways a state holds kept; from outside, what is no list of the ways to pay, each once in the
 * table's order, counts as none kept.
 */
export function keptOf(ways: readonly Line[], value: unknown): readonly Line[] {
  if (!Array.isArray(value)) return [];
  const width = ways[0]?.length ?? 0;
  const fits = value.every(
    (line, i) =>
      isLine(line, width) &&
      ways.some((way) => sameLine(way, line)) &&
      (i === 0 || inTable(value[i - 1] as number[], line) < 0),
  );
  return fits ? (value as number[][]) : [];
}

/** The ways kept with one more, in the table's order. */
export const keptWith = (kept: readonly Line[], line: Line): readonly Line[] =>
  [...kept, line].sort(inTable);

/**
 * Whether a value is a line an option supposes: one coin at least and at most as many as the tray's
 * slots, whatever the holders have, as the wrong way of a fork takes a coin more than its purse.
 */
export const isSupposed = (coins: Coins, value: unknown): value is Line =>
  isLine(value, kindsOf(coins).length) &&
  coinsIn(value) >= 1 &&
  coinsIn(value) <= (coins.tray ?? 0);

/**
 * Which coins of a line, as the tray lays them, the scene has: those past what the holders hold of
 * a kind it lacks; the strip has as many as a line needs.
 */
export function heldOf(coins: Coins, line: Line): boolean[] {
  const held = coins.holders.flatMap((h) => h.coins);
  return kindsOf(coins).flatMap((kind, i) => {
    const most =
      coins.strip?.includes(kind) === true
        ? Number.POSITIVE_INFINITY
        : held.filter((coin) => coin === kind).length;
    return Array.from({ length: line[i] as number }, (_, n) => n < most);
  });
}

/**
 * The coins of a line as if the holders gave them, those they lack left out: of each kind, the
 * holders in the scene's order, each as many as it has.
 */
export function givenOf(coins: Coins, line: Line): Taken {
  const given = new Map<string, number[]>();
  kindsOf(coins).forEach((kind, i) => {
    let left = coins.strip?.includes(kind) === true ? 0 : (line[i] as number);
    for (const holder of coins.holders) {
      const n = Math.min(left, holder.coins.filter((coin) => coin === kind).length);
      if (n === 0) continue;
      left -= n;
      const list = given.get(holder.id) ?? [];
      given.set(holder.id, [...list, ...Array.from({ length: n }, () => kind)]);
    }
  });
  return given;
}

/** The table's part, and a line's, from 1; and the button that keeps the tray's payment. */
export const TABLE = "ways";
export const wayPart = (n: number): string => `way-${n}`;
export const KEEP = "keep";
