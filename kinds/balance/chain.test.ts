import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import { breaksOf, chainOf, holdsChain, rowOf, supposedOf } from "./chain.ts";
import { balance, limit } from "./index.ts";
import type { Scene } from "./kind.ts";
import { balanceSchema, schemaId, version } from "./schema.ts";

const pic = (picture: string, name?: string) =>
  name === undefined ? { picture } : { picture, name };
const weigh = (left: string, right: string, tilt: string) => ({
  left: [{ thing: left }],
  right: [{ thing: right }],
  tilt,
});
const words = { same: "They weigh the same", untold: "It cannot be told" };

// The lesson's Ключ: the drum over the teddy bear over the bell.
const key = {
  things: {
    drum: pic("drum", "drum"),
    "teddy-bear": pic("teddy-bear", "teddy bear"),
    bell: pic("bell", "bell"),
  },
  balances: [weigh("drum", "teddy-bear", "left"), weigh("bell", "teddy-bear", "right")],
  options: ["drum", "teddy-bear", "bell", "same", "untold"],
  words,
  order: { places: 3 },
  goal: { order: "heaviest-first" },
};

// The lesson's Развилка: the tractor and the helicopter each over the car, never weighed together.
const fork = {
  things: { car: pic("car"), tractor: pic("tractor"), helicopter: pic("helicopter") },
  balances: [weigh("car", "tractor", "right"), weigh("helicopter", "car", "left")],
  options: ["car", "tractor", "helicopter", "same", "untold"],
  words,
  suppose: true,
  goal: { which: "heaviest" },
};

// A scene with one member left out.
const without = (scene: object, member: string) =>
  Object.fromEntries(Object.entries(scene).filter(([name]) => name !== member));

const read = (input: unknown): Scene => {
  const r = balance.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = balance.read(input);
  return r.ok ? [] : r.errors;
};

describe("the members beside the options", () => {
  test("read the words, the things' names, the row and the supposition", () => {
    const scene = read(key);
    expect(scene.words).toEqual(words);
    expect(scene.things.get("teddy-bear")).toEqual({ picture: "teddy-bear", name: "teddy bear" });
    expect(scene.places).toBe(3);
    expect(scene.suppose).toBe(false);
    expect(scene.chain).toEqual(["drum", "teddy-bear", "bell"]);
    expect(read(fork).suppose).toBe(true);
    const bare = read({ things: fork.things, balances: fork.balances });
    expect([bare.words, bare.places, bare.suppose, bare.chain]).toEqual([{}, 0, false, null]);
  });

  test("refuse words, a row or a supposition with no options, and words of an option not laid", () => {
    const scene = { things: fork.things, balances: fork.balances };
    expect(errorsOf({ ...scene, words, order: { places: 2 }, suppose: false })).toEqual([
      ...["words", "order"].map((member) => ({
        path: `/${member}`,
        message: 'the member "options": it stands beside the options a tap chooses among',
      })),
      {
        path: "/suppose",
        message: 'the member "options" or "box": a supposition stands beside them',
      },
      { path: "/words/same", message: "words only of an option the scene lays" },
      { path: "/words/untold", message: "words only of an option the scene lays" },
    ]);
    expect(errorsOf({ ...key, words: { untold: "It cannot be told", maybe: "x" } })).toEqual([
      { path: "/words/maybe", message: "no member of this name is allowed here" },
      { path: "/words", message: "the words of the option same" },
    ]);
  });

  test("refuse a supposition with no goal which, and a goal which that fails to read only once", () => {
    const message = "the goal which, by which a thing is supposed the heaviest or the lightest";
    expect(errorsOf(without(fork, "goal"))).toEqual([{ path: "/suppose", message }]);
    expect(errorsOf({ ...fork, goal: { which: "middle" } })).toEqual([
      { path: "/goal/which", message: "heaviest or lightest" },
    ]);
  });

  test("refuse a goal of the chain with no row, or whose options lack a thing of it", () => {
    const { order: _, ...noRow } = key;
    expect(errorsOf(noRow)).toEqual([
      { path: "", message: 'the member "order": the row of the chain the goal asks' },
    ]);
    const lacking = { ...key, options: ["drum", "teddy-bear", "untold"], words: { untold: "?" } };
    expect(errorsOf(lacking)).toEqual([
      { path: "/options", message: "options that hold every thing of the chain" },
    ]);
  });
});

