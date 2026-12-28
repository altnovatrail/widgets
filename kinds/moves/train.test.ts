// The train that passes a bridge, a post or another train: its rules, what a scene of it may say
// and what it may not, by the schema and by the kind, and the seconds the solver proves for grade
// 4's lesson of motion.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { moves } from "./index.ts";
import { type Move, type State, secondOf } from "./kind.ts";
import { columns, parts, wayLines } from "./parts.ts";
import type { Scene, TrainScene } from "./scene.ts";
import { movesSchema } from "./schema.ts";
import {
  closing,
  frontAt,
  lasts,
  type Other,
  otherAt,
  passedAt,
  restAt,
  type Train,
  wayOf,
} from "./train.ts";
import { drawnOf } from "./trainScene.ts";

const read = (input: unknown): Scene => {
  const r = moves.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errorsOf = (input: unknown) => {
  const r = moves.read(input);
  return r.ok ? [] : r.errors.map(({ path, message }) => `${path}: ${message}`);
};
const keyOf = (input: object) => proofJson(prove(moves, input as never, "0")) as { key?: unknown };
const track = (train: object, more: object = {}) => ({
  train,
  moves: ["second"],
  goal: { off: true },
  ...more,
});
const over = { length: 90, speed: 30, bridge: 180 };
const past = { length: 80, speed: 20 };

describe("the train", () => {
  const laid = (input: object): Train => (read(track(input)) as TrainScene).train;

  test("is off once its front has gone the bridge and its own length, past a post its own alone", () => {
    expect([wayOf(laid(over)), lasts(laid(over))]).toEqual([270, 9]);
    expect([wayOf(laid(past)), lasts(laid(past))]).toEqual([80, 4]);
    const at = (t: Train, seconds: readonly number[]) =>
      seconds.map((s) => [frontAt(t, s), restAt(t, s)]);
    expect(at(laid(over), [0, 5, 6, 7, 9])).toEqual([
      [0, 90],
      [150, 90],
      [180, 90],
      [210, 60],
      [270, 0],
    ]);
    expect(at(laid(past), [0, 1, 4])).toEqual([
      [0, 80],
      [20, 60],
      [80, 0],
    ]);
  });

  test("goes second by second or several at once, and no further once it is off", () => {
    const scene = read(track(over));
    const play = (state: State, move: unknown) => {
      const r = moves.play(scene, state, move as Move, { version: 0, seed: "0" });
      return r.ok ? r.state : r.reason;
    };
    expect(moves.moves(scene, { second: 8 })).toEqual([{ second: 1 }]);
    expect(moves.moves(scene, { second: 9 })).toEqual([]);
    expect(play({ second: 0 }, { second: 6 })).toEqual({ second: 6 });
    expect(play({ second: 6 }, { second: 4 })).toBe("off");
    for (const move of [{ second: 0 }, { second: 1.5 }, { minute: 1 }, { second: "1" }]) {
      expect(play({ second: 0 }, move)).toBe("not-a-move");
    }
    const looked = read({ train: over });
    expect(moves.moves(looked, moves.start(looked))).toEqual([]);
    const at = { version: 0, seed: "0" };
    expect(moves.play(looked, { second: 0 }, { second: 1 }, at)).toEqual({
      ok: false,
      reason: "op-not-in-scene",
    });
  });

  test("reads a state from outside, what it never goes as the start", () => {
    const scene = read(track(over)) as TrainScene;
    expect(secondOf(scene, { second: 9 })).toBe(9);
    for (const state of [null, {}, { second: 10 }, { second: -1 }, { second: 0.5 }]) {
      expect(secondOf(scene, state as State)).toBe(0);
    }
  });

  test("has the seconds of the lesson for its key, or the length asked", () => {
    expect(keyOf(track(over)).key).toBe(9);
    expect(keyOf(track(past)).key).toBe(4);
    expect(keyOf(track({ length: 100, speed: 25, bridge: 300 })).key).toBe(16);
    const scene = read(track(over));
    expect(moves.meets(scene, { second: 6 })).toBe(false);
    expect(moves.meets(scene, { second: 9 })).toBe(true);
    const asked = { train: over, goal: { length: "bridge" } };
    expect(keyOf(asked)).toMatchObject({ key: 180, witness: { second: 9 } });
    expect(keyOf({ train: past, goal: { length: "train" } })).toMatchObject({ key: 80 });
    expect(moves.meets(read(asked), { second: 9 })).toBe(false);
  });

  test("has a state for each second, a minute of them at most", () => {
    const longest = track({ length: 60, speed: 2, bridge: 60 }, { log: 12 });
    const graph = stateGraph(moves, longest, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(61);
  });
});

describe("a scene of a train", () => {
  const schema = new Ajv2020({ strict: false }).compile(movesSchema());
  const flags = [180, 225, 270];

  test.each<[name: string, input: object, errors: readonly string[], byKindAlone?: boolean]>([
    ["the key's", track(over), []],
    ["a post", track(past, { log: 4 }), []],
    ["places, in any order", { train: { ...over, places: [270, 180, 225] } }, []],
    ["no pace", track({ length: 90 }), ['/train: the member "speed" is missing']],
    [
      "off between two seconds",
      track({ ...over, speed: 40 }),
      ["/train/speed: the last carriage off at a whole second, 60 at most"],
      true,
    ],
    [
      "past a minute",
      track({ ...over, speed: 3 }),
      ["/train/speed: the last carriage off at a whole second, 60 at most"],
      true,
    ],
    [
      "a bridge too long to draw",
      track({ length: 10, speed: 10, bridge: 90 }),
      ["/train/bridge: a bridge and a train neither over 8 times as long as the other"],
      true,
    ],
    [
      "a way too long",
      track({ length: 5000, speed: 1000, bridge: 6000 }),
      ["/train: a way of at most 10000 metres"],
      true,
    ],
    [
      "places too near",
      track({ ...over, places: [180, 200] }),
      ["/train/places: places at least an 8th of the road drawn from one another"],
      true,
    ],
    [
      "a place past the way",
      track({ ...over, places: [180, 300] }),
      ["/train/places/1: a whole number from 1 to 270"],
      true,
    ],
    ["one place", track({ ...over, places: [180] }), ["/train/places: an array of 2 to 4 items"]],
    [
      "the bridge asked of a post",
      { train: past, goal: { length: "bridge" } },
      ["/goal/length: a bridge, where the train passes a post"],
      true,
    ],
    [
      "off with no second to run",
      { train: past, goal: { off: true } },
      ["/goal/off: off only where the scene plays second"],
    ],
    ["off, false", track(past, { goal: { off: false } }), ["/goal/off: true"]],
    ["a riddle's row", { train: past, box: [1, 4, 20, 60] }, []],
    [
      "a row beside a goal and moves",
      track(past, { box: [1, 2] }),
      [
        "/moves: no moves beside a row of numbers to guess",
        "/goal: no goal beside a row of numbers to guess",
      ],
    ],
    ["a row beside a log", { train: past, box: [1, 2], log: 3 }, expect.anything() as never],
    ["a tree at a letter", track({ ...past, look: "tree", letters: ["A"] }), []],
    ["a tunnel between two", track({ ...over, look: "tunnel", letters: ["A", "B"] }), []],
    ["a post as a tunnel", track({ ...past, look: "tunnel" }), ["/train/look: one of post, tree"]],
    [
      "a bridge as a tree",
      track({ ...over, look: "tree" }),
      ["/train/look: one of bridge, tunnel"],
    ],
    [
      "one letter for two ends",
      track({ ...over, letters: ["A"] }),
      ["/train/letters: an array of exactly 2 items"],
    ],
    [
      "a letter at both ends",
      track({ ...over, letters: ["A", "A"] }),
      ["/train/letters: two different letters"],
    ],
    [
      "a word for a letter",
      track({ ...past, letters: ["tree"] }),
      ["/train/letters/0: a text of 1 to 1 characters"],
    ],
    ["a goal of a road", track(past, { goal: { meet: true } }), expect.anything() as never],
    ["a move of a road", track(past, { moves: ["minute"] }), expect.anything() as never],
  ])("%s", (_name, input, errors, byKindAlone = false) => {
    expect(errorsOf(input)).toEqual(errors);
    expect(schema(input)).toBe(byKindAlone || errorsOf(input).length === 0);
  });

  test("with a riddle's row chooses a number, runs nothing and has no log", () => {
    const riddle = read({ train: past, box: [1, 4, 20, 60] });
    const play = (state: State, move: unknown) => {
      const r = moves.play(riddle, state, move as Move, { version: 0, seed: "0" });
      return r.ok ? r.state : r.reason;
    };
    expect(moves.start(riddle)).toEqual({ chosen: null });
    expect(moves.moves(riddle, { chosen: null })).toHaveLength(4);
    expect(play({ chosen: null }, { choose: 4 })).toEqual({ chosen: 4 });
    expect(play({ chosen: 4 }, { choose: 4 })).toEqual({ chosen: null });
    expect(play({ chosen: null }, { choose: 5 })).toBe("no-number");
    expect(play({ chosen: null }, { second: 1 })).toBe("op-not-in-scene");
    expect(play({ second: 0 }, { choose: 4 })).toEqual({ chosen: 4 });
    const at = { version: 0, seed: "0" };
    expect(moves.play(read(track(past)), { second: 0 }, { choose: 4 }, at)).toEqual({
      ok: false,
      reason: "op-not-in-scene",
    });
    expect(parts(riddle).map(({ id }) => id)).toEqual([
      ...["train", "train-length", "post", "number-1", "number-4", "number-20", "number-60"],
    ]);
  });

  test("has its parts, the numbers and the places a step hides left out", () => {
    const scene = read(track({ ...over, places: flags }, { log: 1 }));
    const ids = (hidden: string[] = []) => parts(scene, hidden).map(({ id }) => id);
    expect(ids()).toEqual([
      ...["train", "train-length", "bridge", "bridge-length", "place-1", "place-2", "place-3"],
      ...["second", "log", "log.0", "log.0.front", "log.0.rest"],
      ...["log.1", "log.1.front", "log.1.rest"],
    ]);
    const gone = ["bridge-length", "place-2", "log.1.rest", "bridge"];
    expect(ids().filter((id) => !ids(gone).includes(id))).toEqual(gone.slice(0, 3));
    expect(parts(read({ train: past })).map(({ id }) => id)).toContain("post");
    expect(columns(scene)).toEqual(["front", "rest"]);
    expect(wayLines(scene)).toBe(0);
  });
});

describe("another train beside it", () => {
  const towards = { length: 120, speed: 20, other: { length: 180, speed: 30, goes: "left" } };
  const ahead = { length: 160, speed: 30, other: { length: 140, speed: 10, goes: "right" } };
  const laid = (train: object) => (read(track(train)) as TrainScene).train;

  test("is past once both lengths have gone by, at the paces together or apart", () => {
    expect([wayOf(laid(towards)), closing(laid(towards)), lasts(laid(towards))]).toEqual([
      300, 50, 6,
    ]);
    expect([wayOf(laid(ahead)), closing(laid(ahead)), lasts(laid(ahead))]).toEqual([300, 20, 15]);
    expect(keyOf(track(towards)).key).toBe(6);
    expect(keyOf(track(ahead)).key).toBe(15);
  });

  test("starts nose to nose, or with its last carriage at the first one's front", () => {
    const at = (train: Train, second: number) => otherAt(train.other as Other, second);
    expect([at(laid(towards), 0), at(laid(towards), 6)]).toEqual([
      [0, 180],
      [-180, 0],
    ]);
    expect([at(laid(ahead), 0), at(laid(ahead), 15)]).toEqual([
      [0, 140],
      [150, 290],
    ]);
    // Towards each other they part where the two last carriages are level, one after the other else.
    expect(frontAt(laid(towards), 6) - 120).toBe(at(laid(towards), 6)[1]);
    expect(frontAt(laid(ahead), 15) - 160).toBe(at(laid(ahead), 15)[1]);
    expect([0, 1, 6].map((second) => passedAt(laid(towards), second))).toEqual([0, 50, 300]);
  });

  test("is drawn over all the metres the two take", () => {
    expect(drawnOf(laid(towards))).toEqual([-180, 180]);
    expect(drawnOf(laid(ahead))).toEqual([-160, 450]);
    expect(drawnOf(laid(over))).toEqual([-90, 270]);
  });

  test("has its length asked, its part and its columns of the log", () => {
    const asked = track(towards, { goal: { length: "other" } });
    expect(keyOf(asked).key).toBe(180);
    const scene = read(track(towards));
    expect(columns(scene)).toEqual(["front", "other", "passed"]);
    const ids = parts(scene).map(({ id }) => id);
    expect(ids.slice(0, 5)).toEqual(["train", "train-length", "other", "other-length", "second"]);
    expect(errorsOf(track(over, { goal: { length: "other" } }))).toEqual([
      "/goal/length: another train, where the train passes one",
    ]);
  });

  test("is refused by the schema and the kind alike", () => {
    const valid = new Ajv2020({ strict: true, strictTypes: false, allErrors: true }).compile(
      movesSchema(),
    );
    const cases: [object, boolean][] = [
      [towards, true],
      [ahead, true],
      [{ ...towards, bridge: 180 }, false],
      [{ ...towards, look: "tree" }, false],
      [{ ...towards, letters: ["A"] }, false],
      [{ ...towards, places: [50, 200] }, false],
      [{ ...towards, other: { length: 180, speed: 30 } }, false],
      [{ ...towards, other: { length: 0, speed: 30, goes: "left" } }, false],
      [{ ...towards, other: { length: 180, speed: 30, goes: "up" } }, false],
    ];
    for (const [train, takes] of cases) {
      expect(valid(track(train)), JSON.stringify(train)).toBe(takes);
      expect(moves.read(track(train)).ok, JSON.stringify(train)).toBe(takes);
    }
  });

  test("has to be slower the same way, seen, and past at a whole second", () => {
    const beside = (other: object, train: object = towards) => errorsOf(track({ ...train, other }));
    expect(beside({ length: 180, speed: 20, goes: "right" })).toEqual([
      "/train/other/speed: a pace less than that of the train that passes it",
    ]);
    expect(beside({ length: 180, speed: 31, goes: "left" })).toEqual([
      "/train/speed: the last carriage off at a whole second, 60 at most",
    ]);
    expect(beside({ length: 40, speed: 26, goes: "right" }, { length: 200, speed: 30 })).toEqual([
      "/train/other: two trains each at least a 12th of the road they go",
    ]);
  });
});
