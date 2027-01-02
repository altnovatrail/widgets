// The mode of the least there can be of bars: its keys against every way to place the total, tried
// one by one; what its reading refuses; the strips made longer, shorter and laid at once, with their
// refusals; what a state from outside reads as; the graph's count of states, which the reading holds
// under the kind's limit; and the parts with what a step hides of them.
import { describe, expect, test } from "vitest";
import { prove, stateGraph } from "../../cores/search.ts";
import { bars, limit, workLimit } from "./index.ts";
import { type LeastScene, leastBeside, lengthsOf, maxLaid, placings } from "./least.ts";
import { type AnyMove, type AnyState, isLeast } from "./modes.ts";
import { parts } from "./parts.ts";

type Json = Record<string, unknown>;

const pills = (...ids: number[]) => ids.map((n) => ({ id: `${n}`, label: `${n}` }));

function read(scene: unknown): LeastScene {
  const done = bars.read(scene);
  if (!done.ok || !isLeast(done.scene)) throw new Error(JSON.stringify(done));
  return done.scene;
}

/** The messages of what a scene is refused for, each after its path. */
const refused = (scene: unknown): string[] => {
  const done = bars.read(scene);
  return done.ok ? [] : done.errors.map(({ path, message }) => `${path}: ${message}`);
};

const plays = (scene: LeastScene, ...moves: unknown[]) => {
  let now: AnyState = bars.start(scene);
  for (const move of moves) {
    const done = bars.play(scene, now, move as AnyMove, { version: 0, seed: "0" });
    if (!done.ok) return done.reason;
    now = done.state;
  }
  return now;
};

const graphOf = (scene: unknown) => {
  const graph = stateGraph(bars, scene, "0");
  if (!graph.ok) throw new Error("no graph");
  expect(graph.graph.nodes.length).toBeLessThanOrEqual(limit);
  expect(graph.graph.work).toBeLessThan(workLimit / 2);
  return graph.graph.nodes.length;
};

const birds = (members: Json = {}, root: Json = {}): Json => ({
  least: {
    rows: [
      { label: "Owls", from: 3 },
      { label: "Crows", times: 2 },
    ],
    total: 12,
    ...members,
  },
  operations: { lengthen: {} },
  goal: { bound: { of: "least" } },
  ...root,
});
const bound = (of: string, row?: number): Json => ({
  goal: { bound: { of, ...(row === undefined ? {} : { row }) } },
});

/** Every way to place a total on two strips by their rules, tried one by one. */
const tried = (from: number, times: number, total: number): number[][] =>
  Array.from({ length: total - 1 }, (_, i) => [i + 1, total - i - 1] as [number, number]).filter(
    ([a, b]) => a >= from && b > times * a,
  );

