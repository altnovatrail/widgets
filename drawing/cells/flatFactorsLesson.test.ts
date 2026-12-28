// The lesson of primes and factors of grade 5 on the flat panel of cells: 546 split to the same four
// primes whatever is split off first, and shared out by taps to the one state the step compares and
// to each it has words for; what the options of the two forks lay, and which numbers they cross; the
// three ages of the box; the three tasks solved alone on a tree; and every scene within its panel.
import { describe, expect, test } from "vitest";
import type { FactorsOptions } from "../../kinds/cells/factors.ts";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import { named, PANEL, stateAfter, treeByTaps, within } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import { treeOf } from "./flatFactors.ts";
import { targets } from "./flatGesture.ts";

const [key, fork, box] = ["key", "fork", "box"].map((name) =>
  named(`primes-and-factors-5-${name}`),
) as [Scene, Scene, Scene];
const task = (name: string): Scene => named(`primes-and-factors-cells-${name}`);

const state = (leaves: readonly number[], ...trays: readonly (readonly number[])[]) => ({
  marks: {},
  factors: { leaves, trays },
});
const suppose = (...numbers: number[]): Move => ({ factors: { suppose: numbers } });
const splits = (...primes: readonly number[]) => primes.map((prime) => `split-${prime}`);
/** The taps that put primes, each the first of its kind, into a tray by its place from 1. */
const into = (tray: number, ...primes: readonly number[]) =>
  primes.flatMap((prime) => [`factor-${prime}`, `A${tray}`]);

/** How many trays are crossed at a state. */
const crossed = (scene: Scene, at: ReturnType<typeof stateAfter>): number =>
  flatShown(scene, at, flatLayout(scene, PANEL)).laid.figures.filter(
    ({ look }) => look === "flat-tray-broken",
  ).length;

describe("the key", () => {
  const P = [2, 3, 7, 13];
  const tree = splits(2, 3, 7);

  test("comes to the same four primes whatever is split off first, 91 left where 7 is not tried", () => {
    for (const order of [
      [2, 3, 7],
      [7, 3, 2],
      [13, 7, 3],
      [3, 13, 2],
      [2, 13, 3],
    ]) {
      expect(treeByTaps(key, ...splits(...order)).state).toEqual(state(P));
    }
    expect(treeByTaps(key, ...splits(2, 3)).state).toEqual(state([2, 3, 91]));
  });

  test("is shared out by taps, in any order and place, to the state compared", () => {
    const right = state(P, [3, 7], [2, 13]);
    for (const taps of [
      [...into(1, 13, 2), ...into(2, 3, 7)],
      [...into(2, 2), ...into(1, 7), ...into(2, 13), ...into(1, 3)],
      [...into(1, 3, 13), "factor-3", ...into(1, 2), ...into(2, 7, 3)],
    ]) {
      const at = treeByTaps(key, ...tree, ...taps).state;
      expect(at).toEqual(right);
      expect(kind.meets(key, at)).toBe(true);
      expect(crossed(key, at)).toBe(0);
    }
  });

  test("reaches by taps each state it has words for", () => {
    const wrong: readonly (readonly [readonly string[], readonly (readonly number[])[], number])[] =
      [
        [
          [...into(1, 2, 7), ...into(2, 3, 13)],
          [
            [2, 7],
            [3, 13],
          ],
          1,
        ],
        [[...into(1, 13), ...into(2, 2, 3, 7)], [[13], [2, 3, 7]], 1],
        [into(1, 2, 13), [[2, 13]], 0],
        [[...into(1, 2, 13), ...into(2, 3)], [[3], [2, 13]], 0],
        [[...into(1, 2, 13), ...into(2, 7)], [[7], [2, 13]], 0],
        [into(2, 3, 7), [[3, 7]], 0],
        [[...into(2, 3, 7), ...into(1, 13)], [[13], [3, 7]], 0],
        [[...into(2, 3, 7), ...into(1, 2)], [[2], [3, 7]], 0],
      ];
    for (const [taps, trays, crosses] of wrong) {
      const at = treeByTaps(key, ...tree, ...taps).state;
      expect(at).toEqual(state(P, ...trays));
      expect(kind.meets(key, at)).toBe(false);
      expect(crossed(key, at)).toBe(crosses);
    }
  });

  test("lays beside 13 what each option supposes, and crosses the number past 30", () => {
    const beside = [[26], [39], [13, 42]].map((numbers) => stateAfter(key, suppose(...numbers)));
    expect(beside).toEqual([state(P, [2, 13]), state(P, [3, 13]), state(P, [13], [2, 3, 7])]);
    expect(beside.map((at) => crossed(key, at))).toEqual([0, 1, 1]);
  });
});

