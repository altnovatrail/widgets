import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json, SceneError } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import { cut } from "./cut.ts";
import { counters, every } from "./goals.ts";
import { line } from "./index.ts";
import { jump } from "./jump.ts";
import { lineKind, type Move, type Scene } from "./kind.ts";
import { placeOn, placesOf, readLine, type State } from "./line.ts";
import type { Operation, Registry } from "./operation.ts";
import { lineCounters, ownCounters, type PostOptions, post } from "./posts.ts";
import { registry } from "./registry.ts";
import { lineSchema, schemaId } from "./schema.ts";

const seed = "0";
const at = { version: 0, seed };

const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errorsOf = (input: unknown): readonly SceneError[] => {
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

const all = {
  line: { places: 5, first: 1, spacing: 3, posts: [5] },
  operations: { post: {}, cut: {}, jump: { from: 1, step: 2, back: true } },
};

describe("the line", () => {
  test("is read with its defaults", () => {
    const errors: SceneError[] = [];
    expect(readLine({ places: 3 }, "/line", errors)).toEqual({
      places: 3,
      first: 0,
      spacing: 1,
      vertical: false,
      closed: false,
      sides: null,
      posts: [],
      things: new Map(),
      holds: null,
      box: [],
      untold: null,
      room: 3,
      rows: 1,
      hops: false,
      notebook: false,
      clues: [],
      story: [],
      gears: null,
      lines: null,
      each: null,
      braces: null,
      squares: false,
      goesOn: false,
      pairs: false,
      signs: false,
      steps: null,
      lists: null,
      endWords: false,
      body: null,
      shown: null,
      unit: null,
      post: null,
      rails: true,
      numbers: null,
      unseen: null,
      chords: [],
      after: null,
    });
    expect(readLine({ places: 3, posts: [2, 0] }, "/line", errors)?.posts).toEqual([0, 2]);
    expect(readLine({ places: 8, closed: true, sides: [2, 2, 2, 2] }, "/line", errors)).toEqual({
      places: 8,
      first: 0,
      spacing: 1,
      vertical: false,
      closed: true,
      sides: [2, 2, 2, 2],
      posts: [],
      things: new Map(),
      holds: null,
      box: [],
      untold: null,
      room: 8,
      rows: 1,
      hops: false,
      notebook: false,
      clues: [],
      story: [],
      gears: null,
      lines: null,
      each: null,
      braces: null,
      squares: false,
      goesOn: false,
      pairs: false,
      signs: false,
      steps: null,
      lists: null,
      endWords: false,
      body: null,
      shown: null,
      unit: null,
      post: null,
      rails: true,
      numbers: null,
      unseen: null,
      chords: [],
      after: null,
    });
    expect(errors).toEqual([]);
  });

  test("names what is wrong with a ring", () => {
    expect(
      errorsOf({
        line: { places: 6, closed: true, vertical: true, sides: [2, 2, 1] },
        operations: {},
      }),
    ).toEqual([
      { path: "/line/vertical", message: "a ring is never drawn upright" },
      { path: "/line/sides", message: "the sides' gaps together are the ring's places, 6" },
    ]);
    expect(errorsOf({ line: { places: 6, sides: [2, 2, 2] }, operations: {} })).toEqual([
      { path: "/line/sides", message: "sides only of a ring, a closed line" },
    ]);
    // Where closed does not read, whether the line may have sides is unknown: its error stands alone.
    expect(errorsOf({ line: { places: 6, closed: "yes", sides: [3, 3] }, operations: {} })).toEqual(
      [{ path: "/line/closed", message: "true or false" }],
    );
    expect(errorsOf({ line: { places: 6, closed: true, sides: [3, 3] }, operations: {} })).toEqual([
      { path: "/line/sides", message: "an array of 3 to 101 items" },
    ]);
    expect(
      errorsOf({ line: { places: 6, closed: true, sides: [3, 0, 3] }, operations: {} }),
    ).toEqual([{ path: "/line/sides/1", message: "a whole number from 1 to 100" }]);
  });

  test("counts places on round a ring, either way, and plainly on an open line", () => {
    const ring = read({ line: { places: 5, first: 1, closed: true }, operations: {} }).line;
    expect([7, 4, -1, -5, -11].map((by) => placeOn(ring, 4, by))).toEqual([1, 3, 3, 4, 3]);
    const open = read({ line: { places: 5, first: 1 }, operations: {} }).line;
    expect([2, -4].map((by) => placeOn(open, 4, by))).toEqual([6, 0]);
  });

  test("names what is wrong with it", () => {
    expect(errorsOf({ line: 4, operations: {} })).toEqual([
      { path: "/line", message: "an object" },
    ]);
    expect(
      errorsOf({ line: { places: 1, first: -1, spacing: 0, vertical: "no" }, operations: {} }),
    ).toEqual([
      { path: "/line/places", message: "a whole number from 2 to 101" },
      { path: "/line/first", message: "a whole number from 0 to 10000" },
      { path: "/line/spacing", message: "a whole number from 1 to 10000" },
      { path: "/line/vertical", message: "true or false" },
    ]);
    expect(errorsOf({ line: { places: 101, first: 9950 }, operations: {} })).toEqual([
      { path: "/line", message: "the last place's number is at most 10000" },
    ]);
    expect(errorsOf({ line: { places: 3, posts: 2 }, operations: {} })).toEqual([
      { path: "/line/posts", message: "an array of at least 0 items" },
    ]);
  });

  test("counts a state's places that are no places of the line as none", () => {
    const l = read({ line: { places: 3, first: 1 }, operations: {} }).line;
    expect(placesOf(l, { posts: [0, 1, 2.5, "3", 3] }, "posts")).toEqual([1, 3]);
    expect(placesOf(l, { posts: { 1: true } }, "posts")).toEqual([]);
    expect(placesOf(l, { posts: [3, 1, 3] }, "posts")).toEqual([1, 3]);
    const scene = read({ line: { places: 4, first: 1, spacing: 2 }, operations: { cut: {} } });
    const own = (name: string, state: State) =>
      lineCounters[name]?.value(scene.line, undefined, state);
    expect(own("length", { posts: [4, 1] })).toBe(6);
    expect(own("posts", { posts: [2, 2] })).toBe(1);
    expect(cut.counters?.cuts?.value(scene.line, true, { posts: [], cuts: [1, 2, 4] })).toBe(1);
    expect(line.play(scene, { posts: [], cuts: [3, 2, 3] }, { cut: { at: 2 } }, at)).toEqual({
      ok: false,
      reason: "cut",
    });
  });
});

describe("the scene", () => {
  test("names every operation and goal it cannot read", () => {
    expect(
      errorsOf({
        line: { places: 3 },
        operations: { saw: {}, post: { side: 1 }, cut: 2, jump: { from: 3, step: 1, back: 1 } },
        goal: { counters: {}, every: {} },
      }),
    ).toEqual([
      { path: "/operations/saw", message: "no operation of the kind has this name" },
      { path: "/operations/post/side", message: "no member of this name is allowed here" },
      { path: "/operations/cut", message: "an object" },
      { path: "/operations/jump/from", message: "a place of the line, a whole number from 0 to 2" },
      { path: "/operations/jump/back", message: "true or false" },
      { path: "/goal", message: "one goal, by its name" },
    ]);
    expect(errorsOf({ line: { places: 3 }, operations: {}, goal: { reach: {} } })).toEqual([
      { path: "/goal/reach", message: "no goal of the kind has this name" },
    ]);
    expect(
      errorsOf({ line: { places: 3 }, operations: [], goal: { counters: { max: "at" } } }),
    ).toEqual([{ path: "/operations", message: "an object" }]);
    expect(errorsOf([])).toEqual([{ path: "", message: "an object" }]);
  });

  test("reads a goal's counters only where the scene has them", () => {
    const scene = (goal: unknown) => ({ line: { places: 4 }, operations: { cut: {} }, goal });
    expect(errorsOf(scene({ counters: { is: { pieces: 2, posts: 0 } } }))).toEqual([]);
    expect(errorsOf(scene({ counters: { is: { at: 1, Gaps: 1, gaps: -1 } } }))).toEqual([
      { path: "/goal/counters/is/at", message: "no counter of the scene has this name" },
      { path: "/goal/counters/is/Gaps", message: "a counter's name" },
      { path: "/goal/counters/is/gaps", message: "a whole number from 0 to 1000000000" },
    ]);
    expect(errorsOf(scene({ counters: { is: {} } }))).toEqual([
      { path: "/goal/counters", message: "a counter's value to have, or a counter to measure" },
    ]);
    expect(errorsOf(scene({ counters: { is: [] } }))).toEqual([
      { path: "/goal/counters/is", message: "an object" },
      { path: "/goal/counters", message: "a counter's value to have, or a counter to measure" },
    ]);
    expect(errorsOf(scene({ counters: 1 }))).toEqual([
      { path: "/goal/counters", message: "an object" },
    ]);
    expect(errorsOf(scene({ counters: { min: "cuts" } }))).toEqual([]);
    expect(errorsOf(scene({ counters: { max: "posts", min: "lenght" } }))).toEqual([
      { path: "/goal/counters/min", message: "no counter of the scene has this name" },
      { path: "/goal/counters", message: "max or min, never both" },
    ]);
  });

  test("reads a stretch of places in order", () => {
    const scene = (goal: unknown) => ({ line: { places: 4 }, operations: { post: {} }, goal });
    expect(errorsOf(scene({ every: { from: 3, to: 2 } }))).toEqual([
      { path: "/goal/every/to", message: "a place no earlier than from" },
    ]);
    expect(errorsOf(scene({ every: { from: 4 } }))).toEqual([
      { path: "/goal/every/from", message: "a place of the line, a whole number from 0 to 3" },
    ]);
    expect(errorsOf(scene({ every: [] }))).toEqual([{ path: "/goal/every", message: "an object" }]);
  });

  test("names parameters a part cannot read without naming why", () => {
    const silent: Operation = { ...post, name: "silent", read: () => undefined };
    const quiet = { ...every, name: "quiet", read: () => undefined };
    const kind = lineKind({ version: "1.0", operations: [silent], goals: [quiet] }, 10);
    const r = kind.read({ line: { places: 2 }, operations: { silent: {} }, goal: { quiet: {} } });
    expect(r).toEqual({
      ok: false,
      errors: [
        { path: "/operations/silent", message: "parameters the kind cannot read" },
        { path: "/goal/quiet", message: "parameters the kind cannot read" },
      ],
    });
  });
});

describe("the rules", () => {
  const scene = read(all);

  test("start from the scene's posts, no cut and the jumper on its place", () => {
    expect(line.start(scene)).toEqual({ posts: [5], cuts: [], at: 1 });
  });

  test("list every free place, every inner place not cut and both jumps", () => {
    expect(line.moves(scene, line.start(scene))).toEqual([
      { post: { at: 1 } },
      { post: { at: 2 } },
      { post: { at: 3 } },
      { post: { at: 4 } },
      { cut: { at: 2 } },
      { cut: { at: 3 } },
      { cut: { at: 4 } },
      { jump: "forward" },
      { jump: "back" },
    ]);
    const after = play(scene, [{ post: { at: 2 } }, { cut: { at: 3 } }, { jump: "forward" }]);
    expect(after).toEqual({ posts: [2, 5], cuts: [3], at: 3 });
    expect(line.moves(scene, after)).toHaveLength(7);
  });

  test("keep posts and cuts in ascending order, whatever order they come in", () => {
    const one = play(scene, [
      { post: { at: 3 } },
      { post: { at: 1 } },
      { cut: { at: 4 } },
      { cut: { at: 2 } },
    ]);
    const two = play(scene, [
      { cut: { at: 2 } },
      { post: { at: 1 } },
      { cut: { at: 4 } },
      { post: { at: 3 } },
    ]);
    expect(one).toEqual(two);
    expect(one).toEqual({ posts: [1, 3, 5], cuts: [2, 4], at: 1 });
  });

  test("take a jumper's place off the line for its start", () => {
    expect(line.play(scene, { posts: [], cuts: [], at: 9 }, { jump: "forward" }, at)).toEqual({
      ok: true,
      state: { posts: [], cuts: [], at: 3 },
    });
  });

  test("count posts, gaps, length, cuts, pieces, the jumper's place and its distance", () => {
    const state = play(scene, [
      { post: { at: 2 } },
      { cut: { at: 3 } },
      { jump: "forward" },
      { jump: "forward" },
    ]);
    const l = scene.line;
    const values = Object.fromEntries(
      ownCounters(l).map(([name, c]) => [name, c.value(l, undefined, state)]),
    );
    expect(values).toEqual({ posts: 2, gaps: 1, length: 9 });
    expect(lineCounters.total?.value(l, undefined, state)).toBe(0);
    // biome-ignore lint/suspicious/noExplicitAny: the parameters as the scene read them, of any operation.
    const options = (op: Operation<any>): any => scene.operations.find((o) => o.op === op)?.options;
    expect(cut.counters?.cuts?.value(l, options(cut), state)).toBe(1);
    expect(cut.counters?.pieces?.value(l, options(cut), state)).toBe(2);
    expect(jump.counters?.at?.value(l, options(jump), state)).toBe(5);
    expect(jump.counters?.distance?.value(l, options(jump), state)).toBe(12);
    const none = { posts: [] };
    expect(lineCounters.gaps?.value(l, undefined, none)).toBe(0);
    expect(lineCounters.length?.value(l, undefined, { posts: [4] })).toBe(0);
  });
});

describe("the goals", () => {
  test("ask the fewest moves, or the counter they name at its greatest or least", () => {
    const base = { line: { places: 6, first: 1 }, operations: { post: {} } };
    const fewest = read({ ...base, goal: { counters: { is: { gaps: 2 } } } });
    expect(line.asks?.(fewest)).toEqual({ key: "fewest" });
    expect(line.meets(fewest, { posts: [1, 6, 3] })).toBe(true);
    expect(line.meets(fewest, { posts: [1, 6] })).toBe(false);

    const least = read({ ...base, goal: { counters: { is: { posts: 3 }, min: "length" } } });
    expect(
      proofJson(
        prove(line, { ...base, goal: { counters: { is: { posts: 3 }, min: "length" } } }, seed),
      ),
    ).toMatchObject({ key: 2, asks: "min" });
    const asks = line.asks?.(least);
    expect(asks?.key === "min" && asks.measure({ posts: [1, 4, 6] })).toBe(5);

    const stretch = read({ ...base, goal: { every: { to: 2 } } });
    expect(line.meets(stretch, { posts: [1, 2] })).toBe(true);
    expect(line.meets(stretch, { posts: [2, 3] })).toBe(false);
    expect(line.asks?.(stretch)).toEqual({ key: "fewest" });
  });

  test("ask the places a jumper lands on or misses as far as it can, only where it jumps forward on an open line", () => {
    // The crab on shell 3 of 12, over one shell each hop: it lands on 3, 5, 7, 9 and 11.
    const crab = (goal: unknown, more: Record<string, unknown> = {}, line = {}) => ({
      line: { places: 12, first: 1, ...line },
      operations: { jump: { from: 3, step: 2, ...more } },
      goal: { counters: goal },
    });
    expect(proofJson(prove(line, crab({ max: "landed" }), seed))).toMatchObject({ key: 5 });
    expect(proofJson(prove(line, crab({ min: "missed" }), seed))).toMatchObject({ key: 7 });
    const scene = read(crab({ max: "landed" }));
    const l = scene.line;
    const options = scene.operations[0]?.options as never;
    expect(jump.counters?.landed?.value(l, options, { posts: [], at: 3 })).toBe(1);
    expect(jump.counters?.landed?.value(l, options, { posts: [], at: 9 })).toBe(4);
    expect(jump.counters?.missed?.value(l, options, { posts: [], at: 9 })).toBe(8);
    for (const [more, ring] of [
      [{ back: true }, {}],
      [{}, { closed: true }],
    ] as const) {
      expect(errorsOf(crab({ max: "landed" }, more, ring))).toEqual([
        { path: "/goal/counters/max", message: "no counter of the scene has this name" },
      ]);
      expect(errorsOf(crab({ min: "distance" }, more, ring))).toEqual([]);
    }
  });

  test("meet nothing in a scene with no goal", () => {
    const scene = read({ line: { places: 2 }, operations: {} });
    expect(line.hasGoal(scene)).toBe(false);
    expect(line.meets(scene, line.start(scene))).toBe(false);
    expect(line.asks?.(scene)).toEqual({ key: "fewest" });
  });
});

describe("the registry", () => {
  const base: Registry = {
    version: "1.0",
    operations: [post, cut, jump],
    goals: [counters, every],
  };

  test("makes a kind, and refuses one that repeats a name, a member of the state or a counter", () => {
    expect(() => lineKind(base, 10)).not.toThrow();
    expect(() => lineKind({ ...base, version: "1" }, 10)).toThrow(/major\.minor/);
    expect(() => lineKind({ ...base, goals: [counters, counters] }, 10)).toThrow(
      /snake_case: counters/,
    );
    const posts = {
      ...cut,
      name: "stake",
      schema: { ...cut.schema, state: { member: "posts", schema: {} } },
    };
    expect(() => lineKind({ ...base, operations: [posts] }, 10)).toThrow(
      /member of the state.*posts/,
    );
    const unstarted: Operation<true> = { ...cut, name: "saw", start: undefined };
    expect(() => lineKind({ ...base, operations: [unstarted] }, 10)).toThrow(
      /starts it, or neither/,
    );
    const counted: Operation<PostOptions> = {
      ...post,
      name: "stake",
      counters: { gaps: lineCounters.gaps as never },
    };
    expect(() => lineKind({ ...base, operations: [counted] }, 10)).toThrow(/counter's name.*gaps/);
  });
});

describe("the schema", () => {
  test("of the registry is the file kinds/line/line.schema.json", async () => {
    const text = `${JSON.stringify(lineSchema(registry), null, 2)}\n`;
    await expect(text).toMatchFileSnapshot("./line.schema.json");
  });

  test("names its version in its $id and keeps the conventions of the format's schemas", () => {
    expect(lineSchema(registry).$id).toBe(schemaId(registry.version));
    expect(conventions(lineSchema(registry))).toEqual([]);
  });

  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(lineSchema(registry));
  const id = schemaId(registry.version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });

  // A scene, whether the schema takes it, and whether the kind reads it. The kind refuses some
  // that the schema takes — a place off the line, a counter the scene lacks —, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["a line only to look at", { line: { places: 2 }, operations: {} }, true, true],
    [
      "every part",
      {
        ...all,
        line: { ...all.line, vertical: true },
        goal: { counters: { is: { at: 3, cuts: 1 }, max: "length" } },
      },
      true,
      true,
    ],
    [
      "a stretch",
      { line: { places: 4 }, operations: { post: {} }, goal: { every: { from: 1, to: 2 } } },
      true,
      true,
    ],
    ["no operations", { line: { places: 2 } }, false, false],
    ["a member more", { line: { places: 2 }, operations: {}, title: "x" }, false, false],
    ["a line of one place", { line: { places: 1 }, operations: {} }, false, false],
    [
      "a member of the line more",
      { line: { places: 2, shape: "circle" }, operations: {} },
      false,
      false,
    ],
    ["a ring", { line: { places: 3, closed: true }, operations: {} }, true, true],
    [
      "a square ring",
      { line: { places: 8, closed: true, sides: [2, 2, 2, 2] }, operations: {} },
      true,
      true,
    ],
    [
      "an upright ring",
      { line: { places: 3, closed: true, vertical: true }, operations: {} },
      false,
      false,
    ],
    [
      "sides of an open line",
      { line: { places: 3, closed: false, sides: [1, 1, 1] }, operations: {} },
      false,
      false,
    ],
    [
      "sides of a line not said to be closed",
      { line: { places: 3, sides: [1, 1, 1] }, operations: {} },
      false,
      false,
    ],
    [
      "sides that are not the ring's places",
      { line: { places: 8, closed: true, sides: [2, 2, 2] }, operations: {} },
      true,
      false,
    ],
    ["a post named twice", { line: { places: 3, posts: [1, 1] }, operations: {} }, false, false],
    ["a post off the line", { line: { places: 3, posts: [7] }, operations: {} }, true, false],
    ["a parameter of post", { line: { places: 3 }, operations: { post: { at: 1 } } }, false, false],
    ["a jump of no step", { line: { places: 3 }, operations: { jump: { from: 0 } } }, false, false],
    [
      "a jump past the line",
      { line: { places: 3 }, operations: { jump: { from: 0, step: 3 } } },
      true,
      false,
    ],
    ["no goal named", { line: { places: 3 }, operations: {}, goal: {} }, false, false],
    [
      "an empty counters goal",
      { line: { places: 3 }, operations: {}, goal: { counters: {} } },
      false,
      false,
    ],
    [
      "a counters goal with an empty is",
      { line: { places: 3 }, operations: {}, goal: { counters: { is: {} } } },
      false,
      false,
    ],
    [
      "a counters goal with both max and min",
      { line: { places: 3 }, operations: {}, goal: { counters: { max: "posts", min: "gaps" } } },
      false,
      false,
    ],
    [
      "a counter the kind lacks",
      { line: { places: 3 }, operations: {}, goal: { counters: { max: "rails" } } },
      false,
      false,
    ],
    [
      "a counter the scene lacks",
      { line: { places: 3 }, operations: {}, goal: { counters: { max: "pieces" } } },
      true,
      false,
    ],
    [
      "a negative value",
      { line: { places: 3 }, operations: {}, goal: { counters: { is: { posts: -1 } } } },
      false,
      false,
    ],
  ];

  test.each(samples)("takes %s as the kind reads it", (_name, scene, schema, kind) => {
    expect(sceneValid(scene)).toBe(schema);
    expect(line.read(scene).ok).toBe(kind);
  });

  test("takes the moves and states the rules make, and no other", () => {
    const scene = read(all);
    const state = play(scene, [{ post: { at: 2 } }, { cut: { at: 3 } }, { jump: "forward" }]);
    expect(stateValid(state)).toBe(true);
    for (const move of line.moves(scene, state)) expect(moveValid(move)).toBe(true);
    expect(moveValid({ jump: "up" })).toBe(false);
    expect(moveValid({ post: { at: 1 }, cut: { at: 2 } })).toBe(false);
    expect(stateValid({ cuts: [] })).toBe(false);
  });
});

