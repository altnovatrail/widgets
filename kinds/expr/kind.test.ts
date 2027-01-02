import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import { apply, cardPart, type Op, opOf, opposite, opText, runOf, tell } from "./chain.ts";
import handles from "./expr.handles.json" with { type: "json" };
import { expr, limit, workLimit } from "./index.ts";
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

// The map's key of grade 2: "? → +6 → □ → double → 40", the turned machine under it.
const doubled = {
  chain: { ops: ["+6", "double"], tiles: ["?", null, 40] },
  turned: [null, null],
  box: [14, 20, 26, 34, "-6", "halve", "double"],
  goal: { tile: "tile-1" },
};

// The key of grade 3's lesson: "×3, then -14, and 40 came out", the turned machine under it.
const factored = {
  chain: { ops: ["×3", "-14"], tiles: ["?", null, 40] },
  turned: [null, null],
  box: [18, 26, 54, 162, "+14", "÷3", "×3"],
  goal: { tile: "tile-1" },
};

// Its fork: "÷4, then +40, and 60 came out", the numbers it supposes named.
const named = { chain: { ops: ["÷4", "+40"], tiles: ["?", null, 60] }, suppose: [200, 80, 400] };

// A scene with one member left out.
const without = (scene: object, member: string) =>
  Object.fromEntries(Object.entries(scene).filter(([name]) => name !== member));

