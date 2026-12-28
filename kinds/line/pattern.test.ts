import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { line } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import type { State } from "./line.ts";
import { patternOf } from "./pattern.ts";
import { registry } from "./registry.ts";
import { lineSchema, schemaId } from "./schema.ts";
import { ASKED } from "./things.ts";

const at = { version: 0, seed: "0" };
const beads = { red: { bead: "red" }, blue: { bead: "blue" }, yellow: { bead: "yellow" } };
const cards = (...ns: number[]) => Object.fromEntries(ns.map((n) => [`c${n}`, { card: n }]));
const dots = (...ns: number[]) =>
  Object.fromEntries(ns.map((n) => [`d${n}`, { card: n, dots: true }]));

/** A scene of a row of things with a goal of the pattern, and the line's members beside. */
const row = (
  holds: readonly (string | null)[],
  goal: Json,
  more: Record<string, Json> = {},
  operations: Record<string, Json> = {},
) => ({
  line: { places: holds.length, first: 1, things: beads, holds: [...holds], ...more },
  operations,
  goal: { pattern: goal },
});

const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errors = (input: unknown) => {
  const r = line.read(input);
  return r.ok ? [] : r.errors;
};

const play = (scene: Scene, moves: readonly Move[]): State => {
  let state = line.start(scene);
  for (const move of moves) {
    const played = line.play(scene, state, move, at);
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  }
  return state;
};

const rule = (input: unknown) =>
  patternOf(
    read(input).line,
    (input as { goal?: { pattern?: { turns?: unknown } } }).goal?.pattern?.turns === true,
  );

const riddle = ["blue", "yellow", "yellow", "blue", "yellow", "yellow", "blue", ASKED];
const box = ["red", "blue", "yellow"];
const asked =
  'what the goal asks: "ask", "count" a thing, "nth" of a thing, "stage" of a number, "total" of the row, "step" after a place, "past" a bound, or "places" by a thing\'s count';

