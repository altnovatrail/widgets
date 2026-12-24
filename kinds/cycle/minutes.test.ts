// The dial by minutes: a clock that turns from a number to the next, five minutes a hop, its short
// hand moving on as the long one passes 12, the goals that count in minutes, how far such a clock
// goes, and a clock supposed turned with its hour kept.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import {
  five,
  hourMinutes,
  landings,
  maxTurn,
  onTheFive,
  readFiveTime,
  showsFive,
  type Time,
  timesOf,
  turned,
} from "./dial.ts";
import { cycle, limit, workLimit } from "./index.ts";
import {
  type DialScene,
  hopsOf,
  type Move,
  onPage,
  onWheel,
  type State,
  supposedOf,
} from "./kind.ts";
import { nearHours } from "./scene.ts";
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

const hop = (clock: string, by: number): Move => ({ hop: { clock, by } });
const kept = (clock: string, by: number): Move => ({ suppose: { clock, by, hour: "kept" } });

// A row of the clocks given, by their IDs and times.
const row = (...clocks: (readonly [string, string])[]) => ({
  face: "numbers",
  clocks: clocks.map(([id, time]) => ({ id, time })),
  rows: [clocks.map(([id]) => id)],
});

// A clock that turns by five minutes, and the goal asked of it.
const byFive = (time: string, goal?: object, more: object = {}, operations: object = {}) => ({
  dial: row(["A", time]),
  operations: { hop: { clocks: ["A"], minutes: 5, ...more }, ...operations },
  ...(goal === undefined ? {} : { goal }),
});

const later = (...minutes: number[]) => ({ later: { from: "A", minutes } });
const earlier = (...minutes: number[]) => ({ earlier: { from: "A", minutes } });

// The bread of the lesson's fork: out of the oven at 9:05, after 30 minutes.
const bread = byFive("9:05", earlier(30), {}, { suppose: { hour: "kept" } });

describe("a time by fives", () => {
  test("is one whose minutes are a number's", () => {
    const timeOf = (text: unknown) => {
      const errors: { path: string; message: string }[] = [];
      return [readFiveTime(text, "/t", errors), errors.map((error) => error.message)];
    };
    expect(timeOf("6:35")).toEqual([[6, 35], []]);
    expect(timeOf("12:05")).toEqual([[12, 5], []]);
    expect(timeOf("6:32")).toEqual([undefined, ['a time whose minutes count in fives, as "6:35"']]);
    expect(timeOf("6:60")).toEqual([undefined, ['a time whose minutes count in fives, as "6:35"']]);
    expect(onTheFive([6, 35])).toBe(true);
    expect(onTheFive([6, 32])).toBe(false);
    const { clocks } = dialOf("6:35", "6:32", "?");
    expect(clocks.map(showsFive)).toEqual([true, false, false]);
  });

  const dialOf = (...times: string[]) =>
    read({ dial: row(...times.map((time, i) => [`c${i}`, time] as const)) }).dial;

  test("turns by hops of five minutes, past 12 to the next hour and back to the one before", () => {
    const cases: readonly (readonly [Time, number, Time])[] = [
      [[2, 45], 5, [3, 10]],
      [[2, 55], 1, [3, 0]],
      [[9, 5], -6, [8, 35]],
      [[6, 5], -1, [6, 0]],
      [[6, 5], -2, [5, 55]],
      [[12, 55], 1, [1, 0]],
      [[1, 0], -1, [12, 55]],
      [[9, 40], 16, [11, 0]],
      [[4, 20], 144, [4, 20]],
      [[4, 20], 0, [4, 20]],
    ];
    for (const [time, by, to] of cases) expect(turned(time, by, five), `${time} ${by}`).toEqual(to);
    expect(turned([2, 45], 5, hourMinutes)).toEqual([7, 45]);
  });

  test("lands on the long hand's numbers, and at the times of its hops", () => {
    expect(landings([2, 45], 5, five)).toEqual([10, 11, 12, 1, 2]);
    expect(landings([9, 5], -3, five)).toEqual([12, 11, 10]);
    expect(timesOf([2, 50], 3, five)).toEqual([
      [2, 55],
      [3, 0],
      [3, 5],
    ]);
    expect(timesOf([9, 5], -2, five)).toEqual([
      [9, 0],
      [8, 55],
    ]);
  });
});

