import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { scenes } from "../../scripts/games.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import { bagGraph, bagLine, drawn } from "./bag.ts";
import handles from "./boxes.handles.json" with { type: "json" };
import schema from "./boxes.schema.json" with { type: "json" };
import { bag as boxes, limit, workLimit } from "./index.ts";
import { chosenOf, holds, type Move, outOf, type Scene, type State } from "./kind.ts";
import { parts } from "./parts.ts";
import { type Color, colors, maxBalls, readWant } from "./scene.ts";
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

// The lesson's bag of the key, a box of 4 red, 3 blue and 2 yellow balls, Tom wanting a blue one,
// played by both moves.
const key = {
  bag: { look: "box", balls: [ball("red", 4), ball("blue", 3), ball("yellow", 2)] },
  options: opts(1, 6, 7, 9),
  moves: ["out", "choose"],
  goal: { unlucky: { k: 1, of: "blue" } },
};

// The key's box played by the bag alone: a tap on the button draws a ball.
const button = { label: "Take one without looking" };
const keyBag = {
  bag: key.bag,
  draw: button,
  options: key.options,
  moves: ["draw"],
  goal: { sure: { k: 1, of: "blue" } },
};

const without = (o: object, ...names: string[]) =>
  Object.fromEntries(Object.entries(o).filter(([name]) => !names.includes(name)));

