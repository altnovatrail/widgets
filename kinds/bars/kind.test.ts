import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import handles from "./bars.handles.json" with { type: "json" };
import { bars, limit, workLimit } from "./index.ts";
import { chosenOf, type Move, type Scene, type State } from "./kind.ts";
import { maxItems, maxOptions, maxParts, thingPart } from "./scene.ts";
import { barsSchema, schemaId, version } from "./schema.ts";

const read = (input: unknown): Scene => {
  const r = bars.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = bars.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = bars.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const refusal = (scene: Scene, state: State, move: unknown) => {
  const played = bars.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};

const legs = (picture: string, parts: number, part = "leg") => ({ picture, parts, part });
const opts = (...ids: string[]) => ids.map((id) => ({ id, label: id }));

// A dog in the yard and two hens beside it, three hens in the pen, the hens' legs in the pen asked.
const farm = {
  bars: {
    things: { dog: legs("dog", 4), hen: legs("hen", 2) },
    groups: [
      { id: "yard", holder: "yard", label: "Yard", items: { dog: 1, hen: 2 } },
      { id: "pen", holder: "pen", items: { hen: 3 } },
    ],
    options: opts("3", "6", "10"),
  },
  goal: { parts: { of: "hen", in: "pen" } },
};

// The farm with the goal given and no options.
const asking = (goal: unknown) => ({
  bars: without(farm.bars, "options"),
  goal,
});

const without = (value: object, member: string): object =>
  Object.fromEntries(Object.entries(value).filter(([name]) => name !== member));

describe("the reading", () => {
  test("gives the things, the groups in their order, the options and the goal, with its answer", () => {
    const scene = read(farm);
    expect(scene.things.get("dog")).toEqual({ picture: "dog", parts: 4, part: "leg" });
    expect(scene.groups).toEqual([
      {
        id: "yard",
        holder: "yard",
        label: "Yard",
        items: [
          ["dog", 1],
          ["hen", 2],
        ],
      },
      { id: "pen", holder: "pen", label: null, items: [["hen", 3]] },
    ]);
    expect(scene.options).toEqual(opts("3", "6", "10"));
    expect(scene.goal).toEqual({ asks: "parts", selection: { of: "hen", in: "pen" } });
    expect(scene.answer).toBe(6);
    expect(scene.answering).toBe("6");
  });

  test("reads a thing with no strip, an empty group and a scene with neither options nor goal", () => {
    const scene = read({
      bars: {
        things: { cupcake: { picture: "cupcake" } },
        groups: [
          { id: "plate", holder: "plate", items: { cupcake: 4 } },
          { id: "box", items: {} },
        ],
      },
      operations: {},
    });
    expect(scene.things.get("cupcake")).toEqual({ picture: "cupcake", parts: null, part: null });
    expect(scene.groups[1]?.items).toEqual([]);
    expect(scene.options).toBeNull();
    expect(scene.goal).toBeNull();
    expect(scene.answer).toBeNull();
  });

  test("stands a group's kinds by their IDs, whatever order the scene writes them in", () => {
    const scene = read({
      bars: { ...farm.bars, groups: [{ id: "yard", items: { hen: 2, dog: 1 } }] },
    });
    expect(scene.groups[0]?.items).toEqual([
      ["dog", 1],
      ["hen", 2],
    ]);
  });

  test("names a thing by its group and its place from 1", () => {
    expect(thingPart("yard", 3)).toBe("yard-3");
  });

  test("refuses what the schema says, at its place", () => {
    expect(errorsOf([])).toEqual([{ path: "", message: "an object" }]);
    expect(errorsOf({})).toEqual([{ path: "", message: 'the member "bars" is missing' }]);
    expect(errorsOf({ ...farm, more: 1 })).toEqual([
      { path: "/more", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ bars: { things: {} } })).toEqual([
      { path: "/bars", message: 'the member "groups" is missing' },
    ]);
    expect(errorsOf({ bars: { ...farm.bars, things: {} } })).toEqual([
      { path: "/bars/things", message: "1 to 8 things" },
    ]);
    expect(errorsOf({ bars: { ...farm.bars, things: [] } })).toEqual([
      { path: "/bars/things", message: "an object" },
    ]);
    const nine = Object.fromEntries(
      ["a", "b", "c", "d", "e", "f", "g", "h", "i"].map((id) => [id, { picture: "hen" }]),
    );
    expect(errorsOf({ bars: { ...farm.bars, things: { ...nine, ...farm.bars.things } } })).toEqual([
      { path: "/bars/things", message: "1 to 8 things" },
    ]);
    const thing = (look: object) =>
      errorsOf({ bars: { ...farm.bars, things: { ...farm.bars.things, dog: look } } });
    expect(thing({ picture: "dog", parts: 0, part: "leg" })).toEqual([
      { path: "/bars/things/dog/parts", message: "a whole number from 1 to 4" },
    ]);
    expect(thing({ picture: "dog", parts: 4, part: "paw" })).toEqual([
      { path: "/bars/things/dog/part", message: "one of leg, wheel, ear" },
    ]);
    expect(thing({ picture: "dog", part: "leg" })).toEqual([
      { path: "/bars/things/dog", message: 'the member "parts" is missing' },
    ]);
    expect(thing({ picture: "dog", parts: 4, part: "leg", name: "Rex" })).toEqual([
      { path: "/bars/things/dog/name", message: "no member of this name is allowed here" },
    ]);
    expect(thing({ parts: 4, part: "leg" })).toEqual([
      { path: "/bars/things/dog", message: 'the member "picture" is missing' },
    ]);
    const group = (members: object) =>
      errorsOf({ bars: { ...farm.bars, groups: [{ id: "yard", items: { dog: 1 }, ...members }] } });
    expect(group({ id: "Yard" })).toHaveLength(1);
    expect(group({ id: "big-yard" })).toHaveLength(1);
    expect(group({ id: "option" })).toHaveLength(1);
    expect(group({ id: 5 })).toHaveLength(1);
    expect(group({ id: "y".repeat(13) })).toHaveLength(1);
    expect(group({ label: "x".repeat(25) })).toEqual([
      { path: "/bars/groups/0/label", message: "a text of 1 to 24 characters" },
    ]);
    // A label's length is in characters: 24 of two code units each are 24.
    expect(group({ label: "🐔".repeat(24) })).toEqual([]);
    expect(group({ label: 5 })).toHaveLength(1);
    expect(group({ items: { dog: 21 } })).toEqual([
      { path: "/bars/groups/0/items/dog", message: "a whole number from 1 to 20" },
    ]);
    expect(group({ items: ["dog"] })).toEqual([
      { path: "/bars/groups/0/items", message: "an object" },
    ]);
    expect(errorsOf({ bars: { ...farm.bars, groups: [] } })).toEqual([
      { path: "/bars/groups", message: "an array of 1 to 4 items" },
    ]);
    expect(errorsOf({ bars: { ...farm.bars, groups: [5] } })).toEqual([
      { path: "/bars/groups/0", message: "an object" },
    ]);
    const options = (value: unknown) =>
      errorsOf({ ...farm, bars: { ...farm.bars, options: value } });
    expect(options(opts("1", "2", "3", "4", "5", "6", "7"))).toEqual([
      { path: "/bars/options", message: "an array of 2 to 6 items" },
    ]);
    expect(options([{ id: "6", label: "" }, ...opts("3")])).toEqual([
      { path: "/bars/options/0/label", message: "a text of 1 to 24 characters" },
    ]);
    expect(options([{ id: "Six", label: "6" }, ...opts("6")])).toEqual([
      { path: "/bars/options/0/id", message: "an option's ID in kebab-case of 1 to 12 characters" },
    ]);
    expect(options([{ id: "6" }, ...opts("3")])).toEqual([
      { path: "/bars/options/0", message: 'the member "label" is missing' },
    ]);
    expect(errorsOf({ ...farm, operations: { add: {} } })).toEqual([
      { path: "/operations/add", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ ...farm, operations: [] })).toEqual([
      { path: "/operations", message: "an object" },
    ]);
    expect(errorsOf({ ...farm, goal: "parts" })).toEqual([{ path: "/goal", message: "an object" }]);
    expect(errorsOf({ ...farm, goal: {} })).toEqual([
      { path: "/goal", message: "one goal, of parts, most-parts" },
    ]);
    expect(errorsOf({ ...farm, goal: { parts: { at: "pen" } } })).toEqual([
      { path: "/goal/parts/at", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ ...farm, goal: { parts: { of: 1, in: "barn" } } })).toEqual([
      { path: "/goal/parts/of", message: "a thing of the scene" },
      { path: "/goal/parts/in", message: "a group of the scene" },
    ]);
    expect(errorsOf({ ...farm, goal: { parts: { of: null, in: null } } })).toEqual([
      { path: "/goal/parts/of", message: "a thing of the scene" },
      { path: "/goal/parts/in", message: "a group of the scene" },
    ]);
    expect(errorsOf({ ...farm, goal: { "most-parts": { of: "hen" } } })).toEqual([
      { path: "/goal/most-parts/of", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ ...farm, goal: { reach: { thing: "hen", to: "pen" } } })).toEqual([
      { path: "/goal/reach", message: "no member of this name is allowed here" },
      { path: "/goal", message: "one goal, of parts, most-parts" },
    ]);
  });
});

describe("the moves", () => {
  test("choose an option, move the choice, and let it go by a second tap", () => {
    const scene = read(farm);
    const start = bars.start(scene);
    expect(start).toEqual({ chosen: null });
    expect(play(scene, start, { choose: "3" })).toEqual({ chosen: "3" });
    expect(play(scene, start, { choose: "3" }, { choose: "6" })).toEqual({ chosen: "6" });
    expect(play(scene, start, { choose: "3" }, { choose: "3" })).toEqual({ chosen: null });
  });

  test("refuse what is no move and an option the scene does not lay", () => {
    const scene = read(farm);
    const start = bars.start(scene);
    expect(refusal(scene, start, { choose: "7" })).toBe("no-option");
    expect(refusal(scene, start, { choose: "pen" })).toBe("no-option");
    for (const move of [{ choose: 6 }, { choose: "6", more: 1 }, {}, null, "6", ["6"]]) {
      expect(refusal(scene, start, move), JSON.stringify(move)).toBe("not-a-move");
    }
  });

  test("on a scene with no options: an empty state, no move to try, every tap refused", () => {
    const scene = read(asking({ parts: {} }));
    expect(bars.start(scene)).toEqual({});
    expect(bars.moves(scene, {})).toEqual([]);
    expect(refusal(scene, {}, { choose: "6" })).toBe("op-not-in-scene");
  });

  test("count as no choice what a state from outside holds that is no option", () => {
    const scene = read(farm);
    expect(chosenOf(scene, { chosen: "7" })).toBeNull();
    expect(chosenOf(scene, { chosen: 6 } as unknown as State)).toBeNull();
    expect(chosenOf(scene, null as unknown as State)).toBeNull();
    expect(chosenOf(scene, { chosen: "10" })).toBe("10");
  });

  test("are each option, in the scene's order", () => {
    const scene = read(farm);
    expect(bars.moves(scene, bars.start(scene))).toEqual([
      { choose: "3" },
      { choose: "6" },
      { choose: "10" },
    ]);
  });
});

describe("the goal", () => {
  const keyOf = (goal: unknown) => proofJson(prove(bars, asking(goal), "0"));

  test("is met where the option chosen is the answer", () => {
    const scene = read(farm);
    expect(bars.hasGoal(scene)).toBe(true);
    expect(bars.meets(scene, { chosen: "6" })).toBe(true);
    expect(bars.meets(scene, { chosen: "3" })).toBe(false);
    expect(bars.meets(scene, { chosen: null })).toBe(false);
    expect(proofJson(prove(bars, farm, "0"))).toMatchObject({ key: 6, asks: "value" });
  });

  test("parts counts the things a selection takes, each by its part, in the order they stand", () => {
    expect(keyOf({ parts: {} })).toEqual({
      key: 14,
      asks: "value",
      witness: {
        things: ["yard-1", "yard-2", "yard-3", "pen-1", "pen-2", "pen-3"],
        each: [4, 2, 2, 2, 2, 2],
      },
    });
    expect(keyOf({ parts: { of: "hen" } })).toMatchObject({
      key: 10,
      witness: { things: ["yard-2", "yard-3", "pen-1", "pen-2", "pen-3"] },
    });
    expect(keyOf({ parts: { in: "yard" } })).toMatchObject({
      key: 8,
      witness: { things: ["yard-1", "yard-2", "yard-3"] },
    });
    expect(keyOf({ parts: { of: "dog", in: "pen" } })).toEqual({
      undecided: "invalid",
      errors: [{ path: "/goal/parts", message: "a selection that takes a thing" }],
    });
  });

  test("most-parts gives the group whose things have the most, by its part", () => {
    expect(keyOf({ "most-parts": {} })).toEqual({
      key: ["yard"],
      asks: "parts",
      witness: { groups: ["yard", "pen"], parts: [8, 6] },
    });
    const scene = read({
      ...farm,
      bars: {
        ...farm.bars,
        options: [
          { id: "pen", label: "Pen" },
          { id: "yard", label: "Yard" },
        ],
      },
      goal: { "most-parts": {} },
    });
    expect(scene.answering).toBe("yard");
    expect(bars.meets(scene, { chosen: "yard" })).toBe(true);
    expect(bars.meets(scene, { chosen: "pen" })).toBe(false);
  });

  test("most-parts refuses a thing with no parts", () => {
    const bare = {
      bars: {
        things: { hen: legs("hen", 2), egg: { picture: "egg" } },
        groups: [
          { id: "a", items: { hen: 1 } },
          { id: "b", items: { egg: 3 } },
        ],
      },
      goal: { "most-parts": {} },
    };
    expect(errorsOf(bare)).toEqual([
      { path: "/goal/most-parts", message: "things that each have parts" },
    ]);
  });

  test("none: nothing to prove, and no state meets it", () => {
    const scene = read(without(farm, "goal"));
    expect(bars.hasGoal(scene)).toBe(false);
    expect(bars.meets(scene, { chosen: "6" })).toBe(false);
    expect(proofJson(prove(bars, without(farm, "goal"), "0"))).toEqual({ undecided: "no-goal" });
    expect(bars.asks?.(scene)).toEqual({ key: "fewest" });
  });
});

describe("the tasks of the topic", () => {
  // The key of each task's answer slot in the module, as its option is written.
  const tasks: Readonly<Record<string, string>> = {
    "legs-and-ears-bikes-at-gate": "8",
    "legs-and-ears-cows-in-field": "12",
    "legs-and-ears-rabbit-ears": "10",
    "legs-and-ears-ducks-and-cats-path": "16",
    "legs-and-ears-wheels-at-car-park": "14",
    "legs-and-ears-farm-four-friends": "Siti",
    "legs-and-ears-group-most-legs": "Joss",
  };

  test.each(Object.entries(tasks))("%s proves the task's key, %s", (task, key) => {
    const file = new URL(`./vectors/${task}.json`, import.meta.url);
    const vector = JSON.parse(readFileSync(file, "utf8")) as { scene: unknown; proof: Json };
    const proof = proofJson(prove(bars, vector.scene, "0"));
    expect(proof).toEqual(vector.proof);
    const proved = (proof as { readonly key?: unknown }).key as number | readonly string[];
    // A number is written in figures; a group is the label its statement names it by.
    const scene = read(vector.scene);
    const written =
      typeof proved === "number"
        ? String(proved)
        : scene.groups.find((group) => group.id === proved[0])?.label;
    expect(written).toBe(key);
  });

  test("every vector named by a task is of this table", () => {
    const files = readdirSync(new URL("./vectors/", import.meta.url))
      .filter((file) => file.startsWith("legs-and-ears-"))
      .map((file) => file.replace(/\.json$/, ""));
    expect(new Set(files)).toEqual(new Set(Object.keys(tasks)));
  });
});

describe("the limits", () => {
  test("hold the most things and options a scene lays: a state for each option and one for none", () => {
    const scene = {
      bars: {
        things: { cow: legs("cow", maxParts), hen: legs("hen", 2) },
        groups: [
          { id: "a", items: { cow: 10, hen: 5 } },
          { id: "b", items: { hen: maxItems - 15 } },
        ],
        options: opts("50", "60", "70", "80", "40", "30").slice(0, maxOptions),
      },
      goal: { parts: {} },
    };
    const graph = stateGraph(bars, scene, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(maxOptions + 1);
    expect(maxOptions + 1).toBeLessThan(limit);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 100);
    expect(proofJson(prove(bars, scene, "0"))).toMatchObject({ key: 60 });
  });
});

describe("the schema", () => {
  test("is the file kinds/bars/bars.schema.json", async () => {
    const text = `${JSON.stringify(barsSchema(), null, 2)}\n`;
    await expect(text).toMatchFileSnapshot("./bars.schema.json");
  });

  test("names its version in its $id and keeps the conventions of the format's schemas", () => {
    expect(barsSchema().$id).toBe(schemaId(version));
    expect(conventions(barsSchema())).toEqual([]);
  });

  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(barsSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  const things = (look: object) => ({
    ...farm,
    bars: { ...farm.bars, things: { ...farm.bars.things, dog: look } },
  });
  const group = (members: object) => ({
    ...farm,
    bars: { ...farm.bars, groups: [{ ...farm.bars.groups[0], ...members }, farm.bars.groups[1]] },
  });
  const options = (value: unknown) => ({ ...farm, bars: { ...farm.bars, options: value } });

  // A scene, whether the schema takes it, and whether the kind reads it. The kind refuses some
  // that the schema takes — a group of a thing the scene lacks, a tie —, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the farm", farm, true, true],
    ["no options", asking({ parts: {} }), true, true],
    ["no goal", without(farm, "goal"), true, true],
    ["no operation", { ...farm, operations: {} }, true, true],
    ["most-parts", asking({ "most-parts": {} }), true, true],
    ["a thing with no strip", things({ picture: "cupcake" }), true, true],
    ["a wheel", things({ picture: "car", parts: 4, part: "wheel" }), true, true],
    ["an empty group", group({ items: {} }), true, true],
    [
      "a group with no holder",
      {
        ...farm,
        bars: {
          ...farm.bars,
          groups: [without(farm.bars.groups[0] as object, "holder"), farm.bars.groups[1]],
        },
      },
      true,
      true,
    ],
    ["a fence", group({ holder: "fence" }), true, true],
    ["a group's ID of digits after a letter", group({ id: "g12" }), true, true],
    ["no bars", {}, false, false],
    ["a member more", { ...farm, more: 1 }, false, false],
    ["no things", { bars: without(farm.bars, "things") }, false, false],
    ["no groups", { bars: without(farm.bars, "groups") }, false, false],
    ["no thing", { bars: { ...farm.bars, things: {} } }, false, false],
    [
      "a thing's ID with a capital",
      { ...farm, bars: { ...farm.bars, things: { Dog: { picture: "dog" } } } },
      false,
      false,
    ],
    ["a picture of no set", things({ picture: "spider" }), false, false],
    ["parts of 5", things({ picture: "dog", parts: 5, part: "leg" }), false, false],
    ["parts with no part", things({ picture: "dog", parts: 4 }), false, false],
    ["a part with no parts", things({ picture: "dog", part: "leg" }), false, false],
    ["a part of no kind", things({ picture: "dog", parts: 4, part: "paw" }), false, false],
    ["no group", { bars: { ...farm.bars, groups: [] } }, false, false],
    ["a group's ID with a hyphen", group({ id: "big-yard" }), false, false],
    ["a group's ID of a part's word", group({ id: "whole" }), false, false],
    ["a holder of no kind", group({ holder: "barn" }), false, false],
    ["an empty label", group({ label: "" }), false, false],
    ["a group of three kinds", group({ items: { dog: 1, hen: 1, cat: 1 } }), false, false],
    ["a count of 0", group({ items: { dog: 0 } }), false, false],
    ["a count of 21", group({ items: { dog: 21 } }), false, false],
    ["a group's member more", group({ size: 2 }), false, false],
    ["one option", options(opts("6")), false, false],
    ["seven options", options(opts("1", "2", "3", "4", "5", "6", "7")), false, false],
    ["an option with no label", options([{ id: "6" }, ...opts("3")]), false, false],
    [
      "an option's ID with a capital",
      options([{ id: "Six", label: "6" }, ...opts("6")]),
      false,
      false,
    ],
    ["an operation", { ...farm, operations: { add: {} } }, false, false],
    ["a goal of nothing", { ...farm, goal: {} }, false, false],
    ["two goals", { ...farm, goal: { parts: {}, "most-parts": {} } }, false, false],
    ["a goal of another name", { ...farm, goal: { reach: {} } }, false, false],
    ["a selection's member more", { ...farm, goal: { parts: { at: "pen" } } }, false, false],
    ["a selection of null", { ...farm, goal: { parts: { of: null } } }, false, false],
    ["most-parts of a kind", { ...farm, goal: { "most-parts": { of: "hen" } } }, false, false],
    ["a group of a thing the scene lacks", group({ items: { cat: 1 } }), true, false],
    [
      "two groups of one ID",
      { ...farm, bars: { ...farm.bars, groups: [farm.bars.groups[0], farm.bars.groups[0]] } },
      true,
      false,
    ],
    ["21 things in all", group({ items: { dog: 18 } }), true, false],
    ["two options of one ID", options(opts("6", "6")), true, false],
    ["a goal of a thing the scene lacks", { ...farm, goal: { parts: { of: "cat" } } }, true, false],
    [
      "a goal of a group the scene lacks",
      { ...farm, goal: { parts: { in: "barn" } } },
      true,
      false,
    ],
    ["options none of which is the answer", options(opts("3", "10")), true, false],
    [
      "most-parts with a tie",
      {
        bars: {
          ...without(farm.bars, "options"),
          groups: [
            { id: "a", items: { hen: 3 } },
            { id: "b", items: { hen: 3 } },
          ],
        },
        goal: { "most-parts": {} },
      },
      true,
      false,
    ],
  ];

  test.each(samples)("%s", (_, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(bars.read(scene).ok).toBe(kind);
  });

  test("takes the moves, states and keys of the kind, and no other", () => {
    for (const move of [{ choose: "6" }, { choose: "mina-joss" }, { choose: "siti" }]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(true);
    }
    for (const move of [
      { choose: "Six" },
      { choose: 6 },
      { choose: null },
      { choose: "6", more: 1 },
      {},
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    for (const state of [{}, { chosen: null }, { chosen: "6" }]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(true);
    }
    for (const state of [
      { chosen: 6 },
      { chosen: "Six" },
      { chosen: ["6"] },
      { chosen: null, more: 1 },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
    for (const k of [1, 14, 80, ["yard"], ["joss"]] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(true);
    }
    for (const k of [
      0,
      81,
      2.5,
      ["yard", "pen"],
      ["big-yard"],
      ["y".repeat(13)],
      [],
      "14",
      "unreachable",
    ] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(false);
    }
  });
});

test("the handles file is the shell's handles, as they are, until the kind's drawing adds its own", () => {
  expect(handles).toEqual(shell);
});
