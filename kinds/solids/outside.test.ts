// What a building has outside, held against counting it face by face and turning every die.
import { describe, expect, test } from "vitest";
import { gluedDots, surfaceOf } from "./outside.ts";
import { errorsOf } from "./play.fixture.ts";
import type { Rows } from "./views.ts";

const buildings: readonly Rows[] = [
  [[1]],
  [[1, 1]],
  [[1, 1, 1]],
  [[1, 1, 1, 1]],
  [
    [3, 1],
    [1, 1],
  ],
  [
    [3, 1, 3],
    [1, 1, 1],
  ],
  [
    [2, 2, 2],
    [2, 1, 2],
    [2, 2, 2],
  ],
  [
    [3, 2],
    [1, 1],
  ],
  [
    [1, 1],
    [1, 0],
  ],
  [
    [1, 1, 1],
    [0, 1, 0],
  ],
  [
    [1, 1, 1],
    [1, 0, 1],
  ],
  [
    [2, 2],
    [2, 2],
  ],
  [[2, 0, 1]],
];

const ways = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
] as const;

/** For each cube, which of its six sides a neighbour is glued to. */
const gluedSides = (rows: Rows) =>
  rows.flatMap((row, y) =>
    row.flatMap((n, x) =>
      Array.from({ length: n }, (_, z) =>
        ways.map(([dx, dy, dz]) => {
          const there = rows[y + dy]?.[x + dx] ?? 0;
          return z + dz >= 0 && z + dz < there;
        }),
      ),
    ),
  );

/** The 24 ways a die stands: its dots on each of the six sides, as `ways` lists them. */
const standing = (() => {
  const turn = ([e, w, n, s, t, b]: number[]) => [n, s, w, e, t, b] as number[];
  const tip = ([e, w, n, s, t, b]: number[]) => [t, b, n, s, w, e] as number[];
  const seen = new Map<string, number[]>();
  const queue = [[3, 4, 2, 5, 1, 6]];
  for (const die of queue) {
    if (seen.has(die.join())) continue;
    seen.set(die.join(), die);
    queue.push(turn(die), tip(die));
  }
  return [...seen.values()];
})();

describe("the outside of a building", () => {
  test("is every face with no cube against it, by the sides it is seen from", () => {
    for (const rows of buildings) {
      const { top, front, right, hollows } = surfaceOf(rows);
      const bare = gluedSides(rows)
        .flat()
        .filter((glued) => !glued).length;
      expect(2 * (top + front + right) + hollows, JSON.stringify(rows)).toBe(bare);
      expect(hollows).toBeGreaterThanOrEqual(0);
    }
    expect(surfaceOf(buildings[5] as Rows)).toEqual({ top: 6, front: 7, right: 4, hollows: 4 });
  });

  test("hides what the dice's glued faces have at least and at most, every die turned", () => {
    expect(standing).toHaveLength(24);
    for (const rows of buildings) {
      const hidden = gluedSides(rows).map((glued) =>
        standing.map((die) =>
          die.reduce((all, dots, i) => all + (glued[i] === true ? dots : 0), 0),
        ),
      );
      const total = (pick: (...of: number[]) => number) =>
        hidden.reduce((all, of) => all + pick(...of), 0);
      expect(gluedDots(rows, true), JSON.stringify(rows)).toBe(total(Math.min));
      expect(gluedDots(rows, false), JSON.stringify(rows)).toBe(total(Math.max));
    }
  });

  test("is asked of one building whose floor is told", () => {
    const scene = { building: { rows: [[1, 1, 1]] }, ground: "row" };
    const box = [{ number: 54 }, { number: 14 }];
    const most = { outside: "largest" };
    expect(errorsOf({ ...scene, box, goal: most })).toEqual([]);
    expect(errorsOf({ ...scene, box, goal: { surface: true } })).toEqual([]);
    expect(errorsOf({ ...scene, box, goal: { outside: "most" } })).toEqual([
      "/goal/outside: largest or smallest",
    ]);
    expect(errorsOf({ ...scene, box, goal: { outside: "smallest" } })).toEqual([
      "/box: a card of the dots outside, 44",
    ]);
    expect(errorsOf({ ...scene, box: [{ number: 54 }], goal: { surface: true } })).toEqual([
      "/box: a card of the squares outside, 14",
    ]);
    expect(errorsOf({ building: scene.building, box, goal: most })).toEqual([
      ': the member "ground" is missing: the outside is counted on it',
    ]);
    expect(errorsOf({ building: scene.building, plan: "given", box, goal: most })).toEqual([]);
    expect(
      errorsOf({ ...scene, beside: [{ id: "b", rows: [[1]] }], box, goal: { surface: true } }),
    ).toEqual(["/beside: none: the goal asks the outside of one building"]);
    expect(errorsOf({ dice: [{ id: "a", face: 1 }], box, goal: most })).not.toEqual([]);
  });
});
