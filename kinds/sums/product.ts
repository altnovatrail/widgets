// A product in one line, the sixth figure of sums: two factors of one to three cells and what they
// make, of one to four, digits of all three hidden as in a column — a cell a digit, nothing, the
// "?", a star or a letter. It has no carries, so a digit of the result hangs on every digit of both
// factors, and trying each digit of each place would pass the core's limit of work. So the product is
// one rule of the figure, the list of its fillings, as a column's is the list of what a digit and
// the carry make: made from whole numbers, the last digits first, which leave each factor few, then
// the factors that go in. Two ways lead there, a factor times a factor and the result shared by a
// factor, and the one with fewer pairs is taken: with six cells hidden and letters together that is
// never more than each three digits times each three. The core reads the goals off the list. A result
// of one digit three times may be taken apart, take-apart, into 3 × 37 × the digit; where the
// result is known, a factor supposed shares it, and what is left over is written; and the scene may
// say which factor is the smaller, as the two of AB × CB = DDD may else change places.
import { array, integer, isObject, object, pointer } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import {
  isLetter,
  layCells,
  lettersIn,
  maxResultCells,
  maxTimesCells,
  numberOf,
  oneAsked,
  readRow,
} from "./column.js";
import { type ColumnGoal, readColumnGoal } from "./columnGoals.js";
import type { Holds, Rule, Spot } from "./figure.js";
import type { Figure, Goal } from "./goals.js";

/** The factors of a product, and the most cells of a factor and of what they make. */
export const factors = 2;
export const maxFactorCells = maxTimesCells;
export const maxProductCells = maxResultCells;

/** The parts of a product: its numbers, each the band along its cells, and the line under it. */
export const factorPart = (factor: number): string => `factor-${factor}`;
export const RESULT = "result";
export const WORKING = "working";

/** The scene's member and the part of the line that says which factor is the smaller. */
export const SMALLER = "smaller";

/** What one digit three times is, taken apart: 3 × 37 × the digit. */
export const apartBy = [3, 37] as const;

/** The product as the drawing and the moves read it. */
export interface Product {
  /** The cells of each number: the factors', then the result's. */
  readonly rows: readonly number[];
  /** Whether its result, one digit three times, may be taken apart. */
  readonly apart: boolean;
  /** The factor told the smaller of the two, 1 or 2; null where none is. */
  readonly smaller: number | null;
  /** The result where the scene gives it whole, which a factor supposed shares; else null. */
  readonly whole: number | null;
  /** Every way its cells hold digits that make it hold, each a digit for each cell in order. */
  readonly fillings: readonly (readonly number[])[];
  /** Those that would hold too, but for the factor told the smaller. */
  readonly turned: readonly (readonly number[])[];
}

/** The goal of a step that only takes the result apart. */
export interface ApartGoal {
  readonly asks: "apart";
}

/** The goal's name of the result taken apart. */
export const apartGoal = "apart";

/** A pair of factors and what they make. */
type Made = readonly [first: number, second: number, result: number];

const ones = (n: number): number => n % 10;

/** Every number a row may be by its own cells: its digits given, no 0 first, a letter one digit. */
export function numbersOf(row: readonly Holds[]): readonly number[] {
  let made: readonly { readonly n: number; readonly letters: ReadonlyMap<string, number> }[] = [
    { n: 0, letters: new Map() },
  ];
  for (const [k, holds] of row.entries()) {
    const from = k === 0 && row.length > 1 ? 1 : 0;
    made = made.flatMap(({ n, letters }) => {
      const taken = isLetter(holds) ? letters.get(holds) : undefined;
      const known = typeof holds === "number" ? holds : taken;
      if (known !== undefined) return known < from ? [] : [{ n: 10 * n + known, letters }];
      const free = Array.from({ length: 10 - from }, (_, i) => from + i);
      if (!isLetter(holds)) return free.map((digit) => ({ n: 10 * n + digit, letters }));
      const used = new Set(letters.values());
      return free
        .filter((digit) => !used.has(digit))
        .map((digit) => ({ n: 10 * n + digit, letters: new Map(letters).set(holds, digit) }));
    });
  }
  return made.map(({ n }) => n);
}

