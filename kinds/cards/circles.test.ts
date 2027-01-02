import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import {
  brokenBy,
  circlesAnswer,
  filledOf,
  knownCounts,
  laidIn,
  partsOf,
  regionOf,
  wayOf,
} from "./circles.ts";
import { things as cards } from "./index.ts";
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

  test("bound a count told by the box alone, and refuse givens at odds", () => {
    const all = read({
      circles: { sets: [{ label: "a" }, { label: "b" }], outside: { total: 100 } },
      goal: { regions: ["in-1-2"], bound: "most" },
    });
    expect(all.answer?.value).toBe(100);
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
    expect(cards.meets(most, { chosen: [], filled: { "in-1-2": 5, "in-2": 3 } })).toBe(true);
    // Nor are they under a bound, where no way of filling the parts has them.
    expect(cards.meets(most, { chosen: [], filled: { "in-1-2": 3, "in-2": 5 } })).toBe(false);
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

describe("two circles supposed", () => {
  const add = { "in-1": 14, "in-2": 9 };
  const first = { "in-1": 8, "in-2": 3 };
  const fork = {
    circles: {
      sets: [
        { label: "can swim", total: 14 },
        { label: "can ride", total: 9 },
      ],
      regions: { "in-1-2": 6 },
      // One way is one JSON, whatever the order the scene names its parts in.
      suppose: [{ "in-2": 9, "in-1": 14 }, first],
    },
    options: [17, 23].map((n) => ({ id: `n${n}`, label: String(n), number: n })),
    choose: {},
    goal: { regions: ["in-1", "in-1-2", "in-2"] },
  };
  const at = (scene: Scene, state: State, move: Json) =>
    cards.play(scene, state, move as Move, { version: 0, seed: "0" });

  test("lay a way's counts beside the choice, another in its place, and the same taken back", () => {
    const scene = read(fork);
    expect(JSON.stringify(scene.circles?.suppose)).toBe(JSON.stringify([add, first]));
    expect(cards.moves(scene, cards.start(scene))).toEqual([
      { choose: "n17" },
      { choose: "n23" },
      { suppose: add },
      { suppose: first },
    ]);
    const chosen = play(scene, [{ suppose: add }, { choose: "n17" }]);
    expect(chosen).toEqual({ chosen: ["n17"], supposed: add });
    // A way answers nothing: the option chosen does.
    expect(cards.meets(scene, chosen)).toBe(true);
    expect(cards.meets(scene, play(scene, [{ suppose: first }]))).toBe(false);
    expect(play(scene, [{ suppose: add }, { suppose: first }])).toEqual({
      chosen: [],
      supposed: first,
    });
    expect(play(scene, [{ suppose: first }, { suppose: { "in-2": 3, "in-1": 8 } }])).toEqual({
      chosen: [],
    });
  });

  test("refuse what is no way of the scene, and drop one a state from outside names", () => {
    const scene = read(fork);
    for (const way of [{ "in-1": 14 }, { "in-1": 14, "in-2": 3 }, {}] as Json[]) {
      expect(at(scene, cards.start(scene), { suppose: way })).toEqual({
        ok: false,
        reason: "not-supposable",
      });
    }
    expect(at(scene, cards.start(scene), { suppose: "in-1" })).toEqual({
      ok: false,
      reason: "not-a-move",
    });
    expect(at(read(pets), { chosen: [] }, { suppose: add })).toEqual({
      ok: false,
      reason: "not-supposable",
    });
    const outside = { chosen: [], supposed: { "in-1": 1 } } as State;
    expect(at(scene, outside, { choose: "n17" })).toEqual({ ok: true, state: { chosen: ["n17"] } });
    expect(wayOf(scene.circles, { "in-1": Number.NaN })).toBeNull();
    expect(wayOf(null, add)).toBeNull();
  });

  test("break each total given that the parts told and supposed do not add up to", () => {
    const scene = read(fork);
    expect(brokenBy(scene, add)).toEqual([
      { id: "circle-1", holds: 20, total: 14 },
      { id: "circle-2", holds: 15, total: 9 },
    ]);
    expect(brokenBy(scene, first)).toEqual([]);
    expect(brokenBy(scene, null)).toEqual([]);
    const boxed = read({
      circles: {
        sets: [{ label: "a", total: "?" }, { label: "b" }],
        outside: { total: 20 },
        regions: { out: 6 },
        suppose: [{ "in-1": 9, "in-1-2": 5, "in-2": 3 }, { "in-1": 9 }],
      },
    });
    const [whole, part] = boxed.circles?.suppose ?? [];
    expect(brokenBy(boxed, whole ?? null)).toEqual([{ id: "outside", holds: 23, total: 20 }]);
    // A part neither tells leaves every total it stands in untold.
    expect(brokenBy(boxed, part ?? null)).toEqual([]);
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
      "three circles",
      { circles: { sets: ["a", "b", "c"].map((label) => ({ label })) } },
      true,
      true,
    ],
    [
      "four circles",
      { circles: { sets: ["a", "b", "c", "d"].map((label) => ({ label })) } },
      false,
      false,
    ],
    [
      "a total of parts",
      { circles: { ...two, totals: [{ label: "x", regions: ["in-1", "in-2"], total: 1000 }] } },
      true,
      true,
    ],
    [
      "a total of parts asked",
      { circles: { ...two, totals: [{ label: "x", regions: ["in-1"], total: "?" }] } },
      true,
      true,
    ],
    ["no total of parts", { circles: { ...two, totals: [] } }, false, false],
    [
      "a total of no parts",
      { circles: { ...two, totals: [{ label: "x", regions: [], total: 3 }] } },
      false,
      false,
    ],
    [
      "a total of a part twice",
      { circles: { ...two, totals: [{ label: "x", regions: ["in-1", "in-1"], total: 3 }] } },
      false,
      false,
    ],
    [
      "a total of a circle",
      { circles: { ...two, totals: [{ label: "x", regions: ["circle-1"], total: 3 }] } },
      false,
      false,
    ],
    [
      "a total of parts with no number",
      { circles: { ...two, totals: [{ label: "x", regions: ["in-1"] }] } },
      false,
      false,
    ],
    [
      "a total of parts with no words",
      { circles: { ...two, totals: [{ regions: ["in-1"], total: 3 }] } },
      false,
      false,
    ],
    [
      "a total of parts past 1000",
      { circles: { ...two, totals: [{ label: "x", regions: ["in-1"], total: 1001 }] } },
      false,
      false,
    ],
    [
      "more totals of parts than the panel lays",
      {
        circles: {
          ...two,
          totals: ["in-1", "in-1-2", "in-2", "in-1", "in-2", "in-1-2"].map((at) => ({
            label: "x",
            regions: [at],
            total: 3,
          })),
        },
      },
      false,
      false,
    ],
    [
      "a total past 1000",
      { circles: { sets: [{ label: "a", total: 1001 }, { label: "b" }] } },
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
    ["a count past 1000", { circles: { ...two, regions: { "in-1": 1001 } } }, false, false],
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
      "a number card past 1000",
      { groups: [{ id: "g", cards: [{ id: "a", number: 1001 }] }], circles: two },
      false,
      false,
    ],
    ["a way", { circles: { ...two, suppose: [{ "in-1": 3 }] } }, true, true],
    ["no way", { circles: { ...two, suppose: [] } }, false, false],
    ["a way of no part", { circles: { ...two, suppose: [{}] } }, false, false],
    ["a way of words", { circles: { ...two, suppose: ["in-1"] } }, false, false],
    ["a way of no circle's part", { circles: { ...two, suppose: [{ box: 3 }] } }, false, false],
    ["a way past 1000", { circles: { ...two, suppose: [{ "in-1": 1001 }] } }, false, false],
    ["a way twice", { circles: { ...two, suppose: [{ "in-1": 3 }, { "in-1": 3 }] } }, false, false],
    [
      "more ways than a fork offers",
      { circles: { ...two, suppose: [1, 2, 3, 4, 5].map((n) => ({ "in-1": n })) } },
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
    expect(moveValid({ suppose: { "in-1": 14, "in-2": 9 } })).toBe(true);
    expect(moveValid({ suppose: {} })).toBe(false);
    expect(stateValid({ chosen: [], supposed: { "in-1": 14 } })).toBe(true);
    expect(stateValid({ chosen: [], supposed: { "circle-1": 14 } })).toBe(false);
    expect(stateValid({ chosen: [], filled: {} })).toBe(false);
    expect(stateValid({ chosen: [], filled: { "in-1": 1001 } })).toBe(false);
    expect(keyValid("untold")).toBe(true);
    expect(keyValid("told")).toBe(false);
  });
});

describe("the steps of the lessons on signs that wait on a state", () => {
  const scene = (name: string) =>
    (
      JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")) as {
        scene: object;
      }
    ).scene;
  const state = (filled: Record<string, number>): State => ({ chosen: [], filled });

  // Each step's own goal, which a lesson may give beside the scene's, names every part the step
  // fills.
  const steps: readonly {
    readonly step: string;
    readonly name: string;
    readonly goal: readonly string[];
    readonly value: number;
    readonly right: Record<string, number>;
    readonly wrong: readonly Record<string, number>[];
  }[] = [
    {
      step: "the ski circle's own part, beside the 16 written before it",
      name: "attributes-3-key",
      goal: ["in-1", "in-1-2", "in-2"],
      value: 40,
      right: { "in-1": 14, "in-2": 16 },
      wrong: [
        { "in-2": 16 },
        ...[24, 34, 22, 16].map((n) => ({ "in-1": n, "in-2": 16 })),
        { "in-1": 16, "in-2": 14 },
      ],
    },
    {
      step: "the middle and the boats' own part",
      name: "attributes-3-box",
      goal: ["in-1", "in-1-2"],
      value: 22,
      right: { "in-1": 15, "in-1-2": 7 },
      wrong: [
        { "in-1-2": 7 },
        { "in-1-2": 2 },
        { "in-1": 20, "in-1-2": 2 },
        { "in-1": 22, "in-1-2": 7 },
        { "in-1": 9, "in-1-2": 7 },
        { "in-1": 15 },
        { "in-1": 7, "in-1-2": 15 },
      ],
    },
    {
      step: "the middle of three circles first",
      name: "attributes-4-key",
      goal: ["in-1-2-3"],
      value: 6,
      right: { "in-1-2-3": 6 },
      wrong: [
        ...[13, 10, 4, 7].map((n) => ({ "in-1-2-3": n })),
        { "in-1-2": 6 },
        { "in-1-3": 6 },
        { "in-1-2": 7, "in-1-3": 4 },
      ],
    },
    {
      step: "the last part beside the middle, by the scene's own goal",
      name: "attributes-4-key",
      goal: ["in-1-2", "in-1-3", "in-1-2-3"],
      value: 17,
      right: { "in-1-2": 7, "in-1-3": 4, "in-1-2-3": 6 },
      wrong: [
        { "in-1-2": 7, "in-1-2-3": 6 },
        ...[10, 13, 6, 7].map((n) => ({ "in-1-2": 7, "in-1-3": n, "in-1-2-3": 6 })),
        { "in-1-2": 4, "in-1-3": 7, "in-1-2-3": 6 },
        { "in-1-2": 7, "in-1-3": 6, "in-1-2-3": 4 },
      ],
    },
    {
      step: "the kites' middle and the part above it",
      name: "attributes-4-box",
      goal: ["in-1-2", "in-1-2-3"],
      value: 14,
      right: { "in-1-2": 8, "in-1-2-3": 6 },
      wrong: [
        { "in-1-2-3": 6 },
        { "in-1-2": 14, "in-1-2-3": 6 },
        { "in-1-2": 14 },
        { "in-1-2": 20, "in-1-2-3": 6 },
        { "in-1-2-3": 14 },
        { "in-1-2": 6, "in-1-2-3": 8 },
        { "in-1-2": 8 },
      ],
    },
  ];

  test("break what the words of grade 4's fork say each way breaks", () => {
    const fork = read(scene("attributes-4-fork"));
    const broken = fork.circles?.suppose.map((way) =>
      brokenBy(fork, way).map(({ id, holds, total }) => `${id}: ${holds}, not ${total}`),
    );
    expect(broken).toEqual([
      [],
      ["circle-1: 23, not 18"],
      ["circle-1: 23, not 18", "circle-2: 20, not 15", "circle-3: 16, not 11", "total-1: 0, not 7"],
    ]);
  });

  test("break what the words of grade 5's fork say each way breaks", () => {
    const fork = read(scene("attributes-5-fork"));
    const broken = fork.circles?.suppose.map((way) =>
      brokenBy(fork, way).map(({ id, holds, total }) => `${id}: ${holds}, not ${total}`),
    );
    const all = ["circle-1: 33, not 19", "circle-2: 33, not 18", "circle-3: 33, not 20"];
    expect(broken).toEqual([[], [], [...all, "outside: 33, not 24"]]);
  });

  test("take grade 5's example filled whole, beside who cannot, and no other filling of its row", () => {
    // The scene's goal, the least in the middle, would take a 5 with the other parts empty.
    const goal = { regions: ["in-1", "in-1-2", "in-2"], bound: "most" };
    const own = read({ ...scene("attributes-5-box"), goal });
    expect(own.answer?.value).toBe(12);
    const row = [undefined, ...(own.circles?.fill?.numbers ?? [])];
    const met = row.flatMap((a) =>
      row.flatMap((m) =>
        row
          .map((b) => ({ "in-1": a, "in-1-2": m, "in-2": b }))
          .map((filled) => JSON.parse(JSON.stringify(filled)) as Record<string, number>)
          .filter((filled) =>
            cards.meets(own, { ...state(filled), missed: ["circle-1", "circle-2"] }),
          ),
      ),
    );
    expect(met).toEqual([{ "in-1": 3, "in-1-2": 5, "in-2": 4 }]);
  });

  test.each(steps)("take $step, and none of the wrong ones, by the step's own goal", (step) => {
    const own = read({ ...scene(step.name), goal: { regions: step.goal } });
    expect(own.answer?.value).toBe(step.value);
    expect(cards.meets(own, state(step.right))).toBe(true);
    for (const wrong of [{}, ...step.wrong])
      expect(cards.meets(own, state(wrong)), JSON.stringify(wrong)).toBe(false);
  });
});
