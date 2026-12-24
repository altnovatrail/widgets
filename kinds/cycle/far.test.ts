// The wheel of days past a month: a peg that goes as far as a year for the count its goal asks, the
// states that makes, the marks of dates reached on the way — found by their count of days, one a
// day at most, hidden by a lesson's step —, and what a far peg is refused beside.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { cycle, limit, workLimit } from "./index.ts";
import { onWheel, type State } from "./kind.ts";
import { parts, shownMarks } from "./parts.ts";
import { cycleSchema, schemaId, version } from "./schema.ts";
import { maxHops, maxReached, monthHops, reachedPart, reachOf, weekDays } from "./wheel.ts";
import type { WheelScene } from "./wheelScene.ts";

const read = (input: unknown): WheelScene => {
  const r = cycle.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  if (!onWheel(r.scene)) throw new Error("no wheel, where these tests read one");
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = cycle.read(input);
  return r.ok ? [] : r.errors;
};

const names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const days = names.map((label) => ({
  id: label.slice(0, 3).toLowerCase(),
  label,
  short: label.slice(0, 3),
}));

// 5 March, a Tuesday, with the marks, the goal and what else the scene gives.
const march = (more: object, goal: object | undefined, operations: object = { hop: {} }) => ({
  wheel: { days, today: "tue", sheets: [{ at: "tue", tag: "5 March" }], ...more },
  operations,
  ...(goal === undefined ? {} : { goal }),
});
const daysOn = (count: number) => ({ after: { days: count } });
const april = [{ days: 31, tag: "5 April" }];

const played = (scene: WheelScene, state: State, by: number) =>
  cycle.play(scene, state, { hop: { by } }, { version: 0, seed: "0" });

describe("a count past a month", () => {
  test("lets the peg a year from its start, either way, where the goal asks more than a month", () => {
    expect([20, 21, 31, 32, 365].map((count) => reachOf("day", count, 0))).toEqual([
      20,
      monthHops,
      monthHops,
      maxHops,
      maxHops,
    ]);
    // A wheel of the months counts none so far, whatever its goal.
    expect(reachOf("month", 20, 21)).toBe(20);
    const scene = read(march({}, daysOn(61)));
    expect(scene).toMatchObject({ reach: maxHops, by: 61, answer: "sun" });
    const start = cycle.start(scene);
    for (const way of [1, -1]) {
      const year = played(scene, start, way * maxHops);
      if (!year.ok) throw new Error(year.reason);
      expect(year.state).toEqual({ hops: way * maxHops });
      expect(played(scene, year.state, way)).toEqual({ ok: false, reason: "too-far" });
    }
    expect(played(scene, start, maxHops + 1)).toEqual({ ok: false, reason: "not-a-move" });
  });

  test("is met by its own days alone, not by the days its whole weeks leave", () => {
    const scene = read(march({}, daysOn(61)));
    expect(cycle.meets(scene, { hops: 61 })).toBe(true);
    expect(cycle.meets(scene, { hops: 5 })).toBe(false);
    const left = read(march({}, daysOn(5)));
    expect(cycle.meets(left, { hops: 5 })).toBe(true);
    expect(left.answer).toBe(scene.answer);
  });

  test("names the day a month, two, a hundred days and a year on, and back", () => {
    const day = (goal: object) => read(march({}, goal)).answer;
    expect([daysOn(31), daysOn(62), daysOn(100), daysOn(365)].map(day)).toEqual([
      "fri",
      "mon",
      "thu",
      "wed",
    ]);
    expect(day({ before: { days: 365 } })).toBe("mon");
    expect(errorsOf(march({}, daysOn(366)))).toEqual([
      { path: "/goal/after/days", message: "a whole number from 1 to 365" },
    ]);
  });

  test("holds a state for each day of a year either way, within the limits", () => {
    const year = march({ marks: april }, daysOn(maxHops), { hop: { week: true } });
    const graph = stateGraph(cycle, year, "0");
    const states = 2 * maxHops + 1;
    expect(states).toBe(731);
    expect(graph.ok && graph.graph.nodes.length).toBe(states);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 10);
    expect(proofJson(prove(cycle, year, "0"))).toMatchObject({ key: ["wed"] });
    // Beside a day to choose they would be past the limit, so a far peg has none.
    expect(states * (weekDays + 1)).toBeGreaterThan(limit);
    expect(errorsOf(march({}, daysOn(61), { hop: {}, choose: {} }))).toEqual([
      {
        path: "/operations/choose",
        message: "no day to choose beside a peg that hops further than 31 days",
      },
    ]);
    expect(errorsOf(march({}, daysOn(31), { hop: {}, choose: {} }))).toEqual([]);
    expect(errorsOf(march({}, daysOn(61), { choose: {} }))).toEqual([]);
  });
});

