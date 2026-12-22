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
  'what the goal asks: "ask", "count" a thing, "nth" of a thing, or "places" by a thing\'s count';

describe("the rule of a row", () => {
  test("is the shortest part of 1 to 4 things shown whole twice, with where each copy starts", () => {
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
      { path: "/goal/pattern", message: expect.stringContaining("a part of 1 to 4 things") },
    ]);
  });

  test("is the step of cards of one form, shown on two pairs of neighbours", () => {
    const step = (holds: (string | null)[], things: Json) =>
      rule(row(holds, { ask: "row" }, { things }));
    expect(step(["c4", "c6", ASKED, "c10", "c12"], cards(4, 6, 10, 12))).toEqual({
      rule: { step: 2, dots: false },
      row: [4, 6, 8, 10, 12],
    });
    expect(step(["d9", "d7", "d5", ASKED], dots(9, 7, 5))).toEqual({
      rule: { step: -2, dots: true },
      row: [9, 7, 5, 3],
    });
  });

  test("is none where the cards keep no one step, or show it once, or are on a ring", () => {
    const none = (holds: (string | null)[], things: Json, more: Record<string, Json> = {}) =>
      errors(row(holds, { ask: "row" }, { things, ...more }));
    const message = expect.stringContaining("a part of 1 to 4 things");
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
      'a card on the "?", whose number the goal asks',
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
          "a part of 1 to 4 things shown whole at least twice, or cards whose numbers keep one step, shown at least twice",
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