describe("the rule of a row", () => {
  test("is the shortest part of 1 to 6 things shown whole twice, with where each copy starts", () => {
    expect(rule(row(riddle, { ask: "row" }))).toEqual({
      rule: { part: ["blue", "yellow", "yellow"], copies: [1, 4] },
      row: ["blue", "yellow", "yellow", "blue", "yellow", "yellow", "blue", "yellow"],
    });
    // A part of one thing; one of two that a longer part fitting too agrees with.
    expect(rule(row(["red", "red", null], { ask: "row" }))).toMatchObject({
      rule: { part: ["red"], copies: [1, 2] },
    });
    expect(
      rule(row(["red", "blue", "red", "blue", "red", "blue", "red", "blue", null], { ask: "row" })),
    ).toMatchObject({ rule: { part: ["red", "blue"] } });
  });

  test("reads the part from the first place whole copies start at, past a hidden one", () => {
    const hidden = [ASKED, "blue", "yellow", "red", "blue", "yellow", "red"];
    expect(rule(row(hidden, { ask: "row" }))).toMatchObject({
      rule: { part: ["blue", "yellow", "red"], copies: [2, 5] },
      row: ["red", "blue", "yellow", "red", "blue", "yellow", "red"],
    });
  });

  test("comes round a ring in whole parts, copies read past its last place", () => {
    const ring = { closed: true };
    const round = ["blue", "red", ASKED, null, "red", "yellow", "blue", "red", "yellow"];
    expect(rule(row(round, { ask: "row" }, ring))).toMatchObject({
      rule: { part: ["red", "yellow", "blue"], copies: [5, 8] },
      row: ["blue", "red", "yellow", "blue", "red", "yellow", "blue", "red", "yellow"],
    });
    // Five beads round a ring, red, blue twice and a "?": a part of two would not close it.
    const five = row(["red", "blue", "red", "blue", ASKED], { ask: "row" }, ring);
    expect(errors(five)).toEqual([
      { path: "/goal/pattern", message: expect.stringContaining("a part of 1 to 6 things") },
    ]);
  });

  test("is the step of cards of one form, shown on two pairs of neighbours", () => {
    const step = (holds: (string | null)[], things: Json) =>
      rule(row(holds, { ask: "row" }, { things }));
    expect(step(["c4", "c6", ASKED, "c10", "c12"], cards(4, 6, 10, 12))).toEqual({
      rule: { step: 2, grows: 0, form: "card" },
      row: [4, 6, 8, 10, 12],
    });
    expect(step(["d9", "d7", "d5", ASKED], dots(9, 7, 5))).toEqual({
      rule: { step: -2, grows: 0, form: "dots" },
      row: [9, 7, 5, 3],
    });
  });

  test("is a step that changes by one number, from four numbers in a row, back to the first place", () => {
    const step = (holds: (string | null)[], ...numbers: number[]) =>
      rule(row(holds, { ask: "row" }, { things: cards(...numbers) }));
    expect(step(["c1", "c3", "c6", "c10", null], 1, 3, 6, 10)).toEqual({
      rule: { step: 2, grows: 1, form: "card" },
      row: [1, 3, 6, 10, 15],
    });
    expect(step([null, null, "c23", "c16", "c10", "c5"], 23, 16, 10, 5)).toEqual({
      rule: { step: -9, grows: 1, form: "card" },
      row: [40, 31, 23, 16, 10, 5],
    });
    // Four in a row tell the step, and a number elsewhere on the row that breaks it is none.
    const errorsOf = (holds: (string | null)[], ...numbers: number[]) =>
      errors(row(holds, { ask: "row" }, { things: cards(...numbers) })).map((e) => e.message);
    const none = [expect.stringContaining("or each so many times the one before, four in a row")];
    expect(errorsOf(["c1", "c3", "c6", null, "c15"], 1, 3, 6, 15)).toEqual(none);
    expect(errorsOf(["c1", "c3", "c6", "c10", null, "c20"], 1, 3, 6, 10, 20)).toEqual(none);
    expect(errorsOf(["c1", "c3", "c6", "c11", null], 1, 3, 6, 11)).toEqual(none);
  });

  test("is refused where growing steps read as another rule too, or come to nothing or turn back", () => {
    const messages = (holds: (string | null)[], ...numbers: number[]) =>
      errors(row(holds, { ask: "row" }, { things: cards(...numbers) })).map((e) => e.message);
    expect(messages(["c2", "c3", "c5", "c8", null], 2, 3, 5, 8)).toEqual([
      "steps that grow by one number, not each number the two before it together",
    ]);
    const turns = "steps that grow by one number and never come to nothing or turn back on the row";
    expect(messages(["c10", "c7", "c5", "c4", null], 10, 7, 5, 4)).toEqual([turns]);
    expect(messages(["c4", "c4", "c5", "c7", null], 4, 5, 7)).toEqual([turns]);
  });

  test("reads figures by their count of squares, never beside cards", () => {
    const figures = { a: { figure: ["#"] }, b: { figure: ["#+"] }, c: { figure: ["##+"] } };
    expect(rule(row(["a", "b", "c", null], { ask: "row" }, { things: figures }))).toEqual({
      rule: { step: 1, grows: 0, form: "figure" },
      row: [1, 2, 3, 4],
    });
    const mixed = { ...figures, ...cards(3) };
    expect(errors(row(["a", "b", "c3", null], { ask: "row" }, { things: mixed }))).toHaveLength(1);
    // Squares are one at least: a row that falls to none is refused.
    expect(
      errors(row(["c", "b", "a", null], { ask: "row" }, { things: figures })).map((e) => e.message),
    ).toEqual(["the step puts no figure of 1 to 10000 squares on place 4"]);
  });

  test("is a part of five or six things, and none of seven", () => {
    const things = Object.fromEntries(
      ["apple", "pear", "lemon", "banana", "kiwi", "plum", "cherry"].map((id, i) => [
        id,
        { bead: ["red", "blue", "yellow", "green", "orange", "white", "pink"][i] as string },
      ]),
    );
    const twice = (n: number) => {
      const part = Object.keys(things).slice(0, n);
      return row([...part, ...part, null], { ask: "row" }, { things });
    };
    for (const n of [5, 6]) {
      expect(rule(twice(n))).toMatchObject({ rule: { copies: [1, n + 1] } });
    }
    expect(errors(twice(7))).toHaveLength(1);
  });

  test("is none where the cards keep no one step, or show it once, or are on a ring", () => {
    const none = (holds: (string | null)[], things: Json, more: Record<string, Json> = {}) =>
      errors(row(holds, { ask: "row" }, { things, ...more }));
    const message = expect.stringContaining("a part of 1 to 6 things");
    const refused = [{ path: "/goal/pattern", message }];
    expect(none(["c4", "c6", "c8", ASKED, "c11"], cards(4, 6, 8, 11))).toEqual(refused);
    expect(none(["c4", "c6", ASKED, null], cards(4, 6))).toEqual(refused);
    expect(none(["c4", ASKED, "c8", ASKED], cards(4, 8))).toEqual(refused);
    expect(none(["c4", "c5", "c6", ASKED], cards(4, 5, 6), { closed: true })).toEqual(refused);
    expect(none(["c4", "d5", "c6", ASKED], { ...cards(4, 6), ...dots(5) })).toEqual(refused);
    expect(none(["c4", "red", "c6", ASKED], { ...cards(4, 6), ...beads })).toEqual(refused);
    // A row of no things given, and a line that names none.
    expect(errors(row([null, null, null], { ask: "row" }))).toEqual(refused);
    expect(
      errors({
        line: { places: 3, things: beads },
        operations: {},
        goal: { pattern: { ask: "row" } },
      }),
    ).toEqual(refused);
  });

  test("is refused where the step leaves the cards' numbers", () => {
    const tooMany = row(["d10", "d11", "d12", null], { ask: "row" }, { things: dots(10, 11, 12) });
    expect(errors(tooMany)).toEqual([
      { path: "/goal/pattern", message: "the step puts no card from 0 to 12 on place 4" },
    ]);
  });

  test("is refused where two parts fit and put different things on a place to fill", () => {
    const two = row(["red", "blue", "red", null, null, null, "red", "blue", "red"], { ask: "row" });
    expect(errors(two)).toEqual([
      {
        path: "/goal/pattern",
        message: "one part that repeats, where two fit the row and put different things on a place",
      },
    ]);
  });
});