describe("a clock that turns by minutes", () => {
  test("hops five minutes a move, two hours either way where its scene says no more", () => {
    const scene = read(byFive("2:45"));
    expect(scene).toMatchObject({ hop: five, reach: 24, suppose: false });
    const start = cycle.start(scene);
    expect(start).toEqual({ hops: { A: 0 } });
    const far = play(scene, start, hop("A", 24));
    expect(refusal(scene, far, hop("A", 1))).toBe("too-far");
    expect(play(scene, far, hop("A", -24), hop("A", -24))).toEqual({ hops: { A: -24 } });
    expect(refusal(scene, start, hop("A", 25))).toBe("too-far");
    expect(refusal(scene, start, hop("A", -144))).toBe("too-far");
    expect(refusal(scene, start, hop("A", 145))).toBe("not-a-move");
    // Hops from outside past its reach count as none.
    expect(hopsOf(scene, { hops: { A: 25 } } as State, "A")).toBe(0);
    expect(cycle.moves(scene, start)).toEqual([hop("A", 1), hop("A", -1)]);
  });

  test("goes as many whole hours as its scene says, up to a whole turn", () => {
    expect(read(byFive("2:45", undefined, { within: 1 })).reach).toBe(12);
    expect(read(byFive("2:45", undefined, { within: maxTurn })).reach).toBe(144);
    const scene = read(byFive("2:45", undefined, { within: 1 }));
    expect(refusal(scene, cycle.start(scene), hop("A", 13))).toBe("too-far");
    const within = (value: unknown) => errorsOf(byFive("2:45", undefined, { within: value }));
    const whole = [{ path: "/operations/hop/within", message: "a whole number from 1 to 12" }];
    for (const value of [0, 13, 1.5, "2", null]) expect(within(value)).toEqual(whole);
  });

  test("is refused beside another that turns, by minutes not a number's, and at a time off the fives", () => {
    expect(
      errorsOf({
        dial: row(["A", "2:45"], ["B", "3:00"]),
        operations: { hop: { clocks: ["A", "B"], minutes: 5 } },
      }),
    ).toEqual([{ path: "/operations/hop/clocks", message: "an array of exactly 1 items" }]);
    for (const minutes of [10, 60, "5", null]) {
      expect(errorsOf(byFive("2:45", undefined, { minutes }))).toEqual([
        {
          path: "/operations/hop/minutes",
          message: "5, from a number to the next, or [60, 5], an hour beside it",
        },
      ]);
    }
    expect(errorsOf(byFive("2:47"))).toEqual([
      {
        path: "/operations/hop/clocks/0",
        message: "a clock of the dial that shows a time whose minutes count in fives",
      },
    ]);
  });
});

