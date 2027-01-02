// Three circles, the totals of some parts together and counts to 1000: the part each card lies in,
// what the reading refuses, the counts the givens tell, bound or leave open, the totals a way
// breaks, and the parts of the panel.
import { describe, expect, test, vi } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { stateGraph } from "../../cores/search.ts";
import { brokenBy, circlesAnswer, laidIn, mostIn, partsOf } from "./circles.ts";
import { boundOf, PastLimit } from "./corners.ts";
import { things as cards } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { hiddenTotals, parts } from "./parts.ts";
import { type Circles, type RegionId, regionIds, regionsOf } from "./scene.ts";

vi.mock("./corners.ts", { spy: true });

function read(input: unknown): Scene {
  const r = cards.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
}
const errorsOf = (input: unknown) => {
  const r = cards.read(input);
  return r.ok ? [] : r.errors;
};

const set = (label: string, total?: number | "?") =>
  total === undefined ? { label } : { label, total };
const total = (regions: readonly RegionId[], n: number | "?", label = "together") => ({
  label,
  regions,
  total: n,
});
const both = ["in-1-2", "in-1-2-3"] as const;
const firstAndThird = ["in-1-3", "in-1-2-3"] as const;
const secondAndThird = ["in-2-3", "in-1-2-3"] as const;
const two = ["in-1-2", "in-1-3", "in-2-3"] as const;
const inside = regionsOf(3, false);

const clubs = {
  circles: {
    sets: [set("draw", 18), set("sing", 15), set("dance", 11)],
    regions: { "in-1-2-3": 4 },
    totals: [total(two, 7, "exactly two")],
  },
  goal: { regions: inside },
};

const sign = (id: string) => ({
  id,
  label: id,
  values: [
    { id: "yes", label: `a ${id}` },
    { id: "no", label: `no ${id}` },
  ],
});
/** A number card for each part, by the circles it lies in. */
const pets = (nums: readonly (readonly [number, string])[]) => ({
  signs: [sign("cat"), sign("dog"), sign("fish")],
  groups: [
    {
      id: "kids",
      cards: nums.map(([n, has]) => ({
        id: `c${n}`,
        number: n,
        signs: Object.fromEntries(
          ["cat", "dog", "fish"].map((s) => [s, has.includes(s) ? "yes" : "no"]),
        ),
      })),
    },
  ],
  circles: {
    sets: ["cat", "dog", "fish"].map((s) => ({ label: s, of: { sign: s, is: "yes" } })),
    outside: { label: "all" },
    cards: "kids",
  },
});

