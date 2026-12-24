// The braces of a line and the goal that asks what a run of gaps comes to: how a scene writes them,
// what they tell of one gap, and what the kind refuses.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { besideBraces, gapsOf, gapWorth, maxBraces } from "./braces.ts";
import { line } from "./index.ts";
import type { Scene } from "./kind.ts";
import { registry } from "./registry.ts";
import { lineSchema, schemaId } from "./schema.ts";

const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
ajv.addSchema(lineSchema(registry));
const valid = ajv.compile({ $ref: schemaId(registry.version) });

type Members = Record<string, Json>;
const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errors = (input: unknown) => {
  const r = line.read(input);
  return r.ok ? [] : r.errors.map(({ path, message }) => [path, message]);
};
const paths = (input: unknown) => errors(input).map(([path]) => path);

const over = (from: number, to: number, worth: Json): Json => ({ from, to, worth });
const cards = Object.fromEntries([90, 96, 99, 108].map((card) => [`c${card}`, { card }]));
/** Trees along a road, their options the cards, under braces. */
const road = (runs: readonly Json[], more: Members = {}, rest: Members = {}) => ({
  line: {
    places: 12,
    first: 1,
    things: { tree: { picture: "tree" }, ...cards },
    holds: Array(12).fill("tree"),
    box: Object.keys(cards),
    braces: { unit: "m", runs: [...runs] },
    ...more,
  },
  operations: { choose: {} },
  ...rest,
});
const asks = (from: number, to: number) => ({ goal: { worth: { from, to } } });

describe("the braces of a line", () => {
  test('tell what one gap comes to, the one with a "?" telling nothing', () => {
    const both = read(road([over(1, 12, "?"), over(1, 5, 36), over(7, 9, 18)])).line;
    expect(both.braces).toEqual({
      unit: "m",
      runs: [
        { from: 1, to: 12, worth: null },
        { from: 1, to: 5, worth: 36 },
        { from: 7, to: 9, worth: 18 },
      ],
    });
    expect(gapWorth(both)).toBe(9);
    expect(gapWorth(read(road([over(1, 12, "?")])).line)).toBeNull();
    const bare = read({ line: { places: 3 }, operations: {} }).line;
    expect([bare.braces, gapWorth(bare)]).toEqual([null, null]);
    const unitless = read(road([], { braces: { runs: [over(1, 2, 9)] } })).line;
    expect(unitless.braces?.unit).toBeNull();
  });

  test("go clockwise round a ring, past its first place and the whole way round", () => {
    const ring = { places: 14, closed: true };
    expect(gapsOf(ring, { from: 1, to: 5 })).toBe(4);
    expect(gapsOf(ring, { from: 5, to: 1 })).toBe(10);
    expect(gapsOf(ring, { from: 5, to: 5 })).toBe(14);
    expect(gapsOf({ places: 14, closed: false }, { from: 2, to: 5 })).toBe(3);
  });

  test.each([
    ["a run back along an open line", [over(4, 2, 18)], ["/line/braces/runs/0"], true],
    ["a run of no gap", [over(4, 4, 18)], ["/line/braces/runs/0"], true],
    ["a place off the line", [over(1, 13, 18)], ["/line/braces/runs/0/to"], true],
    ["a run named twice", [over(1, 5, 36), over(1, 5, "?")], ["/line/braces/runs/1"], true],
    ["two asked", [over(1, 5, "?"), over(1, 6, "?")], ["/line/braces/runs"], true],
    ["no whole number a gap", [over(1, 5, 35)], ["/line/braces/runs/0/worth"], true],
    ["two that disagree", [over(1, 5, 36), over(5, 7, 20)], ["/line/braces/runs/1/worth"], true],
    ["a worth of nothing", [over(1, 5, 0)], ["/line/braces/runs/0/worth"], false],
    ["a worth in words", [over(1, 5, "36")], ["/line/braces/runs/0/worth"], false],
    ["a run with no worth", [{ from: 1, to: 5 }], ["/line/braces/runs/0"], false],
    ["a run that is none", [7], ["/line/braces/runs/0"], false],
    ["none", [], ["/line/braces/runs"], false],
    [
      "too many",
      Array.from({ length: maxBraces + 1 }, (_, i) => over(1, i + 2, 9 * (i + 1))),
      ["/line/braces/runs"],
      false,
    ],
  ])("are refused with %s", (_, runs, at, schema) => {
    const scene = road(runs as Json[]);
    expect(paths(scene)).toEqual(at);
    expect(valid(scene)).toBe(schema);
  });

  test("are refused with a unit of spaces, or as no object", () => {
    for (const braces of [{ unit: " ", runs: [over(1, 5, 36)] }, 7]) {
      const scene = road([], { braces: braces as Json });
      expect(paths(scene)).toEqual([expect.stringMatching(/^\/line\/braces/)]);
      expect(valid(scene)).toBe(false);
    }
  });

  test("are at most two of a ring", () => {
    const ring = (runs: Json[]) => ({
      line: { places: 8, first: 1, closed: true, braces: { runs } },
      operations: {},
    });
    const two = [over(1, 4, 15), over(4, 1, "?")];
    expect([errors(ring(two)), valid(ring(two))]).toEqual([[], true]);
    const three = ring([...two, over(2, 3, 5)]);
    expect([paths(three), valid(three)]).toEqual([["/line/braces/runs"], false]);
  });

  test("lie over a row lying flat or in a round ring, beside nothing that tells one gap", () => {
    const beside: Members = {
      spacing: 9,
      unit: "m",
      each: { gap: 2 },
      sides: [3, 3, 3, 3],
      lines: { size: 6 },
      gears: { driver: 1 },
      body: "log",
      clues: [],
      story: [],
      unseen: true,
      after: [null],
    };
    expect(Object.keys(beside).sort()).toEqual([...besideBraces].sort());
    for (const [member, value] of [...Object.entries(beside), ["vertical", true] as const]) {
      const scene = {
        line: { places: 12, first: 1, [member]: value, braces: { runs: [over(1, 5, 36)] } },
        operations: {},
      };
      expect(errors(scene), member).toContainEqual([
        "/line/braces",
        expect.stringContaining("braces only of a row lying flat or a round ring"),
      ]);
      expect(valid(scene), member).toBe(false);
    }
  });

  test("take the length out of the line's counters, which would tell another", () => {
    const posts = (more: Members) => ({
      line: { places: 5, first: 1, posts: [1, 5], ...more },
      operations: { post: {} },
      goal: { counters: { is: { length: 4 } } },
    });
    const braces = { runs: [over(1, 5, 36)] };
    expect(errors(posts({}))).toEqual([]);
    expect(paths(posts({ braces }))).toEqual(["/goal/counters/is/length"]);
    expect(paths({ ...posts({ braces, shown: ["length"] }), goal: undefined })).toContain(
      "/line/shown/0",
    );
  });

  test("leave out the operations that move them or lie where they do", () => {
    const played = (operations: Members) =>
      paths({
        line: { places: 9, braces: { runs: [over(0, 4, 36)] } },
        operations,
      });
    expect(played({ post: {} })).toEqual([]);
    expect(played({ cut: {}, jump: { from: 0, step: 1 } })).toEqual([
      "/operations/cut",
      "/operations/jump",
    ]);
  });
});

