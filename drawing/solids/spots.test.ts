// Where a number stands on each cube of a building in depth: the middle of its face most in
// sight; another place of its faces where a disc there would lie over one placed; two slivers side
// by side pushed apart; none for a cube hidden; and no two discs over each other on every
// building of two rows of three, from every side.
import { describe, expect, test } from "vitest";
import {
  type Cube,
  cubesDrawn,
  type Face,
  sight,
  type Triangle,
} from "../../kinds/solids/sight.ts";
import type { Rows } from "../../kinds/solids/views.ts";
import type { Point } from "../frame.ts";
import { turned } from "./building.ts";
import { type InSight, middleOf, spotsOf, triangleMiddle } from "./spots.ts";

function inSight(cubes: readonly Cube[]): Record<Face, Triangle[]>[] {
  const own = cubes.map(() => ({ top: [], front: [], right: [] }) as Record<Face, Triangle[]>);
  for (const [key, { face, cube }] of sight(cubes)) {
    (own[cube] as Record<Face, Triangle[]>)[face].push(
      key.split(",").map(Number) as unknown as Triangle,
    );
  }
  return own;
}
const spots = (rows: Rows) => {
  const cubes = cubesDrawn(rows);
  return { cubes, own: inSight(cubes), at: spotsOf(inSight(cubes)) };
};
const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
/** The least two spots stand apart, in squares of the grid: a disc is one across. */
const least = (at: readonly (Point | null)[]): number => {
  const all = at.filter((p) => p !== null);
  return all.reduce(
    (min, p, i) => all.slice(i + 1).reduce((m, q) => Math.min(m, apart(p, q)), min),
    Number.POSITIVE_INFINITY,
  );
};

describe("the spot of a number", () => {
  test("is the middle of the front of a cube alone, and of what shows of the face most in sight", () => {
    const one = spots([[1]]);
    // A front is the four squares left of and above the cube's corner of the grid.
    expect(one.at).toHaveLength(1);
    expect(one.at[0]?.x).toBeCloseTo(0, 9);
    expect(one.at[0]?.y).toBeCloseTo(0, 9);
    expect(middleOf([])).toBeNull();
    expect(triangleMiddle([2, 3, 0])).toEqual({ x: 2 + 1 / 3, y: 3 + 1 / 3 });
    expect(triangleMiddle([2, 3, 1])).toEqual({ x: 2 + 2 / 3, y: 3 + 2 / 3 });
    // The key's low tower at the back right, behind one as high: its top alone shows whole.
    const key = spots([
      [2, 2, 1],
      [0, 1, 1],
    ]);
    const behind = key.cubes.findIndex((c) => c.x === 2 && c.y === 0);
    expect(key.own[behind]?.front.length).toBeLessThan(4);
    expect(key.at[behind]).toEqual(middleOf(key.own[behind]?.top ?? []));
    // The cube under the back middle tower's top shows no face.
    const hidden = key.cubes.findIndex((c) => c.x === 1 && c.y === 0 && c.z === 0);
    expect(key.at[hidden]).toBeNull();
    expect(spotsOf([])).toEqual([]);
  });

  test("moves off the middle of a face where a sliver's disc stands there already", () => {
    // The back left cube shows a sliver of its top past the tower of two in front of it; the
    // back middle cube's top is whole, and its middle would stand under the sliver's disc.
    const { cubes, own, at } = spots([
      [1, 1, 2],
      [2, 1, 0],
    ]);
    const left = cubes.findIndex((c) => c.x === 0 && c.y === 0);
    const middle = cubes.findIndex((c) => c.x === 1 && c.y === 0);
    const sliver = own[left] as InSight;
    expect(sliver.front.length + sliver.top.length + sliver.right.length).toBe(1);
    expect(at[left]).toEqual(middleOf(sliver.top));
    const whole = middleOf((own[middle] as InSight).top) as Point;
    expect(apart(whole, at[left] as Point)).toBeLessThan(1);
    expect(at[middle]).not.toEqual(whole);
    expect(apart(at[middle] as Point, at[left] as Point)).toBeGreaterThanOrEqual(1 - 1e-9);
    // Its new place is the middle of a whole square of its own top.
    const [i, j] = [(at[middle] as Point).x - 0.5, (at[middle] as Point).y - 0.5];
    expect((own[middle] as InSight).top.filter((t) => t[0] === i && t[1] === j)).toHaveLength(2);
  });

  test("pushes two slivers side by side apart, each half the way", () => {
    // The back left and the back middle cube show one small triangle each, side by side.
    const { cubes, own, at } = spots([
      [1, 1, 0],
      [2, 1, 2],
    ]);
    const [a, b] = [0, 1].map((x) => cubes.findIndex((c) => c.x === x && c.y === 0)) as [
      number,
      number,
    ];
    const lone = (i: number) => {
      const faces = own[i] as InSight;
      const all = [...faces.front, ...faces.top, ...faces.right];
      expect(all).toHaveLength(1);
      return triangleMiddle(all[0] as Triangle);
    };
    const [p, q] = [lone(a), lone(b)];
    expect(apart(p, q)).toBeLessThan(1);
    expect(apart(at[a] as Point, at[b] as Point)).toBeCloseTo(1, 9);
    expect(apart(at[a] as Point, p)).toBeCloseTo(apart(at[b] as Point, q), 9);
    expect(least(at)).toBeGreaterThanOrEqual(1 - 1e-9);
  });

  test("keeps every two discs apart on every building of two rows of three, from every side", () => {
    let seen = 0;
    let moved = 0;
    for (let code = 1; code < 5 ** 6; code++) {
      const heights = [0, 1, 2, 3, 4, 5].map((k) => Math.floor(code / 5 ** k) % 5);
      if (heights.reduce((sum, h) => sum + h, 0) > 10) continue;
      const rows = [heights.slice(0, 3), heights.slice(3)];
      for (const eye of ["front", "back", "left", "right"] as const) {
        const { cubes, own, at } = spots(turned(rows, eye).rows);
        seen += 1;
        expect(least(at), `${JSON.stringify(rows)} from the ${eye}`).toBeGreaterThanOrEqual(
          1 - 1e-9,
        );
        cubes.forEach((_, i) => {
          const faces = own[i] as InSight;
          const all = [...faces.front, ...faces.top, ...faces.right];
          const spot = at[i];
          expect(spot === null).toBe(all.length === 0);
          if (spot === null || spot === undefined) return;
          // A spot keeps to its cube: within a disc of a small triangle the cube shows.
          const near = all.reduce((m, t) => Math.min(m, apart(spot, triangleMiddle(t))), 9);
          expect(near, `${JSON.stringify(rows)} from the ${eye}`).toBeLessThan(1);
          const most = [faces.front, faces.top, faces.right].reduce(
            (x, y) => (y.length > x.length ? y : x),
            faces.front,
          );
          if (apart(spot, middleOf(most) as Point) > 1e-9) moved += 1;
        });
      }
    }
    expect(seen).toBe(4 * 5250);
    // Few numbers leave the middle of their face.
    expect(moved).toBeGreaterThan(0);
    expect(moved).toBeLessThan(seen / 10);
    // Some 5,000 buildings from four sides: seconds under coverage on a loaded host.
  }, 120_000);
});