describe("what the goal asks", () => {
  test("the row continued: the fewest fills, met where each place to fill holds the rule's thing", () => {
    const scene = read(
      row(
        ["red", "red", "blue", "red", "red", "blue", null, ASKED],
        { ask: "row" },
        { box },
        { fill: {} },
      ),
    );
    expect(line.asks?.(scene)).toEqual({ key: "fewest" });
    expect(line.meets(scene, play(scene, [{ fill: { at: 7, thing: "red" } }]))).toBe(false);
    const right = play(scene, [
      { fill: { at: 7, thing: "red" } },
      { fill: { at: 8, thing: "red" } },
    ]);
    expect(line.meets(scene, right)).toBe(true);
    expect(
      proofJson(
        prove(
          line,
          row(
            ["red", "red", "blue", "red", "red", "blue", null, ASKED],
            { ask: "row" },
            { box },
            { fill: {} },
          ),
          "0",
        ),
      ),
    ).toMatchObject({ key: 2 });
  });

  test("the row of a step continued by cards of its numbers and form", () => {
    const things = { ...cards(1, 2, 3, 4), ...dots(4) };
    const input = row(
      ["c1", "c2", "c3", null],
      { ask: "row" },
      { things, box: ["c4", "d4"] },
      { fill: {} },
    );
    const scene = read(input);
    expect(line.meets(scene, play(scene, [{ fill: { at: 4, thing: "d4" } }]))).toBe(false);
    expect(line.meets(scene, play(scene, [{ fill: { at: 4, thing: "c4" } }]))).toBe(true);
  });

  test('the thing on the "?": its part of the box, met by a fill or a tap', () => {
    const input = row(riddle, { ask: "thing" }, { box }, { fill: {}, choose: {} });
    const scene = read(input);
    expect(proofJson(prove(line, input, "0"))).toMatchObject({
      key: ["box-yellow"],
      asks: "parts",
    });
    expect(line.meets(scene, line.start(scene))).toBe(false);
    expect(line.meets(scene, play(scene, [{ fill: { at: 8, thing: "blue" } }]))).toBe(false);
    expect(line.meets(scene, play(scene, [{ fill: { at: 8, thing: "yellow" } }]))).toBe(true);
    expect(line.meets(scene, play(scene, [{ choose: "yellow" }]))).toBe(true);
    // A thing on the "?" speaks for the row: a wrong one is no answer whatever the box has chosen,
    // and a right one answers whatever it has.
    const wrongOnRow = play(scene, [{ choose: "yellow" }, { fill: { at: 8, thing: "blue" } }]);
    expect(line.meets(scene, wrongOnRow)).toBe(false);
    expect(line.meets(scene, { ...wrongOnRow, filled: { "8": "yellow" }, chosen: "red" })).toBe(
      true,
    );
  });

  test('the thing on the "?" of a step: the one card of the box with its number', () => {
    const things = { ...cards(2, 4, 6, 8) };
    const input = row(
      ["c2", "c4", "c6", ASKED],
      { ask: "thing" },
      { things, box: ["c6", "c8"] },
      { choose: {} },
    );
    expect(proofJson(prove(line, input, "0"))).toMatchObject({ key: ["box-c8"] });
    const twice = { ...cards(2, 4, 6, 8), eight: { card: 8 } };
    const two = row(
      ["c2", "c4", "c6", ASKED],
      { ask: "thing" },
      { things: twice, box: ["c8", "eight"] },
    );
    expect(errors(two)).toEqual([
      {
        path: "/goal/pattern",
        message: 'the row of options, holding the one thing the rule puts on the "?"',
      },
    ]);
  });

  test('the number on the card on the "?", met by a card of it put there or chosen', () => {
    const things = { ...cards(1, 3), three: { card: 3, dots: true } };
    const input = row(
      ["c3", "c1", "c3", "c1", ASKED],
      { ask: "number" },
      { things, box: ["c1", "three"] },
      { fill: {}, choose: {} },
    );
    const scene = read(input);
    expect(line.asks?.(scene)).toMatchObject({ key: "value", value: 3 });
    expect(line.meets(scene, play(scene, [{ fill: { at: 5, thing: "c1" } }]))).toBe(false);
    expect(line.meets(scene, play(scene, [{ fill: { at: 5, thing: "three" } }]))).toBe(true);
    expect(line.meets(scene, play(scene, [{ choose: "three" }]))).toBe(true);
    expect(
      line.meets(scene, play(scene, [{ choose: "three" }, { fill: { at: 5, thing: "c1" } }])),
    ).toBe(false);
  });

  test("a count of a thing once the part continues the row, whatever the learner fills", () => {
    const input = row(
      ["red", "red", "blue", "red", "red", "blue", null, null, null, null],
      { count: "red" },
      { box },
      { fill: {} },
    );
    expect(proofJson(prove(line, input, "0"))).toMatchObject({ key: 7, asks: "value" });
    expect(
      proofJson(
        prove(
          line,
          row(["red", "red", "blue", "red", "red", "blue", null], { count: "yellow" }),
          "0",
        ),
      ),
    ).toMatchObject({ key: 0 });
  });

  test.each([
    ["neither ask nor count", {}, "", asked],
    ["both", { ask: "row", count: "red" }, "", asked],
    ["a count and places", { count: "red", places: { red: 2 } }, "", asked],
    ["turns of no truth", { count: "red", turns: 1 }, "/turns", "true or false"],
    [
      "places of two things",
      { places: { red: 2, blue: 1 } },
      "/places",
      "one thing, with its count",
    ],
    ["places of no map", { places: 2 }, "/places", "an object"],
    [
      "places of no thing",
      { places: { green: 2 } },
      "/places/green",
      "the ID of a thing of the line's things",
    ],
    ["places of no count", { places: { red: 0 } }, "/places/red", "a whole number from 1 to 101"],
    ["another ask", { ask: "next" }, "/ask", "row, thing or number"],
    ["a count of no thing", { count: "green" }, "/count", "the ID of a thing of the line's things"],
    ["a count of no ID", { count: 3 }, "/count", "the ID of a thing of the line's things"],
    ["a member of no name", { ask: "row", by: 1 }, "/by", "no member of this name is allowed here"],
  ])("is refused with %s", (_name, goal, at, message) => {
    expect(errors(row(riddle, goal as Json, { box }))).toEqual([
      { path: `/goal/pattern${at}`, message },
    ]);
  });

  test("is refused where the question does not fit the row", () => {
    const refused = (input: unknown, message: string) =>
      expect(errors(input)).toEqual([{ path: "/goal/pattern", message }]);
    const step = { things: cards(1, 2, 3, 4) };
    refused(
      row(["c1", "c2", "c3", null], { count: "c4" }, step),
      "a count of a thing, in a row whose part repeats",
    );
    refused(
      row(riddle, { ask: "number" }, { box }),
      'a card or a figure on the "?", whose number the goal asks',
    );
    refused(
      row(riddle.slice(0, 7), { ask: "row" }),
      "a place to fill, on which the rule continues the row",
    );
    const one = 'one "?" on the row, the place the goal asks about';
    refused(row(riddle.slice(0, 7), { ask: "thing" }, { box }), one);
    refused(row([...riddle, ASKED], { ask: "thing" }, { box }), one);
    refused(
      row(riddle, { ask: "thing" }),
      'the row of options, holding the one thing the rule puts on the "?"',
    );
    refused(
      row(riddle, { ask: "thing" }, { box: ["red", "blue"] }),
      'the row of options, holding the one thing the rule puts on the "?"',
    );
  });
});

