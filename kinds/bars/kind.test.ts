import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import handles from "./bars.handles.json" with { type: "json" };
import { countsOf, standing } from "./counts.ts";
import { things as bars, bars as bothModes, limit, workLimit } from "./index.ts";
import { chosenOf, type Move, type Scene, type State } from "./kind.ts";
import { maxOptions, maxParts, thingPart } from "./scene.ts";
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
    expect(scene.things.get("dog")).toEqual({
      picture: "dog",
      parts: 4,
      part: "leg",
      packs: false,
    });
    expect(scene.groups).toEqual([
      {
        id: "yard",
        holder: "yard",
        label: "Yard",
        items: [
          ["dog", 1],
          ["hen", 2],
        ],
        room: 3,
        copies: 1,
        heads: null,
        span: null,
        line: null,
      },
      {
        id: "pen",
        holder: "pen",
        label: null,
        items: [["hen", 3]],
        room: 3,
        copies: 1,
        heads: null,
        span: null,
        line: null,
      },
    ]);
    expect(scene.whole).toBeNull();
    expect(scene.fill).toBe(false);
    expect(scene.adds).toEqual([]);
    expect(scene.rows).toBeNull();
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
    expect(scene.things.get("cupcake")).toEqual({
      picture: "cupcake",
      parts: null,
      part: null,
      packs: false,
    });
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
      { path: "/bars/things", message: "1 to 12 things" },
    ]);
    expect(errorsOf({ bars: { ...farm.bars, things: [] } })).toEqual([
      { path: "/bars/things", message: "an object" },
    ]);
    const eleven = Object.fromEntries([..."abcdefghijk"].map((id) => [id, { picture: "hen" }]));
    expect(
      errorsOf({ bars: { ...farm.bars, things: { ...eleven, ...farm.bars.things } } }),
    ).toEqual([{ path: "/bars/things", message: "1 to 12 things" }]);
    const thing = (look: object) =>
      errorsOf({ bars: { ...farm.bars, things: { ...farm.bars.things, dog: look } } });
    expect(thing({ picture: "dog", parts: 0, part: "leg" })).toEqual([
      { path: "/bars/things/dog/parts", message: "a whole number from 1 to 6" },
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
    expect(group({ items: { dog: 101 } })).toEqual([
      { path: "/bars/groups/0/items/dog", message: "a whole number from 1 to 100" },
    ]);
    expect(group({ items: { dog: 25 } })).toEqual([
      {
        path: "/bars/groups/0/items",
        message: "at most 24 things a group lays, a pack of ten as one",
      },
    ]);
    expect(group({ items: ["dog"] })).toEqual([
      { path: "/bars/groups/0/items", message: "an object" },
    ]);
    expect(errorsOf({ bars: { ...farm.bars, groups: [] } })).toEqual([
      { path: "/bars/groups", message: "an array of 1 to 6 items" },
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
      { path: "/operations/add", message: "an array of 1 to 2 items" },
    ]);
    expect(errorsOf({ ...farm, operations: { grow: {} } })).toEqual([
      { path: "/operations/grow", message: "a group of heads to grow" },
    ]);
    expect(errorsOf({ ...farm, operations: [] })).toEqual([
      { path: "/operations", message: "an object" },
    ]);
    expect(errorsOf({ ...farm, goal: "parts" })).toEqual([{ path: "/goal", message: "an object" }]);
    expect(errorsOf({ ...farm, goal: {} })).toEqual([
      {
        path: "/goal",
        message:
          "one goal, of parts, most-parts, reach, heads, difference, most, fewest, same, paired, even-out, to-reach, total, in-each, groups, age, age-gap, sum-of-ages, years-until, years-ago",
      },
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
    expect(errorsOf({ ...farm, goal: { count: {} } })).toEqual([
      { path: "/goal/count", message: "no member of this name is allowed here" },
      {
        path: "/goal",
        message:
          "one goal, of parts, most-parts, reach, heads, difference, most, fewest, same, paired, even-out, to-reach, total, in-each, groups, age, age-gap, sum-of-ages, years-until, years-ago",
      },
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

// The key of the lesson: a dog in the yard, ducks behind the fence, 14 socks; ducks may join.
const key = {
  bars: {
    things: { dog: legs("dog", 4), duck: legs("duck", 2) },
    groups: [
      { id: "yard", holder: "yard", items: { dog: 1 } },
      { id: "fence", holder: "fence", items: {}, room: 8 },
    ],
    whole: 14,
    fill: true,
  },
  operations: { add: [{ to: "fence", thing: "duck" }] },
  goal: { reach: { thing: "duck", to: "fence" } },
};

const withBars = (members: object) => ({ ...key, bars: { ...key.bars, ...members } });

describe("the bar of the whole, add and reach", () => {
  test("reads the bar, its filling, a group's room and the pairs to add", () => {
    const scene = read(key);
    expect(scene.whole).toBe(14);
    expect(scene.fill).toBe(true);
    expect(scene.groups.map((group) => group.room)).toEqual([1, 8]);
    expect(scene.adds).toEqual([{ to: "fence", thing: "duck", most: null }]);
    expect(scene.goal).toEqual({ asks: "reach", thing: "duck", to: "fence" });
  });

  test("refuses a bar, a room, a pair or a goal of reach out of their forms", () => {
    expect(errorsOf(withBars({ whole: 101 }))).toEqual([
      { path: "/bars/whole", message: "a whole number from 1 to 100" },
    ]);
    expect(errorsOf(withBars({ fill: "yes" }))).toEqual([
      { path: "/bars/fill", message: "true or false" },
    ]);
    expect(errorsOf({ ...key, bars: without(key.bars, "whole") })).toEqual([
      { path: "/bars/fill", message: "a bar of the whole to fill" },
    ]);
    const fence = (members: object) =>
      withBars({ groups: [key.bars.groups[0], { id: "fence", items: { duck: 2 }, ...members }] });
    expect(errorsOf(fence({ room: 1 }))).toEqual([
      { path: "/bars/groups/1/room", message: "a whole number from 2 to 24" },
    ]);
    expect(errorsOf(fence({ room: 25 }))).toHaveLength(1);
    const adds = (value: unknown) => errorsOf({ ...key, operations: { add: value } });
    expect(adds([{ to: "barn", thing: "cat" }])).toEqual([
      { path: "/operations/add/0/to", message: "a group of the scene" },
      { path: "/operations/add/0/thing", message: "a thing of the scene" },
    ]);
    expect(adds([{ to: 1, thing: null }])).toHaveLength(2);
    expect(adds([{ to: "fence" }])).toEqual([
      { path: "/operations/add/0", message: 'the member "thing" is missing' },
    ]);
    expect(adds([key.operations.add[0], key.operations.add[0]])).toEqual([
      { path: "/operations/add/1", message: "a pair of a group and a thing of its own" },
    ]);
    expect(
      adds([...key.operations.add, { to: "fence", thing: "dog" }, { to: "yard", thing: "duck" }]),
    ).toEqual([{ path: "/operations/add", message: "an array of 1 to 2 items" }]);
    const three = {
      ...key,
      bars: { ...key.bars, things: { ...key.bars.things, hen: legs("hen", 2) } },
      operations: {
        add: [
          { to: "yard", thing: "duck" },
          { to: "yard", thing: "hen" },
        ],
      },
    };
    expect(errorsOf(three)).toEqual([
      {
        path: "/operations/add",
        message: "at most 2 kinds of things in a group, those added among them",
      },
    ]);
    const reach = (value: unknown) => errorsOf({ ...key, goal: { reach: value } });
    expect(reach({ thing: "cat", to: "barn" })).toEqual([
      { path: "/goal/reach/thing", message: "a thing of the scene" },
      { path: "/goal/reach/to", message: "a group of the scene" },
    ]);
    expect(reach({ thing: "duck" })).toEqual([
      { path: "/goal/reach", message: 'the member "to" is missing' },
    ]);
  });

  test("puts things into a group, one or several, and keeps the choice", () => {
    const scene = read(withBars({ options: opts("5", "7") }));
    const start = bars.start(scene);
    expect(start).toEqual({ counts: { yard: { dog: 1 }, fence: { duck: 0 } }, chosen: null });
    const add = (count: number): Move => ({ add: { to: "fence", thing: "duck", count } });
    expect(play(scene, start, { choose: "7" }, add(2))).toEqual({
      counts: { yard: { dog: 1 }, fence: { duck: 2 } },
      chosen: "7",
    });
    expect(bars.moves(scene, start)).toEqual([add(1), { choose: "5" }, { choose: "7" }]);
    // A group lays 24 things at most, though the panel holds 100 in all.
    expect(refusal(scene, start, add(25))).toBe("too-many");
    expect(play(scene, start, add(24))).toEqual({
      counts: { yard: { dog: 1 }, fence: { duck: 24 } },
      chosen: null,
    });
    expect(refusal(scene, start, { add: { to: "yard", thing: "duck", count: 1 } })).toBe(
      "not-in-scene",
    );
    for (const move of [
      add(0),
      add(101),
      add(1.5),
      { add: { to: "fence", thing: "duck" } },
      { add: { to: "fence", thing: 1, count: 1 } },
      { add: null },
      { add: {}, choose: "5" },
    ]) {
      expect(refusal(scene, start, move), JSON.stringify(move)).toBe("not-a-move");
    }
    const plain = read({ ...key, operations: {} });
    expect(bars.start(plain)).toEqual({});
    expect(refusal(plain, {}, add(1))).toBe("op-not-in-scene");
  });

  test("puts no more than an add's most past what the scene gives, and again once one is taken back", () => {
    const most = (n: unknown) => ({
      bars: key.bars,
      operations: { add: [{ to: "fence", thing: "duck", most: n }] },
    });
    const scene = read(most(5));
    expect(scene.adds).toEqual([{ to: "fence", thing: "duck", most: 5 }]);
    const add = (count: number): Move => ({ add: { to: "fence", thing: "duck", count } });
    const take: Move = { take: { from: "fence", thing: "duck", count: 1 } };
    const five = play(scene, bars.start(scene), add(5));
    expect(five).toEqual({ counts: { yard: { dog: 1 }, fence: { duck: 5 } } });
    expect(refusal(scene, five, add(1))).toBe("too-many");
    expect(refusal(scene, play(scene, bars.start(scene), add(4)), add(2))).toBe("too-many");
    expect(play(scene, five, take, add(1))).toEqual(five);
    // The things a scene gives count for none of the most: a fence given two ducks takes five more.
    const given = read({
      ...most(5),
      bars: {
        ...key.bars,
        groups: [key.bars.groups[0], { id: "fence", holder: "fence", items: { duck: 2 }, room: 8 }],
      },
    });
    const seven = play(given, bars.start(given), add(5));
    expect(seven).toEqual({ counts: { yard: { dog: 1 }, fence: { duck: 7 } } });
    expect(refusal(given, seven, add(1))).toBe("too-many");
    for (const n of [0, 101, 2.5, "5"]) {
      expect(errorsOf(most(n)), String(n)).toEqual([
        { path: "/operations/add/0/most", message: "a whole number from 1 to 100" },
      ]);
    }
    // The answer of reach, five ducks, is past a most of four.
    expect(errorsOf({ ...most(4), goal: key.goal })).toEqual([
      { path: "/goal/reach", message: "a whole made within the most things the scene's add puts" },
    ]);
    expect(errorsOf({ ...most(5), goal: key.goal })).toEqual([]);
    // From outside, a count past the most counts as the scene gives it.
    expect(countsOf(scene, { counts: { yard: { dog: 1 }, fence: { duck: 6 } } })).toEqual([
      ["yard", [["dog", 1]]],
      ["fence", [["duck", 0]]],
    ]);
    expect(countsOf(given, { counts: { fence: { duck: 7 } } })).toEqual([
      ["yard", [["dog", 1]]],
      ["fence", [["duck", 7]]],
    ]);
  });

  test("reads the counts of a state from outside, the scene's own for what is no count", () => {
    const scene = read(key);
    const counts = (state: unknown) => countsOf(scene, state);
    const given = [
      ["yard", [["dog", 1]]],
      ["fence", [["duck", 0]]],
    ];
    expect(counts(null)).toEqual(given);
    expect(counts({ counts: { yard: { dog: -1 }, fence: { duck: 25 } } })).toEqual(given);
    expect(counts({ counts: { yard: 3, fence: { duck: 4, cat: 2 } } })).toEqual([
      ["yard", [["dog", 1]]],
      ["fence", [["duck", 4]]],
    ]);
    // A scene that plays no add holds what it gives, a fence that no thing joins none.
    expect(countsOf(read({ ...key, operations: {} }), { counts: { fence: { duck: 4 } } })).toEqual([
      ["yard", [["dog", 1]]],
      ["fence", []],
    ]);
  });

  test("lays the things as they stand: hidden where the scene gives them behind a fence, and the cells each fills", () => {
    const scene = read({
      ...key,
      bars: {
        ...key.bars,
        groups: [key.bars.groups[0], { id: "fence", holder: "fence", items: { duck: 1 } }],
      },
    });
    const counts = countsOf(scene, { counts: { yard: { dog: 1 }, fence: { duck: 3 } } });
    expect(standing(scene, counts)).toEqual([
      {
        part: "yard-1",
        group: "yard",
        thing: "dog",
        hidden: false,
        head: false,
        ten: false,
        cells: [1, 4],
      },
      {
        part: "fence-1",
        group: "fence",
        thing: "duck",
        hidden: true,
        head: false,
        ten: false,
        cells: [5, 6],
      },
      {
        part: "fence-2",
        group: "fence",
        thing: "duck",
        hidden: false,
        head: false,
        ten: false,
        cells: [7, 8],
      },
      {
        part: "fence-3",
        group: "fence",
        thing: "duck",
        hidden: false,
        head: false,
        ten: false,
        cells: [9, 10],
      },
    ]);
    const bare = read({
      bars: {
        things: { cupcake: { picture: "cupcake" } },
        groups: [{ id: "plate", items: { cupcake: 1 } }],
      },
    });
    expect(standing(bare, countsOf(bare, {}))).toEqual([
      {
        part: "plate-1",
        group: "plate",
        thing: "cupcake",
        hidden: false,
        head: false,
        ten: false,
        cells: null,
      },
    ]);
  });

  test("reach is met by the things that make the whole, unless a wrong option is chosen", () => {
    const scene = read(withBars({ options: opts("5", "7") }));
    const at = (duck: number, chosen: string | null): State => ({
      counts: { yard: { dog: 1 }, fence: { duck } },
      chosen,
    });
    expect(bars.meets(scene, at(5, null))).toBe(true);
    expect(bars.meets(scene, at(4, null))).toBe(false);
    expect(bars.meets(scene, at(6, null))).toBe(false);
    expect(bars.meets(scene, at(5, "7"))).toBe(false);
    expect(bars.meets(scene, at(0, "5"))).toBe(true);
    // A scene that plays no add is met by the option alone, whatever counts a state claims.
    const unplayed = read({ ...withBars({ options: opts("5", "7") }), operations: {} });
    expect(bars.meets(unplayed, at(5, null))).toBe(false);
    expect(bars.meets(unplayed, { chosen: "5" })).toBe(true);
  });

  test("reach gives the count, with the things given, the parts left and the count in steps", () => {
    expect(proofJson(prove(bars, key, "0"))).toEqual({
      key: 5,
      asks: "value",
      witness: { things: ["yard-1"], each: [4], left: 10, steps: [2, 4, 6, 8, 10] },
    });
  });

  test("reach refuses what no count of the thing makes", () => {
    const refused = (scene: unknown) => errorsOf(scene).map((error) => error.message);
    const things = { ...key.bars.things, egg: { picture: "egg" } };
    expect(
      refused({
        ...key,
        bars: { ...key.bars, things },
        goal: { reach: { thing: "egg", to: "fence" } },
      }),
    ).toEqual(["a thing with parts to add"]);
    expect(refused({ ...key, bars: without(without(key.bars, "whole"), "fill") })).toEqual([
      "a bar of the whole to reach",
    ]);
    expect(refused({ ...key, operations: { add: [{ to: "yard", thing: "duck" }] } })).toEqual([
      "a thing and a group the scene lets join, where it plays add",
    ]);
    expect(refused(withBars({ whole: 4 }))).toEqual([
      "a whole that things of the kind added make, one or more",
    ]);
    expect(refused(withBars({ whole: 13 }))).toEqual([
      "a whole that things of the kind added make, one or more",
    ]);
    // A dog and 25 ducks make 54 legs, past the 24 things a group lays.
    expect(refused({ ...withBars({ whole: 54 }), operations: {} })).toEqual([
      "a whole made within 100 things in all and 24 a group",
    ]);
    expect(refused({ ...withBars({ whole: 52 }), operations: {} })).toEqual([]);
    const mixed = withBars({
      things: { ...key.bars.things, hen: legs("hen", 2) },
      groups: [{ id: "yard", items: { dog: 1, hen: 1 } }, key.bars.groups[1]],
    });
    expect(
      refused({ ...mixed, operations: {}, goal: { reach: { thing: "duck", to: "yard" } } }),
    ).toEqual(["a group of at most 2 kinds of things, the thing among them"]);
  });

  test("two pairs to add and six options stay within the limits", () => {
    const scene = {
      bars: {
        things: { duck: legs("duck", 2), hen: legs("hen", 2) },
        groups: [
          { id: "yard", items: {} },
          { id: "pond", items: {} },
        ],
        options: opts("1", "2", "3", "4", "5", "6"),
      },
      operations: {
        add: [
          { to: "yard", thing: "hen" },
          { to: "pond", thing: "duck" },
        ],
      },
    };
    // Each group takes 0 to 24, the most a group lays: 25 counts each.
    const graph = stateGraph(bars, scene, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(25 * 25 * 7);
    expect(25 * 25 * 7).toBeLessThan(limit);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit);
  });
});

// The fork of the lesson: six heads of hens and cats over the fence, 16 socks; heads may grow.
const fork = {
  bars: {
    things: { cat: legs("cat", 4), hen: legs("hen", 2) },
    groups: [
      { id: "yard", holder: "yard", items: {} },
      { id: "fence", holder: "fence", items: {}, heads: { count: 6, kinds: ["hen", "cat"] } },
    ],
    whole: 16,
    fill: true,
  },
  operations: { grow: {} },
  goal: { heads: { in: "fence" } },
};

const withFence = (members: object) => ({
  ...fork,
  bars: {
    ...fork.bars,
    groups: [fork.bars.groups[0], { ...fork.bars.groups[1], ...members }],
  },
});

// Nine seats, stools of 3 legs and chairs of 4, told by cards of their legs, 32 in all.
const seats = (group: object = {}, more: object = {}) => ({
  bars: {
    things: { stool: { parts: 3 }, chair: { parts: 4 }, hen: legs("hen", 2) },
    groups: [
      { id: "seats", items: {}, heads: { count: 9, kinds: ["stool", "chair"] }, ...group },
      { id: "yard", holder: "yard", items: {} },
    ],
    whole: 32,
    fill: true,
    ...more,
  },
  operations: { grow: {} },
  goal: { heads: { in: "seats" } },
});

describe("heads behind a fence, grow and heads", () => {
  const grow = (count: number, group = "fence"): Move => ({ grow: { in: group, count } });

  test("reads the heads, plain first, and the operation grow", () => {
    const scene = read(fork);
    expect(scene.groups[1]?.heads).toEqual({ count: 6, plain: "hen", grown: "cat" });
    expect(scene.groups[1]?.room).toBe(6);
    expect(scene.grow).toBe(true);
    expect(scene.adds).toEqual([]);
    expect(scene.goal).toEqual({ asks: "heads", in: "fence", of: null });
    expect(read({ ...fork, goal: { heads: { in: "fence", of: "hen" } } }).goal).toEqual({
      asks: "heads",
      in: "fence",
      of: "hen",
    });
  });

  test("refuses heads, grow or a goal of heads out of their forms", () => {
    const things = { ...fork.bars.things, egg: { picture: "egg" }, car: legs("car", 4, "wheel") };
    const heads = (value: unknown, members: object = {}) => {
      const scene = withFence({ heads: value, ...members });
      return errorsOf({ ...scene, bars: { ...scene.bars, things } });
    };
    expect(heads({ count: 13, kinds: ["hen", "cat"] })).toEqual([
      { path: "/bars/groups/1/heads/count", message: "a whole number from 1 to 12" },
    ]);
    expect(heads({ count: 6, kinds: ["hen"] })).toHaveLength(1);
    expect(heads({ count: 6, kinds: ["hen", "fox"] })).toEqual([
      { path: "/bars/groups/1/heads/kinds/1", message: "a thing of the scene" },
    ]);
    const kinds = {
      path: "/bars/groups/1/heads/kinds",
      message: "two kinds with parts of one name, the second with more of them",
    };
    expect(heads({ count: 6, kinds: ["cat", "hen"] })).toEqual([kinds]);
    expect(heads({ count: 6, kinds: ["hen", "car"] })).toEqual([kinds]);
    expect(heads({ count: 6, kinds: ["egg", "cat"] })).toEqual([kinds]);
    expect(heads({ count: 6, kinds: ["hen", "egg"] })).toEqual([kinds]);
    const elsewhere = {
      path: "/bars/groups/1/heads",
      message: "heads over a fence that holds nothing else",
    };
    expect(heads({ count: 6, kinds: ["hen", "cat"] }, { holder: "pen" })).toEqual([elsewhere]);
    expect(heads({ count: 6, kinds: ["hen", "cat"] }, { items: { hen: 1 } })).toEqual([elsewhere]);
    expect(heads({ count: 6, kinds: ["hen", "cat"] }, { room: 5 })).toEqual([
      { path: "/bars/groups/1/room", message: "a whole number from 6 to 24" },
    ]);
    const twice = {
      ...fork,
      bars: {
        ...fork.bars,
        groups: [{ ...fork.bars.groups[1], id: "other" }, fork.bars.groups[1]],
      },
    };
    expect(errorsOf(twice)).toEqual([
      { path: "/bars/groups", message: "heads in one group at most" },
    ]);
    const crowded = {
      ...fork,
      bars: { ...fork.bars, groups: [{ id: "yard", items: { hen: 25 } }, fork.bars.groups[1]] },
    };
    expect(errorsOf(crowded)).toEqual([
      {
        path: "/bars/groups/0/items",
        message: "at most 24 things a group lays, a pack of ten as one",
      },
    ]);
    const operations = (value: unknown) => errorsOf({ ...fork, operations: value });
    expect(operations({ grow: { in: "fence" } })).toEqual([
      { path: "/operations/grow/in", message: "no member of this name is allowed here" },
    ]);
    expect(operations({ grow: {}, add: [{ to: "yard", thing: "hen" }] })).toEqual([
      { path: "/operations", message: "add or grow, not both" },
    ]);
    expect(operations({ add: [{ to: "fence", thing: "hen" }] })[0]).toEqual({
      path: "/operations/add/0/to",
      message: "a group with no heads",
    });
    const bare = {
      ...without(fork, "goal"),
      bars: { ...fork.bars, groups: [fork.bars.groups[0]] },
    };
    expect(errorsOf(bare)).toEqual([
      { path: "/operations/grow", message: "a group of heads to grow" },
    ]);
    const goal = (value: unknown) => errorsOf({ ...fork, goal: { heads: value } });
    expect(goal({ in: "barn", of: "fox" })).toEqual([
      { path: "/goal/heads/in", message: "a group of the scene" },
      { path: "/goal/heads/of", message: "a thing of the scene" },
    ]);
    expect(goal({ of: "hen" })).toEqual([
      { path: "/goal/heads", message: 'the member "in" is missing' },
    ]);
  });

  test("reads heads told by cards of their number of parts, in no holder, and grows them", () => {
    const scene = read(seats());
    expect(scene.things.get("chair")).toEqual({
      picture: null,
      parts: 4,
      part: null,
      packs: false,
    });
    expect(scene.groups[0]?.holder).toBeNull();
    expect(scene.answer).toBe(5);
    const start = bars.start(scene);
    expect(bars.meets(scene, play(scene, start, grow(5, "seats")))).toBe(true);
    expect(refusal(scene, start, grow(10, "seats"))).toBe("no-heads");
  });

  test("refuses a card that is no head, and heads of cards behind a fence or beside a thing", () => {
    const at = "/bars/groups/0/heads";
    const message = "cards in no holder, beside no other thing";
    expect(errorsOf(seats({ holder: "fence" }))).toEqual([{ path: at, message }]);
    expect(errorsOf(seats({ items: { hen: 1 } }))).toEqual([{ path: at, message }]);
    // A card's parts have no name, a hen's do.
    expect(errorsOf(seats({ heads: { count: 9, kinds: ["hen", "chair"] } }))).toEqual([
      {
        path: `${at}/kinds`,
        message: "two kinds with parts of one name, the second with more of them",
      },
    ]);
    const things = { stool: { parts: 3 }, chair: { parts: 4 }, six: { parts: 6 } };
    expect(errorsOf(seats({}, { things }))).toEqual([
      { path: "/bars/things/six", message: "a picture, but for heads' kinds" },
    ]);
    const yard = [{ id: "yard", items: { chair: 1 } }];
    expect(errorsOf(seats({}, { groups: [seats().bars.groups[0], ...yard] }))).toEqual([
      { path: "/bars/groups/1/items/chair", message: "a thing with a picture" },
    ]);
    const added = { ...seats(), operations: { add: [{ to: "yard", thing: "chair" }] } };
    expect(errorsOf(added)).toEqual([
      { path: "/operations/add/0/thing", message: "a thing with a picture" },
    ]);
  });

  test("grows plain heads, several or one, keeps the choice, and refuses more than are plain", () => {
    const scene = read({ ...fork, bars: { ...fork.bars, options: opts("1", "2") } });
    const start = bars.start(scene);
    expect(start).toEqual({ counts: { yard: {}, fence: { cat: 0, hen: 6 } }, chosen: null });
    expect(play(scene, start, { choose: "1" }, grow(3))).toEqual({
      counts: { yard: {}, fence: { cat: 3, hen: 3 } },
      chosen: "1",
    });
    expect(bars.moves(scene, start)).toEqual([grow(1), { choose: "1" }, { choose: "2" }]);
    expect(refusal(scene, start, grow(7))).toBe("no-heads");
    expect(refusal(scene, play(scene, start, grow(6)), grow(1))).toBe("no-heads");
    expect(refusal(scene, start, grow(1, "yard"))).toBe("not-in-scene");
    for (const move of [
      grow(0),
      grow(13),
      grow(-13),
      grow(1.5),
      { grow: { in: "fence" } },
      { grow: { in: 1, count: 1 } },
      { grow: { in: "fence", count: 1, more: 1 } },
      { grow: null },
    ]) {
      expect(refusal(scene, start, move), JSON.stringify(move)).toBe("not-a-move");
    }
    const plain = read({ ...fork, operations: {} });
    expect(bars.start(plain)).toEqual({});
    expect(refusal(plain, {}, grow(1))).toBe("op-not-in-scene");
  });

  test("takes heads back by a count below 0, down to the fence as the scene gives it", () => {
    const scene = read({ ...fork, bars: { ...fork.bars, options: opts("1", "2") } });
    const start = bars.start(scene);
    const three = play(scene, start, { choose: "1" }, grow(3));
    expect(play(scene, three, grow(-1))).toEqual({
      counts: { yard: {}, fence: { cat: 2, hen: 4 } },
      chosen: "1",
    });
    expect(play(scene, three, grow(-3), { choose: "1" })).toEqual(start);
    expect(refusal(scene, three, grow(-4))).toBe("none-grown");
    expect(refusal(scene, start, grow(-1))).toBe("none-grown");
    // The move back is listed only where a head has grown.
    expect(bars.moves(scene, three).slice(0, 2)).toEqual([grow(1), grow(-1)]);
    // The graph holds the same states as without the way back.
    const graph = stateGraph(
      bars,
      { ...fork, bars: { ...fork.bars, options: opts("1", "2") } },
      "0",
    );
    expect(graph.ok && graph.graph.nodes.length).toBe(7 * 3);
  });

  test("reads the heads of a state from outside by the grown kind, the rest plain", () => {
    const scene = read(fork);
    const counts = (state: unknown) => countsOf(scene, state);
    const at = (cats: number) => [
      ["yard", []],
      [
        "fence",
        [
          ["cat", cats],
          ["hen", 6 - cats],
        ],
      ],
    ];
    expect(counts(null)).toEqual(at(0));
    expect(counts({ counts: { fence: { cat: 2, hen: 0 } } })).toEqual(at(2));
    expect(counts({ counts: { fence: { cat: 7 } } })).toEqual(at(0));
    expect(counts({ counts: { fence: { cat: -1 } } })).toEqual(at(0));
    // A scene that plays no grow holds what it gives, its heads none grown, though it plays add.
    const adding = read({ ...fork, operations: { add: [{ to: "yard", thing: "hen" }] } });
    expect(countsOf(adding, { counts: { yard: { hen: 1 }, fence: { cat: 2 } } })).toEqual([
      ["yard", [["hen", 1]]],
      [
        "fence",
        [
          ["cat", 0],
          ["hen", 6],
        ],
      ],
    ]);
    expect(countsOf(read({ ...fork, operations: {} }), { counts: { fence: { cat: 2 } } })).toEqual(
      at(0),
    );
  });

  test("lays the heads grown first, from the left, each a head, and the cells each fills", () => {
    const scene = read(fork);
    const laid = standing(scene, countsOf(scene, { counts: { fence: { cat: 2 } } }));
    expect(laid.map((one) => [one.part, one.thing, one.hidden, one.head, one.cells])).toEqual([
      ["fence-1", "cat", false, true, [1, 4]],
      ["fence-2", "cat", false, true, [5, 8]],
      ["fence-3", "hen", false, true, [9, 10]],
      ["fence-4", "hen", false, true, [11, 12]],
      ["fence-5", "hen", false, true, [13, 14]],
      ["fence-6", "hen", false, true, [15, 16]],
    ]);
  });

  test("the fork's tries fill the bar to 14, 18 and 16, the last meeting the goal", () => {
    const scene = read(fork);
    const start = bars.start(scene);
    for (const [cats, last, meets] of [
      [1, 14, false],
      [3, 18, false],
      [2, 16, true],
    ] as const) {
      const state = play(scene, start, grow(cats));
      expect(standing(scene, countsOf(scene, state)).at(-1)?.cells?.[1]).toBe(last);
      expect(bars.meets(scene, state)).toBe(meets);
    }
  });

  test("heads gives the grown kind by default, the plain one when asked, and is met by a right option", () => {
    expect(proofJson(prove(bars, fork, "0"))).toEqual({
      key: 2,
      asks: "value",
      witness: {
        things: ["fence-1", "fence-2", "fence-3", "fence-4", "fence-5", "fence-6"],
        each: [2, 2, 2, 2, 2, 2],
        left: 4,
        steps: [2, 4],
      },
    });
    const hens = { ...fork, goal: { heads: { in: "fence", of: "hen" } } };
    expect(proofJson(prove(bars, hens, "0"))).toMatchObject({ key: 4 });
    expect(
      proofJson(prove(bars, { ...fork, goal: { heads: { in: "fence", of: "cat" } } }, "0")),
    ).toMatchObject({ key: 2 });
    // Things beside the heads count toward the whole; with no grow, the option alone meets it.
    const beside = {
      ...withFence({}),
      bars: {
        ...fork.bars,
        things: { ...fork.bars.things, dog: legs("dog", 4) },
        groups: [{ id: "yard", items: { dog: 1 } }, fork.bars.groups[1]],
        whole: 20,
        options: opts("2", "4"),
      },
      operations: {},
    };
    const scene = read(beside);
    expect(scene.answer).toBe(2);
    expect(bars.meets(scene, { chosen: "2" })).toBe(true);
    expect(bars.meets(scene, { chosen: "4" })).toBe(false);
    expect(bars.meets(scene, { chosen: null })).toBe(false);
    const played = read({ ...hens, bars: { ...hens.bars, options: opts("2", "4") } });
    expect(bars.meets(played, { counts: { fence: { cat: 2 } }, chosen: null })).toBe(true);
    expect(bars.meets(played, { counts: { fence: { cat: 2 } }, chosen: "2" })).toBe(false);
  });

  test("the goals that read things refuse heads, whose kinds are unknown, and read the rest", () => {
    const beside = {
      ...fork,
      bars: { ...fork.bars, groups: [{ id: "yard", items: { cat: 2 } }, fork.bars.groups[1]] },
      operations: {},
    };
    const goal = (value: unknown) => errorsOf({ ...beside, goal: value });
    expect(goal({ parts: { of: "hen" } })).toEqual([
      { path: "/goal/parts", message: "a selection that takes no head, whose kind is unknown" },
    ]);
    expect(
      proofJson(prove(bars, { ...beside, goal: { parts: { in: "yard" } } }, "0")),
    ).toMatchObject({
      key: 8,
    });
    expect(goal({ "most-parts": {} })).toEqual([
      { path: "/goal/most-parts", message: "groups that show no heads, whose kinds are unknown" },
    ]);
    expect(goal({ reach: { thing: "cat", to: "yard" } })).toEqual([
      { path: "/goal/reach", message: "a scene that shows no heads, whose parts it tells" },
    ]);
  });

  test("heads refuses what no count of heads grown makes", () => {
    const refused = (scene: unknown) => errorsOf(scene).map((error) => error.message);
    expect(errorsOf({ ...fork, goal: { heads: { in: "yard" } } })).toEqual([
      { path: "/goal/heads/in", message: "a group that shows heads" },
    ]);
    const dog = {
      ...fork,
      bars: { ...fork.bars, things: { ...fork.bars.things, dog: legs("dog", 4) } },
    };
    expect(errorsOf({ ...dog, goal: { heads: { in: "fence", of: "dog" } } })).toEqual([
      { path: "/goal/heads/of", message: "a kind of the group's heads" },
    ]);
    expect(refused({ ...fork, bars: without(without(fork.bars, "whole"), "fill") })).toEqual([
      "a bar of the whole the heads make",
    ]);
    // Too few parts to grow one, an odd part left, too few for the heads, or none left plain.
    const two = withFence({ heads: { count: 2, kinds: ["hen", "cat"] } });
    for (const [scene, whole] of [
      [fork, 12],
      [fork, 13],
      [fork, 11],
      [two, 8],
      [two, 12],
    ] as const) {
      expect(refused({ ...scene, bars: { ...scene.bars, whole } }), String(whole)).toEqual([
        "a whole that heads of both kinds make",
      ]);
    }
  });

  test("ten heads and six options stay within the limits", () => {
    const ten = withFence({ heads: { count: 10, kinds: ["hen", "cat"] } });
    const scene = {
      ...without(ten, "goal"),
      bars: {
        ...without(ten.bars, "fill"),
        whole: 20,
        options: opts("1", "2", "3", "4", "5", "6"),
      },
    };
    const graph = stateGraph(bars, scene, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(11 * 7);
    expect(11 * 7).toBeLessThan(limit);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 100);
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
    "legs-and-ears-bikes-behind-fence": "7",
    "legs-and-ears-bikes-to-shed": "3",
    "legs-and-ears-cars-and-hidden-bikes": "3",
    "legs-and-ears-cows-behind-fence": "3",
    "legs-and-ears-cows-duck-more-ducks": "3",
    "legs-and-ears-ducks-and-hidden-cows": "3",
    "legs-and-ears-ducks-behind-fence": "4",
    "legs-and-ears-horse-and-ducks-twenty": "3",
    "legs-and-ears-one-car-twelve": "2",
    "legs-and-ears-rabbits-ten-ears": "2",
    "legs-and-ears-dogs-ducks-eight-heads": "2",
    "legs-and-ears-ducks-and-cows-heads": "5",
    "legs-and-ears-ducks-horses-heads": "8",
    "legs-and-ears-rabbits-ducks-four-animals": "1",
    "compare-groups-carrots-for-rabbits": "5",
    "compare-groups-balloons-left-over": "3",
    "compare-groups-basket-most-flowers": "B",
    "compare-groups-bees-on-flowers": "3",
    "compare-groups-ducks-and-swans": "2",
    "compare-groups-fewer-buses": "4",
    "compare-groups-fewest-shells": "B",
    "compare-groups-fewest-toys": "B",
    "compare-groups-green-and-red-apples": "3",
    "compare-groups-lemons-and-peaches": "2",
    "compare-groups-most-chestnuts": "Ben",
    "compare-groups-most-cupcakes": "B",
    "compare-groups-strawberry-pickers": "5",
    "compare-groups-tree-fewest-fruits": "D",
    "compare-groups-ducks-swim-across": "2",
    "compare-groups-pears-change-basket": "2",
    "compare-groups-pies-there-and-back": "2",
    "compare-groups-frogs-hop-ponds": "A",
    "compare-groups-ines-gives-fruit": "4",
    "compare-groups-lollipop-jars": "4",
    // Grade 2, whose task lays its options beside the sheet.
    "legs-and-ears-ladybirds-under-a-leaf": "5",
    "legs-and-ears-ducks-and-sheep-barn": "4",
    "legs-and-ears-hens-and-rabbits-garden": "3",
    "legs-and-ears-goats-and-hens-farm": "7",
    "compare-groups-birds-fly-across": "6",
    "compare-groups-stones-for-a-path": "9",
    "compare-groups-lemon-box-given": "15",
    "compare-groups-strawberry-boxes-even": "12",
    // Grade 3, on strips, whose task lays its options beside the sheet too.
    "compare-groups-seeds-of-kofi-and-ilse": "8",
    "compare-groups-steps-of-two-staircases": "30",
    "compare-groups-red-and-blue-parcels": "280",
    "compare-groups-points-of-three-players": "60",
    // Grade 3, any two kinds, three of them told by cards.
    "legs-and-ears-stools-and-chairs-hall": "5",
    "legs-and-ears-paper-stars-window": "7",
    "legs-and-ears-ant-and-mouse-puppets": "6",
    "legs-and-ears-short-and-long-trains": "6",
    // Grade 4, heads that give points and take them away.
    "legs-and-ears-lift-in-tall-tower": "7",
    "legs-and-ears-children-at-rain-barrel": "9",
    "legs-and-ears-dominoes-for-beans": "8",
    "legs-and-ears-animal-quiz-four-left-out": "17",
    // Grade 4, on three strips, one of them told by another.
    "compare-groups-fish-of-little-tiles": "50",
    "compare-groups-a-week-of-skipping": "1080",
    "compare-groups-paths-through-the-wood": "360",
    "compare-groups-sunflower-seeds-in-packets": "320",
    // Grade 5, on strips, amounts at first and after things change hands among them.
    "compare-groups-buttons-in-three-jars": "13",
    "compare-groups-lemons-in-three-baskets": "15",
    "compare-groups-lanterns-for-a-garden-party": "130",
    "compare-groups-shells-that-change-hands": "22",
    // Grade 5, on strips, the sum a mean knows before and after a thing joins, leaves or is changed.
    "averages-singers-and-their-conductor": "35",
    "averages-heaviest-pumpkin-on-the-cart": "21",
    "averages-sixth-tower-of-blocks": "10",
    "averages-thinner-book-on-the-shelf": "32",
    // Grade 5, one amount shared out in two plans, and prices and weights on strips past one amount.
    "excess-deficit-buns-on-trays": "12",
    "excess-deficit-squirrel-hides-nuts": "67",
    "excess-deficit-masks-from-a-purse": "9",
    "excess-deficit-wax-for-ten-candles": "170",
    // Grade 4, on strips of which none is one part.
    "ratio-sharing-paper-cranes-of-two": "270",
    "ratio-sharing-canoes-on-a-lake": "24",
    "ratio-sharing-drink-in-a-barrel": "300",
    "ratio-sharing-letters-and-parcels-in-a-van": "660",
    // Grade 5, on strips of one ratio, then on two ratios of one story, one of the two, both together
    // and the gap what stays.
    "ratio-sharing-flutes-in-a-parade": "48",
    "ratio-sharing-pigeons-leave-a-roof": "60",
    "ratio-sharing-boats-between-harbours": "120",
    "ratio-sharing-oak-and-pine-by-a-mill": "80",
  };

  test.each(Object.entries(tasks))("%s proves the task's key, %s", (task, key) => {
    const file = new URL(`./vectors/${task}.json`, import.meta.url);
    const vector = JSON.parse(readFileSync(file, "utf8")) as { scene: unknown; proof: Json };
    const proof = proofJson(prove(bothModes, vector.scene, "0"));
    expect(proof).toEqual(vector.proof);
    const proved = (proof as { readonly key?: unknown }).key as number | readonly string[];
    // A number is written in figures; a group is the label its statement names it by.
    const written =
      typeof proved === "number"
        ? String(proved)
        : read(vector.scene).groups.find((group) => group.id === proved[0])?.label;
    expect(written).toBe(key);
  });

  test("every vector named by a task is of this table", { timeout: 60_000 }, () => {
    const topics = "legs-and-ears|compare-groups|ratio-sharing|averages|excess-deficit";
    // The lessons of grades 2 to 5 name their own vectors by the topic and the grade.
    const named = new RegExp(`^(${topics})-(?![2345]-)`);
    const files = readdirSync(new URL("./vectors/", import.meta.url))
      .filter((file) => named.test(file))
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
          { id: "b", items: { hen: 5 } },
        ],
        options: opts("50", "60", "70", "80", "40", "30").slice(0, maxOptions),
      },
      goal: { parts: {} },
    };
    const graph = stateGraph(bars, scene, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(maxOptions + 1);
    expect(maxOptions + 1).toBeLessThan(limit);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 100);
    expect(proofJson(prove(bars, scene, "0"))).toMatchObject({ key: 80 });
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
  // Pond A of two ducks and a swan, pond B of two ducks, as rows.
  const rows = (members: object = {}, goal?: unknown) => ({
    bars: {
      things: { duck: { picture: "duck" }, swan: { picture: "swan" } },
      groups: [
        { id: "a", holder: "pond", items: { duck: 2, swan: 1 } },
        { id: "b", holder: "pond", items: { duck: 2 } },
      ],
      rows: "aligned",
      ...members,
    },
    ...(goal === undefined ? {} : { goal }),
  });
  const spread = (span: unknown, how = "spread") =>
    rows({
      rows: how,
      groups: [
        { id: "a", items: { duck: 2 }, span },
        { id: "b", items: { swan: 2 } },
      ],
    });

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
    ["a card that is no head", things({ parts: 4 }), true, false],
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
    ["the key of the lesson", key, true, true],
    ["a bar not filled", withBars({ fill: false }), true, true],
    ["a bar of 100", withBars({ whole: 100 }), true, false],
    ["a bar of 101", withBars({ whole: 101 }), false, false],
    ["a filling with no bar", { ...key, bars: without(key.bars, "whole") }, false, false],
    ["a filling of no boolean", withBars({ fill: 1 }), false, false],
    ["a room of 0", group({ room: 0 }), false, false],
    ["a room short of the group's things", group({ room: 2 }), true, false],
    [
      "a pair to add of a member more",
      { ...key, operations: { add: [{ to: "fence", thing: "duck", count: 1 }] } },
      false,
      false,
    ],
    ["no pair to add", { ...key, operations: { add: [] } }, false, false],
    [
      "a pair to add of a thing the scene lacks",
      { ...key, operations: { add: [{ to: "fence", thing: "cat" }] } },
      true,
      false,
    ],
    ["a goal of reach with no group", { ...key, goal: { reach: { thing: "duck" } } }, false, false],
    ["a whole no count of the thing makes", withBars({ whole: 13 }), true, false],
    ["the fork of the lesson", fork, true, true],
    [
      "heads of the plain kind",
      { ...fork, goal: { heads: { in: "fence", of: "hen" } } },
      true,
      true,
    ],
    ["heads that do not grow", { ...fork, operations: {} }, true, true],
    ["heads of 13", withFence({ heads: { count: 13, kinds: ["hen", "cat"] } }), false, false],
    ["heads of one kind", withFence({ heads: { count: 6, kinds: ["hen"] } }), false, false],
    [
      "heads of one kind twice",
      withFence({ heads: { count: 6, kinds: ["hen", "hen"] } }),
      false,
      false,
    ],
    ["heads with no count", withFence({ heads: { kinds: ["hen", "cat"] } }), false, false],
    [
      "heads with a member more",
      withFence({ heads: { count: 6, kinds: ["hen", "cat"], more: 1 } }),
      false,
      false,
    ],
    ["heads in a pen", withFence({ holder: "pen" }), false, false],
    [
      "heads with no holder",
      {
        ...fork,
        bars: {
          ...fork.bars,
          groups: [fork.bars.groups[0], without(fork.bars.groups[1] as object, "holder")],
        },
      },
      true,
      false,
    ],
    ["heads beside things", withFence({ items: { hen: 1 } }), false, false],
    ["heads told by cards", seats(), true, true],
    ["cards behind a fence", seats({ holder: "fence" }), true, false],
    [
      "heads that do not grow in parts",
      withFence({ heads: { count: 6, kinds: ["cat", "hen"] } }),
      true,
      false,
    ],
    [
      "heads in two groups",
      {
        ...fork,
        bars: {
          ...fork.bars,
          groups: [{ ...fork.bars.groups[1], id: "other" }, fork.bars.groups[1]],
        },
      },
      true,
      false,
    ],
    ["grow of a member", { ...fork, operations: { grow: { in: "fence" } } }, false, false],
    [
      "grow beside add",
      { ...fork, operations: { grow: {}, add: [{ to: "yard", thing: "hen" }] } },
      false,
      false,
    ],
    ["grow with no heads", { ...key, operations: { grow: {} } }, true, false],
    ["a goal of heads with no group", { ...fork, goal: { heads: { of: "cat" } } }, false, false],
    [
      "a goal of heads with a member more",
      { ...fork, goal: { heads: { in: "fence", at: 1 } } },
      false,
      false,
    ],
    [
      "a goal of heads in a group with none",
      { ...fork, goal: { heads: { in: "yard" } } },
      true,
      false,
    ],
    ["rows aligned", rows(), true, true],
    ["rows of kinds", rows({ by: "kind" }), true, true],
    ["rows spread, a span given", spread("1/2"), true, true],
    ["rows spread, a span of the whole", spread("1"), true, true],
    ["rows of another word", rows({ rows: "across" }), false, false],
    ["rows of kinds spread", rows({ rows: "spread", by: "kind" }), false, false],
    ["a row of another word", rows({ by: "colour" }), false, false],
    ["rows of kinds with no rows", { bars: { ...farm.bars, by: "kind" } }, false, false],
    ["a span of no fraction", spread("0.5"), false, false],
    ["a span of a number", spread(0.5), false, false],
    ["a span past its bounds", spread("1/4"), true, false],
    ["a span with rows aligned", spread("1", "aligned"), false, false],
    ["a span with no rows", group({ span: "1" }), false, false],
    ["a bar beside rows", rows({ whole: 8 }), false, false],
    [
      "a thing with parts in a row",
      { ...farm, bars: { ...farm.bars, rows: "aligned" } },
      false,
      false,
    ],
    [
      "a jar and a box",
      rows({
        groups: [
          { id: "a", holder: "jar", items: { duck: 1 } },
          { id: "b", holder: "box", items: {} },
        ],
      }),
      true,
      true,
    ],
    ["difference", rows({}, { difference: { a: { in: "a" }, b: { in: "b" } } }), true, true],
    [
      "difference of kinds",
      rows({}, { difference: { a: { of: "duck" }, b: { of: "swan" } } }),
      true,
      true,
    ],
    ["difference with no b", rows({}, { difference: { a: { in: "b" } } }), false, false],
    [
      "difference of a member more",
      rows({}, { difference: { a: {}, b: {}, after: [] } }),
      false,
      false,
    ],
    [
      "difference of a selection's member more",
      rows({}, { difference: { a: { at: "b" }, b: {} } }),
      false,
      false,
    ],
    [
      "difference where b outnumbers a",
      rows({}, { difference: { a: { in: "b" }, b: { in: "a" } } }),
      true,
      false,
    ],
    ["most", rows({}, { most: {} }), true, true],
    ["fewest of a kind", rows({}, { fewest: { of: "swan" } }), true, true],
    ["most of a group", rows({}, { most: { in: "a" } }), false, false],
    ["fewest with a tie", rows({}, { fewest: { of: "duck" } }), true, false],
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
    ["parts of 7", things({ picture: "dog", parts: 7, part: "leg" }), false, false],
    ["parts with no part", things({ picture: "dog", parts: 4 }), false, false],
    ["a part with no picture", things({ parts: 4, part: "leg" }), false, false],
    ["a thing of nothing", things({}), false, false],
    ["a part with no parts", things({ picture: "dog", part: "leg" }), false, false],
    ["a part of no kind", things({ picture: "dog", parts: 4, part: "paw" }), false, false],
    ["no group", { bars: { ...farm.bars, groups: [] } }, false, false],
    ["a group's ID with a hyphen", group({ id: "big-yard" }), false, false],
    ["a group's ID of a part's word", group({ id: "whole" }), false, false],
    ["a holder of no kind", group({ holder: "barn" }), false, false],
    ["an empty label", group({ label: "" }), false, false],
    ["a group of three kinds", group({ items: { dog: 1, hen: 1, cat: 1 } }), false, false],
    ["a count of 0", group({ items: { dog: 0 } }), false, false],
    ["a line of 5 with no rows", group({ line: 5 }), true, false],
    ["a line of 1", group({ line: 1 }), false, false],
    ["a line of 11", group({ line: 11 }), false, false],
    ["a group named undo", group({ id: "undo" }), false, false],
    ["a count of 101", group({ items: { dog: 101 } }), false, false],
    ["a count of 25, not in packs", group({ items: { dog: 25 } }), true, false],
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
    [
      "a thing in packs with parts",
      things({ picture: "dog", parts: 4, part: "leg", packs: true }),
      false,
      false,
    ],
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
    [
      "move between rows",
      { ...rows(), operations: { move: [{ from: "a", to: "b" }] } },
      true,
      true,
    ],
    [
      "move both ways",
      {
        ...rows(),
        operations: {
          move: [
            { from: "a", to: "b" },
            { from: "b", to: "a" },
          ],
        },
      },
      true,
      true,
    ],
    [
      "move with no rows",
      { bars: without(rows().bars, "rows"), operations: { move: [{ from: "a", to: "b" }] } },
      false,
      false,
    ],
    [
      "a way with no group to go to",
      { ...rows(), operations: { move: [{ from: "a" }] } },
      false,
      false,
    ],
    ["no way", { ...rows(), operations: { move: [] } }, false, false],
    [
      "two ways that are not a way and its way back",
      {
        ...rows(),
        operations: {
          move: [
            { from: "a", to: "b" },
            { from: "a", to: "b" },
          ],
        },
      },
      true,
      false,
    ],
    [
      "same",
      {
        ...rows({}, { same: { a: "a", b: "b" } }),
        operations: { add: [{ to: "b", thing: "duck" }] },
      },
      true,
      true,
    ],
    ["same of one group", rows({}, { same: { a: "a", b: "a" } }), true, false],
    ["same of one side", rows({}, { same: { a: "a" } }), false, false],
    [
      "a difference after a move",
      rows(
        {},
        {
          difference: {
            a: { in: "a" },
            b: { in: "b" },
            after: [{ move: { from: "b", to: "a", count: 1 } }],
          },
        },
      ),
      true,
      true,
    ],
    [
      "most after five moves",
      rows({}, { most: { after: Array(5).fill({ move: { from: "a", to: "b", count: 1 } }) } }),
      false,
      false,
    ],
    [
      "a move a statement tells with no count",
      rows({}, { fewest: { after: [{ move: { from: "a", to: "b" } }] } }),
      false,
      false,
    ],
    [
      "a move a statement tells of more than the group holds",
      rows({}, { fewest: { after: [{ move: { from: "b", to: "a", count: 3 } }] } }),
      true,
      false,
    ],
    ["pair", { ...rows(), operations: { pair: {} } }, true, true],
    [
      "paired",
      { ...rows({}, { paired: { a: "a", b: "b" } }), operations: { pair: {} } },
      true,
      true,
    ],
    ["pair of a member", { ...rows(), operations: { pair: { lines: 1 } } }, false, false],
    [
      "pair beside add",
      { ...rows(), operations: { pair: {}, add: [{ to: "a", thing: "duck" }] } },
      false,
      false,
    ],
    [
      "pair with no rows",
      { bars: without(rows().bars, "rows"), operations: { pair: {} } },
      false,
      false,
    ],
    ["pair in rows of kinds", { ...rows({ by: "kind" }), operations: { pair: {} } }, false, false],
    [
      "pair of three rows",
      {
        ...rows({
          groups: [
            { id: "a", items: { duck: 1 } },
            { id: "b", items: { duck: 1 } },
            { id: "c", items: { duck: 1 } },
          ],
        }),
        operations: { pair: {} },
      },
      false,
      false,
    ],
    ["paired with no pair", rows({}, { paired: { a: "a", b: "b" } }), true, false],
    [
      "paired of rows that hold as many",
      {
        ...rows({}, { paired: { a: "a", b: "b" } }),
        bars: {
          ...rows().bars,
          groups: [
            { id: "a", items: { duck: 2 } },
            { id: "b", items: { duck: 2 } },
          ],
        },
        operations: { pair: {} },
      },
      true,
      false,
    ],
    [
      "paired of one side",
      { ...rows({}, { paired: { a: "a" } }), operations: { pair: {} } },
      false,
      false,
    ],
    [
      "rows of kinds, a kind of a group's ID",
      rows({
        by: "kind",
        things: { a: { picture: "duck" } },
        groups: [
          { id: "a", items: { a: 1 } },
          { id: "b", items: { a: 2 } },
        ],
      }),
      true,
      false,
    ],
  ];

  test.each(samples)("%s", (_, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(bars.read(scene).ok).toBe(kind);
  });

  test("takes the moves, states and keys of the kind, and no other", () => {
    for (const move of [
      { choose: "6" },
      { choose: "mina-joss" },
      { choose: "siti" },
      { add: { to: "fence", thing: "duck", count: 1 } },
      { add: { to: "pond", thing: "teddy-bear", count: 20 } },
      { grow: { in: "fence", count: 1 } },
      { grow: { in: "fence", count: 10 } },
      { grow: { in: "fence", count: -1 } },
      { grow: { in: "fence", count: -12 } },
      { move: { from: "a", to: "b", count: 1 } },
      { move: { from: "a", to: "b", count: 100, thing: "duck" } },
      { deal: { count: 1 } },
      { pack: { count: 3 } },
      { take: { from: "fence", thing: "duck", count: 1 } },
      { pair: { things: ["guests-1", "cupcakes-20"] } },
      { pair: { things: ["cupcakes-1", "g-7"] } },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(true);
    }
    for (const move of [
      { add: { to: "fence", thing: "duck", count: 0 } },
      { add: { to: "fence", thing: "duck", count: 101 } },
      { add: { to: "fence", thing: "duck" } },
      { add: { to: "big-fence", thing: "duck", count: 1 } },
      { add: { to: "fence", thing: "duck", count: 1, more: 1 } },
      { add: { to: "fence", thing: "duck", count: 1 }, choose: "6" },
      { add: { to: "fence", thing: "duck", count: 1 }, more: 1 },
      { grow: { in: "fence", count: 0 } },
      { grow: { in: "fence", count: 13 } },
      { grow: { in: "fence", count: -13 } },
      { grow: { in: "fence" } },
      { grow: { in: "fence", count: 1, more: 1 } },
      { grow: { in: "fence", count: 1 }, choose: "6" },
      { move: { from: "a", to: "b", count: 0 } },
      { move: { from: "a", to: "b", count: 101 } },
      { deal: { count: 0 } },
      { deal: {} },
      { pack: { count: 1, size: 6 } },
      { move: { from: "a", count: 1 } },
      { move: { from: "a", to: "b", count: 1, thing: "Duck" } },
      { move: { from: "a", to: "b", count: 1, more: 1 } },
      { take: { from: "fence", thing: "duck", count: 0 } },
      { take: { from: "fence", thing: "duck" } },
      { take: { from: "fence", thing: "duck", count: 1, more: 1 } },
      { pair: { things: ["guests-1"] } },
      { pair: { things: ["guests-1", "guests-1"] } },
      { pair: { things: ["guests-1", "cupcakes-0"] } },
      { pair: { things: ["guests-1", "cupcakes-21x"] } },
      { pair: { things: ["guests", "cupcakes-1"] } },
      { pair: { things: ["guests-1", "cupcakes-1"], more: 1 } },
      { choose: "Six" },
      { choose: 6 },
      { choose: null },
      { choose: "6", more: 1 },
      {},
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    for (const state of [
      {},
      { chosen: null },
      { chosen: "6" },
      { counts: { yard: { dog: 1 }, fence: { duck: 5 } }, chosen: null },
      { counts: { fence: { duck: 0 } } },
      { counts: { fence: { cat: 2, hen: 4 } }, chosen: null },
      { pairs: {} },
      { pairs: { "cupcakes-1": "guests-1", "cupcakes-4": "guests-7" }, chosen: null },
      { dealt: 7, chosen: null },
      { packed: 3 },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(true);
    }
    for (const state of [
      { counts: { fence: { duck: -1 } } },
      { counts: { fence: { duck: 101 } } },
      { dealt: -1 },
      { packed: 1.5 },
      { counts: { fence: 5 } },
      { counts: { "big-fence": { duck: 1 } } },
      { counts: { fence: { Duck: 1 } } },
      { chosen: 6 },
      { chosen: "Six" },
      { chosen: ["6"] },
      { chosen: null, more: 1 },
      { pairs: { cupcakes: "guests-1" } },
      { pairs: { "cupcakes-1": "guests" } },
      { pairs: { "cupcakes-1": 1 } },
      { pairs: [] },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
    for (const k of [
      1,
      14,
      10000,
      ["yard"],
      ["joss"],
      ["saucers-7"],
      ["guests-5", "guests-6", "guests-7"],
      ["a-20"],
    ] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(true);
    }
    for (const k of [
      0,
      10001,
      2.5,
      ["yard", "pen"],
      ["big-yard"],
      ["y".repeat(13)],
      ["guests-0"],
      ["guests-5", "guests-5"],
      [`${"y".repeat(13)}-1`],
      [],
      "14",
      "unreachable",
    ] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(false);
    }
  });
});

test("the handles file opens with the shell's handles, as they are", () => {
  expect(Object.keys(handles)).toEqual(Object.keys(shell));
  expect(handles.handles.slice(0, shell.handles.length)).toEqual(shell.handles);
});