describe("the goal of a run of gaps", () => {
  test("is its count of gaps by what one comes to, met by the card that says it", () => {
    const input = road([over(1, 5, 36), over(1, 12, "?")], {}, asks(1, 12));
    expect(valid(input)).toBe(true);
    expect(proofJson(prove(line, input, "0"))).toMatchObject({
      key: 99,
      asks: "value",
      witness: { each: 9, gaps: 11 },
    });
    const scene = read(input);
    const at = { version: 0, seed: "0" };
    const chosen = (card: string) => {
      const played = line.play(scene, line.start(scene), { choose: card }, at);
      return played.ok && line.meets(scene, played.state);
    };
    expect(line.meets(scene, line.start(scene))).toBe(false);
    expect([chosen("c108"), chosen("c99")]).toEqual([false, true]);
  });

  test("goes the other way round a ring, or the whole way", () => {
    const value = (from: number, to: number) => {
      const scene = read({
        line: { places: 14, first: 1, closed: true, braces: { runs: [over(1, 5, 80)] } },
        operations: {},
        ...asks(from, to),
      });
      return line.asks?.(scene);
    };
    expect(value(5, 1)).toMatchObject({ value: 200, witness: { each: 20, gaps: 10 } });
    expect(value(5, 5)).toMatchObject({ value: 280 });
  });

  test.each([
    ["no brace that gives a worth", [over(1, 12, "?")], asks(1, 12), "/goal/worth", true],
    ["no braces", null, asks(1, 12), "/goal/worth", true],
    ["a run a brace gives", [over(1, 5, 36)], asks(1, 5), "/goal/worth", true],
    ['a run beside the "?"', [over(1, 5, 36), over(1, 12, "?")], asks(1, 11), "/goal/worth", true],
    ["a run back", [over(1, 5, 36)], asks(5, 2), "/goal/worth", true],
    ["a place off the line", [over(1, 5, 36)], asks(1, 13), "/goal/worth/to", true],
    ["no run", [over(1, 5, 36)], { goal: { worth: 5 } }, "/goal/worth", false],
  ])("is refused with %s", (_, runs, goal, at, schema) => {
    const scene = road(runs ?? [], runs === null ? { spacing: 9 } : {}, goal as Members);
    if (runs === null) delete (scene.line as Members).braces;
    expect(paths(scene)).toEqual([at]);
    expect(valid(scene)).toBe(schema);
  });
});
