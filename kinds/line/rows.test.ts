// A line that stands for several rows alike: its member read and refused, the counters a goal reads
// of all the rows and the length it reads of one, the operations and goals it takes, the counters it
// shows, and the schema held to the reading.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { SceneError } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { line } from "./index.ts";
import { ofEveryRow } from "./posts.ts";
import { registry } from "./registry.ts";
import { lineSchema, schemaId } from "./schema.ts";

const errorsOf = (input: unknown): readonly SceneError[] => {
  const r = line.read(input);
  return r.ok ? [] : r.errors;
};
const keyOf = (input: unknown) => keyed(proofJson(prove(line, input, "0")));
const keyed = (proof: object) => ("key" in proof ? proof.key : proof);
const rowOf = (more: object, operations: object = {}, goal?: object) => ({
  line: { places: 9, first: 1, spacing: 8, rows: 2, ...more },
  operations,
  ...(goal === undefined ? {} : { goal: { counters: goal } }),
});
const posts = [1, 2, 3, 4, 5, 6, 7, 8];
const NOT_ALL =
  "of several rows alike no goal, or counters with max or min: any other answers for one row";

describe("several rows alike", () => {
  test("are one where left out, and from 2 to 10", () => {
    const rows = (value: object) => {
      const read = line.read({ line: { places: 3, ...value }, operations: {} });
      return read.ok ? read.scene.line.rows : read.errors;
    };
    expect(rows({})).toBe(1);
    expect(rows({ rows: 2 })).toBe(2);
    expect(rows({ rows: 10 })).toBe(10);
    for (const wrong of [0, 1, 11, 2.5, "2"]) {
      expect(rows({ rows: wrong })).toEqual([
        { path: "/line/rows", message: "a whole number from 2 to 10" },
      ]);
    }
  });

  test("have their posts, gaps, cuts, pieces and total counted together, and the length of one", () => {
    expect(ofEveryRow(registry).sort()).toEqual(["cuts", "gaps", "pieces", "posts", "total"]);
    const row = { posts, each: { gap: 3 } };
    expect(
      ["posts", "gaps", "total", "length"].map((max) => keyOf(rowOf(row, {}, { max }))),
    ).toEqual([2 * 8, 2 * 7, 2 * 7 * 3, 7 * 8]);
    const logs = { rows: 5, spacing: 1, each: { cut: 4 } };
    const sawn = (max: string) => keyOf(rowOf(logs, { cut: {} }, { is: { pieces: 30 }, max }));
    expect(["cuts", "total", "pieces"].map(sawn)).toEqual([5 * 5, 5 * 5 * 4, 30]);
  });

  test("are met by a state of one row where the counters of all have their values", () => {
    const read = line.read(rowOf({}, { post: {} }, { is: { posts: 6, length: 16 }, max: "gaps" }));
    if (!read.ok) throw new Error(JSON.stringify(read.errors));
    expect(line.meets(read.scene, { posts: [1, 2, 3] })).toBe(true);
    expect(line.meets(read.scene, { posts: [1, 2, 3, 4, 5, 6] })).toBe(false);
    // An odd number of posts is on no two rows alike.
    expect(keyOf(rowOf({}, { post: {} }, { is: { posts: 15 }, max: "length" }))).toBe(
      "unreachable",
    );
  });

  test("are refused beside a goal or an operation that would answer for one row", () => {
    expect(errorsOf(rowOf({}, { cut: {} }, { is: { pieces: 8 } }))).toEqual([
      { path: "/goal/counters", message: NOT_ALL },
    ]);
    expect(errorsOf({ ...rowOf({}, { post: {} }), goal: { every: {} } })).toEqual([
      { path: "/goal/every", message: NOT_ALL },
    ]);
    expect(errorsOf(rowOf({}, { jump: { from: 1, step: 1 } }))).toEqual([
      {
        path: "/operations/jump",
        message: "an operation several rows alike play: post, cut, choose or suppose",
      },
    ]);
    for (const operations of [{}, { post: {}, cut: {} }]) {
      expect(errorsOf(rowOf({ posts }, operations))).toEqual([]);
    }
  });

  test("show the length alone, as another counter would say one row's number for all", () => {
    expect(errorsOf(rowOf({ posts, shown: ["length"] }))).toEqual([]);
    expect(errorsOf(rowOf({ posts, shown: ["length", "gaps"] }))).toEqual([
      {
        path: "/line/shown/1",
        message: "no counter shown that counts several rows alike together",
      },
    ]);
  });
});

describe("the schema of several rows alike", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(lineSchema(registry));
  const sceneValid = ajv.compile({ $ref: schemaId(registry.version) });

  test.each([
    ["two rows to look at", rowOf({ posts }), true],
    ["ten rows", rowOf({ posts, rows: 10 }), true],
    ["one row named", rowOf({ rows: 1 }), false],
    ["eleven rows", rowOf({ rows: 11 }), false],
    ["the most", rowOf({ posts }, {}, { max: "posts" }), true],
    ["the least", rowOf({}, { post: {} }, { is: { posts: 4 }, min: "length" }), true],
    ["the fewest moves", rowOf({}, { post: {} }, { is: { posts: 4 } }), false],
    [
      "the fewest moves on one row",
      { ...rowOf({}, { post: {} }, { is: { posts: 4 } }), line: { places: 9 } },
      true,
    ],
    ["another goal", { ...rowOf({}, { post: {} }), goal: { every: {} } }, false],
    ["a jumper", rowOf({}, { jump: { from: 1, step: 1 } }), false],
    ["the length shown", rowOf({ shown: ["length"] }), true],
    ["the posts shown", rowOf({ shown: ["posts"] }), false],
  ])("takes %s as the kind reads it", (_name, scene, taken) => {
    expect(sceneValid(scene)).toBe(taken);
    expect(line.read(scene).ok).toBe(taken);
  });
});
