// The goals of the dial that count from clock to clock: how-long, the hours and minutes from a
// clock's time to another's, and next, the time on the "?" that closes a row of clocks.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { type Dial, maxTurn, minShown, minutesOn, rowStep, type Time } from "./dial.ts";
import { cycle } from "./index.ts";
import { type DialScene, type Move, onPage, onWheel, type State } from "./kind.ts";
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

const play = (scene: DialScene, ...moves: Move[]) =>
  moves.reduce((state: State, move) => {
    const played = cycle.play(scene, state, move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, cycle.start(scene));

type Clock = { id: string; time: string; swapped?: boolean };

// A dial of the rows given, on a face of numbers.
const dialOf = (...rows: Clock[][]) => ({
  face: "numbers",
  clocks: rows.flat(),
  rows: rows.map((row) => row.map((clock) => clock.id)),
});

// Two clocks, A and B, and the hours from the one to the other; A turns unless told not to.
const span = (
  from: string,
  to: string,
  operations: object | null = { hop: { clocks: ["A"] } },
) => ({
  dial: dialOf([
    { id: "A", time: from },
    { id: "B", time: to },
  ]),
  ...(operations === null ? {} : { operations }),
  goal: { "how-long": { from: "A", to: "B" } },
});

// A row of clocks named a, b, c and on, with the times given, and the goal of its next time.
const letters = ["a", "b", "c", "d", "e"];
const rowOf = (...times: string[]) => times.map((time, i) => ({ id: letters[i] as string, time }));
const row = (...times: string[]) => ({ dial: dialOf(rowOf(...times)), goal: { next: { row: 1 } } });

const hop = (clock: string, by: number): Move => ({ hop: { clock, by } });

const atRow = (message: string) => [{ path: "/goal/next/row", message }];
const closes = 'a row that its one clock with a "?" closes';
const enough = `a row of ${minShown} clocks or more before its "?", each with a time whose minutes count in fives`;
const oneStep = "a row whose clocks move on by one step, the same from each to the next";

describe("the minutes on from a time to another", () => {
  test("are counted round the face, past 12 to 1", () => {
    const cases: readonly (readonly [Time, Time, number])[] = [
      [[10, 30], [2, 30], 240],
      [[8, 0], [3, 0], 420],
      [[12, 0], [1, 0], 60],
      [[1, 0], [12, 0], 660],
      [[4, 0], [4, 0], 0],
      [[3, 0], [10, 30], 450],
      [[8, 35], [10, 20], 105],
      [[12, 55], [1, 5], 10],
      [[1, 5], [12, 55], 710],
    ];
    for (const [from, to, minutes] of cases) {
      expect(minutesOn(from, to), `${from} to ${to}`).toBe(minutes);
    }
  });
});

describe("the goal how-long", () => {
  test("gives the hours as the key, a number, with the two clocks and the hour of each hop", () => {
    expect(proofJson(prove(cycle, span("10:30", "2:30"), "0"))).toEqual({
      key: 4,
      asks: "value",
      witness: {
        from: "A",
        start: [10, 30],
        by: 4,
        lands: [11, 12, 1, 2],
        to: "B",
        end: [2, 30],
      },
    });
    // On clocks only to look at the key stands, and no state meets the goal.
    const look = span("11:00", "1:00", null);
    expect(proofJson(prove(cycle, look, "0"))).toMatchObject({ key: 2, asks: "value" });
    const scene = read(look);
    expect(cycle.hasGoal(scene)).toBe(true);
    expect(cycle.meets(scene, cycle.start(scene))).toBe(false);
  });

  test("counts from 1 hour to 11, every pair of hours a face has", () => {
    for (let from = 1; from <= 12; from += 1) {
      for (let hours = 1; hours < maxTurn; hours += 1) {
        const to = ((from - 1 + hours) % 12) + 1;
        const proof = proofJson(prove(cycle, span(`${from}:00`, `${to}:00`), "0"));
        expect(proof, `${from} to ${to}`).toMatchObject({ key: hours });
      }
    }
  });

  test("is met where its clock stands turned on by the very hours, never the other way round", () => {
    const scene = read(span("3:00", "10:00"));
    expect(cycle.meets(scene, cycle.start(scene))).toBe(false);
    expect(cycle.meets(scene, play(scene, hop("A", 7)))).toBe(true);
    expect(cycle.meets(scene, play(scene, hop("A", 6)))).toBe(false);
    expect(cycle.meets(scene, play(scene, hop("A", 8)))).toBe(false);
    // Five hours back the clock shows 10 o'clock too, and counts no hours on.
    expect(cycle.meets(scene, play(scene, hop("A", -5)))).toBe(false);
    const graph = stateGraph(cycle, span("3:00", "10:00"), "0");
    if (!graph.ok) throw new Error("no graph");
    const met = graph.graph.nodes.filter((node) => node.goal).map((node) => node.state);
    expect(met).toEqual([{ hops: { A: 7 } }]);
    expect(graph.graph.nodes[0]?.nearest).toBe(7);
  });

  test("is met whatever another clock that turns shows", () => {
    const scene = read({
      dial: dialOf([
        { id: "A", time: "6:30" },
        { id: "B", time: "9:30" },
        { id: "C", time: "1:00" },
      ]),
      operations: { hop: { clocks: ["A", "C"] } },
      goal: { "how-long": { from: "A", to: "B" } },
    });
    expect(cycle.meets(scene, play(scene, hop("C", 3)))).toBe(false);
    expect(cycle.meets(scene, play(scene, hop("C", 3), hop("A", 3)))).toBe(true);
  });

  test("refuses clocks of one time", () => {
    const other = "a clock that shows another time than the one the count starts from";
    const at = (message: string) => [{ path: "/goal/how-long/to", message }];
    expect(errorsOf(span("4:00", "4:00"))).toEqual(at(other));
    expect(errorsOf(span("12:30", "12:30"))).toEqual(at(other));
    const same = { ...span("4:00", "6:00"), goal: { "how-long": { from: "A", to: "A" } } };
    expect(errorsOf(same)).toEqual(at(other));
  });

  test("refuses a clock with no time to count, at its place, and members amiss", () => {
    const half = "a clock of the dial that shows a time whose minutes count in fives";
    const goal = (members: object) => ({ ...span("1:00", "3:00"), goal: { "how-long": members } });
    expect(errorsOf(span("?", "3:00", null))).toEqual([
      { path: "/goal/how-long/from", message: half },
    ]);
    expect(errorsOf(span("1:00", "3:12"))).toEqual([{ path: "/goal/how-long/to", message: half }]);
    expect(errorsOf(goal({ from: "A", to: "w" }))).toEqual([
      { path: "/goal/how-long/to", message: half },
    ]);
    expect(errorsOf(goal({ from: "A" }))).toEqual([
      { path: "/goal/how-long", message: 'the member "to" is missing' },
    ]);
    expect(errorsOf(goal({ from: "A", to: "B", hours: 2 }))).toEqual([
      { path: "/goal/how-long/hours", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf(goal({ from: 1, to: "B" }))).toEqual([
      { path: "/goal/how-long/from", message: "an ID of 1 to 12 letters and digits" },
    ]);
    // With a dial refused the goal's clocks are not looked up, and its own form is still read.
    const noDial = { dial: { face: "roman" }, goal: { "how-long": { from: "A", to: 2 } } };
    expect(errorsOf(noDial).map((error) => error.path)).toContain("/goal/how-long/to");
  });

  test("refuses a clock counted to that turns, and clocks to choose beside it", () => {
    expect(errorsOf(span("10:00", "3:00", { hop: { clocks: ["A", "B"] } }))).toEqual([
      { path: "/goal/how-long/to", message: "a clock that does not turn" },
    ]);
    expect(errorsOf(span("10:00", "3:00", { hop: { clocks: ["B"] } }))).toEqual([
      { path: "/goal/how-long/to", message: "a clock that does not turn" },
    ]);
    expect(errorsOf(span("10:00", "3:00", { choose: { among: ["A", "B"] } }))).toEqual([
      {
        path: "/goal/how-long",
        message: "a scene with no operation choose: how long it is, no clock shows",
      },
    ]);
    expect(read(span("10:00", "3:00", {})).among).toBeNull();
  });
});

describe("the step of a row", () => {
  const dial = (...times: string[]): Dial => read({ dial: dialOf(rowOf(...times)) }).dial;
  const stepOf = (...times: string[]) => {
    const read = dial(...times);
    return rowStep(read, read.rows[0] as readonly string[]);
  };

  test("is the minutes on from each clock to the next, with the last clock shown and the ?", () => {
    expect(stepOf("5:00", "8:00", "11:00", "?")).toEqual({ from: "c", asked: "d", step: 180 });
    expect(stepOf("4:30", "6:30", "8:30", "?")).toEqual({ from: "c", asked: "d", step: 120 });
    expect(stepOf("3:00", "8:00", "1:00", "?")).toEqual({ from: "c", asked: "d", step: 300 });
    expect(stepOf("10:00", "11:00", "12:00", "1:00", "?")).toEqual({
      from: "d",
      asked: "e",
      step: 60,
    });
    expect(stepOf("2:20", "2:35", "2:50", "?")).toEqual({ from: "c", asked: "d", step: 15 });
    expect(stepOf("1:00", "2:30", "4:00", "?")).toEqual({ from: "c", asked: "d", step: 90 });
    // Five minutes back are five short of a whole turn.
    expect(stepOf("1:10", "1:05", "1:00", "?")).toEqual({ from: "c", asked: "d", step: 715 });
    // A row that reads as going back by 3 hours goes on by 9.
    expect(stepOf("11:00", "8:00", "5:00", "?")).toEqual({ from: "c", asked: "d", step: 540 });
    // Six hours on and six back are one step.
    expect(stepOf("1:00", "7:00", "1:00", "?")).toEqual({ from: "c", asked: "d", step: 360 });
  });

  test("is none where the ? does not close the row, alone", () => {
    expect(stepOf("1:00", "2:00", "3:00", "4:00")).toBe(closes);
    expect(stepOf("?", "1:00", "2:00", "3:00")).toBe(closes);
    expect(stepOf("1:00", "?", "3:00", "4:00", "?")).toBe(closes);
    expect(stepOf("1:00")).toBe(closes);
  });

  test("is none where fewer clocks show it twice, or one shows no time a goal reads", () => {
    expect(stepOf("?")).toBe(enough);
    expect(stepOf("1:00", "?")).toBe(enough);
    expect(stepOf("1:00", "2:00", "?")).toBe(enough);
    expect(stepOf("1:12", "2:12", "3:12", "?")).toBe(enough);
    const swapped = read({
      dial: dialOf([
        { id: "a", time: "1:00" },
        { id: "b", time: "2:00", swapped: true },
        { id: "c", time: "3:00" },
        { id: "d", time: "?" },
      ]),
    }).dial;
    expect(rowStep(swapped, swapped.rows[0] as readonly string[])).toBe(enough);
  });

  test("is none where the clocks keep no one step", () => {
    expect(stepOf("1:00", "3:00", "6:00", "?")).toBe(oneStep);
    expect(stepOf("1:00", "3:00", "5:00", "8:00", "?")).toBe(oneStep);
    expect(stepOf("4:00", "4:00", "4:00", "?")).toBe(oneStep);
    expect(stepOf("1:00", "2:30", "3:00", "?")).toBe(oneStep);
    expect(stepOf("1:30", "2:30", "3:00", "?")).toBe(oneStep);
  });
});

describe("the goal next", () => {
  test("gives the time on the ? as the key, a step on from the last clock shown", () => {
    expect(proofJson(prove(cycle, row("5:00", "8:00", "11:00", "?"), "0"))).toEqual({
      key: [2, 0],
      asks: "values",
      witness: {
        asked: "d",
        from: "c",
        start: [11, 0],
        by: 3,
        lands: [12, 1, 2],
        time: [2, 0],
        long: 12,
        short: [2],
      },
    });
    expect(proofJson(prove(cycle, row("4:30", "6:30", "8:30", "?"), "0"))).toMatchObject({
      key: [10, 30],
      witness: { by: 2, lands: [9, 10], long: 6, short: [10, 11] },
    });
    // A row only to look at: no state meets the goal, and the key stands.
    const scene = read(row("5:00", "8:00", "11:00", "?"));
    expect(cycle.hasGoal(scene)).toBe(true);
    expect(cycle.meets(scene, cycle.start(scene))).toBe(false);
  });

  // The row of the task of the lambs over three clocks to choose from, and a clock that turns.
  const chosen = {
    dial: dialOf(
      rowOf("9:30", "11:30", "1:30", "?"),
      [
        { id: "x", time: "2:30" },
        { id: "y", time: "3:30" },
        { id: "z", time: "3:00" },
      ],
      [{ id: "T", time: "3:30" }],
    ),
    operations: { hop: { clocks: ["T"] }, choose: { among: ["x", "y", "z"] } },
    goal: { next: { row: 1 } },
  };

  test("gives the clock that shows the time as the key where the scene has clocks to choose", () => {
    expect(proofJson(prove(cycle, chosen, "0"))).toMatchObject({
      key: ["y"],
      asks: "parts",
      witness: { asked: "d", from: "c", by: 2, time: [3, 30] },
    });
    const scene = read(chosen);
    expect(cycle.meets(scene, play(scene, { choose: "x" }))).toBe(false);
    expect(cycle.meets(scene, play(scene, { choose: "y" }))).toBe(true);
    // The row's clocks do not turn, so a clock that turns beside them holds no choice back.
    expect(cycle.meets(scene, play(scene, hop("T", 2)))).toBe(false);
    expect(cycle.meets(scene, play(scene, hop("T", 2), { choose: "y" }))).toBe(true);
    const none = { ...chosen, operations: { choose: { among: ["x", "z"] } } };
    expect(errorsOf(none)).toEqual([
      {
        path: "/operations/choose/among",
        message: "one clock, and no more, that shows the time the goal asks",
      },
    ]);
  });

  test("reads a row by its place from the top, counted from 1", () => {
    const second = {
      dial: dialOf([{ id: "A", time: "7:00" }], rowOf("2:00", "6:00", "10:00", "?")),
      goal: { next: { row: 2 } },
    };
    expect(proofJson(prove(cycle, second, "0"))).toMatchObject({ key: [2, 0] });
    expect(errorsOf({ ...second, goal: { next: { row: 1 } } })).toEqual(atRow(closes));
    expect(errorsOf({ ...second, goal: { next: { row: 3 } } })).toEqual(atRow("a row of the dial"));
    const whole = atRow("a whole number from 1 to 4");
    expect(errorsOf({ ...second, goal: { next: { row: 0 } } })).toEqual(whole);
    expect(errorsOf({ ...second, goal: { next: { row: 5 } } })).toEqual(whole);
    expect(errorsOf({ ...second, goal: { next: { row: "2" } } })).toEqual(whole);
    expect(errorsOf({ ...second, goal: { next: {} } })).toEqual([
      { path: "/goal/next", message: 'the member "row" is missing' },
    ]);
    expect(errorsOf({ ...second, goal: { next: { row: 2, step: 4 } } })).toEqual([
      { path: "/goal/next/step", message: "no member of this name is allowed here" },
    ]);
    // With a dial refused the row is not looked up.
    expect(errorsOf({ dial: { face: "roman" }, goal: { next: { row: 1 } } })).not.toContainEqual(
      expect.objectContaining({ path: "/goal/next/row" }),
    );
  });

  test("refuses a row that moves on by no one step, in the words of the row's reading", () => {
    expect(errorsOf(row("1:00", "3:00", "6:00", "?"))).toEqual(atRow(oneStep));
    expect(errorsOf(row("4:00", "4:00", "4:00", "?"))).toEqual(atRow(oneStep));
    expect(errorsOf(row("1:00", "2:00", "?"))).toEqual(atRow(enough));
    expect(errorsOf(row("?", "1:00", "2:00", "3:00"))).toEqual(atRow(closes));
  });

  test("refuses a row with a clock that turns", () => {
    const turning = { ...row("1:00", "2:00", "3:00", "?"), operations: { hop: { clocks: ["b"] } } };
    expect(errorsOf(turning)).toEqual(atRow("a row none of whose clocks turns"));
  });
});

describe("the schema", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(cycleSchema());
  const sceneValid = ajv.compile({ $ref: schemaId(version) });

  const goal = (members: object) => ({ ...span("10:00", "3:00"), goal: { "how-long": members } });
  const next = (members: object) => ({
    ...row("1:00", "2:00", "3:00", "?"),
    goal: { next: members },
  });
  const choice = { choose: { among: ["A", "B"] } };

  // A scene, whether the schema takes it, and whether the kind reads it: the kind refuses some
  // that the schema takes, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["hours from a clock that turns to another", span("10:30", "2:30"), true, true],
    ["hours between clocks only to look at", span("10:30", "2:30", null), true, true],
    ["hours on a scene of no operation", span("10:30", "2:30", {}), true, true],
    ["hours with no clock to count to", goal({ from: "A" }), false, false],
    ["hours with no clock to count from", goal({ to: "B" }), false, false],
    ["hours with a member more", goal({ from: "A", to: "B", hours: 5 }), false, false],
    ["hours to an ID with a hyphen", goal({ from: "A", to: "B-1" }), false, false],
    ["hours beside clocks to choose", span("10:00", "3:00", choice), false, false],
    [
      "hours beside clocks to choose and a clock that turns",
      {
        ...span("10:00", "3:00", { hop: { clocks: ["A"] }, choose: { among: ["B", "C"] } }),
        dial: dialOf([
          { id: "A", time: "10:00" },
          { id: "B", time: "3:00" },
          { id: "C", time: "5:00" },
        ]),
      },
      false,
      false,
    ],
    [
      "hours beside another goal",
      {
        ...span("10:00", "3:00"),
        goal: {
          "how-long": { from: "A", to: "B" },
          read: { clock: "A" },
        },
      },
      false,
      false,
    ],
    ["hours and minutes between two clocks", span("10:00", "2:30", null), true, true],
    ["hours and minutes on a clock that turns by hours", span("10:00", "2:30"), true, false],
    ["minutes to a clock at 2:12", span("10:00", "2:12"), true, false],
    ["hours between clocks of one time", span("4:00", "4:00"), true, false],
    ["hours from a clock to itself", goal({ from: "A", to: "A" }), true, false],
    ["hours to a clock the dial lacks", goal({ from: "A", to: "w" }), true, false],
    ["hours to a clock that turns", span("10:00", "3:00", { hop: { clocks: ["B"] } }), true, false],
    ["a row of four", row("5:00", "8:00", "11:00", "?"), true, true],
    ["a row of five", row("10:00", "11:00", "12:00", "1:00", "?"), true, true],
    ["a row with no place", next({}), false, false],
    ["a row at place 0", next({ row: 0 }), false, false],
    ["a row at place 5", next({ row: 5 }), false, false],
    ["a row at a place not whole", next({ row: 1.5 }), false, false],
    ["a row by its clocks", next({ row: ["a", "b", "c", "d"] }), false, false],
    ["a row with a member more", next({ row: 1, step: 1 }), false, false],
    ["a row the dial lacks", next({ row: 2 }), true, false],
    ["a row of three", row("1:00", "2:00", "?"), true, false],
    ["a row with no ?", row("1:00", "2:00", "3:00", "4:00"), true, false],
    ["a row of two steps", row("1:00", "3:00", "6:00", "?"), true, false],
    [
      "a row with a clock that turns",
      { ...row("1:00", "2:00", "3:00", "?"), operations: { hop: { clocks: ["a"] } } },
      true,
      false,
    ],
  ];

  test.each(samples)("%s", (_, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(cycle.read(scene).ok).toBe(kind);
  });
});
