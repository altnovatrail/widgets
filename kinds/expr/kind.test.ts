import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import { cardPart, opOf, opText, runOf, tell } from "./chain.ts";
import handles from "./expr.handles.json" with { type: "json" };
import { expr, limit } from "./index.ts";
import { chosenOf, filledOf, type Move, type Scene, type State, supposition } from "./kind.ts";
import type { ChainScene } from "./scene.ts";
import { exprSchema, schemaId, version } from "./schema.ts";

const read = (input: unknown): Scene => {
  const r = expr.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = expr.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = expr.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const refusal = (scene: Scene, state: State, move: unknown) => {
  const played = expr.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};

// The key of the lesson of rules: "+5, then -3, and 12 came out".
const key = {
  chain: { ops: ["+5", "-3"], tiles: ["?", null, 12] },
  box: [9, 10, 12, 15, 20],
  goal: { tile: "tile-1" },
};

// Its fourth step: the machine turned round, the op cards in the row of options.
const turnedKey = {
  chain: { ops: ["+5", "-3"], tiles: ["?", null, 12] },
  turned: [null, null],
  box: ["+3", "-3", "+5", "-5"],
  goal: { turned: true },
};

// The fork: "-4, then +6, and 13 came out".
const fork = { chain: { ops: ["-4", "+6"], tiles: ["?", null, 13] }, suppose: true };

// The key as the lesson lays it, one scene for its four steps: the turned machine under the chain,
// the numbers to choose and operations, the tile in asked.
const lessonKey = {
  chain: { ops: ["+5", "-3"], tiles: ["?", null, 12] },
  turned: [null, null],
  box: [9, 10, 15, 20, "+3", "-3", "-5"],
  goal: { tile: "tile-1" },
};

// A scene with one member left out.
const without = (scene: object, member: string) =>
  Object.fromEntries(Object.entries(scene).filter(([name]) => name !== member));

describe("the chain", () => {
  test("reads an operation's text into its signed number and writes it back", () => {
    expect(["+5", "-3", "+10", "-1"].map(opOf)).toEqual([5, -3, 10, -1]);
    for (const text of ["5", "+0", "-11", "+05", "−3", 3, null]) expect(opOf(text)).toBeUndefined();
    expect([5, -3, 10].map(opText)).toEqual(["+5", "-3", "+10"]);
    expect([15, 0, "+3", "-3", "+10"].map(cardPart)).toEqual([
      "box-15",
      "box-0",
      "box-add-3",
      "box-take-3",
      "box-add-10",
    ]);
  });

  test("tells every tile from a number given, back from the tile out or forward from the tile in", () => {
    expect(tell([5, -3], ["?", null, 12])).toEqual({ tiles: [10, 15, 12], ops: [5, -3] });
    expect(tell([5, -8, 6], ["?", null, null, 17])).toEqual({
      tiles: [14, 19, 11, 17],
      ops: [5, -8, 6],
    });
    expect(tell([4, 7, -6], [5, null, "?", 10])).toEqual({
      tiles: [5, 9, 16, 10],
      ops: [4, 7, -6],
    });
    expect(tell([6], [9, "?"])).toEqual({ tiles: [9, 15], ops: [6] });
  });

  test("tells a box asked by a number on each side of it", () => {
    expect(tell([null], [8, 14])).toEqual({ tiles: [8, 14], ops: [6] });
    expect(tell([8, null], [7, null, 12])).toEqual({ tiles: [7, 15, 12], ops: [8, -3] });
    expect(tell([7, null, -4], [6, null, null, 15])).toEqual({
      tiles: [6, 13, 19, 15],
      ops: [7, 6, -4],
    });
  });

  test("refuses a chain nothing tells, numbers that disagree or leave 0 to 20, a box past its step", () => {
    expect(tell([5], [null, "?"])).toEqual({
      at: "tiles",
      message: "a number given on each side of a box asked, or on the chain",
    });
    expect(tell([null, 3], [5, null, null])).toMatchObject({ at: "tiles" });
    expect(tell([null, 3], [5, null, 9])).toEqual({ tiles: [5, 6, 9], ops: [1, 3] });
    expect(tell([5], [1, 7])).toEqual({
      at: "tiles",
      message: "given numbers the boxes make of one another",
    });
    expect(tell([-6], ["?", 18])).toMatchObject({ message: /from 0 to 20/ });
    expect(tell([-4], [3, null])).toMatchObject({ message: /from 0 to 20/ });
    expect(tell([null], [4, 4])).toEqual({
      at: "ops",
      message: "a box asked that adds or takes away 1 to 10",
    });
    expect(tell([null], [2, 13])).toMatchObject({ at: "ops" });
  });

  test("runs a fork's number through the boxes, ringing the box that leaves 0 to 20 or the tile out", () => {
    // The fork of the lesson: 3 takes 4 it does not have, 15 comes out at 17, not 13, 11 fits.
    expect(runOf([-4, 6], ["?", null, 13], 3)).toEqual({ tiles: [3, null, null], ring: "op-1" });
    expect(runOf([-4, 6], ["?", null, 13], 15)).toEqual({ tiles: [15, 11, 17], ring: "tile-3" });
    expect(runOf([-4, 6], ["?", null, 13], 11)).toEqual({ tiles: [11, 7, 13], ring: null });
    // A middle tile given rings first, and the run goes on past it.
    expect(runOf([5, 5], [null, 9, 20], 5)).toEqual({ tiles: [5, 10, 15], ring: "tile-2" });
    expect(runOf([5, 5], [null, null, 20], 12)).toEqual({ tiles: [12, 17, null], ring: "op-2" });
  });
});

describe("the reading", () => {
  test("tells the chain and lists its places to fill, along it and then the turned machine", () => {
    const scene = read(turnedKey) as ChainScene;
    expect(scene.told).toEqual({ tiles: [10, 15, 12], ops: [5, -3] });
    expect(scene.places).toEqual([
      { part: "tile-1", takes: "number" },
      { part: "tile-2", takes: "number" },
      { part: "turn-op-1", takes: "op" },
      { part: "turn-op-2", takes: "op" },
    ]);
    expect(
      (read({ chain: { ops: ["+8", "?"], tiles: [7, null, 12] } }) as ChainScene).places,
    ).toEqual([
      { part: "tile-2", takes: "number" },
      { part: "op-2", takes: "op" },
    ]);
    expect(read({ chain: { ops: ["+6"], tiles: [9, "?"] } })).toMatchObject({
      box: [],
      turned: null,
      suppose: false,
      goal: null,
    });
  });

  test("refuses what the schema says, at its place", () => {
    expect(errorsOf([])).toEqual([{ path: "", message: "an object" }]);
    expect(errorsOf({})).toEqual([{ path: "", message: "one member of chain, rules, walk" }]);
    expect(errorsOf({ ...key, more: 1 })).toEqual([
      { path: "/more", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ chain: { ops: [], tiles: [1] } }).map((e) => e.path)).toEqual([
      "/chain/ops",
      "/chain/tiles",
    ]);
    expect(errorsOf({ chain: { ops: ["5", "+11"], tiles: [21, -1, "x"] } })).toEqual([
      { path: "/chain/ops/0", message: 'an operation, "+1" to "+10" or "-1" to "-10", or "?"' },
      { path: "/chain/ops/1", message: 'an operation, "+1" to "+10" or "-1" to "-10", or "?"' },
      { path: "/chain/tiles/0", message: 'a number from 0 to 20, "?" or null' },
      { path: "/chain/tiles/1", message: 'a number from 0 to 20, "?" or null' },
      { path: "/chain/tiles/2", message: 'a number from 0 to 20, "?" or null' },
    ]);
    expect(errorsOf({ ...key, box: [21, "+0", "x"] })).toEqual([
      {
        path: "/box/0",
        message: 'a number from 0 to 20, or an operation, "+1" to "+10" or "-1" to "-10"',
      },
    ]);
    expect(errorsOf({ ...key, box: [] })).toEqual([
      { path: "/box", message: "an array of 1 to 8 items" },
    ]);
    expect(errorsOf({ ...key, suppose: 1 })).toEqual([
      { path: "/suppose", message: "true or false" },
    ]);
    expect(errorsOf({ ...turnedKey, turned: [null, 3] })).toEqual([
      { path: "/turned/1", message: 'an operation, "+1" to "+10" or "-1" to "-10"' },
    ]);
    expect(errorsOf({ ...turnedKey, turned: "-5" })).toEqual([
      { path: "/turned", message: "an array of 1 to 3 items" },
    ]);
    expect(errorsOf({ ...key, goal: { tile: "tile-1", run: true } })).toEqual([
      { path: "/goal", message: "one member of tile, op, turned, run" },
    ]);
    expect(errorsOf({ ...key, goal: {} })).toEqual([
      { path: "/goal", message: "one member of tile, op, turned, run" },
    ]);
    expect(errorsOf({ ...key, goal: { run: 1 } })).toEqual([
      { path: "/goal/run", message: "true" },
    ]);
    expect(errorsOf({ ...key, goal: "tile-1" })).toEqual([{ path: "/goal", message: "an object" }]);
  });

  test("refuses what the schema cannot say", () => {
    expect(errorsOf({ chain: { ops: ["+5"], tiles: [1, 6, 11] } })).toEqual([
      { path: "/chain/tiles", message: "one tile more than the boxes" },
    ]);
    expect(errorsOf({ chain: { ops: ["?", "+1"], tiles: ["?", 4, 5] } })).toEqual([
      { path: "/chain", message: 'a chain that asks one tile or box at most, by "?"' },
    ]);
    expect(errorsOf({ chain: { ops: ["+5"], tiles: [null, null] } })).toEqual([
      {
        path: "/chain/tiles",
        message: "a number given on each side of a box asked, or on the chain",
      },
    ]);
    expect(errorsOf({ chain: { ops: ["+5", "+9"], tiles: [10, null, null] } })).toEqual([
      { path: "/chain/tiles", message: "boxes that keep every number from 0 to 20" },
    ]);
    expect(errorsOf({ chain: { ops: ["?"], tiles: [3, 3] } })).toEqual([
      { path: "/chain/ops", message: "a box asked that adds or takes away 1 to 10" },
    ]);
    expect(errorsOf({ ...turnedKey, turned: ["+5", null] })).toEqual([
      { path: "/turned/0", message: "the opposite of the box above it" },
    ]);
    expect(errorsOf({ ...turnedKey, turned: [null] })).toEqual([
      { path: "/turned", message: "a turned box under each box" },
    ]);
    expect(
      errorsOf({
        chain: { ops: ["+1", "+1", "+1"], tiles: [1, null, null, null] },
        turned: [null, null, null],
      }),
    ).toEqual([{ path: "", message: "a chain of at most 4 places to fill" }]);
    expect(errorsOf({ ...key, goal: { tile: "tile-3" } })).toEqual([
      { path: "/goal", message: "a tile asked or left empty" },
    ]);
    expect(errorsOf({ ...key, goal: { op: "op-1" } })).toEqual([
      { path: "/goal", message: "the box asked" },
    ]);
    expect(errorsOf({ ...key, goal: { turned: true } })).toEqual([
      { path: "/goal", message: "a turned machine, which the goal fills" },
    ]);
    expect(errorsOf({ ...key, box: [9, 12, 15, 20] })).toEqual([
      { path: "/box", message: "a box that holds the goal's answer" },
    ]);
    expect(errorsOf(without(key, "box"))).toEqual([
      { path: "/box", message: "a box that holds the goal's answer" },
    ]);
    expect(errorsOf({ ...key, box: [9, 10, 9] })).toEqual([
      { path: "/box/2", message: "a card the box holds once" },
    ]);
    const fork = "a chain whose tile in is asked or empty and whose boxes are known";
    expect(errorsOf({ chain: { ops: ["+5"], tiles: [3, "?"] }, suppose: true })).toEqual([
      { path: "/suppose", message: fork },
    ]);
    expect(errorsOf({ chain: { ops: ["?"], tiles: [null, 3] }, suppose: true })).toMatchObject([
      { path: "/chain/tiles" },
    ]);
    expect(errorsOf({ chain: { ops: ["+5", "?"], tiles: [null, 6, 3] }, suppose: true })).toEqual([
      { path: "/suppose", message: fork },
    ]);
  });
});

describe("the moves", () => {
  const scene = read(key);
  const start = expr.start(scene);

  test("start with nothing filled and nothing chosen, a fork with nothing supposed", () => {
    expect(start).toEqual({ filled: {}, chosen: null });
    expect(expr.start(read(fork))).toEqual({ filled: {}, chosen: null, supposed: null });
  });

  test("fill a place in place of the card before, the places in order, the same card taking it off", () => {
    const state = play(
      scene,
      start,
      { fill: { at: "tile-2", card: 9 } },
      { fill: { at: "tile-1", card: 10 } },
      { fill: { at: "tile-2", card: 15 } },
    );
    expect(state).toEqual({ filled: { "tile-1": 10, "tile-2": 15 }, chosen: null });
    // A lesson's panel has no undo of the widget's: the card a place holds, put again, comes off.
    expect(play(scene, state, { fill: { at: "tile-1", card: 10 } })).toEqual({
      filled: { "tile-2": 15 },
      chosen: null,
    });
    expect(
      play(
        scene,
        play(scene, start, { choose: 9 }),
        { fill: { at: "tile-2", card: 9 } },
        { fill: { at: "tile-2", card: 9 } },
      ),
    ).toEqual(start);
    const turned = read(turnedKey);
    expect(
      play(
        turned,
        expr.start(turned),
        { fill: { at: "turn-op-2", card: "+3" } },
        { fill: { at: "turn-op-1", card: "-5" } },
      ),
    ).toEqual({ filled: { "turn-op-1": "-5", "turn-op-2": "+3" }, chosen: null });
  });

  test("let the card chosen go at a fill, so a state a lesson compares whole holds no choice", () => {
    const k = read(lessonKey);
    const chosen = play(k, expr.start(k), { choose: 20 });
    expect(play(k, chosen, { fill: { at: "tile-2", card: 15 } })).toEqual({
      filled: { "tile-2": 15 },
      chosen: null,
    });
    // The 10 chosen on step 3 goes with step 4's first fill: the state is the one step 4 expects.
    const third = play(k, expr.start(k), { fill: { at: "tile-2", card: 15 } }, { choose: 10 });
    expect(
      play(
        k,
        third,
        { fill: { at: "turn-op-1", card: "-5" } },
        { fill: { at: "turn-op-2", card: "+3" } },
      ),
    ).toEqual({ filled: { "tile-2": 15, "turn-op-1": "-5", "turn-op-2": "+3" }, chosen: null });
  });

  test("choose a card, another in its place, and let the one chosen go", () => {
    const chosen = play(scene, start, { choose: 9 }, { choose: 10 });
    expect(chosen).toEqual({ filled: {}, chosen: 10 });
    expect(play(scene, chosen, { choose: 10 })).toEqual(start);
  });

  test("refuse what is no move, no place, a place given, a card the box lacks and a wrong card", () => {
    for (const move of [
      null,
      "fill",
      { fill: { at: "tile-1" } },
      { fill: { at: 1, card: 10 } },
      { fill: { at: "tile-1", card: 1.5 } },
      { fill: { at: "tile-1", card: 10, more: 1 } },
      { choose: null },
      { choose: 1.5 },
      { suppose: 3 },
      { suppose: { number: 1.5 } },
      { suppose: { number: 3, more: 1 } },
      { look: "front" },
      { choose: 10, fill: { at: "tile-1", card: 10 } },
    ]) {
      expect(refusal(scene, start, move), JSON.stringify(move)).toBe("not-a-move");
    }
    for (const part of ["tile-4", "tile-0", "op-3", "turn-op-1", "box-10", "tile-01"]) {
      expect(refusal(scene, start, { fill: { at: part, card: 10 } }), part).toBe("no-place");
    }
    expect(refusal(scene, start, { fill: { at: "tile-3", card: 10 } })).toBe("given");
    expect(refusal(scene, start, { fill: { at: "op-1", card: "+5" } })).toBe("given");
    expect(refusal(scene, start, { fill: { at: "tile-1", card: 11 } })).toBe("not-in-box");
    expect(refusal(scene, start, { choose: 11 })).toBe("not-in-box");
    expect(refusal(scene, start, { choose: "+5" })).toBe("not-in-box");
    expect(refusal(scene, start, { suppose: { number: 3 } })).toBe("op-not-in-scene");
    const turned = read(turnedKey);
    const begun = expr.start(turned);
    expect(refusal(turned, begun, { fill: { at: "turn-op-1", card: "+4" } })).toBe("not-in-box");
    expect(refusal(turned, begun, { fill: { at: "tile-1", card: "+3" } })).toBe("wrong-card");
    const both = read({ ...turnedKey, box: [10, "-5"] });
    expect(refusal(both, expr.start(both), { fill: { at: "turn-op-1", card: 10 } })).toBe(
      "wrong-card",
    );
    const given = read({ ...turnedKey, turned: ["-5", null] });
    expect(refusal(given, expr.start(given), { fill: { at: "turn-op-1", card: "-5" } })).toBe(
      "given",
    );
  });

  test("suppose a number in the tile in, the same again leaving it, and clear it by the next move", () => {
    const scene = read({ ...fork, box: [3, 11, 15] });
    const start = expr.start(scene);
    const supposed = play(scene, start, { suppose: { number: 15 } });
    expect(supposed).toEqual({ filled: {}, chosen: null, supposed: 15 });
    expect(play(scene, supposed, { suppose: { number: 15 } })).toEqual(supposed);
    expect(supposition(scene, supposed)).toEqual({
      number: 15,
      tiles: [15, 11, 17],
      ring: "tile-3",
    });
    expect(supposition(scene, play(scene, start, { suppose: { number: 3 } }))).toEqual({
      number: 3,
      tiles: [3, null, null],
      ring: "op-1",
    });
    expect(supposition(scene, play(scene, start, { suppose: { number: 11 } }))?.ring).toBeNull();
    expect(supposition(scene, start)).toBeNull();
    expect(play(scene, supposed, { choose: 3 })).toEqual({ filled: {}, chosen: 3, supposed: null });
    expect(play(scene, supposed, { fill: { at: "tile-1", card: 11 } })).toEqual({
      filled: { "tile-1": 11 },
      chosen: null,
      supposed: null,
    });
    expect(refusal(scene, start, { suppose: { number: 21 } })).toBe("not-a-number");
    expect(refusal(scene, start, { suppose: { number: -1 } })).toBe("not-a-number");
  });

  test("read a state from outside, a member of no place, card or kind counting as none", () => {
    const outside = {
      filled: { "tile-1": 10, "tile-2": "+3", "tile-3": 12, "op-1": "+5", x: 9, "tile-9": 9 },
      chosen: 11,
    } as unknown as State;
    expect([...filledOf(scene, outside)]).toEqual([["tile-1", 10]]);
    expect(chosenOf(scene, outside)).toBeNull();
    expect(filledOf(scene, null as unknown as State).size).toBe(0);
    expect(chosenOf(scene, null as unknown as State)).toBeNull();
    expect(play(scene, outside, { choose: 9 })).toEqual({ filled: { "tile-1": 10 }, chosen: 9 });
    const forked = read(fork);
    expect(supposition(forked, { filled: {}, chosen: null, supposed: 25 })).toBeNull();
    expect(supposition(read(key), { filled: {}, chosen: null, supposed: 3 })).toBeNull();
  });

  test("list each card a place takes, the one there taking it off, each card chosen and number supposed", () => {
    const filled = play(scene, start, { fill: { at: "tile-1", card: 10 } });
    const moves = expr.moves(scene, filled);
    expect(moves.slice(0, 5)).toEqual([
      { fill: { at: "tile-1", card: 9 } },
      { fill: { at: "tile-1", card: 10 } },
      { fill: { at: "tile-1", card: 12 } },
      { fill: { at: "tile-1", card: 15 } },
      { fill: { at: "tile-1", card: 20 } },
    ]);
    expect(moves).toHaveLength(5 + 5 + 5);
    const forked = read(fork);
    const supposes = expr.moves(
      forked,
      play(forked, expr.start(forked), { suppose: { number: 4 } }),
    );
    expect(supposes).toHaveLength(20);
    expect(supposes).not.toContainEqual({ suppose: { number: 4 } });
    const turned = read({ ...turnedKey, box: [10, "-5"] });
    expect(expr.moves(turned, expr.start(turned))).toEqual([
      { fill: { at: "tile-1", card: 10 } },
      { fill: { at: "tile-2", card: 10 } },
      { fill: { at: "turn-op-1", card: "-5" } },
      { fill: { at: "turn-op-2", card: "-5" } },
      { choose: 10 },
      { choose: "-5" },
    ]);
  });
});

describe("the goals", () => {
  test("of a tile: met by its number put there or, with nothing put there, its card chosen", () => {
    const scene = read(key);
    const start = expr.start(scene);
    expect(expr.hasGoal(scene)).toBe(true);
    expect(expr.meets(scene, start)).toBe(false);
    expect(expr.meets(scene, play(scene, start, { choose: 10 }))).toBe(true);
    expect(expr.meets(scene, play(scene, start, { fill: { at: "tile-1", card: 10 } }))).toBe(true);
    const wrong = play(scene, start, { fill: { at: "tile-1", card: 20 } }, { choose: 10 });
    expect(expr.meets(scene, wrong)).toBe(false);
    expect(expr.meets(scene, play(scene, start, { fill: { at: "tile-2", card: 15 } }))).toBe(false);
    expect(proofJson(prove(expr, key, "0"))).toEqual({
      key: 10,
      asks: "value",
      witness: { tiles: [10, 15, 12], ops: [5, -3] },
    });
  });

  test("of an empty tile: its number, told by the chain, met as the tile asked is", () => {
    // The key's second step asks the middle tile, a goal of its own on the key's one scene.
    const middle = { ...lessonKey, goal: { tile: "tile-2" } };
    const scene = read(middle);
    const start = expr.start(scene);
    expect(expr.meets(scene, start)).toBe(false);
    expect(expr.meets(scene, play(scene, start, { fill: { at: "tile-2", card: 15 } }))).toBe(true);
    expect(expr.meets(scene, play(scene, start, { fill: { at: "tile-2", card: 9 } }))).toBe(false);
    expect(expr.meets(scene, play(scene, start, { fill: { at: "tile-1", card: 10 } }))).toBe(false);
    expect(expr.meets(scene, play(scene, start, { choose: 15 }))).toBe(true);
    expect(proofJson(prove(expr, middle, "0"))).toEqual({
      key: 15,
      asks: "value",
      witness: { tiles: [10, 15, 12], ops: [5, -3] },
    });
  });

  test("of a box: its operation's signed number, met by its card", () => {
    const sticker = {
      chain: { ops: ["+8", "?"], tiles: [7, null, 12] },
      box: ["-7", "+3", "-3", "+8", "-4"],
      goal: { op: "op-2" },
    };
    const scene = read(sticker);
    expect(expr.meets(scene, play(scene, expr.start(scene), { choose: "-3" }))).toBe(true);
    expect(
      expr.meets(scene, play(scene, expr.start(scene), { fill: { at: "op-2", card: "-3" } })),
    ).toBe(true);
    expect(expr.meets(scene, play(scene, expr.start(scene), { choose: "+3" }))).toBe(false);
    expect(proofJson(prove(expr, sticker, "0"))).toEqual({
      key: -3,
      asks: "value",
      witness: { tiles: [7, 15, 12], ops: [8, -3] },
    });
  });

  test("of the turned machine: each turned box the opposite of its box, the fewest fills", () => {
    const scene = read(turnedKey);
    const done = play(
      scene,
      expr.start(scene),
      { fill: { at: "turn-op-1", card: "-5" } },
      { fill: { at: "turn-op-2", card: "+3" } },
    );
    expect(expr.meets(scene, done)).toBe(true);
    expect(expr.meets(scene, play(scene, done, { fill: { at: "turn-op-2", card: "-3" } }))).toBe(
      false,
    );
    expect(proofJson(prove(expr, turnedKey, "0"))).toMatchObject({ key: 2, ends: [done] });
    const given = { ...turnedKey, turned: ["-5", null] };
    expect(proofJson(prove(expr, given, "0"))).toMatchObject({ key: 1 });
    expect(proofJson(prove(expr, { ...turnedKey, box: ["+3", "-3"] }, "0"))).toMatchObject({
      key: "unreachable",
    });
  });

  test("of the run: every tile left to fill holding its number", () => {
    const run = { ...key, goal: { run: true } };
    const scene = read(run);
    const done = play(
      scene,
      expr.start(scene),
      { fill: { at: "tile-1", card: 10 } },
      { fill: { at: "tile-2", card: 15 } },
    );
    expect(expr.meets(scene, done)).toBe(true);
    expect(expr.meets(scene, play(scene, expr.start(scene), { choose: 10 }))).toBe(false);
    expect(proofJson(prove(expr, run, "0"))).toMatchObject({ key: 2, ends: [done] });
  });

  test("none: nothing to prove", () => {
    const scene = read(fork);
    expect(expr.hasGoal(scene)).toBe(false);
    expect(expr.meets(scene, expr.start(scene))).toBe(false);
    expect(proofJson(prove(expr, fork, "0"))).toEqual({ undecided: "no-goal" });
  });
});

describe("the limits", () => {
  test("hold a task's three tiles beside five numbers, a fork beside them, and not eight cards on four places", () => {
    const back = {
      chain: { ops: ["+5", "-8", "+6"], tiles: ["?", null, null, 17] },
      box: [7, 11, 14, 16, 19],
      goal: { tile: "tile-1" },
    };
    const graph = stateGraph(expr, back, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(6 ** 4);
    expect(6 ** 4).toBeLessThanOrEqual(limit);
    const forked = stateGraph(expr, { ...fork, box: [3, 11, 15] }, "0");
    expect(forked.ok && forked.graph.nodes.length).toBe(4 * 4 * 4 * 22);
    const wide = {
      chain: { ops: ["+1", "+1"], tiles: [null, null, 5] },
      turned: [null, null],
      box: [1, 2, 3, 4, "-1", "+1", "-2", "+2"],
      goal: { run: true },
    };
    expect(proofJson(prove(expr, wide, "0"))).toEqual({ undecided: "limit" });
  });

  test("hold the lesson's key, its four places beside seven cards, and pass it with the 12 a card too", () => {
    const graph = stateGraph(expr, lessonKey, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(5 * 5 * 4 * 4 * 8);
    expect(5 * 5 * 4 * 4 * 8).toBeLessThanOrEqual(limit);
    // Its step 4 asks the turned machine from the 15 put: two fills.
    const fourth = { ...lessonKey, chain: { ops: ["+5", "-3"], tiles: ["?", 15, 12] } };
    expect(proofJson(prove(expr, { ...fourth, goal: { turned: true } }, "0"))).toMatchObject({
      key: 2,
    });
    // The 12 on the tile out as a card too: eight cards beside the four places pass the limit.
    const twelve = { ...lessonKey, box: [9, 10, 12, 15, 20, "+3", "-3", "-5"] };
    expect(proofJson(prove(expr, twelve, "0"))).toEqual({ undecided: "limit" });
  });
});

describe("the schema", () => {
  test("is the file kinds/expr/expr.schema.json", async () => {
    const text = `${JSON.stringify(exprSchema(), null, 2)}\n`;
    await expect(text).toMatchFileSnapshot("./expr.schema.json");
  });

  test("names its version in its $id and keeps the conventions of the format's schemas", () => {
    expect(exprSchema().$id).toBe(schemaId(version));
    expect(conventions(exprSchema())).toEqual([]);
  });

  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(exprSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  // A scene, whether the schema takes it, and whether the kind reads it. The kind refuses some
  // that the schema takes — numbers that disagree, a goal of a given tile —, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the key of the lesson", key, true, true],
    ["its fourth step", turnedKey, true, true],
    ["the fork", fork, true, true],
    [
      "a box asked",
      { chain: { ops: ["?"], tiles: [8, 14] }, box: ["+6"], goal: { op: "op-1" } },
      true,
      true,
    ],
    [
      "a chain alone",
      { chain: { ops: ["+1", "+1", "+1"], tiles: [0, null, null, 3] } },
      true,
      true,
    ],
    [
      "four boxes",
      { chain: { ops: ["+1", "+1", "+1", "+1"], tiles: [0, 1, 2, 3, 4] } },
      false,
      false,
    ],
    ["a box of nothing", { chain: { ops: ["+0"], tiles: [0, 0] } }, false, false],
    ["a box of eleven", { chain: { ops: ["-11"], tiles: [20, 9] } }, false, false],
    ["a tile of 21", { chain: { ops: ["+1"], tiles: [20, 21] } }, false, false],
    ["no chain", without(key, "chain"), false, false],
    ["a member more", { ...key, more: 1 }, false, false],
    ["a chain's member more", { ...key, chain: { ...key.chain, more: 1 } }, false, false],
    ["a goal of a tile with no box", without(key, "box"), false, false],
    ["a goal of the turned machine with none", without(turnedKey, "turned"), false, false],
    ["two goals", { ...key, goal: { tile: "tile-1", run: true } }, false, false],
    ["a goal of no tile", { ...key, goal: { tile: "tile-5" } }, false, false],
    ["a goal run false", { ...key, goal: { run: false } }, false, false],
    ["a card twice", { ...key, box: [9, 9, 10] }, false, false],
    ["nine cards", { ...key, box: [1, 2, 3, 4, 5, 6, 7, 8, 10] }, false, false],
    ["a turned box of a number", { ...turnedKey, turned: [5, null] }, false, false],
    ["a suppose not true or false", { ...fork, suppose: "yes" }, false, false],
    ["numbers that disagree", { chain: { ops: ["+5"], tiles: [1, 7] } }, true, false],
    ["a goal of an empty tile", { ...key, goal: { tile: "tile-2" } }, true, true],
    ["a goal of a given tile", { ...key, goal: { tile: "tile-3" } }, true, false],
    ["tiles as many as the boxes", { chain: { ops: ["+5", "+1"], tiles: [1, 6] } }, true, false],
    ["two asked", { chain: { ops: ["?"], tiles: ["?", 4] } }, true, false],
  ];

  test.each(samples)("%s", (_, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(expr.read(scene).ok).toBe(kind);
  });

  test("takes the moves, states and keys of the kind, and no other", () => {
    for (const move of [
      { fill: { at: "tile-1", card: 10 } },
      { fill: { at: "turn-op-2", card: "+3" } },
      { choose: "-5" },
      { choose: 0 },
      { suppose: { number: 20 } },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(true);
    }
    for (const move of [
      { fill: { at: "box-1", card: 10 } },
      { fill: { at: "tile-1", card: 21 } },
      { fill: { at: "tile-1" } },
      { choose: "+0" },
      { suppose: { number: 21 } },
      { suppose: 3 },
      { choose: 1, more: 1 },
      {},
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    for (const state of [
      { filled: {}, chosen: null },
      { filled: { "tile-2": 15, "turn-op-1": "-5" }, chosen: null },
      { filled: {}, chosen: "+3", supposed: 11 },
      { filled: {}, chosen: 9, supposed: null },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(true);
    }
    for (const state of [
      { filled: { "box-1": 3 }, chosen: null },
      { filled: { "tile-1": "x" }, chosen: null },
      { filled: {}, chosen: null, supposed: 21 },
      { filled: {} },
      { filled: {}, chosen: null, more: 1 },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
    for (const k of [10, -3, 0, 2, "unreachable"] as Json[]) expect(keyValid(k)).toBe(true);
    for (const k of [-11, 1.5, "untold", ["box-10"]] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(false);
    }
  });
});

test("the handles file opens with the shell's handles, as they are", () => {
  expect(handles.handles.slice(0, shell.handles.length)).toEqual(shell.handles);
});
