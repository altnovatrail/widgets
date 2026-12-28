// Counts told by sums alone: the first way they agree and the least and the most of some of them,
// against every way tried one by one; the corners that lie between whole counts; and the limit of
// work.
import { describe, expect, test } from "vitest";
import { boundOf, cornersLimit, firstWay, type Held, PastLimit, type Told } from "./corners.ts";

/** Every way so many counts to a most agree with the sums, in the order of counting up. */
function every(counts: number, told: readonly Told[], most: number): number[][] {
  const ways: number[][] = [];
  const go = (way: readonly number[]) => {
    if (way.length < counts) {
      for (let n = 0; n <= most; n += 1) go([...way, n]);
      return;
    }
    const agrees = told.every(
      ({ of, total }) => of.reduce((sum, i) => sum + (way[i] as number), 0) === total,
    );
    if (agrees) ways.push([...way]);
  };
  go([]);
  return ways;
}

const scenes: readonly (readonly [number, readonly Told[]])[] = [
  [
    3,
    [
      { of: [0, 1], total: 4 },
      { of: [1, 2], total: 3 },
    ],
  ],
  [
    4,
    [
      { of: [0, 1, 2, 3], total: 5 },
      { of: [0, 1], total: 4 },
      { of: [1, 2], total: 4 },
    ],
  ],
  [
    4,
    [
      { of: [0, 1], total: 3 },
      { of: [1, 2], total: 3 },
      { of: [0, 2, 3], total: 4 },
    ],
  ],
  [
    2,
    [
      { of: [0, 1], total: 2 },
      { of: [0, 1], total: 2 },
    ],
  ],
  [
    2,
    [
      { of: [0, 1], total: 2 },
      { of: [0, 1], total: 3 },
    ],
  ],
  [
    3,
    [
      { of: [0, 1], total: 3 },
      { of: [1, 2], total: 3 },
      { of: [0, 2], total: 3 },
    ],
  ],
];

describe("counts told by sums", () => {
  test("are found first, least and most as trying every way finds them", () => {
    for (const [counts, told] of scenes) {
      const ways = every(counts, told, 5);
      expect(firstWay(counts, told, null, { work: 0 })).toEqual(ways[0] ?? null);
      for (const of of [[0], [1], [0, counts - 1]]) {
        const sum = (way: readonly number[]) => of.reduce((n, i) => n + (way[i] as number), 0);
        for (const bound of ["least", "most"] as const) {
          const found = boundOf(counts, told, of, bound, { work: 0 });
          const value = (bound === "least" ? Math.min : Math.max)(...ways.map(sum));
          const first = ways.find((way) => sum(way) === value);
          expect(found).toEqual(first === undefined ? null : { value, way: first });
        }
        for (const is of ["exactly", "at most", "at least"] as const) {
          const held: Held = { of, is, n: 2 };
          const fits = (n: number) =>
            is === "exactly" ? n === 2 : is === "at most" ? n <= 2 : n >= 2;
          expect(firstWay(counts, told, held, { work: 0 })).toEqual(
            ways.find((way) => fits(sum(way))) ?? null,
          );
        }
      }
    }
  });

  test("are none where the one corner lies between whole counts", () => {
    const halves = [
      [0, 1],
      [1, 2],
      [0, 2],
    ].map((of) => ({ of, total: 1 }));
    expect(firstWay(3, halves, null, { work: 0 })).toBeNull();
    expect(boundOf(3, halves, [0], "most", { work: 0 })).toBeNull();
  });

  test("stop at the limit of work, spent over every question of one scene", () => {
    const [counts, told] = scenes[1] as (typeof scenes)[number];
    const spent = { work: 0 };
    firstWay(counts, told, null, spent);
    expect(spent.work).toBeGreaterThan(0);
    expect(spent.work).toBeLessThan(1000);
    expect(() => firstWay(counts, told, null, { work: cornersLimit })).toThrow(PastLimit);
  });
});