describe("three circles", () => {
  test("lay each card in the part its three signs put it in", () => {
    const scene = read(
      pets([
        [1, "cat"],
        [2, "cat dog"],
        [3, "dog"],
        [4, "cat fish"],
        [5, "cat dog fish"],
        [6, "dog fish"],
        [7, "fish"],
        [8, ""],
      ]),
    );
    expect(partsOf(scene.circles as Circles)).toEqual(regionIds);
    expect([...laidIn(scene)].map(([at, laid]) => [at, laid.map((c) => c.number)])).toEqual(
      regionIds.map((at, i) => [at, [i + 1]]),
    );
  });

  test("hold four cards in one circle alone or outside, and three in a part they share", () => {
    const three = { sets: [set("a"), set("b"), set("c")] } as unknown as Circles;
    expect(regionIds.map((at) => mostIn(three, at))).toEqual([4, 3, 4, 3, 3, 3, 4, 4]);
    const crowd = (n: number, has: string) =>
      errorsOf(pets(Array.from({ length: n }, (_, i) => [i, has] as const)));
    expect(crowd(4, "cat")).toEqual([]);
    expect(crowd(5, "cat")).toEqual([
      { path: "/circles/cards", message: "at most 4 cards in a part, not 5 in in-1" },
    ]);
    expect(crowd(3, "cat dog")).toEqual([]);
    expect(crowd(4, "cat dog")).toEqual([
      { path: "/circles/cards", message: "at most 3 cards in a part, not 4 in in-1-2" },
    ]);
  });

  test("tell a sum of parts whose own shares the givens leave open", () => {
    const scene = read(clubs);
    expect(scene.answer?.value).toBe(29);
    expect(scene.answer?.witness).toEqual({
      regions: Object.fromEntries(inside.map((at) => [at, at === "in-1-2-3" ? 4 : null])),
    });
  });

  test("tell the middle and the part outside from the totals of two circles that share", () => {
    const shared = [total(both, 8), total(firstAndThird, 6), total(secondAndThird, 5)];
    const sets = [set("a", 25), set("b", 20), set("c", 15)];
    const outside = { total: 60 };
    const none = { circles: { sets, outside, regions: { "in-1-2-3": 3 }, totals: shared } };
    expect(read({ ...none, goal: { regions: ["out"] } }).answer?.value).toBe(16);
    const middle = { circles: { sets, outside, regions: { out: 16 }, totals: shared } };
    expect(read({ ...middle, goal: { regions: ["in-1-2-3"] } }).answer?.value).toBe(3);
  });

  test("leave a count open with two counts of it, and refuse givens at odds", () => {
    const sets = [set("a", 18), set("b", 15), set("c", 11)];
    const open = read({ circles: { sets }, goal: { regions: ["in-1-2-3"] } });
    expect(open.answer?.untold).toBe(true);
    const { counts } = (open.answer as unknown as { witness: { counts: number[] } }).witness;
    expect(new Set(counts).size).toBe(2);
    for (const n of counts) {
      const told = { circles: { sets, regions: { "in-1-2-3": n } } };
      expect(
        circlesAnswer(read(told), { regions: ["in-1-2-3"], bound: null, among: [] }),
      ).toMatchObject({ value: n });
    }
    expect(
      errorsOf({
        circles: { sets, regions: { "in-1-2-3": 5 }, totals: [total(both, 4)] },
        goal: { regions: ["in-1"] },
      }),
    ).toEqual([{ path: "/goal", message: "givens that no count of the parts agrees with" }]);
  });

  test("bound a count of 1000 by their totals alone, with an example that keeps them", () => {
    const sets = [set("a", 910), set("b", 870), set("c", 760)];
    const circles = { sets, outside: { total: 1000 } };
    const middle = (bound: string) =>
      read({ circles, goal: { regions: ["in-1-2-3"], bound } }).answer?.value;
    expect([middle("least"), middle("most")]).toEqual([540, 760]);
    // Half of an odd sum is no count of children, so the most in exactly two leaves one over.
    const odd = [set("a", 621), set("b", 480), set("c", 350)];
    const most = read({
      circles: { sets: odd, outside: { total: 1000 } },
      goal: { regions: two, bound: "most" },
    });
    expect(most.answer?.value).toBe(725);
  });

  test("answer as every way of filling them, tried one by one, does", () => {
    const parts = regionsOf(3, true);
    const inCircle = (at: RegionId, i: number) => at.includes(String(i + 1));
    /** Every way eight counts give the three totals and the box's. */
    const every = (totals: readonly number[], all: number) => {
      const ways: number[][] = [];
      const go = (way: number[], left: readonly number[], rest: number) => {
        if (rest < 0 || left.some((n) => n < 0)) return;
        const at = parts[way.length];
        if (at === undefined) {
          if (rest === 0 && left.every((n) => n === 0)) ways.push(way);
          return;
        }
        for (let n = 0; n <= rest; n += 1) {
          const less = left.map((t, i) => (inCircle(at, i) ? t - n : t));
          go([...way, n], less, rest - n);
        }
      };
      go([], totals, all);
      return ways;
    };
    const goals: readonly (readonly RegionId[])[] = [["in-1-2-3"], two, ["out"], ["in-1", "in-2"]];
    for (const [totals, all] of [
      [[4, 3, 2], 5],
      [[3, 3, 1], 4],
      [[1, 1, 1], 1],
      [[5, 5, 5], 6],
      [[2, 0, 3], 3],
    ] as const) {
      const ways = every(totals, all);
      const circles = { sets: totals.map((n, i) => set(`s${i}`, n)), outside: { total: all } };
      for (const regions of goals) {
        const sums = ways.map((way) =>
          regions.reduce((sum, at) => sum + (way[parts.indexOf(at)] as number), 0),
        );
        const of = (bound?: string) =>
          read({ circles, goal: { regions, ...(bound === undefined ? {} : { bound }) } }).answer;
        expect(of("least")?.value).toBe(Math.min(...sums));
        expect(of("most")?.value).toBe(Math.max(...sums));
        expect(of()?.untold === true).toBe(new Set(sums).size > 1);
      }
    }
  });

  test("meet a bound by an example alone, whichever it is, and by its number alone", () => {
    const scene = read({
      circles: {
        sets: [set("a", 15), set("b", 14), set("c", 13)],
        outside: { total: 20 },
        fill: { at: ["in-1-2", "in-1-3", "in-1-2-3", "in-2-3", "out"], numbers: [0, 2, 5, 6, 7] },
      },
      goal: { regions: ["in-1-2-3"], bound: "least" },
    });
    const met = (filled: Record<string, number>) => cards.meets(scene, { chosen: [], filled });
    expect(scene.answer?.value).toBe(2);
    expect(met({ "in-1-2-3": 2 })).toBe(true);
    const example = { "in-1-2": 7, "in-1-3": 6, "in-1-2-3": 2, "in-2-3": 5 };
    expect(met(example)).toBe(true);
    expect(met({ ...example, out: 0 })).toBe(true);
    expect(met({ ...example, out: 2 })).toBe(false);
    expect(met({ ...example, "in-1-2": 5 })).toBe(false);
    expect(met({ ...example, "in-1-2-3": 5 })).toBe(false);
  });

  test("tell the count where telling each part besides would pass the limit of work", () => {
    const scene = read({
      circles: {
        sets: [set("a", 103), set("b", 127), set("c", 65)],
        outside: { label: "x" },
        regions: { "in-2-3": 0, "in-3": 20 },
      },
      goal: { regions: ["in-1-3", "in-1-2-3", "in-2-3", "in-3"] },
    });
    expect(scene.answer?.value).toBe(65);
    expect(scene.answer?.witness).toMatchObject({ regions: { "in-3": 20, "in-1": null } });
  });

  test("bound a count, by the parts of a way that reaches it", () => {
    const scene = read({
      circles: {
        sets: [set("a", 4), set("b", 6), set("c", 5)],
        regions: { "in-1-2": 0, "in-2-3": 1 },
      },
      goal: { regions: ["in-1-2-3"], bound: "most" },
    });
    expect(scene.answer?.value).toBe(4);
  });

  test("break a total of parts, a circle and the box that a way does not add up to", () => {
    const way = {
      "in-1": 13,
      "in-1-2": 4,
      "in-2": 10,
      "in-1-3": 2,
      "in-2-3": 2,
      "in-3": 7,
      out: 3,
    };
    const right = { ...way, "in-1": 9, "in-1-2": 3, "in-2": 6, "in-3": 3, out: 0 };
    const scene = read({
      circles: { ...clubs.circles, outside: { total: 29 }, suppose: [way, right, { "in-1-2": 7 }] },
    });
    const [wrong, fits, part] = scene.circles?.suppose ?? [];
    expect(brokenBy(scene, wrong ?? null)).toEqual([
      { id: "circle-1", holds: 23, total: 18 },
      { id: "circle-2", holds: 20, total: 15 },
      { id: "circle-3", holds: 15, total: 11 },
      { id: "total-1", holds: 8, total: 7 },
      { id: "outside", holds: 45, total: 29 },
    ]);
    expect(brokenBy(scene, fits ?? null)).toEqual([]);
    expect(brokenBy(scene, part ?? null)).toEqual([]);
  });

  test("are met by the parts filled, and fill the third circle's total", () => {
    const scene = read({
      circles: {
        sets: [set("a", 29), set("b"), set("c", "?")],
        totals: [total(["in-1-2-3"], 6), total(both, 13), total(firstAndThird, 10)],
        fill: { at: ["circle-3", "in-1", "in-1-2-3"], numbers: [6, 12, 13] },
      },
      goal: { regions: ["in-1"] },
    });
    const play = (moves: readonly Json[]) =>
      moves.reduce<State>((state, move) => {
        const played = cards.play(scene, state, move as Move, { version: 0, seed: "0" });
        if (!played.ok) throw new Error(played.reason);
        return played.state;
      }, cards.start(scene));
    const fill = (at: string, number: number) => ({ fill: { at, number } });
    expect(cards.meets(scene, play([fill("in-1-2-3", 6), fill("in-1", 12)]))).toBe(true);
    expect(cards.meets(scene, play([fill("in-1", 13)]))).toBe(false);
    expect(play([fill("circle-3", 12)])).toEqual({ chosen: [], filled: { "circle-3": 12 } });
  });

  test("name in a goal only parts they have", () => {
    const sets = [set("a", 3), set("b", 4)];
    expect(errorsOf({ circles: { sets }, goal: { regions: ["in-1-3", "out"] } })).toEqual([
      { path: "/goal/regions", message: "a part of three circles" },
      { path: "/goal/regions", message: "a part outside only in a box round them" },
    ]);
  });
});