describe("two things by turns, as the statement tells", () => {
  // Pia's string: a moon, a star, a gap, a star, a moon, a gap, a moon — the part whole once.
  const things = {
    moon: { shape: "moon", color: "blue" },
    star: { shape: "star", color: "yellow" },
  };
  const pia = ["moon", "star", null, "star", "moon", null, "moon"];

  test("needs no copy whole twice: each of the two given on a place is enough", () => {
    expect(errors(row(pia, { count: "moon" }, { things }))).toEqual([
      {
        path: "/goal/pattern",
        message:
          "a part of 1 to 6 things shown whole at least twice, or cards or figures whose numbers keep one step, shown at least twice, or a step that changes by one number, or each so many times the one before, four in a row",
      },
    ]);
    expect(rule(row(pia, { count: "moon", turns: true }, { things }))).toEqual({
      rule: { part: ["moon", "star"], copies: [1] },
      row: ["moon", "star", "moon", "star", "moon", "star", "moon"],
    });
    expect(
      proofJson(prove(line, row(pia, { count: "moon", turns: true }, { things }), "0")),
    ).toEqual(expect.objectContaining({ key: 4, asks: "value" }));
  });

  test("reads the part from its first whole copy, else from the row's first place", () => {
    const late = row(
      [null, "star", null, "star", "moon", null],
      { count: "star", turns: true },
      { things },
    );
    expect(rule(late)).toMatchObject({ rule: { part: ["star", "moon"], copies: [4] } });
    // The first whole copy starts on an even place, before one on an odd place.
    const first = row(
      [null, "star", "moon", null, "moon", "star"],
      { count: "star", turns: true },
      { things },
    );
    expect(rule(first)).toMatchObject({ rule: { part: ["star", "moon"], copies: [2] } });
    const none = row(["moon", null, null, "star"], { count: "star", turns: true }, { things });
    expect(rule(none)).toMatchObject({ rule: { part: ["moon", "star"], copies: [] } });
  });

  test("is refused where the two are not both given, are one, or disagree, and on an odd ring", () => {
    const refused =
      "two things by turns, each given on a place, and on a ring an even count of places";
    for (const holds of [
      ["moon", null, "moon", null],
      ["moon", "moon", null, null],
      ["moon", "star", "star", null],
    ]) {
      expect(errors(row(holds, { count: "moon", turns: true }, { things }))).toEqual([
        { path: "/goal/pattern", message: refused },
      ]);
    }
    expect(
      errors(
        row(["moon", "star", "moon"], { count: "moon", turns: true }, { things, closed: true }),
      ),
    ).toEqual([{ path: "/goal/pattern", message: refused }]);
  });
});

