import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { circlesAnswer, filledOf, knownCounts, laidIn, partsOf, regionOf } from "./circles.ts";
import { cards } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { hiddenNumbers, parts } from "./parts.ts";
import type { Circles } from "./scene.ts";
import { cardsSchema, schemaId, version } from "./schema.ts";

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

const yesNo = (id: string) => ({
  id,
  label: id,
  values: [
    { id: "yes", label: `a ${id}` },
    { id: "no", label: `no ${id}` },
  ],
});
const kid = (id: string, cat: boolean, dog: boolean) => ({
  id,
  picture: "girl",
  signs: { cat: cat ? "yes" : "no", dog: dog ? "yes" : "no" },
});
const pets = {
  signs: [yesNo("cat"), yesNo("dog")],
  groups: [
    {
      id: "kids",
      cards: [
        kid("a", true, false),
        kid("b", true, true),
        kid("c", false, true),
        kid("d", false, false),
      ],
    },
  ],
  circles: {
    sets: [
      { label: "a cat", of: { sign: "cat", is: "yes" } },
      { label: "a dog", of: { sign: "dog", is: "yes" } },
    ],
    outside: { label: "4 children" },
    cards: "kids",
  },
};
const key = {
  circles: {
    sets: [
      { label: "a cat", total: 11 },
      { label: "a dog", total: 8 },
    ],
    outside: { label: "20 children", total: 20 },
    regions: { "in-1-2": "?", out: 6 },
    fill: { at: ["in-2", "in-1-2", "in-1"], numbers: [3, 5, 6, 14] },
  },
  goal: { regions: ["in-1-2"] },
};