const ones = (...names: Color[]) => ({ all: names.map((of) => ({ k: 1, of })) });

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
    expect(scene.goal).toEqual({ asks: "unlucky", want: { k: 1, of: "blue" } });
    expect(scene.draw).toBeNull();
    const bare = read({ bag: key.bag });
    expect([bare.options, bare.out, bare.draw, bare.choose, bare.goal]).toEqual([
      null,
      false,
      null,
      false,
      null,
    ]);
    const bag = read(keyBag);
    expect([bag.out, bag.draw, bag.choose]).toEqual([false, button, false]);
    expect(bag.goal).toEqual({ asks: "sure", want: { k: 1, of: "blue" } });
  });

  test("names the colours of the line and the three the topic adds", () => {
    expect(colors).toEqual([
      ...["red", "orange", "yellow", "green", "blue", "purple", "pink", "white"],
      ...["brown", "black", "gray"],
    ]);
  });

  test("reads what a goal wants: k with an optional of, each, or all its parts", () => {
    expect(want({ k: 2 })).toEqual({ k: 2, of: null });
    expect(want({ k: 1, of: "blue" })).toEqual({ k: 1, of: "blue" });
    expect(want({ each: true })).toEqual(ones("red", "blue", "yellow"));
    expect(want({ each: ["yellow", "red"] })).toEqual(ones("yellow", "red"));
    const both = [
      { k: 2, of: "red" },
      { k: 3, of: "blue" },
    ];
    expect(want({ all: both })).toEqual({ all: both });
    const message = "each, all or pair alone, or k with an optional of";
    for (const other of [
      { k: 1, each: true },
      { k: 1, all: both },
      { each: true, all: both },
      { of: "red", all: both },
      { of: "red" },
      {},
    ]) {
      expect(want(other)).toEqual([{ path: "/w", message }]);
    }
    expect(want({ all: "red" })).toHaveLength(1);
    expect(want({ all: both.slice(0, 1) })).toHaveLength(1);
    expect(want({ all: [...both, { k: 1, of: "yellow" }, { k: 1, of: "red" }] })).toHaveLength(1);
    expect(want({ all: [both[0], "blue"] })).toEqual([{ path: "/w/all/1", message: "an object" }]);
    expect(want({ all: [both[0], { of: "blue" }] })).toHaveLength(1);
    expect(want({ all: [both[0], { k: 1, of: "red" }] })).toEqual([
      { path: "/w/all/1/of", message: "a colour no other part has" },
    ]);
    expect(want({ all: [both[0], { k: 1, of: "white" }] })).toEqual([
      { path: "/w/all/1/of", message: "a colour of the bag" },
    ]);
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
    expect(errorsOf({ ...key, moves: ["fly"] })).toEqual([
      { path: "/moves/0", message: "one of out, draw, choose" },
    ]);
    expect(errorsOf({ ...key, moves: [] })).toHaveLength(1);
    expect(errorsOf(without(key, "options"))).toEqual([
      { path: "/moves", message: "choose only where the scene lays options" },
    ]);
    expect(errorsOf({ ...key, moves: ["choose"] })).toEqual([
      { path: "/goal/unlucky", message: "unlucky only where the scene plays out" },
    ]);
    expect(errorsOf({ ...key, goal: { lucky: { k: 1 } } })).toEqual([
      { path: "/goal/lucky", message: "no member of this name is allowed here" },
    ]);
    for (const goal of [{}, { unlucky: { k: 1 }, sure: { k: 1 } }]) {
      expect(errorsOf({ ...key, goal })).toEqual([
        { path: "/goal", message: "one goal, unlucky or sure" },
      ]);
    }
    expect(errorsOf(without(keyBag, "draw"))).toEqual([
      { path: "/moves", message: "draw only beside the button's words, draw" },
    ]);
    expect(errorsOf({ ...keyBag, moves: ["out"] })).toEqual([
      { path: "/draw", message: "the button's words only where the scene plays draw" },
    ]);
    expect(errorsOf(without(keyBag, "goal"))).toEqual([
      { path: "/moves", message: "draw only where the scene has a goal" },
    ]);
    expect(errorsOf({ ...keyBag, goal: { unlucky: { k: 1 } } })).toEqual([
      { path: "/goal/unlucky", message: "unlucky only where the scene plays out" },
    ]);
    expect(errorsOf({ ...keyBag, draw: { label: "" } })).toEqual([
      { path: "/draw/label", message: "a text of 1 to 24 characters" },
    ]);
    expect(errorsOf({ ...keyBag, draw: "Take" })).toEqual([
      { path: "/draw", message: "an object" },
    ]);
    expect(errorsOf({ ...keyBag, goal: { sure: { k: 1, of: "white" } } })).toEqual([
      { path: "/goal/sure/of", message: "a colour of the bag" },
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
    const ids = parts(read(keyBag)).map((part) => part.id);
    expect(ids.slice(-5)).toEqual(["draw", "option-1", "option-6", "option-7", "option-9"]);
    expect(parts(read(keyBag)).at(-5)).toEqual({ id: "draw", of: "draw" });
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
    expect(refusal(scene, start, { draw: 1 })).toBe("op-not-in-scene");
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
    const all = [
      { k: 2, of: "red" },
      { k: 2, of: "blue" },
    ];
    expect(holding({ all }, { red: 4, blue: 1, yellow: 2 })).toBe(false);
    expect(holding({ all }, { red: 1, blue: 3, yellow: 2 })).toBe(false);
    expect(holding({ all }, { red: 2, blue: 2 })).toBe(true);
  });

  test("of a wish of parts keeps the larger of its unlucky handfuls, each part's own", () => {
    const bag = { look: "box", balls: [ball("red", 6), ball("blue", 4), ball("green", 3)] };
    const asks = (unlucky: object) =>
      proofJson(prove(boxes, { bag, moves: ["out"], goal: { unlucky } }, "0"));
    const [red, blue] = [
      { k: 2, of: "red" },
      { k: 2, of: "blue" },
    ];
    expect(asks(red)).toMatchObject({ key: 8, ends: [{ out: { red: 1, blue: 4, green: 3 } }] });
    expect(asks(blue)).toMatchObject({ key: 10, ends: [{ out: { red: 6, blue: 1, green: 3 } }] });
    expect(asks({ all: [red, blue] })).toEqual(asks(blue));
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

describe("the bag's draw and the goal sure", () => {
  const scene = read(keyBag);
  const start = boxes.start(scene);
  const table = (state: State) => state.out;

  test("start with an empty table, the member out where the scene plays draw", () => {
    expect(start).toEqual({ out: {} });
    expect(boxes.start(read({ ...keyBag, moves: ["draw", "choose"] }))).toEqual({
      out: {},
      chosen: null,
    });
  });

  test("give the ball that keeps the blue one farthest away, the first in the scene's order on a tie", () => {
    const states: unknown[] = [];
    let state = start;
    for (let i = 0; i < 7; i++) {
      state = play(scene, state, { draw: 1 });
      states.push(table(state));
    }
    expect(states).toEqual([
      { red: 1 },
      { red: 2 },
      { red: 3 },
      { red: 4 },
      { red: 4, yellow: 1 },
      { red: 4, yellow: 2 },
      { red: 4, blue: 1, yellow: 2 },
    ]);
    expect(states.map((out) => boxes.meets(scene, { out } as State))).toEqual([
      ...Array(6).fill(false),
      true,
    ]);
    // Past the goal every ball is as good, so the first colour left comes.
    expect(table(play(scene, state, { draw: 1 }))).toEqual({ red: 4, blue: 2, yellow: 2 });
  });

  test("draw n balls as n draws of one, from any table, a choice kept", () => {
    for (let n = 1; n <= 9; n++) {
      const once = play(scene, start, { draw: n });
      const apart = play(scene, start, ...Array(n).fill({ draw: 1 }));
      expect(once).toEqual(apart);
    }
    const taps = read({ ...keyBag, moves: ["out", "draw", "choose"] });
    const blue = play(taps, boxes.start(taps), { out: "blue" }, { choose: "7" }, { draw: 2 });
    expect(blue).toEqual({ out: { red: 2, blue: 1 }, chosen: "7" });
  });

  test("refuse a draw of more balls than the bag holds, what is no draw, and a draw the scene does not play", () => {
    const six = play(scene, start, { draw: 6 });
    expect(refusal(scene, six, { draw: 4 })).toBe("empty");
    expect(refusal(scene, play(scene, six, { draw: 3 }), { draw: 1 })).toBe("empty");
    for (const draw of [0, -1, 25, 1.5, "1", null]) {
      expect(refusal(scene, start, { draw })).toBe("not-a-move");
    }
    expect(refusal(scene, start, { draw: 1, out: "red" })).toBe("not-a-move");
    expect(refusal(scene, start, { out: "red" })).toBe("op-not-in-scene");
    expect(refusal(scene, start, { choose: "7" })).toBe("op-not-in-scene");
  });

  test("list each colour, then the draw of one while a ball is left, then each option", () => {
    const all = read({ ...keyBag, moves: ["out", "draw", "choose"] });
    expect(boxes.moves(all, boxes.start(all))).toEqual([
      ...[{ out: "red" }, { out: "blue" }, { out: "yellow" }],
      { draw: 1 },
      ...["1", "6", "7", "9"].map((id) => ({ choose: id })),
    ]);
    expect(boxes.moves(scene, start)).toEqual([{ draw: 1 }]);
    expect(boxes.moves(scene, play(scene, start, { draw: 9 }))).toEqual([]);
  });

  test("prove sure by the core of games: the fewest balls, the bag's line and where it ends", () => {
    expect(boxes.asks?.(scene)).toMatchObject({ key: "game" });
    expect(proofJson(prove(boxes, keyBag, "0"))).toEqual({
      key: 7,
      witness: {
        line: ["red", "red", "red", "red", "yellow", "yellow", "blue"].map((answer) => ({
          move: { draw: 1 },
          answer,
        })),
      },
      ends: [{ out: { red: 4, blue: 1, yellow: 2 } }],
    });
    // A lucky tap meets the goal at once; the key is still the bag's.
    const lucky = { ...key, moves: ["out"], goal: { sure: { k: 1, of: "blue" } } };
    expect(boxes.meets(read(lucky), { out: { blue: 1 } })).toBe(true);
    expect(proofJson(prove(boxes, lucky, "0"))).toMatchObject({ key: 7 });
    // A scene with no table of its own still ends where the bag's line leaves the table.
    const chosen = { ...key, moves: ["choose"], goal: { sure: { k: 1, of: "blue" } } };
    const end = { out: { red: 4, blue: 1, yellow: 2 }, chosen: null };
    expect(proofJson(prove(boxes, chosen, "0"))).toMatchObject({ key: 7, ends: [end] });
    expect(boxes.meets(read(chosen), end)).toBe(true);
    const never = { bag: key.bag, goal: { sure: { k: 4, of: "blue" } } };
    expect(proofJson(prove(boxes, never, "0"))).toEqual({
      key: "unreachable",
      witness: { layers: [1, 3, 6, 9, 11, 11, 9, 6, 3, 1] },
      ends: [],
    });
  });

  test("give the bag's line from the table now, none once it holds it, unreachable where it never does", () => {
    expect(bagLine(scene, new Map())).toEqual([
      ...["red", "red", "red", "red", "yellow", "yellow", "blue"],
    ]);
    expect(bagLine(scene, new Map([["yellow", 2]]))).toEqual(["red", "red", "red", "red", "blue"]);
    expect(bagLine(scene, new Map([["blue", 1]]))).toEqual([]);
    const never = read({ bag: key.bag, goal: { sure: { k: 4, of: "blue" } } });
    expect(bagLine(never, new Map())).toBe("unreachable");
    const look = read({ bag: key.bag });
    expect([bagLine(look, new Map()), drawn(look, new Map(), 1), bagGraph(look)]).toEqual([
      null,
      null,
      null,
    ]);
    expect(drawn(scene, new Map(), 10)).toBeNull();
    expect(bagGraph(scene)).toBe(bagGraph(scene));
  });
});

describe("the kind's vectors of sure", () => {
  const dir = new URL("./vectors/", import.meta.url);
  const sure = readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .map((file) => [file, JSON.parse(readFileSync(new URL(file, dir), "utf8"))] as const)
    .filter(([, vector]) => vector.scene.goal?.sure !== undefined && "key" in vector.proof);

  test("hold the twenty tasks of the topic, each its task's key", () => {
    const course = scenes().filter((bag) => bag.key !== undefined);
    expect(course).toHaveLength(20);
    for (const { name, key: taskKey } of course) {
      const found = sure.find(([file]) => file === `${name}.json`);
      expect(found?.[1].proof.key, name).toBe(taskKey);
    }
  });

  test("hold each sure to its unlucky and one more, or unreachable where the handful is every ball", {
    timeout: 60_000,
  }, () => {
    expect(sure.length).toBeGreaterThanOrEqual(24);
    for (const [file, { scene, proof }] of sure) {
      const { draw: _, ...rest } = scene;
      const unlucky = proofJson(
        prove(boxes, { ...rest, moves: ["out"], goal: { unlucky: scene.goal.sure } }, "0"),
      ) as { key: number };
      const all = scene.bag.balls.reduce((sum: number, b: { count: number }) => sum + b.count, 0);
      expect(proof.key, file).toBe(unlucky.key === all ? "unreachable" : unlucky.key + 1);
    }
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

  test("hold the largest bag's game within the core's, its key one more than the handful", () => {
    const bag = {
      ...largest(5),
      draw: button,
      moves: ["out", "draw", "choose"],
      goal: { sure: { k: 3 } },
    };
    const game = bagGraph(read(bag));
    expect(game?.nodes.length).toBe(729);
    expect(proofJson(prove(boxes, bag, "0"))).toMatchObject({ key: 7, ends: [{ chosen: null }] });
  });

  const four = {
    bag: { look: "box", balls: ["red", "blue", "pink", "white"].map((c) => ball(c, 6)) },
    moves: ["out"],
  };
  const parts = {
    all: [
      { k: 6, of: "red" },
      { k: 6, of: "blue" },
      { k: 6, of: "pink" },
    ],
  };

  test("hold every bag of four colours where no tap chooses, by taps and by the bag's game", {
    timeout: 60_000,
  }, () => {
    const graph = stateGraph(boxes, { ...four, goal: { unlucky: parts } }, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(2_401);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 2);
    expect(bagGraph(read({ ...four, goal: { sure: parts } }))?.nodes.length).toBe(2_401);
    expect(proofJson(prove(boxes, { ...four, goal: { sure: parts } }, "0"))).toMatchObject({
      key: 24,
    });
    // No bag of four colours within the balls it holds has more states than four of six.
    let most = 0;
    for (let a = 1; a <= 12; a++)
      for (let b = 1; b <= 12; b++)
        for (let c = 1; c <= 12; c++) {
          const d = Math.min(12, maxBalls - a - b - c);
          if (d > 0) most = Math.max(most, (a + 1) * (b + 1) * (c + 1) * (d + 1));
        }
    expect(most).toBe(2_401);
    const chosen = { ...four, options: opts(1, 2), moves: ["out", "choose"] };
    expect(proofJson(prove(boxes, { ...chosen, goal: { unlucky: parts } }, "0"))).toEqual({
      undecided: "limit",
    });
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
  const two = [
    { k: 2, of: "red" },
    { k: 3, of: "blue" },
  ];
  const all = (parts: unknown) => goal({ all: parts });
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
    ["four colours", balls(...["red", "blue", "pink", "white"].map((c) => ball(c, 1))), true, true],
    [
      "five colours",
      balls(...["red", "blue", "pink", "white", "gray"].map((c) => ball(c, 1))),
      false,
      false,
    ],
    ["a wish of two parts", all(two), true, true],
    ["a wish of three parts", all([...two, { k: 1, of: "yellow" }]), true, true],
    ["a wish of one part", all(two.slice(1)), false, false],
    ["a wish of four parts", all([...two, ...two]), false, false],
    ["a part of any colour", all([{ k: 2 }, { k: 1, of: "red" }]), false, false],
    [
      "a part of no ball",
      all([
        { k: 0, of: "red" },
        { k: 1, of: "blue" },
      ]),
      false,
      false,
    ],
    ["parts and k", goal({ k: 1, all: two }), false, false],
    ["parts and each", goal({ each: true, all: two }), false, false],
    ["two parts of one colour", all([two[0], two[0]]), true, false],
    ["a part of a colour the bag lacks", all([two[0], { k: 1, of: "pink" }]), true, false],
    ["13 of a colour", balls(ball("red", 13)), false, false],
    ["a colour of no name", balls(ball("violet", 1)), false, false],
    ["a ball with no count", balls({ color: "red" }), false, false],
    ["one option", { ...key, options: opts(1) }, false, false],
    ["a move of no kind", { ...key, moves: ["fly"] }, false, false],
    ["the bag's draw", keyBag, true, true],
    ["sure on a bag to look at", { bag: key.bag, goal: { sure: { k: 2 } } }, true, true],
    ["sure with taps", { ...key, goal: { sure: { each: true } } }, true, true],
    ["draw with no button", without(keyBag, "draw"), false, false],
    ["draw with no goal", without(keyBag, "goal"), false, false],
    ["unlucky with draw alone", { ...keyBag, goal: { unlucky: { k: 1 } } }, false, false],
    ["the button with no draw", { ...keyBag, moves: ["out"] }, false, false],
    ["the button's empty words", { ...keyBag, draw: { label: "" } }, false, false],
    ["the button's words too long", { ...keyBag, draw: { label: "x".repeat(25) } }, false, false],
    ["two goals", { ...key, goal: { unlucky: { k: 1 }, sure: { k: 1 } } }, false, false],
    ["no goal named", { ...key, goal: {} }, false, false],
    ["a move twice", { ...key, moves: ["out", "out"] }, false, false],
    ["choose with no options", without(key, "options"), false, false],
    ["a goal with no out", { ...key, moves: ["choose"] }, false, false],
    ["a goal of no name", { ...key, goal: { lucky: { k: 1 } } }, false, false],
    ["k and each", goal({ k: 1, each: true }), false, false],
    ["of alone", goal({ of: "red" }), false, false],
    ["each false", goal({ each: false }), false, false],
    ["each twice a colour", goal({ each: ["red", "red"] }), false, false],
    ["k of 0", goal({ k: 0 }), false, false],
    ["a member no scene has", { ...key, shown: 1 }, false, false],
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
    expect(moveValid({ draw: 1 })).toBe(true);
    expect(moveValid({ draw: 24 })).toBe(true);
    for (const draw of [0, 25, 1.5, "1"]) expect(moveValid({ draw })).toBe(false);
    const bag = read(keyBag);
    for (const move of boxes.moves(bag, boxes.start(bag))) expect(moveValid(move)).toBe(true);
    expect(stateValid(play(bag, boxes.start(bag), { draw: 7 }))).toBe(true);
    expect(keyValid(6)).toBe(true);
    expect(keyValid("unreachable")).toBe(true);
    expect(keyValid(-1)).toBe(false);
  });
});

test("the handles file opens with the shell's handles, as they are", () => {
  expect(Object.keys(handles)).toEqual(Object.keys(shell));
  expect(handles.handles.slice(0, shell.handles.length)).toEqual(shell.handles);
});

test("the handles name a colour as the kind's schema does, and draw as many as a move draws", () => {
  const props = (name: string): Record<string, unknown> =>
    handles.handles.find((h) => h.name === name)?.inputSchema.properties ?? {};
  expect(props("out").color).toMatchObject({ enum: schema.$defs.color.enum });
  const [, draw] = schema.$defs.move.oneOf;
  expect(props("draw").count).toMatchObject({
    minimum: draw?.properties.draw?.minimum,
    maximum: draw?.properties.draw?.maximum,
  });
});