describe("the places of a ring, by the count of a thing", () => {
  // Nia's bracelet: six red beads, a white one between every two, closed into a ring.
  const things = { red: { bead: "red" }, white: { bead: "white" } };
  const nia = ["red", "white", "red", "white", "red", null, "red", null, "red", null, "red", null];
  const ring = (goal: Json, holds = nia) =>
    row(holds, goal, { things, closed: true, box: ["red", "white"] }, { fill: {} });

  test("is the ring's places, where the part continued round it holds the count given", () => {
    const scene = read(ring({ places: { red: 6 } }));
    expect(proofJson(prove(line, ring({ places: { red: 6 } }), "0"))).toEqual(
      expect.objectContaining({ key: 12, asks: "value" }),
    );
    expect(line.meets(scene, line.start(scene))).toBe(false);
    const whites = [6, 8, 10, 12].map((at) => ({ fill: { at, thing: "white" } }));
    expect(line.meets(scene, play(scene, whites))).toBe(true);
  });

  test("is refused where the ring holds another count, or on an open row", () => {
    expect(errors(ring({ places: { red: 5 } }))).toEqual([
      {
        path: "/goal/pattern/places",
        message:
          "a ring whose part, continued round it, puts the count given of the thing there, not 6",
      },
    ]);
    expect(
      errors(row(nia, { places: { red: 6 } }, { things, box: ["red", "white"] }, { fill: {} })),
    ).toEqual([
      {
        path: "/goal/pattern/places",
        message:
          "a ring, whose places the count of a thing tells: a row's may be one more or fewer",
      },
    ]);
    expect(
      errors(row(["c1", "c2", "c3", null], { places: { c1: 1 } }, { things: cards(1, 2, 3) })),
    ).toEqual([
      { path: "/goal/pattern", message: "a count of a thing, in a row whose part repeats" },
    ]);
  });
});