/**
 * Every pair of a first and a second factor that makes a result, each of the numbers its row may
 * be, and how many pairs were tried: the factors whose last digits make a last digit of the result
 * multiplied, or, where that is fewer, each result shared by each number of the shorter factor.
 */
export function pairsOf(
  first: readonly number[],
  second: readonly number[],
  results: readonly number[],
): { readonly pairs: readonly Made[]; readonly tried: number } {
  const pairs: Made[] = [];
  let tried = 0;
  const turned = first.length < second.length;
  const [long, short] = turned ? [second, first] : [first, second];
  const add = (a: number, b: number, made: number): void => {
    pairs.push(turned ? [b, a, made] : [a, b, made]);
  };
  if (results.length < long.length) {
    const fits = new Set(long);
    for (const made of results) {
      for (const b of short) {
        tried += 1;
        // Nothing is shared by 0: only 0 is made of it, by any number.
        if (b === 0) {
          if (made === 0) for (const a of long) add(a, b, made);
        } else if (made % b === 0 && fits.has(made / b)) add(made / b, b, made);
      }
    }
  } else {
    const fits = new Set(results);
    const ends = new Set(results.map(ones));
    const byOnes = Array.from({ length: 10 }, (_, end) => short.filter((b) => ones(b) === end));
    for (const a of long) {
      for (const [end, group] of byOnes.entries()) {
        if (!ends.has(ones(ones(a) * end))) continue;
        for (const b of group) {
          tried += 1;
          if (fits.has(a * b)) add(a, b, a * b);
        }
      }
    }
  }
  return { pairs: pairs.sort((x, y) => x[0] - y[0] || x[1] - y[1]), tried };
}

/** Whether each letter of the cells is one digit wherever it stands, two letters two digits. */
export function keepsLetters(cells: readonly Holds[], digits: readonly number[]): boolean {
  const letters = new Map<string, number>();
  for (const [at, holds] of cells.entries()) {
    if (!isLetter(holds)) continue;
    const digit = digits[at] as number;
    if ((letters.get(holds) ?? digit) !== digit) return false;
    letters.set(holds, digit);
  }
  return new Set(letters.values()).size === letters.size;
}

/** Every filling of the rows' cells that makes the product hold, by the first factor ascending. */
export function fillingsOf(rows: readonly (readonly Holds[])[]): readonly (readonly number[])[] {
  const [first, second, result] = rows.map(numbersOf) as [number[], number[], number[]];
  const cells = rows.flat();
  return pairsOf(first, second, result)
    .pairs.map((numbers) => numbers.flatMap((n) => [...String(n)].map(Number)))
    .filter((digits) => keepsLetters(cells, digits));
}

/** Whether a result is one digit three times, a letter or one given. */
const thrice = (row: readonly Holds[]): boolean =>
  row.length === 3 &&
  row.every((holds) => holds === row[0]) &&
  (typeof row[0] === "number" || isLetter(row[0] as Holds));