describe("the goals by minutes", () => {
  test("later and earlier count their steps together, past the hour", () => {
    expect(read(byFive("9:40", later(60, 20)))).toMatchObject({ time: [11, 0], by: 16 });
    expect(read(byFive("6:05", earlier(35)))).toMatchObject({ time: [5, 30], by: -7 });
    const scene = read(byFive("2:45", later(25)));
    const start = cycle.start(scene);
    expect(cycle.meets(scene, play(scene, start, hop("A", 5)))).toBe(true);
    expect(cycle.meets(scene, play(scene, start, hop("A", 4)))).toBe(false);
    expect(cycle.meets(scene, play(scene, start, hop("A", -5)))).toBe(false);
    // Whole hours are steps too, told in minutes.
    expect(proofJson(prove(cycle, byFive("2:45", later(120)), "0"))).toMatchObject({
      key: [4, 45],
      witness: { minutes: 120 },
    });
  });

  test("refuse steps of no fives, more than three, past a whole turn, and none or both units", () => {
    const steps = (members: object) =>
      errorsOf(byFive("2:45", { later: { from: "A", ...members } }));
    const unit = [
      { path: "/goal/later", message: "its steps, in hours or in minutes, one of the two" },
    ];
    expect(steps({})).toEqual(unit);
    expect(steps({ hours: [1], minutes: [20] })).toEqual(unit);
    expect(steps({ minutes: [7] }).map((error) => error.path)).toEqual(["/goal/later/minutes/0"]);
    expect(steps({ minutes: [0] })).toHaveLength(1);
    expect(steps({ minutes: [5, 10, 15] })).toEqual([]);
    expect(steps({ minutes: [5, 5, 5, 5] })).toHaveLength(1);
    expect(steps({ minutes: [600, 125] })).toHaveLength(1);
    expect(
      errorsOf({ dial: row(["A", "2:45"]), goal: { earlier: { from: "A", minutes: [600, 120] } } }),
    ).toEqual([]);
  });

  test("refuse a count their clock cannot hop, and take it from a clock that stands still", () => {
    const refused = (goal: object, more: object = {}) => errorsOf(byFive("2:45", goal, more));
    const far = (message: string) => [{ path: "/goal/later", message }];
    expect(refused(later(120))).toEqual([]);
    expect(refused(later(125))).toEqual(far("120 minutes at most, as far as its clock hops"));
    expect(refused(later(125), { within: 3 })).toEqual([]);
    expect(refused({ later: { from: "A", hours: [3] } })).toHaveLength(1);
    expect(errorsOf({ dial: row(["A", "2:45"]), goal: later(125) })).toEqual([]);
    const hours = (goal: object) =>
      errorsOf({ dial: row(["A", "2:45"]), operations: { hop: { clocks: ["A"] } }, goal });
    expect(hours(later(90))).toEqual(far("whole hours, which the clock it counts from hops by"));
    expect(hours(later(120))).toEqual([]);
  });

  test("how-long gives hours and minutes, or minutes of no hour, and whole hours as a number", () => {
    const long = (from: string, to: string) =>
      proofJson(
        prove(
          cycle,
          { dial: row(["A", from], ["B", to]), goal: { "how-long": { from: "A", to: "B" } } },
          "0",
        ),
      );
    expect(long("8:35", "10:20")).toMatchObject({ key: [1, 45], asks: "values" });
    expect(long("2:50", "3:35")).toMatchObject({ key: [0, 45], asks: "values" });
    expect(long("11:20", "1:20")).toMatchObject({ key: 2, asks: "value" });
    expect(long("1:20", "1:15")).toMatchObject({ key: [11, 55] });
  });

  test("next gives the time a step of minutes on from the last clock", () => {
    const next = (...times: string[]) =>
      proofJson(
        prove(
          cycle,
          {
            dial: row(...times.map((time, i) => [`c${i}`, time] as const), ["q", "?"]),
            goal: { next: { row: 1 } },
          },
          "0",
        ),
      );
    expect(next("2:20", "2:35", "2:50")).toMatchObject({ key: [3, 5], witness: { minutes: 15 } });
    expect(next("7:10", "7:00", "6:50")).toMatchObject({ key: [6, 40] });
  });
});

