import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { balance, limit } from "./index.ts";
import type { Scene } from "./kind.ts";
import { isWeighed, measureOf, startOf, type Weighed, weigh, weighsFrom } from "./level.ts";
import { oddOf } from "./odd.ts";

const pic = (picture: string) => ({ picture });
const one = (thing: string, count = 1) => ({ thing, count });

const read = (input: unknown): Scene => {
  const r = balance.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const teapot = {
  things: { teapot: pic("teapot"), cup: pic("cup"), spoon: pic("spoon") },
  balances: [
    { left: [{ thing: "teapot" }], right: [{ thing: "cup", count: 2 }], tilt: "level" },
    { left: [{ thing: "teapot" }], right: [{ thing: "spoon", count: 6 }], tilt: "level" },
  ],
  moves: ["share", "swap", "off"],
  goal: { count: "spoon", as: [{ thing: "cup" }] },
};

describe("the moves on balances", () => {
  const scene = read(teapot);
  const start = startOf(scene);

  test('lay the balances as given, each pan by the IDs of its things, however the scene names them, and the "?"', () => {
    expect(scene.moves).toEqual(["off", "swap", "share"]);
    const balances = [
      {
        left: [{ thing: "spoon", count: 2 }, { thing: "cup" }],
        right: [{ thing: "teapot" }],
        tilt: "level",
      },
    ];
    const mixed = read({ ...teapot, balances });
    expect(startOf(mixed)).toEqual({
      balances: [{ left: [one("cup"), one("spoon", 2)], right: [one("teapot")] }],
      asked: [one("cup")],
    });
    // The same scene with its things named in another order posts the same state.
    const { cup, spoon, teapot: pot } = teapot.things;
    const things = { spoon, teapot: pot, cup };
    expect(startOf(read({ ...teapot, things, balances }))).toEqual(startOf(mixed));
    const { goal: _, ...look } = teapot;
    expect(startOf(read(look))).toEqual({ balances: start.balances });
  });

  test("list each thing off both pans, each swap by the balance that weighs it, each share", () => {
    expect(weighsFrom(scene, start)).toEqual([
      { swap: "teapot", balance: 2, by: 1 },
      { swap: "teapot", balance: 1, by: 2 },
    ]);
    const swapped = weigh(scene, start, { swap: "teapot", balance: 2, by: 1 });
    expect(swapped).toEqual({
      ok: true,
      state: {
        balances: [
          { left: [one("teapot")], right: [one("cup", 2)] },
          { left: [one("cup", 2)], right: [one("spoon", 6)] },
        ],
        asked: [one("cup")],
      },
    });
    const state = (swapped as { state: Weighed }).state;
    expect(weighsFrom(scene, state)).toEqual([{ share: 2, balance: 2 }]);
    const both = { ...state, balances: [{ left: [one("cup", 2)], right: [one("cup", 4)] }] };
    expect(weighsFrom(scene, { ...both, balances: [...both.balances, state.balances[1]] })).toEqual(
      [
        { off: "cup", balance: 1 },
        { share: 2, balance: 1 },
        { share: 2, balance: 2 },
      ],
    );
  });

  test("keep a tipped balance as it tips, and count only on a level one", () => {
    const tipped = read({
      ...teapot,
      balances: [
        { left: [{ thing: "cup", count: 4 }], right: [{ thing: "spoon", count: 2 }], tilt: "left" },
        {
          left: [{ thing: "cup" }],
          right: [{ thing: "spoon" }, { thing: "teapot" }],
          tilt: "right",
        },
      ],
    });
    const shared = weigh(tipped, startOf(tipped), { share: 2, balance: 1 });
    expect(shared.ok && shared.state.balances[0]).toEqual({
      left: [one("cup", 2)],
      right: [one("spoon")],
    });
    expect(
      measureOf(tipped, {
        balances: [
          { left: [one("cup")], right: [one("spoon", 3)] },
          startOf(tipped).balances[1] as never,
        ],
        asked: [one("cup")],
      }),
    ).toBeUndefined();
    expect(weigh(tipped, startOf(tipped), { swap: "cup", balance: 2, by: 1 })).toEqual({
      ok: false,
      reason: "not-level",
    });
  });

  test('count on the "?", or on a level balance with the things asked on either pan', () => {
    const asked = [one("cup")];
    const right = {
      balances: [{ left: [one("spoon", 3)], right: [one("cup")] }, start.balances[1]],
      asked,
    };
    expect(measureOf(scene, right as Weighed)).toBe(3);
    const left = {
      balances: [{ left: [one("cup")], right: [one("spoon", 3)] }, start.balances[1]],
      asked,
    };
    expect(measureOf(scene, left as Weighed)).toBe(3);
    expect(measureOf(scene, { ...start, asked: [one("spoon", 3)] })).toBe(3);
    expect(measureOf(scene, start)).toBeUndefined();
    const { goal: _, ...look } = teapot;
    expect(measureOf(read(look), startOf(read(look)))).toBeUndefined();
  });

  test("take no move from a state that is no balances of the scene, and meet no goal there", () => {
    const pans = start.balances;
    const bad: unknown[] = [
      null,
      { balances: pans },
      { balances: pans.slice(1), asked: [one("cup")] },
      {
        balances: [pans[0], { left: [one("spoon"), one("cup")], right: [one("teapot")] }],
        asked: [one("cup")],
      },
      { balances: [pans[0], { left: [], right: [one("teapot")] }], asked: [one("cup")] },
      { balances: pans, asked: [] },
      { balances: pans, asked: [one("cup")], more: 1 },
      { balances: [pans[0], { left: [one("bell")], right: [] }], asked: [one("cup")] },
      { balances: [pans[0], { left: [one("cup", 10)], right: [] }], asked: [one("cup")] },
      { balances: [pans[0], { left: [one("cup"), one("cup")], right: [] }], asked: [one("cup")] },
      { balances: [pans[0], { left: [{ thing: "cup" }], right: [] }], asked: [one("cup")] },
      { balances: [pans[0], { left: [], right: [], tilt: "level" }], asked: [one("cup")] },
      {
        balances: pans,
        asked: [one("spoon"), one("cup"), one("teapot"), one("spoon", 2), one("cup", 2)],
      },
    ];
    for (const state of bad) {
      expect(isWeighed(scene, state), JSON.stringify(state)).toBe(false);
      expect(weigh(scene, state, { share: 2, balance: 1 })).toEqual({
        ok: false,
        reason: "not-a-state",
      });
      expect(weighsFrom(scene, state)).toEqual([]);
      expect(measureOf(scene, state)).toBeUndefined();
      expect(balance.meets(scene, state as Weighed)).toBe(false);
    }
    expect(isWeighed(scene, start)).toBe(true);
  });

  test("refuse a share by more than twenty as no move, and a count past the weights of the kind", () => {
    expect(weigh(scene, start, { share: 21, balance: 1 })).toEqual({
      ok: false,
      reason: "not-a-move",
    });
    const grapes = {
      things: { melon: pic("melon"), apple: pic("apple"), grape: pic("pear") },
      balances: [
        { left: [{ thing: "melon" }], right: [{ thing: "apple", count: 9 }], tilt: "level" },
        { left: [{ thing: "apple" }], right: [{ thing: "grape", count: 2 }], tilt: "level" },
      ],
      moves: ["swap"],
      goal: { count: "apple", as: [{ thing: "melon" }] },
    };
    expect(balance.read(grapes)).toEqual({
      ok: false,
      errors: [{ path: "/balances", message: "balances that some weights from 1 to 12 fit" }],
    });
  });

  test("refuse a swap past a pan's four things", () => {
    const four = read({
      things: {
        a: pic("cup"),
        b: pic("spoon"),
        c: pic("teapot"),
        d: pic("pear"),
        e: pic("apple"),
        f: pic("egg"),
      },
      balances: [
        {
          left: [{ thing: "a" }, { thing: "b" }, { thing: "c" }, { thing: "d" }],
          right: [{ thing: "f", count: 5 }],
          tilt: "level",
        },
        { left: [{ thing: "a" }], right: [{ thing: "e" }, { thing: "f" }], tilt: "level" },
      ],
      moves: ["swap"],
    });
    expect(weigh(four, startOf(four), { swap: "a", balance: 1, by: 2 })).toEqual({
      ok: false,
      reason: "too-many",
    });
  });

  test("prove the fewest moves to a count, the first of the ways in the kind's order", () => {
    expect(proofJson(prove(balance, teapot, "0"))).toMatchObject({
      key: [3],
      asks: "measures",
      witness: {
        path: [
          { swap: "teapot", balance: 2, by: 1 },
          { share: 2, balance: 2 },
        ],
      },
    });
  });
});

describe("the ball apart", () => {
  const balls = (ids: readonly string[]) =>
    Object.fromEntries(ids.map((id) => [id, { bead: "red" }]));

  test("is on the lower pan where heavier, the higher where lighter, off a level balance", () => {
    const scene = read({
      things: balls(["a", "b", "c", "d"]),
      balances: [{ left: [{ thing: "a" }], right: [{ thing: "b" }], tilt: "left" }],
    });
    expect(oddOf(scene, "heavier")).toEqual({
      steps: [{ balance: 1, lost: ["b", "c", "d"], left: ["a"] }],
      told: "a",
    });
    expect(oddOf(scene, "lighter")).toEqual({
      steps: [{ balance: 1, lost: ["a", "c", "d"], left: ["b"] }],
      told: "b",
    });
  });

  test("refuses balls twice on a balance, or so many of one", () => {
    const things = balls(["a", "b", "c"]);
    const twice = read({
      things,
      balances: [
        {
          left: [{ thing: "a" }, { thing: "b" }],
          right: [{ thing: "a" }, { thing: "c" }],
          tilt: "right",
        },
      ],
    });
    expect(oddOf(twice, "heavier")).toMatchObject({ path: "/balances" });
    const many = read({
      things,
      balances: [
        { left: [{ thing: "a", count: 2 }], right: [{ thing: "b", count: 2 }], tilt: "left" },
      ],
    });
    expect(oddOf(many, "heavier")).toMatchObject({ path: "/balances" });
  });
});

describe("pans of grade 2", () => {
  const one = (thing: string, count = 1) => ({ thing, count });
  const beads = (ids: readonly string[]) =>
    Object.fromEntries(ids.map((id) => [id, { bead: "red" }]));
  const alike = (ids: readonly string[], count: number) => ({
    left: ids.map((id) => one(id, count)),
    right: ids.map((id) => one(id, count)),
    tilt: "level",
  });
  const moves = ["off", "swap", "share"];
  const sizeOf = (scene: unknown) => {
    const g = stateGraph(balance, scene, "0");
    return g.ok ? g.graph.nodes.length : g;
  };

  test("hold twenty of a thing, and the graphs of the course keep within the limits", () => {
    // Two things of twenty on both pans, taken off one at a time: 21 × 21 states but the empty.
    expect(sizeOf({ things: beads(["a", "b"]), balances: [alike(["a", "b"], 20)], moves })).toBe(
      21 * 21 - 1,
    );
    // Three of twenty pass the limit of states.
    expect(
      sizeOf({ things: beads(["a", "b", "c"]), balances: [alike(["a", "b", "c"], 20)], moves }),
    ).toMatchObject({ ok: false, undecided: "limit", passes: "states" });
    // Two pineapples against twenty strawberries, shared by two.
    const shared = {
      things: { pineapple: pic("pineapple"), strawberry: pic("strawberry") },
      balances: [{ left: [one("pineapple", 2)], right: [one("strawberry", 20)], tilt: "level" }],
      moves,
    };
    expect(sizeOf(shared)).toBe(2);
    expect(sizeOf(shared)).toBeLessThan(limit);
  });
});