describe("a line within the limits", () => {
  test("proves twelve free places, and not thirteen", () => {
    const scene = (places: number): Json => ({
      line: { places },
      operations: { post: {} },
      goal: { every: {} },
    });
    expect(proofJson(prove(line, scene(12), seed))).toMatchObject({ key: 12 });
    expect(proofJson(prove(line, scene(13), seed))).toEqual({ undecided: "limit" });
  });

  test("proves a ring of twelve free places, twelve inner places to cut, and not thirteen", () => {
    const ring = (places: number): Json => ({
      line: { places, closed: true },
      operations: { post: {} },
      goal: { every: {} },
    });
    expect(proofJson(prove(line, ring(12), seed))).toMatchObject({ key: 12 });
    expect(proofJson(prove(line, ring(13), seed))).toEqual({ undecided: "limit" });
    const log = (places: number): Json => ({
      line: { places },
      operations: { cut: {} },
      goal: { counters: { is: { pieces: places - 1 } } },
    });
    expect(proofJson(prove(line, log(14), seed))).toMatchObject({ key: 12 });
    expect(proofJson(prove(line, log(15), seed))).toEqual({ undecided: "limit" });
  });
});

describe("the ring", () => {
  const ring = {
    line: { places: 6, first: 1, spacing: 2, closed: true, posts: [2] },
    operations: { post: {}, cut: {}, jump: { from: 5, step: 4, back: true } },
  };
  const scene = read(ring);
  const l = scene.line;
  const count = (state: State) => ({
    ...Object.fromEntries(
      Object.entries(lineCounters).map(([name, c]) => [name, c.value(l, undefined, state)]),
    ),
    pieces: cut.counters?.pieces?.value(l, true, state),
    // biome-ignore lint/suspicious/noExplicitAny: the jumper's parameters as the scene read them.
    distance: jump.counters?.distance?.value(l, scene.operations[2]?.options as any, state),
  });

  test("lists every place to cut, none an end, and both jumps", () => {
    expect(line.moves(scene, line.start(scene))).toEqual([
      ...[1, 3, 4, 5, 6].map((place) => ({ post: { at: place } })),
      ...[1, 2, 3, 4, 5, 6].map((place) => ({ cut: { at: place } })),
      { jump: "forward" },
      { jump: "back" },
    ]);
  });

  test("has as many gaps as posts, the whole way round as its length, and a lone post's gap", () => {
    expect(count({ posts: [], cuts: [], at: 5 })).toMatchObject({ posts: 0, gaps: 0, length: 0 });
    expect(count({ posts: [2], cuts: [], at: 5 })).toMatchObject({ gaps: 1, length: 12 });
    expect(count({ posts: [1, 2, 4], cuts: [], at: 5 })).toMatchObject({ gaps: 3, length: 12 });
  });

  test("opens at its first cut, so its pieces are as many as its cuts", () => {
    expect(play(scene, [{ cut: { at: 1 } }])).toMatchObject({ cuts: [1] });
    expect(count({ posts: [], cuts: [], at: 5 }).pieces).toBe(1);
    expect(count({ posts: [], cuts: [6], at: 5 }).pieces).toBe(1);
    expect(count({ posts: [], cuts: [1, 6], at: 5 }).pieces).toBe(2);
  });

  test("takes the jumper round it either way, and measures the shorter way to its start", () => {
    expect(play(scene, [{ jump: "forward" }])).toMatchObject({ at: 3 });
    expect(play(scene, [{ jump: "forward" }, { jump: "forward" }])).toMatchObject({ at: 1 });
    expect(play(scene, [{ jump: "back" }])).toMatchObject({ at: 1 });
    expect(count({ posts: [], at: 3 }).distance).toBe(4);
    expect(count({ posts: [], at: 1 }).distance).toBe(4);
    expect(count({ posts: [], at: 2 }).distance).toBe(6);
  });

  test("meets a stretch that goes on past its last place round to its first", () => {
    const stretch = read({ ...ring, goal: { every: { from: 5, to: 2 } } });
    expect(line.meets(stretch, { posts: [1, 2, 5, 6] })).toBe(true);
    expect(line.meets(stretch, { posts: [1, 2, 3, 4, 5] })).toBe(false);
    const single = read({ ...ring, goal: { every: { from: 3, to: 3 } } });
    expect(line.meets(single, { posts: [3] })).toBe(true);
    const whole = read({ ...ring, goal: { every: { from: 3, to: 2 } } });
    expect(line.meets(whole, { posts: [1, 3, 4, 5, 6] })).toBe(false);
    expect(line.meets(whole, { posts: [1, 2, 3, 4, 5, 6] })).toBe(true);
    const open = { ...ring, line: { places: 6, first: 1 } };
    expect(errorsOf({ ...open, goal: { every: { from: 5, to: 2 } } })).toEqual([
      { path: "/goal/every/to", message: "a place no earlier than from" },
    ]);
  });
});
