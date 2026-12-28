// The mode of points of bars: what its reading refuses and why, each on a scene of the tests' own;
// the points at every number swapped and the key worked out from them against a count of every
// split; the moves' refusals past those of the scene vectors; a state from outside; the graph's
// count of states; the parts and what a step hides of them; and that the modes play none of each
// other's moves.
import { describe, expect, test } from "vitest";
import { prove, stateGraph } from "../../cores/search.ts";
import { bars, limit } from "./index.ts";
import { type AnyMove, type AnyState, isPoints, isStrips, isThings } from "./modes.ts";
import { offered, parts } from "./parts.ts";
import {
  maxPoints,
  mostSwapped,
  type PointsScene,
  type PointsState,
  pointsAt,
  pointsOfKinds,
  swappedOf,
} from "./points.ts";

type Json = Record<string, unknown>;

const hit = { id: "hit", label: "Hit", worth: 5 };
const miss = { id: "miss", label: "Miss", worth: -1 };
const left = { id: "none", label: "Left out", worth: 0, count: 2 };
const key: Json = {
  points: { heads: 12, kinds: [hit, miss], sum: true, total: 42 },
  operations: { swap: {} },
  goal: { count: { of: "hit" } },
};
const pills = (...ids: number[]) => ids.map((n) => ({ id: `${n}`, label: `${n}` }));

/** The key with members of its points in place of its own, and of its root. */
const withPoints = (members: Json, root: Json = {}): Json => ({
  ...key,
  points: { ...(key.points as Json), ...members },
  ...root,
});

/** Fourteen hens and rabbits, the legs of one kind past the other's by so many. */
const withApart = (of: string, by: number, more: Json = {}): Json => ({
  points: {
    heads: 14,
    kinds: [
      { id: "hen", label: "Hens", worth: 2 },
      { id: "rabbit", label: "Rabbits", worth: 4 },
    ],
    sum: true,
    apart: { of, by },
    ...more,
  },
  operations: { swap: {} },
  goal: { count: { of: "rabbit" } },
});

function read(scene: unknown): PointsScene {
  const done = bars.read(scene);
  if (!done.ok || !isPoints(done.scene)) throw new Error(JSON.stringify(done));
  return done.scene;
}

const plays = (scene: PointsScene, ...moves: unknown[]) => {
  let now: AnyState = bars.start(scene);
  for (const move of moves) {
    const done = bars.play(scene, now, move as AnyMove, { version: 0, seed: "0" });
    if (!done.ok) return done.reason;
    now = done.state;
  }
  return now;
};
const swap = (count: unknown) => ({ swap: { count } });

