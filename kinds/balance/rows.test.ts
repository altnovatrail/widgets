import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { balance } from "./index.ts";
import type { Scene } from "./kind.ts";
import { isWeighed, measureOf, startOf, type Weighed, weigh, weighsFrom } from "./level.ts";
import { maxNumber } from "./scene.ts";
import { maxWeight, problemOf, topOf } from "./weights.ts";

const shape = (name: string, color: string) => ({ shape: name, color });
const one = (thing: string, count = 1) => ({ thing, count });
const n = (number: number) => ({ number });
const moves = ["off", "swap", "share"];

const read = (input: unknown): Scene => {
  const r = balance.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = balance.read(input);
  return r.ok ? [] : r.errors;
};

// Rows of a circle and a square, as the scene gives them, asked the circle's number.
const rows = (...balances: readonly unknown[]) => ({
  things: { circle: shape("circle", "red"), square: shape("square", "blue") },
  balances,
  moves,
  goal: { weight: [{ thing: "circle" }] },
});
const level = (left: unknown[], right: unknown[]) => ({ left, right, tilt: "level" });

// The rows read with no goal, then asked the circle's number, whether the rows tell it or not.
const asked = (...balances: readonly unknown[]): Scene => {
  const { goal: _, ...look } = rows(...balances);
  return { ...read(look), goal: { weight: [one("circle")], numbers: [] } };
};

describe("numbers on the pans", () => {
  test("weigh as their sum, after the pan's things, and a pan of numbers alone is a pan", () => {
    const scene = read(rows(level([n(2), n(5)], [one("circle")]), level([one("square")], [n(3)])));
    expect(startOf(scene)).toEqual({
      balances: [
        { left: [n(7)], right: [one("circle")] },
        { left: [one("square")], right: [n(3)] },
      ],
      asked: [one("circle")],
    });
  });

  test("lie only on the balances of a scene of moves and beside the things a number asks", () => {
    const { moves: _, ...tap } = rows(level([one("circle"), n(2)], [n(9)]));
    expect(
      errorsOf({ ...tap, options: ["circle", "square"], goal: { which: "heaviest" } }),
    ).toEqual([
      {
        path: "/balances/0/left/1",
        message: "a thing: a number lies only on a balance of moves or beside a box",
      },
      {
        path: "/balances/0/right/0",
        message: "a thing: a number lies only on a balance of moves or beside a box",
      },
    ]);
    expect(errorsOf(tap)).toEqual([
      {
        path: "/balances/0/left/1",
        message: "a thing: a number lies only on a balance of moves or beside a box",
      },
      {
        path: "/balances/0/right/0",
        message: "a thing: a number lies only on a balance of moves or beside a box",
      },
      {
        path: "",
        message: 'the member "moves" or "box" is missing: they reach a count or a number',
      },
    ]);
    const asked = { ...rows(level([one("circle"), n(2)], [n(9)])), goal: { weight: [n(2)] } };
    expect(errorsOf(asked)).toEqual([
      { path: "/goal/weight", message: "a thing at least: numbers alone ask nothing" },
    ]);
    const past = { path: "/goal", message: "things asked that come to 1 to 99" };
    // The circle is 7: 7 and 93 are 100, and three circles of 40 are 120, past what a pan holds.
    expect(errorsOf({ ...asked, goal: { weight: [one("circle"), n(93)] } })).toEqual([past]);
    expect(errorsOf({ ...asked, goal: { weight: [one("circle"), n(92)] } })).toEqual([]);
    const forty = rows(level([one("circle")], [n(40)]));
    expect(errorsOf({ ...forty, goal: { weight: [one("circle", 3)] } })).toEqual([past]);
    const beside = { ...asked, goal: { weight: [one("circle"), n(50), n(50)] } };
    expect(errorsOf(beside)).toEqual([
      { path: "/goal/weight", message: "numbers that come to at most 99 on a pan" },
    ]);
    const counted = { ...asked, goal: { count: "circle", as: [n(2)] } };
    expect(errorsOf(counted)).toEqual([
      { path: "/goal/as/0", message: "a thing: the things asked hold no number" },
    ]);
    expect(errorsOf({ ...asked, goal: { weight: 1 } })).toEqual([
      { path: "/goal/weight", message: "an array of 1 to 4 items" },
    ]);
  });

  test("hang as the things and numbers of each pan do, level or tipped", () => {
    const tipped = (tilt: string) =>
      rows({ left: [one("circle"), n(5)], right: [one("circle"), n(2)], tilt });
    // Left lower, the rows fit, but they tell the circle no one number.
    expect(errorsOf(tipped("left"))).toEqual([
      { path: "/goal", message: "things asked that the balances give one number" },
    ]);
    expect(errorsOf(tipped("right"))[0]?.path).toBe("/balances");
    expect(errorsOf(tipped("level"))[0]?.path).toBe("/balances");
    expect(problemOf(asked({ left: [n(9)], right: [n(2)], tilt: "left" }))).toEqual({
      domains: [
        Array.from({ length: maxNumber }, (_, i) => i + 1),
        Array.from({ length: maxNumber }, (_, i) => i + 1),
      ],
      constraints: [],
    });
    const lower = asked({ left: [one("circle"), n(3)], right: [n(9)], tilt: "right" });
    expect(problemOf(lower)?.constraints).toEqual([
      { kind: "linear", terms: [{ variable: 0, factor: 1 }], relation: "less", total: 6 },
    ]);
  });

  test("let a thing weigh up to 99 where numbers lie, past any number of a chain of rows", () => {
    const { moves: _, goal: __, ...look } = rows(level([one("circle")], [one("square")]));
    expect(topOf(read(look))).toBe(maxWeight);
    // Twenty of a thing on a pan raise the top to twenty, so a melon of twenty pears fits.
    const { moves: ___, goal: ____, ...many } = rows(level([one("circle")], [one("square", 20)]));
    expect(topOf(read(many))).toBe(20);
    const heavy = read(rows(level([one("circle")], [n(40), n(55)])));
    expect(topOf(heavy)).toBe(maxNumber);
    expect(balance.asks?.(heavy).key).toBe("measures");
    // A circle of two squares, a square and 3 of 10: the circle is 14, past every number.
    const chain = rows(
      level([one("circle")], [one("square", 2)]),
      level([one("square"), n(3)], [n(10)]),
    );
    expect(proofJson(prove(balance, chain, "0"))).toMatchObject({ key: [14], asks: "measures" });
    // A circle of a square and 11 leaves the circle open, whatever weights below 99 can show.
    expect(errorsOf(rows(level([one("circle")], [one("square"), n(11)])))).toEqual([
      { path: "/goal", message: "things asked that the balances give one number" },
    ]);
  });
});