describe("the row of the chain", () => {
  const scene = read(key);

  test("is the chain the steps tell, or none where they leave two things unordered", () => {
    expect(chainOf(scene)).toEqual(["drum", "teddy-bear", "bell"]);
    expect(chainOf(read(fork))).toBeUndefined();
  });

  test("holds each place of the scene's row that holds a thing of the scene, in order", () => {
    expect(
      rowOf(scene, { order: { "3": "bell", "1": "drum", "4": "bell", "2": "piano" } }),
    ).toEqual({ "1": "drum", "3": "bell" });
    expect(Object.keys(rowOf(scene, { order: { "2": "bell", "1": "drum" } }))).toEqual(["1", "2"]);
    expect(rowOf(scene, { order: ["drum"] })).toEqual({});
    expect(rowOf(scene, null)).toEqual({});
    expect(
      holdsChain({ "1": "drum", "2": "teddy-bear", "3": "bell" }, ["drum", "teddy-bear", "bell"]),
    ).toBe(true);
    expect(holdsChain({ "1": "drum", "3": "bell" }, ["drum", "teddy-bear", "bell"])).toBe(false);
  });

  test("meets the goal of the chain whatever option is chosen, and the key is the fewest moves", () => {
    expect(
      balance.meets(scene, {
        chosen: "untold",
        order: { "1": "drum", "2": "teddy-bear", "3": "bell" },
      }),
    ).toBe(true);
    expect(
      balance.meets(scene, {
        chosen: null,
        order: { "1": "bell", "2": "teddy-bear", "3": "drum" },
      }),
    ).toBe(false);
    expect(balance.asks?.(scene)).toEqual({ key: "fewest" });
  });

  test("chooses no option, so a right row is one state whatever was tapped before", () => {
    const at = { version: 0, seed: "0" };
    expect(balance.play(scene, balance.start(scene), { choose: "bell" }, at)).toEqual({
      ok: false,
      reason: "op-not-in-scene",
    });
    expect(balance.moves(scene, balance.start(scene)).some((move) => "choose" in move)).toBe(false);
    // Beside a goal of an option, as on Сам, the row leaves the choice as it was.
    const own = read({ ...key, goal: { which: "lightest" } });
    expect(balance.play(own, balance.start(own), { choose: "bell" }, at)).toEqual({
      ok: true,
      state: { chosen: "bell", order: {} },
    });
  });

  test("lays every state of the lesson's row within the limit, and of a row beside a choice", () => {
    const graph = stateGraph(balance, key, "0");
    // Each of three places empty or one of three things.
    expect(graph.ok && graph.graph.nodes.length).toBe(4 ** 3);
    // Beside a goal of an option, none or one of five options chosen too.
    const own = stateGraph(balance, { ...key, goal: { which: "lightest" } }, "0");
    expect(own.ok && own.graph.nodes.length).toBe(4 ** 3 * 6);
    expect(4 ** 3 * 6).toBeLessThan(limit);
  });
});

describe("the supposition", () => {
  const scene = read(fork);

  test("of the car, the tractor and the helicopter breaks balances 1 and 2, none and none", () => {
    expect(["car", "tractor", "helicopter"].map((thing) => breaksOf(scene, thing))).toEqual([
      [1, 2],
      [],
      [],
    ]);
  });

  test("the lightest breaks at each balance that puts the thing over another", () => {
    const lightest = read({ ...fork, goal: { which: "lightest" } });
    expect(["car", "tractor", "helicopter"].map((thing) => breaksOf(lightest, thing))).toEqual([
      [],
      [1],
      [2],
    ]);
  });

  test("is one thing of the scene, or none", () => {
    expect(supposedOf(scene, { supposed: "car" })).toBe("car");
    expect(supposedOf(scene, { supposed: "untold" })).toBeNull();
    expect(supposedOf(scene, "car")).toBeNull();
  });

  test("keeps the state a node of the graph, so a hint finds it after a supposition", () => {
    const graph = stateGraph(balance, fork, "0");
    const states = graph.ok ? graph.graph.nodes.map((node) => JSON.stringify(node.state)) : [];
    expect(states).toContain(JSON.stringify({ chosen: null, supposed: "car" }));
    expect(states).toHaveLength(6 * 4);
  });

  test("is no move of a scene of moves, which takes it for none of its own", () => {
    const moves = read({
      things: { rabbit: pic("rabbit"), carrot: pic("carrot") },
      balances: [
        { left: [{ thing: "rabbit" }], right: [{ thing: "carrot", count: 4 }], tilt: "level" },
      ],
      moves: ["off"],
    });
    const at = { version: 0, seed: "0" };
    expect(balance.play(moves, balance.start(moves), { suppose: { thing: "carrot" } }, at)).toEqual(
      { ok: false, reason: "op-not-in-scene" },
    );
  });
});