describe("a mark of a date reached", () => {
  test("stands by the day its count comes to, on or back, in the scene's order", () => {
    const scene = read(march({ marks: [...april, { days: -33, tag: "31 January" }] }, daysOn(61)));
    expect(scene.wheel.marks).toEqual([
      { days: 31, tag: "5 April", at: "fri" },
      { days: -33, tag: "31 January", at: "thu" },
    ]);
    expect(scene.wheel.marks).toHaveLength(maxReached);
    expect(read(march({}, daysOn(61))).wheel.marks).toEqual([]);
    // A mark is no goal's: a wheel to look at has it too.
    expect(read(march({ marks: april }, undefined, {})).wheel.marks).toHaveLength(1);
  });

  test("is a part between the sheets and the peg, but on a step that hides it", () => {
    const scene = read(march({ marks: april }, daysOn(61)));
    const ids = (hidden: string[]) => parts(scene, hidden).map((part) => part.id);
    expect(reachedPart("fri")).toBe("date-fri");
    expect(ids([]).slice(-5)).toEqual(["sheet-tue", "date-fri", "peg", "back", "on"]);
    expect(ids(["date-fri"]).slice(-4)).toEqual(["sheet-tue", "peg", "back", "on"]);
    // Nothing else of a wheel hides.
    expect(ids(["sheet-tue", "peg", "fri"])).toEqual(ids([]));
    expect(shownMarks(scene, ["date-fri"])).toEqual([]);
    expect(shownMarks(scene, ["date-tue"])).toHaveLength(1);
  });

  test("is refused by a day that holds a sheet or another mark, on none, too far, and on a wheel of dates or months", () => {
    const taken = "a day beside which no sheet and no other mark stands";
    const marks = (...list: unknown[]) => errorsOf(march({ marks: list }, daysOn(61)));
    expect(marks({ days: 28, tag: "2 April" })).toEqual([
      { path: "/wheel/marks/0/days", message: taken },
    ]);
    expect(marks({ days: 3, tag: "8 March" }, { days: 10, tag: "15 March" })).toEqual([
      { path: "/wheel/marks/1/days", message: taken },
    ]);
    expect(marks()).toHaveLength(1);
    expect(marks(1)).toHaveLength(1);
    expect(marks({ days: 0, tag: "x" })).toHaveLength(1);
    expect(marks({ days: 366, tag: "x" })).toHaveLength(1);
    expect(marks({ days: 3 })).toHaveLength(1);
    expect(marks({ days: 3, tag: "a tag of too many" })).toHaveLength(1);
    expect(marks({ days: 3, tag: "x", at: "fri" })).toHaveLength(1);
    // Its gap to the next day would be a part of the name of a mark by that day.
    const named = days.map((day) => (day.id === "sat" ? { ...day, id: "date" } : day));
    expect(errorsOf(march({ days: named, marks: april }, daysOn(61)))).toEqual([
      { path: "/wheel/marks", message: "a wheel with no day of the ID date" },
    ]);
    const months = names
      .concat(names)
      .slice(0, 12)
      .map((_, i) => ({
        id: `m${"abcdefghijkl"[i]}`,
        label: `Month ${i + 1}`,
        short: `M${i + 1}`,
      }));
    expect(errorsOf({ wheel: { months, today: "ma", marks: april } })).toHaveLength(1);
  });
});

test("the schema takes a year's count, a far peg's moves and states and the marks, and nothing past them", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(cycleSchema());
  const sceneValid = ajv.compile({ $ref: schemaId(version) });
  expect(sceneValid(march({ marks: april }, daysOn(365)))).toBe(true);
  for (const marks of [
    [],
    [...april, ...april, ...april],
    [{ days: 0, tag: "x" }],
    [{ days: 366, tag: "x" }],
    [{ days: 3 }],
    [{ days: 3, tag: "" }],
    [{ days: 3, tag: "x", at: "fri" }],
  ]) {
    expect(sceneValid(march({ marks }, daysOn(61))), JSON.stringify(marks)).toBe(false);
  }
});
