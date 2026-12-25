import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { cycle, limit, workLimit } from "./index.ts";
import { type Move, onWheel, type State } from "./kind.ts";
import { cycleSchema, schemaId, version } from "./schema.ts";
import {
  buttonParts,
  countPart,
  dateAt,
  dayAfter,
  dayPart,
  gapPart,
  landings,
  maxHops,
  monthHops,
  nearHops,
  pegPart,
  reserved,
  sheetAsked,
  sheetBeside,
  sheetPart,
  todayDate,
  toToday,
  weekDays,
} from "./wheel.ts";
import { dayChosen, pegOf } from "./wheelPlay.ts";
import type { WheelScene } from "./wheelScene.ts";

const read = (input: unknown): WheelScene => {
  const r = cycle.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  if (!onWheel(r.scene)) throw new Error("a dial, where these tests read a wheel");
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = cycle.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: WheelScene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = cycle.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const refusal = (scene: WheelScene, state: State, move: unknown) => {
  const played = cycle.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};

const names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const days = names.map((label) => ({
  id: label.slice(0, 3).toLowerCase(),
  label,
  short: label.slice(0, 3),
}));

const hop = (by: number): Move => ({ hop: { by } });

// A wheel of the week from Monday, with the members given.
const wheelOf = (members: object) => ({ wheel: { days, ...members } });

// The key of the lesson: today is Saturday, and Tom's kite party is 10 days after today.
const party = {
  ...wheelOf({ today: "sat", start: "sat", sheets: [{ at: "sat", tag: "today" }], dates: false }),
  operations: { hop: { week: true }, choose: {} },
  goal: { after: { days: 10 } },
};

// The fork of the lesson: the sheet shows yesterday, Monday, and the class is 2 days after today.
const swim = {
  ...wheelOf({ today: "tue", start: "mon", sheets: [{ at: "mon", tag: "yesterday" }] }),
  operations: { hop: {} },
  goal: { after: { days: 2 } },
};

// The task of two sheets: today the 6th, a Friday, and the trip on the 18th, its day asked.
const trip = {
  ...wheelOf({
    today: "fri",
    sheets: [
      { at: "fri", tag: "today", day: 6 },
      { tag: "trip", day: 18 },
    ],
    dates: true,
  }),
  operations: { hop: { week: true } },
  goal: { after: {} },
};

// A wheel that plays both operations, with no goal.
const open = { ...wheelOf({ today: "mon" }), operations: { hop: {}, choose: {} } };

describe("the reading", () => {
  test("gives the wheel, what it plays and the goal, with the day asked and the hops to it", () => {
    const scene = read(party);
    expect(scene.wheel.days).toHaveLength(weekDays);
    expect(scene.wheel.days[5]).toEqual({ id: "sat", label: "Saturday", short: "Sat" });
    expect(scene.wheel).toMatchObject({ today: "sat", start: "sat", dates: false });
    expect(scene.wheel.sheets).toEqual([{ at: "sat", tag: "today", day: null }]);
    expect(scene).toMatchObject({
      hop: { week: true },
      choose: true,
      goal: { asks: "after", days: 10 },
      by: 10,
      answer: "tue",
    });
  });

  test("starts the peg on today, with no sheet, no dates and nothing played, where the scene says none", () => {
    const scene = read(wheelOf({ today: "wed" }));
    expect(scene.wheel).toMatchObject({ today: "wed", start: "wed", sheets: [], dates: false });
    expect(scene).toMatchObject({ hop: null, choose: false, goal: null, by: null, answer: null });
    expect(read({ ...wheelOf({ today: "wed" }), operations: {} })).toMatchObject({
      hop: null,
      choose: false,
    });
    expect(read({ ...wheelOf({ today: "wed" }), operations: { hop: {} } }).hop).toEqual({
      week: false,
    });
    expect(
      read({ ...wheelOf({ today: "wed" }), operations: { hop: { week: false } } }).hop,
    ).toEqual({ week: false });
  });

  test("counts a goal from today wherever the peg starts: the hops are those to today and the goal's own", () => {
    expect(read(swim)).toMatchObject({ by: 3, answer: "thu" });
    const back = (start: string, count: number) =>
      read({ ...wheelOf({ today: "mon", start }), goal: { before: { days: count } } });
    expect(back("mon", 3)).toMatchObject({ by: -3, answer: "fri" });
    expect(back("sun", 3)).toMatchObject({ by: -2, answer: "fri" });
    expect(back("tue", 3)).toMatchObject({ by: -4, answer: "fri" });
    expect(toToday(read(swim).wheel)).toBe(1);
    expect(toToday(back("tue", 3).wheel)).toBe(-1);
    expect(toToday(back("mon", 3).wheel)).toBe(0);
  });

  test("counts the days of a goal that gives none from today's date to the date on the sheet asked", () => {
    const scene = read(trip);
    expect(scene).toMatchObject({ goal: { asks: "after", days: 12 }, by: 12, answer: "wed" });
    expect(sheetBeside(scene.wheel)).toEqual({ at: "fri", tag: "today", day: 6 });
    expect(sheetAsked(scene.wheel)).toEqual({ at: null, tag: "trip", day: 18 });
    // The sheet of yesterday dates today a day on from it, and the sheet of tomorrow a day back.
    const from = (sheet: object, goal: object) =>
      read({ ...wheelOf({ today: "fri", sheets: [sheet, { tag: "trip", day: 18 }] }), goal });
    expect(from({ at: "thu", tag: "yesterday", day: 5 }, { after: {} }).goal?.days).toBe(12);
    expect(from({ at: "sat", tag: "tomorrow", day: 7 }, { after: {} }).goal?.days).toBe(12);
    expect(from({ at: "sat", tag: "tomorrow", day: 25 }, { before: {} })).toMatchObject({
      goal: { asks: "before", days: 6 },
      answer: "sat",
    });
  });

  test("goes round the wheel past its last day to its first, and names the day of each hop", () => {
    const { wheel } = read(party);
    expect(dayAfter(wheel, "sat", 1)).toBe("sun");
    expect(dayAfter(wheel, "sun", 1)).toBe("mon");
    expect(dayAfter(wheel, "mon", -1)).toBe("sun");
    expect(dayAfter(wheel, "sat", 10)).toBe("tue");
    expect(dayAfter(wheel, "sat", -20)).toBe("sun");
    expect(dayAfter(wheel, "sat", 7)).toBe("sat");
    expect(landings(wheel, "sat", 3)).toEqual(["sun", "mon", "tue"]);
    expect(landings(wheel, "mon", -3)).toEqual(["sun", "sat", "fri"]);
    expect(landings(wheel, "sat", 10)).toHaveLength(10);
    expect(landings(wheel, "sat", 0)).toEqual([]);
  });

  test("names a day, a gap round past the last day, the sheets, the peg, the buttons and a cell of the strip by their parts", () => {
    const { wheel } = read(party);
    expect([dayPart("sat"), gapPart(wheel, "sat"), gapPart(wheel, "sun")]).toEqual([
      "sat",
      "sat-sun",
      "sun-mon",
    ]);
    expect([sheetPart("sat"), sheetPart(null), pegPart]).toEqual([
      "sheet-sat",
      "sheet-asked",
      "peg",
    ]);
    expect(buttonParts).toEqual({ back: "back", on: "on", week: "week" });
    expect([countPart(1), countPart(monthHops)]).toEqual(["count-1", "count-31"]);
    // No day takes a name of another part, or the head of one.
    const inOrder = (a: string, b: string) => Number(a > b) - Number(a < b);
    expect([pegPart, ...Object.values(buttonParts), "sheet", "asked"].sort(inOrder)).toEqual(
      [...reserved].sort(inOrder),
    );
  });

  test("dates the peg from the date on the sheet beside a day, within the dates a month may have", () => {
    const { wheel } = read(trip);
    expect(todayDate(wheel)).toBe(6);
    expect([0, 1, 12, 20, -5, 25].map((hops) => dateAt(wheel, hops))).toEqual([
      6, 7, 18, 26, 1, 31,
    ]);
    // The wheel knows no month: a count that leaves 1 to 31 is no date.
    expect([-6, -20, 26].map((hops) => dateAt(wheel, hops))).toEqual([null, null, null]);
    // The peg on the sheet of tomorrow stands on its date, and today is the day before.
    const shell = read(
      wheelOf({ today: "tue", start: "wed", sheets: [{ at: "wed", tag: "tomorrow", day: 17 }] }),
    ).wheel;
    expect(todayDate(shell)).toBe(16);
    expect([0, -1, -2].map((hops) => dateAt(shell, hops))).toEqual([17, 16, 15]);
    // Tomorrow the 1st leaves today no date of this month.
    const first = read(
      wheelOf({ today: "tue", sheets: [{ at: "wed", tag: "tomorrow", day: 1 }], dates: true }),
    ).wheel;
    expect(todayDate(first)).toBe(0);
    expect([0, 1].map((hops) => dateAt(first, hops))).toEqual([null, 1]);
    // No sheet with a date, no dates.
    expect(todayDate(read(party).wheel)).toBeNull();
    expect(dateAt(read(party).wheel, 3)).toBeNull();
    expect(todayDate(read(wheelOf({ today: "mon" })).wheel)).toBeNull();
  });

  test("refuses a start, a sheet and a count the schema cannot say, at its place", () => {
    expect(errorsOf(wheelOf({ today: "fri", start: "sun" }))).toEqual([
      { path: "/wheel/start", message: "today, the day before it or the day after" },
    ]);
    expect(errorsOf(wheelOf({ today: "fri", start: "tue" }))).toHaveLength(1);
    expect(errorsOf(wheelOf({ today: "sun", start: "mon" }))).toEqual([]);
    expect(errorsOf(wheelOf({ today: "mon", start: "sun" }))).toEqual([]);
    // With no today to stand near, a start and a sheet are held to the wheel alone.
    expect(
      errorsOf(wheelOf({ today: "x", start: "sun", sheets: [{ at: "wed", tag: "today" }] })),
    ).toEqual([{ path: "/wheel/today", message: "a day of the wheel" }]);
    // A day that is no text is no day of the wheel either.
    expect(errorsOf(wheelOf({ today: "mon", start: 1 }))).toEqual([
      { path: "/wheel/start", message: "a day of the wheel" },
    ]);
    expect(errorsOf({ wheel: [] })).toEqual([{ path: "/wheel", message: "an object" }]);
    expect(errorsOf({ wheel: { days } })).toEqual([
      { path: "/wheel", message: 'the member "today" is missing' },
    ]);
    expect(errorsOf({ ...wheelOf({ today: "mon" }), more: 1 })).toEqual([
      { path: "/more", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf(wheelOf({ today: "mon", sheets: [] }))).toEqual([
      { path: "/wheel/sheets", message: "an array of 1 to 2 items" },
    ]);
    expect(errorsOf(wheelOf({ today: "mon", sheets: ["today"] }))).toEqual([
      { path: "/wheel/sheets/0", message: "an object" },
    ]);
    expect(errorsOf({ wheel: { days: [...days.slice(0, 6), "sun"], today: "mon" } })).toEqual([
      { path: "/wheel/days/6", message: "an object" },
    ]);
    expect(errorsOf({ ...wheelOf({ today: "mon" }), operations: [] })).toEqual([
      { path: "/operations", message: "an object" },
    ]);
    expect(errorsOf({ ...wheelOf({ today: "mon" }), operations: { hop: 7 } })).toEqual([
      { path: "/operations/hop", message: "an object" },
    ]);
    expect(errorsOf({ ...wheelOf({ today: "mon" }), operations: { choose: true } })).toEqual([
      { path: "/operations/choose", message: "an object" },
    ]);
    expect(errorsOf({ ...wheelOf({ today: "mon" }), goal: [] })).toEqual([
      { path: "/goal", message: "an object" },
    ]);
    expect(errorsOf({ ...wheelOf({ today: "mon" }), goal: {} })).toEqual([
      { path: "/goal", message: "one goal, of after, before" },
    ]);
    expect(errorsOf({ ...wheelOf({ today: "mon" }), goal: { after: 3 } })).toEqual([
      { path: "/goal/after", message: "an object" },
    ]);
  });

  test("refuses a date asked that is today's, or the other way from the goal's, and takes any other of the month", () => {
    const asked = (today: number, day: number, goal?: object) =>
      errorsOf({
        ...wheelOf({
          today: "fri",
          sheets: [
            { at: "fri", tag: "today", day: today },
            { tag: "trip", day },
          ],
        }),
        ...(goal === undefined ? {} : { goal }),
      });
    const other = [
      {
        path: "/wheel/sheets/1/day",
        message: "a date other than today's, after it or before",
      },
    ];
    expect(asked(10, 10, { after: {} })).toEqual(other);
    expect(asked(1, 31, { after: {} })).toEqual([]);
    expect(asked(31, 1, { before: {} })).toEqual([]);
    // The wheel holds it with no goal to count it, too.
    expect(asked(10, 10)).toEqual(other);
    expect(asked(10, 11)).toEqual([]);
    // Which way the date lies is the goal's to say.
    expect(asked(10, 3, { after: {} })).toEqual([
      { path: "/wheel/sheets/1/day", message: "a date after today's" },
    ]);
    expect(asked(10, 18, { before: {} })).toEqual([
      { path: "/wheel/sheets/1/day", message: "a date before today's" },
    ]);
  });

  test("refuses a goal whose day the peg that hops starts on or cannot hop to", () => {
    const scene = (start: string, goal: object, operations: object) => ({
      ...wheelOf({ today: "mon", start }),
      operations,
      goal,
    });
    const from = (start: string, goal: object) => errorsOf(scene(start, goal, { hop: {} }));
    // A peg that stands still makes no count: a tap answers the goal, or the wheel is to look at.
    expect(read(scene("tue", { after: { days: 1 } }, { choose: {} }))).toMatchObject({
      by: 0,
      answer: "tue",
    });
    expect(read(scene("sun", { after: { days: 20 } }, {}))).toMatchObject({
      by: 21,
      answer: "sun",
    });
    expect(from("tue", { after: { days: 1 } })).toEqual([
      { path: "/wheel/start", message: "a start other than the day the goal counts to" },
    ]);
    expect(from("sun", { before: { days: 1 } })).toHaveLength(1);
    // A week on is the same day, and a count the peg does make.
    expect(from("mon", { after: { days: 7 } })).toEqual([]);
    expect(from("sun", { after: { days: 365 } })).toEqual([
      { path: "/goal/after", message: "a day within 365 days of the peg's start" },
    ]);
    expect(from("tue", { before: { days: 365 } })).toEqual([
      { path: "/goal/before", message: "a day within 365 days of the peg's start" },
    ]);
    expect(from("tue", { after: { days: 365 } })).toEqual([]);
    expect(from("mon", { before: { days: 365 } })).toEqual([]);
    expect(from("sun", { after: { days: 364 } })).toEqual([]);
  });

  test("lets the peg as far as the count needs: 20 days, 31 where the goal counts further, or 365", () => {
    const reach = (start: string, goal: object | undefined, operations: object = { hop: {} }) =>
      read({
        ...wheelOf({ today: "mon", start }),
        operations,
        ...(goal === undefined ? {} : { goal }),
      }).reach;
    expect(reach("mon", undefined)).toBe(nearHops);
    expect(reach("mon", { after: { days: 20 } })).toBe(nearHops);
    expect(reach("mon", { after: { days: 21 } })).toBe(monthHops);
    expect(reach("mon", { before: { days: 31 } })).toBe(monthHops);
    // Twenty days on from today are 21 from a peg that starts on yesterday.
    expect(reach("sun", { after: { days: 20 } })).toBe(monthHops);
    expect(reach("tue", { after: { days: 20 } })).toBe(nearHops);
    expect(reach("mon", { after: { days: 30 } }, { choose: {} })).toBe(monthHops);
    expect(reach("mon", { after: { days: 32 } })).toBe(maxHops);
    expect(reach("mon", { before: { days: 61 } })).toBe(maxHops);
    expect(reach("sun", { after: { days: 31 } })).toBe(maxHops);
  });
});

describe("the moves", () => {
  test("hop the peg by whole days, on and back, and keep the days from its start", () => {
    const scene = read(open);
    const start = cycle.start(scene);
    expect(start).toEqual({ hops: 0, chosen: null });
    expect(play(scene, start, hop(1))).toEqual({ hops: 1, chosen: null });
    expect(play(scene, start, hop(7), hop(1), hop(-3))).toEqual({ hops: 5, chosen: null });
    expect(play(scene, start, hop(20), hop(-20), hop(-20))).toEqual({ hops: -20, chosen: null });
    expect(pegOf(scene, play(scene, start, hop(-4)))).toBe(-4);
  });

  test("refuse a hop past 31 days from the start where the goal counts more than 20", () => {
    const scene = read({ ...open, goal: { after: { days: 30 } } });
    const start = cycle.start(scene);
    const far = play(scene, start, hop(31));
    expect(far).toEqual({ hops: 31, chosen: null });
    expect(refusal(scene, far, hop(1))).toBe("too-far");
    expect(play(scene, far, hop(-31), hop(-31))).toEqual({ hops: -31, chosen: null });
    expect(refusal(scene, { hops: -31, chosen: null }, hop(-7))).toBe("too-far");
    // The same hops from outside are none on a wheel whose peg goes 20 days.
    expect(pegOf(scene, { hops: 25 })).toBe(25);
    expect(pegOf(read(open), { hops: 25 })).toBe(0);
  });

  test("refuse a hop past 20 days from the start, either way", () => {
    const scene = read(open);
    const far = play(scene, cycle.start(scene), hop(20));
    expect(refusal(scene, far, hop(1))).toBe("too-far");
    expect(refusal(scene, cycle.start(scene), hop(21))).toBe("too-far");
    expect(refusal(scene, play(scene, far, hop(-7)), hop(8))).toBe("too-far");
    expect(refusal(scene, play(scene, cycle.start(scene), hop(-20)), hop(-1))).toBe("too-far");
    expect(play(scene, far, hop(-20), hop(-20))).toEqual({ hops: -20, chosen: null });
  });

  test("choose a day, move the choice, and let it go by a second tap, through the hops", () => {
    const scene = read(open);
    const chosen = play(scene, cycle.start(scene), { choose: "wed" });
    expect(chosen).toEqual({ hops: 0, chosen: "wed" });
    expect(play(scene, chosen, hop(2))).toEqual({ hops: 2, chosen: "wed" });
    expect(play(scene, chosen, { choose: "sun" })).toEqual({ hops: 0, chosen: "sun" });
    expect(play(scene, chosen, hop(2), { choose: "wed" })).toEqual({ hops: 2, chosen: null });
    expect(dayChosen(scene, chosen)).toBe("wed");
  });

  test("refuse what is no move, a move the scene does not play and a tap on no day", () => {
    const scene = read(open);
    const start = cycle.start(scene);
    for (const move of [
      hop(0),
      hop(366),
      hop(-366),
      hop(1.5),
      { hop: {} },
      { hop: { by: 1, more: 1 } },
      { hop: { clock: "mon", by: 1 } },
      { hop: 1 },
      { hop: null },
      { choose: 1 },
      { choose: null },
      { hop: { by: 1 }, choose: "mon" },
      { turn: { by: 1 } },
      {},
      [],
      "hop",
      null,
    ]) {
      expect(refusal(scene, start, move), JSON.stringify(move)).toBe("not-a-move");
    }
    expect(refusal(scene, start, { choose: "monday" })).toBe("no-day");
    expect(refusal(scene, start, { choose: "peg" })).toBe("no-day");
    const still = read(wheelOf({ today: "mon" }));
    expect(cycle.start(still)).toEqual({});
    expect(refusal(still, {}, hop(1))).toBe("op-not-in-scene");
    expect(refusal(still, {}, { choose: "mon" })).toBe("op-not-in-scene");
    expect(cycle.moves(still, {})).toEqual([]);
  });

  test("give a state a member only for an operation the scene plays", () => {
    const hops = read({ ...wheelOf({ today: "mon" }), operations: { hop: {} } });
    expect(play(hops, cycle.start(hops), hop(3))).toEqual({ hops: 3 });
    expect(refusal(hops, cycle.start(hops), { choose: "mon" })).toBe("op-not-in-scene");
    const taps = read({ ...wheelOf({ today: "mon" }), operations: { choose: {} } });
    expect(play(taps, cycle.start(taps), { choose: "fri" })).toEqual({ chosen: "fri" });
    expect(refusal(taps, cycle.start(taps), hop(1))).toBe("op-not-in-scene");
  });

  test("count as none what a state from outside holds that is no days of the peg and no day of the wheel", () => {
    const scene = read(open);
    for (const state of [
      { hops: 21 },
      { hops: -21 },
      { hops: 1.5 },
      { hops: "3" },
      { hops: { mon: 3 } },
      {},
      null,
      [],
      3,
    ]) {
      expect(pegOf(scene, state), JSON.stringify(state)).toBe(0);
    }
    for (const state of [{ chosen: "monday" }, { chosen: 1 }, { chosen: null }, {}, null]) {
      expect(dayChosen(scene, state), JSON.stringify(state)).toBeNull();
    }
    // A state of a scene that plays neither holds neither, whatever it says.
    const still = read(wheelOf({ today: "mon" }));
    expect(pegOf(still, { hops: 3 })).toBe(0);
    expect(dayChosen(still, { chosen: "mon" })).toBeNull();
    // A move from such a state starts from none.
    expect(play(scene, { hops: 99, chosen: "x" } as State, hop(1))).toEqual({
      hops: 1,
      chosen: null,
    });
  });

  test("are a day on and a day back, then each day to choose, and no week at once", () => {
    expect(cycle.moves(read(party), {})).toEqual([
      hop(1),
      hop(-1),
      ...days.map((day) => ({ choose: day.id })),
    ]);
    expect(cycle.moves(read(swim), {})).toEqual([hop(1), hop(-1)]);
    expect(
      cycle.moves(read({ ...wheelOf({ today: "mon" }), operations: { choose: {} } }), {}),
    ).toEqual(days.map((day) => ({ choose: day.id })));
  });
});

describe("the goal", () => {
  test("is met where the peg stands hopped by the very days counted, never the other way round or a week short", () => {
    const scene = read(party);
    const start = cycle.start(scene);
    expect(cycle.hasGoal(scene)).toBe(true);
    expect(cycle.meets(scene, start)).toBe(false);
    // Ten taps of «+1» and one of «+7» with three of «+1» reach the one state of the step.
    const taps = play(scene, start, ...Array.from({ length: 10 }, () => hop(1)));
    const week = play(scene, start, hop(7), hop(1), hop(1), hop(1));
    expect(taps).toEqual({ hops: 10, chosen: null });
    expect(week).toEqual(taps);
    expect(cycle.meets(scene, taps)).toBe(true);
    // Tuesday three days on, four days back and seventeen on is the same day, and no ten days.
    for (const by of [3, -4, 17, -11, -18, 9, 11]) {
      expect(cycle.meets(scene, play(scene, start, hop(by))), String(by)).toBe(false);
    }
  });

  test("of the fork is met by the hop to today and the two days on alone", () => {
    const scene = read(swim);
    const start = cycle.start(scene);
    expect(play(scene, start, hop(2))).toEqual({ hops: 2 });
    expect(cycle.meets(scene, play(scene, start, hop(2)))).toBe(false);
    expect(play(scene, start, hop(-2))).toEqual({ hops: -2 });
    expect(cycle.meets(scene, play(scene, start, hop(-2)))).toBe(false);
    expect(play(scene, start, hop(1), hop(2))).toEqual({ hops: 3 });
    expect(cycle.meets(scene, play(scene, start, hop(1), hop(2)))).toBe(true);
  });

  test("is met by the day chosen while the peg stands at its start, never by a wrong one", () => {
    const scene = read(party);
    const start = cycle.start(scene);
    expect(cycle.meets(scene, play(scene, start, { choose: "tue" }))).toBe(true);
    expect(cycle.meets(scene, play(scene, start, { choose: "mon" }))).toBe(false);
    // The right day chosen beside a peg part of the way says two things.
    expect(cycle.meets(scene, play(scene, start, { choose: "tue" }, hop(3)))).toBe(false);
    // The peg rightly hopped meets it beside the right day, and never beside a wrong one.
    expect(cycle.meets(scene, play(scene, start, { choose: "tue" }, hop(10)))).toBe(true);
    expect(cycle.meets(scene, play(scene, start, { choose: "mon" }, hop(10)))).toBe(false);
  });

  test("gives the day as the key, by its part, with the count from today and the hops from the peg's start", () => {
    expect(proofJson(prove(cycle, party, "0"))).toEqual({
      key: ["tue"],
      asks: "parts",
      witness: {
        from: "sat",
        by: 10,
        lands: ["sun", "mon", "tue", "wed", "thu", "fri", "sat", "sun", "mon", "tue"],
        day: "tue",
        start: "sat",
        hops: 10,
      },
    });
    expect(proofJson(prove(cycle, swim, "0"))).toEqual({
      key: ["thu"],
      asks: "parts",
      witness: { from: "tue", by: 2, lands: ["wed", "thu"], day: "thu", start: "mon", hops: 3 },
    });
    // A wheel only to look at has its key all the same, and no state that meets it.
    const look = { ...wheelOf({ today: "mon" }), goal: { before: { days: 3 } } };
    expect(proofJson(prove(cycle, look, "0"))).toMatchObject({
      key: ["fri"],
      witness: { from: "mon", by: -3, lands: ["sun", "sat", "fri"], start: "mon", hops: -3 },
    });
    expect(cycle.meets(read(look), cycle.start(read(look)))).toBe(false);
  });

  test("the solver's fewest way to a day more than a week on walks day by day, to the state a week at once reaches too", () => {
    const graph = stateGraph(cycle, party, "0");
    if (!graph.ok) throw new Error("no graph");
    expect(graph.graph.nodes).toHaveLength((2 * nearHops + 1) * (weekDays + 1));
    // One tap on the day, or ten hops: the nearest state that meets the goal is a tap away.
    expect(graph.graph.nodes[0]?.nearest).toBe(1);
    const hops = { ...party, operations: { hop: { week: true } } };
    const walked = stateGraph(cycle, hops, "0");
    if (!walked.ok) throw new Error("no graph");
    expect(walked.graph.nodes).toHaveLength(2 * nearHops + 1);
    expect(walked.graph.nodes[0]?.nearest).toBe(10);
    const met = walked.graph.nodes.filter((node) => node.goal);
    expect(met.map((node) => node.state)).toEqual([{ hops: 10 }]);
    const way: Json[] = [];
    for (let node = met[0]; node?.parent; node = walked.graph.nodes[node.parent.from]) {
      way.unshift(node.parent.move);
    }
    expect(way).toEqual(Array.from({ length: 10 }, () => hop(1)));
    const scene = read(hops);
    const start = cycle.start(scene);
    expect(play(scene, start, hop(7), hop(1), hop(1), hop(1))).toEqual(met[0]?.state);
    // Twelve days on are twelve hops on, never two weeks and two days back.
    const twelve = stateGraph(cycle, { ...hops, goal: { after: { days: 12 } } }, "0");
    expect(twelve.ok && twelve.graph.nodes[0]?.nearest).toBe(12);
  });

  test("none: nothing to prove, and no state meets it", () => {
    const scene = read(open);
    expect(cycle.hasGoal(scene)).toBe(false);
    expect(cycle.meets(scene, play(scene, cycle.start(scene), { choose: "mon" }))).toBe(false);
    expect(cycle.asks?.(scene)).toEqual({ key: "fewest" });
    expect(proofJson(prove(cycle, open, "0"))).toEqual({ undecided: "no-goal" });
  });
});

describe("a wheel of the months", () => {
  const year = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const months = year.map((label) => ({ id: label.toLowerCase(), label, short: label }));
  const longest = months.map((month, i) => ({
    ...month,
    id: `m${String(i).padStart(11, "0")}`,
  }));
  const of = (wheel: object, more: object = {}) => ({ wheel: { months, ...wheel }, ...more });
  const hopping = { operations: { hop: {}, choose: {} } };

  test("counts round past December and back past January, by the places it lays", () => {
    const { wheel } = read(of({ today: "oct" }));
    expect(wheel.unit).toBe("month");
    expect(landings(wheel, "oct", 5)).toEqual(["nov", "dec", "jan", "feb", "mar"]);
    expect(dayAfter(wheel, "feb", -3)).toBe("nov");
    expect(dayAfter(wheel, "apr", 12)).toBe("apr");
    expect(gapPart(wheel, "dec")).toBe("dec-jan");
    expect(toToday(read(of({ today: "jan", start: "dec" })).wheel)).toBe(1);
    expect(toToday(read(of({ today: "dec", start: "jan" })).wheel)).toBe(-1);
  });

  test("asks a month so many after today or before, a year among them, and tells the witness by it", () => {
    const scene = read(of({ today: "apr" }, { ...hopping, goal: { after: { months: 17 } } }));
    expect(scene).toMatchObject({ by: 17, answer: "sep", reach: 20 });
    expect(cycle.asks?.(scene)).toMatchObject({
      parts: ["sep"],
      witness: { month: "sep", by: 17 },
    });
    const start = cycle.start(scene);
    expect(cycle.meets(scene, play(scene, start, { hop: { by: 17 } }))).toBe(true);
    // The same month a year short is no 17 months.
    expect(cycle.meets(scene, play(scene, start, { hop: { by: 5 } }))).toBe(false);
    expect(refusal(scene, start, { hop: { by: 21 } })).toBe("too-far");
    expect(refusal(scene, start, { choose: "sat" })).toBe("no-month");
  });

  test("holds a start and a sheet to the months beside today, in words of months", () => {
    expect(errorsOf(of({ today: "jan", start: "mar" }))).toEqual([
      { path: "/wheel/start", message: "today, the month before it or the month after" },
    ]);
    expect(errorsOf(of({ today: "sat" }))).toEqual([
      { path: "/wheel/today", message: "a month of the wheel" },
    ]);
  });

  test("keeps within the limits at its furthest, beside a month to choose", () => {
    const graph = stateGraph(
      cycle,
      {
        wheel: { months: longest, today: longest[0]?.id as string },
        ...hopping,
        goal: { after: { months: nearHops } },
      },
      "0",
    );
    const states = (2 * nearHops + 1) * (12 + 1);
    expect(states).toBe(533);
    expect(graph.ok && graph.graph.nodes.length).toBe(states);
    expect(states).toBeLessThan(limit);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 10);
  });
});

describe("the tasks of the topic", () => {
  // The key of each task's answer slot in the module, as its option is written.
  const tasks: Readonly<Record<string, string>> = {
    "calendar-kite-show-tomorrow-sheet": "Thursday",
    "calendar-bike-ride-nine-days-before": "Tuesday",
    "calendar-swim-badge-five-months": "March",
    "calendar-boat-seventeen-months": "September",
    "calendar-bulbs-flower-four-months": "June",
    "calendar-jigsaw-april-five-months-before": "November",
    "calendar-sunflower-seed-three-months-before": "May",
    "calendar-play-twelve-days": "Tuesday",
    "calendar-dad-home-sixteen-days": "Saturday",
    "calendar-match-three-days-on": "Saturday",
    "calendar-kitten-three-days-ago": "Friday",
    "calendar-aunt-six-days-ago": "Thursday",
    "calendar-tooth-yesterday-words": "Sunday",
    "calendar-grandpa-two-days-on": "Saturday",
    "calendar-shell-tomorrow-sheet": "Monday",
    "calendar-yesterday-sheet-tomorrow": "Monday",
    "calendar-trip-second-sheet": "Wednesday",
    // Of grade 3, the twins of its tasks across months.
    "calendar-cycle-big-wheel-september-to-october": "Wednesday",
    "calendar-cycle-farm-cheese-hundred-days": "Sunday",
    "calendar-cycle-snow-hut-built-in-december": "Monday",
    // Of grade 4, the twins of its tasks over a year and over 29 February.
    "calendar-cycle-first-strawberries": "Friday",
    "calendar-cycle-bees-fly-out-after-snow": "Saturday",
  };

  test.each(Object.entries(tasks))("%s proves the task's key, %s", (task, key) => {
    const file = new URL(`./vectors/${task}.json`, import.meta.url);
    const vector = JSON.parse(readFileSync(file, "utf8")) as { scene: unknown; proof: Json };
    const proof = proofJson(prove(cycle, vector.scene, "0"));
    expect(proof).toEqual(vector.proof);
    const [part] = (proof as { readonly key: readonly string[] }).key;
    // The key is the day's part, and the task's option the day's name.
    const { wheel } = read(vector.scene);
    expect(wheel.days.find((day) => dayPart(day.id) === part)?.label).toBe(key);
  });

  test("every vector of a wheel named by a task is of this table", { timeout: 60_000 }, () => {
    const dir = new URL("./vectors/", import.meta.url);
    const wheels = readdirSync(dir)
      .filter((file) => file.startsWith("calendar-"))
      .filter((file) => {
        const vector = JSON.parse(readFileSync(new URL(file, dir), "utf8")) as { scene: object };
        return "wheel" in vector.scene;
      })
      .map((file) => file.replace(/\.json$/, ""));
    expect(new Set(wheels)).toEqual(new Set(Object.keys(tasks)));
  });
});

describe("the limits", () => {
  test("hold every day the peg stands hopped, either way, beside every day chosen and none, under the longest IDs", () => {
    const long = days.map((day, i) => ({ ...day, id: `${"abcdefg"[i]}`.repeat(12) }));
    const scene = {
      wheel: { days: long, today: long[0]?.id },
      operations: { hop: { week: true }, choose: {} },
      goal: { after: { days: 27 } },
    };
    const graph = stateGraph(cycle, scene, "0");
    const states = (2 * monthHops + 1) * (weekDays + 1);
    expect(states).toBe(504);
    expect(graph.ok && graph.graph.nodes.length).toBe(states);
    expect(states).toBeLessThan(limit);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 10);
    expect(proofJson(prove(cycle, scene, "0"))).toMatchObject({ key: [long[6]?.id] });
  });
});

describe("the schema", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(cycleSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  const lone = wheelOf({ today: "mon" });
  const day = (i: number, members: object) => ({
    wheel: { days: days.map((d, at) => (at === i ? { ...d, ...members } : d)), today: "tue" },
  });
  const sheets = (...list: object[]) => wheelOf({ today: "mon", sheets: list });
  const hopped = { operations: { hop: {} } };
  const dial = { dial: { face: "numbers", clocks: [{ id: "A", time: "9:00" }], rows: [["A"]] } };
  const two = {
    dial: {
      face: "numbers",
      clocks: [
        { id: "A", time: "9:00" },
        { id: "B", time: "10:00" },
      ],
      rows: [["A", "B"]],
    },
  };

  // A scene, whether the schema takes it, and whether the kind reads it. The kind refuses some
  // that the schema takes — two days of one name, a start far from today —, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the key of the lesson", party, true, true],
    ["the fork of the lesson", swim, true, true],
    ["two sheets, one asked", trip, true, true],
    ["a wheel alone", lone, true, true],
    ["a wheel that plays both", open, true, true],
    ["no operation", { ...lone, operations: {} }, true, true],
    ["a week not hopped at once", { ...lone, operations: { hop: { week: false } } }, true, true],
    ["a goal of days before", { ...lone, goal: { before: { days: 20 } } }, true, true],
    ["an ID of twelve letters and digits", day(0, { id: "Monday000012" }), true, true],
    ["an ID of one letter", day(0, { id: "M" }), true, true],
    ["a name of 24 characters", day(0, { label: "x".repeat(24) }), true, true],
    ["a short name of 4 characters", day(0, { short: "Mon." }), true, true],
    ["a sheet with a date", sheets({ at: "mon", tag: "today", day: 31 }), true, true],
    [
      "dates from a sheet's date",
      wheelOf({ today: "mon", sheets: [{ at: "sun", tag: "yesterday", day: 1 }], dates: true }),
      true,
      true,
    ],
    ["no wheel and no dial", {}, false, false],
    ["a wheel beside a dial", { ...lone, ...dial }, false, false],
    ["a member more", { ...lone, more: 1 }, false, false],
    ["a wheel's member more", wheelOf({ today: "mon", month: "May" }), false, false],
    ["no today", { wheel: { days } }, false, false],
    ["no days", { wheel: { today: "mon" } }, false, false],
    ["six days", { wheel: { days: days.slice(0, 6), today: "mon" } }, false, false],
    ["eight days", { wheel: { days: [...days, days[0]], today: "mon" } }, false, false],
    ["an ID that starts with a digit", day(0, { id: "1st" }), false, false],
    ["an ID with a hyphen", day(0, { id: "mon-day" }), false, false],
    ["an ID of thirteen", day(0, { id: "Monday0000123" }), false, false],
    ...reserved.map((name) => [`a day named ${name}`, day(0, { id: name }), false, false] as const),
    ["an empty name", day(0, { label: "" }), false, false],
    ["a name of 25", day(0, { label: "x".repeat(25) }), false, false],
    ["no short name", day(0, { short: "" }), false, false],
    ["a short name of 5", day(0, { short: "Monda" }), false, false],
    ["a day's member more", day(0, { rest: true }), false, false],
    [
      "a day with no name",
      { wheel: { days: [{ id: "mon", short: "M" }, ...days.slice(1)], today: "tue" } },
      false,
      false,
    ],
    ["a today that is no ID", wheelOf({ today: "to-day" }), false, false],
    ["no sheet in the list", wheelOf({ today: "mon", sheets: [] }), false, false],
    [
      "three sheets",
      sheets({ at: "mon", tag: "a", day: 1 }, { tag: "b", day: 2 }, { tag: "c", day: 3 }),
      false,
      false,
    ],
    ["a sheet with no tag", sheets({ at: "mon" }), false, false],
    ["a sheet with an empty tag", sheets({ at: "mon", tag: "" }), false, false],
    ["a sheet with a tag of 13", sheets({ at: "mon", tag: "x".repeat(13) }), false, false],
    ["a sheet of the 0th", sheets({ at: "mon", tag: "today", day: 0 }), false, false],
    ["a sheet of the 32nd", sheets({ at: "mon", tag: "today", day: 32 }), false, false],
    ["a sheet's member more", sheets({ at: "mon", tag: "today", month: 5 }), false, false],
    ["a sheet by no day and with no date", sheets({ tag: "trip" }), false, false],
    ["dates as a word", wheelOf({ today: "mon", dates: "yes" }), false, false],
    ["a week as a word", { ...lone, operations: { hop: { week: 1 } } }, false, false],
    ["a hop's member more", { ...lone, operations: { hop: { by: 1 } } }, false, false],
    [
      "a hop of clocks on a wheel",
      { ...lone, operations: { hop: { clocks: ["mon"] } } },
      false,
      false,
    ],
    [
      "a choice among days",
      { ...lone, operations: { choose: { among: ["mon", "tue"] } } },
      false,
      false,
    ],
    ["an operation of another name", { ...lone, operations: { turn: {} } }, false, false],
    ["a goal of nothing", { ...lone, goal: {} }, false, false],
    ["two goals", { ...lone, goal: { after: { days: 1 }, before: { days: 1 } } }, false, false],
    ["a goal of no days", { ...lone, goal: { after: { days: 0 } } }, false, false],
    ["a goal of 31 days", { ...lone, goal: { after: { days: 31 } } }, true, true],
    ["a goal of 366 days", { ...lone, goal: { after: { days: 366 } } }, false, false],
    ["a goal of days not whole", { ...lone, goal: { after: { days: 1.5 } } }, false, false],
    ["a goal's member more", { ...lone, goal: { after: { days: 1, from: "mon" } } }, false, false],
    ["a goal of a time on a wheel", { ...lone, goal: { read: { clock: "mon" } } }, false, false],
    ["a goal of days on a dial", { ...dial, goal: { after: { days: 2 } } }, false, false],
    ["a week on a dial", { ...dial, operations: { hop: { week: true } } }, false, false],
    [
      "a week beside the clocks of a dial",
      { ...dial, operations: { hop: { clocks: ["A"], week: true } } },
      false,
      false,
    ],
    ["a choice with no clocks on a dial", { ...two, operations: { choose: {} } }, false, false],
    [
      "a dial still read as it was",
      { ...two, operations: { choose: { among: ["A", "B"] } } },
      true,
      true,
    ],
    ["two days of one ID", day(1, { id: "mon" }), true, false],
    ["two days of one name", day(1, { label: "Monday" }), true, false],
    ["a today that is no day of the wheel", wheelOf({ today: "noday" }), true, false],
    ["a start that is no day of the wheel", wheelOf({ today: "mon", start: "noday" }), true, false],
    ["a start two days from today", wheelOf({ today: "mon", start: "wed" }), true, false],
    ["a sheet by no day of the wheel", sheets({ at: "noday", tag: "today" }), true, false],
    ["a sheet two days from today", sheets({ at: "wed", tag: "soon" }), true, false],
    [
      "two sheets beside days",
      sheets({ at: "mon", tag: "today" }, { at: "tue", tag: "tomorrow" }),
      false,
      false,
    ],
    ["two sheets asked", sheets({ tag: "trip", day: 18 }, { tag: "fair", day: 19 }), false, false],
    [
      "a sheet asked with no date to count from",
      sheets({ at: "mon", tag: "today" }, { tag: "trip", day: 18 }),
      false,
      false,
    ],
    ["a sheet asked alone", sheets({ tag: "trip", day: 18 }), false, false],
    [
      "dates with no dated sheet",
      wheelOf({ today: "mon", sheets: [{ at: "mon", tag: "today" }], dates: true }),
      false,
      false,
    ],
    ["dates with no sheet", wheelOf({ today: "mon", dates: true }), false, false],
    ["a goal with no days and no sheet asked", { ...lone, goal: { after: {} } }, false, false],
    ["days beside a sheet asked", { ...trip, goal: { after: { days: 12 } } }, false, false],
    ["dates not written, with no sheet", wheelOf({ today: "mon", dates: false }), true, true],
    [
      "a sheet asked with no goal",
      { wheel: trip.wheel, operations: { hop: {}, choose: {} } },
      true,
      true,
    ],
    [
      "a date asked that is today's",
      sheets({ at: "mon", tag: "today", day: 6 }, { tag: "trip", day: 6 }),
      true,
      false,
    ],
    [
      "a date asked more than 20 days from today's",
      sheets({ at: "mon", tag: "today", day: 6 }, { tag: "trip", day: 27 }),
      true,
      true,
    ],
    [
      "a date asked after today's, for a goal of days before",
      { ...trip, goal: { before: {} } },
      true,
      false,
    ],
    [
      "a goal that counts to the peg's start",
      { ...wheelOf({ today: "mon", start: "tue" }), ...hopped, goal: { after: { days: 1 } } },
      true,
      false,
    ],
    [
      "a goal that counts to the start of a peg that stands still",
      { ...wheelOf({ today: "mon", start: "tue" }), goal: { after: { days: 1 } } },
      true,
      true,
    ],
    [
      "a goal past the peg's reach",
      { ...wheelOf({ today: "mon", start: "sun" }), ...hopped, goal: { after: { days: 365 } } },
      true,
      false,
    ],
  ];

  test.each(samples)("%s", (_, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(cycle.read(scene).ok).toBe(kind);
  });

  test("takes the moves, states and keys of a wheel, and no other", () => {
    for (const move of [hop(1), hop(-1), hop(7), hop(20), hop(-20), { choose: "tue" }]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(true);
    }
    for (const move of [
      hop(0),
      hop(366),
      hop(-366),
      hop(1.5),
      { hop: {} },
      { hop: { by: 1, more: 1 } },
      { hop: { by: "1" } },
      { hop: 1 },
      { hop: { by: 1 }, choose: "tue" },
      { choose: "tue-s" },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    for (const state of [
      {},
      { hops: 0 },
      { hops: 10, chosen: null },
      { hops: -20, chosen: "tue" },
      { chosen: "tue" },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(true);
    }
    // The form holds every wheel's peg; the rules keep that of a near count to 20.
    for (const state of [
      { hops: 366 },
      { hops: -366 },
      { hops: 1.5 },
      { hops: "3" },
      { hops: null },
      { hops: 3, more: 1 },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
    for (const k of [["tue"], ["Monday000012"], ["tue", "wed"]] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(true);
    }
    for (const k of [["tue", "tue"], ["tue-wed"], [], "tue"] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(false);
    }
  });
});