test("the fork crosses the number that ends in 0, leaves a 2 on the tree, or lays 16 and 25", () => {
  const T = [2, 2, 2, 2, 5, 5];
  const laid = [
    [80, 5],
    [8, 25],
    [16, 25],
  ].map((numbers) => stateAfter(fork, suppose(...numbers)));
  expect(laid).toEqual([
    state(T, [5], [2, 2, 2, 2, 5]),
    state(T, [2, 2, 2], [5, 5]),
    state(T, [2, 2, 2, 2], [5, 5]),
  ]);
  expect(laid.map((at) => crossed(fork, at))).toEqual([1, 0, 0]);
  expect(laid.map((at) => kind.meets(fork, at))).toEqual([false, false, true]);
});

describe("the box", () => {
  const P = [2, 5, 11];
  test("gives each brother a prime, in any order", () => {
    for (const order of [
      [2, 5],
      [5, 11],
      [11, 2],
    ]) {
      const at = treeByTaps(box, ...splits(...order), ...into(3, 2), ...into(1, 11), ...into(2, 5));
      expect(at.state).toEqual(state(P, [2], [5], [11]));
      expect(kind.meets(box, at.state)).toBe(true);
    }
  });

  test("reaches by taps two numbers that make 110, a tree split once and one with no age yet", () => {
    const two = (one: readonly number[], other: readonly number[]) =>
      treeByTaps(box, ...splits(2, 5), ...into(1, ...one), ...into(2, ...other)).state;
    expect(two([2, 5], [11])).toEqual(state(P, [2, 5], [11]));
    expect(two([5], [2, 11])).toEqual(state(P, [5], [2, 11]));
    expect(two([2], [5, 11])).toEqual(state(P, [2], [5, 11]));
    expect([2, 5, 11].map((prime) => treeByTaps(box, ...splits(prime)).state)).toEqual([
      state([2, 55]),
      state([5, 22]),
      state([10, 11]),
    ]);
    expect(treeByTaps(box, ...splits(2, 5)).state).toEqual(state(P));
  });
});

test("the tasks cross every tray whose numbers are not in a row, or add up to another sum", () => {
  const hooks = task("coat-hooks-side-by-side");
  expect(crossed(hooks, stateAfter(hooks, suppose(18, 39)))).toBe(2);
  expect(crossed(hooks, stateAfter(hooks, suppose(26, 27)))).toBe(0);
  const shells = task("museum-shells-four-numbers");
  expect(crossed(shells, stateAfter(shells, suppose(2, 7, 10, 22)))).toBe(4);
  expect(crossed(shells, stateAfter(shells, suppose(4, 5, 11)))).toBe(0);
  expect(crossed(shells, stateAfter(shells, suppose(4, 5, 11, 14)))).toBe(0);
  expect(kind.meets(shells, stateAfter(shells, suppose(4, 5, 11, 14)))).toBe(true);
});

test("every scene lies within its panel, each target 24 by 24 or more, no taller than its stage takes", () => {
  const tall: readonly (readonly [Scene, number, number])[] = [
    [key, 350, 510],
    [fork, 350, 470],
    [box, 350, 400],
    [task("coat-hooks-side-by-side"), 350, 510],
    [task("mosaic-longer-side"), 310, 510],
    [task("museum-shells-four-numbers"), 350, 510],
  ];
  for (const [scene, phone, wide] of tall) {
    const { number, primes } = treeOf(scene) as FactorsOptions;
    // The whole tree split and every leaf in sight.
    const done = stateAfter(scene, suppose(number));
    for (const width of [275, 290, PANEL, PHONE_WIDTH, 630, PAGE_WIDTH]) {
      const l = flatLayout(scene, width);
      const panel = { x: 0, y: 0, width, height: l.height };
      const parts = flatParts(scene, done, l, "ru");
      expect(parts).toHaveLength(1 + primes.length + 6 + scene.sheet.cols);
      for (const { id, box: at } of parts) {
        expect(within(at, panel), `${number} ${id} at ${width}`).toBe(true);
      }
      for (const { id, box: at } of targets(scene, l, done)) {
        const least = Math.min(at.width, at.height);
        expect(least, `${number} ${id} at ${width}`).toBeGreaterThanOrEqual(24);
      }
      expect(l.height, `${number} at ${width}`).toBeLessThanOrEqual(
        l.device === "phone" ? phone : wide,
      );
    }
  }
});