describe("a scene of the least there can be", () => {
  test("has the key of each goal by every way to place the total", () => {
    for (const from of [1, 3, 5]) {
      for (const times of [2, 4]) {
        for (let total = from + times * from + 1; total <= 40; total++) {
          const ways = tried(from, times, total);
          const rows = [
            { label: "A", from },
            { label: "B", times },
          ];
          expect(
            placings({
              lines: [
                { label: "A", n: from },
                { label: "B", n: times },
              ],
              total,
            }),
          ).toEqual(ways);
          const key = (goal: Json) => prove(bars, { least: { rows, total }, ...goal }, "0");
          const most = Math.max(...ways.map(([a]) => a as number));
          expect(key(bound("most", 1))).toMatchObject({ key: most });
          expect(key(bound("least"))).toMatchObject({ key: from + times * from + 1 });
          expect(key(bound("least", 2))).toMatchObject({ key: times * from + 1 });
          if (ways.length === 1) {
            expect(key(bound("row", 2))).toMatchObject({ key: ways[0]?.[1] });
          } else {
            expect(refused({ least: { rows, total }, ...bound("row", 2) })).toEqual([
              "/least/total: a total that leaves the strip asked one length",
            ]);
          }
        }
      }
    }
  });

  test("is refused for what no strips are", () => {
    expect(refused({ least: 5 })).toHaveLength(1);
    expect(refused(birds({ rows: 5 }))[0]).toMatch(/^\/least\/rows/);
    expect(refused(birds({ rows: [5, { label: "Crows", times: 2 }] }))[0]).toMatch(/rows\/0/);
    expect(refused(birds({}, bound("row", 3)))[0]).toMatch(/^\/goal\/bound\/row/);
    expect(refused(birds({}, bound("row")))).toEqual(['/goal/bound: the member "row" is missing']);
    expect(refused(birds({ options: pills(3) }))[0]).toMatch(/^\/least\/options/);
  });

  test("lists every way that meets the goal, and takes each", () => {
    const scene = read(birds({ total: 20 }, bound("most", 1)));
    expect(scene.placed).toEqual([[6, 14]]);
    expect(bars.meets(scene, { lengths: [6, 14] })).toBe(true);
    for (const lengths of [
      [5, 15],
      [7, 13],
      [6, 13],
    ])
      expect(bars.meets(scene, { lengths })).toBe(false);
    const least = read(birds({}, bound("least", 2)));
    expect(bars.meets(least, { lengths: [3, 7] })).toBe(false);
  });

  test("lets a strip a unit under where it begins, and six in all past the total", () => {
    const scene = read(birds());
    expect(plays(scene)).toEqual({ lengths: [3, 6] });
    expect(plays(scene, { lengthen: { row: 1, count: -1 } })).toEqual({ lengths: [2, 6] });
    expect(plays(scene, { lengthen: { row: 1, count: -2 } })).toBe("too-few");
    expect(plays(scene, { lay: [3, 15] })).toEqual({ lengths: [3, 15] });
    expect(plays(scene, { lay: [3, 16] })).toBe("no-room");
    for (const lay of [[3], [3, 7, 9], "3", [3, "7"], null]) {
      expect(plays(scene, { lay })).toBe("not-a-move");
    }
    expect(leastBeside(scene, [4, 6], 1)).toBe(9);
  });

  test("reads from outside what the moves reach alone", () => {
    const scene = read(birds());
    for (const lengths of [[1, 6], [3, 40], [3], "36", [3, 6.5]]) {
      expect(lengthsOf(scene, { lengths })).toEqual([3, 6]);
    }
    expect(lengthsOf(read(birds({}, { operations: undefined })), { lengths: [3, 7] })).toEqual([
      3, 6,
    ]);
  });

  test("makes a graph of as many states as its reading counts, and refuses more", {
    timeout: 60_000,
  }, () => {
    const rows = [
      { label: "A", from: 2 },
      { label: "B", times: 3 },
      { label: "C", times: 2 },
    ];
    const three = (total: number): Json => ({
      least: { rows, total },
      operations: { lengthen: {} },
    });
    // The floor of the strips is 1, 5 and 11; 24 units in all past it may be shared out or left.
    expect(graphOf(three(35))).toBe((25 * 26 * 27) / 6);
    const largest = Array.from({ length: 50 }, (_, i) => i + 1).filter(
      (total) => total > 20 && bars.read(three(total)).ok,
    );
    const top = Math.max(...largest);
    const states = graphOf(three(top));
    expect(states).toBeGreaterThan(maxLaid * 0.85);
    expect(states).toBeLessThanOrEqual(maxLaid);
    expect(refused(three(top + 1))[0]).toMatch(/^\/operations\/lengthen/);
  });

  test("names its parts, less what a step hides", () => {
    const scene = read(birds({ options: pills(9, 10) }));
    const ids = (hidden: readonly string[] = []) => parts(scene, hidden).map(({ id }) => id);
    expect(ids()).toEqual([
      ...["row-1", "shorter-1", "length-1", "longer-1", "least-1"],
      ...["row-2", "shorter-2", "length-2", "longer-2", "least-2"],
      ...["sum", "left", "asked", "option-9", "option-10"],
    ]);
    const hidden = ["least-2", "longer-1", "sum", "left", "asked", "option-9"];
    expect(ids(hidden)).toEqual(ids().filter((id) => !hidden.includes(id)));
    const still = read(birds({}, { operations: undefined }));
    expect(parts(still).map(({ id }) => id)).toEqual(["row-1", "row-2", "sum", "asked"]);
  });
});
