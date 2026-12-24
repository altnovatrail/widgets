// The dial by an hour and by five minutes at once: a clock whose two hops are counted apart, how far
// it goes by each, the goals it meets by the whole hours of a count and the fives past them, a clock
// supposed turned with the hour kept that its hours brought it to, its parts, and the most states it
// makes.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { five, hourButtonPart, hourMinutes, maxTurn } from "./dial.ts";
import { cycle, limit, workLimit } from "./index.ts";
import {
  type DialScene,
  hopsOf,
  hoursOf,
  type Move,
  onPage,
  onWheel,
  type State,
  supposedOf,
} from "./kind.ts";
import { parts } from "./parts.ts";
import { bothFives, bothHours } from "./scene.ts";
import { cycleSchema, schemaId, version } from "./schema.ts";

const read = (input: unknown): DialScene => {
  const r = cycle.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  if (onWheel(r.scene) || onPage(r.scene)) throw new Error("no dial, where these tests read one");
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = cycle.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: DialScene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = cycle.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const refusal = (scene: DialScene, state: State, move: unknown) => {
  const played = cycle.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};

const hour = (by: number): Move => ({ hop: { clock: "A", by, minutes: hourMinutes } });
const fives = (by: number): Move => ({ hop: { clock: "A", by, minutes: five } });
const kept = (by: number): Move => ({ suppose: { clock: "A", by, hour: "kept" } });
const turnedBy = (hours: number, hops: number) => ({ A: { "60": hours, "5": hops } });

// Clock A, which turns by both hops, with a goal and what else its hop and the scene give.
const both = (time: string, goal?: object, more: object = {}, operations: object = {}) => ({
  dial: { face: "numbers", clocks: [{ id: "A", time }], rows: [["A"]] },
  operations: { hop: { clocks: ["A"], minutes: [60, 5], ...more }, ...operations },
  ...(goal === undefined ? {} : { goal }),
});
const earlier = (minutes: number) => ({ earlier: { from: "A", minutes: [minutes] } });
const later = (minutes: number) => ({ later: { from: "A", minutes: [minutes] } });

describe("a clock that turns by both hops", () => {
  test("counts the hours and the fives apart, five hours and an hour of fives either way", () => {
    const scene = read(both("1:15"));
    expect(scene).toMatchObject({ hop: five, reach: bothFives, hours: bothHours });
    const start = cycle.start(scene);
    expect(start).toEqual({ hops: turnedBy(0, 0) });
    const back = play(scene, start, hour(-2), fives(-3));
    expect(back).toEqual({ hops: turnedBy(-2, -3) });
    expect([hoursOf(scene, back, "A"), hopsOf(scene, back, "A")]).toEqual([-2, -3]);
    // The order of the taps makes no other state.
    expect(play(scene, start, fives(-3), hour(-1), hour(-1))).toEqual(back);
    expect(refusal(scene, start, hour(6))).toBe("too-far");
    expect(refusal(scene, back, hour(-4))).toBe("too-far");
    expect(refusal(scene, start, fives(13))).toBe("too-far");
    expect(refusal(scene, back, fives(-10))).toBe("too-far");
    expect(play(scene, back, hour(7), fives(15))).toEqual({ hops: turnedBy(5, 12) });
  });

  test("takes the hop its move names, and no other form of one", () => {
    const scene = read(both("1:15"));
    const start = cycle.start(scene);
    for (const value of [
      { clock: "A", by: 1 },
      { clock: "A", by: 1, minutes: 30 },
      { clock: "A", by: 1, minutes: "60" },
      { clock: "A", by: 0, minutes: 60 },
      { clock: "A", by: 13, minutes: 60 },
      { clock: "A", by: 145, minutes: 5 },
      { clock: "A", by: 1, minutes: 5, more: 1 },
    ]) {
      expect(refusal(scene, start, { hop: value }), JSON.stringify(value)).toBe("not-a-move");
    }
    // A clock of one hop says no minutes, whichever they are.
    for (const minutes of [undefined, 5]) {
      const operations = { hop: { clocks: ["A"], ...(minutes === undefined ? {} : { minutes }) } };
      const single = read({ ...both("1:15"), operations });
      expect(single).toMatchObject({ hours: null, byHours: 0 });
      expect(refusal(single, cycle.start(single), hour(1))).toBe("not-a-move");
      expect(hoursOf(single, { hops: { A: 1 } }, "A")).toBe(0);
    }
  });

  test("counts as none what a state holds past its reach or in another form", () => {
    const scene = read(both("1:15"));
    for (const held of [3, null, {}, { "60": 6, "5": 13 }, { "60": 1.5, "5": "2" }]) {
      const state = { hops: { A: held } } as unknown as State;
      expect([hoursOf(scene, state, "A"), hopsOf(scene, state, "A")]).toEqual([0, 0]);
    }
    expect(hoursOf(scene, { hops: turnedBy(6, 2) }, "A")).toBe(0);
    expect(hopsOf(scene, { hops: turnedBy(6, 2) }, "A")).toBe(2);
    expect(hoursOf(scene, {} as State, "A")).toBe(0);
    expect(hoursOf(scene, { hops: turnedBy(1, 1) }, "B")).toBe(0);
  });

  test("goes as many whole hours as its scene says, its fives an hour alike", () => {
    const whole = read(both("1:15", undefined, { within: maxTurn }));
    expect(whole).toMatchObject({ hours: maxTurn, reach: bothFives });
    expect(read(both("1:15", undefined, { within: 1 })).hours).toBe(1);
    expect(errorsOf(both("1:15", undefined, { within: 0 }))).toEqual([
      { path: "/operations/hop/within", message: "a whole number from 1 to 12" },
    ]);
  });

  test("is named by the hour first and then the five, one clock at a time that shows a time by fives", () => {
    for (const minutes of [[5, 60], [60], [60, 5, 1], [60, 10], []]) {
      expect(errorsOf(both("1:15", undefined, { minutes }))).toEqual([
        {
          path: "/operations/hop/minutes",
          message: "5, from a number to the next, or [60, 5], an hour beside it",
        },
      ]);
    }
    expect(errorsOf(both("1:17"))).toHaveLength(1);
  });

  test("has a button of the hour each way before those of five minutes among its parts", () => {
    const ids = parts(read(both("1:15"))).map((part) => part.id);
    expect(ids.slice(-4)).toEqual(["A-back-hour", "A-on-hour", "A-back", "A-on"]);
    expect(hourButtonPart("A", "on")).toBe("A-on-hour");
  });
});

describe("a goal of hours and minutes", () => {
  test("is met by the whole hours of the count and the fives past them alone", () => {
    const scene = read(both("1:15", earlier(155)));
    expect(scene).toMatchObject({ time: [10, 40], by: -7, byHours: -2, each: five });
    const start = cycle.start(scene);
    const met = (...moves: Move[]) => cycle.meets(scene, play(scene, start, ...moves));
    expect(met(hour(-2), fives(-7))).toBe(true);
    // The same time by an hour more back and some on is the detour no lesson shows.
    expect(met(hour(-3), fives(5))).toBe(false);
    expect(met(hour(2), fives(7))).toBe(false);
    expect(met(hour(-2))).toBe(false);
    expect(met(fives(-7))).toBe(false);
    expect(cycle.meets(scene, start)).toBe(false);
  });

  test("of whole hours alone, or of minutes alone, leaves the other hop at its start", () => {
    const hours = read(both("1:15", earlier(120)));
    expect(hours).toMatchObject({ time: [11, 15], by: 0, byHours: -2 });
    expect(Object.is(hours.by, 0)).toBe(true);
    expect(cycle.meets(hours, play(hours, cycle.start(hours), hour(-2)))).toBe(true);
    const minutes = read(both("7:45", later(35)));
    expect(minutes).toMatchObject({ time: [8, 20], by: 7, byHours: 0 });
    expect(cycle.meets(minutes, play(minutes, cycle.start(minutes), fives(7)))).toBe(true);
    expect(cycle.meets(minutes, play(minutes, cycle.start(minutes), hour(1), fives(-5)))).toBe(
      false,
    );
  });

  test("proves the time with the hours first in its witness, and past the hours it goes is refused", () => {
    expect(proofJson(prove(cycle, both("1:15", earlier(160)), "0"))).toMatchObject({
      key: [10, 35],
      witness: { minutes: -160, hops: { "60": -2, "5": -8 } },
    });
    expect(errorsOf(both("1:15", earlier(355)))).toEqual([]);
    expect(errorsOf(both("1:15", earlier(360)))).toEqual([
      { path: "/goal/earlier", message: "5 whole hours at most, as far as its clock hops" },
    ]);
  });

  test("is as near the start as its hops, the solver's way the hours and then the fives", () => {
    const graph = stateGraph(cycle, both("1:15", earlier(155)), "0");
    if (!graph.ok) throw new Error("no graph");
    expect(graph.graph.nodes[0]?.nearest).toBe(9);
    const met = graph.graph.nodes.filter((node) => node.goal).map((node) => node.state);
    expect(met).toEqual([{ hops: turnedBy(-2, -7) }]);
    const scene = read(both("1:15"));
    expect(cycle.moves(scene, cycle.start(scene))).toEqual([
      hour(1),
      hour(-1),
      fives(1),
      fives(-1),
    ]);
  });
});

describe("a supposition on a clock that turns by both", () => {
  const scene = read(both("8:10", earlier(100), {}, { suppose: { hour: "kept" } }));
  const start = cycle.start(scene);

  test("keeps the hours it has gone and lets its fives go, and meets nothing", () => {
    const state = play(scene, start, hour(-1), fives(-3), kept(-8));
    expect(state).toEqual({
      hops: turnedBy(-1, 0),
      supposed: { clock: "A", by: -8, hour: "kept" },
    });
    expect(supposedOf(scene, state)).toEqual({ clock: "A", by: -8, hour: "kept" });
    expect(cycle.meets(scene, state)).toBe(false);
    expect(play(scene, state, fives(-8))).toEqual({ hops: turnedBy(-1, -8), supposed: null });
    expect(play(scene, state, hour(1))).toEqual({ hops: turnedBy(0, 0), supposed: null });
    expect(cycle.graphState?.(scene, state)).toEqual({ hops: turnedBy(-1, 0), supposed: null });
  });

  test("is refused where its fives pass no hour, or go past an hour of them", () => {
    expect(refusal(scene, start, kept(-2))).toBe("same-hour");
    expect(refusal(scene, start, kept(-3))).toBeNull();
    expect(refusal(scene, start, kept(-13))).toBe("too-far");
  });
});

describe("the limits", () => {
  const ids = [..."abcdefgh"].map((letter) => letter.repeat(12));
  const beside = (count: number, more: object) => ({
    dial: {
      face: "numbers",
      clocks: ids.slice(0, count + 1).map((id, i) => ({ id, time: `${i + 1}:05` })),
      rows: [ids.slice(0, Math.min(4, count + 1)), ids.slice(4, count + 1)].filter(
        (row) => row.length > 0,
      ),
    },
    operations: {
      hop: { clocks: [ids[0]], minutes: [60, 5], ...more },
      ...(count === 0 ? {} : { choose: { among: ids.slice(1, count + 1) } }),
    },
    goal: { later: { from: ids[0], minutes: [60] } },
  });

  test("hold a clock by both hops, five hours or a whole turn, beside every clock to choose", {
    timeout: 60_000,
  }, () => {
    const cases: readonly (readonly [number, object, number])[] = [
      [0, {}, 11 * 25],
      [0, { within: maxTurn }, 25 * 25],
      [7, {}, 11 * 25 * 8],
      [7, { within: maxTurn }, 25 * 25 * 8],
    ];
    for (const [count, more, states] of cases) {
      const graph = stateGraph(cycle, beside(count, more), "0");
      expect(graph.ok && graph.graph.nodes.length).toBe(states);
      expect(states).toBeLessThanOrEqual(limit);
      expect(graph.ok && graph.graph.work).toBeLessThan(workLimit);
    }
  });
});

describe("the schema", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(cycleSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });

  test("takes the two hops of a clock in their order, its moves and its states, and no other form", () => {
    expect(sceneValid(both("1:15", earlier(155)))).toBe(true);
    expect(sceneValid(both("1:15", undefined, { within: 12 }))).toBe(true);
    for (const minutes of [[5, 60], [60], [60, 5, 5], 60]) {
      expect(sceneValid(both("1:15", undefined, { minutes })), `${minutes}`).toBe(false);
    }
    for (const move of [hour(-5), fives(12), { hop: { clock: "A", by: 1 } }] as Json[]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(true);
    }
    expect(moveValid({ hop: { clock: "A", by: 1, minutes: 30 } })).toBe(false);
    expect(moveValid({ hop: { by: 1, minutes: 60 } })).toBe(false);
    expect(stateValid({ hops: turnedBy(-5, 12) })).toBe(true);
    for (const held of [{ "60": 1 }, { "60": 13, "5": 0 }, { "60": 0, "5": 13 }]) {
      expect(stateValid({ hops: { A: held } }), JSON.stringify(held)).toBe(false);
    }
  });
});
