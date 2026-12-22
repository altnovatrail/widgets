// What each cut or gap takes and its counter total, and how the places are numbered: their
// reading, the counter over a state, what the kind refuses, and the schema held to the reading.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json, SceneError } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { line } from "./index.ts";
import type { Scene } from "./kind.ts";
import { lineCounters } from "./posts.ts";
import { registry } from "./registry.ts";
import { lineSchema, schemaId } from "./schema.ts";

const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errorsOf = (input: unknown): readonly SceneError[] => {
  const r = line.read(input);
  return r.ok ? [] : r.errors;
};
const log = (each: Json, operations: Json = { cut: {} }, more: object = {}) => ({
  line: { places: 6, first: 1, each, ...more },
  operations,
});
const total = (scene: Scene, state: Json) =>
  lineCounters.total?.value(scene.line, undefined, state as { [member: string]: Json });

describe("each cut or gap", () => {
  test("is read with its unit, none where left out", () => {
    expect(read(log({ cut: 4, unit: "min" })).line.each).toEqual({
      of: "cut",
      value: 4,
      unit: "min",
    });
    expect(read(log({ gap: 5 }, {})).line.each).toEqual({ of: "gap", value: 5, unit: null });
    expect(read(log(undefined as unknown as Json, {})).line.each).toBeNull();
  });

  test("counts the cuts made, an end of the line none, or the gaps between the posts", () => {
    const cuts = read(log({ cut: 4 }));
    expect(total(cuts, { posts: [], cuts: [] })).toBe(0);
    expect(total(cuts, { posts: [], cuts: [2, 4] })).toBe(8);
    expect(total(cuts, { posts: [], cuts: [1, 2, 6] })).toBe(4);
    const ring = read(log({ cut: 4 }, { cut: {} }, { closed: true }));
    expect(total(ring, { posts: [], cuts: [1, 6] })).toBe(8);
    const gaps = read(log({ gap: 5 }, {}, { posts: [1, 3, 6] }));
    expect(total(gaps, { posts: [1, 3, 6] })).toBe(10);
    const round = read(log({ gap: 5 }, {}, { posts: [1, 3, 6], closed: true }));
    expect(total(round, { posts: [1, 3, 6] })).toBe(15);
  });

  test("gives a scene the counter total, which a goal names and the bar shows", () => {
    expect(
      proofJson(prove(line, { ...log({ cut: 3 }), goal: { counters: { max: "total" } } }, "0")),
    ).toEqual(expect.objectContaining({ key: 12 }));
    expect(read({ ...log({ cut: 3 }, { cut: {} }, { shown: ["total"] }) }).line.shown).toEqual([
      "total",
    ]);
    // A line with no each has no total to name.
    expect(
      errorsOf({ line: { places: 6 }, operations: {}, goal: { counters: { max: "total" } } }),
    ).toContainEqual({
      path: "/goal/counters/max",
      message: "no counter of the scene has this name",
    });
    expect(errorsOf({ line: { places: 6, shown: ["total"] }, operations: {} })).toContainEqual({
      path: "/line/shown/0",
      message: "no counter of the scene has this name",
    });
  });

  test.each([
    ["neither", {}, "/line/each", "one of cut, gap"],
    ["both", { cut: 2, gap: 3 }, "/line/each", "one of cut, gap"],
    ["a value of 0", { cut: 0 }, "/line/each/cut", "a whole number from 1 to 10000"],
    [
      "a unit of spaces",
      { cut: 2, unit: "  " },
      "/line/each/unit",
      "words of 1 to 8 characters, not only spaces",
    ],
    ["another member", { cut: 2, by: 1 }, "/line/each/by", undefined],
  ])("is refused with %s", (_name, each, path, message) => {
    expect(errorsOf(log(each as Json))).toContainEqual(
      message === undefined ? expect.objectContaining({ path }) : { path, message },
    );
  });

  test("of a cut is refused where the scene does not allow cut", () => {
    expect(errorsOf(log({ cut: 3 }, { post: {} }))).toEqual([
      {
        path: "/line/each/cut",
        message: "a value of each cut only where the scene allows cut or supposes cuts",
      },
    ]);
  });
});

describe("the numbers of the places", () => {
  test("are none named where left out, and front, back or none where named", () => {
    expect(read({ line: { places: 3 }, operations: {} }).line.numbers).toBeNull();
    expect(read({ line: { places: 3, numbers: "back" }, operations: {} }).line.numbers).toBe(
      "back",
    );
    expect(errorsOf({ line: { places: 3, numbers: "left" }, operations: {} })).toEqual([
      { path: "/line/numbers", message: "one of front, back, none" },
    ]);
  });
});

describe("the schema of each and of the numbers", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(lineSchema(registry));
  const sceneValid = ajv.compile({ $ref: schemaId(registry.version) });

  // The kind refuses what the schema cannot say, never the reverse.
  test.each([
    ["each cut", log({ cut: 3, unit: "min" }), true, true],
    ["each gap", log({ gap: 3 }, {}), true, true],
    ["each of both", log({ cut: 3, gap: 3 }), false, false],
    ["each of neither", log({ unit: "min" }), false, false],
    ["each cut of 0", log({ cut: 0 }), false, false],
    ["each cut with no cut", log({ cut: 3 }, { post: {} }), false, false],
    ["each gap with no cut", log({ gap: 3 }, { post: {} }), true, true],
    ["numbers from the back", { line: { places: 3, numbers: "back" }, operations: {} }, true, true],
    ["numbers of no name", { line: { places: 3, numbers: "left" }, operations: {} }, false, false],
  ])("takes %s as the kind reads it", (_name, scene, schema, kind) => {
    expect(sceneValid(scene)).toBe(schema);
    expect(line.read(scene).ok).toBe(kind);
  });
});

describe("the numbers from the back and each cut, refused", () => {
  test("on a ring, with gears or beside a jumper", () => {
    expect(
      errorsOf({ line: { places: 4, closed: true, numbers: "back" }, operations: {} }),
    ).toContainEqual({
      path: "/line/numbers",
      message: "numbers from the back of an open line with no gears",
    });
    expect(
      errorsOf({
        line: { places: 4, numbers: "back" },
        operations: { jump: { from: 0, step: 1 } },
      }),
    ).toContainEqual({
      path: "/line/numbers",
      message: "numbers from the back where the scene plays no jump",
    });
  });

  test("only once where cut is named but does not read, or the operations are no map", () => {
    const paths = (input: unknown) => errorsOf(input).map((e) => e.path);
    expect(paths(log({ cut: 4 }, { cut: { x: 1 } }))).not.toContain("/line/each/cut");
    expect(paths(log({ cut: 4 }, 3 as unknown as Json))).not.toContain("/line/each/cut");
  });
});
