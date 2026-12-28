// A month whose 1st a learner lays, and one supposed of another length: the days that come five
// times by the 1st's day and the length, the tap that lays the 1st, the goals of the 1st and of the
// five times, what a scene is refused for, and what the schema takes of it.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { cycle } from "./index.ts";
import { type Move, onPage, type State } from "./kind.ts";
import { mostWeeks, timesOfDay } from "./page.ts";
import { firstOf, lengthSupposed } from "./pagePlay.ts";
import type { PageScene } from "./pageScene.ts";
import { parts } from "./parts.ts";
import { cycleSchema, schemaId, version } from "./schema.ts";

const ids = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
const days = ids.map((id) => ({ id, label: id, short: id }));
const month = (length: number, more: object = {}) => ({ days, length, ...more });
const begun = (length: number, goal?: object, more: object = {}) => ({
  page: month(length, more),
  operations: { begin: {} },
  ...(goal === undefined ? {} : { goal: { first: goal } }),
});

const read = (input: unknown): PageScene => {
  const r = cycle.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  if (!onPage(r.scene)) throw new Error("no page, where these tests read one");
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = cycle.read(input);
  return r.ok ? [] : r.errors;
};
const paths = (input: object) => errorsOf(input).map((error) => error.path);

const at = { version: 0, seed: "0" };
const played = (scene: PageScene, state: unknown, move: unknown) =>
  cycle.play(scene, state as State, move as Move, at);

const proofOf = (input: unknown) => proofJson(prove(cycle, input, "0"));
const statesOf = (input: unknown): number => {
  const graph = stateGraph(cycle, input, "0");
  if (!graph.ok) throw new Error("no graph");
  return graph.graph.nodes.length;
};

/** The days a month has five times, counted date by date. */
function fives(length: number, first: number): string[] {
  const dates = Array.from({ length }, (_, i) => ids[(first + i) % 7]);
  return ids.filter((id) => dates.filter((day) => day === id).length === 5);
}

describe("the days that come five times", () => {
  test("are those of the dates past four weeks, at every length and under every day", () => {
    for (const length of [28, 29, 30, 31]) {
      for (const [i, first] of ids.entries()) {
        const five = ids.filter((day) => timesOfDay(days, length, first, day) === 5);
        expect(five, `${length} ${first}`).toEqual(fives(length, i));
        expect(five).toHaveLength(length - 28);
        if (length === 28) continue;
        const asks = { page: month(length, { first }), goal: { "five-times": {} } };
        expect(proofOf(asks)).toMatchObject({ key: [...five].sort(), asks: "parts" });
      }
    }
  });

  test("ask no page of four whole weeks", () => {
    expect(paths({ page: month(28, { first: "mon" }), goal: { "five-times": {} } })).toEqual([
      "/goal/five-times",
    ]);
  });
});

describe("the 1st a learner lays", () => {
  const key = begun(30, { five: ["mon"], four: ["sun"] });

  test("stands under no day at first, or under the page's own, and moves with a tap", () => {
    const open = read(key);
    expect(cycle.start(open)).toEqual({ first: null });
    expect(firstOf(open, { first: "noon" })).toBeNull();
    expect(cycle.meets(open, { first: null })).toBe(false);
    const laid = played(open, { first: null }, { begin: "mon" });
    expect(laid).toEqual({ ok: true, state: { first: "mon" } });
    expect(cycle.meets(open, { first: "mon" })).toBe(true);
    expect(played(open, { first: "mon" }, { begin: "mon" })).toEqual(laid);
    expect(played(open, { first: "mon" }, { begin: "sun" })).toEqual({
      ok: true,
      state: { first: "sun" },
    });
    expect(played(open, {}, { begin: "head-mon" })).toEqual({ ok: false, reason: "no-day" });
    expect(played(open, {}, { hop: { by: 1 } })).toEqual({ ok: false, reason: "op-not-in-scene" });
    const from = begun(30, { five: ["mon"], four: ["sun"] }, { first: "fri" });
    expect(cycle.start(read(from))).toEqual({ first: "fri" });
    expect([statesOf(from), statesOf(key)]).toEqual([7, 8]);
  });

  test("is asked by the days that come five times and four, which leave it one day", () => {
    const answers: readonly (readonly [number, object, string])[] = [
      [30, { five: ["mon"], four: ["sun"] }, "mon"],
      [30, { five: ["wed", "thu"] }, "wed"],
      [31, { five: ["sat", "mon"] }, "sat"],
      [29, { five: ["fri"] }, "fri"],
      [31, { four: ["mon", "tue", "wed", "thu"] }, "fri"],
    ];
    for (const [length, goal, first] of answers) {
      const input = begun(length, goal);
      expect(read(input).answer, JSON.stringify(goal)).toBe(first);
      expect(proofOf(input)).toMatchObject({ key: [first], witness: { first } });
    }
    // Two days that may be the 1st, none that may, a day in both lists, and none told.
    for (const goal of [
      { five: ["mon"] },
      { five: ["mon", "thu"] },
      { five: ["mon"], four: ["mon"] },
      {},
    ])
      expect(paths(begun(30, goal)), JSON.stringify(goal)).toEqual(["/goal/first"]);
    expect(paths(begun(30, { five: ["mon", "mon"] }))).toEqual(["/goal/first/five/1"]);
  });

  test("leaves no room for a peg, a day hidden, another goal, or the answer laid from the start", () => {
    const told = { five: ["mon"], four: ["sun"] };
    expect(paths(begun(30, told, { first: "mon" }))).toEqual(["/page/first"]);
    expect(paths(begun(30, told, { askDays: ["tue"] }))).toEqual(["/page/askDays"]);
    expect(paths(begun(30, told, { start: 3 }))).toEqual(["/page/start"]);
    const asked = (goal: object) => ({ ...begun(30, undefined, { first: "fri" }), goal });
    expect(paths(asked({ "five-times": {} }))).toEqual(["/goal/five-times"]);
    expect(paths({ page: month(30) })).toEqual(["/page"]);
    expect(paths({ page: month(30, { first: "fri" }), goal: { first: told } })).toEqual([
      "/goal/first",
    ]);
    const two = { begin: {}, hop: {} };
    expect(paths({ page: month(30, { first: "fri", start: 2 }), operations: two })).toEqual([
      "/operations",
    ]);
  });

  test("keeps the weeks of the month that takes the most, among its parts from the start", () => {
    expect([28, 29, 30, 31].map(mostWeeks)).toEqual([5, 5, 6, 6]);
    const scene = read(key);
    expect(scene.weeks).toBe(6);
    const all = parts(scene).map((part) => part.id);
    expect(all).toContain("week-6");
    expect(all).toContain("30");
    expect(all).not.toContain("on");
  });
});

