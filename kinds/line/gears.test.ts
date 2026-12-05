// Gears in a chain: how each gear turns from the driver up to a gap, the operation that marks the
// ways, the goal's questions with their keys read off the scene, what meets them, and every scene
// they refuse, as the schema says it or cannot.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { turnsOf } from "./gears.ts";
import { line } from "./index.ts";
import type { Scene } from "./kind.ts";
import { registry } from "./registry.ts";
import { lineSchema, schemaId } from "./schema.ts";
import { actedOut, marksOf } from "./turn.ts";

/** Five gears from place 1, the driver on place 3 turning anticlockwise. */
// A member given as undefined is left out, as JSON leaves it.
const chain = (goal: Json, gears: Record<string, Json> = {}, more: Record<string, Json> = {}) =>
  JSON.parse(
    JSON.stringify({
      line: { places: 5, first: 1, gears: { driver: 3, way: "anticlockwise", ...gears }, ...more },
      operations: { turn: {} },
      goal: { gears: goal },
    }),
  );

const errors = (input: unknown) => {
  const r = line.read(input);
  return r.ok ? [] : r.errors;
};
const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const key = (input: unknown) => proofJson(prove(line, input, "0"));

describe("the gears of a line", () => {
  test("turn by turns from the driver both ways, up to a gap, past which nothing turns", () => {
    const l = read(chain({ like: 3 }, { apart: [1, 4] })).line;
    expect([...turnsOf(l, l.gears as NonNullable<typeof l.gears>)]).toEqual([
      [1, 0],
      [2, -1],
      [3, 1],
      [4, -1],
      [5, 0],
    ]);
  });

  test.each([
    ["no driver", {}, "", 'the member "driver" is missing'],
    ["a driver off the line", { driver: 6 }, "/driver", "a whole number from 1 to 5"],
    [
      "a driver that stands still",
      { driver: 1, way: "still" },
      "/way",
      "clockwise or anticlockwise: the way the driver turns",
    ],
    [
      "a gap after the last place",
      { driver: 1, apart: [5] },
      "/apart/0",
      "a whole number from 1 to 4",
    ],
    ["a gap named twice", { driver: 1, apart: [2, 2] }, "/apart/1", "a place named twice"],
    [
      "no gap in a list of gaps",
      { driver: 1, apart: [] },
      "/apart",
      "an array of at least 1 items",
    ],
    ["a member of no name", { driver: 1, by: 2 }, "/by", "no member of this name is allowed here"],
  ])("are refused with %s", (_name, gears, at, message) => {
    expect(errors({ line: { places: 5, first: 1, gears }, operations: {} })).toContainEqual({
      path: `/line/gears${at}`,
      message,
    });
  });

  test("are refused on a ring", () => {
    expect(
      errors({ line: { places: 4, closed: true, gears: { driver: 1 } }, operations: {} }),
    ).toContainEqual({
      path: "/line/gears",
      message: "gears in a chain on an open line, never a ring",
    });
  });
});

describe("the looks of the gears", () => {
  const looksOf = (looks: Json, places = 3) =>
    read({ line: { places, gears: { driver: 1, looks } }, operations: {} }).line.gears?.looks;

  test("give each gear its colour and its letter, from the line's first place, or none", () => {
    expect(
      looksOf([{ color: "blue", letter: "A" }, { color: "orange", letter: "B" }, { letter: "C" }]),
    ).toEqual([{ color: "blue", letter: "A" }, { color: "orange", letter: "B" }, { letter: "C" }]);
    expect(looksOf([{ color: "red" }, { color: "red" }, { color: "green" }])).toEqual([
      { color: "red" },
      { color: "red" },
      { color: "green" },
    ]);
    expect(read(chain({ like: 3 })).line.gears?.looks).toBeNull();
  });

  test.each([
    ["no array", "blue", "", "an array of at least 1 items"],
    ["no look", [], "", "an array of at least 1 items"],
    ["a look that is no object", ["blue", { color: "red" }, { color: "red" }], "/0", "an object"],
    [
      "a look with a member of no name",
      [{ color: "red", size: 2 }, { color: "red" }, { color: "red" }],
      "/0/size",
      "no member of this name is allowed here",
    ],
    [
      "a letter of spaces",
      [{ letter: " " }, { letter: "B" }, { letter: "C" }],
      "/0/letter",
      "a letter of 1 to 2 characters, not only spaces",
    ],
    [
      "a letter that is no string",
      [{ letter: 1 }, { letter: "B" }, { letter: "C" }],
      "/0/letter",
      "a letter of 1 to 2 characters, not only spaces",
    ],
  ])("are refused with %s", (_name, looks, at, message) => {
    expect(
      errors({ line: { places: 3, gears: { driver: 1, looks } }, operations: {} }),
    ).toContainEqual({ path: `/line/gears/looks${at}`, message });
  });
});