describe("the schema", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(balanceSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });
  const { order: _, ...noRow } = key;

  // A scene, whether the schema takes it, and whether the kind reads it: never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the lesson's Ключ", key, true, true],
    ["the lesson's Развилка", fork, true, true],
    ["a row beside the heaviest", { ...key, goal: { which: "lightest" } }, true, true],
    ["a row of four places", { ...key, order: { places: 4 } }, false, false],
    ["a row of one place", { ...key, order: { places: 1 } }, false, false],
    ["a goal of the chain with no row", noRow, false, false],
    ["a chain lightest first", { ...key, goal: { order: "lightest-first" } }, false, false],
    ["a supposition with the goal of the chain", { ...key, suppose: true }, false, false],
    ["a supposition with no goal", without(fork, "goal"), false, false],
    ["a supposition of yes", { ...fork, suppose: "yes" }, false, false],
    ["no supposition, said so", { ...fork, suppose: false }, true, true],
    ["no supposition and no goal", { ...without(fork, "goal"), suppose: false }, true, true],
    [
      "words of no option, where no option is a word",
      { ...fork, options: ["car", "tractor", "helicopter"], words: {} },
      false,
      false,
    ],
    ["empty words", { ...key, words: { untold: " " } }, false, false],
    ["no words", { ...key, words: {} }, false, false],
    ["words past 32 characters", { ...key, words: { untold: "x".repeat(33) } }, false, false],
    ["the words of a third option", { ...key, words: { ...words, more: "x" } }, false, false],
    [
      "a row and words with moves",
      {
        things: fork.things,
        balances: fork.balances,
        moves: ["off"],
        words,
        order: { places: 2 },
      },
      false,
      false,
    ],
    [
      "a chain the steps leave open",
      { ...without(fork, "suppose"), order: key.order, goal: key.goal },
      true,
      false,
    ],
    [
      "words of an option not laid",
      { ...key, options: ["drum", "teddy-bear", "bell", "untold"] },
      true,
      false,
    ],
    ["no words of an option laid", { ...key, words: { untold: "It cannot be told" } }, true, false],
    [
      "a row of three places for two things",
      {
        ...without(key, "words"),
        things: { drum: key.things.drum, bell: key.things.bell },
        balances: [weigh("drum", "bell", "left")],
        options: ["drum", "bell"],
      },
      true,
      false,
    ],
  ];

  test.each(samples)("takes %s as the kind reads it", (_name, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(balance.read(scene).ok).toBe(kind);
  });

  test("takes the moves, states and keys of the row and the supposition, and no other", () => {
    for (const scene of [key, fork]) {
      const read = balance.read(scene);
      const graph = stateGraph(balance, scene, "0");
      for (const node of graph.ok && read.ok ? graph.graph.nodes : []) {
        expect(stateValid(node.state), JSON.stringify(node.state)).toBe(true);
        for (const move of read.ok ? balance.moves(read.scene, node.state) : []) {
          expect(moveValid(move), JSON.stringify(move)).toBe(true);
        }
      }
    }
    expect(keyValid(3)).toBe(true);
    for (const move of [
      { order: { at: 4, thing: "drum" } },
      { order: { at: 1 } },
      { order: { at: 1, thing: "drum", by: 2 } },
      { suppose: { thing: "Car" } },
      { suppose: "car" },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    for (const state of [
      { chosen: null, order: { "4": "drum" } },
      { chosen: null, order: { "1": "Drum" } },
      { chosen: null, supposed: 1 },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
  });
});