describe("two circles", () => {
  test("lay each card in the part its signs put it in", () => {
    const scene = read(pets);
    const circles = scene.circles as Circles;
    expect(partsOf(circles)).toEqual(["in-1", "in-1-2", "in-2", "out"]);
    expect(scene.groups[0]?.cards.map((card) => regionOf(circles, card))).toEqual([
      "in-1",
      "in-1-2",
      "in-2",
      "out",
    ]);
    expect([...laidIn(scene)].map(([at, laid]) => [at, laid.map((c) => c.id)])).toEqual([
      ["in-1", ["a"]],
      ["in-1-2", ["b"]],
      ["in-2", ["c"]],
      ["out", ["d"]],
    ]);
    expect([...knownCounts(scene)]).toEqual([
      ["in-1", 1],
      ["in-1-2", 1],
      ["in-2", 1],
      ["out", 1],
    ]);
  });

  test("have no part outside with no box round them, and no laid cards with no group", () => {
    const scene = read({ circles: { sets: [{ label: "a" }, { label: "b" }] } });
    expect(partsOf(scene.circles as Circles)).toEqual(["in-1", "in-1-2", "in-2"]);
    expect(laidIn(scene).size).toBe(0);
    expect([...knownCounts(scene).values()]).toEqual([null, null, null]);
    expect(laidIn({ groups: [], circles: null }).size).toBe(0);
    expect(knownCounts({ groups: [], circles: null }).size).toBe(0);
  });

  test("read the slots in the panel's order and the parts a goal adds in theirs", () => {
    const scene = read({ ...key, goal: { regions: ["in-1-2", "in-1"] } });
    expect(scene.circles?.fill?.at).toEqual(["in-1", "in-1-2", "in-2"]);
    expect(scene.goal).toEqual({ regions: ["in-1", "in-1-2"], bound: null, among: [] });
  });

  test("tell the middle from the totals, and each part's count", () => {
    const scene = read(key);
    expect(scene.answer).toEqual({
      parts: [],
      value: 5,
      option: null,
      witness: { regions: { "in-1": 6, "in-1-2": 5, "in-2": 3, out: 6 } },
    });
    expect(cards.asks?.(scene)).toEqual({
      key: "value",
      value: 5,
      witness: { regions: { "in-1": 6, "in-1-2": 5, "in-2": 3, out: 6 } },
    });
  });

  test("leave a count open, or bound it", () => {
    const open = read({
      circles: {
        sets: [
          { label: "a", total: 9 },
          { label: "b", total: 7 },
        ],
      },
      goal: { regions: ["in-1", "in-1-2", "in-2"] },
    });
    expect(open.answer?.untold).toBe(true);
    expect(cards.asks?.(open)).toEqual({ key: "untold", witness: { counts: [9, 10] } });
    expect(cards.meets(open, cards.start(open))).toBe(false);
    const fewest = circlesAnswer(open, {
      regions: ["in-1-2"],
      bound: "least",
      among: [],
    });
    expect(fewest).toEqual({
      value: 0,
      witness: { regions: { "in-1": 9, "in-1-2": 0, "in-2": 7 }, bound: "least" },
    });
  });

  test("refuse a bound whose ways pass the limit of work", () => {
    expect(
      errorsOf({
        circles: { sets: [{ label: "a" }, { label: "b" }], outside: { total: 100 } },
        goal: { regions: ["in-1-2"], bound: "most" },
      }),
    ).toEqual([{ path: "/goal", message: "a goal of parts past the limit of work" }]);
    expect(
      errorsOf({
        circles: {
          sets: [
            { label: "a", total: 5 },
            { label: "b", total: 3 },
          ],
          regions: { "in-2": 4 },
        },
        goal: { regions: ["in-1-2"], bound: "most" },
      }),
    ).toEqual([{ path: "/goal", message: "givens that no count of the parts agrees with" }]);
  });

  test("fill a slot with a number of the box, the same again taking it back", () => {
    const scene = read(key);
    expect(scene.choosable).toEqual([]);
    const moves = cards.moves(scene, cards.start(scene));
    expect(moves).toHaveLength(12);
    expect(moves[0]).toEqual({ fill: { at: "in-1", number: 3 } });
    const state = play(scene, [
      { fill: { at: "in-2", number: 3 } },
      { fill: { at: "in-1-2", number: 5 } },
    ]);
    expect(state).toEqual({ chosen: [], filled: { "in-1-2": 5, "in-2": 3 } });
    expect(cards.meets(scene, state)).toBe(true);
    expect(
      play(scene, [{ fill: { at: "in-1-2", number: 5 } }, { fill: { at: "in-1-2", number: 5 } }]),
    ).toEqual({
      chosen: [],
    });
    const at = (move: Json) =>
      cards.play(scene, cards.start(scene), move as Move, { version: 0, seed: "0" });
    expect(at({ fill: { at: "out", number: 3 } })).toEqual({ ok: false, reason: "not-fillable" });
    expect(at({ fill: { at: "circle-1", number: 3 } })).toEqual({
      ok: false,
      reason: "not-fillable",
    });
    expect(at({ fill: { at: "in-1", number: 4 } })).toEqual({ ok: false, reason: "not-in-box" });
    expect(at({ fill: { at: "box", number: 3 } })).toEqual({ ok: false, reason: "no-part" });
    expect(at({ fill: { at: "in-1", number: "3" } })).toEqual({ ok: false, reason: "not-a-move" });
    expect(at({ fill: "in-1" })).toEqual({ ok: false, reason: "not-a-move" });
  });

  test("count no slot or number a state from outside the kind names", () => {
    const scene = read(key);
    const circles = scene.circles as Circles;
    expect([...filledOf(circles, { "in-1": 6, out: 6, "in-2": 4, x: 3 })]).toEqual([["in-1", 6]]);
    expect(filledOf(circles, null).size).toBe(0);
    expect(filledOf(null, { "in-1": 6 }).size).toBe(0);
    const state = { chosen: [], filled: { "in-1-2": 5, out: 6 } };
    expect(cards.meets(scene, state)).toBe(true);
    expect(
      cards.play(scene, state, { fill: { at: "in-1", number: 6 } }, { version: 0, seed: "0" }),
    ).toEqual({ ok: true, state: { chosen: [], filled: { "in-1": 6, "in-1-2": 5 } } });
  });

  test("meet a goal of several parts by their numbers filled and told", () => {
    const scene = read({ ...key, goal: { regions: ["in-1-2", "in-2", "out"] } });
    expect(scene.answer?.value).toBe(14);
    expect(cards.meets(scene, { chosen: [], filled: { "in-1-2": 5, "in-2": 3 } })).toBe(true);
    expect(cards.meets(scene, { chosen: [], filled: { "in-1-2": 5 } })).toBe(false);
    expect(cards.meets(scene, { chosen: [], filled: { "in-1-2": 6, "in-2": 3 } })).toBe(false);
    // Two wrong counts whose sum is right are no answer: the givens tell each part.
    expect(cards.meets(scene, { chosen: [], filled: { "in-1-2": 3, "in-2": 5 } })).toBe(false);
    const most = read({ ...key, goal: { regions: ["in-1-2", "in-2"], bound: "most" } });
    expect(cards.meets(most, { chosen: [], filled: { "in-1-2": 3, "in-2": 5 } })).toBe(true);
  });

  test("count none in a part of the circles' cards that holds none, nothing written and no slot", () => {
    const scene = read({
      ...pets,
      groups: [{ id: "kids", cards: [kid("a", true, false), kid("c", false, true)] }],
      circles: { sets: pets.circles.sets, cards: "kids" },
      goal: { regions: ["in-1-2"] },
    });
    expect(knownCounts(scene).get("in-1-2")).toBe(0);
    expect(scene.answer?.value).toBe(0);
    const slotted = read({
      ...pets,
      groups: [{ id: "kids", cards: [kid("a", true, false), kid("c", false, true)] }],
      circles: { sets: pets.circles.sets, cards: "kids", regions: { "in-1-2": "?" } },
    });
    expect(knownCounts(slotted).get("in-1-2")).toBeNull();
  });

  test("choose a part as a card, and the option of the count", () => {
    const scene = read({
      circles: { ...key.circles, fill: undefined },
      options: [5, 6].map((n) => ({ id: `n${n}`, label: String(n), number: n })),
      choose: { regions: true },
      goal: key.goal,
    });
    expect(scene.choosable).toEqual(["in-1", "in-1-2", "in-2", "out", "n5", "n6"]);
    expect(scene.answer?.option).toBe("n5");
    expect(cards.meets(scene, play(scene, [{ choose: "in-1-2" }]))).toBe(false);
    expect(cards.meets(scene, play(scene, [{ choose: "n5" }]))).toBe(true);
  });

  test("give each circle, part and number its part, and hide the box by its parts", () => {
    const scene = read(key);
    expect(parts(scene).map((p) => p.id)).toEqual([
      "circle-1",
      "circle-2",
      "in-1",
      "in-1-2",
      "in-2",
      "out",
      "box",
      "number-3",
      "number-5",
      "number-6",
      "number-14",
    ]);
    expect(parts(scene, ["number-5"]).map((p) => p.id)).not.toContain("number-5");
    expect(parts(scene, ["box"]).map((p) => p.id)).not.toContain("number-3");
    expect(hiddenNumbers(scene, ["number-3", "number-5", "number-6", "number-14"]).whole).toBe(
      true,
    );
    expect(hiddenNumbers(read(pets), ["box"]).whole).toBe(false);
    expect(parts(read(pets)).map((p) => p.id)).toEqual([
      "a",
      "b",
      "c",
      "d",
      "circle-1",
      "circle-2",
      "in-1",
      "in-1-2",
      "in-2",
      "out",
    ]);
  });
});