describe("the chain", () => {
  test("reads an operation's text into its signed number and writes it back", () => {
    const texts = ["+5", "-3", "+10", "-1", "+10000", "-49", "×2", "×12", "÷4", "double", "halve"];
    const ops = [5, -3, 10, -1, 10000, -49, "×2", "×12", "÷4", "double", "halve"];
    expect(texts.map(opOf)).toEqual(ops);
    expect((ops as Op[]).map(opText)).toEqual(texts);
    const none = [
      "5",
      "+0",
      "-10001",
      "+05",
      "−3",
      3,
      null,
      "Double",
      "×1",
      "×13",
      "÷0",
      "x3",
      ":3",
    ];
    for (const text of none) {
      expect(opOf(text)).toBeUndefined();
    }
    expect([15, 0, 100, "+3", "-3", "+10", "+50", "double", "halve"].map(cardPart)).toEqual([
      "box-15",
      "box-0",
      "box-100",
      "box-add-3",
      "box-take-3",
      "box-add-10",
      "box-add-50",
      "box-double",
      "box-halve",
    ]);
    expect(["×3", "÷10", "×12"].map(cardPart)).toEqual([
      "box-times-3",
      "box-divide-10",
      "box-times-12",
    ]);
  });

  test("multiplies and divides whole numbers to 10 000, and undoes each box by its opposite", () => {
    expect([apply("double", 18), apply("halve", 36), apply(40, 60), apply(-6, 6)]).toEqual([
      36, 18, 100, 0,
    ]);
    expect([apply("×3", 18), apply("÷4", 200), apply("×10", 100), apply("÷7", 0)]).toEqual([
      54, 50, 1000, 0,
    ]);
    expect([apply("×10", 1000), apply(5000, 5000)]).toEqual([10_000, 10_000]);
    expect([apply("×12", 15), apply("÷12", 180), apply("×11", 910)]).toEqual([180, 15, undefined]);
    for (const [op, n] of [
      ["double", 5001],
      ["halve", 25],
      ["×3", 3334],
      ["÷4", 90],
      [41, 9960],
      [-7, 6],
    ] as const) {
      expect(apply(op, n)).toBeUndefined();
    }
    const ops = [5, -3, "double", "halve", "×3", "÷10"] as Op[];
    expect(ops.map(opposite)).toEqual([-5, 3, "halve", "double", "÷3", "×10"]);
    expect(ops.map(opposite).map(opposite)).toEqual(ops);
  });

  test("tells a chain through boxes that multiply and divide, back from the end the last box first", () => {
    expect(tell(["×3", -14], ["?", null, 40])).toEqual({
      tiles: [18, 54, 40],
      ops: ["×3", -14],
    });
    expect(tell([-60, "÷4", 35], ["?", null, null, 125])).toEqual({
      tiles: [420, 360, 90, 125],
      ops: [-60, "÷4", 35],
    });
    // 40 divided by 3 leaves a rest, and 1500 times 10 passes 10 000.
    expect(tell(["×3"], ["?", 40])).toMatchObject({ at: "tiles" });
    expect(tell(["÷3"], [40, "?"])).toMatchObject({ at: "tiles" });
    expect(tell(["÷10"], ["?", 1500])).toMatchObject({ at: "tiles" });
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

  test("tells a chain through boxes that double and halve, back from the end the last box first", () => {
    // The map's key: "? → +6 → □ → double → 40".
    expect(tell([6, "double"], ["?", null, 40])).toEqual({
      tiles: [14, 20, 40],
      ops: [6, "double"],
    });
    // Uma's machine: "? → -6 → double → +14 → 50".
    expect(tell([-6, "double", 14], ["?", null, null, 50])).toEqual({
      tiles: [24, 18, 36, 50],
      ops: [-6, "double", 14],
    });
    expect(tell([8, "halve"], ["?", null, 15])).toEqual({ tiles: [22, 30, 15], ops: [8, "halve"] });
    expect(tell(["double", null], [16, null, 50])).toEqual({
      tiles: [16, 32, 50],
      ops: ["double", 18],
    });
  });

  test("tells a box asked by a number on each side of it", () => {
    expect(tell([null], [8, 14])).toEqual({ tiles: [8, 14], ops: [6] });
    expect(tell([8, null], [7, null, 12])).toEqual({ tiles: [7, 15, 12], ops: [8, -3] });
    expect(tell([7, null, -4], [6, null, null, 15])).toEqual({
      tiles: [6, 13, 19, 15],
      ops: [7, 6, -4],
    });
  });

  test("refuses a chain nothing tells, numbers that disagree or leave 0 to 10000, a box that does nothing", () => {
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
    expect(tell([-6], ["?", 9998])).toMatchObject({ message: /whole and from 0 to 10000/ });
    expect(tell([-4], [3, null])).toMatchObject({ message: /from 0 to 10000/ });
    expect(tell([null], [4, 4])).toEqual({
      at: "ops",
      message: "a box asked that adds or takes away 1 to 10000",
    });
    expect(tell([null], [0, 10_000])).toEqual({ tiles: [0, 10_000], ops: [10_000] });
    // No whole number doubles to 15, a box halves no odd one, and none doubles past 10 000.
    expect(tell(["double"], ["?", 15])).toMatchObject({ at: "tiles" });
    expect(tell(["halve"], [15, null])).toMatchObject({ at: "tiles" });
    expect(tell(["double"], [5001, "?"])).toMatchObject({ at: "tiles" });
  });

  test("runs a fork's number through the boxes, ringing the box that leaves 0 to 10000 or the tile out", () => {
    // The fork of the lesson: 3 takes 4 it does not have, 15 comes out at 17, not 13, 11 fits.
    expect(runOf([-4, 6], ["?", null, 13], 3)).toEqual({ tiles: [3, null, null], ring: "op-1" });
    expect(runOf([-4, 6], ["?", null, 13], 15)).toEqual({ tiles: [15, 11, 17], ring: "tile-3" });
    expect(runOf([-4, 6], ["?", null, 13], 11)).toEqual({ tiles: [11, 7, 13], ring: null });
    // A middle tile given rings first, and the run goes on past it.
    expect(runOf([5, 5], [null, 9, 20], 5)).toEqual({ tiles: [5, 10, 15], ring: "tile-2" });
    expect(runOf([5, 5], [null, null, 20], 12)).toEqual({ tiles: [12, 17, 22], ring: "tile-3" });
    expect(runOf([4500, 5], [null, null, 9000], 5497)).toEqual({
      tiles: [5497, 9997, null],
      ring: "op-2",
    });
    // The fork of grade 3's lesson: 200 comes out at 90, 400 at 140, 80 fits.
    const runs = [200, 400, 80].map((n) => runOf(["÷4", 40], ["?", null, 60], n));
    expect(runs).toEqual([
      { tiles: [200, 50, 90], ring: "tile-3" },
      { tiles: [400, 100, 140], ring: "tile-3" },
      { tiles: [80, 20, 60], ring: null },
    ]);
    // A box divides nothing that leaves something over: the run breaks there.
    expect(runOf([6, "halve"], ["?", null, 15], 13)).toEqual({
      tiles: [13, 19, null],
      ring: "op-2",
    });
    expect(runOf([6, "double"], ["?", null, 40], 14)).toEqual({ tiles: [14, 20, 40], ring: null });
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
      suppose: null,
      goal: null,
    });
  });

  test("refuses what the schema says, at its place", () => {
    expect(errorsOf([])).toEqual([{ path: "", message: "an object" }]);
    expect(errorsOf({})).toEqual([
      { path: "", message: "one member of chain, rules, walk, letter" },
    ]);
    expect(errorsOf({ ...key, more: 1 })).toEqual([
      { path: "/more", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ chain: { ops: [], tiles: [1] } }).map((e) => e.path)).toEqual([
      "/chain/ops",
      "/chain/tiles",
    ]);
    expect(errorsOf({ chain: { ops: ["5", "+10001"], tiles: [10001, -1, "x"] } })).toEqual([
      {
        path: "/chain/ops/0",
        message:
          'an operation, "+1" to "+10000" or "-1" to "-10000", "×2" to "×12" or "÷2" to "÷12", or "double" or "halve", or "?"',
      },
      {
        path: "/chain/ops/1",
        message:
          'an operation, "+1" to "+10000" or "-1" to "-10000", "×2" to "×12" or "÷2" to "÷12", or "double" or "halve", or "?"',
      },
      { path: "/chain/tiles/0", message: 'a number from 0 to 10000, "?" or null' },
      { path: "/chain/tiles/1", message: 'a number from 0 to 10000, "?" or null' },
      { path: "/chain/tiles/2", message: 'a number from 0 to 10000, "?" or null' },
    ]);
    expect(errorsOf({ ...key, box: [10001, "+0", "x"] })).toEqual([
      {
        path: "/box/0",
        message:
          'a number from 0 to 10000, or an operation, "+1" to "+10000" or "-1" to "-10000", "×2" to "×12" or "÷2" to "÷12", or "double" or "halve"',
      },
    ]);
    expect(errorsOf({ ...key, box: [10, "triple"] })).toEqual([
      {
        path: "/box/1",
        message:
          'a number from 0 to 10000, or an operation, "+1" to "+10000" or "-1" to "-10000", "×2" to "×12" or "÷2" to "÷12", or "double" or "halve"',
      },
    ]);
    expect(errorsOf({ ...key, box: [] })).toEqual([
      { path: "/box", message: "an array of 1 to 8 items" },
    ]);
    expect(errorsOf({ ...key, suppose: 1 })).toEqual([
      { path: "/suppose", message: "true, false or the numbers supposed" },
    ]);
    expect(errorsOf({ ...key, suppose: [] })).toEqual([
      { path: "/suppose", message: "an array of 1 to 8 items" },
    ]);
    expect(errorsOf({ ...key, suppose: [10, 10001, "9", 10] })).toEqual([
      { path: "/suppose/1", message: "a number from 0 to 10000" },
      { path: "/suppose/2", message: "a number from 0 to 10000" },
      { path: "/suppose/3", message: "a number the fork supposes once" },
    ]);
    expect(errorsOf({ ...turnedKey, turned: [null, 3] })).toEqual([
      {
        path: "/turned/1",
        message:
          'an operation, "+1" to "+10000" or "-1" to "-10000", "×2" to "×12" or "÷2" to "÷12", or "double" or "halve"',
      },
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
    expect(errorsOf({ chain: { ops: ["+4500", "+5500"], tiles: [10, null, null] } })).toEqual([
      { path: "/chain/tiles", message: "boxes that keep every number whole and from 0 to 10000" },
    ]);
    expect(errorsOf({ chain: { ops: ["+5", "halve"], tiles: [10, null, null] } })).toEqual([
      { path: "/chain/tiles", message: "boxes that keep every number whole and from 0 to 10000" },
    ]);
    expect(errorsOf({ chain: { ops: ["?"], tiles: [3, 3] } })).toEqual([
      { path: "/chain/ops", message: "a box asked that adds or takes away 1 to 10000" },
    ]);
    expect(errorsOf({ ...doubled, turned: ["-6", "double"] })).toEqual([
      { path: "/turned/1", message: "the opposite of the box above it" },
    ]);
    // A box asked that doubles: its card and the step's would both answer it.
    expect(
      errorsOf({
        chain: { ops: ["?"], tiles: [16, 32] },
        box: ["+16", "double"],
        goal: { op: "op-1" },
      }),
    ).toEqual([{ path: "/box", message: "one card at most that does what the box asked does" }]);
    for (const box of [
      ["+18", "×7"],
      ["×7", "÷7", "+18"],
    ]) {
      expect(
        errorsOf({ chain: { ops: ["?"], tiles: [3, 21] }, box, goal: { op: "op-1" } }),
      ).toMatchObject([{ path: "/box" }]);
    }
    // Under the box asked, two cards that undo it, or one that undoes what no card does.
    const under = { chain: { ops: ["?"], tiles: [21, 3] }, turned: [null], goal: { turned: true } };
    for (const box of [
      ["×7", "+18"],
      ["-18", "×7"],
    ]) {
      expect(errorsOf({ ...under, box })).toEqual([
        {
          path: "/box",
          message: "one card at most that does what the box asked does, and one that undoes it",
        },
      ]);
    }
    expect(errorsOf({ ...under, box: ["-18", "+18", "÷3"] })).toEqual([]);
    // A double by its word beside a half by its sign, whichever the member that writes it.
    const ways = 'a double or a half written one way, by its word or as "×2" and "÷2"';
    const twice = { chain: { ops: ["double"], tiles: ["?", 40] } };
    expect(errorsOf({ ...twice, box: ["÷2"] })).toEqual([{ path: "", message: ways }]);
    expect(errorsOf({ ...twice, turned: ["÷2"] })).toMatchObject([{ path: "/turned/0" }]);
    expect(errorsOf({ chain: { ops: ["×2"], tiles: ["?", 40] }, box: ["halve"] })).toEqual([
      { path: "", message: ways },
    ]);
    expect(errorsOf({ ...twice, box: ["halve", "÷3"] })).toEqual([]);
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
    // A number that stops at a box, by a rest or past 10 000, at its place; and a chain past numbers
    // to 100 that leaves its fork's numbers unnamed.
    const whole = "a number the boxes keep whole and from 0 to 10000";
    expect(errorsOf({ ...named, suppose: [80, 90, 0] })).toEqual([
      { path: "/suppose/1", message: whole },
    ]);
    const past = { chain: { ops: ["÷4", "+9940"], tiles: ["?", null, 9960] } };
    expect(errorsOf({ ...past, suppose: [400, 80] })).toEqual([
      { path: "/suppose/0", message: whole },
    ]);
    expect(errorsOf({ ...past, suppose: true })).toEqual([
      {
        path: "/suppose",
        message: "the numbers supposed, each named, where the chain tells one past 100",
      },
    ]);
    expect(errorsOf({ ...past, suppose: false })).toEqual([]);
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
    // A machine of numbers to 20 supposes 0 to 20, as grade 1's; one that tells 52, 0 to 60.
    const range = (n: number) => Array.from({ length: n + 1 }, (_, i) => i);
    expect((scene as ChainScene).suppose).toEqual(range(20));
    expect(refusal(scene, start, { suppose: { number: 21 } })).toBe("not-a-number");
    expect(play(scene, start, { suppose: { number: 20 } })).toEqual({
      filled: {},
      chosen: null,
      supposed: 20,
    });
    expect(refusal(scene, start, { suppose: { number: -1 } })).toBe("not-a-number");
    const doubled = read({
      chain: { ops: ["double", "+12"], tiles: ["?", null, 52] },
      suppose: true,
    });
    expect((doubled as ChainScene).suppose).toEqual(range(60));
    const at = expr.start(doubled);
    expect(play(doubled, at, { suppose: { number: 60 } })).toMatchObject({ supposed: 60 });
    expect(refusal(doubled, at, { suppose: { number: 61 } })).toBe("not-a-number");
    const top = read({ chain: { ops: ["double"], tiles: ["?", 96] }, suppose: true });
    expect((top as ChainScene).suppose).toEqual(range(100));
  });

  test("suppose the numbers the scene names, and no other", () => {
    const scene = read(named);
    const start = expr.start(scene);
    expect(start).toEqual({ filled: {}, chosen: null, supposed: null });
    const supposed = play(scene, start, { suppose: { number: 400 } });
    expect(supposition(scene, supposed)).toEqual({
      number: 400,
      tiles: [400, 100, 140],
      ring: "tile-3",
    });
    for (const number of [0, 100, 60, 10001]) {
      expect(refusal(scene, start, { suppose: { number } })).toBe("not-a-number");
    }
    expect(expr.moves(scene, supposed)).toEqual([
      { suppose: { number: 200 } },
      { suppose: { number: 80 } },
    ]);
    expect(supposition(scene, { filled: {}, chosen: null, supposed: 100 })).toBeNull();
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
    expect(supposition(forked, { filled: {}, chosen: null, supposed: 21 })).toBeNull();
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

  test("of a box that doubles or halves: its card's part, met by its card", () => {
    const halved = {
      chain: { ops: ["+8", "?"], tiles: [22, null, 15] },
      box: ["double", "halve", "+15", "+30"],
      goal: { op: "op-2" },
    };
    const scene = read(halved) as ChainScene;
    expect(scene.told).toEqual({ tiles: [22, 30, 15], ops: [8, "halve"] });
    const start = expr.start(scene);
    expect(expr.meets(scene, play(scene, start, { choose: "halve" }))).toBe(true);
    expect(expr.meets(scene, play(scene, start, { fill: { at: "op-2", card: "halve" } }))).toBe(
      true,
    );
    // The step that takes 30 to 15 is no card of the box: the box asked is the word's.
    expect(expr.meets(scene, play(scene, start, { choose: "double" }))).toBe(false);
    expect(proofJson(prove(expr, halved, "0"))).toEqual({
      key: ["box-halve"],
      asks: "parts",
      witness: { tiles: [22, 30, 15], ops: [8, "halve"] },
    });
    // The same box with the step among the cards and no word that does it: the signed number.
    const step = { ...halved, box: ["double", "-15", "+30"] };
    expect(proofJson(prove(expr, step, "0"))).toMatchObject({ key: -15, asks: "value" });
  });

  test("of a box that multiplies or divides: its card's part, met by its card", () => {
    const times = {
      chain: { ops: ["?", "-9"], tiles: [3, 21, null] },
      box: ["×7", "÷7", "+7"],
      goal: { op: "op-1" },
    };
    const scene = read(times);
    const start = expr.start(scene);
    expect(expr.meets(scene, play(scene, start, { choose: "×7" }))).toBe(true);
    expect(expr.meets(scene, play(scene, start, { choose: "÷7" }))).toBe(false);
    expect(proofJson(prove(expr, times, "0"))).toEqual({
      key: ["box-times-7"],
      asks: "parts",
      witness: { tiles: [3, 21, 12], ops: ["×7", -9] },
    });
    const divide = { chain: { ops: ["?"], tiles: [36, 6] }, box: ["÷6", "-6"], goal: times.goal };
    expect(proofJson(prove(expr, divide, "0"))).toMatchObject({ key: ["box-divide-6"] });
    // Under the box asked, the card that undoes it tells what the box does.
    const under = {
      chain: { ops: ["?"], tiles: [21, 3] },
      turned: [null],
      box: ["×7", "×3"],
      goal: { turned: true },
    };
    const back = read(under) as ChainScene;
    expect(back.told.ops).toEqual(["÷7"]);
    const undo = play(back, expr.start(back), { fill: { at: "turn-op-1", card: "×7" } });
    expect(expr.meets(back, undo)).toBe(true);
    // With no card that multiplies so, the step, as before.
    const step = { ...times, box: ["+18", "×6"] };
    expect(proofJson(prove(expr, step, "0"))).toMatchObject({ key: 18, asks: "value" });
  });

  test("of the turned machine through boxes that double: halve under double, the fewest fills", () => {
    const scene = read(doubled);
    const done = play(
      scene,
      expr.start(scene),
      { fill: { at: "turn-op-1", card: "-6" } },
      { fill: { at: "turn-op-2", card: "halve" } },
    );
    expect(done).toEqual({ filled: { "turn-op-1": "-6", "turn-op-2": "halve" }, chosen: null });
    const turned = read({ ...doubled, goal: { turned: true } });
    expect(expr.meets(turned, done)).toBe(true);
    expect(
      expr.meets(turned, play(turned, done, { fill: { at: "turn-op-2", card: "double" } })),
    ).toBe(false);
    expect(expr.meets(scene, play(scene, expr.start(scene), { choose: 14 }))).toBe(true);
    expect(proofJson(prove(expr, doubled, "0"))).toMatchObject({
      key: 14,
      witness: { tiles: [14, 20, 40], ops: [6, "double"] },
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
    // A fork of numbers to 20 lays each number from 0 to 20 supposed or none, as in grade 1: beside
    // three cards on its two empty tiles, 4 × 4 × 4 × 22.
    const forked = stateGraph(expr, { ...fork, box: [3, 11, 15] }, "0");
    expect(forked.ok && forked.graph.nodes.length).toBe(4 * 4 * 4 * 22);
    // The brief's fork of grade 2, "double, then +12, and 52 came out", 0 to 60: 62 states alone,
    // beside one card 2 × 2 × 2 × 62, and beside two past the limit of work, which no lesson asks.
    const doubled = { chain: { ops: ["double", "+12"], tiles: ["?", null, 52] }, suppose: true };
    const alone = stateGraph(expr, doubled, "0");
    expect(alone.ok && alone.graph.nodes.length).toBe(62);
    expect(alone.ok && alone.graph.work).toBeLessThan(workLimit / 20);
    const one = stateGraph(expr, { ...doubled, box: [20] }, "0");
    expect(one.ok && one.graph.nodes.length).toBe(2 * 2 * 2 * 62);
    expect(one.ok && one.graph.work).toBeLessThan(workLimit);
    expect(stateGraph(expr, { ...doubled, box: [14, 20] }, "0")).toMatchObject({
      ok: false,
      undecided: "limit",
    });
    const wide = {
      chain: { ops: ["+1", "+1"], tiles: [null, null, 5] },
      turned: [null, null],
      box: [1, 2, 3, 4, "-1", "+1", "-2", "+2"],
      goal: { run: true },
    };
    expect(proofJson(prove(expr, wide, "0"))).toEqual({ undecided: "limit" });
  });

  test("hold the map's key of grade 2, four places beside seven cards, numbers to 100 and words", {
    timeout: 30_000,
  }, () => {
    // As the lesson of grade 1's key: 3,200 states, their work 93 hundredths of the limit, so a key
    // of eight cards passes it.
    const graph = stateGraph(expr, doubled, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(5 * 5 * 4 * 4 * 8);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit * 0.95);
    // The lesson's own key, "+18, double, 60", as many states.
    const lesson = {
      ...doubled,
      chain: { ops: ["+18", "double"], tiles: ["?", null, 60] },
      box: [12, 21, 30, 42, "-18", "halve", "double"],
    };
    const its = stateGraph(expr, lesson, "0");
    expect(its.ok && its.graph.nodes.length).toBe(5 * 5 * 4 * 4 * 8);
    expect(its.ok && its.graph.work).toBeLessThan(workLimit * 0.95);
    expect(proofJson(prove(expr, lesson, "0"))).toMatchObject({ key: 12 });
    // Uma's machine, three tiles beside five numbers to 50.
    const uma = {
      chain: { ops: ["-6", "double", "+14"], tiles: ["?", null, null, 50] },
      box: [14, 18, 24, 42, 78],
      goal: { tile: "tile-1" },
    };
    const three = stateGraph(expr, uma, "0");
    expect(three.ok && three.graph.nodes.length).toBe(6 ** 4);
    expect(proofJson(prove(expr, uma, "0"))).toMatchObject({ key: 24 });
  });

  test("hold grade 3's key, numbers to 10 000 and boxes that multiply, and a fork of numbers named", {
    timeout: 30_000,
  }, () => {
    // As grade 2's key: 3,200 states, their work 91 hundredths of the limit, 94 with a number of four
    // digits and 98 with every one of four and more.
    const big = {
      chain: { ops: ["×10", "-400"], tiles: ["?", null, 600] },
      turned: [null, null],
      box: [100, 1000, 600, 160, "+400", "÷10", "×10"],
      goal: { turned: true },
    };
    const largest = {
      chain: { ops: ["×2", "-1111"], tiles: ["?", null, 8889] },
      turned: [null, null],
      box: [5000, 10_000, 8889, 7778, "+1111", "÷2", "-1111"],
      goal: { turned: true },
    };
    for (const scene of [factored, big, largest]) {
      const graph = stateGraph(expr, scene, "0");
      expect(graph.ok && graph.graph.nodes.length).toBe(5 * 5 * 4 * 4 * 8);
      expect(graph.ok && graph.graph.work).toBeLessThan(workLimit * 0.98);
    }
    expect(proofJson(prove(expr, factored, "0"))).toMatchObject({ key: 18 });
    const turned = { ...factored, goal: { turned: true } };
    expect(proofJson(prove(expr, turned, "0"))).toMatchObject({ key: 2 });
    // The fork's three numbers or none, alone, and eight of them beside five cards.
    const alone = stateGraph(expr, named, "0");
    expect(alone.ok && alone.graph.nodes.length).toBe(4);
    const most = {
      ...named,
      suppose: [200, 80, 400, 4, 8, 12, 16, 20],
      box: [80, 200, 400, 20, 9],
    };
    const beside = stateGraph(expr, most, "0");
    expect(beside.ok && beside.graph.nodes.length).toBe(6 * 6 * 6 * 9);
  });

  test("hold the lesson's key, its four places beside seven cards, and pass it with the 12 a card too", {
    timeout: 30_000,
  }, () => {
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
    ["a box of eleven", { chain: { ops: ["-11"], tiles: [20, 9] } }, true, true],
    ["a box of fifty", { chain: { ops: ["+50"], tiles: [50, 100] } }, true, true],
    ["a box of ten thousand", { chain: { ops: ["-10000"], tiles: [10_000, 0] } }, true, true],
    ["a box of 10001", { chain: { ops: ["-10001"], tiles: [10001, 0] } }, false, false],
    ["a tile of 10001", { chain: { ops: ["+1"], tiles: [10000, 10001] } }, false, false],
    ["the key of grade 3", factored, true, true],
    ["a fork that names its numbers", named, true, true],
    ["a fork of no numbers", { ...named, suppose: [] }, false, false],
    ["a fork that names one twice", { ...named, suppose: [80, 80] }, false, false],
    ["a fork of nine", { ...named, suppose: [0, 4, 8, 12, 16, 20, 24, 28, 32] }, false, false],
    ["a fork of a number that leaves a rest", { ...named, suppose: [90] }, true, false],
    [
      "a fork past 100 unnamed",
      { chain: { ops: ["×3"], tiles: ["?", 300] }, suppose: true },
      true,
      false,
    ],
    ["a box times 13", { chain: { ops: ["×13"], tiles: [1, 13] } }, false, false],
    ["a rest", { chain: { ops: ["÷3"], tiles: [40, "?"] } }, true, false],
    [
      "a double by its word and by its sign",
      { chain: { ops: ["double", "×2"], tiles: [1, null, 4] } },
      false,
      false,
    ],
    [
      "a double undone by ÷2",
      { chain: { ops: ["double"], tiles: [1, 2] }, box: ["÷2"] },
      false,
      false,
    ],
    [
      "a half by its sign beside a turned word",
      { chain: { ops: ["halve", "+1"], tiles: [2, 1, 2] }, turned: ["double", null], box: ["÷2"] },
      false,
      false,
    ],
    [
      "a double by its sign alone",
      { chain: { ops: ["×2"], tiles: [1, 2] }, turned: ["÷2"], box: ["×3"] },
      true,
      true,
    ],
    ["the map's key of grade 2", doubled, true, true],
    ["a box that triples", { chain: { ops: ["triple"], tiles: [3, 9] } }, false, false],
    [
      "a box that halves an odd number",
      { chain: { ops: ["halve"], tiles: [9, "?"] } },
      true,
      false,
    ],
    [
      "a box asked that the step and a word both answer",
      { chain: { ops: ["?"], tiles: [8, 16] }, box: ["+8", "double"], goal: { op: "op-1" } },
      true,
      false,
    ],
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
      { suppose: { number: 1000 } },
      { choose: "×3" },
      { fill: { at: "turn-op-1", card: "÷12" } },
      { fill: { at: "turn-op-2", card: "halve" } },
      { choose: "double" },
      { fill: { at: "tile-1", card: 100 } },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(true);
    }
    for (const move of [
      { fill: { at: "box-1", card: 10 } },
      { fill: { at: "tile-1", card: 10001 } },
      { fill: { at: "tile-1" } },
      { choose: "+0" },
      { choose: "+10001" },
      { choose: "×1" },
      { suppose: { number: 10001 } },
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
      { filled: { "turn-op-2": "halve" }, chosen: "double" },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(true);
    }
    for (const state of [
      { filled: { "box-1": 3 }, chosen: null },
      { filled: { "tile-1": "x" }, chosen: null },
      { filled: {}, chosen: null, supposed: 10001 },
      { filled: {} },
      { filled: {}, chosen: null, more: 1 },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
    for (const k of [
      10,
      -3,
      -10000,
      0,
      "unreachable",
      ["box-double"],
      ["box-times-7"],
      ["box-divide-10"],
    ] as Json[]) {
      expect(keyValid(k)).toBe(true);
    }
    for (const k of [-10001, 1.5, "untold", ["box-10"]] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(false);
    }
  });
});

test("the handles file opens with the shell's handles, as they are", () => {
  expect(handles.handles.slice(0, shell.handles.length)).toEqual(shell.handles);
});