describe("two circles", () => {
  const given = { sets: [set("a", 640), set("b", 520)], outside: { total: 1000 } };

  test("to 1000 tell the middle, and bound it", () => {
    const told = { circles: { ...given, regions: { out: 130 } }, goal: { regions: ["in-1-2"] } };
    expect(read(told).answer?.value).toBe(290);
    const fewest = read({ circles: given, goal: { regions: ["in-1-2"], bound: "least" } });
    expect(fewest.answer?.value).toBe(160);
  });

  test("with a total of the two own parts tell the middle", () => {
    const scene = read({
      circles: {
        sets: [set("a", 24), set("b", 26)],
        totals: [total(["in-1", "in-2"], 30, "just one")],
      },
      goal: { regions: ["in-1-2"] },
    });
    expect(scene.answer?.value).toBe(10);
  });

  test("keep the IDs of a third circle and of a total for a scene that has them", () => {
    const scene = (circles: object) => ({
      groups: [{ id: "in-3", cards: [{ id: "total-1", picture: "apple", signs: { s: "yes" } }] }],
      signs: [
        {
          id: "s",
          label: "s",
          values: [
            { id: "yes", label: "yes" },
            { id: "no", label: "no" },
          ],
        },
      ],
      options: [{ id: "circle-3", label: "5" }],
      circles,
    });
    expect(errorsOf(scene({ sets: [set("a"), set("b")] }))).toEqual([]);
    const kept = "an ID the circles keep for their parts";
    expect(
      errorsOf(scene({ sets: [set("a"), set("b"), set("c")], totals: [total(both, 3)] })),
    ).toEqual([
      { path: "/groups/0/id", message: kept },
      { path: "/groups/0/cards/0/id", message: kept },
      { path: "/options/0/id", message: kept },
    ]);
  });
});