describe("the schema of two circles", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(cardsSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });
  const two = { sets: [{ label: "a" }, { label: "b" }] };
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["cards laid by their signs", pets, true, true],
    ["the key's circles", key, true, true],
    ["circles with no group", { circles: two }, true, true],
    ["neither groups nor circles", {}, false, false],
    ["one circle", { circles: { sets: [{ label: "a" }] } }, false, false],
    [
      "a total past 100",
      { circles: { sets: [{ label: "a", total: 101 }, { label: "b" }] } },
      false,
      false,
    ],
    [
      "a total of words",
      { circles: { sets: [{ label: "a", total: "x" }, { label: "b" }] } },
      false,
      false,
    ],
    [
      "a label too long",
      { circles: { sets: [{ label: "a".repeat(33) }, { label: "b" }] } },
      false,
      false,
    ],
    ["a part no circle has", { circles: { ...two, regions: { middle: 1 } } }, false, false],
    ["a count past 100", { circles: { ...two, regions: { "in-1": 101 } } }, false, false],
    [
      "a box of no numbers",
      { circles: { ...two, fill: { at: ["in-1"], numbers: [] } } },
      false,
      false,
    ],
    [
      "a number twice",
      { circles: { ...two, fill: { at: ["in-1"], numbers: [3, 3] } } },
      false,
      false,
    ],
    ["no slot", { circles: { ...two, fill: { at: [], numbers: [3] } } }, false, false],
    [
      "a slot of no part",
      { circles: { ...two, fill: { at: ["box"], numbers: [3] } } },
      false,
      false,
    ],
    ["a box with words", { circles: { ...two, outside: { label: "x", words: 1 } } }, false, false],
    ["a goal of no part", { circles: two, goal: { regions: [] } }, false, false],
    ["a goal of a part twice", { circles: two, goal: { regions: ["in-1", "in-1"] } }, false, false],
    ["a bound alone", { circles: two, goal: { bound: "least" } }, false, false],
    [
      "a bound the kind lacks",
      { circles: two, goal: { regions: ["in-1"], bound: "some" } },
      false,
      false,
    ],
    [
      "a goal of parts beside groups",
      { ...pets, goal: { regions: ["in-1"], among: ["kids"] } },
      false,
      false,
    ],
    [
      "a number card beside a picture",
      {
        groups: [{ id: "g", cards: [{ id: "a", number: 3, picture: "apple" }] }],
        circles: { ...two, cards: "g" },
      },
      false,
      false,
    ],
    [
      "a number card past 100",
      { groups: [{ id: "g", cards: [{ id: "a", number: 101 }] }], circles: two },
      false,
      false,
    ],
    ["parts chosen as words", { circles: two, choose: { regions: "yes" } }, false, false],
  ];

  test.each(samples)("takes %s as the kind reads it", (_name, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(cards.read(scene).ok).toBe(kind);
  });

  test("takes the moves and states of two circles, and an untold key", () => {
    const scene = read(key);
    const state = play(scene, [{ fill: { at: "in-1-2", number: 5 } }]);
    expect(stateValid(state)).toBe(true);
    for (const move of cards.moves(scene, state)) expect(moveValid(move)).toBe(true);
    expect(moveValid({ fill: { at: "in-1" } })).toBe(false);
    expect(moveValid({ fill: { at: "box", number: 3 } })).toBe(false);
    expect(stateValid({ chosen: [], filled: {} })).toBe(false);
    expect(stateValid({ chosen: [], filled: { "in-1": 101 } })).toBe(false);
    expect(keyValid("untold")).toBe(true);
    expect(keyValid("told")).toBe(false);
  });
});