describe("a scene of points is refused", () => {
  test.each<[string, Json, string, RegExp]>([
    ["that is no object", { points: 5 }, "/points", /object/],
    ["with no kinds", { points: { heads: 3 } }, "/points", /"kinds" is missing/],
    ["with twenty-five heads", withPoints({ heads: 25 }), "/points/heads", /2 to 24/],
    ["with one kind", withPoints({ kinds: [hit] }), "/points/kinds", /exactly 2/],
    ["with a kind that is no object", withPoints({ kinds: [hit, 1] }), "/points/kinds/1", /object/],
    [
      "with a kind of a word of the parts",
      withPoints({ kinds: [{ ...hit, id: "head" }, miss] }),
      "/points/kinds/0/id",
      /no word of a part/,
    ],
    [
      "with two kinds of one ID",
      withPoints({ kinds: [hit, { ...miss, id: "hit" }] }),
      "/points/kinds/1/id",
      /its own/,
    ],
    [
      "with a name longer than a phone's line",
      withPoints({ kinds: [hit, { ...miss, label: "Seventeen letters" }] }),
      "/points/kinds/1/label",
      /1 to 16/,
    ],
    [
      "with ten points taken away",
      withPoints({ kinds: [hit, { ...miss, worth: -10 }] }),
      "/points/kinds/1/worth",
      /-9 to 9/,
    ],
    [
      "with kinds that bring as much",
      withPoints({ kinds: [hit, { ...miss, worth: 5 }] }),
      "/points/kinds",
      /different/,
    ],
    [
      "with points below zero at the start",
      withPoints({ kinds: [miss, hit] }),
      "/points/kinds",
      /below zero/,
    ],
    ["with a third kind of no count", withPoints({ kept: miss }), "/points/kept", /"count"/],
    [
      "with a third kind that leaves one head",
      withPoints({ heads: 3, kept: left }),
      "/points/kept/count",
      /2 heads at least/,
    ],
    ["with a flag of no truth", withPoints({ sum: 1 }), "/points/sum", /true or false/],
    [
      "with a name of what is counted longer than twelve",
      withPoints({ label: "Points scored" }),
      "/points/label",
      /1 to 12/,
    ],
    ["with a total of 0", withPoints({ total: 0 }), "/points/total", /1 to 216/],
    ["with a total no split makes", withPoints({ total: 41 }), "/points/total", /both kinds/],
    ["with a total of one kind alone", withPoints({ total: 60 }), "/points/total", /each at least/],
    [
      "with the points now of covered heads",
      withPoints({ covered: true }, { operations: undefined }),
      "/points/sum",
      /not covered/,
    ],
    [
      "with covered heads swapped",
      withPoints({ covered: true, sum: false }),
      "/operations/swap",
      /not covered/,
    ],
    [
      "with an operation of another mode",
      { ...key, operations: { grow: {} } },
      "/operations/grow",
      /no/,
    ],
    ["with a goal and no total", withPoints({ total: undefined }), "/points", /"total"/],
    ["with a goal of another mode", { ...key, goal: { value: {} } }, "/goal/value", /no member/],
    [
      "with a goal of the kind told",
      withPoints({ kept: left, total: 32 }, { goal: { count: { of: "none" } } }),
      "/goal/count/of",
      /first two/,
    ],
    [
      "with options none of which answers",
      withPoints({ options: pills(3, 6) }),
      "/points/options",
      /the answer/,
    ],
    ["with one option", withPoints({ options: pills(9) }), "/points/options", /2 to 6/],
    [
      "with a total beside the points apart",
      withApart("hen", 8, { total: 44 }),
      "/points/apart",
      /not both/,
    ],
    [
      "with a name of the points in all beside the points apart",
      withApart("hen", 8, { label: "Legs" }),
      "/points/label",
      /not apart/,
    ],
    ["with points apart of no kind", withApart("cow", 8), "/points/apart/of", /first two/],
    ["with points apart by nothing", withApart("hen", 0), "/points/apart/by", /1 to 216/],
    ["with points apart that no split makes", withApart("hen", 9), "/points/apart", /both kinds/],
    ["with points apart of one kind alone", withApart("hen", 28), "/points/apart", /each at least/],
    [
      "with points apart of a kind that takes away",
      withPoints({ total: undefined, apart: { of: "hit", by: 5 } }),
      "/points/apart",
      /neither takes/,
    ],
    [
      "with points apart that are no object",
      withPoints({ total: undefined, apart: 8 }),
      "/points/apart",
      /object/,
    ],
  ])("%s", (_name, scene, path, message) => {
    const done = bars.read(JSON.parse(JSON.stringify(scene)));
    expect(done.ok).toBe(false);
    const errors = done.ok ? [] : done.errors;
    expect(errors.find((e) => e.path === path)?.message).toMatch(message);
  });
});

describe("the points and the key", () => {
  test("are those of every split, whatever the kinds bring", () => {
    let asked = 0;
    for (const heads of [2, 7, 12, 24]) {
      for (let a = -9; a <= 9; a += 3) {
        for (const b of [-9, -2, 0, 1, 9]) {
          for (const kept of [undefined, { ...left, worth: -1, count: 1 }]) {
            const free = heads - (kept === undefined ? 0 : 1);
            const at = (n: number) => a * (free - n) + b * n - (kept === undefined ? 0 : 1);
            if (a === b || free < 2 || at(0) < 0) continue;
            for (let n = 1; n < free; n++) {
              if (at(n) < 1) continue;
              asked += 1;
              const kinds = [
                { ...hit, worth: a },
                { ...miss, worth: b },
              ];
              const points = { heads, kinds, total: at(n), ...(kept && { kept }) };
              const scene = { points, goal: { count: { of: "miss" } }, operations: { swap: {} } };
              const one = read(scene);
              expect(pointsAt(one, n)).toBe(at(n));
              expect(prove(bars, scene, "0")).toMatchObject({ key: n });
              const other = { ...scene, goal: { count: { of: "hit" } } };
              expect(prove(bars, other, "0")).toMatchObject({ key: free - n });
              expect(bars.meets(one, plays(one, swap(n)) as PointsState)).toBe(true);
            }
          }
        }
      }
    }
    expect(asked).toBeGreaterThan(200);
    expect(maxPoints).toBe(216);
  });

  test("are found by how many one kind's pass the other's, in every split", () => {
    let asked = 0;
    for (let rabbits = 1; rabbits < 14; rabbits++) {
      const [hens, legs] = [2 * (14 - rabbits), 4 * rabbits];
      if (hens === legs) continue;
      const scene = withApart(hens > legs ? "hen" : "rabbit", Math.abs(hens - legs));
      const swap = { supposed: 28, swap: 6, off: 6 * rabbits };
      expect(prove(bars, scene, "0")).toMatchObject({ key: rabbits, witness: swap });
      const one = read(scene);
      expect(pointsOfKinds(one, rabbits)).toEqual([hens, legs]);
      expect(bars.meets(one, plays(one, { swap: { count: rabbits } }) as PointsState)).toBe(true);
      expect(bars.meets(one, plays(one, { swap: { count: 14 } }) as PointsState)).toBe(false);
      asked += 1;
    }
    expect(asked).toBe(13);
  });

  test("never fall below zero on the way: the most swapped is the last with none", () => {
    const scene = read(key);
    expect(mostSwapped(scene)).toBe(10);
    expect(pointsAt(scene, 10)).toBe(0);
    expect(plays(scene, swap(10), swap(1))).toBe("below-zero");
    expect(plays(scene, swap(11))).toBe("below-zero");
    expect(mostSwapped(read(withPoints({ kinds: [hit, { ...miss, worth: 1 }], total: 40 })))).toBe(
      12,
    );
  });
});

