import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { pictures } from "../line/things.ts";
import { countJson, lay, tally } from "./counts.ts";
import { things as cards } from "./index.ts";
import { laid, type Move, type Scene, type State } from "./kind.ts";
import { cardsSchema, schemaId, version } from "./schema.ts";

const signs = [
  {
    id: "kind",
    label: "kind",
    values: ["apple", "carrot", "pear", "hen", "pig"].map((id) => ({ id, label: id })),
  },
  {
    id: "family",
    label: "family",
    values: ["fruit", "vegetable", "animal"].map((id) => ({ id, label: id })),
  },
];
const thing = (id: string, kind: string, family: string) => ({
  id,
  picture: kind,
  signs: { kind, family },
});
const baskets = [
  {
    id: "A",
    label: "A",
    holder: "basket",
    cards: [
      thing("a1", "apple", "fruit"),
      thing("c1", "carrot", "vegetable"),
      thing("a2", "apple", "fruit"),
    ],
  },
  { id: "B", label: "B", holder: "basket", cards: [thing("p1", "pear", "fruit")] },
];
const fruit = { sign: "family", is: "fruit" };

function read(input: unknown): Scene {
  const r = cards.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
}

const errorsOf = (input: unknown) => {
  const r = cards.read(input);
  return r.ok ? [] : r.errors;
};