describe("a clock supposed turned with its hour kept", () => {
  test("holds the supposition alone, its hops none, and meets no goal", () => {
    const scene = read(bread);
    const start = cycle.start(scene);
    expect(start).toEqual({ hops: { A: 0 }, supposed: null });
    const state = play(scene, start, hop("A", -6), kept("A", -6));
    expect(state).toEqual({ hops: { A: 0 }, supposed: { clock: "A", by: -6, hour: "kept" } });
    expect(cycle.meets(scene, state)).toBe(false);
    expect(supposedOf(scene, state)).toEqual({ clock: "A", by: -6, hour: "kept" });
    // A hop is from the start, and lets it go; another supposition takes its place.
    expect(play(scene, state, hop("A", -6))).toEqual({ hops: { A: -6 }, supposed: null });
    expect(cycle.meets(scene, play(scene, state, hop("A", -6)))).toBe(true);
    expect(supposedOf(scene, play(scene, state, kept("A", -7)))?.by).toBe(-7);
  });

  test("keeps the clock chosen, and is let go by a choice", () => {
    const given = {
      dial: row(["A", "2:45"], ["x", "2:10"], ["y", "3:10"]),
      operations: {
        hop: { clocks: ["A"], minutes: 5 },
        choose: { among: ["x", "y"] },
        suppose: { hour: "kept" },
      },
      goal: later(25),
    };
    const scene = read(given);
    const state = play(scene, cycle.start(scene), { choose: "y" }, kept("A", 5));
    // The clock chosen shows the time asked, and the supposition lets it go.
    const supposed = { clock: "A", by: 5, hour: "kept" };
    expect(state).toEqual({ hops: { A: 0 }, chosen: null, supposed });
    expect(cycle.meets(scene, state)).toBe(false);
    // The solver too finds it off the goal, as far from it as from the start.
    const solved = stateGraph(cycle, given, "0");
    if (!solved.ok) throw new Error("no graph");
    const at = solved.graph.at(state);
    expect(at).toEqual(solved.graph.at(cycle.start(scene)));
    expect(at).toMatchObject({ goal: false });
    // From outside, a supposition beside a clock chosen counts as none.
    const both = { hops: { A: 0 }, chosen: "x", supposed };
    expect(supposedOf(scene, both)).toBeNull();
    expect(play(scene, state, { choose: "x" })).toEqual({
      hops: { A: 0 },
      chosen: "x",
      supposed: null,
    });
  });

  test("refuses what is no supposition, and one that passes no hour", () => {
    const scene = read(bread);
    const start = cycle.start(scene);
    for (const move of [
      { suppose: null },
      { suppose: "A" },
      { suppose: { clock: "A", by: -6 } },
      { suppose: { clock: "A", by: -6, hour: "moved" } },
      { suppose: { clock: "A", by: 0, hour: "kept" } },
      { suppose: { clock: "A", by: 145, hour: "kept" } },
      { suppose: { clock: 1, by: 1, hour: "kept" } },
      { suppose: { clock: "A", by: -6, hour: "kept", more: 1 } },
    ]) {
      expect(refusal(scene, start, move), JSON.stringify(move)).toBe("not-a-move");
    }
    expect(refusal(scene, start, kept("w", -6))).toBe("no-clock");
    expect(refusal(scene, start, kept("A", 25))).toBe("too-far");
    // From 9:05 one hop back is 9 o'clock still, two are 8:55; ten on are 9:55, eleven 10 o'clock.
    expect(refusal(scene, start, kept("A", -1))).toBe("same-hour");
    expect(refusal(scene, start, kept("A", 10))).toBe("same-hour");
    expect(refusal(scene, start, kept("A", -2))).toBeNull();
    expect(refusal(scene, start, kept("A", 11))).toBeNull();
    // Twelve hops are a whole hour, whichever the start.
    expect(refusal(scene, start, kept("A", 12))).toBeNull();
    const plain = read(byFive("9:05"));
    expect(refusal(plain, cycle.start(plain), kept("A", -6))).toBe("op-not-in-scene");
    const still = read({
      dial: row(["A", "9:05"], ["B", "2:00"]),
      operations: { hop: { clocks: ["A"], minutes: 5 }, suppose: { hour: "kept" } },
    });
    expect(refusal(still, cycle.start(still), kept("B", -6))).toBe("not-turning");
  });

  test("counts as none a state from outside that holds no such", () => {
    const scene = read(bread);
    const supposed = { clock: "A", by: -6, hour: "kept" };
    for (const state of [
      { hops: { A: 0 }, supposed: { ...supposed, by: -1 } },
      { hops: { A: 0 }, supposed: { ...supposed, by: 1.5 } },
      { hops: { A: 0 }, supposed: { ...supposed, clock: "B" } },
      { hops: { A: 0 }, supposed: { ...supposed, more: 1 } },
      { hops: { A: -6 }, supposed },
      { supposed: "A" },
      null,
    ]) {
      expect(supposedOf(scene, state), JSON.stringify(state)).toBeNull();
    }
    expect(supposedOf(scene, { hops: { A: 0 }, supposed })).toEqual(supposed);
    expect(supposedOf(read(byFive("9:05")), { hops: { A: 0 }, supposed })).toBeNull();
  });

  test("is refused on a clock that turns by hours, on none that turns, and with an hour not kept", () => {
    const minutes = [
      { path: "/operations/suppose", message: "a clock that hops by minutes, whose hour is kept" },
    ];
    const operations = (members: object) =>
      errorsOf({ dial: row(["A", "9:00"]), operations: members });
    const suppose = { hour: "kept" };
    expect(operations({ hop: { clocks: ["A"] }, suppose })).toEqual(minutes);
    expect(operations({ suppose })).toEqual(minutes);
    const hopping = { hop: { clocks: ["A"], minutes: 5 } };
    expect(operations({ ...hopping, suppose: { hour: "moved" } })).toEqual([
      { path: "/operations/suppose/hour", message: '"kept"' },
    ]);
    expect(operations({ ...hopping, suppose: {} })).toHaveLength(1);
    expect(operations({ ...hopping, suppose: true })).toHaveLength(1);
  });

  test("is no move the solver tries, and a node of the graph as the state with none", () => {
    const graph = stateGraph(cycle, bread, "0");
    if (!graph.ok) throw new Error("no graph");
    expect(graph.graph.nodes).toHaveLength(2 * 24 + 1);
    expect(graph.graph.nodes[0]?.nearest).toBe(6);
    const scene = read(bread);
    const state = play(scene, cycle.start(scene), kept("A", -6));
    expect(cycle.graphState?.(scene, state)).toEqual(cycle.start(scene));
    expect(cycle.graphState?.(scene, cycle.start(scene))).toEqual(cycle.start(scene));
  });
});