describe("the place of a number", () => {
  const seats = (stage: Json, more: Record<string, Json> = {}, first = 1) =>
    row(["c12", "c16", "c20"], { stage, ...more }, { first, things: cards(12, 16, 20) });

  test("is where the step puts it past the row, counted from its first place", () => {
    const value = (input: unknown) => line.asks?.(read(input));
    expect(value(seats(100))).toMatchObject({ key: "value", value: 23 });
    expect(value(seats(100, {}, 0))).toMatchObject({ value: 22 });
    expect(value(seats(9996))).toMatchObject({ value: 2497 });
    // On a place of the row left to fill, and by a step that grows.
    const stairs = (stage: number) =>
      row(
        ["c1", "c3", "c6", "c10", null],
        { stage },
        { things: cards(1, 3, 6, 10, 15), box: ["c15"] },
        { fill: {} },
      );
    expect(value(stairs(15))).toMatchObject({ value: 5 });
    expect(value(stairs(28))).toMatchObject({ value: 7 });
    // The learner writes the number; a state meets the goal once the row is continued.
    const scene = read(stairs(28));
    expect(line.meets(scene, line.start(scene))).toBe(false);
    expect(line.meets(scene, play(scene, [{ fill: { at: 5, thing: "c15" } }]))).toBe(true);
  });

  test("is refused where no place has it, the row gives it, or a part repeats", () => {
    const message = (input: unknown) => errors(input).map((e) => [e.path, e.message]);
    const at = "/goal/pattern/stage";
    expect(message(seats(45))).toEqual([
      [at, "a number the step puts on a place, at most place 10000"],
    ]);
    expect(message(seats(16))).toEqual([[at, "a number the row does not give"]]);
    expect(message(row(riddle, { stage: 3 }))).toEqual([
      [at, "a number of a row that keeps a step"],
    ]);
    expect(message(seats("many"))).toEqual([[at, expect.any(String)]]);
    // Steps that fall by less each time end where they come to nothing.
    const falling = row(
      ["c40", "c31", "c23", "c16"],
      { stage: 2 },
      { things: cards(40, 31, 23, 16) },
    );
    expect(message(falling)).toEqual([
      [at, "a number the step puts on a place, at most place 10000"],
    ]);
  });
});

