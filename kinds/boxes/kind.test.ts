import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import handles from "./boxes.handles.json" with { type: "json" };
import { boxes, limit, workLimit } from "./index.ts";
import { chosenOf, holds, type Move, outOf, type Scene, type State } from "./kind.ts";
import { parts } from "./parts.ts";
import { colors, maxBalls, readWant } from "./scene.ts";
import { boxesSchema, schemaId, version } from "./schema.ts";

const read = (input: unknown): Scene => {
  const r = boxes.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = boxes.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = boxes.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const refusal = (scene: Scene, state: State, move: unknown) => {
  const played = boxes.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};

const opts = (...ids: number[]) => ids.map((id) => ({ id: String(id), label: String(id) }));
const ball = (color: string, count: number) => ({ color, count });

// The lesson's bag of the key, a box of 4 red, 3 blue and 2 yellow balls, Pip wanting a blue one,
// played by both moves.
const key = {
  bag: { look: "box", balls: [ball("red", 4), ball("blue", 3), ball("yellow", 2)] },
  options: opts(1, 6, 7, 9),
  moves: ["out", "choose"],
  goal: { unlucky: { k: 1, of: "blue" } },
};

const without = (o: object, ...names: string[]) =>
  Object.fromEntries(Object.entries(o).filter(([name]) => !names.includes(name)));

const want = (members: unknown, balls = key.bag.balls) => {
  const errors: { path: string; message: string }[] = [];
  const read = readWant(members, "/w", errors, balls as never);
  return read ?? errors;
};

describe("the scene", () => {
  test("reads the bag, its balls in order, the options and what a tap plays", () => {
    const scene = read(key);
    expect(scene.look).toBe("box");
    expect(scene.balls).toEqual(key.bag.balls);
    expect(scene.options?.map((option) => option.id)).toEqual(["1", "6", "7", "9"]);
    expect([scene.out, scene.choose]).toEqual([true, true]);
    expect(scene.goal).toEqual({ unlucky: { k: 1, of: "blue" } });
    const bare = read({ bag: key.bag });
    expect([bare.options, bare.out, bare.choose, bare.goal]).toEqual([null, false, false, null]);
  });

  test("names the colours of the line and the three the topic adds", () => {
    expect(colors).toEqual([
      ...["red", "orange", "yellow", "green", "blue", "purple", "pink", "white"],
      ...["brown", "black", "gray"],
    ]);
  });

  test("reads what a goal wants: k with an optional of, or each", () => {
    expect(want({ k: 2 })).toEqual({ k: 2, of: null });
    expect(want({ k: 1, of: "blue" })).toEqual({ k: 1, of: "blue" });
    expect(want({ each: true })).toEqual({ each: ["red", "blue", "yellow"] });
    expect(want({ each: ["yellow", "red"] })).toEqual({ each: ["yellow", "red"] });
    const message = "each alone, or k with an optional of";
    expect(want({ k: 1, each: true })).toEqual([{ path: "/w", message }]);
    expect(want({ of: "red" })).toEqual([{ path: "/w", message }]);
    expect(want({ each: false })).toEqual([
      { path: "/w/each", message: "true, or a list of colours of the bag" },
    ]);
    expect(want({ each: ["red", "red"] })).toEqual([
      { path: "/w/each/1", message: "a colour named once" },
    ]);
    expect(want({ each: ["white"] })).toEqual([
      { path: "/w/each/0", message: "a colour of the bag" },
    ]);
    expect(want({ each: [] })).toHaveLength(1);
    expect(want({ k: 0 })).toEqual([{ path: "/w/k", message: "a whole number from 1 to 12" }]);
    expect(want({ k: 1, of: "white" })).toEqual([
      { path: "/w/of", message: "a colour of the bag" },
    ]);
    expect(want({ k: 1, of: "violet" })).toHaveLength(1);
    expect(want({ k: 1, to: "red" })).toHaveLength(1);
    // With no bag read, a colour is held to the list alone, and every colour of it is none.
    const errors: { path: string; message: string }[] = [];
    expect(readWant({ each: true }, "/w", errors, undefined)).toBeUndefined();
    expect(readWant({ k: 1, of: "white" }, "/w", errors, undefined)).toEqual({ k: 1, of: "white" });
    expect(errors).toEqual([]);
  });

  test("refuses with a path for each error", () => {
    expect(errorsOf(null)).toEqual([{ path: "", message: "an object" }]);
    expect(errorsOf({})).toEqual([{ path: "", message: 'the member "bag" is missing' }]);
    expect(errorsOf({ ...key, shown: 1 })).toEqual([
      { path: "/shown", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ bag: { look: "sack", balls: [ball("red", 13), { color: "red" }] } })).toEqual(
      [
        { path: "/bag/look", message: "one of jar, box, basket" },
        { path: "/bag/balls/0/count", message: "a whole number from 1 to 12" },
        { path: "/bag/balls/1", message: 'the member "count" is missing' },
      ],
    );
    expect(errorsOf({ bag: { look: "jar", balls: [ball("red", 1), ball("red", 2)] } })).toEqual([
      { path: "/bag/balls/1/color", message: "a colour no other balls have" },
    ]);
    expect(
      errorsOf({
        bag: { look: "jar", balls: [ball("red", 12), ball("blue", 12), ball("pink", 1)] },
      }),
    ).toEqual([{ path: "/bag/balls", message: `at most ${maxBalls} balls in all` }]);
    expect(errorsOf({ ...key, options: [{ id: "A", label: "" }, ...opts(6, 6)] })).toEqual([
      { path: "/options/0/id", message: "an option's ID in kebab-case of 1 to 12 characters" },
      { path: "/options/0/label", message: "a text of 1 to 24 characters" },
      { path: "/options/2/id", message: "an option's ID of its own" },
    ]);
    expect(errorsOf({ ...key, options: [{ id: "1" }, ...opts(6)] })).toEqual([
      { path: "/options/0", message: 'the member "label" is missing' },
    ]);
    expect(errorsOf({ ...key, moves: ["out", "out"] })).toEqual([
      { path: "/moves/1", message: "a move named once" },
    ]);
    expect(errorsOf({ ...key, moves: ["draw"] })).toEqual([
      { path: "/moves/0", message: "one of out, choose" },
    ]);
    expect(errorsOf({ ...key, moves: [] })).toHaveLength(1);
    expect(errorsOf(without(key, "options"))).toEqual([
      { path: "/moves", message: "choose only where the scene lays options" },
    ]);
    expect(errorsOf({ ...key, moves: ["choose"] })).toEqual([
      { path: "/goal/unlucky", message: "unlucky only where the scene plays out" },
    ]);
    expect(errorsOf({ ...key, goal: { sure: { k: 1 } } })).toEqual([
      { path: "/goal/sure", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ ...key, goal: {} })).toEqual([
      { path: "/goal", message: "one goal, unlucky" },
    ]);
    expect(errorsOf({ ...key, goal: { unlucky: { k: 1, of: "white" } } })).toEqual([
      { path: "/goal/unlucky/of", message: "a colour of the bag" },
    ]);
    expect(errorsOf({ ...key, bag: [] })).toEqual([{ path: "/bag", message: "an object" }]);
  });
});

describe("the parts", () => {
  test("are the bag, each row with its balls, each box with its slots, then the options", () => {
    const scene = read({
      bag: { look: "jar", balls: [ball("green", 2), ball("yellow", 1)] },
      options: opts(1, 2),
    });
    expect(parts(scene).map((part) => part.id)).toEqual([
      ...["bag", "in-green", "in-green.1", "in-green.2", "in-yellow", "in-yellow.1"],
      ...["box-green", "box-green.1", "box-green.2", "box-yellow", "box-yellow.1"],
      ...["option-1", "option-2"],
    ]);
    expect(parts(scene)[3]).toEqual({ id: "in-green.2", of: "ball", color: "green", place: 2 });
    expect(parts(scene)[6]).toEqual({ id: "box-green", of: "box", color: "green" });
    expect(parts(scene).at(-1)).toEqual({ id: "option-2", of: "option", option: "2" });
    expect(parts(read({ bag: key.bag }))).toHaveLength(1 + 2 * (3 + 9));
  });
});

describe("the moves", () => {
  const scene = read(key);
  const start = boxes.start(scene);

  test("start with nothing out and nothing chosen, a member for what the scene plays", () => {
    expect(start).toEqual({ out: {}, chosen: null });
    expect(boxes.start(read({ ...key, moves: ["out"] }))).toEqual({ out: {} });
    expect(boxes.start(read(without(key, "moves", "goal")))).toEqual({});
  });

  test("take a ball of a colour out to its box, two orders one handful in the scene's order", () => {
    const one = play(scene, start, { out: "yellow" }, { out: "red" }, { out: "red" });
    const two = play(scene, start, { out: "red" }, { out: "yellow" }, { out: "red" });
    expect(one).toEqual(two);
    expect(Object.keys(one.out ?? {})).toEqual(["red", "yellow"]);
    expect(one).toEqual({ out: { red: 2, yellow: 1 }, chosen: null });
  });

  test("refuse a colour the bag lacks, none left, what is no move and what the scene does not play", () => {
    const yellows = play(scene, start, { out: "yellow" }, { out: "yellow" });
    expect(refusal(scene, yellows, { out: "yellow" })).toBe("none-left");
    expect(refusal(scene, start, { out: "white" })).toBe("no-colour");
    expect(refusal(scene, start, { out: "violet" })).toBe("no-colour");
    expect(refusal(scene, start, { out: 1 })).toBe("not-a-move");
    expect(refusal(scene, start, { out: "red", choose: "1" })).toBe("not-a-move");
    expect(refusal(scene, start, { draw: 1 })).toBe("not-a-move");
    expect(refusal(scene, start, null)).toBe("not-a-move");
    expect(refusal(scene, start, { choose: 7 })).toBe("not-a-move");
    expect(refusal(scene, start, { choose: "8" })).toBe("no-option");
    const look = read(without(key, "moves", "goal"));
    expect(refusal(look, {}, { out: "red" })).toBe("op-not-in-scene");
    expect(refusal(look, {}, { choose: "7" })).toBe("op-not-in-scene");
  });

  test("choose an option, move the choice, and let it go, keeping the balls out", () => {
    const out = play(scene, start, { out: "red" });
    const chosen = play(scene, out, { choose: "6" });
    expect(chosen).toEqual({ out: { red: 1 }, chosen: "6" });
    expect(play(scene, chosen, { choose: "7" }).chosen).toBe("7");
    expect(play(scene, chosen, { choose: "6" })).toEqual({ out: { red: 1 }, chosen: null });
  });

  test("list each colour with balls still in, in order, then each option", () => {
    expect(boxes.moves(scene, start)).toEqual([
      ...[{ out: "red" }, { out: "blue" }, { out: "yellow" }],
      ...["1", "6", "7", "9"].map((id) => ({ choose: id })),
    ]);
    const yellows = play(scene, start, { out: "yellow" }, { out: "yellow" });
    expect(boxes.moves(scene, yellows).slice(0, 2)).toEqual([{ out: "red" }, { out: "blue" }]);
    expect(boxes.moves(read(without(key, "moves", "goal")), {})).toEqual([]);
  });

  test("read a state from outside: a table no taps reach as none out, no option as none chosen", () => {
    expect(outOf(scene, { out: { red: 4, blue: 1 } })).toEqual(
      new Map([
        ["red", 4],
        ["blue", 1],
      ]),
    );
    for (const out of [
      { red: 5 },
      { red: 0 },
      { white: 1 },
      { red: 1.5 },
      { red: "1" },
      [],
      null,
    ]) {
      expect(outOf(scene, { out } as never).size).toBe(0);
    }
    expect(outOf(scene, null as never).size).toBe(0);
    expect(chosenOf(scene, { chosen: "8" })).toBeNull();
    expect(chosenOf(scene, { chosen: "7" })).toBe("7");
    expect(chosenOf(read({ ...key, options: undefined, moves: ["out"] }), { chosen: "7" })).toBe(
      null,
    );
  });
});

describe("the goal unlucky", () => {
  const holding = (members: object, out: Record<string, number>) =>
    holds(want(members) as never, new Map(Object.entries(out)) as never);

  test("holds what is wanted where the table has it", () => {
    expect(holding({ k: 1, of: "blue" }, { red: 4, yellow: 2 })).toBe(false);
    expect(holding({ k: 1, of: "blue" }, { blue: 1 })).toBe(true);
    expect(holding({ k: 2 }, { red: 1, blue: 1, yellow: 1 })).toBe(false);
    expect(holding({ k: 2 }, { red: 1, yellow: 2 })).toBe(true);
    expect(holding({ each: true }, { red: 4, blue: 3 })).toBe(false);
    expect(holding({ each: true }, { red: 1, blue: 1, yellow: 1 })).toBe(true);
    expect(holding({ each: ["red", "blue"] }, { red: 1, blue: 1 })).toBe(true);
  });

  test("is met where the table lacks it, its key the most balls out so, by the core of enumeration", () => {
    const scene = read(key);
    expect(boxes.hasGoal(scene)).toBe(true);
    expect(boxes.meets(scene, boxes.start(scene))).toBe(true);
    expect(boxes.meets(scene, { out: { red: 4, yellow: 2 }, chosen: null })).toBe(true);
    expect(boxes.meets(scene, { out: { blue: 1 }, chosen: null })).toBe(false);
    const proof = proofJson(prove(boxes, key, "0"));
    expect(proof).toMatchObject({ key: 6, asks: "max", ends: [{ out: { red: 4, yellow: 2 } }] });
    const look = read(without(key, "moves", "goal"));
    expect([boxes.hasGoal(look), boxes.meets(look, {})]).toEqual([false, false]);
    expect(boxes.asks?.(look)).toEqual({ key: "fewest" });
  });
});

describe("the limits", () => {
  const largest = (options: number) => ({
    bag: { look: "box", balls: [ball("brown", 8), ball("black", 8), ball("gray", 8)] },
    options: opts(...Array.from({ length: options }, (_, i) => i + 1)),
    moves: ["out", "choose"],
    goal: { unlucky: { k: 9 } },
  });

  test("hold the largest bag with five options a tap chooses, within half the work", () => {
    const graph = stateGraph(boxes, largest(5), "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(729 * 6);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 2);
    expect(proofJson(prove(boxes, largest(5), "0"))).toMatchObject({ key: 24, asks: "max" });
  });

  test("leave the largest bag with six options undecided", () => {
    expect(729 * 7).toBeGreaterThan(limit);
    expect(proofJson(prove(boxes, largest(6), "0"))).toEqual({ undecided: "limit" });
  });
});

describe("the schema", () => {
  test("is the file kinds/boxes/boxes.schema.json", async () => {
    const text = `${JSON.stringify(boxesSchema(), null, 2)}\n`;
    await expect(text).toMatchFileSnapshot("./boxes.schema.json");
  });

  test("names its version in its $id and keeps the conventions of the format's schemas", () => {
    expect(boxesSchema().$id).toBe(schemaId(version));
    expect(conventions(boxesSchema())).toEqual([]);
  });

  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(boxesSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  const goal = (unlucky: object) => ({ ...key, goal: { unlucky } });
  const balls = (...items: object[]) => ({ ...key, bag: { look: "box", balls: items } });

  // A scene, whether the schema takes it, and whether the kind reads it. The kind refuses some
  // that the schema takes — a colour twice, more than 24 balls, a colour of a goal the bag lacks,
  // two options of one ID —, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the key", key, true, true],
    ["a bag alone", { bag: key.bag }, true, true],
    ["no goal", without(key, "goal"), true, true],
    ["k of any colour", goal({ k: 2 }), true, true],
    ["each", goal({ each: true }), true, true],
    ["each named", goal({ each: ["red", "blue"] }), true, true],
    [
      "the colours the topic adds",
      without(balls(ball("brown", 1), ball("black", 1), ball("gray", 1)), "goal"),
      true,
      true,
    ],
    ["no bag", without(key, "bag"), false, false],
    ["a bag of no look", { ...key, bag: { look: "sack", balls: key.bag.balls } }, false, false],
    ["no balls", balls(), false, false],
    [
      "four colours",
      balls(...["red", "blue", "pink", "white"].map((c) => ball(c, 1))),
      false,
      false,
    ],
    ["13 of a colour", balls(ball("red", 13)), false, false],
    ["a colour of no name", balls(ball("violet", 1)), false, false],
    ["a ball with no count", balls({ color: "red" }), false, false],
    ["one option", { ...key, options: opts(1) }, false, false],
    ["a move of no kind", { ...key, moves: ["draw"] }, false, false],
    ["a move twice", { ...key, moves: ["out", "out"] }, false, false],
    ["choose with no options", without(key, "options"), false, false],
    ["a goal with no out", { ...key, moves: ["choose"] }, false, false],
    ["a goal of no name", { ...key, goal: { sure: { k: 1 } } }, false, false],
    ["k and each", goal({ k: 1, each: true }), false, false],
    ["of alone", goal({ of: "red" }), false, false],
    ["each false", goal({ each: false }), false, false],
    ["each twice a colour", goal({ each: ["red", "red"] }), false, false],
    ["k of 0", goal({ k: 0 }), false, false],
    ["a member no scene has", { ...key, draw: { label: "Take" } }, false, false],
    ["a colour twice", balls(ball("red", 1), ball("red", 2)), true, false],
    ["25 balls", balls(ball("red", 12), ball("blue", 12), ball("yellow", 1)), true, false],
    ["of a colour the bag lacks", goal({ k: 1, of: "white" }), true, false],
    ["each of a colour the bag lacks", goal({ each: ["white"] }), true, false],
    ["two options of one ID", { ...key, options: opts(1, 1) }, true, false],
  ];

  test.each(samples)("%s: the schema %s, the kind %s", (_, scene, schema, kind) => {
    expect(sceneValid(scene)).toBe(schema);
    expect(boxes.read(scene).ok).toBe(kind);
  });

  test("takes the kind's moves, states and keys, and refuses others", () => {
    const scene = read(key);
    const state = play(scene, boxes.start(scene), { out: "red" }, { choose: "6" });
    expect(stateValid(state)).toBe(true);
    expect(stateValid(boxes.start(read({ bag: key.bag })))).toBe(true);
    expect(stateValid({ out: { violet: 1 } })).toBe(false);
    expect(stateValid({ out: { red: 0 } })).toBe(false);
    expect(stateValid({ out: {}, chosen: null })).toBe(true);
    for (const move of boxes.moves(scene, state)) expect(moveValid(move)).toBe(true);
    expect(moveValid({ out: "gray" })).toBe(true);
    expect(moveValid({ out: "red", choose: "6" })).toBe(false);
    expect(moveValid({ draw: 1 })).toBe(false);
    expect(keyValid(6)).toBe(true);
    expect(keyValid("unreachable")).toBe(true);
    expect(keyValid(-1)).toBe(false);
  });
});

test("the handles file is the shell's handles, as they are, until the kind's drawing adds its own", () => {
  expect(handles).toEqual(shell);
});
