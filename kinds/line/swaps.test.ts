// Swaps of a queue: a story's swap of two names anywhere, the forms of a change a scene plays, the
// goal of a queue put in order by swaps, and the schema held to the kind's reading of each.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json, SceneError } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { namesOf } from "./clues.ts";
import { line } from "./index.ts";
import type { Scene } from "./kind.ts";
import { registry } from "./registry.ts";
import { lineSchema, schemaId } from "./schema.ts";
import { changed, changeOf } from "./story.ts";

const at = { version: 0, seed: "0" };
const kid = (picture: string, name: string) => ({ picture, name });

// A queue behind a flag: Ama, Bo, Cy and Di, an empty place, Ed waiting in the row of options.
const flagLine = {
  places: 6,
  things: {
    flag: { picture: "flag" },
    ama: kid("girl", "Ama"),
    bo: kid("boy", "Bo"),
    cy: kid("boy", "Cy"),
    di: kid("girl", "Di"),
    ed: kid("boy", "Ed"),
  },
  holds: ["flag", "ama", "bo", "cy", "di", null],
  box: ["ed"],
};
const queue = (more: object = {}, operations: Json = {}, goal?: Json) => ({
  line: { ...flagLine, ...more },
  operations,
  ...(goal === undefined ? {} : { goal }),
});

const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errorsOf = (input: unknown): readonly SceneError[] => {
  const r = line.read(input);
  return r.ok ? [] : r.errors;
};

describe("a swap", () => {
  const l = read(queue()).line;
  test("is two names, one apart from the other", () => {
    expect(changeOf({ swaps: ["ama", "di"] })).toEqual({ form: "swaps", name: "ama", with: "di" });
    for (const value of [{ swaps: ["ama", "ama"] }, { swaps: ["ama"] }, { swaps: "ama" }]) {
      expect(changeOf(value), JSON.stringify(value)).toBeUndefined();
    }
    expect(changeOf({ swaps: ["ama", 2] })).toBeUndefined();
    expect(changeOf({ passes: ["ama"] })).toBeUndefined();
  });

  test("swaps two names anywhere in the queue, or names why it cannot", () => {
    const names = ["ama", "bo", "cy", "di"];
    const swap = (name: string, other: string) =>
      changed(l, names, 5, { form: "swaps", name, with: other });
    expect(swap("ama", "di")).toEqual(["di", "bo", "cy", "ama"]);
    expect(swap("di", "ama")).toEqual(["di", "bo", "cy", "ama"]);
    expect(swap("bo", "ed")).toBe("not-in-queue");
    expect(swap("ed", "bo")).toBe("not-in-queue");
  });

  test("in a story is played, and names a name the queue has not when it comes", () => {
    const scene = read(queue({ story: [{ swaps: ["ama", "di"] }, { passes: "ama" }] }));
    expect(scene.line.story).toEqual([
      { form: "swaps", name: "ama", with: "di" },
      { form: "passes", name: "ama" },
    ]);
    expect(errorsOf(queue({ story: [{ leaves: "bo" }, { swaps: ["cy", "bo"] }] }))).toEqual([
      { path: "/line/story/1/swaps", message: "a name in the queue when the change comes" },
    ]);
    expect(errorsOf(queue({ story: [{ swaps: ["ama", "zed"] }] }))).toEqual([
      {
        path: "/line/story/0/swaps",
        message: "a name of the queue: a thing with a name, on a place or in the row of options",
      },
    ]);
  });

  test("on a queue of ?, keeps who is in it and names both names as told", () => {
    const hidden = {
      holds: ["flag", "?", "bo", "?", null, null],
      box: ["ama", "cy"],
      clues: [{ id: "ama-first", name: "ama", at: [1] }],
    };
    const scene = read(queue({ ...hidden, story: [{ swaps: ["ama", "cy"] }] }));
    expect(namesOf(scene.line).hidden).toEqual(["ama", "cy"]);
    expect(errorsOf(queue({ ...hidden, story: [{ swaps: ["ama", "ed"] }] }))).toContainEqual({
      path: "/line/story/0/swaps",
      message: "a name of the queue: a thing with a name, on a place or in the row of options",
    });
  });
});