describe("a move on points", () => {
  const scene = read(withPoints({ options: pills(3, 9) }));

  test.each<[string, unknown, string]>([
    ["of no count", { swap: {} }, "not-a-move"],
    ["of a member more", { swap: { count: 1, of: "hit" } }, "not-a-move"],
    ["of two moves", { swap: { count: 1 }, choose: "9" }, "not-a-move"],
    ["of none", {}, "not-a-move"],
    ["past twenty-four", swap(25), "not-a-move"],
    ["of no name", { turn: 1 }, "not-a-move"],
    ["of a take", { take: { from: "a", thing: "b", count: 1 } }, "op-not-in-scene"],
    ["of a strip", { write: 3 }, "op-not-in-scene"],
  ])("%s is refused", (_name, move, reason) => {
    expect(plays(scene, move)).toBe(reason);
  });

  test("reads from outside what the moves reach alone", () => {
    for (const state of [
      null,
      {},
      { swapped: -1 },
      { swapped: 11 },
      { swapped: 1.5 },
      { swapped: "3" },
    ]) {
      expect(swappedOf(scene, state as PointsState)).toBe(0);
    }
    expect(swappedOf(scene, { swapped: 10 })).toBe(10);
    expect(bars.meets(scene, { swapped: 3, chosen: "7" })).toBe(true);
    expect(bars.meets(scene, { swapped: 3, chosen: "3" })).toBe(false);
  });

  test("makes a graph of a state for each number swapped and each option", () => {
    const graph = stateGraph(bars, withPoints({ options: pills(3, 9) }), "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(11 * 3);
    const most = {
      points: {
        heads: 24,
        kinds: [hit, { ...miss, worth: 1 }],
        total: 24 * 5 - 8,
        options: pills(1, 2, 3, 4, 5, 6),
      },
      operations: { swap: {} },
      goal: { count: { of: "miss" } },
    };
    const states = stateGraph(bars, most, "0");
    expect(states.ok && states.graph.nodes.length).toBe(25 * 7);
    expect(25 * 7).toBeLessThan(limit);
  });

  test("meets no goal on a scene with none", () => {
    const none = read(withPoints({}, { goal: undefined }));
    expect(bars.hasGoal(none)).toBe(false);
    expect(bars.meets(none, { swapped: 3 })).toBe(false);
    expect(bars.asks?.(none)).toEqual({ key: "fewest" });
  });
});

describe("the parts of points", () => {
  const ids = (scene: unknown, hidden: readonly string[] = []) =>
    parts(read(scene), hidden).map(({ id }) => id);

  test("are the kinds with every head a state may show, the numbers and the options", () => {
    const scene = withPoints({
      heads: 4,
      kinds: [hit, { ...miss, worth: -5 }],
      kept: { ...left, count: 1 },
      total: 5,
      options: pills(1, 2),
    });
    expect(ids(scene)).toEqual([
      ...["hit", "hit-1", "hit-2", "hit-3", "miss", "miss-1", "none", "none-1"],
      ...["sum", "total", "option-1", "option-2"],
    ]);
    expect(ids(scene, ["sum", "option-1"])).not.toContain("sum");
    expect(ids(scene, ["sum", "option-1"])).toContain("option-2");
    expect(ids(scene, ["total", "hit"])).toContain("hit");
    expect(ids(scene, ["total"])).not.toContain("total");
    expect(offered(read(scene))).toEqual(["option-1", "option-2"]);
  });

  test("have the points now of each kind where the scene tells them apart", () => {
    const now = (scene: Json, hidden: string[] = []) =>
      ids(scene, hidden).filter((id) => !/^(hen|rabbit)(-\d+)?$/.test(id));
    expect(now(withApart("hen", 10))).toEqual(["sum-hen", "sum-rabbit", "total"]);
    expect(now(withApart("hen", 10), ["sum-hen", "total"])).toEqual(["sum-rabbit"]);
    expect(now(withApart("hen", 10, { sum: false }))).toEqual(["total"]);
  });

  test("of covered heads are the names and the covered ones", () => {
    const scene = withPoints(
      { covered: true, sum: false, heads: 3, total: 9 },
      { operations: undefined },
    );
    expect(ids(JSON.parse(JSON.stringify(scene)))).toEqual([
      ...["hit", "miss", "head-1", "head-2", "head-3", "total"],
    ]);
  });

  test("tell the mode apart from the others", () => {
    const scene = read(key);
    expect([isPoints(scene), isStrips(scene), isThings(scene)]).toEqual([true, false, false]);
  });
});
