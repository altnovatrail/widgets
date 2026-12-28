// A number split into primes and shared out among trays, by the kind as the registry assembles it:
// the ways to share the primes out against a plain count, the numbers that break a rule, the parts
// at a state, a state from outside the kind, and the scenes a tree refuses. The moves and the proofs
// of the lesson's scenes are in the vectors.
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import {
  brokenTrays,
  type FactorsOptions,
  factorsDone,
  factorsGather,
  grownOf,
  primesOf,
  productOf,
  sharings,
} from "./factors.ts";
import { cells } from "./index.ts";
import { parts } from "./parts.ts";
import type { Sheet, State } from "./sheet.ts";

const scene = (cols: number, factors: object, goal: object = { factors_done: {} }, sheet = {}) => ({
  sheet: { rows: 1, cols, ...sheet },
  view: "flat",
  operations: { factors },
  goal,
});

const read = (input: unknown) => {
  const r = cells.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errors = (input: unknown): readonly string[] => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors.map(({ path, message }) => `${path}: ${message}`);
};

const options = (number: number, trays: number, rule: Partial<FactorsOptions> = {}) => ({
  number,
  primes: primesOf(number),
  trays,
  ...rule,
});

const at = (leaves: number[], trays: number[][] = []): State => ({
  marks: {},
  factors: { leaves, trays },
});

describe("the primes of a number", () => {
  test("make it, the least first", () => {
    for (let n = 2; n <= 10_000; n += 1) {
      const primes = primesOf(n);
      expect(productOf(primes)).toBe(n);
      expect(primes).toEqual([...primes].sort((a, b) => a - b));
    }
    expect(primesOf(9240)).toEqual([2, 2, 2, 3, 5, 7, 11]);
    expect(primesOf(9973)).toEqual([9973]);
  });
});

describe("the ways to share the primes out", () => {
  // Each way is a set of numbers past 1 whose product is the number: counted by plain division.
  const plain = (n: number, trays: number, least: number): number => {
    if (trays === 1) return n >= least ? 1 : 0;
    let ways = 0;
    for (let d = least; d <= n; d += 1) if (n % d === 0) ways += plain(n / d, trays - 1, d);
    return ways;
  };
  test.each([12, 110, 128, 360, 400, 546, 2730, 6300, 9240])(
    "of %i are as many as its products",
    (n) => {
      for (const trays of [2, 3, 4]) {
        const ways = sharings(options(n, trays));
        expect(ways).toHaveLength(plain(n, trays, 2));
        expect(new Set(ways.map((way) => way.map(productOf).join())).size).toBe(ways.length);
        for (const way of ways) expect(productOf(way.map(productOf))).toBe(n);
      }
    },
  );
});

describe("a rule of the trays", () => {
  const broken = (rule: Partial<FactorsOptions>, trays: number[][], leaves = trays.flat()) => [
    ...brokenTrays(options(productOf(leaves), 2, rule), { leaves, trays }),
  ];
  test("is broken by a number at its bound or past it, and by one that ends in 0", () => {
    expect(
      broken({ below: 30 }, [
        [2, 5],
        [2, 3, 5],
      ]),
    ).toEqual([1]);
    expect(
      broken({ below: 31 }, [
        [2, 5],
        [2, 3, 5],
      ]),
    ).toEqual([]);
    expect(
      broken({ noZero: true }, [
        [2, 3],
        [2, 5],
      ]),
    ).toEqual([1]);
  });
  test("of numbers in a row is broken only once every prime is shared out", () => {
    expect(broken({ inRow: true }, [[3], [2, 5]])).toEqual([0, 1]);
    expect(broken({ inRow: true }, [[3], [2, 2]])).toEqual([]);
    expect(broken({ inRow: true }, [[3], [5]], [2, 3, 5])).toEqual([]);
  });
  test("of a sum is broken by a number that is all of it, and by every one once shared out to another", () => {
    // 3 and 10 add up to 13, 5 and 6 to 11.
    expect(broken({ sum: 11 }, [[3], [2, 5]])).toEqual([0, 1]);
    expect(broken({ sum: 11 }, [[5], [2, 3]])).toEqual([]);
    expect(broken({ sum: 11 }, [[3], [5]], [2, 3, 5])).toEqual([]);
    expect(broken({ sum: 10 }, [[2, 5]], [2, 3, 5])).toEqual([0]);
  });
});