describe("the forms of a change", () => {
  test("are leaves, joins and passes where the scene names none", () => {
    const scene = read(queue({}, { change: {} }));
    const moves = line.moves(scene, line.start(scene));
    expect(moves.some((move) => "swaps" in (move.change as object))).toBe(false);
    expect(moves).toContainEqual({ change: { joins: "ed" } });
  });

  test("list only the forms named, swaps of each two names the nearer the front first", () => {
    const scene = read(queue({}, { change: { forms: ["swaps"] } }));
    const moves = line.moves(scene, line.start(scene));
    expect(moves).toHaveLength(6);
    expect(moves[0]).toEqual({ change: { swaps: ["ama", "bo"] } });
    expect(moves[5]).toEqual({ change: { swaps: ["cy", "di"] } });
  });

  test("refuse a form the scene does not play", () => {
    const scene = read(queue({}, { change: { forms: ["passes", "swaps"] } }));
    const start = line.start(scene);
    expect(line.play(scene, start, { change: { leaves: "bo" } }, at)).toEqual({
      ok: false,
      reason: "no-form",
    });
    expect(line.play(scene, start, { change: { swaps: ["bo", "bo"] } }, at)).toEqual({
      ok: false,
      reason: "not-a-change",
    });
    expect(line.play(scene, start, { change: { swaps: ["di", "bo"] } }, at)).toEqual({
      ok: true,
      state: { posts: [], queue: ["ama", "di", "cy", "bo"] },
    });
  });

  test.each([
    ["no array", { forms: "swaps" }, "/operations/change/forms", "an array of 1 to 4 items"],
    [
      "a form twice",
      { forms: ["swaps", "swaps"] },
      "/operations/change/forms/1",
      "a form of a change, once: leaves, joins, passes, swaps",
    ],
    [
      "a form of no name",
      { forms: ["hops"] },
      "/operations/change/forms/0",
      "a form of a change, once: leaves, joins, passes, swaps",
    ],
  ])("are refused with %s", (_name, options, path, message) => {
    expect(errorsOf(queue({}, { change: options as Json }))).toContainEqual({ path, message });
  });

  test("are refused with another member", () => {
    expect(errorsOf(queue({}, { change: { swaps: true } }))).toContainEqual(
      expect.objectContaining({ path: "/operations/change/swaps" }),
    );
  });
});