/** The product a scene gives with its places and its one rule; or undefined with its errors added. */
export function readProduct(
  value: unknown,
  errors: SceneError[],
):
  | {
      readonly product: Product;
      readonly places: readonly Spot[];
      readonly rules: readonly Rule[];
    }
  | undefined {
  const path = "/product";
  const before = errors.length;
  const members = object(value, path, errors, ["factors", RESULT], [apartGoal, SMALLER]);
  if (members === undefined || errors.length > before) return undefined;
  const at = pointer(path, "factors");
  const items = array(members.factors, at, errors, factors, factors) ?? [];
  const numbers = items.map((item, r) => readRow(item, pointer(at, r), maxFactorCells, errors));
  const result = readRow(members.result, pointer(path, RESULT), maxProductCells, errors);
  if (errors.length > before || result === undefined) return undefined;
  const rows = [...(numbers as Holds[][]), result];
  const places: Spot[] = [];
  const cells = layCells(rows, places, (r, k) =>
    r === factors ? pointer(pointer(path, RESULT), k) : pointer(pointer(at, r), k),
  );
  oneAsked(cells, places, errors);
  lettersIn(cells, places, path, errors);
  if (members.apart !== undefined && (members.apart !== true || !thrice(result))) {
    errors.push({
      path: pointer(path, apartGoal),
      message: "true, its one value, of a result of three cells, one letter or one digit given",
    });
  }
  const smaller =
    members.smaller === undefined
      ? null
      : integer(members.smaller, pointer(path, SMALLER), errors, 1, factors);
  if (errors.length > before || smaller === undefined) return undefined;
  const given = (row: readonly Holds[]) => row.every((holds) => typeof holds === "number");
  const all = fillingsOf(rows);
  const [size] = rows.map((row) => row.length) as [number];
  const inOrder = (digits: readonly number[]): boolean => {
    if (smaller === null) return true;
    const first = numberOf(digits.slice(0, size));
    const second = numberOf(digits.slice(size, size + (rows[1] as Holds[]).length));
    return smaller === 1 ? first < second : second < first;
  };
  const fillings = all.filter(inOrder);
  if (rows.every(given) && fillings.length === 0) {
    const [a, b] = rows.map(numberOf) as [number, number];
    errors.push(
      all.length === 0
        ? { path: pointer(path, RESULT), message: `the product of the factors, ${a * b}` }
        : { path: pointer(path, SMALLER), message: "the factor that is the smaller" },
    );
    return undefined;
  }
  const rule: Rule = {
    clue: RESULT,
    terms: places.map((_, index) => ({ at: index, factor: 1 })),
    total: 0,
    head: null,
    rows: fillings,
  };
  const product = {
    rows: rows.map((row) => row.length),
    apart: members.apart === true,
    smaller,
    whole: given(result) ? numberOf(result) : null,
    fillings,
    turned: all.filter((digits) => !inOrder(digits)),
  };
  return { product, places, rules: [rule] };
}

/** The index of the ones' cell of each number among a product's cells. */
export const onesAt = ({ rows }: Pick<Product, "rows">): readonly [number, number, number] => {
  const [a, b, c] = rows as [number, number, number];
  return [a - 1, a + b - 1, a + b + c - 1];
};

/** The digits the ones of all three numbers may hold together, by the last digits alone. */
export function endings(
  product: Pick<Product, "rows">,
  places: readonly Spot[],
  laid: ReadonlyMap<number, number> = new Map(),
): readonly (readonly [number, number, number])[] {
  const at = onesAt(product);
  const cells = at.map((index) => places[index] as Spot);
  const values = at.map((index, i) => {
    const digit = laid.get(index);
    if (digit !== undefined) return [digit];
    const { holds, values = [] } = cells[i] as Spot;
    return typeof holds === "number" ? [holds] : values;
  });
  const holds = cells.map((cell) => cell.holds);
  const [first, second, result] = values as [number[], number[], number[]];
  return first.flatMap((a) =>
    second
      .map((b) => [a, b, ones(a * b)] as const)
      .filter((ends) => result.includes(ends[2]) && keepsLetters(holds, ends)),
  );
}

/** A result shared by a factor: how many times it goes in, and what is left over. */
export interface Division {
  readonly whole: number;
  readonly by: number;
  readonly each: number;
  readonly rest: number;
}

export const shared = (whole: number, by: number): Division => ({
  whole,
  by,
  each: Math.floor(whole / by),
  rest: whole % by,
});

/** The most numbers of a factor whose divisions a witness lists, as a child tries them. */
const maxShared = 10;

/**
 * What a hint of a product reads: the digits the last digits alone leave each hidden ones' cell,
 * `ends`; and, where the result is given whole and they leave a factor few numbers, the result
 * shared by each, `shared`, the number, how often it goes in and what is left over.
 */
function witnessOf(
  product: Product,
  places: readonly Spot[],
): { readonly ends: Json; readonly shared?: Json } {
  const together = endings(product, places);
  const at = onesAt(product);
  const left = (i: number): number[] =>
    [...new Set(together.map((ends) => ends[i] as number))].sort((a, b) => a - b);
  const ends = Object.fromEntries(
    at.flatMap((index, i) => {
      const { id, holds } = places[index] as Spot;
      return typeof holds === "number" ? [] : [[id, left(i)] as const];
    }),
  );
  const { whole, rows } = product;
  if (whole === null) return { ends };
  const few = [1, 0]
    .map((i) => {
      const from = i === 0 ? 0 : (rows[0] as number);
      const holds = places.slice(from, from + (rows[i] as number)).map((spot) => spot.holds);
      return numbersOf(holds).filter((n) => n > 0 && left(i).includes(ones(n)));
    })
    .find((numbers) => numbers.length > 1 && numbers.length <= maxShared);
  if (few === undefined) return { ends };
  return {
    ends,
    shared: few.map((by) => {
      const { each, rest } = shared(whole, by);
      return [by, each, rest];
    }),
  };
}

