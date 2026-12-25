// Three circles, the totals of some parts together and counts to 1000: the part each card lies in,
// what the reading refuses, the counts the givens tell, bound or leave open, the totals a way
// breaks, and the parts of the panel.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { brokenBy, circlesAnswer, circlesProblem, laidIn, mostIn, partsOf } from "./circles.ts";
import { cards } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { hiddenTotals, parts } from "./parts.ts";
import { type Circles, type RegionId, regionIds, regionsOf } from "./scene.ts";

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

  test("leave a count open with two counts of it, and refuse givens at odds and past the work", () => {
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
    expect(
      errorsOf({
        circles: { sets: [set("a", 620), set("b", 480), set("c", 350)], outside: { total: 1000 } },
        goal: { regions: ["in-1-2-3"] },
      }),
    ).toEqual([{ path: "/goal", message: "a goal of parts past the limit of work" }]);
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

  test("to 100 with no total of parts are searched as they are told", () => {
    const goal = { regions: ["in-1-2"], bound: null, among: [] } as const;
    const scene = (n: number) =>
      read({ circles: { sets: [set("a", n), set("b", 7)], regions: { "in-1": 2 } } });
    expect(circlesProblem(scene(9), goal).eased).toBe(false);
    expect(circlesProblem(scene(101), goal).eased).toBe(true);
    expect(circlesProblem(read(clubs), goal).eased).toBe(true);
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