describe("the parts of three circles", () => {
  const scene = read({
    circles: {
      sets: [set("a"), set("b"), set("c")],
      totals: [total(both, 3), total(two, 5), total(["in-1-2-3"], "?")],
    },
  });
  const ids = (hidden: readonly string[]) => parts(scene, hidden).map((p) => p.id);

  test("are the circles, the parts and the totals, a total hidden by its ID", () => {
    expect(ids([])).toEqual([
      "circle-1",
      "circle-2",
      "circle-3",
      ...inside,
      "total-1",
      "total-2",
      "total-3",
    ]);
    expect(ids(["total-2"])).not.toContain("total-2");
    expect(ids(["total-2"])).toContain("total-3");
    expect(hiddenTotals(scene, ["total-1", "total-2", "total-3"]).whole).toBe(true);
    expect(hiddenTotals({ circles: null }, ["total-1"]).whole).toBe(false);
  });

  test("keep a total's parts in the panel's order, and refuse the same parts twice", () => {
    const totals = [total(["in-1-2-3", "in-1-2"], 3)];
    const circles = { sets: [set("a"), set("b"), set("c")], totals };
    expect(read({ circles }).circles?.totals[0]?.regions).toEqual(both);
    expect(errorsOf({ circles: { ...circles, totals: [...totals, total(both, 4)] } })).toEqual([
      { path: "/circles/totals/1/regions", message: "these parts are given twice" },
    ]);
  });
});

describe("work past its limit", () => {
  const scene = {
    circles: { sets: [set("a", 9), set("b", 8), set("c", 7)], outside: { total: 12 } },
    goal: { regions: ["in-1-2-3"], bound: "most" },
  };

  test("is refused, never cut short, and no other failure is taken for it", () => {
    vi.mocked(boundOf).mockImplementationOnce(() => {
      throw new PastLimit();
    });
    expect(errorsOf(scene)).toEqual([
      { path: "/goal", message: "a goal of parts past the limit of work" },
    ]);
    vi.mocked(boundOf).mockImplementationOnce(() => {
      throw new RangeError("not whole");
    });
    expect(() => cards.read(scene)).toThrow("not whole");
    expect(read(scene).answer?.value).toBe(7);
  });
});