describe("the marks of the operation turn", () => {
  test("count only a way on a place, never on a driver whose way is given", () => {
    const l = read(chain({ like: 3 })).line;
    const marks = marksOf(l, {
      posts: [],
      turns: { "1": "clockwise", "3": "clockwise", "4": "sideways", "9": "still", x: "still" },
    });
    expect([...marks]).toEqual([[1, "clockwise"]]);
    expect(marksOf(l, { posts: [], turns: ["clockwise"] }).size).toBe(0);
  });

  test("act the chain out where every gear is marked as it turns", () => {
    const l = read(chain({ like: 3 }, { apart: [4] })).line;
    const all = { "1": "anticlockwise", "2": "clockwise", "4": "clockwise", "5": "still" };
    expect(actedOut(l, { posts: [], turns: all })).toBe(true);
    expect(actedOut(l, { posts: [], turns: { ...all, "5": "clockwise" } })).toBe(false);
    expect(actedOut(l, { posts: [], turns: { ...all, "2": "anticlockwise" } })).toBe(false);
    expect(actedOut(l, { posts: [], turns: { "1": "anticlockwise" } })).toBe(false);
  });

  test("take either way of a driver whose way is not told, never still", () => {
    const l = read(chain({ like: 3 }, { way: undefined as unknown as Json })).line;
    const marks = (driver: string, others: string, ends: string) => ({
      posts: [],
      turns: { "1": ends, "2": others, "3": driver, "4": others, "5": ends },
    });
    expect(actedOut(l, marks("clockwise", "anticlockwise", "clockwise"))).toBe(true);
    expect(actedOut(l, marks("anticlockwise", "clockwise", "anticlockwise"))).toBe(true);
    expect(actedOut(l, marks("still", "still", "still"))).toBe(false);
    expect(actedOut(l, { posts: [] })).toBe(false);
  });

  test("are refused where the line has no gears", () => {
    expect(errors({ line: { places: 3 }, operations: { turn: {} } })).toContainEqual({
      path: "/operations/turn",
      message: "the line's gears, whose ways the operation marks",
    });
  });
});

describe("the goal gears", () => {
  test.each([
    ["the gears like one", { like: 3 }, ["1", "5"], "parts"],
    ["how many gears turn like one", { like: 2, count: true }, 1, "value"],
    ["the way of a gear", { way: 2 }, ["way-clockwise"], "parts"],
    ["the way of the driver", { way: 3 }, ["way-anticlockwise"], "parts"],
  ])("asks %s, read off the scene", (_name, goal, wanted, asks) => {
    expect(key(chain(goal))).toEqual(
      expect.objectContaining({
        key: wanted,
        asks,
        witness: { with: [1, 3, 5], against: [2, 4], still: [] },
      }),
    );
  });

  test("tells a still gear's way, and leaves a turning one's untold where the driver's is", () => {
    const untold = { driver: 3, way: undefined as unknown as Json, apart: [4] };
    expect(key(chain({ way: 5 }, untold))).toEqual(
      expect.objectContaining({ key: ["way-still"], asks: "parts" }),
    );
    expect(key(chain({ way: 1 }, untold))).toEqual(
      expect.objectContaining({
        key: "untold",
        witness: { with: [1, 3], against: [2, 4], still: [5] },
      }),
    );
  });

  test("lists none where no other gear turns like the one asked", () => {
    expect(key(chain({ like: 2 }, { apart: [3] }))).toEqual(
      expect.objectContaining({ key: [], asks: "parts" }),
    );
  });

  test("is met once the chain is acted out", () => {
    const scene = read(chain({ like: 3 }));
    expect(line.meets(scene, line.start(scene))).toBe(false);
    const turns = {
      "1": "anticlockwise",
      "2": "clockwise",
      "4": "clockwise",
      "5": "anticlockwise",
    };
    expect(line.meets(scene, { posts: [], turns })).toBe(true);
  });

  test.each([
    [
      "no gears",
      { like: 1 },
      { gears: undefined },
      "",
      "the line's gears, which the question asks of",
    ],
    ["both questions", { like: 1, way: 2 }, {}, "", "like or way, one of them"],
    ["neither question", {}, {}, "", "like or way, one of them"],
    [
      "a count of a way",
      { way: 2, count: true },
      {},
      "/count",
      "a count only of the gears like one",
    ],
    ["a count of no boolean", { like: 1, count: 1 }, {}, "/count", "true or false"],
    [
      "a way off the line",
      { way: 6 },
      {},
      "/way",
      "a place of the line, a whole number from 1 to 5",
    ],
    [
      "a gear off the line",
      { like: 0 },
      {},
      "/like",
      "a place of the line, a whole number from 1 to 5",
    ],
    [
      "a gear that stands still",
      { like: 5 },
      { gears: { driver: 3, apart: [4] } },
      "/like",
      "a gear that turns: nothing turns the gear on this place",
    ],
  ])("is refused with %s", (_name, goal, more, at, message) => {
    const scene = chain(goal as Json);
    const l = JSON.parse(JSON.stringify({ ...scene.line, ...(more as Record<string, Json>) }));
    expect(errors({ ...scene, line: l })).toContainEqual({ path: `/goal/gears${at}`, message });
  });
});