describe("a queue put in order", () => {
  const { box: _box, ...unboxed } = flagLine;
  const sorted = (order: Json, forms: Json = ["passes"], more: object = {}) => ({
    line: { ...unboxed, ...more },
    operations: { change: { forms } },
    goal: { sorted: { order } },
  });

  test("asks the fewest swaps: of neighbours the pairs the wrong way round, of any two fewer", () => {
    const order = ["di", "cy", "bo", "ama"];
    expect(proofJson(prove(line, sorted(order), "0"))).toEqual(expect.objectContaining({ key: 6 }));
    expect(proofJson(prove(line, sorted(order, ["swaps"]), "0"))).toEqual(
      expect.objectContaining({ key: 2 }),
    );
    expect(proofJson(prove(line, sorted(["ama", "bo", "cy", "di"]), "0"))).toEqual(
      expect.objectContaining({ key: 0 }),
    );
  });

  test("is met where the queue stands in the order", () => {
    const scene = read(sorted(["bo", "ama", "cy", "di"]));
    expect(line.meets(scene, line.start(scene))).toBe(false);
    expect(line.meets(scene, { posts: [], queue: ["bo", "ama", "cy", "di"] })).toBe(true);
    expect(line.meets(scene, { posts: [], queue: ["bo", "ama", "cy"] })).toBe(false);
  });

  test.each([
    [
      "a name left out",
      sorted(["ama", "bo", "cy"]),
      "/goal/sorted/order",
      "every name of the queue, each once",
    ],
    [
      "a name twice",
      sorted(["ama", "bo", "cy", "cy"]),
      "/goal/sorted/order",
      "every name of the queue, each once",
    ],
    [
      "no queue",
      sorted(["ama", "bo"], ["passes"], { holds: ["flag", null, null, null, null, null] }),
      "/goal/sorted",
      'a queue: a name or a "?" on a place of the line',
    ],
    [
      "a change that leaves",
      sorted(["ama", "bo", "cy", "di"], ["passes", "leaves"]),
      "/goal/sorted",
      "an order asked where the scene plays change by passes or swaps alone",
    ],
    [
      "no change",
      queue({}, { choose: {} }, { sorted: { order: ["ama", "bo", "cy", "di"] } }),
      "/goal/sorted",
      "an order asked where the scene plays change by passes or swaps alone",
    ],
  ])("is refused with %s", (_name, scene, path, message) => {
    expect(errorsOf(scene)).toContainEqual({ path, message });
  });

  test("is refused on a queue of ?", () => {
    const scene = queue(
      {
        holds: ["flag", "?", "bo", null, null, null],
        box: ["ama"],
        clues: [{ id: "a", name: "ama", at: [1] }],
      },
      { fill: {} },
      { sorted: { order: ["ama", "bo"] } },
    );
    expect(errorsOf(scene)).toContainEqual({
      path: "/goal/sorted",
      message: 'a queue with no "?": its names given on places',
    });
  });

  test("of six names keeps within the kind's limits, and of seven passes them", () => {
    const names = (n: number) => Array.from({ length: n }, (_, i) => `n${i}`);
    const of = (n: number) => ({
      line: {
        places: n,
        first: 1,
        things: Object.fromEntries(names(n).map((id) => [id, kid("boy", id)])),
        holds: names(n),
      },
      operations: { change: { forms: ["swaps"] } },
    });
    const six = stateGraph(line, of(6), "0");
    expect(six.ok && six.graph.nodes.length).toBe(720);
    expect(stateGraph(line, of(7), "0")).toMatchObject({ ok: false, undecided: "limit" });
  });
});

describe("the schema of swaps", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(lineSchema(registry));
  const sceneValid = ajv.compile({ $ref: schemaId(registry.version) });
  const moveValid = ajv.compile({ $ref: `${schemaId(registry.version)}#/$defs/move` });

  // The kind refuses what the schema cannot say — a swap the queue cannot play, an order that
  // leaves a name out —, never the reverse.
  const order = { sorted: { order: ["ama", "bo", "cy", "di"] } };
  test.each([
    ["a swap in a story", queue({ story: [{ swaps: ["ama", "di"] }] }), true, true],
    ["a swap of one name", queue({ story: [{ swaps: ["ama"] }] }), false, false],
    ["a swap of a name twice", queue({ story: [{ swaps: ["ama", "ama"] }] }), false, false],
    ["a swap out of the queue", queue({ story: [{ swaps: ["ama", "ed"] }] }), true, false],
    ["forms named", queue({}, { change: { forms: ["swaps", "passes"] } }), true, true],
    ["a form twice", queue({}, { change: { forms: ["swaps", "swaps"] } }), false, false],
    ["an order by swaps", queue({}, { change: { forms: ["swaps"] } }, order), true, true],
    ["an order by every form", queue({}, { change: {} }, order), false, false],
    [
      "an order where names leave",
      queue({}, { change: { forms: ["leaves"] } }, order),
      false,
      false,
    ],
    ["an order with no change", queue({}, {}, order), false, false],
    [
      "an order leaving a name out",
      queue({}, { change: { forms: ["passes"] } }, { sorted: { order: ["ama", "bo"] } }),
      true,
      false,
    ],
  ])("takes %s as the kind reads it", (_name, scene, schema, kind) => {
    expect(sceneValid(scene)).toBe(schema);
    expect(line.read(scene).ok).toBe(kind);
  });

  test("declares a swap as a move", () => {
    expect(moveValid({ change: { swaps: ["ama", "bo"] } })).toBe(true);
    expect(moveValid({ change: { swaps: ["ama", "ama"] } })).toBe(false);
  });
});
