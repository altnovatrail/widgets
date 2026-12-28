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
  faceOf,
  gapPart,
  handPart,
  hands,
  hourAfter,
  hourPart,
  landings,
  maxClocks,
  maxTurn,
  shown,
  type Time,
  timeText,
  turned,
} from "./dial.ts";
import { cycle, limit, workLimit } from "./index.ts";
import { chosenOf, type DialScene, hopsOf, type Move, onDial, type State } from "./kind.ts";
import { maxTurning } from "./scene.ts";
import { cycleSchema, schemaId, version } from "./schema.ts";

const read = (input: unknown): DialScene => {
  const r = cycle.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  if (!onDial(r.scene)) throw new Error("no dial, where these tests read one");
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

type Clock = { id: string; time: string; face?: string; label?: string; swapped?: unknown };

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

// The key of the lesson: clock A turns from half past 9, the dough rises for 4 hours, and one of
// the three clocks to choose shows when it is ready.
const dough = {
  ...open,
  operations: { hop: { clocks: ["A"] }, choose: { among: ["x", "y", "z"] } },
  goal: { later: { from: "A", hours: [4] } },
};

// One clock that turns, and the hours a goal counts from it.
const turning = (time: string, goal: "later" | "earlier", ...hours: number[]) => ({
  dial: dialOf({ id: "A", time }),
  operations: { hop: { clocks: ["A"] } },
  goal: { [goal]: { from: "A", hours } },
});

const hop = (clock: string, by: number): Move => ({ hop: { clock, by } });

// A scene with one member left out.
const without = (scene: object, member: string) =>
  Object.fromEntries(Object.entries(scene).filter(([name]) => name !== member));

describe("the reading", () => {
  test("gives the dial, the clocks to choose among and the goal, with the time asked and the clock that shows it", () => {
    const scene = read(five);
    expect(scene.dial.face).toBe("numbers");
    expect(scene.dial.clocks[3]).toEqual({
      id: "D",
      face: null,
      time: [6, 30],
      label: "D",
      swapped: false,
    });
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
    expect(read(open)).toMatchObject({ turning: null, goal: null, time: null, answer: null });
  });

  test("gives the clocks that turn and a goal of hours, with the time it comes to and the hours signed", () => {
    expect(read(dough)).toMatchObject({
      turning: ["A"],
      among: ["x", "y", "z"],
      goal: { asks: "later", from: "A", hours: [4] },
      time: [1, 30],
      by: 4,
      answer: "y",
    });
    expect(read(turning("9:30", "later", 3, 2))).toMatchObject({
      among: null,
      goal: { asks: "later", from: "A", hours: [3, 2] },
      time: [2, 30],
      by: 5,
      answer: null,
    });
    expect(read(turning("2:00", "earlier", 3))).toMatchObject({ time: [11, 0], by: -3 });
    expect(read(five)).toMatchObject({ by: null });
    expect(read(one("8:00"))).toMatchObject({ turning: null, by: null });
  });

  test("turns a time by whole hours round past 12, and names the hour of each landing", () => {
    expect(turned([9, 30], 4)).toEqual([1, 30]);
    expect(turned([12, 0], 1)).toEqual([1, 0]);
    expect(turned([1, 0], -1)).toEqual([12, 0]);
    expect(turned([2, 0], -3)).toEqual([11, 0]);
    expect(turned([7, 30], 12)).toEqual([7, 30]);
    expect(turned([7, 30], -12)).toEqual([7, 30]);
    expect(landings([9, 30], 4)).toEqual([10, 11, 12, 1]);
    expect(landings([2, 0], -3)).toEqual([1, 12, 11]);
    expect(landings([12, 0], 1)).toEqual([1]);
    expect(landings([5, 0], 12)).toHaveLength(12);
    expect(landings([5, 0], -12).at(-1)).toBe(5);
    // A count that is no whole number ends at the last whole hop within it.
    expect(landings([9, 0], 1.5)).toEqual([10]);
    expect(landings([9, 0], -2.5)).toEqual([8, 7]);
    expect(landings([9, 0], 0)).toEqual([]);
  });

  test("gives a clock the face of its own, or the dial's", () => {
    const scene = read({
      dial: dialOf({ id: "T", time: "2:30", face: "ticks" }, { id: "A", time: "7:30" }),
    });
    const [task, option] = scene.dial.clocks;
    expect(task?.face).toBe("ticks");
    expect(option?.face).toBeNull();
    expect(scene.dial.clocks.map((clock) => faceOf(scene.dial, clock))).toEqual([
      "ticks",
      "numbers",
    ]);
    // A clock's own face is another than the dial's: one scene is written one way.
    expect(
      errorsOf({
        dial: dialOf({ id: "T", time: "2:30", face: "numbers" }, { id: "A", time: "7:30" }),
      }),
    ).toEqual([{ path: "/dial/clocks/0/face", message: "a face other than the dial's, or none" }]);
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
    expect(hands([6, 35])).toEqual({ long: 7, short: [6, 7] });
    expect(hands([12, 5])).toEqual({ long: 1, short: [12, 1] });
    // At any other minute the long hand points at no number.
    expect(() => hands([12, 22])).toThrow(RangeError);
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
    expect(clock({ face: "roman" })).toEqual([
      { path: "/dial/clocks/0/face", message: "one of numbers, quarters, ticks" },
    ]);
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
      { path: "/operations/hop", message: 'the member "clocks" is missing' },
    ]);
    expect(errorsOf({ ...open, operations: { hop: { clocks: [] } } })).toEqual([
      { path: "/operations/hop/clocks", message: "an array of 1 to 2 items" },
    ]);
    expect(errorsOf({ ...open, operations: { hop: { clocks: ["A", "x", "y"] } } })).toEqual([
      { path: "/operations/hop/clocks", message: "an array of 1 to 2 items" },
    ]);
    expect(errorsOf({ ...open, operations: { hop: { clocks: ["A", "A"] } } })).toEqual([
      { path: "/operations/hop/clocks/1", message: "a clock named once" },
    ]);
    expect(errorsOf({ ...open, operations: { turn: {} } })).toEqual([
      { path: "/operations/turn", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ ...open, goal: "read" })).toEqual([{ path: "/goal", message: "an object" }]);
    expect(errorsOf({ ...open, goal: {} })).toEqual([
      { path: "/goal", message: "one goal, of read, later, earlier, which, how-long, next" },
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
      { path: "/goal/which/time", message: 'a time whose minutes count in fives, as "6:35"' },
    ]);
    expect(errorsOf({ ...open, goal: { skip: { row: 0 } } })).toEqual([
      { path: "/goal/skip", message: "no member of this name is allowed here" },
      { path: "/goal", message: "one goal, of read, later, earlier, which, how-long, next" },
    ]);
    expect(errorsOf({ ...dough, goal: { later: { from: "A" } } })).toEqual([
      { path: "/goal/later", message: "its steps, in hours or in minutes, one of the two" },
    ]);
    expect(errorsOf({ ...dough, goal: { later: { from: "A", hours: [] } } })).toEqual([
      { path: "/goal/later/hours", message: "an array of 1 to 2 items" },
    ]);
    expect(errorsOf({ ...dough, goal: { later: { from: "A", hours: [1, 2, 1] } } })).toEqual([
      { path: "/goal/later/hours", message: "an array of 1 to 2 items" },
    ]);
    expect(errorsOf({ ...dough, goal: { earlier: { from: "A", hours: [2, 2] } } })).toEqual([
      { path: "/goal/earlier/hours", message: "an array of exactly 1 items" },
    ]);
    expect(errorsOf({ ...dough, goal: { later: { from: "A", hours: [0, 1.5] } } })).toEqual([
      { path: "/goal/later/hours/0", message: "a whole number from 1 to 12" },
      { path: "/goal/later/hours/1", message: "a whole number from 1 to 12" },
    ]);
    expect(errorsOf({ ...dough, goal: { later: { from: 1, hours: [13] } } })).toEqual([
      { path: "/goal/later/from", message: "an ID of 1 to 12 letters and digits" },
      { path: "/goal/later/hours/0", message: "a whole number from 1 to 12" },
    ]);
  });

  test("refuses a clock that cannot turn, and one both to turn and to choose", () => {
    const refused = (i: number) => ({
      path: `/operations/hop/clocks/${i}`,
      message: "a clock of the dial that shows a time whose minutes count in fives",
    });
    const dial = dialOf(
      { id: "n", time: "?" },
      { id: "s", time: "6:00", swapped: true },
      { id: "m", time: "6:22" },
      { id: "A", time: "9:30" },
      { id: "B", time: "9:00" },
    );
    const hops = (...clocks: string[]) => errorsOf({ dial, operations: { hop: { clocks } } });
    expect(hops("n", "s")).toEqual([refused(0), refused(1)]);
    expect(hops("A", "m")).toEqual([refused(1)]);
    expect(hops("A", "B")).toEqual([]);
    expect(hops("A", "w")).toEqual([
      { path: "/operations/hop/clocks/1", message: "a clock of the dial" },
    ]);
    expect(
      errorsOf({
        dial,
        operations: { hop: { clocks: ["B", "A"] }, choose: { among: ["m", "A", "B"] } },
      }),
    ).toEqual([
      { path: "/operations/choose/among/1", message: "a clock that does not turn" },
      { path: "/operations/choose/among/2", message: "a clock that does not turn" },
    ]);
    // Each list is checked whatever the other holds wrong.
    expect(
      errorsOf({ dial, operations: { hop: { clocks: ["n"] }, choose: { among: ["A"] } } }),
    ).toEqual([
      { path: "/operations/choose/among", message: "an array of 2 to 8 items" },
      refused(0),
    ]);
    expect(
      errorsOf({ dial, operations: { hop: { clocks: [] }, choose: { among: ["A", "w"] } } }),
    ).toEqual([
      { path: "/operations/hop/clocks", message: "an array of 1 to 2 items" },
      { path: "/operations/choose/among/1", message: "a clock of the dial" },
    ]);
  });

  test("refuses a goal that counts hours from a clock with no time to read, or past a whole turn", () => {
    const from = (time: string, swapped = false) =>
      errorsOf({
        dial: dialOf({ id: "A", time, swapped }),
        goal: { earlier: { from: "A", hours: [1] } },
      });
    const refused = [
      {
        path: "/goal/earlier/from",
        message: "a clock of the dial that shows a time whose minutes count in fives",
      },
    ];
    expect(from("?")).toEqual(refused);
    expect(from("6:22")).toEqual(refused);
    expect(from("6:00", true)).toEqual(refused);
    expect(from("6:00")).toEqual([]);
    expect(errorsOf({ ...one("6:00"), goal: { earlier: { from: "B", hours: [1] } } })).toEqual(
      refused,
    );
    expect(errorsOf(turning("9:00", "later", 8, 5))).toEqual([
      { path: "/goal/later/hours", message: "hours of 12 together at most, a whole turn" },
    ]);
    expect(errorsOf(turning("9:00", "later", 8, 4))).toEqual([]);
    expect(errorsOf(turning("9:00", "earlier", 12))).toEqual([]);
  });

  test("refuses a goal that reads a clock with no time to read", () => {
    const refused = [
      {
        path: "/goal/read/clock",
        message: "a clock of the dial that shows a time whose minutes count in fives",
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
    // Six hours on from half past 9 no clock of the three shows; four hours back, none either.
    expect(errorsOf({ ...dough, goal: { later: { from: "A", hours: [6] } } })).toEqual(refused);
    expect(errorsOf({ ...dough, goal: { earlier: { from: "A", hours: [4] } } })).toEqual(refused);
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
      { turn: 1 },
    ]) {
      expect(refusal(scene, start, move), JSON.stringify(move)).toBe("not-a-move");
    }
    expect(refusal(scene, start, { hop: 1 })).toBe("op-not-in-scene");
    expect(refusal(scene, start, hop("A", 1))).toBe("op-not-in-scene");
    expect(refusal(scene, start, { choose: "w" })).toBe("no-clock");
    expect(refusal(scene, start, { choose: "A" })).toBe("not-choosable");
  });

  test("on a scene that plays no choice: an empty state, no move to try, every tap refused", () => {
    const scene = read(one("8:00"));
    expect(cycle.start(scene)).toEqual({});
    expect(cycle.moves(scene, {})).toEqual([]);
    expect(refusal(scene, {}, { choose: "A" })).toBe("op-not-in-scene");
    expect(refusal(scene, {}, hop("A", 1))).toBe("op-not-in-scene");
    expect(refusal(scene, {}, { turn: 1 })).toBe("not-a-move");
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

  test("hop a clock that turns by whole hours, on and back, each clock with its own hours", () => {
    const scene = read({
      dial: dialOf({ id: "A", time: "11:00" }, { id: "B", time: "12:30" }),
      operations: { hop: { clocks: ["A", "B"] } },
    });
    const start = cycle.start(scene);
    expect(start).toEqual({ hops: { A: 0, B: 0 } });
    expect(play(scene, start, hop("A", 1))).toEqual({ hops: { A: 1, B: 0 } });
    expect(play(scene, start, hop("A", 1), hop("B", -3), hop("A", 4))).toEqual({
      hops: { A: 5, B: -3 },
    });
    expect(play(scene, start, hop("B", 2), hop("B", -2))).toEqual(start);
  });

  test("keep the choice through a hop and the hops through a choice", () => {
    const scene = read(dough);
    const start = cycle.start(scene);
    expect(start).toEqual({ hops: { A: 0 }, chosen: null });
    expect(play(scene, start, hop("A", 4), { choose: "y" })).toEqual({
      hops: { A: 4 },
      chosen: "y",
    });
    expect(play(scene, start, { choose: "x" }, hop("A", -1))).toEqual({
      hops: { A: -1 },
      chosen: "x",
    });
  });

  test("refuse a hop past a whole turn from the start, either way", () => {
    const scene = read(turning("3:00", "later", 1));
    const start = cycle.start(scene);
    const on = play(scene, start, hop("A", maxTurn));
    expect(on).toEqual({ hops: { A: 12 } });
    expect(refusal(scene, on, hop("A", 1))).toBe("too-far");
    expect(play(scene, on, hop("A", -12), hop("A", -12))).toEqual({ hops: { A: -12 } });
    expect(refusal(scene, { hops: { A: -12 } }, hop("A", -1))).toBe("too-far");
    expect(refusal(scene, { hops: { A: 7 } }, hop("A", 6))).toBe("too-far");
    expect(refusal(scene, { hops: { A: -7 } }, hop("A", -6))).toBe("too-far");
  });

  test("refuse a hop that is none, of no clock, and of a clock that does not turn", () => {
    const scene = read(dough);
    const start = cycle.start(scene);
    for (const move of [
      { hop: 1 },
      { hop: "A" },
      { hop: null },
      { hop: ["A", 1] },
      { hop: { clock: "A" } },
      { hop: { by: 1 } },
      { hop: { clock: "A", by: 0 } },
      { hop: { clock: "A", by: 13 } },
      { hop: { clock: "A", by: -13 } },
      { hop: { clock: "A", by: 0.5 } },
      { hop: { clock: "A", by: "1" } },
      { hop: { clock: 1, by: 1 } },
      { hop: { clock: "A", by: 1, more: 1 } },
      { hop: { clock: "A", by: 1 }, choose: "y" },
    ]) {
      expect(refusal(scene, start, move), JSON.stringify(move)).toBe("not-a-move");
    }
    expect(refusal(scene, start, hop("w", 1))).toBe("no-clock");
    expect(refusal(scene, start, hop("A-9", 1))).toBe("no-clock");
    expect(refusal(scene, start, hop("x", 1))).toBe("not-turning");
    const alone = read(turning("3:00", "later", 1));
    expect(refusal(alone, cycle.start(alone), { choose: "A" })).toBe("op-not-in-scene");
  });

  test("count as no hops what a state from outside holds that is no hours of a clock that turns", () => {
    const scene = read(dough);
    for (const state of [
      { hops: { A: 13 } },
      { hops: { A: -13 } },
      { hops: { A: 1.5 } },
      { hops: { A: "4" } },
      { hops: { x: 4 } },
      { hops: [4] },
      { hops: null },
      {},
      null,
    ]) {
      expect(hopsOf(scene, state as State, "A"), JSON.stringify(state)).toBe(0);
      expect(play(scene, state as State, hop("A", 1))).toEqual({ hops: { A: 1 }, chosen: null });
    }
    expect(hopsOf(scene, { hops: { A: 4, x: 2 } }, "A")).toBe(4);
    expect(hopsOf(scene, { hops: { A: 4, x: 2 } }, "x")).toBe(0);
    expect(hopsOf(scene, { hops: { A: -12 } }, "A")).toBe(-12);
    // A state of a scene that plays no hop holds none, whatever it says.
    expect(hopsOf(read(open), { hops: { A: 4 } }, "A")).toBe(0);
    expect(play(read(open), { hops: { A: 4 } } as State, { choose: "y" })).toEqual({ chosen: "y" });
  });

  test("are each clock that turns an hour on and an hour back, then each clock to choose", () => {
    const scene = read(dough);
    expect(cycle.moves(scene, cycle.start(scene))).toEqual([
      hop("A", 1),
      hop("A", -1),
      { choose: "x" },
      { choose: "y" },
      { choose: "z" },
    ]);
    const two = read({
      dial: dialOf({ id: "A", time: "11:00" }, { id: "B", time: "12:30" }),
      operations: { hop: { clocks: ["B", "A"] } },
    });
    expect(cycle.moves(two, cycle.start(two))).toEqual([
      hop("B", 1),
      hop("B", -1),
      hop("A", 1),
      hop("A", -1),
    ]);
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

  test("of hours is met where its clock stands turned by them, on for later and back for earlier", () => {
    const later = read(turning("3:00", "later", 7));
    const start = cycle.start(later);
    expect(cycle.meets(later, start)).toBe(false);
    expect(cycle.meets(later, play(later, start, hop("A", 6)))).toBe(false);
    expect(cycle.meets(later, play(later, start, hop("A", 7)))).toBe(true);
    // Five hours back the clock shows 10 o'clock too, and later is on.
    expect(cycle.meets(later, play(later, start, hop("A", -5)))).toBe(false);
    const earlier = read(turning("2:00", "earlier", 3));
    expect(cycle.meets(earlier, play(earlier, start, hop("A", -3)))).toBe(true);
    expect(cycle.meets(earlier, play(earlier, start, hop("A", 9)))).toBe(false);
    expect(cycle.meets(earlier, play(earlier, start, hop("A", 3)))).toBe(false);
    const steps = read(turning("9:30", "later", 3, 2));
    expect(cycle.meets(steps, play(steps, start, hop("A", 3)))).toBe(false);
    expect(cycle.meets(steps, play(steps, start, hop("A", 3), hop("A", 2)))).toBe(true);
    // A whole turn comes back to the clock's own time, and is met only once turned.
    const round = read(turning("4:30", "later", 12));
    expect(cycle.meets(round, start)).toBe(false);
    expect(cycle.meets(round, play(round, start, hop("A", 12)))).toBe(true);
    expect(cycle.meets(round, play(round, start, hop("A", -12)))).toBe(false);
  });

  test("of hours is met by the clock chosen while its clock stands at its start, never by a wrong one", () => {
    const scene = read(dough);
    const start = cycle.start(scene);
    const met = (...moves: Move[]) => cycle.meets(scene, play(scene, start, ...moves));
    // The state of the lesson's step: four hops on, no clock chosen.
    expect(play(scene, start, hop("A", 1), hop("A", 1), hop("A", 1), hop("A", 1))).toEqual({
      hops: { A: 4 },
      chosen: null,
    });
    expect(met(hop("A", 4))).toBe(true);
    expect(met(hop("A", 3))).toBe(false);
    expect(met(hop("A", 5))).toBe(false);
    expect(met(hop("A", -1))).toBe(false);
    expect(met({ choose: "y" })).toBe(true);
    expect(met({ choose: "x" })).toBe(false);
    expect(met(hop("A", 4), { choose: "y" })).toBe(true);
    expect(met(hop("A", 4), { choose: "x" })).toBe(false);
    expect(met(hop("A", 2), { choose: "y" })).toBe(false);
  });

  test("that reads a clock that turns is met by the choice only while the clock stands at its start", () => {
    const input = {
      dial: dialOf(
        { id: "A", time: "9:30" },
        { id: "x", time: "9:30" },
        { id: "y", time: "12:30" },
      ),
      operations: { hop: { clocks: ["A"] }, choose: { among: ["x", "y"] } },
      goal: { read: { clock: "A" } },
    };
    const scene = read(input);
    const start = cycle.start(scene);
    expect(scene).toMatchObject({ time: [9, 30], by: null, answer: "x" });
    expect(cycle.meets(scene, play(scene, start, { choose: "x" }))).toBe(true);
    // Turned three hours on, the clock shows half past 12, and neither choice answers the goal.
    expect(cycle.meets(scene, play(scene, start, hop("A", 3), { choose: "x" }))).toBe(false);
    expect(cycle.meets(scene, play(scene, start, hop("A", 3), { choose: "y" }))).toBe(false);
    expect(cycle.meets(scene, play(scene, start, hop("A", 3)))).toBe(false);
    expect(cycle.meets(scene, play(scene, start, hop("A", 3), { choose: "x" }, hop("A", -3)))).toBe(
      true,
    );
    expect(proofJson(prove(cycle, input, "0"))).toMatchObject({ key: ["x"] });
  });

  test("of hours from a clock that stands still is met by the choice alone, whatever else turns", () => {
    const scene = read({
      dial: dialOf(
        { id: "R", time: "10:00" },
        { id: "B", time: "10:00" },
        { id: "p", time: "1:00" },
        { id: "s", time: "12:00" },
      ),
      operations: { hop: { clocks: ["B"] }, choose: { among: ["p", "s"] } },
      goal: { later: { from: "R", hours: [3] } },
    });
    const start = cycle.start(scene);
    expect(cycle.meets(scene, play(scene, start, hop("B", 3)))).toBe(false);
    expect(cycle.meets(scene, play(scene, start, hop("B", 3), { choose: "p" }))).toBe(true);
    expect(cycle.meets(scene, play(scene, start, { choose: "s" }))).toBe(false);
  });

  test("of hours gives the time as the key, with the clock, its time, the hours and each landing", () => {
    expect(proofJson(prove(cycle, turning("10:30", "later", 2), "0"))).toEqual({
      key: [12, 30],
      asks: "values",
      witness: {
        from: "A",
        start: [10, 30],
        by: 2,
        lands: [11, 12],
        time: [12, 30],
        long: 6,
        short: [12, 1],
      },
    });
    expect(proofJson(prove(cycle, turning("2:00", "earlier", 3), "0"))).toEqual({
      key: [11, 0],
      asks: "values",
      witness: {
        from: "A",
        start: [2, 0],
        by: -3,
        lands: [1, 12, 11],
        time: [11, 0],
        long: 12,
        short: [11],
      },
    });
    expect(proofJson(prove(cycle, turning("9:30", "later", 3, 2), "0"))).toMatchObject({
      key: [2, 30],
      witness: { by: 5, lands: [10, 11, 12, 1, 2] },
    });
    // A clock only to look at: no state meets the goal, and the key stands.
    expect(
      proofJson(prove(cycle, without(turning("11:00", "later", 2), "operations"), "0")),
    ).toMatchObject({ key: [1, 0], asks: "values" });
  });

  test("of hours gives the clock that shows the time as the key where the scene has clocks to choose", () => {
    expect(proofJson(prove(cycle, dough, "0"))).toEqual({
      key: ["y"],
      asks: "parts",
      witness: {
        from: "A",
        start: [9, 30],
        by: 4,
        lands: [10, 11, 12, 1],
        time: [1, 30],
        long: 6,
        short: [1, 2],
        clocks: [
          { id: "x", shows: [2, 30] },
          { id: "y", shows: [1, 30] },
          { id: "z", shows: [1, 0] },
        ],
      },
    });
  });

  test("of hours: the solver's way to it is the hops, hour by hour, or the one tap", () => {
    const hops = stateGraph(cycle, turning("2:00", "earlier", 3), "0");
    if (!hops.ok) throw new Error("no graph");
    expect(hops.graph.nodes).toHaveLength(2 * maxTurn + 1);
    expect(hops.graph.nodes[0]?.nearest).toBe(3);
    const met = hops.graph.nodes.filter((node) => node.goal).map((node) => node.state);
    expect(met).toEqual([{ hops: { A: -3 } }]);
    const both = stateGraph(cycle, dough, "0");
    if (!both.ok) throw new Error("no graph");
    expect(both.graph.nodes).toHaveLength((2 * maxTurn + 1) * 4);
    expect(both.graph.nodes[0]?.nearest).toBe(1);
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
    "clocks-seeds-water-later": "12:30",
    "clocks-cat-nap-past-twelve": "1:00",
    "clocks-class-trip-five-hours": "A",
    "clocks-puzzle-three-hours": "12:00",
    "clocks-goats-fed-words": "2:00",
    "clocks-walk-then-rest": "2:30",
    "clocks-ferry-left-earlier": "10:00",
    "clocks-painting-began": "E",
    "clocks-bean-soak-earlier": "3:30",
    "clocks-train-set-off-ticks": "C",
    "clocks-band-plays-how-long": "4",
    "clocks-play-park-open": "5",
    "clocks-ship-at-sea-ticks": "7",
    "clocks-washing-dry-how-long": "4",
    "clocks-lamb-feeds-row": "10:30",
    "clocks-quarters-row-five-on": "6:00",
    "clocks-row-three-hours-on": "2:00",
    // Of grade 2, by minutes.
    "clocks-kite-went-up": "5:30",
    "clocks-bike-ride-hour-on": "11:00",
    "clocks-woods-walk-how-long": "1 hour 45 minutes",
    "clocks-pony-rides-row": "3:05",
    // Of grade 3, the twins of its tasks by hours and minutes.
    "clocks-cycle-rock-pool-sea": "6:15",
    "clocks-cycle-museum-rainy-day": "3 hours 45 minutes",
    "clocks-cycle-chick-first-crack": "8:45",
    "clocks-cycle-hut-clock-slow": "8:20",
    // Of grade 4, the twins of its tasks of clocks that go more wrong with every hour.
    "clocks-cycle-alarm-clock-beach-day": "6:45",
    "clocks-cycle-fox-photo-at-night": "6:00",
    "clocks-cycle-ship-cabin-apart": "3:45",
    "clocks-cycle-tower-seen-from-park": "4:30",
    // Of grade 5, the twins of its tasks of two wrong clocks.
    "clocks-cycle-twins-alarm-clocks": "1:20",
    "clocks-cycle-tin-and-cork-clock": "9",
    "clocks-cycle-submarine-both-slow": "3:50",
    "clocks-cycle-hill-hut-two-slow": "9:10",
  };

  test.each(Object.entries(tasks))("%s proves the task's key, %s", (task, key) => {
    const file = new URL(`./vectors/${task}.json`, import.meta.url);
    const vector = JSON.parse(readFileSync(file, "utf8")) as { scene: unknown; proof: Json };
    const proof = proofJson(prove(cycle, vector.scene, "0"));
    expect(proof).toEqual(vector.proof);
    const proved = (proof as { readonly key?: unknown }).key as
      | number
      | readonly (number | string)[];
    // Hours are the number the task's check holds; a time, and how long in hours and minutes, are
    // written as the task's option writes them; a clock is the option's letter.
    const [first, second] = typeof proved === "number" ? [String(proved)] : proved;
    const long = "how-long" in ((vector.scene as { readonly goal: object }).goal ?? {});
    const time = (hour: number, minutes: number) =>
      long ? `${hour} hour${hour === 1 ? "" : "s"} ${minutes} minutes` : timeText([hour, minutes]);
    const written = typeof first === "number" ? time(first, second as number) : first;
    expect(written).toBe(key);
  });

  test("every vector named by a task is of this table", { timeout: 60_000 }, () => {
    // The scenes of the lessons of grades 4 and 5 are named by the topic too, and are no tasks.
    const files = readdirSync(new URL("./vectors/", import.meta.url))
      .filter((file) => /^clocks-(?!\d)/.test(file))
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

  test("hold the most clocks that turn beside the rest to choose, under the longest IDs: every hour of a whole turn of each, either way", () => {
    const ids = ["a", "b", "c", "d", "e", "f", "g", "h"].map((letter) => letter.repeat(12));
    const turn = ids.slice(0, maxTurning);
    const among = ids.slice(maxTurning);
    const scene = {
      dial: {
        face: "numbers",
        clocks: ids.map((id, i) => ({ id, time: `${i + 1}:00` })),
        rows: [ids.slice(0, 4), ids.slice(4)],
      },
      operations: { hop: { clocks: turn }, choose: { among } },
      goal: { later: { from: ids[0], hours: [2] } },
    };
    const graph = stateGraph(cycle, scene, "0");
    const states = (2 * maxTurn + 1) ** maxTurning * (among.length + 1);
    expect(states).toBe(4375);
    expect(graph.ok && graph.graph.nodes.length).toBe(states);
    expect(states).toBeLessThan(limit);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit);
    // A clock more that turns would pass the limit of states.
    expect((2 * maxTurn + 1) ** (maxTurning + 1)).toBeGreaterThan(limit);
    expect(proofJson(prove(cycle, scene, "0"))).toMatchObject({ key: [ids[2]] });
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
    ["an operation of another name", { ...open, operations: { turn: {} } }, false, false],
    ["a hop with no clocks", { ...open, operations: { hop: {} } }, false, false],
    ["a hop of no clock", { ...open, operations: { hop: { clocks: [] } } }, false, false],
    [
      "three clocks that turn",
      { ...open, operations: { hop: { clocks: ["A", "x", "y"] } } },
      false,
      false,
    ],
    [
      "a hop of a clock twice",
      { ...open, operations: { hop: { clocks: ["A", "A"] } } },
      false,
      false,
    ],
    [
      "a hop's member more",
      { ...open, operations: { hop: { clocks: ["A"], by: 1 } } },
      false,
      false,
    ],
    ["a face of a clock's own of no kind", clock({ face: "roman" }), false, false],
    ["a goal of hours with no hours", { ...dough, goal: { later: { from: "A" } } }, false, false],
    ["a goal of hours with no clock", { ...dough, goal: { later: { hours: [4] } } }, false, false],
    ["a goal of no steps", { ...dough, goal: { later: { from: "A", hours: [] } } }, false, false],
    [
      "a goal of three steps on",
      { ...dough, goal: { later: { from: "A", hours: [1, 2, 1] } } },
      false,
      false,
    ],
    ["a goal of two steps back", turning("9:00", "earlier", 2, 1), false, false],
    ["a step of no hours", turning("9:00", "later", 0), false, false],
    ["a step of 13 hours", turning("9:00", "later", 13), false, false],
    ["a step of hours not whole", turning("9:00", "later", 1.5), false, false],
    [
      "a goal of hours with a member more",
      { ...dough, goal: { later: { from: "A", hours: [4], by: 4 } } },
      false,
      false,
    ],
    [
      "a goal of hours beside another",
      { ...dough, goal: { later: { from: "A", hours: [4] }, earlier: { from: "A", hours: [8] } } },
      false,
      false,
    ],
    ["a clock that turns and clocks to choose", dough, true, true],
    ["a clock that turns and no goal", without(dough, "goal"), true, true],
    [
      "a goal of hours on a clock only to look at",
      without(turning("9:00", "later", 3), "operations"),
      true,
      true,
    ],
    [
      "a goal of hours answered by a choice",
      { ...open, goal: { later: { from: "A", hours: [4] } } },
      true,
      true,
    ],
    ["two steps on", turning("9:30", "later", 3, 2), true, true],
    ["a step back", turning("2:00", "earlier", 3), true, true],
    ["a whole turn on", turning("2:00", "later", 12), true, true],
    ["a face of a clock's own", clock({ face: "ticks" }), true, true],
    ["a face of a clock's own that is the dial's", clock({ face: "numbers" }), true, false],
    [
      "two clocks that turn",
      {
        dial: dialOf({ id: "A", time: "9:30" }, { id: "B", time: "2:00" }),
        operations: { hop: { clocks: ["A", "B"] } },
      },
      true,
      true,
    ],
    [
      "a clock with a ? that turns",
      { ...clock({ time: "?" }), operations: { hop: { clocks: ["A"] } } },
      true,
      false,
    ],
    [
      "a clock at 6:22 that turns",
      { ...clock({ time: "6:22" }), operations: { hop: { clocks: ["A"] } } },
      true,
      false,
    ],
    [
      "a hop of a clock the dial lacks",
      { ...lone, operations: { hop: { clocks: ["w"] } } },
      true,
      false,
    ],
    [
      "a clock both to turn and to choose",
      { ...open, operations: { hop: { clocks: ["x"] }, choose: { among: ["x", "y"] } } },
      true,
      false,
    ],
    ["steps past a whole turn together", turning("9:00", "later", 8, 5), true, false],
    [
      "hours from a clock with a ?",
      { ...clock({ time: "?" }), goal: { later: { from: "A", hours: [1] } } },
      true,
      false,
    ],
    [
      "hours no clock to choose answers",
      { ...dough, goal: { later: { from: "A", hours: [6] } } },
      true,
      false,
    ],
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
    ["a goal of another name", { ...open, goal: { skip: { row: 0 } } }, false, false],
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
    for (const move of [
      { choose: "A" },
      { choose: "x" },
      { choose: "Clock0000012" },
      { hop: { clock: "A", by: 1 } },
      { hop: { clock: "A", by: -1 } },
      { hop: { clock: "T", by: 12 } },
      { hop: { clock: "T", by: -12 } },
      { hop: { clock: "T", by: 144 } },
      { suppose: { clock: "T", by: -6, hour: "kept" } },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(true);
    }
    for (const move of [
      { choose: "A-9" },
      { choose: 1 },
      { choose: null },
      { choose: "A", more: 1 },
      { hop: { clock: "A", by: 0 } },
      { hop: { clock: "A", by: 145 } },
      { hop: { clock: "A", by: -145 } },
      { hop: { clock: "A", by: 1.5 } },
      { hop: { clock: "A-9", by: 1 } },
      { hop: { clock: "A" } },
      { hop: { clock: "A", by: 1, more: 1 } },
      { hop: { clock: "A", by: 1 }, choose: "y" },
      { hop: "A" },
      { turn: { clock: "A", by: 1 } },
      { suppose: { clock: "T", by: -6 } },
      { suppose: { clock: "T", by: 0, hour: "kept" } },
      { suppose: { clock: "T", by: 1, hour: "moved" } },
      { suppose: { by: 1, hour: "kept" } },
      {},
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    for (const state of [
      {},
      { chosen: null },
      { chosen: "y" },
      { hops: { A: 0 } },
      { hops: { A: 4 }, chosen: null },
      { hops: { A: -12, B: 12 }, chosen: "y" },
      { hops: { T: 0 }, supposed: null },
      { hops: { T: 0 }, supposed: { clock: "T", by: -6, hour: "kept" } },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(true);
    }
    for (const state of [
      { chosen: 1 },
      { chosen: "A-9" },
      { chosen: ["y"] },
      { chosen: null, more: 1 },
      { hops: { A: 145 } },
      { hops: { A: -145 } },
      { hops: { A: 1.5 } },
      { hops: { A: "4" } },
      { hops: { "A-9": 4 } },
      { hops: [4] },
      { hops: { T: 0 }, supposed: { clock: "T", by: -6 } },
      { hops: { T: 0 }, supposed: "T" },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
    // A bare number is the hours of how long, or the date a page asks, up to the 31st; hours and
    // minutes that are no whole hours stand as a time does, and may be less than an hour.
    for (const k of [
      [8, 0],
      [12, 30],
      [1, 30],
      [8, 15],
      [0, 45],
      ["D"],
      ["y"],
      1,
      4,
      11,
      31,
    ] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(true);
    }
    for (const k of [
      [0, 0],
      [13, 0],
      [8, 60],
      [30, 8],
      [8],
      [8, 0, 0],
      ["A", "B", "C", "D"],
      ["A", "A"],
      ["A-9"],
      [],
      -1,
      481,
      1.5,
      "8:00",
      "unreachable",
    ] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(false);
    }
  });
});

test("the handles file opens with the shell's handles, as they are", () => {
  expect(handles.handles.slice(0, shell.handles.length)).toEqual(shell.handles);
});
