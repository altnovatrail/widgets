// The goal of a row counted from both its ends: its key, the places, read off the scene, its
// witness, what meets it, and every scene it refuses, as the schema says it or cannot.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { line } from "./index.ts";
import type { Scene } from "./kind.ts";
import { registry } from "./registry.ts";
import { lineSchema, schemaId } from "./schema.ts";

const things = { red: { shape: "square", color: "red" }, c5: { card: 5 }, c6: { card: 6 } };

/** Tia's tower of six bricks, upright from the bottom, the red brick second from the bottom. */
const tower = (goal: Json, more: Record<string, Json> = {}) => ({
  line: {
    places: 6,
    first: 1,
    vertical: true,
    things,
    holds: [null, "red", null, null, null, null],
    box: ["c5", "c6"],
    ...more,
  },
  operations: { choose: {} },
  goal: { ends: goal },
});

const errors = (input: unknown) => {
  const r = line.read(input);
  return r.ok ? [] : r.errors;
};
const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

describe("the places of a row counted from both ends", () => {
  test("are the two counts less the one counted twice, read off the scene", () => {
    expect(proofJson(prove(line, tower({ thing: "red", from: [2, 5] }), "0"))).toEqual(
      expect.objectContaining({ key: 6, asks: "value", witness: { before: 1, after: 4 } }),
    );
  });

  test("are met where a card of the number is chosen", () => {
    const scene = read(tower({ thing: "red", from: [2, 5] }));
    expect(line.meets(scene, line.start(scene))).toBe(false);
    expect(line.meets(scene, { posts: [], chosen: "c5" })).toBe(false);
    expect(line.meets(scene, { posts: [], chosen: "c6" })).toBe(true);
  });

  test.each([
    [
      "a row of another count",
      { thing: "red", from: [2, 4] },
      {},
      "",
      "a row of 5 places, the thing given on its place 2 alone",
    ],
    [
      "the thing on another place",
      { thing: "red", from: [3, 4] },
      {},
      "",
      "a row of 6 places, the thing given on its place 3 alone",
    ],
    [
      "the thing on two places",
      { thing: "red", from: [2, 5] },
      { holds: ["red", "red", null, null, null, null] },
      "",
      "a row of 6 places, the thing given on its place 2 alone",
    ],
    [
      "a ring",
      { thing: "red", from: [2, 5] },
      { closed: true, vertical: false },
      "",
      "an open row: a ring has no ends to count from",
    ],
    [
      "a thing the line lacks",
      { thing: "blue", from: [2, 5] },
      {},
      "/thing",
      "the ID of a thing of the line's things",
    ],
    ["one count", { thing: "red", from: [2] }, {}, "/from", "an array of exactly 2 items"],
    ["a count of 0", { thing: "red", from: [0, 5] }, {}, "/from/0", "a whole number from 1 to 101"],
  ])("are refused with %s", (_name, goal, more, at, message) => {
    expect(errors(tower(goal as Json, more as Record<string, Json>))).toContainEqual({
      path: `/goal/ends${at}`,
      message,
    });
  });
});

describe("the schema of the goal", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(lineSchema(registry));
  const sceneValid = ajv.compile({ $ref: schemaId(registry.version) });

  // The kind refuses what the schema cannot say — a row of another count —, never the reverse.
  test.each([
    [{ thing: "red", from: [2, 5] }, true, true],
    [{ thing: "red", from: [2, 4] }, true, false],
    [{ thing: "red", from: [2] }, false, false],
    [{ thing: "red", from: [0, 5] }, false, false],
    [{ thing: "red" }, false, false],
    [{ thing: "red", from: [2, 5], by: 1 }, false, false],
  ])("takes %j as the kind reads it", (goal, schema, kind) => {
    const scene = tower(goal as Json);
    expect(sceneValid(scene)).toBe(schema);
    expect(line.read(scene).ok).toBe(kind);
  });
});

/** A row of seven ducks, the smallest second, a box of cards to choose the count from. */
const ducks = (goal: Json, more: Record<string, Json> = {}) => ({
  line: {
    places: 7,
    first: 1,
    things: { duck: { picture: "duck" }, c2: { card: 2 }, c4: { card: 4 }, c6: { card: 6 } },
    holds: ["duck", "duck", "duck", "duck", "duck", "duck", "duck"],
    box: ["c2", "c4", "c6"],
    ...more,
  },
  operations: { choose: {} },
  goal,
});