describe("the moves on numbers", () => {
  const scene = read(rows(level([one("circle"), n(2)], [n(9)]), level([one("square")], [n(3)])));
  const start = startOf(scene);

  test("list the smaller pan's numbers off both pans, and a share of numbers too", () => {
    expect(weighsFrom(scene, start)).toEqual([{ off: 2, balance: 1 }]);
    const share = read(rows(level([one("circle", 2)], [n(4), n(2)])));
    expect(weighsFrom(share, startOf(share))).toEqual([{ share: 2, balance: 1 }]);
    expect(weigh(share, startOf(share), { share: 4, balance: 1 })).toEqual({
      ok: false,
      reason: "not-level",
    });
  });

  test('put a thing by a row with numbers, on a balance or the "?", its numbers added', () => {
    const both = read(
      rows(level([one("circle")], [one("square"), n(5)]), level([one("square")], [n(3)])),
    );
    const put = weigh(both, startOf(both), { swap: "square", balance: 1, by: 2 });
    expect(put).toEqual({
      ok: true,
      state: {
        balances: [
          { left: [one("circle")], right: [n(8)] },
          { left: [one("square")], right: [n(3)] },
        ],
        asked: [one("circle")],
      },
    });
    const state = (put as { state: Weighed }).state;
    expect(measureOf(both, state)).toBe(8);
    const asked = weigh(both, state, { swap: "circle", balance: "?", by: 1 });
    expect(asked).toEqual({ ok: true, state: { ...state, asked: [n(8)] } });
    expect(measureOf(both, (asked as { state: Weighed }).state)).toBe(8);
  });

  test("measure the number on either pan of a level balance, and none on a tipped one", () => {
    const left = read(rows(level([n(7)], [one("circle")])));
    expect(measureOf(left, startOf(left))).toBe(7);
    const tipped = asked({ left: [n(7)], right: [one("circle")], tilt: "left" });
    expect(measureOf(tipped, startOf(tipped))).toBeUndefined();
    const two = read(
      rows(level([one("circle"), one("square")], [n(7)]), level([one("square")], [n(3)])),
    );
    expect(measureOf(two, startOf(two))).toBeUndefined();
  });

  test('ask a number beside a shape on the "?", and measure a row that holds both', () => {
    const goal = { weight: [one("circle"), n(5)] };
    const plus = read({
      ...rows(level([one("circle"), n(5)], [n(12)]), level([one("circle")], [one("square")])),
      goal,
    });
    const start = startOf(plus);
    expect(start.asked).toEqual([one("circle"), n(5)]);
    // The first row holds the circle and 5, the "?" itself, against 12.
    expect(measureOf(plus, start)).toBe(12);
    const square = weigh(plus, start, { swap: "circle", balance: "?", by: 2 });
    expect(square).toEqual({ ok: true, state: { ...start, asked: [one("square"), n(5)] } });
    expect(measureOf(plus, (square as { state: Weighed }).state)).toBe(12);
    // A pan of the circle and another number, or the circle alone, is not the "?".
    const other = read({ ...rows(level([one("circle"), n(4)], [n(12)])), goal });
    expect(measureOf(other, startOf(other))).toBeUndefined();
    const alone = read({ ...rows(level([one("circle")], [n(7)])), goal });
    expect(measureOf(alone, startOf(alone))).toBeUndefined();
    const key = proofJson(prove(balance, { ...rows(level([one("circle")], [n(7)])), goal }, "0"));
    expect(key).toMatchObject({
      key: [12],
      witness: { path: [{ swap: "circle", balance: "?", by: 1 }] },
    });
  });

  test("take a state's numbers only as one sum from 1 to 99, after the things", () => {
    const pans = (left: unknown[]) => ({
      balances: [{ left, right: [n(9)] }, start.balances[1]],
      asked: [one("circle")],
    });
    expect(isWeighed(scene, pans([one("circle"), n(2)]))).toBe(true);
    expect(isWeighed(scene, pans([n(2)]))).toBe(true);
    for (const left of [
      [n(2), one("circle")],
      [one("circle"), n(2), n(3)],
      [one("circle"), n(0)],
      [one("circle"), n(100)],
      [one("circle"), { number: 2, more: 1 }],
      [],
    ]) {
      expect(isWeighed(scene, pans(left)), JSON.stringify(left)).toBe(false);
    }
  });
});
