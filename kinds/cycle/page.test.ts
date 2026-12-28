import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { cycle, limit, workLimit } from "./index.ts";
import { type Move, onPage, onWheel, type State } from "./kind.ts";
import {
  datePart,
  datesOf,
  dayOfDate,
  headPart,
  landings,
  lays,
  maxAskDays,
  maxAway,
  maxBlots,
  maxMarks,
  maxStrip,
  placeOf,
  weekPart,
  weeksOf,
} from "./page.ts";
import { pageHops, pegDate } from "./pagePlay.ts";
import type { PageScene } from "./pageScene.ts";
import { cycleSchema, schemaId, version } from "./schema.ts";
import { maxDate } from "./wheel.ts";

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

const at = { version: 0, seed: "0" };

const play = (scene: PageScene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = cycle.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const refusal = (scene: PageScene, state: State, move: unknown) => {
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

// A page of 31 days from Monday to Sunday whose 1st is a Thursday, with the members given.
const pageOf = (members: object = {}) => ({
  page: { days, first: "thu", length: 31, ...members },
});
const stripOf = (members: object = {}) => ({ strip: { first: 6, last: 19, ...members } });
const hopping = { operations: { hop: { week: true } } };
const dateAfter = (from: unknown, count: number) => ({
  goal: { "date-after": { from, days: count } },
});

// The task of the fish: fed on the 11th, and again 7 days later.
const fish = {
  ...pageOf({ marks: { "11": "fish" }, blots: [17, 18, 19], start: 11 }),
  ...hopping,
  ...dateAfter(11, 7),
};

// The task of the red day: the day of the week of the 18th.
const red = { ...pageOf({ marks: { "18": { color: "red" } } }), goal: { weekday: { date: 18 } } };

// The task of the letter: posted on the 8th of a strip, 9 days on its way.
const letter = {
  ...stripOf({ blots: [15, 16, 17, 18], start: 8 }),
  ...hopping,
  ...dateAfter(8, 9),
};

describe("the reading", () => {
  test("gives the page, what it plays and the goal, with the date asked and the hops to it", () => {
    const scene = read(fish);
    expect(scene.mode).toBe("page");
    expect(scene.page).toEqual({
      days,
      firstDay: "thu",
      first: 1,
      last: 31,
      marks: [{ date: 11, picture: "fish" }],
      blots: [17, 18, 19],
      ask: null,
      askDays: [],
      start: 11,
    });
    expect(scene).toMatchObject({
      hop: { week: true },
      goal: { asks: "date-after", from: 11, days: 7, nth: null },
      answer: null,
      date: 18,
      by: 7,
    });
    expect(onWheel(scene)).toBe(false);
  });

  test("gives a strip as dates with no days, from its first to its last", () => {
    const scene = read(letter);
    expect(scene.mode).toBe("strip");
    expect(scene.page).toMatchObject({ days: null, firstDay: null, first: 6, last: 19, start: 8 });
    expect(scene).toMatchObject({ date: 17, by: 9, answer: null });
  });

  test("lays nothing, plays nothing and asks nothing where the scene says none, as written or left out", () => {
    for (const scene of [
      read(pageOf()),
      read(pageOf({ marks: {}, blots: [], ask: null, askDays: [] })),
      read({ ...pageOf(), operations: {} }),
    ]) {
      expect(scene.page).toMatchObject({
        marks: [],
        blots: [],
        ask: null,
        askDays: [],
        start: null,
      });
      expect(scene).toMatchObject({ hop: null, goal: null, answer: null, date: null, by: null });
    }
    expect(read({ ...pageOf({ start: 1 }), operations: { hop: {} } }).hop).toEqual({ week: false });
  });

  test("reads the marks by their dates in order, a picture or a colour, the date asked and the names hidden", () => {
    const { page } = read(
      pageOf({
        marks: { "20": { color: "red" }, "3": "kite" },
        ask: 24,
        askDays: ["sat", "sun"],
      }),
    );
    expect(page.marks).toEqual([
      { date: 3, picture: "kite" },
      { date: 20, color: "red" },
    ]);
    expect(page).toMatchObject({ ask: 24, askDays: ["sat", "sun"] });
  });

  test("reads the star and the envelope a task marks a date with, of the one set", () => {
    expect(read(pageOf({ marks: { "5": "star" } })).page.marks).toEqual([
      { date: 5, picture: "star" },
    ]);
    expect(read(stripOf({ marks: { "8": "envelope" } })).page.marks).toEqual([
      { date: 8, picture: "envelope" },
    ]);
  });

  test("places each date in its column and its row of weeks, the 1st under its day", () => {
    const { page } = read(pageOf());
    expect(placeOf(page, 1)).toEqual({ column: 3, week: 1 });
    expect(placeOf(page, 4)).toEqual({ column: 6, week: 1 });
    expect(placeOf(page, 5)).toEqual({ column: 0, week: 2 });
    expect(placeOf(page, 31)).toEqual({ column: 5, week: 5 });
    expect(dayOfDate(page, 18)).toBe("sun");
    expect(dayOfDate(page, 31)).toBe("sat");
    expect(weeksOf(page)).toBe(5);
    expect(datesOf(page, "thu")).toEqual([1, 8, 15, 22, 29]);
    expect(datesOf(page, "wed")).toEqual([7, 14, 21, 28]);
    // A month of 30 days whose 1st is a Sunday, the last column, has six rows.
    const april = read({ page: { days, first: "sun", length: 30 } }).page;
    expect(weeksOf(april)).toBe(6);
    expect(placeOf(april, 30)).toEqual({ column: 0, week: 6 });
    // A month of 28 days whose 1st is the first column has four.
    expect(weeksOf(read({ page: { days, first: "mon", length: 28 } }).page)).toBe(4);
  });

  test("names a date, a heading and a row of weeks by their parts, and the dates of a count", () => {
    expect(datePart(18)).toBe("18");
    expect(headPart("thu")).toBe("head-thu");
    expect(weekPart(3)).toBe("week-3");
    expect(landings(11, 3)).toEqual([12, 13, 14]);
    const { page } = read(letter);
    expect([5, 6, 19, 20].map((date) => lays(page, date))).toEqual([false, true, true, false]);
  });

  test("finds the day a date stands under, and the date so many days after a date or after the n-th day of a name", () => {
    expect(read(red)).toMatchObject({ answer: "sun", date: null, by: null });
    const sunday = read({
      page: { days, first: "fri", length: 31, askDays: ["sun"] },
      ...dateAfter({ day: "sun", nth: 2 }, 10),
    });
    expect(sunday.goal).toEqual({
      asks: "date-after",
      from: 10,
      days: 10,
      nth: { day: "sun", nth: 2 },
    });
    expect(sunday).toMatchObject({ date: 20, by: null });
    // The count runs from the goal's date, and the hops from the peg's start.
    expect(read({ ...pageOf({ start: 1 }), ...hopping, ...dateAfter(11, 7) })).toMatchObject({
      date: 18,
      by: 17,
    });
  });

  test("refuses dates and days the schema cannot say, at their places", () => {
    const short = (members: object) => ({ page: { days, first: "mon", length: 30, ...members } });
    expect(errorsOf(short({ first: "noday" }))).toEqual([
      { path: "/page/first", message: "a day of the page" },
    ]);
    expect(errorsOf(short({ marks: { "31": "fish" } }))).toEqual([
      { path: "/page/marks/31", message: "a date of the page" },
    ]);
    expect(errorsOf(short({ blots: [31] }))).toEqual([
      { path: "/page/blots/0", message: "a whole number from 1 to 30" },
    ]);
    expect(errorsOf(short({ ask: 31 }))).toEqual([
      { path: "/page/ask", message: "a whole number from 1 to 30" },
    ]);
    expect(errorsOf(short({ start: 31 }))).toEqual([
      { path: "/page/start", message: "a whole number from 1 to 30" },
    ]);
    expect(errorsOf(short({ askDays: ["holiday"] }))).toEqual([
      { path: "/page/askDays/0", message: "a day of the page" },
    ]);
    expect(errorsOf(short({ askDays: ["sun", "sun"] }))).toEqual([
      { path: "/page/askDays/1", message: "a day hidden once" },
    ]);
    expect(errorsOf(short({ blots: [4, 4] }))).toEqual([
      { path: "/page/blots/1", message: "a date under one blot alone" },
    ]);
    expect(errorsOf(stripOf({ marks: { "5": "fish" } }))).toEqual([
      { path: "/strip/marks/5", message: "a date of the strip" },
    ]);
    expect(errorsOf(stripOf({ start: 20 }))).toEqual([
      { path: "/strip/start", message: "a whole number from 6 to 19" },
    ]);
  });

  test("refuses a date drawn two ways: a mark under a blot, a date asked under a blot or with a mark", () => {
    expect(errorsOf(pageOf({ marks: { "12": "fish" }, blots: [11, 12] }))).toEqual([
      { path: "/page/blots/1", message: "a date with no mark on it" },
    ]);
    expect(errorsOf(pageOf({ blots: [12], ask: 12 }))).toEqual([
      { path: "/page/ask", message: "a date with no mark and no blot on it" },
    ]);
    expect(errorsOf(pageOf({ marks: { "12": "fish" }, ask: 12 }))).toEqual([
      { path: "/page/ask", message: "a date with no mark and no blot on it" },
    ]);
    expect(cycle.read(pageOf({ marks: { "12": "fish" }, blots: [11], ask: 13 })).ok).toBe(true);
  });

  test("refuses a strip of one date, of more than 14 and one that runs back", () => {
    const message = "a last date 1 to 13 days after the first: a strip of 2 to 14 dates";
    for (const [first, last] of [
      [6, 6],
      [6, 20],
      [9, 6],
    ]) {
      expect(errorsOf({ strip: { first, last } })).toEqual([{ path: "/strip/last", message }]);
    }
    expect(read({ strip: { first: 6, last: 7 } }).page).toMatchObject({ first: 6, last: 7 });
    expect(cycle.read({ strip: { first: 18, last: 31 } }).ok).toBe(true);
    expect(maxStrip).toBe(14);
  });

  test("refuses a peg that hops with no start, and one that starts on the date the goal counts to", () => {
    expect(errorsOf({ ...pageOf(), operations: { hop: {} } })).toEqual([
      { path: "/page", message: 'the member "start" is missing: the date the peg hops from' },
    ]);
    expect(errorsOf({ ...stripOf(), operations: { hop: {} } })).toEqual([
      { path: "/strip", message: 'the member "start" is missing: the date the peg hops from' },
    ]);
    expect(errorsOf({ ...pageOf({ start: 18 }), ...hopping, ...dateAfter(11, 7) })).toEqual([
      { path: "/page/start", message: "a start other than the date the goal counts to" },
    ]);
    // A peg that stands still makes no count, so it keeps the goal.
    expect(read({ ...pageOf({ start: 18 }), ...dateAfter(11, 7) })).toMatchObject({
      date: 18,
      by: 0,
    });
  });

  test("refuses a goal whose date is no date laid, whose day the month has too few of, or whose days end past the last date", () => {
    expect(errorsOf({ ...pageOf({ length: 30 }), goal: { weekday: { date: 31 } } })).toEqual([
      { path: "/goal/weekday/date", message: "a whole number from 1 to 30" },
    ]);
    expect(errorsOf({ ...stripOf(), ...dateAfter(5, 2) })).toEqual([
      { path: "/goal/date-after/from", message: "a whole number from 6 to 19" },
    ]);
    expect(errorsOf({ ...pageOf(), ...dateAfter(25, 7) })).toEqual([
      { path: "/goal/date-after/days", message: "days that end on a date of the page" },
    ]);
    expect(errorsOf({ ...stripOf(), ...dateAfter(15, 5) })).toEqual([
      { path: "/goal/date-after/days", message: "days that end on a date of the strip" },
    ]);
    expect(errorsOf({ ...pageOf(), ...dateAfter({ day: "wed", nth: 5 }, 1) })).toEqual([
      { path: "/goal/date-after/from/nth", message: "a day the month has so many of" },
    ]);
    expect(errorsOf({ ...pageOf(), ...dateAfter({ day: "holiday", nth: 1 }, 1) })).toEqual([
      { path: "/goal/date-after/from/day", message: "a day of the page" },
    ]);
    expect(errorsOf({ ...pageOf(), ...dateAfter({ day: 3, nth: 1 }, 1) })).toEqual([
      { path: "/goal/date-after/from/day", message: "a day of the page" },
    ]);
    expect(errorsOf({ ...pageOf(), ...dateAfter({ day: "wed" }, 1) })).toEqual([
      { path: "/goal/date-after/from", message: 'the member "nth" is missing' },
    ]);
    expect(errorsOf({ ...pageOf(), goal: { "date-after": { from: 3 } } })).toEqual([
      { path: "/goal/date-after", message: 'the member "days" is missing' },
    ]);
    expect(errorsOf({ ...pageOf(), goal: { weekday: {} } })).toEqual([
      { path: "/goal/weekday", message: 'the member "date" is missing' },
    ]);
    // A strip knows no day: its goal counts from a date alone, and asks no day.
    expect(errorsOf({ ...stripOf(), ...dateAfter({ day: "sun", nth: 1 }, 1) })).toEqual([
      { path: "/goal/date-after/from", message: "a whole number from 6 to 19" },
    ]);
    expect(errorsOf({ ...stripOf(), goal: { weekday: { date: 8 } } })).toEqual([
      { path: "/goal/weekday", message: "no member of this name is allowed here" },
      { path: "/goal", message: "one goal, of date-after" },
    ]);
  });

  test("names each error of a page whose dates are not read, held to the dates of a month", () => {
    const errors = errorsOf({
      page: { days, first: "thu", length: 27, marks: { "32": "fish" }, blots: [32], start: 0 },
      operations: [],
      goal: { "date-after": { from: 32, days: 31 } },
    });
    expect(errors.map((error) => error.path)).toEqual([
      "/page/length",
      "/page/marks/32",
      "/page/blots/0",
      "/page/start",
      "/operations",
      "/goal/date-after/from",
      "/goal/date-after/days",
    ]);
    expect(errorsOf({ page: 1 })).toEqual([{ path: "/page", message: "an object" }]);
    expect(errorsOf({ page: { days, first: "thu", length: 31, marks: 1, blots: 1 } })).toEqual([
      { path: "/page/marks", message: "an object" },
      { path: "/page/blots", message: "an array of 0 to 14 items" },
    ]);
    expect(errorsOf({ ...pageOf(), goal: 1 })).toEqual([{ path: "/goal", message: "an object" }]);
    expect(errorsOf({ ...pageOf(), goal: { weekday: 1 } })).toEqual([
      { path: "/goal/weekday", message: "an object" },
    ]);
    expect(errorsOf({ ...pageOf(), goal: { "date-after": 1 } })).toEqual([
      { path: "/goal/date-after", message: "an object" },
    ]);
    expect(errorsOf({ strip: { first: 0, last: 3 } })).toEqual([
      { path: "/strip/first", message: "a whole number from 1 to 31" },
    ]);
  });

  test("holds the marks, the blots and the names hidden to their most", () => {
    const five = Object.fromEntries([1, 2, 3, 4, 5].map((date) => [String(date), "fish"]));
    expect(errorsOf(pageOf({ marks: five }))).toEqual([
      { path: "/page/marks", message: `${maxMarks} marks at most` },
    ]);
    const blots = Array.from({ length: maxBlots + 1 }, (_, i) => i + 1);
    expect(errorsOf(pageOf({ blots }))).toEqual([
      { path: "/page/blots", message: "an array of 0 to 14 items" },
    ]);
    expect(cycle.read(pageOf({ blots: blots.slice(1) })).ok).toBe(true);
    expect(errorsOf(pageOf({ askDays: days.map((day) => day.id) }))).toEqual([
      { path: "/page/askDays", message: `an array of 0 to ${maxAskDays} items` },
    ]);
    expect(cycle.read(pageOf({ askDays: days.slice(1).map((day) => day.id) })).ok).toBe(true);
  });

  test("refuses a scene of two modes, and what a page does not play or ask", () => {
    expect(errorsOf({ ...pageOf(), ...stripOf() })).toEqual([
      { path: "/strip", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ ...pageOf(), wheel: { days, today: "mon" } })[0]).toEqual({
      path: "/page",
      message: "no member of this name is allowed here",
    });
    expect(errorsOf({ ...pageOf(), operations: { choose: {} } })).toEqual([
      { path: "/operations/choose", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ ...pageOf(), goal: {} })).toEqual([
      { path: "/goal", message: "one goal, of weekday, date-after, how-many, five-times, first" },
    ]);
  });
});

describe("the moves", () => {
  test("hop the peg from date to date by whole days, on and back, a week a row down", () => {
    const scene = read(fish);
    const start = cycle.start(scene);
    expect(start).toEqual({ hops: 0 });
    expect(pegDate(scene, start)).toBe(11);
    const week = play(scene, start, hop(7));
    expect(week).toEqual({ hops: 7 });
    expect(pegDate(scene, week)).toBe(18);
    expect(placeOf(scene.page, 18).week).toBe(placeOf(scene.page, 11).week + 1);
    expect(play(scene, week, hop(-10), hop(1))).toEqual({ hops: -2 });
  });

  test("refuse a hop off the dates laid, either way, on a page and on a strip", () => {
    const scene = read(fish);
    const last = play(scene, cycle.start(scene), hop(20));
    expect(pegDate(scene, last)).toBe(31);
    expect(refusal(scene, last, hop(1))).toBe("off-page");
    const first = play(scene, cycle.start(scene), hop(-10));
    expect(pegDate(scene, first)).toBe(1);
    expect(refusal(scene, first, hop(-1))).toBe("off-page");
    // The days count from the peg's start, wherever on the page it has been.
    expect(play(scene, first, hop(20), hop(10))).toEqual({ hops: 20 });
    const strip = read(letter);
    expect(refusal(strip, cycle.start(strip), hop(-3))).toBe("off-page");
    expect(refusal(strip, cycle.start(strip), hop(12))).toBe("off-page");
    expect(play(strip, cycle.start(strip), hop(11))).toEqual({ hops: 11 });
  });

  test("refuse what is no move and a move the scene does not play", () => {
    const scene = read(fish);
    const start = cycle.start(scene);
    for (const move of [
      hop(0),
      hop(366),
      hop(-366),
      hop(1.5),
      { hop: {} },
      { hop: { by: 1, more: 1 } },
      { hop: 1 },
      { hop: { by: 1 }, choose: "mon" },
      {},
      { turn: 1 },
      1,
    ]) {
      expect(refusal(scene, start, move), JSON.stringify(move)).toBe("not-a-move");
    }
    expect(refusal(scene, start, { choose: "mon" })).toBe("op-not-in-scene");
    const still = read({ ...pageOf({ start: 3 }), ...dateAfter(3, 2) });
    expect(cycle.start(still)).toEqual({});
    expect(refusal(still, {}, hop(1))).toBe("op-not-in-scene");
    expect(cycle.moves(still, {})).toEqual([]);
  });

  test("count as none what a state from outside holds that is no days of the peg, or days off the dates laid", () => {
    const scene = read(fish);
    for (const state of [{ hops: 21 }, { hops: -11 }, { hops: 1.5 }, { hops: "3" }, {}, null]) {
      expect(pageHops(scene, state), JSON.stringify(state)).toBe(0);
    }
    expect(pageHops(scene, { hops: 20 })).toBe(20);
    expect(pageHops(scene, { hops: -10 })).toBe(-10);
    const still = read(pageOf({ start: 3 }));
    expect(pageHops(still, { hops: 2 })).toBe(0);
    expect(pegDate(still, { hops: 2 })).toBe(3);
    expect(pegDate(read(pageOf()), {})).toBeNull();
  });

  test("are a day on and a day back, and no week at once", () => {
    expect(cycle.moves(read(fish), { hops: 0 })).toEqual([hop(1), hop(-1)]);
  });
});

describe("the goal", () => {
  test("of a date is met where the peg stands on the date asked, and nowhere else", () => {
    const scene = read(fish);
    const start = cycle.start(scene);
    expect(cycle.hasGoal(scene)).toBe(true);
    expect(cycle.meets(scene, start)).toBe(false);
    expect(cycle.meets(scene, play(scene, start, hop(7)))).toBe(true);
    expect(cycle.meets(scene, play(scene, start, hop(6)))).toBe(false);
    expect(cycle.meets(scene, play(scene, start, hop(8)))).toBe(false);
    // The same date reached day by day is the same state.
    expect(play(scene, start, hop(1), hop(1), hop(1), hop(1), hop(1), hop(1), hop(1))).toEqual(
      play(scene, start, hop(7)),
    );
  });

  test("of a date is met from a start off the goal's date by the hops to the date asked", () => {
    const scene = read({ ...stripOf({ start: 11 }), operations: { hop: {} }, ...dateAfter(12, 5) });
    const start = cycle.start(scene);
    expect(cycle.meets(scene, play(scene, start, hop(5)))).toBe(false);
    expect(cycle.meets(scene, play(scene, start, hop(6)))).toBe(true);
  });

  test("of a day is met by no state, and neither is a goal of a date whose peg stands still", () => {
    const scene = read({ ...pageOf({ start: 11 }), ...hopping, goal: { weekday: { date: 18 } } });
    expect(cycle.meets(scene, play(scene, cycle.start(scene), hop(7)))).toBe(false);
    const still = read({ ...pageOf({ start: 18 }), ...dateAfter(11, 7) });
    expect(cycle.meets(still, cycle.start(still))).toBe(false);
  });

  test("gives the date as the key, a number, with the count from the goal's date and the hops from the peg's start", () => {
    expect(proofJson(prove(cycle, fish, "0"))).toEqual({
      key: 18,
      asks: "value",
      witness: {
        from: 11,
        by: 7,
        lands: [12, 13, 14, 15, 16, 17, 18],
        date: 18,
        start: 11,
        hops: 7,
      },
    });
    expect(
      proofJson(prove(cycle, { ...pageOf(), ...dateAfter({ day: "thu", nth: 5 }, 2) }, "0")),
    ).toEqual({
      key: 31,
      asks: "value",
      witness: {
        from: 29,
        day: "thu",
        nth: 5,
        dates: [1, 8, 15, 22, 29],
        by: 2,
        lands: [30, 31],
        date: 31,
      },
    });
  });

  test("gives the day as the key, by its ID, with the date's row and the dates over it up its column", () => {
    expect(proofJson(prove(cycle, red, "0"))).toEqual({
      key: ["sun"],
      asks: "parts",
      witness: { date: 18, week: 3, up: [11, 4], day: "sun" },
    });
    // A date of the first row has none over it.
    expect(proofJson(prove(cycle, { ...pageOf(), goal: { weekday: { date: 2 } } }, "0"))).toEqual({
      key: ["fri"],
      asks: "parts",
      witness: { date: 2, week: 1, up: [], day: "fri" },
    });
  });

  test("the solver's fewest way to a date walks day by day, to the state a week at once reaches too", () => {
    const graph = stateGraph(
      cycle,
      { ...pageOf({ start: 5 }), ...hopping, ...dateAfter(5, 12) },
      "0",
    );
    expect(graph.ok && graph.graph.nodes[0]?.nearest).toBe(12);
  });

  test("of how many gives the dates that stand under a day as the key, a number, met by no state", () => {
    const many = (page: object, day: string) => ({
      ...pageOf(page),
      goal: { "how-many": { day } },
    });
    // A month of 31 days whose 1st is a Saturday has five of the three days it opens with.
    const counts = days.map(({ id }) => proofJson(prove(cycle, many({ first: "sat" }, id), "0")));
    expect(counts.map((proof) => (proof as { readonly key: number }).key)).toEqual([
      5, 4, 4, 4, 4, 5, 5,
    ]);
    expect(counts[4]).toEqual({
      key: 4,
      asks: "value",
      witness: { day: "fri", dates: [7, 14, 21, 28] },
    });
    const scene = read({ ...many({ start: 7 }, "fri"), ...hopping });
    expect(cycle.meets(scene, cycle.start(scene))).toBe(false);
    expect(cycle.meets(scene, play(scene, cycle.start(scene), hop(4)))).toBe(false);
    expect(errorsOf(many({}, "noday"))).toEqual([
      { path: "/goal/how-many/day", message: "a day of the page" },
    ]);
  });

  test("none: nothing to prove, and no state meets it", () => {
    const open = { ...pageOf({ start: 11 }), ...hopping };
    const scene = read(open);
    expect(cycle.hasGoal(scene)).toBe(false);
    expect(cycle.meets(scene, play(scene, cycle.start(scene), hop(7)))).toBe(false);
    expect(cycle.asks?.(scene)).toEqual({ key: "fewest" });
    expect(proofJson(prove(cycle, open, "0"))).toEqual({ undecided: "no-goal" });
  });
});

describe("the tasks of the topic", () => {
  // The key of each task's answer slot in the module: a date as its check holds it, or the day
  // as its option is written.
  const tasks: Readonly<Record<string, string>> = {
    "calendar-fish-feed-one-row": "18",
    "calendar-bean-leaves-ten-days": "15",
    "calendar-ship-back-two-rows": "23",
    "calendar-second-sunday-game": "20",
    "calendar-cousin-red-day": "Friday",
    "calendar-gran-under-blot": "Thursday",
    "calendar-hidden-names-twentieth": "Friday",
    "calendar-letter-nine-days": "17",
    "calendar-chicks-hatch-four-days": "16",
    "calendar-kite-fair-date": "17",
    // Of grade 2: under a hidden name, and how many times a day comes in the month.
    "calendar-farm-visit-hidden-names": "Wednesday",
    "calendar-drum-lessons-fridays": "4",
    "calendar-duck-pond-wednesdays": "5",
    // Of grade 3, the twin of a task: the last Monday of a month.
    "calendar-cycle-chess-day-last-monday": "24",
    // Of grade 4, the twins of its tasks on the day of the 1st.
    "calendar-cycle-rabbit-fed-at-weekends": "Sunday",
    "calendar-cycle-library-ten-evenings-month": "Thursday",
  };
  const dir = new URL("./vectors/", import.meta.url);
  const vectorOf = (task: string) =>
    JSON.parse(readFileSync(new URL(`${task}.json`, dir), "utf8")) as {
      scene: object;
      proof: Json;
    };

  test.each(Object.entries(tasks))("%s proves the task's key, %s", (task, key) => {
    const vector = vectorOf(task);
    const proof = proofJson(prove(cycle, vector.scene, "0"));
    expect(proof).toEqual(vector.proof);
    const proved = (proof as { readonly key: number | readonly string[] }).key;
    // A date is the number the task's check holds; a day is named by its label, as the option is.
    const { page } = read(vector.scene);
    const written =
      typeof proved === "number"
        ? String(proved)
        : page.days?.find((day) => day.id === proved[0])?.label;
    expect(written).toBe(key);
  });

  test("every vector of a page or a strip named by a task is of this table", {
    timeout: 60_000,
  }, () => {
    const dated = readdirSync(dir)
      .filter((file) => file.startsWith("calendar-"))
      .map((file) => file.replace(/\.json$/, ""))
      .filter((task) => !("wheel" in vectorOf(task).scene));
    expect(new Set(dated)).toEqual(new Set(Object.keys(tasks)));
    const strips = dated.filter((task) => "strip" in vectorOf(task).scene);
    expect(strips).toHaveLength(3);
  });
});

describe("the limits", () => {
  test("hold every date the peg stands on, a state each, on the longest page", () => {
    const scene = { ...pageOf({ start: 1 }), ...hopping, ...dateAfter(1, maxAway) };
    const graph = stateGraph(cycle, scene, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(maxDate);
    expect(maxDate).toBeLessThan(limit);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 100);
    expect(proofJson(prove(cycle, scene, "0"))).toMatchObject({ key: 31 });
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

  const lone = pageOf();
  const row = stripOf();
  const day = (i: number, members: object) => ({
    page: {
      days: days.map((d, place) => (place === i ? { ...d, ...members } : d)),
      first: "tue",
      length: 30,
    },
  });
  const dial = { dial: { face: "numbers", clocks: [{ id: "A", time: "9:00" }], rows: [["A"]] } };
  const wheel = { wheel: { days, today: "mon" } };

  // A scene, whether the schema takes it, and whether the kind reads it. The kind refuses some
  // that the schema takes — a mark off the page, a strip of 15 dates —, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the task of the fish", fish, true, true],
    ["the task of the red day", red, true, true],
    ["the task of the letter", letter, true, true],
    ["a page alone", lone, true, true],
    ["a strip alone", row, true, true],
    [
      "a page with each member, as the brief writes it",
      pageOf({ marks: { "11": "fish" }, blots: [17, 18], ask: null, askDays: [] }),
      true,
      true,
    ],
    ["a month of 28 days", pageOf({ length: 28 }), true, true],
    ["a date asked", pageOf({ ask: 31 }), true, true],
    ["six names hidden", pageOf({ askDays: days.slice(1).map((d) => d.id) }), true, true],
    ["a peg that stands still", pageOf({ start: 5 }), true, true],
    ["no operation", { ...lone, operations: {} }, true, true],
    ["a week not hopped at once", { ...pageOf({ start: 5 }), operations: { hop: {} } }, true, true],
    ["a strip of two dates", { strip: { first: 30, last: 31 } }, true, true],
    ["a strip whose peg hops", { ...stripOf({ start: 6 }), ...hopping }, true, true],
    [
      "a goal from the second Sunday",
      { ...lone, ...dateAfter({ day: "sun", nth: 2 }, 3) },
      true,
      true,
    ],
    ["a goal of 30 days", { ...lone, ...dateAfter(1, 30) }, true, true],
    ["a goal of how many Fridays", { ...lone, goal: { "how-many": { day: "fri" } } }, true, true],
    ["how many of no day named", { ...lone, goal: { "how-many": {} } }, false, false],
    [
      "how many of a day with a member more",
      { ...lone, goal: { "how-many": { day: "fri", nth: 2 } } },
      false,
      false,
    ],
    [
      "how many of a day on a strip",
      { ...row, goal: { "how-many": { day: "fri" } } },
      false,
      false,
    ],
    [
      "how many of a day the page lacks",
      { ...lone, goal: { "how-many": { day: "noday" } } },
      true,
      false,
    ],
    ["no page, no strip and no other mode", {}, false, false],
    ["a page beside a strip", { ...lone, ...row }, false, false],
    ["a page beside a dial", { ...lone, ...dial }, false, false],
    ["a page beside a wheel", { ...lone, ...wheel }, false, false],
    ["a strip beside a wheel", { ...row, ...wheel }, false, false],
    ["a member more", { ...lone, more: 1 }, false, false],
    ["a page's member more", pageOf({ month: "May" }), false, false],
    ["a strip's member more", stripOf({ length: 14 }), false, false],
    ["no days", { page: { first: "thu", length: 31 } }, false, false],
    ["no day of the 1st", { page: { days, length: 31 } }, false, false],
    ["no length", { page: { days, first: "thu" } }, false, false],
    ["six days", { page: { days: days.slice(0, 6), first: "thu", length: 31 } }, false, false],
    ["an ID with a hyphen", day(0, { id: "mon-day" }), false, false],
    ["a day named week", day(0, { id: "week" }), false, false],
    ["a day with no short name", day(0, { short: "" }), false, false],
    ["a month of 27 days", pageOf({ length: 27 }), false, false],
    ["a month of 32 days", pageOf({ length: 32 }), false, false],
    ["a mark under no date", pageOf({ marks: { "0": "fish" } }), false, false],
    ["a mark under a date with a zero", pageOf({ marks: { "07": "fish" } }), false, false],
    ["a mark under the 32nd", pageOf({ marks: { "32": "fish" } }), false, false],
    ["a mark of no picture of the set", pageOf({ marks: { "8": "stamp" } }), false, false],
    ["a mark of no colour", pageOf({ marks: { "8": { color: "ink" } } }), false, false],
    ["a mark of a colour as a word", pageOf({ marks: { "8": "red" } }), false, false],
    [
      "a mark's member more",
      pageOf({ marks: { "8": { color: "red", picture: "fish" } } }),
      false,
      false,
    ],
    ["a mark with no colour", pageOf({ marks: { "8": {} } }), false, false],
    [
      "five marks",
      pageOf({ marks: { "1": "fish", "2": "fish", "3": "fish", "4": "fish", "5": "fish" } }),
      false,
      false,
    ],
    ["marks as a list", pageOf({ marks: ["fish"] }), false, false],
    ["a blot on the 0th", pageOf({ blots: [0] }), false, false],
    ["a date under two blots", pageOf({ blots: [4, 4] }), false, false],
    ["fifteen blots", pageOf({ blots: Array.from({ length: 15 }, (_, i) => i + 1) }), false, false],
    ["a date asked as a word", pageOf({ ask: "13" }), false, false],
    ["a name hidden twice", pageOf({ askDays: ["sun", "sun"] }), false, false],
    ["seven names hidden", pageOf({ askDays: days.map((d) => d.id) }), false, false],
    ["names hidden on a strip", stripOf({ askDays: ["sun"] }), false, false],
    ["days on a strip", stripOf({ days }), false, false],
    ["a start that is no date", pageOf({ start: 0 }), false, false],
    ["a strip from the 0th", { strip: { first: 0, last: 7 } }, false, false],
    ["a strip to the 32nd", { strip: { first: 20, last: 32 } }, false, false],
    ["a strip with no last date", { strip: { first: 6 } }, false, false],
    ["a peg that hops with no start", { ...lone, operations: { hop: {} } }, false, false],
    ["a strip's peg that hops with no start", { ...row, ...hopping }, false, false],
    [
      "a week as a word",
      { ...pageOf({ start: 5 }), operations: { hop: { week: 1 } } },
      false,
      false,
    ],
    [
      "a hop of clocks on a page",
      { ...pageOf({ start: 5 }), operations: { hop: { clocks: ["A"] } } },
      false,
      false,
    ],
    ["a choice on a page", { ...lone, operations: { choose: {} } }, false, false],
    ["a choice on a strip", { ...row, operations: { choose: {} } }, false, false],
    ["a goal of nothing", { ...lone, goal: {} }, false, false],
    [
      "two goals",
      { ...lone, goal: { weekday: { date: 3 }, "date-after": { from: 3, days: 7 } } },
      false,
      false,
    ],
    ["a goal of a day with no date", { ...lone, goal: { weekday: {} } }, false, false],
    ["a goal's member more", { ...lone, goal: { weekday: { date: 3, of: "may" } } }, false, false],
    ["a goal of no days", { ...lone, ...dateAfter(3, 0) }, false, false],
    ["a goal of 31 days", { ...lone, ...dateAfter(1, 31) }, false, false],
    ["a goal with no days", { ...lone, goal: { "date-after": { from: 3 } } }, false, false],
    [
      "a goal from the sixth Sunday",
      { ...lone, ...dateAfter({ day: "sun", nth: 6 }, 1) },
      false,
      false,
    ],
    ["a goal from a day with no count", { ...lone, ...dateAfter({ day: "sun" }, 1) }, false, false],
    [
      "a goal from a day with a member more",
      { ...lone, ...dateAfter({ day: "sun", nth: 1, of: "may" }, 1) },
      false,
      false,
    ],
    ["a goal of a day on a strip", { ...row, goal: { weekday: { date: 8 } } }, false, false],
    [
      "a goal from the n-th day on a strip",
      { ...row, ...dateAfter({ day: "sun", nth: 1 }, 1) },
      false,
      false,
    ],
    ["a goal of a wheel on a page", { ...lone, goal: { after: { days: 2 } } }, false, false],
    ["a goal of a time on a page", { ...lone, goal: { read: { clock: "A" } } }, false, false],
    ["a goal of a date on a wheel", { ...wheel, ...dateAfter(3, 7) }, false, false],
    [
      "a goal of a day of a date on a dial",
      { ...dial, goal: { weekday: { date: 3 } } },
      false,
      false,
    ],
    ["a wheel still read as it was", { ...wheel, goal: { after: { days: 2 } } }, true, true],
    ["two days of one ID", day(1, { id: "mon" }), true, false],
    ["two days of one name", day(1, { label: "Monday" }), true, false],
    ["a day of the 1st that is no day of the page", pageOf({ first: "noday" }), true, false],
    ["a name hidden that is no day of the page", pageOf({ askDays: ["noday"] }), true, false],
    ["a mark off the page", pageOf({ length: 30, marks: { "31": "fish" } }), true, false],
    ["a blot off the page", pageOf({ length: 30, blots: [31] }), true, false],
    ["a date asked off the page", pageOf({ length: 30, ask: 31 }), true, false],
    ["a start off the strip", stripOf({ start: 5 }), true, false],
    ["a mark under a blot", pageOf({ marks: { "12": "fish" }, blots: [12] }), true, false],
    ["a date asked under a blot", pageOf({ blots: [12], ask: 12 }), true, false],
    ["a strip of one date", { strip: { first: 6, last: 6 } }, true, false],
    ["a strip of fifteen dates", { strip: { first: 6, last: 20 } }, true, false],
    [
      "a goal of the day of a date off the page",
      { ...pageOf({ length: 30 }), goal: { weekday: { date: 31 } } },
      true,
      false,
    ],
    ["a goal from a date off the strip", { ...row, ...dateAfter(5, 2) }, true, false],
    ["a goal whose days end past the last date", { ...lone, ...dateAfter(25, 7) }, true, false],
    [
      "a goal from a fifth day the month lacks",
      { ...lone, ...dateAfter({ day: "wed", nth: 5 }, 1) },
      true,
      false,
    ],
    [
      "a goal from a day that is no day of the page",
      { ...lone, ...dateAfter({ day: "noday", nth: 1 }, 1) },
      true,
      false,
    ],
    [
      "a goal that counts to the start of a peg that hops",
      { ...pageOf({ start: 18 }), ...hopping, ...dateAfter(11, 7) },
      true,
      false,
    ],
    [
      "a goal that counts to the start of a peg that stands still",
      { ...pageOf({ start: 18 }), ...dateAfter(11, 7) },
      true,
      true,
    ],
  ];

  test.each(samples)("%s", (_, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(cycle.read(scene).ok).toBe(kind);
  });

  test("takes the moves, states and keys of a page, and no other", () => {
    for (const move of [hop(1), hop(-1), hop(7), hop(20), hop(-20)]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(true);
    }
    for (const move of [hop(0), hop(366), hop(1.5), { hop: {} }, { hop: 1 }]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    for (const state of [{}, { hops: 0 }, { hops: 30 }, { hops: -30 }]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(true);
    }
    for (const state of [{ hops: 366 }, { hops: -366 }, { hops: 1.5 }, { hops: 3, more: 1 }]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
    for (const k of [1, 18, 31, ["fri"]] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(true);
    }
    for (const k of [-1, 481, 18.5, "18", [18], ["head-fri"]] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(false);
    }
  });
});