describe("a state from outside the kind", () => {
  const tree = options(12, 2);
  test("is a tree where its leaves make the number and its trays hold them", () => {
    expect(grownOf(tree, at([3, 4]))).toEqual({ leaves: [3, 4], trays: [] });
    expect(grownOf(tree, at([2, 2, 3], [[2], [2, 3]]))?.trays).toEqual([[2], [2, 3]]);
  });
  test.each([
    ["no member", { marks: {} }],
    ["leaves of another number", at([2, 3])],
    ["leaves out of order", at([4, 3])],
    ["trays before the tree is done", at([3, 4], [[3]])],
    ["a prime no leaf is", at([2, 2, 3], [[3], [3]])],
    ["a tray that holds none", at([2, 2, 3], [[]])],
    ["trays out of order", at([2, 2, 3], [[3], [2]])],
    ["a tray too many", at([2, 2, 3], [[2], [2], [3]])],
    ["no lists", { marks: {}, factors: { leaves: 12, trays: 0 } }],
  ])("is none with %s", (_name, state) => {
    expect(grownOf(tree, state as State)).toBeUndefined();
    const s = read(scene(2, { number: 12 }));
    expect(cells.moves(s, state as State)).toEqual([]);
    expect(cells.meets(s, state as State)).toBe(false);
    expect(
      cells.play(s, state as State, { factors: { split: 2 } }, { version: 0, seed: "0" }),
    ).toEqual({ ok: false, reason: "no-tree" });
  });
});

describe("a scene of a tree", () => {
  test("is refused with a second prime past the row, and with anything on its trays", () => {
    expect(errors(scene(2, { number: 17 * 19 }))[0]).toMatch(/one prime past 13 at most/);
    expect(errors(scene(2, { number: 34 }))).toEqual([]);
    expect(errors(scene(5, { number: 12 }))[0]).toMatch(/one row of 2 to 4 cells/);
    expect(errors(scene(2, { number: 12 }, undefined, { holes: ["A1"] }))).toHaveLength(1);
  });
  test("is refused with a goal of the trays where no sharing-out keeps the rule, or none can", () => {
    const gather = { factors_gather: {} };
    expect(errors(scene(2, { number: 97 * 2, below: 90 }, gather))[0]).toMatch(/no way to share/);
    expect(errors(scene(1, { number: 12 }, gather))[0]).toMatch(/no tray/);
    const ways = errors(scene(2, { number: 360 }, gather))[0];
    expect(ways).toMatch(/more than one way.*, …$/);
  });
  test("reads a sum of the trays, and is refused with one that is no whole number or none can keep", () => {
    const gather = { factors_gather: { number: "sum" } };
    const at = (sum: unknown) => errors(scene(2, { number: 30, sum }, gather));
    expect(at(11)).toEqual([]);
    expect(at("11")[0]).toMatch(/^\/operations\/factors\/sum: /);
    expect(at(3)[0]).toMatch(/^\/operations\/factors\/sum: /);
    expect(at(12)[0]).toMatch(/no way to share/);
    expect(errors(scene(2, { number: 30 }, { factors_gather: { number: "all" } }))[0]).toMatch(
      /one of largest, smallest, sum/,
    );
  });
  test("asks one of its numbers, or what they add up to", () => {
    const asked = (number: string) =>
      proofJson(
        prove(cells, scene(2, { number: 30, sum: 11 }, { factors_gather: { number } }), "0"),
      );
    expect(asked("smallest")).toMatchObject({ key: 5, witness: { numbers: [5, 6], ways: 3 } });
    expect(asked("largest")).toMatchObject({ key: 6 });
    expect(asked("sum")).toMatchObject({ key: 11 });
  });
  test("is refused where a goal asks a tree the scene has none of", () => {
    const none = { sheet: { rows: 1, cols: 2 }, operations: { paint: { color: "red" } } };
    for (const goal of [{ factors_done: {} }, { factors_gather: {} }]) {
      expect(errors({ ...none, goal })[0]).toMatch(/no operation factors/);
    }
  });
  test("has no goal met where its tree does not read", () => {
    const [sheet, state] = [{} as Sheet, at([2, 2, 3])];
    expect(factorsDone.meets(sheet, {}, state)).toBe(false);
    expect(factorsGather.meets(sheet, { trays: [], ways: 0 }, state)).toBe(false);
  });
});

describe("the parts of a tree", () => {
  const s = read(scene(2, { number: 12 }));
  const ids = (state?: State) => parts(s, [], state).map(({ id }) => id);
  const row = [2, 3, 5, 7, 11, 13].map((prime) => `split-${prime}`);
  test("are the number, the row of primes and the trays at the start", () => {
    expect(ids()).toEqual(["number", ...row, "A1", "A2"]);
    expect(ids(cells.start(s))).toEqual(ids());
  });
  test("take in the leaves as the state has them", () => {
    expect(ids(at([2, 6]))).toEqual(["number", "factor-2", "factor-rest", ...row, "A1", "A2"]);
    expect(ids(at([2, 2, 3]))).toEqual([
      ...["number", "factor-2", "factor-2-2", "factor-3"],
      ...[...row, "A1", "A2"],
    ]);
  });
  test("have no tray where the tree stands alone", () => {
    expect(parts(read(scene(1, { number: 12 }))).map(({ id }) => id)).toEqual(["number", ...row]);
  });
});
