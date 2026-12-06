import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import handles from "./cycle.handles.json" with { type: "json" };
import {
  clockPart,
  gapPart,
  handPart,
  hands,
  hourAfter,
  hourPart,
  maxClocks,
  shown,
  type Time,
  timeText,
} from "./dial.ts";
import { cycle, limit, workLimit } from "./index.ts";
import { chosenOf, type Move, type Scene, type State } from "./kind.ts";
import { cycleSchema, schemaId, version } from "./schema.ts";

const read = (input: unknown): Scene => {
  const r = cycle.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = cycle.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = cycle.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const refusal = (scene: Scene, state: State, move: unknown) => {
  const played = cycle.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};

type Clock = { id: string; time: string; label?: string; swapped?: unknown };

// A dial of one row of the clocks given, on a face of numbers.
const dialOf = (...clocks: Clock[]) => ({
  face: "numbers",
  clocks,
  rows: [clocks.map((clock) => clock.id)],
});

// One clock to read, as a task of the topic lays it.
const one = (time: string) => ({
  dial: dialOf({ id: "A", time }),
  goal: { read: { clock: "A" } },
});

// Five clocks in a row to choose from, as the task of the train: which shows half past 6?
const five = {
  dial: dialOf(
    { id: "A", time: "7:30", label: "A" },
    { id: "B", time: "6:00", label: "B" },
    { id: "C", time: "12:30", label: "C" },
    { id: "D", time: "6:30", label: "D" },
    { id: "E", time: "5:30", label: "E" },
  ),
  operations: { choose: { among: ["A", "B", "C", "D", "E"] } },
  goal: { which: { time: "6:30" } },
};

// A large clock over three small ones to choose from, with no goal.
const open = {
  dial: {
    face: "numbers",
    clocks: [
      { id: "A", time: "9:30", label: "A" },
      { id: "x", time: "2:30" },
      { id: "y", time: "1:30" },
      { id: "z", time: "1:00" },
    ],
    rows: [["A"], ["x", "y", "z"]],
  },
  operations: { choose: { among: ["x", "y", "z"] } },
};

// A scene with one member left out.
const without = (scene: object, member: string) =>
  Object.fromEntries(Object.entries(scene).filter(([name]) => name !== member));

describe("the reading", () => {
  test("gives the dial, the clocks to choose among and the goal, with the time asked and the clock that shows it", () => {
    const scene = read(five);
    expect(scene.dial.face).toBe("numbers");
    expect(scene.dial.clocks[3]).toEqual({ id: "D", time: [6, 30], label: "D", swapped: false });
    expect(scene.dial.rows).toEqual([["A", "B", "C", "D", "E"]]);
    expect(scene.among).toEqual(["A", "B", "C", "D", "E"]);
    expect(scene.goal).toEqual({ asks: "which", time: [6, 30] });
    expect(scene).toMatchObject({ time: [6, 30], answer: "D" });
    expect(read(one("8:00"))).toMatchObject({
      among: null,
      goal: { asks: "read", clock: "A" },
      time: [8, 0],
      answer: null,
    });
    expect(read(open)).toMatchObject({ goal: null, time: null, answer: null });
  });

  test("reads a clock with a ?, hands swapped and any minute on a clock no goal reads", () => {
    const scene = read({
      dial: dialOf(
        { id: "n", time: "?" },
        { id: "s", time: "6:00", swapped: true },
        { id: "m", time: "12:59", swapped: false },
      ),
    });
    expect(scene.dial.clocks.map(shown)).toEqual([null, null, [12, 59]]);
    expect(scene.dial.clocks.map((clock) => clock.time)).toEqual([null, [6, 0], [12, 59]]);
    expect(scene.dial.clocks[0]?.label).toBeNull();
  });

  test("names a clock, its hours, its gaps round past 12 and its hands by their parts", () => {
    expect([
      clockPart("A"),
      hourPart("A", 9),
      handPart("A", "short"),
      handPart("A", "long"),
    ]).toEqual(["A", "A-9", "A-short", "A-long"]);
    expect([gapPart("A", 9), gapPart("A", 11), gapPart("A", 12)]).toEqual([
      "A-9-10",
      "A-11-12",
      "A-12-1",
    ]);
    expect([hourAfter(1), hourAfter(11), hourAfter(12)]).toEqual([2, 12, 1]);
  });

  test("writes a time as a scene does, and says where its hands point", () => {
    const times: Time[] = [
      [8, 0],
      [2, 30],
      [12, 5],
    ];
    expect(times.map(timeText)).toEqual(["8:00", "2:30", "12:05"]);
    expect(hands([8, 0])).toEqual({ long: 12, short: [8] });
    expect(hands([2, 30])).toEqual({ long: 6, short: [2, 3] });
    expect(hands([12, 30])).toEqual({ long: 6, short: [12, 1] });
    // At any other minute the hands point at no number.
    expect(() => hands([12, 20])).toThrow(RangeError);
  });

  test("refuses what the schema says, at its place", () => {
    expect(errorsOf([])).toEqual([{ path: "", message: "an object" }]);
    expect(errorsOf({})).toEqual([{ path: "", message: 'the member "dial" is missing' }]);
    expect(errorsOf({ ...open, more: 1 })).toEqual([
      { path: "/more", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ dial: { face: "numbers", clocks: [] } })).toEqual([
      { path: "/dial", message: 'the member "rows" is missing' },
    ]);
    expect(errorsOf({ dial: { face: "numbers", clocks: [], rows: [] } })).toEqual([
      { path: "/dial/clocks", message: "an array of 1 to 8 items" },
      { path: "/dial/rows", message: "an array of 1 to 4 items" },
    ]);
    const clock = (members: object) =>
      errorsOf({ dial: dialOf({ id: "A", time: "9:30", ...members }) });
    expect(clock({ time: "0:30" })).toEqual([
      { path: "/dial/clocks/0/time", message: 'a time, as "9:30", or "?"' },
    ]);
    expect(clock({ time: "09:30" })).toHaveLength(1);
    expect(clock({ time: "9:60" })).toHaveLength(1);
    expect(clock({ time: 930 })).toHaveLength(1);
    expect(clock({ label: "x".repeat(25) })).toEqual([
      { path: "/dial/clocks/0/label", message: "a text of 1 to 24 characters" },
    ]);
    expect(clock({ label: 5 })).toHaveLength(1);
    // A label's length is in characters: 24 of two code units each are 24.
    expect(clock({ label: "🕘".repeat(24) })).toEqual([]);
    expect(clock({ swapped: "yes" })).toEqual([
      { path: "/dial/clocks/0/swapped", message: "true or false" },
    ]);
    expect(clock({ swapped: null })).toHaveLength(1);
    expect(clock({ hands: 2 })).toEqual([
      { path: "/dial/clocks/0/hands", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ dial: dialOf({ id: "n", time: "?", swapped: true }) })).toEqual([
      { path: "/dial/clocks/0/swapped", message: "a clock with hands to swap" },
    ]);
    expect(
      errorsOf({ dial: { ...dialOf({ id: "A", time: "9:30" }), rows: [["A"], "x"] } }),
    ).toEqual([{ path: "/dial/rows/1", message: "an array of 1 to 5 items" }]);
    expect(errorsOf({ dial: { ...dialOf({ id: "A", time: "9:30" }), rows: [["A", 2]] } })).toEqual([
      { path: "/dial/rows/0/1", message: "an ID of 1 to 12 letters and digits" },
    ]);
    expect(errorsOf({ ...open, operations: ["choose"] })).toEqual([
      { path: "/operations", message: "an object" },
    ]);
    expect(errorsOf({ ...open, operations: { choose: {} } })).toEqual([
      { path: "/operations/choose", message: 'the member "among" is missing' },
    ]);
    expect(errorsOf({ ...open, operations: { choose: { among: ["x", "x"] } } })).toEqual([
      { path: "/operations/choose/among/1", message: "a clock named once" },
    ]);
    expect(errorsOf({ ...open, operations: { choose: { among: ["x", 1] } } })).toEqual([
      { path: "/operations/choose/among/1", message: "an ID of 1 to 12 letters and digits" },
    ]);
    expect(errorsOf({ ...open, operations: { hop: {} } })).toEqual([
      { path: "/operations/hop", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ ...open, goal: "read" })).toEqual([{ path: "/goal", message: "an object" }]);
    expect(errorsOf({ ...open, goal: {} })).toEqual([
      { path: "/goal", message: "one goal, of read, which" },
    ]);
    expect(errorsOf({ ...open, goal: { read: {} } })).toEqual([
      { path: "/goal/read", message: 'the member "clock" is missing' },
    ]);
    expect(errorsOf({ ...open, goal: { read: { clock: 1 } } })).toEqual([
      { path: "/goal/read/clock", message: "an ID of 1 to 12 letters and digits" },
    ]);
    expect(errorsOf({ ...open, goal: { which: {} } })).toEqual([
      { path: "/goal/which", message: 'the member "time" is missing' },
    ]);
    expect(errorsOf({ ...open, goal: { which: { time: "6:22" } } })).toEqual([
      { path: "/goal/which/time", message: 'a time on the hour or at half past, as "6:30"' },
    ]);
    expect(errorsOf({ ...open, goal: { later: { from: "A", hours: [4] } } })).toEqual([
      { path: "/goal/later", message: "no member of this name is allowed here" },
      { path: "/goal", message: "one goal, of read, which" },
    ]);
  });

  test("refuses a goal that reads a clock with no time to read", () => {
    const refused = [
      {
        path: "/goal/read/clock",
        message: "a clock of the dial that shows a time on the hour or at half past",
      },
    ];
    expect(errorsOf(one("?"))).toEqual(refused);
    expect(errorsOf(one("6:22"))).toEqual(refused);
    expect(
      errorsOf({
        dial: dialOf({ id: "A", time: "6:00", swapped: true }),
        goal: { read: { clock: "A" } },
      }),
    ).toEqual(refused);
    expect(errorsOf({ ...one("6:00"), goal: { read: { clock: "B" } } })).toEqual(refused);
  });

  test("refuses a scene with a goal whose clocks to choose hold no one answer", () => {
    const refused = [
      {
        path: "/operations/choose/among",
        message: "one clock, and no more, that shows the time the goal asks",
      },
    ];
    expect(errorsOf({ ...five, goal: { which: { time: "9:00" } } })).toEqual(refused);
    expect(errorsOf({ ...five, operations: { choose: { among: ["A", "B"] } } })).toEqual(refused);
    const twice = dialOf({ id: "A", time: "6:30" }, { id: "B", time: "6:30" });
    expect(
      errorsOf({
        dial: twice,
        operations: { choose: { among: ["A", "B"] } },
        goal: { read: { clock: "A" } },
      }),
    ).toEqual(refused);
  });
});

describe("the moves", () => {
  test("choose a clock, move the choice, and let it go by a second tap", () => {
    const scene = read(open);
    const start = cycle.start(scene);
    expect(start).toEqual({ chosen: null });
    expect(play(scene, start, { choose: "x" })).toEqual({ chosen: "x" });
    expect(play(scene, start, { choose: "x" }, { choose: "z" })).toEqual({ chosen: "z" });
    expect(play(scene, start, { choose: "x" }, { choose: "x" })).toEqual({ chosen: null });
  });

  test("refuse what is no move, a clock the dial lacks and one the scene does not choose among", () => {
    const scene = read(open);
    const start = cycle.start(scene);
    for (const move of [
      null,
      "x",
      1,
      [],
      {},
      { choose: 1 },
      { choose: "x", more: 1 },
      { hop: 1 },
    ]) {
      expect(refusal(scene, start, move), JSON.stringify(move)).toBe("not-a-move");
    }
    expect(refusal(scene, start, { choose: "w" })).toBe("no-clock");
    expect(refusal(scene, start, { choose: "A" })).toBe("not-choosable");
  });

  test("on a scene that plays no choice: an empty state, no move to try, every tap refused", () => {
    const scene = read(one("8:00"));
    expect(cycle.start(scene)).toEqual({});
    expect(cycle.moves(scene, {})).toEqual([]);
    expect(refusal(scene, {}, { choose: "A" })).toBe("op-not-in-scene");
    expect(refusal(scene, {}, { hop: 1 })).toBe("not-a-move");
  });

  test("count as no choice what a state from outside holds that is no clock to choose", () => {
    const scene = read(open);
    for (const state of [{ chosen: "A" }, { chosen: "w" }, { chosen: 3 }, {}, null, [1]]) {
      expect(chosenOf(scene, state as State), JSON.stringify(state)).toBeNull();
      expect(play(scene, state as State, { choose: "y" })).toEqual({ chosen: "y" });
    }
    expect(chosenOf(scene, { chosen: "y" })).toBe("y");
    expect(chosenOf(read(one("8:00")), { chosen: "A" })).toBeNull();
  });

  test("are each clock to choose, in the scene's order", () => {
    const scene = read({ ...open, operations: { choose: { among: ["z", "x"] } } });
    expect(cycle.moves(scene, cycle.start(scene))).toEqual([{ choose: "z" }, { choose: "x" }]);
  });
});

describe("the goal", () => {
  test("is met where the clock chosen shows the time asked", () => {
    const scene = read(five);
    const start = cycle.start(scene);
    expect(cycle.hasGoal(scene)).toBe(true);
    expect(cycle.meets(scene, start)).toBe(false);
    expect(cycle.meets(scene, play(scene, start, { choose: "B" }))).toBe(false);
    expect(cycle.meets(scene, play(scene, start, { choose: "B" }, { choose: "D" }))).toBe(true);
    expect(cycle.meets(scene, play(scene, start, { choose: "D" }, { choose: "D" }))).toBe(false);
  });

  test("gives the time a clock shows as the key, its hour and its minutes, with where the hands point", () => {
    expect(proofJson(prove(cycle, one("8:00"), "0"))).toEqual({
      key: [8, 0],
      asks: "values",
      witness: { clock: "A", time: [8, 0], long: 12, short: [8] },
    });
    expect(proofJson(prove(cycle, one("12:30"), "0"))).toEqual({
      key: [12, 30],
      asks: "values",
      witness: { clock: "A", time: [12, 30], long: 6, short: [12, 1] },
    });
    // No tap holds a time, so no state meets the goal, and the key stands.
    const scene = read(one("8:00"));
    expect(cycle.meets(scene, cycle.start(scene))).toBe(false);
  });

  test("gives the clock that shows the time as the key where the scene has clocks to choose", () => {
    expect(proofJson(prove(cycle, five, "0"))).toMatchObject({
      key: ["D"],
      asks: "parts",
      witness: { time: [6, 30], long: 6, short: [6, 7] },
    });
    const read3 = {
      dial: dialOf(
        { id: "R", time: "3:00" },
        { id: "p", time: "12:00" },
        { id: "q", time: "3:00" },
      ),
      operations: { choose: { among: ["p", "q"] } },
      goal: { read: { clock: "R" } },
    };
    expect(proofJson(prove(cycle, read3, "0"))).toEqual({
      key: ["q"],
      asks: "parts",
      witness: {
        clock: "R",
        time: [3, 0],
        long: 12,
        short: [3],
        clocks: [
          { id: "p", shows: [12, 0] },
          { id: "q", shows: [3, 0] },
        ],
      },
    });
  });

  test("takes hands swapped and a ? for clocks that show no time", () => {
    const scene = {
      dial: dialOf(
        { id: "a", time: "6:30", swapped: true },
        { id: "b", time: "6:30" },
        { id: "n", time: "?" },
      ),
      operations: { choose: { among: ["a", "b", "n"] } },
      goal: { which: { time: "6:30" } },
    };
    expect(proofJson(prove(cycle, scene, "0"))).toMatchObject({
      key: ["b"],
      witness: {
        clocks: [
          { id: "a", shows: null },
          { id: "b", shows: [6, 30] },
          { id: "n", shows: null },
        ],
      },
    });
  });

  test("none: nothing to prove, and no state meets it", () => {
    const scene = read(open);
    expect(cycle.hasGoal(scene)).toBe(false);
    expect(cycle.meets(scene, play(scene, cycle.start(scene), { choose: "y" }))).toBe(false);
    expect(cycle.asks?.(scene)).toEqual({ key: "fewest" });
    expect(proofJson(prove(cycle, open, "0"))).toEqual({ undecided: "no-goal" });
  });
});

describe("the tasks of the topic", () => {
  // The key of each task's answer slot in the module, as its option is written.
  const tasks: Readonly<Record<string, string>> = {
    "clocks-read-eight": "8:00",
    "clocks-fish-half-past-two": "2:30",
    "clocks-train-half-past-six": "D",
  };

  test.each(Object.entries(tasks))("%s proves the task's key, %s", (task, key) => {
    const file = new URL(`./vectors/${task}.json`, import.meta.url);
    const vector = JSON.parse(readFileSync(file, "utf8")) as { scene: unknown; proof: Json };
    const proof = proofJson(prove(cycle, vector.scene, "0"));
    expect(proof).toEqual(vector.proof);
    const proved = (proof as { readonly key?: unknown }).key as readonly (number | string)[];
    // A time is written as the task's option writes it; a clock is the option's letter.
    const [first, second] = proved;
    const written = typeof first === "number" ? timeText([first, second as number]) : first;
    expect(written).toBe(key);
  });

  test("every vector named by a task is of this table", () => {
    const files = readdirSync(new URL("./vectors/", import.meta.url))
      .filter((file) => file.startsWith("clocks-"))
      .map((file) => file.replace(/\.json$/, ""));
    expect(new Set(files)).toEqual(new Set(Object.keys(tasks)));
  });
});

describe("the limits", () => {
  test("hold the most clocks a dial has, each to choose: a state for each and one for none", () => {
    const ids = ["a", "b", "c", "d", "e", "f", "g", "h"];
    const scene = {
      dial: {
        face: "numbers",
        clocks: ids.map((id, i) => ({ id, time: `${i + 1}:00` })),
        rows: [ids.slice(0, 4), ids.slice(4)],
      },
      operations: { choose: { among: ids } },
      goal: { which: { time: "3:00" } },
    };
    const graph = stateGraph(cycle, scene, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(maxClocks + 1);
    expect(maxClocks + 1).toBeLessThan(limit);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 100);
    expect(proofJson(prove(cycle, scene, "0"))).toMatchObject({ key: ["c"] });
  });
});

describe("the schema", () => {
  test("is the file kinds/cycle/cycle.schema.json", async () => {
    const text = `${JSON.stringify(cycleSchema(), null, 2)}\n`;
    await expect(text).toMatchFileSnapshot("./cycle.schema.json");
  });

  test("names its version in its $id and keeps the conventions of the format's schemas", () => {
    expect(cycleSchema().$id).toBe(schemaId(version));
    expect(conventions(cycleSchema())).toEqual([]);
  });

  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(cycleSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  const lone = { dial: dialOf({ id: "A", time: "9:30" }) };
  const dial = (members: object) => ({ dial: { ...lone.dial, ...members } });
  const clock = (members: object) => ({ dial: dialOf({ id: "A", time: "9:30", ...members }) });
  const nine = Array.from({ length: 9 }, (_, i) => ({ id: `c${i}`, time: "9:30" }));

  // A scene, whether the schema takes it, and whether the kind reads it. The kind refuses some
  // that the schema takes — two clocks of one ID, a clock in no row —, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["five clocks to choose from", five, true, true],
    ["one clock to read", one("8:00"), true, true],
    ["a dial with a choice and no goal", open, true, true],
    ["a dial alone", lone, true, true],
    ["no operation", { ...lone, operations: {} }, true, true],
    ["a face of quarters", dial({ face: "quarters" }), true, true],
    ["a face of ticks", dial({ face: "ticks" }), true, true],
    ["a clock with a ?", clock({ time: "?" }), true, true],
    ["a clock at any minute", clock({ time: "12:59" }), true, true],
    ["hands swapped", clock({ swapped: true }), true, true],
    ["a ? and hands not swapped", clock({ time: "?", swapped: false }), true, true],
    ["an ID of twelve letters and digits", clock({ id: "Clock0000012" }), true, true],
    ["no dial", {}, false, false],
    ["a member more", { ...lone, more: 1 }, false, false],
    ["no face", { dial: without(lone.dial, "face") }, false, false],
    ["no rows", { dial: without(lone.dial, "rows") }, false, false],
    ["a face of no kind", dial({ face: "roman" }), false, false],
    ["no clock", dial({ clocks: [], rows: [[]] }), false, false],
    ["nine clocks", dial({ clocks: nine, rows: [["c0"]] }), false, false],
    ["five rows", dial({ rows: [["A"], ["A"], ["A"], ["A"], ["A"]] }), false, false],
    ["a row of six", dial({ rows: [["A", "b", "c", "d", "e", "f"]] }), false, false],
    ["a row of a clock twice", dial({ rows: [["A", "A"]] }), false, false],
    ["an ID with a hyphen", clock({ id: "A-1" }), false, false],
    ["an ID of thirteen", clock({ id: "Clock00000123" }), false, false],
    ["an hour of 0", clock({ time: "0:30" }), false, false],
    ["an hour of 13", clock({ time: "13:00" }), false, false],
    ["an hour with a zero before it", clock({ time: "09:30" }), false, false],
    ["minutes of 60", clock({ time: "9:60" }), false, false],
    ["an empty label", clock({ label: "" }), false, false],
    ["a label of 25", clock({ label: "x".repeat(25) }), false, false],
    ["a ? with hands swapped", clock({ time: "?", swapped: true }), false, false],
    ["swapped as a word", clock({ swapped: "yes" }), false, false],
    ["swapped as null", clock({ swapped: null }), false, false],
    ["a label of null", clock({ label: null }), false, false],
    ["a clock's member more", clock({ hands: 2 }), false, false],
    ["an operation of another name", { ...open, operations: { hop: {} } }, false, false],
    ["a choice among one", { ...open, operations: { choose: { among: ["x"] } } }, false, false],
    [
      "a choice of a clock twice",
      { ...open, operations: { choose: { among: ["x", "x"] } } },
      false,
      false,
    ],
    ["a choice with no clocks", { ...open, operations: { choose: {} } }, false, false],
    ["a goal of nothing", { ...open, goal: {} }, false, false],
    [
      "two goals",
      { ...five, goal: { read: { clock: "A" }, which: { time: "6:30" } } },
      false,
      false,
    ],
    [
      "a goal of another name",
      { ...open, goal: { later: { from: "A", hours: [4] } } },
      false,
      false,
    ],
    ["a goal of a time at 6:22", { ...five, goal: { which: { time: "6:22" } } }, false, false],
    ["the goal which with no choice", without(five, "operations"), false, false],
    ["the goal which with no operation", { ...five, operations: {} }, false, false],
    [
      "two clocks of one ID",
      dial({ clocks: [lone.dial.clocks[0], lone.dial.clocks[0]] }),
      true,
      false,
    ],
    ["a clock in no row", { dial: { ...open.dial, rows: [["A"], ["x", "y"]] } }, true, false],
    [
      "a clock in two rows",
      {
        dial: {
          ...open.dial,
          rows: [
            ["A", "x"],
            ["x", "y", "z"],
          ],
        },
      },
      true,
      false,
    ],
    ["a row of a clock the dial lacks", dial({ rows: [["A", "w"]] }), true, false],
    ["hands swapped at 12:00", clock({ time: "12:00", swapped: true }), true, false],
    [
      "a choice among a clock the dial lacks",
      { ...open, operations: { choose: { among: ["x", "w"] } } },
      true,
      false,
    ],
    ["a goal that reads a ?", one("?"), true, false],
    ["a goal that reads 6:22", one("6:22"), true, false],
    [
      "a goal no clock to choose answers",
      { ...five, goal: { which: { time: "9:00" } } },
      true,
      false,
    ],
  ];

  test.each(samples)("%s", (_, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(cycle.read(scene).ok).toBe(kind);
  });

  test("takes the moves, states and keys of the kind, and no other", () => {
    for (const move of [{ choose: "A" }, { choose: "x" }, { choose: "Clock0000012" }]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(true);
    }
    for (const move of [
      { choose: "A-9" },
      { choose: 1 },
      { choose: null },
      { choose: "A", more: 1 },
      { hop: { clock: "A", by: 1 } },
      {},
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    for (const state of [{}, { chosen: null }, { chosen: "y" }]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(true);
    }
    for (const state of [
      { chosen: 1 },
      { chosen: "A-9" },
      { chosen: ["y"] },
      { chosen: null, more: 1 },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
    for (const k of [[8, 0], [12, 30], [1, 30], ["D"], ["y"]] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(true);
    }
    for (const k of [
      [0, 0],
      [13, 0],
      [8, 15],
      [30, 8],
      [8],
      [8, 0, 0],
      ["A", "B"],
      ["A-9"],
      [],
      8,
      "8:00",
      "unreachable",
    ] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(false);
    }
  });
});

test("the handles file is the shell's handles, as they are, until the kind's drawing adds its own", () => {
  expect(handles).toEqual(shell);
});