/**
 * A product's goal: a column's, read off its fillings, with what a hint reads beside it, or the
 * result taken apart, which a step asks alone; undefined with its errors added.
 */
export function readProductGoal(
  value: unknown,
  figure: Figure,
  product: Product,
  errors: SceneError[],
): Goal | ColumnGoal | ApartGoal | undefined {
  if (isObject(value) && Object.hasOwn(value, apartGoal)) {
    const before = errors.length;
    const members = object(value, "/goal", errors, [apartGoal]);
    if (members === undefined || errors.length > before) return undefined;
    if (members.apart === true && product.apart) return { asks: "apart" };
    const message = 'true, of a product whose result may be taken apart, "apart": true';
    errors.push({ path: pointer("/goal", apartGoal), message });
    return undefined;
  }
  const goal = readColumnGoal(value, figure, errors);
  if (goal === undefined || goal.asks === "hidden-sum" || goal.asks === "fillings") return goal;
  return { ...goal, witness: { ...goal.witness, ...witnessOf(product, figure.places) } };
}

/** Whether a product keeps a line under it: to take its result apart, or to share it. */
export const hasWorking = (scene: {
  readonly product: Product | null;
  readonly box: readonly number[] | null;
}): boolean =>
  scene.box !== null &&
  scene.product !== null &&
  (scene.product.apart || scene.product.whole !== null);

/** What a digit supposed in a product leaves of it. */
export interface ProductSupposed {
  /** The digits every filling left gives the cells still open, by their indexes. */
  readonly forced: ReadonlyMap<number, number>;
  /**
   * What breaks: the ones of the result, its last digits; the line of the division; the factor told
   * the smaller; or the cell.
   */
  readonly breaks: "ends" | "division" | "order" | "cell" | null;
  /** The result shared by the factor the digit makes whole, where the scene gives the result whole. */
  readonly division: Division | null;
}

/**
 * What the digits laid in a product, those given and one supposed among them, leave of it: the
 * cells every filling left gives one digit; or, where no filling is left, why, as a child finds it —
 * the last digits first, then the factors in the other order than told, then the result shared by
 * the factor laid with some left over, and else the digit itself. The cells the digit stands in,
 * `at`, say which factor shares the result: the one it makes whole, never one given beside it,
 * which would write the answer under a wrong digit.
 */
export function supposedProduct(
  product: Product,
  places: readonly Spot[],
  laid: ReadonlyMap<number, number>,
  at: readonly number[],
): ProductSupposed {
  const keeps = (digits: readonly number[]): boolean =>
    [...laid].every(([at, digit]) => digits[at] === digit);
  const left = product.fillings.filter(keeps);
  const [first] = left;
  const [a] = product.rows as [number, number, number];
  const rowOf = (from: number, count: number): number | null => {
    if (!at.some((cell) => cell >= from && cell < from + count)) return null;
    const digits = Array.from({ length: count }, (_, i) => laid.get(from + i));
    return digits.some((digit) => digit === undefined) ? null : numberOf(digits as number[]);
  };
  const by = [rowOf(a, product.rows[1] as number), rowOf(0, a)].find((n) => n !== null && n > 0);
  const { whole } = product;
  const division = whole === null || by == null ? null : shared(whole, by);
  if (first !== undefined) {
    const forced = first.flatMap((digit, at) =>
      !laid.has(at) && left.every((digits) => digits[at] === digit) ? [[at, digit] as const] : [],
    );
    return { forced: new Map(forced), breaks: null, division };
  }
  const broken = endings(product, places, laid).length === 0;
  const forced = new Map<number, number>();
  if (broken) return { forced, breaks: "ends", division: null };
  if (product.turned.some(keeps)) return { forced, breaks: "order", division };
  // A division with nothing over is right by itself: its quotient does not fit the other factor.
  const over = division !== null && division.rest > 0;
  return { forced, breaks: over ? "division" : "cell", division };
}