describe("the limits", () => {
  // A clock that turns, under the longest IDs, beside the seven more a dial has, each to choose.
  const widest = (within?: number) => {
    const ids = [..."abcdefgh"].map((letter) => letter.repeat(12));
    return {
      dial: {
        face: "numbers",
        clocks: ids.map((id, i) => ({ id, time: `${i + 1}:05` })),
        rows: [ids.slice(0, 4), ids.slice(4)],
      },
      operations: {
        hop: { clocks: ids.slice(0, 1), minutes: 5, ...(within === undefined ? {} : { within }) },
        choose: { among: ids.slice(1) },
      },
      goal: { later: { from: ids[0], minutes: [60] } },
    };
  };

  test("hold a clock that turns a whole turn by minutes beside the rest to choose", () => {
    const graph = stateGraph(cycle, widest(maxTurn), "0");
    const states = ((2 * maxTurn * hourMinutes) / five + 1) * 8;
    expect(states).toBe(2312);
    expect(graph.ok && graph.graph.nodes.length).toBe(states);
    expect(states).toBeLessThan(limit);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit);
  });

  test("two clocks by minutes, two hours either way, are past the measure of one", () => {
    const near = (2 * nearHours * hourMinutes) / five + 1;
    expect(near).toBe(49);
    const graph = stateGraph(cycle, widest(), "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(near * 8);
    expect(near * near * 7).toBeGreaterThan(limit);
  });
});

describe("the schema", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(cycleSchema());
  const sceneValid = ajv.compile({ $ref: schemaId(version) });

  // A scene, whether the schema takes it, and whether the kind reads it: the kind refuses some
  // that the schema takes, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the bread of the fork", bread, true, true],
    ["a goal of minutes in two steps", byFive("9:40", later(60, 20)), true, true],
    ["a clock within three hours", byFive("9:40", undefined, { within: 3 }), true, true],
    ["a clock within no hours", byFive("9:40", undefined, { within: 0 }), false, false],
    ["a clock within 13 hours", byFive("9:40", undefined, { within: 13 }), false, false],
    ["a hop of 10 minutes", byFive("9:40", undefined, { minutes: 10 }), false, false],
    [
      "a clock by hours within three",
      { dial: row(["A", "9:00"]), operations: { hop: { clocks: ["A"], within: 3 } } },
      false,
      false,
    ],
    [
      "two clocks by minutes",
      {
        dial: row(["A", "9:00"], ["B", "9:00"]),
        operations: { hop: { clocks: ["A", "B"], minutes: 5 } },
      },
      false,
      false,
    ],
    [
      "a supposition with no clock that turns",
      { dial: row(["A", "9:00"]), operations: { suppose: { hour: "kept" } } },
      false,
      false,
    ],
    ["a step of 7 minutes", byFive("9:40", later(7)), false, false],
    ["four steps of minutes", byFive("9:40", later(5, 5, 5, 5)), false, false],
    ["steps of no unit", byFive("9:40", { later: { from: "A" } }), false, false],
    [
      "steps of both units",
      byFive("9:40", { later: { from: "A", hours: [1], minutes: [20] } }),
      false,
      false,
    ],
    ["minutes past the clock's reach", byFive("9:40", later(125)), true, false],
    ["a clock at 9:41", byFive("9:41"), true, false],
    [
      "which clock shows 6:35",
      {
        dial: row(["a", "6:35"], ["b", "7:30"]),
        operations: { choose: { among: ["a", "b"] } },
        goal: { which: { time: "6:35" } },
      },
      true,
      true,
    ],
  ];

  test.each(samples)("%s", (_, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(cycle.read(scene).ok).toBe(kind);
  });
});