describe("the schema of the gears", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(lineSchema(registry));
  const sceneValid = ajv.compile({ $ref: schemaId(registry.version) });
  const keyValid = ajv.compile({ $ref: `${schemaId(registry.version)}#/$defs/key` });
  const moveValid = ajv.compile({ $ref: `${schemaId(registry.version)}#/$defs/move` });
  const stateValid = ajv.compile({ $ref: `${schemaId(registry.version)}#/$defs/state` });

  // The kind refuses what the schema cannot say — a gap after the last place, a still gear asked —,
  // never the reverse.
  test.each([
    [{ like: 3 }, {}, true, true],
    [{ like: 3, count: true }, {}, true, true],
    [{ way: 1 }, { way: undefined }, true, true],
    [{ like: 3 }, { apart: [5] }, true, false],
    [{ like: 5 }, { apart: [4] }, true, false],
    [{ like: 3, way: 1 }, {}, false, false],
    [{}, {}, false, false],
    [{ way: 1, count: true }, {}, false, false],
    [{ like: 3 }, { way: "still" }, false, false],
    [{ like: 3 }, { apart: [] }, false, false],
    [{ like: 3 }, { apart: [2, 2] }, false, false],
  ])("takes the goal %j of gears %j as the kind reads it", (goal, gears, schema, kind) => {
    const scene = chain(goal as Json, gears as Record<string, Json>);
    expect(sceneValid(scene)).toBe(schema);
    expect(line.read(scene).ok).toBe(kind);
  });

  // The kind refuses what the schema cannot say — a look for each gear, a letter once —, never the
  // reverse.
  const lettered = (...letters: string[]) => letters.map((letter) => ({ letter }));
  test.each([
    [lettered("A", "B", "C", "D", "E"), true, true],
    [[{ color: "blue" }, {}, { color: "red" }, { color: "red" }, { color: "red" }], false, false],
    [[...lettered("A", "B", "C", "D"), { color: "red" }], false, false],
    [[...lettered("A", "B", "C", "D"), { letter: "EEE" }], false, false],
    [[...lettered("A", "B", "C", "D"), { color: "teal", letter: "E" }], false, false],
    [[...lettered("A", "B", "C", "D"), { letter: "E", size: 1 }], false, false],
    [lettered("A", "B", "C", "D"), true, false],
    [lettered("A", "B", "C", "D", "A"), true, false],
    [lettered("A", "B", "C", "D", " A"), true, false],
  ])("takes the looks %j as the kind reads them", (looks, schema, kind) => {
    const scene = chain({ like: 3 }, { looks: looks as Json });
    expect(sceneValid(scene)).toBe(schema);
    expect(line.read(scene).ok).toBe(kind);
  });

  test("takes gears only on an open line", () => {
    const ring = { line: { places: 4, closed: true, gears: { driver: 1 } }, operations: {} };
    expect(sceneValid(ring)).toBe(false);
    expect(line.read(ring).ok).toBe(false);
  });

  test("takes the keys, the moves and the states of the gears", () => {
    for (const k of [[], ["1", "5"], ["way-still"], ["way-clockwise"], "untold"]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(true);
    }
    for (const k of [["way-back"], ["way-still", "way-clockwise"], ["01"], ["a"], ["1", "1"]]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(false);
    }
    expect(moveValid({ turn: { at: 2, way: "still" } })).toBe(true);
    expect(moveValid({ turn: { at: 2, way: "back" } })).toBe(false);
    expect(moveValid({ turn: { at: 2 } })).toBe(false);
    expect(stateValid({ posts: [], turns: { "2": "clockwise" } })).toBe(true);
    expect(stateValid({ posts: [], turns: { "2": "back" } })).toBe(false);
    expect(stateValid({ posts: [], turns: { two: "still" } })).toBe(false);
  });
});