describe("those outside the circles", () => {
  const sets = [set("swim", 39), set("skate", 37), set("cycle", 34)];
  const circles = {
    sets,
    outside: { total: 45 },
    fill: { at: ["in-1-2-3"], numbers: [20, 25] },
    suppose: [{ "in-1-2": 11 }],
    miss: { label: "cannot" },
  };
  const all = { misses: ["circle-1", "circle-2", "circle-3"] };
  const middle = { regions: ["in-1-2-3"], bound: "least" };
  const played = (scene: Scene, state: State, move: Json) =>
    cards.play(scene, state, move as Move, { version: 0, seed: "0" });
  const written = (scene: Scene, ...ns: readonly number[]) =>
    ns.reduce<State>((state, n) => {
      const next = played(scene, state, { miss: `circle-${n}` });
      if (!next.ok) throw new Error(next.reason);
      return next.state;
    }, cards.start(scene));

  test("are written by a tap on a circle's name, in the circles' order, and stay", () => {
    const scene = read({ circles, goal: all });
    expect(scene.answer).toMatchObject({
      value: 25,
      witness: { misses: { "circle-1": 6, "circle-2": 8, "circle-3": 11 } },
    });
    expect(written(scene, 3, 1, 1)).toEqual({ chosen: [], missed: ["circle-1", "circle-3"] });
    expect(cards.meets(scene, written(scene, 3, 1))).toBe(false);
    expect(cards.meets(scene, written(scene, 3, 1, 2))).toBe(true);
  });

  test("keep what is filled and supposed, before the ways in the state", () => {
    const scene = read({ circles, goal: middle });
    const state = {
      chosen: [],
      filled: { "in-1-2-3": 20 },
      supposed: { "in-1-2": 11 },
    } as unknown as State;
    const next = played(scene, state, { miss: "circle-2" });
    expect(next.ok && Object.keys(next.state)).toEqual(["chosen", "filled", "missed", "supposed"]);
    expect(next.ok && cards.meets(scene, next.state)).toBe(true);
  });

  test("are in the graph of a goal that reads them, and set back where none does", () => {
    const asks = read({ circles, goal: all });
    const taps = ["circle-1", "circle-2", "circle-3"].map((miss) => ({ miss }));
    expect(cards.moves(asks, cards.start(asks))).toEqual(taps);
    const graph = stateGraph(cards, { circles, goal: all }, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(8);
    const filled = { ...written(asks, 1), filled: { "in-1-2-3": 20 } };
    expect(graph.ok && graph.graph.at(filled)?.state).toEqual(written(asks, 1));

    const fills = stateGraph(cards, { circles, goal: middle }, "0");
    expect(fills.ok && fills.graph.nodes.length).toBe(6);
    expect(fills.ok && fills.graph.at(filled)?.state).toEqual({
      chosen: [],
      filled: { "in-1-2-3": 20 },
    });
    const other = read({ circles, goal: middle });
    const start = cards.start(other);
    expect(cards.graphState?.(other, start)).toBe(start);
    expect(cards.graphState?.(asks, start)).toBe(start);
  });

  test("refuse what is no circle to tap, and drop one a state from outside names", () => {
    const scene = read({ circles, goal: all });
    const refused = (given: Scene, move: Json) => {
      const next = played(given, cards.start(given), move);
      return next.ok ? "" : next.reason;
    };
    expect(refused(scene, { miss: 1 })).toBe("not-a-move");
    expect(refused(scene, { miss: "in-1" })).toBe("no-part");
    const pair = read({
      circles: { sets: sets.slice(0, 2), outside: { total: 45 }, miss: { label: "not" } },
    });
    expect(refused(pair, { miss: "circle-3" })).toBe("no-part");
    const untapped = read({ circles: { sets, outside: { total: 45 } } });
    expect(refused(untapped, { miss: "circle-1" })).toBe("not-missable");
    const odd = { chosen: [], missed: ["circle-2", "circle-9", "circle-2"] } as unknown as State;
    expect(played(scene, odd, { miss: "circle-1" })).toMatchObject({
      state: { missed: ["circle-1", "circle-2"] },
    });
  });

  test("give each circle its part, and keep its ID", () => {
    const ids = parts(read({ circles })).map((p) => p.id);
    expect(ids.slice(ids.indexOf("out"))).toEqual([
      "out",
      "miss-1",
      "miss-2",
      "miss-3",
      "box",
      "number-20",
      "number-25",
    ]);
  });
});
