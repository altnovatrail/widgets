// A row of posts whose gaps a learner hops over: its member read and refused, its gaps parts of the
// scene with no row of options beside them, and the schema held to the reading.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { besideHops } from "./hops.ts";
import { line } from "./index.ts";
import { parts } from "./parts.ts";
import { registry } from "./registry.ts";
import { lineSchema, schemaId } from "./schema.ts";

const row = (more: object = {}) => ({
  line: { places: 4, first: 1, posts: [1], hops: true, ...more },
  operations: {},
});
const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
ajv.addSchema(lineSchema(registry));
const sceneValid = ajv.compile({ $ref: schemaId(registry.version) });

describe("a row of posts hopped over", () => {
  test("has every gap between its places as a part, and one not hopped over none", () => {
    const ids = (scene: unknown) => {
      const read = line.read(scene);
      if (!read.ok) throw new Error(JSON.stringify(read.errors));
      return parts(read.scene).map(({ id }) => id);
    };
    expect(ids(row())).toEqual(expect.arrayContaining(["1-2", "2-3", "3-4"]));
    expect(ids(row({ hops: false }))).toEqual(["1", "2", "3", "4"]);
  });

  test.each([
    ["a row of posts", {}, true],
    ["not hopped over, with no post", { hops: false, posts: undefined }, true],
    ["with its look and rows alike", { unit: "m", post: { picture: "tree" }, rows: 2 }, true],
    ["with no post named", { posts: undefined }, false],
    ["with no post given", { posts: [] }, false],
    ["a ring", { closed: true }, false],
    ["upright", { vertical: true }, false],
    ["drawn as a pole", { posts: undefined, body: "pole" }, false],
    ["with room past its places", { room: 5 }, false],
    ["said by no boolean", { hops: 1 }, false],
  ])("%s is taken or refused by the kind and its schema alike", (_name, more, taken) => {
    const scene = JSON.parse(JSON.stringify(row(more)));
    expect(line.read(scene).ok).toBe(taken);
    expect(sceneValid(scene)).toBe(taken);
  });

  test.each([
    ["post", { post: { down: true } }, true],
    ["choose and suppose", { choose: {}, suppose: {} }, true],
    ["fill", { fill: {} }, false],
    ["jump", { jump: { from: 1, step: 1 } }, false],
    ["cut", { cut: {} }, false],
  ])("plays %s or not, by the kind and its schema alike", (_name, operations, taken) => {
    const things = { things: { n2: { card: 2 } }, box: ["n2"] };
    const scene = { ...row(things), operations };
    const read = line.read(scene);
    expect(sceneValid(scene)).toBe(taken);
    expect(read.ok ? [] : read.errors).toEqual(
      taken
        ? []
        : [
            {
              path: `/operations/${_name}`,
              message: "an operation a row hopped over plays: post, choose or suppose",
            },
          ],
    );
  });

  test("names what it has none of where it is refused", () => {
    const read = line.read(row({ closed: true }));
    expect(read.ok ? [] : read.errors).toEqual([
      {
        path: "/line/hops",
        message: `hops only over an open row of posts lying flat, one given at least, with none of ${besideHops.join(", ")}`,
      },
    ]);
  });
});