function play(scene: Scene, moves: readonly Json[]): State {
  let state = cards.start(scene);
  moves.forEach((move, version) => {
    const played = cards.play(scene, state, move as Move, { version, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  });
  return state;
}

describe("things and counts", () => {
  test("reads a thing's picture, a group's holder and what an option names", () => {
    const scene = read({
      signs,
      groups: baskets,
      options: [
        { id: "n3", label: "3", number: 3 },
        { id: "b", label: "B", groups: ["B"] },
        { id: "none", label: "None", groups: [] },
        { id: "ap", label: "Apple", sign: "kind", values: ["apple"] },
        { id: "every", label: "every fruit", count: { by: "things", of: fruit } },
      ],
    });
    expect(scene.groups[0]?.holder).toBe("basket");
    expect(scene.groups[0]?.cards[0]?.picture).toBe("apple");
    expect(scene.options.map((o) => o.names)).toEqual([
      { number: 3 },
      { groups: ["B"] },
      { groups: [] },
      { sign: "kind", values: ["apple"] },
      null,
    ]);
    expect(scene.counters.map((c) => c.id)).toEqual(["every"]);
  });

  test("names what is wrong with a thing, an option and a goal of counts", () => {
    expect(
      errorsOf({
        signs,
        groups: [
          {
            id: "g",
            holder: "bag",
            cards: [{ ...thing("x", "pear", "fruit"), text: "x", picture: "Pear" }],
          },
        ],
      }),
    ).toEqual([
      { path: "/groups/0/holder", message: "a holder of the kind" },
      { path: "/groups/0/cards/0/picture", message: "a picture's name" },
      {
        path: "/groups/0/cards/0",
        message: 'at most one of the members "text", "picture", "tile" and "number"',
      },
    ]);
    expect(
      errorsOf({
        signs,
        groups: baskets,
        options: [
          { id: "o1", label: "x", sign: "kind" },
          { id: "o2", label: "x", sign: "wings", values: ["x"] },
          { id: "o3", label: "x", count: { by: "things", sign: "kind" } },
          { id: "o4", label: "x", count: { by: "all" } },
          { id: "o5", label: "x", number: -1 },
        ],
      }),
    ).toEqual([
      { path: "/options/0", message: 'the members "sign" and "values" together' },
      { path: "/options/1/sign", message: "a sign of the scene" },
      { path: "/options/2/count/sign", message: "no member of this name is allowed here" },
      { path: "/options/3/count/by", message: '"things" or "kinds"' },
      { path: "/options/4/number", message: "a whole number from 0 to 9999" },
    ]);
    const goal = (g: unknown) => errorsOf({ signs, groups: baskets, goal: g });
    expect(goal({ parts: "kind", each: {} })).toEqual([
      { path: "/goal/each", message: "a value at least" },
    ]);
    expect(goal({ parts: "kind", each: { apple: 11 } })).toEqual([
      { path: "/goal/each/apple", message: "a whole number from 1 to 10" },
    ]);
    expect(goal({ kinds: "wings" })).toEqual([
      { path: "/goal/kinds", message: "a sign of the scene" },
    ]);
    expect(goal({ count: fruit, of: fruit })).toEqual([
      { path: "/goal/of", message: "no member of this name is allowed here" },
    ]);
    expect(goal({ "group-holds": fruit })).toEqual([
      { path: "/goal", message: 'the member "number" is missing' },
    ]);
    expect(goal({ most: "kind", of: { sign: "kind", is: "plum" } })).toEqual([
      { path: "/goal/of/is", message: 'a value of the sign "kind"' },
    ]);
  });

  test("answers each goal of counts, its key and witness read off the scene", () => {
    const answer = (goal: Json, options: Json[] = []) => {
      const r = cards.read({
        signs,
        groups: baskets,
        ...(options.length > 0 ? { options } : {}),
        goal,
      });
      return r.ok ? r.scene.answer : r.errors;
    };
    expect(answer({ count: fruit })).toEqual({
      parts: ["a1", "a2", "p1"],
      value: 3,
      option: null,
      witness: { cards: ["a1", "a2", "p1"] },
    });
    expect(answer({ kinds: "kind", of: fruit })).toMatchObject({
      parts: ["a1", "p1"],
      value: 2,
      witness: { cards: ["a1", "p1"], values: ["apple", "pear"] },
    });
    expect(
      answer({ parts: "kind", each: { apple: 2, pear: 3 } }, [{ id: "n7", label: "7", number: 7 }]),
    ).toEqual({
      parts: ["a1", "a2", "p1"],
      value: 7,
      option: "n7",
      witness: { cards: ["a1", "a2", "p1"], each: [2, 2, 3], option: "n7" },
    });
    const kinds = [
      { id: "ap", label: "Apple", sign: "kind", values: ["apple"] },
      { id: "both", label: "Same", sign: "kind", values: ["carrot", "pear"] },
    ];
    expect(answer({ most: "kind" }, kinds)).toMatchObject({ parts: ["ap"], value: null });
    expect(answer({ fewest: "kind" }, kinds)).toMatchObject({
      parts: ["both"],
      witness: {
        values: [
          { value: "apple", count: 2 },
          { value: "carrot", count: 1 },
          { value: "pear", count: 1 },
        ],
      },
    });
    const groups = [
      { id: "a", label: "A", groups: ["A"] },
      { id: "b", label: "B", groups: ["B"] },
      { id: "none", label: "None", groups: [] },
    ];
    expect(answer({ "group-most": fruit }, groups)).toMatchObject({ parts: ["a"] });
    expect(answer({ "group-fewest": fruit }, groups)).toMatchObject({
      parts: ["b"],
      witness: {
        groups: [
          { group: "A", count: 2 },
          { group: "B", count: 1 },
        ],
      },
    });
    expect(answer({ "group-holds": fruit, number: 5 }, groups)).toMatchObject({ parts: ["none"] });
    expect(answer({ most: "kind", of: { sign: "kind", is: "pig" } }, kinds)).toEqual([
      { path: "/goal", message: "an option that names the answer" },
    ]);
  });

  test("lays a count by things or by kinds, and numbers the cards chosen in the scene's order", () => {
    const scene = read({
      signs,
      groups: baskets,
      options: [{ id: "k", label: "kinds", count: { by: "kinds", sign: "kind" } }],
    });
    expect(lay(scene, { by: "things", of: null }).numbered).toEqual(["a1", "c1", "a2", "p1"]);
    expect(lay(scene, { by: "kinds", sign: "kind", of: null })).toEqual({
      numbered: ["a1", "c1", "p1"],
      faded: ["a2"],
    });
    expect(countJson({ by: "kinds", sign: "kind", of: null })).toEqual({
      by: "kinds",
      sign: "kind",
    });
    expect(laid(scene, play(scene, [{ count: { by: "kinds", sign: "kind" } }])).faded).toEqual([
      "a2",
    ]);
    expect(laid(scene, cards.start(scene))).toEqual({ numbered: [], faded: [] });
    const taps = read({ signs, groups: baskets, choose: { many: true, number: true } });
    expect(laid(taps, play(taps, [{ choose: "p1" }, { choose: "a2" }, { choose: "a1" }]))).toEqual({
      numbered: ["a1", "a2", "p1"],
      faded: [],
    });
  });

  test("plays a count as a tap, a second tap taking it back, and refuses a count no option names", () => {
    const scene = read({
      signs,
      groups: baskets,
      options: [
        { id: "every", label: "every fruit", count: { by: "things", of: fruit } },
        { id: "k", label: "kinds", count: { by: "kinds", sign: "kind", of: fruit } },
        { id: "n2", label: "2", number: 2 },
      ],
      choose: { from: ["B"] },
      goal: { kinds: "kind", of: fruit },
    });
    expect(cards.moves(scene, cards.start(scene))).toEqual([
      { choose: "p1" },
      { choose: "n2" },
      { count: { by: "things", of: fruit } },
      { count: { by: "kinds", sign: "kind", of: fruit } },
    ]);
    const at = { version: 0, seed: "0" };
    const counted = play(scene, [
      { choose: "p1" },
      { count: { of: fruit, sign: "kind", by: "kinds" } },
    ]);
    expect(counted).toEqual({ chosen: ["p1"], counted: { by: "kinds", sign: "kind", of: fruit } });
    expect(cards.meets(scene, counted)).toBe(true);
    expect(cards.play(scene, counted, { choose: "p1" }, at)).toEqual({
      ok: true,
      state: { chosen: [], counted: { by: "kinds", sign: "kind", of: fruit } },
    });
    expect(
      play(scene, [{ count: { by: "things", of: fruit } }, { count: { by: "things", of: fruit } }]),
    ).toEqual({
      chosen: [],
    });
    expect(cards.play(scene, counted, { count: { by: "things" } }, at)).toEqual({
      ok: false,
      reason: "not-countable",
    });
    expect(cards.play(scene, counted, { count: "kinds" } as unknown as Move, at)).toEqual({
      ok: false,
      reason: "not-a-move",
    });
    expect(cards.play(scene, counted, { count: { by: 0.5 } } as unknown as Move, at)).toEqual({
      ok: false,
      reason: "not-countable",
    });
    // A count a state from outside the kind holds that no option names is no count laid.
    expect(
      cards.play(scene, { chosen: [], counted: { by: "nothing" } }, { choose: "p1" }, at),
    ).toEqual({
      ok: true,
      state: { chosen: ["p1"] },
    });
    expect(cards.meets(scene, { chosen: ["a1", "p1"] })).toBe(false);
  });

  test("meets a count by the cards chosen, a count laid or the option of its number", () => {
    const apples = { sign: "kind", is: "apple" };
    const options = [
      { id: "wrong", label: "pears", count: { by: "things", of: { sign: "kind", is: "pear" } } },
      { id: "n2", label: "2", number: 2 },
      { id: "n3", label: "3", number: 3 },
    ];
    const scene = read({
      signs,
      groups: baskets,
      options,
      choose: { many: true },
      goal: { count: apples },
    });
    expect(cards.meets(scene, { chosen: ["n2"] })).toBe(true);
    expect(cards.meets(scene, { chosen: ["a1", "a2"] })).toBe(true);
    expect(cards.meets(scene, { chosen: ["a1", "a2", "n2"] })).toBe(false);
    expect(cards.meets(scene, { chosen: ["a1", "a2"], counted: options[0]?.count as Json })).toBe(
      true,
    );
    const numbers = read({
      signs,
      groups: baskets,
      options: options.slice(1),
      choose: { from: [] },
      goal: { count: apples },
    });
    expect(numbers.choosable).toEqual(["n2", "n3"]);
    expect(play(numbers, [{ choose: "n2" }])).toEqual({ chosen: ["n2"] });
  });

  test("meets kinds only by a count laid, never by the cards a learner taps", () => {
    const kinds = { kinds: "kind" };
    const k = { id: "k", label: "kinds", count: { by: "kinds", sign: "kind" } };
    const scene = read({
      signs,
      groups: baskets,
      options: [k],
      choose: { many: true },
      goal: kinds,
    });
    expect(cards.meets(scene, { chosen: ["a1", "c1", "p1"] })).toBe(false);
    expect(cards.meets(scene, { chosen: [], counted: k.count })).toBe(true);
    expect(errorsOf({ signs, groups: baskets, choose: { many: true }, goal: kinds })).toEqual([
      { path: "/goal", message: "a goal whose answer is cards a tap chooses, at least one" },
    ]);
  });

  test("refuses a scene of taps whose count is none, which its start would meet", () => {
    const plums = { sign: "kind", is: "pig" };
    expect(
      errorsOf({
        signs,
        groups: baskets,
        options: [{ id: "x", label: "pigs", count: { by: "things", of: plums } }],
        goal: { count: plums },
      }),
    ).toEqual([{ path: "/goal", message: "a goal whose answer a tap chooses or a count lays" }]);
  });

  test("names no error of an option against signs or groups that did not read", () => {
    expect(
      errorsOf({
        signs: [{ ...signs[0], values: [] }],
        groups: baskets.slice(1),
        options: [{ id: "x", label: "x", sign: "kind", values: ["apple"] }],
      }).filter((e) => e.path.startsWith("/options")),
    ).toEqual([]);
    expect(
      errorsOf({ signs, groups: baskets, goal: { parts: "legs", each: { hen: "two" } } }),
    ).toEqual([
      { path: "/goal/parts", message: "a sign of the scene" },
      { path: "/goal/each/hen", message: "a whole number from 1 to 10" },
    ]);
  });

  test("chooses the options alone where a tap chooses from no group, and no option where options is false", () => {
    const only = read({
      signs,
      groups: baskets,
      options: [{ id: "u", label: "?" }],
      choose: { from: [] },
    });
    expect(only.choosable).toEqual(["u"]);
    const none = read({
      signs,
      groups: baskets,
      options: [{ id: "u", label: "?" }],
      choose: { options: false },
    });
    expect(none.choosable).toEqual(["a1", "c1", "a2", "p1"]);
  });

  test("proves a count of twenty things for the pen in one state", () => {
    const many = {
      signs,
      groups: [
        { id: "g", cards: Array.from({ length: 20 }, (_, i) => thing(`t${i}`, "hen", "animal")) },
      ],
      goal: { parts: "kind", each: { hen: 2 } },
    };
    const graph = stateGraph(cards, many, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(1);
    expect(proofJson(prove(cards, many, "0"))).toMatchObject({ key: 40, asks: "value" });
    const scene = read(many);
    const goal = scene.goal;
    if (goal === null || !("counts" in goal)) throw new Error("a goal of counts");
    expect(tally(scene, goal.counts, [])).toMatchObject({ value: 0, witness: { cards: [] } });
  });

  test("names in its vectors only pictures of the set the kinds share, which one drawing draws", {
    timeout: 60_000,
  }, () => {
    // The kind holds no picture to the set, so a name the set lacks would draw nothing: the topic's
    // tasks and the lesson's scenes are held to it here instead.
    const folder = new URL("./vectors/", import.meta.url);
    const named = new Set<string>();
    const walk = (value: unknown): void => {
      if (Array.isArray(value)) value.forEach(walk);
      else if (typeof value === "object" && value !== null) {
        const picture = (value as { picture?: unknown }).picture;
        if (typeof picture === "string") named.add(picture);
        Object.values(value).forEach(walk);
      }
    };
    for (const file of readdirSync(folder).filter((name) => name.endsWith(".json")))
      walk(JSON.parse(readFileSync(new URL(file, folder), "utf8")));
    expect(named.size).toBeGreaterThan(40);
    expect([...named].filter((name) => !(pictures as readonly string[]).includes(name))).toEqual(
      [],
    );
  });
});

describe("the schema of things and counts", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(cardsSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const base = { signs, groups: baskets };
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["things in holders", base, true, true],
    [
      "options that name and count, taps that number",
      {
        ...base,
        options: [
          { id: "n3", label: "3", number: 3 },
          { id: "b", label: "B", groups: [] },
          { id: "ap", label: "Apple", sign: "kind", values: ["apple"] },
        ],
        choose: { many: true, number: true, options: false, from: [] },
      },
      true,
      true,
    ],
    ["a goal of parts", { ...base, goal: { parts: "kind", each: { apple: 2 } } }, true, true],
    ["a goal of kinds of fruit", { ...base, goal: { kinds: "kind", of: fruit } }, true, true],
    ["a goal of parts with no each", { ...base, goal: { parts: "kind" } }, false, false],
    ["each beside a count", { ...base, goal: { count: fruit, each: { apple: 2 } } }, false, false],
    ["a goal of a group with no number", { ...base, goal: { "group-holds": fruit } }, false, false],
    ["of beside a count", { ...base, goal: { count: fruit, of: fruit } }, false, false],
    [
      "an option of a number and groups",
      { ...base, options: [{ id: "x", label: "x", number: 1, groups: [] }] },
      false,
      false,
    ],
    [
      "an option of values with no sign",
      { ...base, options: [{ id: "x", label: "x", values: ["apple"] }] },
      false,
      false,
    ],
    [
      "a count by kinds with no sign",
      { ...base, options: [{ id: "x", label: "x", count: { by: "kinds" } }] },
      false,
      false,
    ],
    [
      "a count by things with a sign",
      { ...base, options: [{ id: "x", label: "x", count: { by: "things", sign: "kind" } }] },
      false,
      false,
    ],
    [
      "a thing with a text",
      { signs, groups: [{ id: "g", cards: [{ ...thing("x", "pear", "fruit"), text: "x" }] }] },
      false,
      false,
    ],
    [
      "a holder the kind lacks",
      { signs, groups: [{ ...baskets[1], holder: "bag" }] },
      false,
      false,
    ],
    [
      "taps that number where an option counts",
      {
        ...base,
        options: [{ id: "x", label: "x", count: { by: "things" } }],
        choose: { many: true, number: true },
      },
      true,
      false,
    ],
  ];

  test.each(samples)("takes %s as the kind reads it", (_name, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(cards.read(scene).ok).toBe(kind);
  });

  test("takes a count's moves and states", () => {
    const scene = read({
      ...base,
      options: [{ id: "k", label: "k", count: { by: "kinds", sign: "kind" } }],
    });
    const state = play(scene, [{ count: { by: "kinds", sign: "kind" } }]);
    expect(stateValid(state)).toBe(true);
    for (const move of cards.moves(scene, state)) expect(moveValid(move)).toBe(true);
    expect(moveValid({ choose: "a1", count: { by: "things" } })).toBe(false);
    expect(stateValid({ chosen: [], counted: { by: "kinds" } })).toBe(false);
  });
});