describe("a place counted from an end", () => {
  test("is read off the scene from the front or the back, each end's own place 1", () => {
    expect(proofJson(prove(line, ducks({ counted: { at: 2, from: "back" } }), "0"))).toEqual(
      expect.objectContaining({ key: 6, asks: "value", witness: { front: 2, back: 6 } }),
    );
    expect(proofJson(prove(line, ducks({ counted: { at: 6, from: "front" } }), "0"))).toEqual(
      expect.objectContaining({ key: 6, witness: { front: 6, back: 2 } }),
    );
    // The front is the line's first place, whatever its number.
    const later = ducks({ counted: { at: 12, from: "front" } }, { first: 10 });
    expect(proofJson(prove(line, later, "0"))).toEqual(expect.objectContaining({ key: 3 }));
  });

  test("is met where a card of the number is chosen", () => {
    const scene = read(ducks({ counted: { at: 2, from: "back" } }));
    expect(line.meets(scene, { posts: [], chosen: "c4" })).toBe(false);
    expect(line.meets(scene, { posts: [], chosen: "c6" })).toBe(true);
    expect(line.meets(scene, { posts: [], chosen: "duck" })).toBe(false);
    expect(line.meets(scene, { posts: [], chosen: null })).toBe(false);
  });

  test.each([
    [
      "a place off the line",
      { at: 8, from: "back" },
      {},
      "/at",
      "a place of the line, a whole number from 1 to 7",
    ],
    ["an end of no name", { at: 2, from: "middle" }, {}, "/from", "one of front, back"],
    [
      "a ring",
      { at: 2, from: "back" },
      { closed: true },
      "",
      "an open row: a ring has no ends to count from",
    ],
  ])("is refused with %s", (_name, goal, more, at, message) => {
    expect(errors(ducks({ counted: goal } as Json, more as Record<string, Json>))).toContainEqual({
      path: `/goal/counted${at}`,
      message,
    });
  });
});

describe("the places between two places", () => {
  test("are those strictly between, in either order, read off the scene", () => {
    expect(proofJson(prove(line, ducks({ between: { places: [6, 1] } }), "0"))).toEqual(
      expect.objectContaining({ key: 4, asks: "value", witness: { apart: 5 } }),
    );
    expect(proofJson(prove(line, ducks({ between: { places: [3, 4] } }), "0"))).toEqual(
      expect.objectContaining({ key: 0, witness: { apart: 1 } }),
    );
  });

  test("are met where a card of the number is chosen", () => {
    const scene = read(ducks({ between: { places: [1, 6] } }));
    expect(line.meets(scene, { posts: [], chosen: "c4" })).toBe(true);
    expect(line.meets(scene, { posts: [], chosen: "c6" })).toBe(false);
  });

  test.each([
    ["one place twice", { places: [3, 3] }, {}, "/places", "two places apart"],
    ["one place", { places: [3] }, {}, "/places", "an array of exactly 2 items"],
    [
      "a place off the line",
      { places: [3, 9] },
      {},
      "/places/1",
      "a place of the line, a whole number from 1 to 7",
    ],
    [
      "a ring",
      { places: [1, 3] },
      { closed: true },
      "",
      "an open row: a ring has no ends to count from",
    ],
  ])("are refused with %s", (_name, goal, more, at, message) => {
    expect(errors(ducks({ between: goal } as Json, more as Record<string, Json>))).toContainEqual({
      path: `/goal/between${at}`,
      message,
    });
  });
});

describe("the schema of counting from an end", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(lineSchema(registry));
  const sceneValid = ajv.compile({ $ref: schemaId(registry.version) });

  // The kind refuses what the schema cannot say — a place off the line, two places alike, a ring —,
  // never the reverse.
  test.each([
    [{ counted: { at: 2, from: "back" } }, true, true],
    [{ counted: { at: 9, from: "back" } }, true, false],
    [{ counted: { at: 2, from: "middle" } }, false, false],
    [{ counted: { at: 2 } }, false, false],
    [{ between: { places: [1, 6] } }, true, true],
    [{ between: { places: [3, 3] } }, false, false],
    [{ between: { places: [1, 9] } }, true, false],
    [{ between: { places: [1] } }, false, false],
    [{ between: { places: [1, 6], by: 1 } }, false, false],
  ])("takes %j as the kind reads it", (goal, schema, kind) => {
    const scene = ducks(goal as Json);
    expect(sceneValid(scene)).toBe(schema);
    expect(line.read(scene).ok).toBe(kind);
  });
});