describe("a figure asked", () => {
  const figures = {
    s1: { figure: ["#"] },
    s2: { figure: ["#.", "++"] },
    s3: { figure: ["#..", "##.", "+++"] },
    s4: { figure: ["#...", "##..", "###.", "++++"] },
  };
  const stairs = (
    ask: string,
    box: string[],
    things: Record<string, Json>,
    more: Record<string, Json> | null = {},
  ) =>
    row(
      ["s1", "s2", "s3", "s4", ...(more === null ? [] : [ASKED])],
      { ask, ...(more ?? { at: 6 }) },
      { things: { ...figures, ...things }, box },
      { choose: {} },
    );
  const five = { figure: ["#....", "##...", "###..", "####.", "+++++"] };

  test("is answered by the figure itself, or by the card of its number", () => {
    const parts = (input: unknown) => line.asks?.(read(input));
    expect(parts(stairs("thing", ["s5", "s4"], { s5: five }))).toMatchObject({
      parts: ["box-s5"],
    });
    expect(parts(stairs("thing", ["c14", "c15"], cards(14, 15)))).toMatchObject({
      parts: ["box-c15"],
    });
    expect(errors(stairs("thing", ["s5", "c15"], { s5: five, ...cards(15) }))).toHaveLength(1);
    const scene = read(stairs("number", ["c14", "c15"], cards(14, 15)));
    expect(line.asks?.(scene)).toMatchObject({ key: "value", value: 15 });
    expect(line.meets(scene, play(scene, [{ choose: "c15" }]))).toBe(true);
    expect(line.asks?.(read(stairs("number", ["c21", "c28"], cards(21, 28), null)))).toMatchObject({
      value: 21,
    });
  });

  test("by its number is answered by a figure put on the place too", () => {
    const input = stairs("number", ["s5", "s4"], { s5: five });
    const scene = read({ ...input, operations: { fill: {}, choose: {} } });
    expect(line.meets(scene, play(scene, [{ fill: { at: 5, thing: "s4" } }]))).toBe(false);
    expect(line.meets(scene, play(scene, [{ fill: { at: 5, thing: "s5" } }]))).toBe(true);
    expect(line.meets(scene, play(scene, [{ choose: "s5" }]))).toBe(true);
  });

  test("past the row is refused where the step puts none there", () => {
    const falling = row(
      ["c40", "c31", "c23", "c16"],
      { ask: "number", at: 20 },
      { things: cards(40, 31, 23, 16) },
    );
    expect(errors(falling).map((e) => e.path)).toEqual(["/goal/pattern/at"]);
  });
});

describe("the schema of the goal", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(lineSchema(registry));
  const id = schemaId(registry.version);
  const sceneValid = ajv.compile({ $ref: id });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  // A goal, whether the schema takes it, and whether the kind reads it on the riddle's row: the kind
  // refuses what the schema cannot say — a thing the line lacks —, never the reverse.
  test.each([
    [{ ask: "thing" }, true, true],
    [{ ask: "row" }, true, true],
    [{ count: "blue" }, true, true],
    [{ count: "green" }, true, false],
    [{ ask: "next" }, false, false],
    [{}, false, false],
    [{ ask: "row", count: "blue" }, false, false],
    [{ count: "Blue" }, false, false],
    [{ count: "blue", turns: false }, true, true],
    [{ count: "blue", turns: true }, true, false],
    [{ turns: true }, false, false],
    [{ places: { blue: 3 } }, true, false],
    [{ places: { blue: 3, yellow: 6 } }, false, false],
    [{ places: { blue: 0 } }, false, false],
    [{ ask: "row", places: { blue: 3 } }, false, false],
    [{ stage: 28 }, true, false],
    [{ stage: 10001 }, false, false],
    [{ stage: 28, count: "blue" }, false, false],
  ])("takes %j as the kind reads it", (goal, schema, kind) => {
    const scene = row(riddle, goal as Json, { box });
    expect(sceneValid(scene)).toBe(schema);
    expect(line.read(scene).ok).toBe(kind);
  });

  test("takes the key of every form the goals prove", () => {
    for (const key of [0, 4, "unreachable", ["box-yellow"], ["box-blue-moon"]]) {
      expect(keyValid(key), JSON.stringify(key)).toBe(true);
    }
    for (const key of [-1, "box-yellow", ["yellow"], ["box-a", "box-b"], ["box-Blue"]]) {
      expect(keyValid(key), JSON.stringify(key)).toBe(false);
    }
  });
});