describe("a month supposed of another length", () => {
  const input = {
    page: month(29, { first: "fri" }),
    operations: { suppose: {} },
    goal: { "how-many": { day: "fri" } },
  };
  const leap = read(input);

  test("is of any a month has, meets no goal and leaves the graph as it was", () => {
    expect(cycle.start(leap)).toEqual({ supposed: null });
    for (const length of [28, 29, 30, 31]) {
      const state = { supposed: length };
      expect(played(leap, { supposed: null }, { suppose: { length } })).toEqual({
        ok: true,
        state,
      });
      expect(cycle.meets(leap, state)).toBe(false);
      expect(lengthSupposed(leap, state)).toBe(length);
    }
    for (const length of [27, 32, 28.5, "28", null]) {
      expect(played(leap, {}, { suppose: { length } })).toEqual({
        ok: false,
        reason: "not-a-move",
      });
      expect(lengthSupposed(leap, { supposed: length })).toBeNull();
    }
    expect(played(leap, {}, { suppose: { by: 4, time: "11:55" } })).toEqual({
      ok: false,
      reason: "not-a-move",
    });
    expect(proofOf(input)).toMatchObject({ key: 5 });
    expect(statesOf(input)).toBe(1);
  });

  test("is supposed on no page that does not play it", () => {
    const plain = read({ page: month(29, { first: "fri" }) });
    expect(played(plain, {}, { suppose: { length: 28 } })).toEqual({
      ok: false,
      reason: "op-not-in-scene",
    });
    expect(played(plain, {}, { begin: "mon" })).toEqual({ ok: false, reason: "op-not-in-scene" });
    expect(lengthSupposed(plain, { supposed: 28 })).toBeNull();
  });
});

describe("the schema", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(cycleSchema());
  const sceneValid = ajv.compile({ $ref: schemaId(version) });
  const compiled = (name: string) => ajv.compile({ $ref: `${schemaId(version)}#/$defs/${name}` });

  test("takes the pages the kind reads, and refuses what no page is", () => {
    const told = { five: ["mon"], four: ["sun"] };
    const taken = [
      begun(30, told),
      begun(28),
      begun(30, told, { first: "fri" }),
      { page: month(29, { first: "fri" }), operations: { suppose: {} } },
      { page: month(31, { first: "fri" }), goal: { "five-times": {} } },
    ];
    for (const scene of taken) {
      expect(errorsOf(scene), JSON.stringify(scene)).toEqual([]);
      expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(true);
    }
    const first = { first: "fri" };
    const refused = [
      { page: month(30) },
      { page: month(30, first), goal: { first: told } },
      { ...begun(30, told), operations: { begin: {}, suppose: {} } },
      begun(30, told, { askDays: ["tue"] }),
      begun(30, told, { start: 3 }),
      begun(30, {}),
      { ...begun(30), goal: { "how-many": { day: "mon" } } },
      { strip: { first: 3, last: 9 }, operations: { begin: {} } },
      { strip: { first: 3, last: 9 }, goal: { "five-times": {} } },
    ];
    for (const scene of refused) {
      expect(errorsOf(scene), JSON.stringify(scene)).not.toEqual([]);
      expect(sceneValid(scene), JSON.stringify(scene)).toBe(false);
    }
  });

  test("takes the moves and the states of a page, and no others", () => {
    const move = compiled("move");
    const state = compiled("state");
    for (const m of [{ begin: "mon" }, { suppose: { length: 28 } }])
      expect(move(m), JSON.stringify(m)).toBe(true);
    for (const m of [{ begin: "peg" }, { begin: null }, { suppose: { length: 27 } }])
      expect(move(m), JSON.stringify(m)).toBe(false);
    for (const s of [{ first: null }, { first: "mon" }, { supposed: null }, { supposed: 31 }])
      expect(state(s), JSON.stringify(s)).toBe(true);
    for (const s of [{ first: 1 }, { supposed: 1000 }])
      expect(state(s), JSON.stringify(s)).toBe(false);
  });
});
