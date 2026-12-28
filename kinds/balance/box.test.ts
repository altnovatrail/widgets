import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import {
  boxMoves,
  breaksOf,
  foundOf,
  shapesOf,
  supposedOf,
  takenOf,
  tipOf,
  valuesOf,
} from "./box.ts";
import { balance, limit, workLimit } from "./index.ts";
import type { Scene, State } from "./kind.ts";
import { commonRowNumber, maxRowNumber, numberPart, readScene } from "./scene.ts";
import { balanceSchema, schemaId, version } from "./schema.ts";
import { problemOf, topOf } from "./weights.ts";

const shape = (s: string, color: string) => ({ shape: s, color });
const t = (thing: string, count?: number) => (count === undefined ? { thing } : { thing, count });
const n = (number: number) => ({ number });
const row = (left: unknown[], right: unknown[]) => ({ left, right, tilt: "level" });
const at = { version: 0, seed: "0" };

// The lesson's Ключ: a circle + a star = 11, two circles = 8, the "?" the star.
const key = {
  things: { circle: shape("circle", "blue"), star: shape("star", "yellow") },
  balances: [row([t("circle"), t("star")], [n(11)]), row([t("circle", 2)], [n(8)])],
  box: [3, 4, 7, 8, 11, 15],
  goal: { values: [t("star")] },
};

// The lesson's Развилка: two squares + 3 = a square + 10, the "?" the square.
const fork = {
  things: { square: shape("square", "green") },
  balances: [row([t("square", 2), n(3)], [t("square"), n(10)])],
  box: [3, 7, 10, 13],
  suppose: true,
  goal: { weight: [t("square")] },
};

// The task of Сам: a triangle + 6 = 10, the triangle + a star = 13, the "?" the star + 5.
const own = {
  things: { triangle: shape("triangle", "blue"), star: shape("star", "green") },
  balances: [row([t("triangle"), n(6)], [n(10)]), row([t("triangle"), t("star")], [n(13)])],
  box: [3, 4, 9, 14],
  goal: { weight: [t("star"), n(5)] },
};

const read = (input: unknown): Scene => {
  const r = balance.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = balance.read(input);
  return r.ok ? [] : r.errors;
};

describe("the box", () => {
  test("reads its numbers in order, each the part number-<n>", () => {
    expect(read(key).box).toEqual([3, 4, 7, 8, 11, 15]);
    expect(numberPart(7)).toBe("number-7");
    expect(read({ things: key.things, balances: [row([t("circle")], [t("star")])] }).box).toEqual(
      [],
    );
  });

  test("refuses a box beside options or moves, a goal it cannot answer and a row that tips", () => {
    expect(errorsOf({ ...key, box: [4] })).toEqual([
      { path: "/box", message: "an array of 2 to 6 items" },
    ]);
    expect(errorsOf({ ...fork, moves: ["off"] })).toEqual([
      {
        path: "/box",
        message:
          "a box beside no options, and beside moves only where the goal asks a count: a tap on its numbers answers the rows",
      },
    ]);
    const { box: _, ...noBox } = key;
    const lies = "a thing: a number lies only on a balance of moves or beside a box";
    expect(errorsOf(noBox)).toEqual([
      { path: "/balances/0/right/0", message: lies },
      { path: "/balances/1/right/0", message: lies },
      { path: "", message: 'the member "box" is missing: its numbers are written in the shapes' },
    ]);
    // Beside a count the balances hold things alone, so the rows' numbers are refused.
    const things = "a thing: the box answers a count of things";
    expect(errorsOf({ ...key, goal: { count: "star", as: [t("circle")] } })).toEqual([
      { path: "/balances/0/right/0", message: things },
      { path: "/balances/1/right/0", message: things },
    ]);
    expect(errorsOf({ ...key, goal: { which: "heaviest" } })).toEqual([
      { path: "", message: 'the member "options" is missing: a goal\'s answer is one' },
    ]);
    expect(errorsOf({ ...key, goal: { values: [n(2)] } })).toEqual([
      { path: "/goal/values/0", message: "a thing: the shapes' numbers ask none beside them" },
    ]);
    expect(errorsOf({ ...fork, balances: [{ ...fork.balances[0], tilt: "left" }] })).toEqual([
      { path: "/balances/0/tilt", message: "level: a row of the box" },
    ]);
  });

  test("takes a supposition with any goal or none, and refuses one with neither options nor box", () => {
    const { goal: _, ...noGoal } = fork;
    expect(read(noGoal).suppose).toBe(true);
    const { box: __, ...bare } = noGoal;
    expect(errorsOf({ ...bare, moves: ["off"] })).toEqual([
      {
        path: "/suppose",
        message: 'the member "options" or "box": a supposition stands beside them',
      },
    ]);
  });
});

describe("the shapes' numbers", () => {
  test("are found row by row, from the first row with one shape unknown", () => {
    expect(foundOf(read(key))).toEqual([
      { row: 2, thing: "circle", number: 4 },
      { row: 1, thing: "star", number: 7 },
    ]);
    expect(foundOf(read(fork))).toEqual([{ row: 1, thing: "square", number: 7 }]);
  });

  test("a row whose shape is told no whole weight is a fault of the kind", () => {
    const scene = read(fork);
    const half = {
      left: [{ thing: "square", count: 3 }],
      right: [{ thing: "square", count: 1 }],
      numbers: { left: [3], right: [8] },
      tilt: "level",
    } as const;
    expect(() => foundOf({ ...scene, balances: [half] })).toThrow(/no whole weight/);
  });

  test("tell the number a goal asks, the numbers beside it added, and the witness", () => {
    const scene = read(own);
    expect(scene.value).toBe(14);
    expect(balance.asks?.(scene)).toEqual({
      key: "value",
      value: 14,
      witness: {
        values: [
          { row: 1, thing: "triangle", number: 4 },
          { row: 2, thing: "star", number: 9 },
        ],
      },
    });
    expect(balance.asks?.(read(key))).toEqual({ key: "fewest" });
  });

  test("refuse rows that tell no shape one row at a time, and every shape for the values", () => {
    const apart = {
      things: { circle: shape("circle", "red"), square: shape("square", "blue") },
      balances: [
        row([t("circle", 2), t("square", 5)], [n(38)]),
        row([t("circle", 3), t("square")], [n(18)]),
      ],
      box: [4, 6],
    };
    expect(errorsOf({ ...apart, goal: { values: [t("circle")] } })).toEqual([
      {
        path: "/goal",
        message: "rows that tell every shape's number, one row at a time or added and shared",
      },
    ]);
    expect(errorsOf({ ...key, box: [4, 8, 11] })).toEqual([
      { path: "/box", message: "a box that holds every shape's number" },
    ]);
    expect(errorsOf({ ...key, goal: { values: [t("star"), n(5)] } })).toEqual([
      { path: "/goal/values/1", message: "a thing: the shapes' numbers ask none beside them" },
    ]);
    expect(errorsOf({ ...own, box: [3, 4] })).toEqual([
      { path: "/box", message: "a box that holds the answer" },
    ]);
  });

  test('are the shapes on a row or on the "?", in the scene\'s order', () => {
    const scene = read({
      ...own,
      things: { moon: shape("circle", "white"), ...own.things },
      box: [3, 14],
    });
    expect(shapesOf(scene)).toEqual(["triangle", "star"]);
  });
});

describe("a state of the box", () => {
  const scene = read(fork);

  test("starts with nothing chosen, written, taken or supposed", () => {
    expect(balance.start(scene)).toEqual({ chosen: null, values: {}, taken: {}, supposed: null });
    expect(balance.start(read(key))).toEqual({ chosen: null, values: {}, taken: {} });
  });

  test("from outside counts what is no number of the box, no shape or past a row as none", () => {
    expect(valuesOf(read(key), { values: { star: 7, circle: 5, heart: 4 } })).toEqual({ star: 7 });
    expect(Object.keys(valuesOf(read(key), { values: { star: 7, circle: 4 } }))).toEqual([
      "circle",
      "star",
    ]);
    expect(valuesOf(scene, null)).toEqual({});
    expect(takenOf(scene, { taken: { "1": { square: 1 }, "2": { square: 1 } } })).toEqual({
      "1": { square: 1 },
    });
    expect(takenOf(scene, { taken: { "1": { square: 2 } } })).toEqual({});
    expect(takenOf(scene, { taken: { "1": "square" } })).toEqual({});
    const level = read({ ...fork, balances: [row([t("square")], [t("square")])], goal: undefined });
    expect(takenOf(level, { taken: { "1": { square: 1 } } })).toEqual({});
    expect(supposedOf(scene, { supposed: { take: 10, from: "right", row: 1 } })).toEqual({
      take: 10,
      from: "right",
      row: 1,
    });
    for (const supposed of [
      { take: 10, from: "left", row: 1 },
      { take: 10, from: "up", row: 1 },
      { take: 10, from: "right", row: 2 },
      { take: 10, from: "right", row: 0.5 },
      { take: true, from: "right", row: 1 },
      { take: 10, from: "right" },
    ]) {
      expect(supposedOf(scene, { supposed })).toBeNull();
    }
    expect(
      supposedOf(scene, {
        taken: { "1": { square: 1 } },
        supposed: { take: "square", from: "right", row: 1 },
      }),
    ).toBeNull();
  });

  test("a take keeps a supposition, but one of the last copy it strikes", () => {
    const supposing = (take: string | number, from: "left" | "right") => ({
      chosen: null,
      values: {},
      taken: {},
      supposed: { take, from, row: 1 },
    });
    const take = { take: { thing: "square", row: 1 } };
    expect(balance.play(scene, supposing("square", "left"), take, at)).toMatchObject({
      state: { supposed: { take: "square", from: "left", row: 1 } },
    });
    expect(balance.play(scene, supposing("square", "right"), take, at)).toMatchObject({
      state: { taken: { "1": { square: 1 } }, supposed: null },
    });
  });

  test("a supposition tips its row, the side taken from higher", () => {
    expect(tipOf({ take: "square", from: "left", row: 1 })).toEqual({ row: 1, lower: "right" });
    expect(tipOf({ take: 10, from: "right", row: 1 })).toEqual({ row: 1, lower: "left" });
  });

  test("lists every number, every number written, each take and each supposition", () => {
    expect(boxMoves(scene, balance.start(scene))).toEqual([
      ...[3, 7, 10, 13].map((choose) => ({ choose })),
      ...[3, 7, 10, 13].map((number) => ({ swap: { shape: "square", number } })),
      { take: { thing: "square", row: 1 } },
      { suppose: { take: "square", from: "left", row: 1 } },
      { suppose: { take: 3, from: "left", row: 1 } },
      { suppose: { take: "square", from: "right", row: 1 } },
      { suppose: { take: 10, from: "right", row: 1 } },
    ]);
    const after = {
      chosen: null,
      values: { square: 7 },
      taken: { "1": { square: 1 } },
      supposed: { take: 3, from: "left", row: 1 },
    };
    expect(boxMoves(scene, after)).toEqual([
      ...[3, 7, 10, 13].map((choose) => ({ choose })),
      ...[3, 10, 13, 7].map((number) => ({ swap: { shape: "square", number } })),
      { suppose: { take: "square", from: "left", row: 1 } },
      { suppose: { take: 10, from: "right", row: 1 } },
    ]);
  });

  test("chooses no number where the goal asks the shapes' numbers, and takes a number back", () => {
    const k = read(key);
    const start = balance.start(k);
    for (const choose of [4, 5]) {
      expect(balance.play(k, start, { choose }, at)).toEqual({
        ok: false,
        reason: "op-not-in-scene",
      });
    }
    expect(boxMoves(k, start).some((m) => "choose" in m)).toBe(false);
    const written = { chosen: null, values: { circle: 4, star: 4 }, taken: {} };
    // Each shape's own number taken back comes after every number written, so a path from a wrong
    // star leads to the 7 before it empties the star.
    const swaps = boxMoves(k, written).map((m) => ("swap" in m ? m.swap : undefined));
    expect(swaps.slice(-2)).toEqual([
      { shape: "circle", number: 4 },
      { shape: "star", number: 4 },
    ]);
    expect(swaps.findIndex((w) => w?.shape === "star" && w.number === 7)).toBeLessThan(
      swaps.length - 2,
    );
    // A number chosen from outside the kind counts as none there, so the step's state can be met.
    expect(
      balance.play(k, { ...written, chosen: 15 }, { swap: { shape: "star", number: 7 } }, at),
    ).toEqual({ ok: true, state: { chosen: null, values: { circle: 4, star: 7 }, taken: {} } });
    expect(balance.play(k, written, { swap: { shape: "star", number: 4 } }, at)).toEqual({
      ok: true,
      state: { chosen: null, values: { circle: 4 }, taken: {} },
    });
    expect(balance.play(k, written, { swap: { shape: "star", number: 7 } }, at)).toEqual({
      ok: true,
      state: { chosen: null, values: { circle: 4, star: 7 }, taken: {} },
    });
    // Elsewhere a number is chosen, and the one chosen again let go.
    const chosen = balance.play(scene, balance.start(scene), { choose: 7 }, at);
    expect(chosen).toMatchObject({ ok: true, state: { chosen: 7 } });
    expect(chosen.ok && balance.play(scene, chosen.state, { choose: 7 }, at)).toMatchObject({
      ok: true,
      state: { chosen: null },
    });
  });

  test("meets the values where one shape at least holds its number and none another", () => {
    const k = read(key);
    expect(balance.meets(k, { chosen: null, values: {}, taken: {} })).toBe(false);
    expect(balance.meets(k, { chosen: null, values: { star: 7 }, taken: {} })).toBe(true);
    expect(balance.meets(k, { chosen: null, values: { circle: 4, star: 8 }, taken: {} })).toBe(
      false,
    );
    const { goal: _, ...noGoal } = fork;
    expect(balance.meets(read(noGoal), { chosen: 7, values: {}, taken: {} })).toBe(false);
  });

  test("refuses a move of the options or of the balances, and a take of a number", () => {
    const start = balance.start(scene);
    for (const move of [
      { choose: "square" },
      { off: "square", balance: 1 },
      { take: { thing: 3, row: 1 } },
      { swap: { shape: "square", number: "7" } },
      { suppose: { thing: "square" } },
      { take: { thing: "square" } },
    ]) {
      expect(balance.play(scene, start, move as never, at).ok, JSON.stringify(move)).toBe(false);
    }
  });
});

describe("the graphs of the box", () => {
  test("hold every number chosen and written, within the kind's limits", () => {
    const sizes = [key, fork, own].map((s) => {
      const g = stateGraph(balance, s, "0");
      return g.ok ? g.graph.nodes.length : -1;
    });
    // A box of six and two shapes, no number chosen where the goal asks the shapes' numbers; of
    // four, one shape, one take, five suppositions before it and four after; of four.
    expect(sizes).toEqual([7 ** 2, 5 * 5 * (5 + 4), 5 * 5 ** 2]);
  });

  test("three shapes beside a box of five keep within the limit of work, of six pass it", {
    timeout: 30_000,
  }, () => {
    const three = (box: number[]) => ({
      things: {
        square: shape("square", "blue"),
        circle: shape("circle", "red"),
        star: shape("star", "yellow"),
      },
      balances: [
        row([t("square", 2)], [n(4)]),
        row([t("square"), t("circle")], [n(9)]),
        row([t("circle"), t("star")], [n(15)]),
      ],
      box,
      goal: { weight: [t("star")] },
    });
    const five = stateGraph(balance, three([2, 7, 8, 9, 15]), "0");
    expect(five.ok && five.graph.nodes.length).toBe(6 ** 4);
    expect(five.ok && five.graph.nodes.length).toBeLessThan(limit);
    expect(five.ok && five.graph.work).toBeLessThan(workLimit);
    expect(stateGraph(balance, three([2, 7, 8, 9, 13, 15]), "0")).toMatchObject({
      ok: false,
      undecided: "limit",
    });
  });
});

describe("the schema", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(balanceSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const { box: _, ...noBox } = key;
  const { goal: __, ...noGoal } = fork;

  // A scene, whether the schema takes it, and whether the kind reads it: never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the lesson's Ключ", key, true, true],
    ["the lesson's Развилка", fork, true, true],
    ['a sum on the "?" of Сам', own, true, true],
    ["a supposition and no goal", noGoal, true, true],
    ["a box of one", { ...key, box: [4] }, false, false],
    ["a box of seven", { ...key, box: [1, 2, 3, 4, 5, 6, 7] }, false, false],
    ["a number twice in the box", { ...key, box: [4, 4, 7] }, false, false],
    ["a number past 10000", { ...key, box: [4, 7, 10001] }, false, false],
    ["the values with no box", noBox, false, false],
    ["the values with moves", { ...noBox, moves: ["off"] }, false, false],
    ["a box beside moves", { ...fork, moves: ["off"] }, false, false],
    [
      "a box beside options",
      {
        ...noGoal,
        options: ["square", "untold"],
        things: { ...fork.things, x: shape("star", "red") },
      },
      false,
      false,
    ],
    ["a count beside a box", { ...key, goal: { count: "star", as: [t("circle")] } }, false, false],
    ["the heaviest beside a box", { ...key, goal: { which: "heaviest" } }, false, false],
    [
      "a row that tips",
      { ...fork, balances: [{ ...fork.balances[0], tilt: "right" }] },
      false,
      false,
    ],
    ["a box that lacks the answer", { ...fork, box: [3, 10] }, true, false],
    [
      "a shape on a side twice, once taken away",
      {
        ...fork,
        balances: [row([t("square", 2), { thing: "square", minus: true }], [n(7)])],
        box: [7, 9],
      },
      true,
      false,
    ],
    [
      "a number taken away",
      { ...fork, balances: [row([t("square"), { number: 3, minus: true }], [n(4)])], box: [7] },
      false,
      false,
    ],
    [
      "a term taken away beside no box",
      {
        things: fork.things,
        balances: [row([t("square"), { number: 3, minus: true }], [n(4)])],
        moves: ["off"],
      },
      false,
      false,
    ],
    [
      "thirteen of a shape beside a box",
      { ...fork, balances: [row([t("square", 13)], [n(26)])], box: [2, 9] },
      false,
      false,
    ],
    [
      "thirteen of a shape beside numbers",
      { things: fork.things, balances: [row([t("square", 13)], [n(26)])], moves: ["off"] },
      false,
      false,
    ],
    [
      "twenty of a thing on balances",
      {
        things: { a: { picture: "pear" }, b: { picture: "melon" } },
        balances: [{ left: [{ thing: "b" }], right: [{ thing: "a", count: 20 }], tilt: "level" }],
        moves: ["swap"],
      },
      true,
      true,
    ],
    [
      "a number taken away from a square",
      { ...fork, balances: [row([t("square"), { number: 3, minus: true }], [n(4)])], box: [7, 9] },
      true,
      true,
    ],
    [
      "a minus that is not true",
      { ...fork, balances: [row([t("square"), { number: 3, minus: false }], [n(4)])] },
      false,
      false,
    ],
    ["a shape's number supposed", { ...fork, suppose: "number" }, true, true],
    ["a supposition by another word", { ...fork, suppose: "take" }, false, false],
    [
      "a shape's number supposed with no box",
      { ...noBox, goal: { which: "heaviest" }, options: ["circle", "star"], suppose: "number" },
      false,
      false,
    ],
  ];

  test.each(samples)("takes %s as the kind reads it", (_name, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(balance.read(scene).ok).toBe(kind);
  });

  test("takes the moves and states of the box, and no other", () => {
    for (const scene of [key, fork]) {
      const r = balance.read(scene);
      const graph = stateGraph(balance, scene, "0");
      for (const node of graph.ok && r.ok ? graph.graph.nodes : []) {
        expect(stateValid(node.state), JSON.stringify(node.state)).toBe(true);
        for (const move of r.ok ? balance.moves(r.scene, node.state) : []) {
          expect(moveValid(move), JSON.stringify(move)).toBe(true);
        }
      }
    }
    for (const move of [
      { choose: 0 },
      { swap: { shape: "square" } },
      { swap: { shape: "square", number: 4, row: 1 } },
      { take: { thing: "square", row: 7 } },
      { suppose: { take: "square", from: "up", row: 1 } },
      { suppose: { take: "square", from: "left", row: 1, thing: "square" } },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    for (const state of [
      { chosen: 10001, values: {}, taken: {} },
      { chosen: null, values: { star: 0 }, taken: {} },
      { chosen: null, values: {}, taken: { "7": { square: 1 } } },
      { chosen: null, values: {}, taken: { "1": {} } },
      { chosen: null, values: {}, taken: {}, supposed: { take: "square", from: "left" } },
      { chosen: null, values: {}, taken: {}, supposed: { take: 3, from: "left", row: 1, x: 1 } },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
  });
});

// Grade 2's Ключ: circle + circle = 16, square − circle = 9, the "?" the square.
const minus = (thing: string) => ({ thing, minus: true });
const grade2 = {
  things: { circle: shape("circle", "blue"), square: shape("square", "red") },
  balances: [row([t("circle", 2)], [n(16)]), row([t("square"), minus("circle")], [n(9)])],
  box: [1, 8, 9, 17],
  goal: { weight: [t("square")] },
};

describe("a term taken away", () => {
  test("reads a thing or a number taken away, kept below 0, and tells the shapes by its sign", () => {
    const scene = read(grade2);
    expect(scene.balances[1]?.left).toEqual([
      { thing: "square", count: 1 },
      { thing: "circle", count: 1, minus: true },
    ]);
    const three = { ...grade2, balances: [row([t("square"), { number: 3, minus: true }], [n(9)])] };
    expect(read({ ...three, box: [9, 12] }).balances[0]?.numbers.left).toEqual([-3]);
    expect(foundOf(scene)).toEqual([
      { row: 1, thing: "circle", number: 8 },
      { row: 2, thing: "square", number: 17 },
    ]);
    expect(scene.value).toBe(17);
    // 20 − circle = 12: the circle 8, the number added and the shape taken away.
    const taken = read({
      ...grade2,
      balances: [row([n(20), minus("circle")], [n(12)])],
      box: [8, 12],
      goal: { weight: [t("circle")] },
    });
    expect(taken.value).toBe(8);
  });

  test("is refused beside no box, on a pan that adds nothing, and as a minus that is not true", () => {
    const moves = { things: grade2.things, balances: grade2.balances, moves: ["off"] };
    expect(errorsOf(moves)).toEqual([
      {
        path: "/balances/1/left/1/minus",
        message: "no minus: a term is taken away only on a row beside the box",
      },
    ]);
    expect(errorsOf({ ...grade2, balances: [row([minus("circle")], [n(9)])] })).toEqual([
      { path: "/balances/0/left", message: "a term added: a pan takes away from what it holds" },
    ]);
    expect(
      errorsOf({ ...grade2, balances: [row([{ thing: "circle", minus: false }], [n(9)])] }),
    ).toEqual([{ path: "/balances/0/left/0/minus", message: "true: the term is taken away" }]);
    // square − circle = ?, the circle 8 and the square 4: the "?" would be below 1.
    expect(
      errorsOf({
        ...grade2,
        balances: [row([t("circle", 2)], [n(16)]), row([t("square", 2)], [n(8)])],
        goal: { weight: [t("square"), minus("circle")] },
      }),
    ).toEqual([{ path: "/goal", message: "things asked that come to 1 to 10000" }]);
  });

  test("comes off both sides only where both take it away, or both add it", () => {
    const both = read({
      ...grade2,
      balances: [
        row([t("square"), minus("circle")], [n(9), minus("circle")]),
        row([t("circle"), t("square")], [n(13)]),
        row([t("circle")], [n(4)]),
      ],
      box: [4, 9, 13],
      goal: { weight: [t("square")] },
    });
    const start = balance.start(both);
    expect(balance.play(both, start, { take: { thing: "circle", row: 1 } }, at)).toMatchObject({
      ok: true,
      state: { taken: { "1": { circle: 1 } } },
    });
    expect(balance.play(both, start, { take: { thing: "circle", row: 2 } }, at)).toEqual({
      ok: false,
      reason: "not-level",
    });
    const apart = read({
      ...grade2,
      balances: [
        row([t("square"), minus("circle")], [t("circle"), n(1)]),
        row([t("circle")], [n(4)]),
      ],
      box: [4, 9],
      goal: { weight: [t("square")] },
      suppose: true,
    });
    expect(
      balance.play(apart, balance.start(apart), { take: { thing: "circle", row: 1 } }, at),
    ).toEqual({
      ok: false,
      reason: "not-level",
    });
    expect(takenOf(apart, { taken: { "1": { circle: 1 } } })).toEqual({});
    // Square − circle = square − star: the squares off both sides would leave sides that only
    // take away.
    const away = read({
      ...grade2,
      things: { ...grade2.things, star: shape("star", "green") },
      balances: [
        row([t("square"), minus("circle")], [t("square"), minus("star")]),
        row([t("circle")], [n(4)]),
        row([t("star")], [n(4)]),
        row([t("square")], [n(9)]),
      ],
      box: [4, 9],
    });
    expect(
      balance.play(away, balance.start(away), { take: { thing: "square", row: 1 } }, at),
    ).toEqual({ ok: false, reason: "empty-pan" });
    expect(takenOf(away, { taken: { "1": { square: 1 } } })).toEqual({});
    // A take supposed off a side is what the side adds, never what it takes away.
    expect(supposedOf(apart, { supposed: { take: "circle", from: "left", row: 1 } })).toBeNull();
    expect(supposedOf(apart, { supposed: { take: "circle", from: "right", row: 1 } })).toEqual({
      take: "circle",
      from: "right",
      row: 1,
    });
    expect(boxMoves(apart, balance.start(apart)).filter((m) => "suppose" in m)).toEqual([
      { suppose: { take: "square", from: "left", row: 1 } },
      { suppose: { take: "circle", from: "right", row: 1 } },
      { suppose: { take: 1, from: "right", row: 1 } },
      { suppose: { take: "circle", from: "left", row: 2 } },
      { suppose: { take: 4, from: "right", row: 2 } },
    ]);
  });
});

describe("a shape's number supposed", () => {
  const fork = { ...grade2, suppose: "number" };

  test("is a shape of the rows with a number of the box, and breaks the rows it does not keep level", () => {
    const scene = read(fork);
    expect(scene.suppose && scene.supposeNumber).toBe(true);
    const found = foundOf(scene);
    expect(breaksOf(scene, { shape: "square", number: 1 }, found)).toEqual([2]);
    expect(breaksOf(scene, { shape: "square", number: 17 }, found)).toEqual([]);
    expect(breaksOf(scene, { shape: "circle", number: 9 }, found)).toEqual([1, 2]);
    // A row with a shape the rows do not tell breaks nothing.
    expect(breaksOf(scene, { shape: "circle", number: 9 }, [])).toEqual([1]);
    expect(supposedOf(scene, { supposed: { shape: "square", number: 5 } })).toBeNull();
    expect(supposedOf(scene, { supposed: { shape: "star", number: 1 } })).toBeNull();
    expect(supposedOf(scene, { supposed: { take: 9, from: "right", row: 2 } })).toBeNull();
    expect(supposedOf(scene, { supposed: { shape: "square", number: 1 } })).toEqual({
      shape: "square",
      number: 1,
    });
  });

  test("is listed for each shape and number but the one supposed, and refused elsewhere", () => {
    const scene = read(fork);
    const supposing = { ...balance.start(scene), supposed: { shape: "square", number: 1 } };
    const listed = boxMoves(scene, supposing).filter((m) => "suppose" in m);
    expect(listed).toHaveLength(2 * 4 - 1);
    expect(listed).not.toContainEqual({ suppose: { shape: "square", number: 1 } });
    const takes = read({ ...grade2, suppose: true });
    expect(
      balance.play(takes, balance.start(takes), { suppose: { shape: "square", number: 1 } }, at),
    ).toEqual({ ok: false, reason: "op-not-in-scene" });
    expect(
      errorsOf({ ...grade2, box: undefined, moves: ["off"], suppose: "number" }),
    ).toContainEqual({
      path: "/suppose",
      message: 'the member "box": a shape\'s number is supposed from it',
    });
    expect(errorsOf({ ...grade2, suppose: "take" })).toContainEqual({
      path: "/suppose",
      message: 'true, false, "number" or "together"',
    });
  });

  test("keeps a fork of two shapes within the limits with a box of four, and passes them with five", {
    timeout: 30_000,
  }, () => {
    const four = stateGraph(balance, fork, "0");
    // A number chosen or none, one written in each shape or none, a supposition or none.
    expect(four.ok && four.graph.nodes.length).toBe(5 * 5 ** 2 * (1 + 2 * 4));
    expect(four.ok && four.graph.work).toBeLessThan(workLimit);
    expect(stateGraph(balance, { ...fork, box: [1, 8, 9, 16, 17] }, "0")).toMatchObject({
      ok: false,
      undecided: "limit",
      passes: "work",
    });
  });
});

describe("rows of grade 2", () => {
  test("hold a shape up to twelve times, a pan of balances up to twenty", () => {
    const twelve = {
      ...grade2,
      balances: [row([t("circle", 12)], [n(96)])],
      box: [8, 9],
      goal: { weight: [t("circle")] },
    };
    expect(read(twelve).value).toBe(8);
    expect(errorsOf({ ...twelve, balances: [row([t("circle", 13)], [n(91)])] })).toEqual([
      { path: "/balances/0/left/0/count", message: "a whole number from 1 to 12" },
    ]);
  });

  test("four shapes over four rows pass the limit of states beside a box of four, five or six", {
    timeout: 30_000,
  }, () => {
    const four = (box: number[]) => ({
      things: {
        circle: shape("circle", "blue"),
        square: shape("square", "red"),
        star: shape("star", "yellow"),
        heart: shape("heart", "green"),
      },
      balances: [
        row([t("circle", 2)], [n(8)]),
        row([t("circle"), t("square")], [n(9)]),
        row([t("square"), t("star")], [n(12)]),
        row([t("star"), t("heart")], [n(10)]),
      ],
      box,
      goal: { weight: [t("heart")] },
    });
    // A number chosen or none times one written in each of four shapes or none: 5 ** 5 = 3,125
    // with a box of four, past the 3,000 of the kind; three shapes stay the most beside a box.
    for (const box of [
      [3, 4, 5, 7],
      [3, 4, 5, 7, 9],
      [3, 4, 5, 7, 9, 12],
    ]) {
      expect(stateGraph(balance, four(box), "0")).toMatchObject({ ok: false, undecided: "limit" });
    }
    expect(read(four([3, 4, 5, 7])).value).toBe(3);
  });

  test("read a thing named as a member every object has as any other", () => {
    const scene = read({
      things: { constructor: shape("circle", "blue"), square: shape("square", "red") },
      balances: [row([t("constructor", 2)], [t("square"), n(4)]), row([t("square")], [n(4)])],
      box: [4, 8],
      goal: { weight: [t("constructor")] },
    });
    const start = balance.start(scene);
    expect(valuesOf(scene, start)).toEqual({});
    expect(takenOf(scene, start)).toEqual({});
    const written = balance.play(scene, start, { swap: { shape: "constructor", number: 4 } }, at);
    expect(written).toMatchObject({ ok: true, state: { values: { constructor: 4 } } });
    const back = written.ok
      ? balance.play(scene, written.state, { swap: { shape: "constructor", number: 4 } }, at)
      : written;
    expect(back).toMatchObject({ ok: true, state: { values: {} } });
  });
});

describe("the steps of grade 2's lesson of shape sums", () => {
  const vector = (name: string): Scene =>
    read(
      (
        JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")) as {
          scene: unknown;
        }
      ).scene,
    );
  const scene = vector("shape-sums-2-key");
  const write = (from: State, thing: string, number: number): State => {
    const played = balance.play(scene, from, { swap: { shape: thing, number } }, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  };
  const held = (values: object) => ({ chosen: null, values, taken: {} });
  const start = balance.start(scene);
  const step2 = write(start, "circle", 15);

  test("of the key expect states that meet the scene's goal, the circle's number and then the square's", () => {
    const step4 = write(step2, "square", 23);
    expect(JSON.stringify(step2)).toBe(JSON.stringify(held({ circle: 15 })));
    expect(JSON.stringify(step4)).toBe(JSON.stringify(held({ circle: 15, square: 23 })));
    expect([start, step2, step4].map((s) => balance.meets(scene, s))).toEqual([false, true, true]);
  });

  test("of the key reach each wrong state by one number, which meets no goal but the square written too soon", () => {
    // Step 2: any other number in the circle; and beside the circle's own, each in the square.
    for (const number of scene.box.filter((b) => b !== 15)) {
      const wrong = write(start, "circle", number);
      expect(wrong).toEqual(held({ circle: number }));
      expect(balance.meets(scene, wrong), `circle ${number}`).toBe(false);
    }
    for (const number of scene.box) {
      const soon = write(step2, "square", number);
      expect(soon).toEqual(held({ circle: 15, square: number }));
      // Step 4's own wrong states are these but its right one; a number written again goes.
      expect(balance.meets(scene, soon), `square ${number}`).toBe(number === 23);
      expect(write(soon, "square", number)).toEqual(step2);
    }
  });

  test("of the fork suppose three numbers of the circle, of which two break row 2", () => {
    const fork = vector("shape-sums-2-fork");
    const breaks = (number: number) =>
      breaksOf(fork, { shape: "circle", number }, fork.found ?? []);
    expect([11, 21, 5].map(breaks)).toEqual([[2], [], [2]]);
  });
});

describe("the shapes of rows beside a box, in any order", () => {
  const look = { circle: "blue", heart: "red", square: "green", star: "yellow", triangle: "red" };
  // The scene with its shapes in an order, as a package writes them by name.
  const ordered = (names: readonly (keyof typeof look)[], scene: object) => ({
    ...scene,
    things: Object.fromEntries(names.map((name) => [name, shape(name, look[name])])),
  });
  const orders = [
    ["circle", "triangle", "star"],
    ["circle", "star", "triangle"],
    ["star", "circle", "triangle"],
    ["star", "triangle", "circle"],
    ["triangle", "circle", "star"],
    ["triangle", "star", "circle"],
  ] as const;

  test.each(orders)("%s, %s, %s give one key, in tens as in hundreds", (...names) => {
    // The task of grade 2, "two stars make a row", whose triangle is told by the last row alone.
    const twoStars = (whole: number, three: number, box: number[]) =>
      read(
        ordered(names, {
          balances: [
            row([t("circle"), t("triangle")], [n(whole)]),
            row([t("star", 2)], [t("circle"), t("triangle")]),
            row([t("triangle", 3)], [n(three)]),
          ],
          box,
          goal: { weight: [t("star")] },
        }),
      );
    expect(balance.asks?.(twoStars(50, 36, [12, 19, 25, 38, 50]))).toMatchObject({ value: 25 });
    expect(balance.asks?.(twoStars(500, 360, [120, 250, 380]))).toMatchObject({ value: 250 });
  });

  test("are told beside rows that leave other shapes open", () => {
    const scene = ordered(["circle", "heart", "square", "star", "triangle"], {
      balances: [
        row([t("star", 2)], [n(10)]),
        row([t("square"), n(28)], [t("circle", 2), t("triangle")]),
        row([t("triangle", 2)], [t("heart", 3), n(47)]),
      ],
      box: [5, 10],
      goal: { weight: [t("star")] },
    });
    expect(read(scene).value).toBe(5);
  });

  test("weigh what their rows leave them, and are refused where they are left nothing", () => {
    const given = (...balances: unknown[]) => {
      const scene = ordered(["circle", "square"], { balances, box: [8, 17] });
      const r = readScene(scene);
      if (!r.ok) throw new Error(JSON.stringify(r.errors));
      return { scene, domains: problemOf(r.scene)?.domains };
    };
    // A shape taken away is told as an added one is: a square − a circle = 9, the circle 8.
    const taken = given(
      row([t("square"), { thing: "circle", minus: true }], [n(9)]),
      row([t("circle", 2)], [n(16)]),
    );
    expect(taken.domains).toEqual([[8], [17]]);
    const open = given(row([t("circle", 2), t("square")], [n(7)]));
    expect(open.domains).toEqual([
      [1, 2, 3],
      [1, 2, 3, 4, 5],
    ]);
    // Three circles are no 16, and a circle one more than itself weighs nothing at all.
    for (const rows of [
      [row([t("circle", 3)], [n(16)])],
      [row([t("circle")], [t("square"), n(1)]), row([t("square")], [t("circle"), n(1)])],
    ]) {
      const none = given(...rows);
      expect(none.domains).toEqual([[], []]);
      expect(errorsOf(none.scene)).toEqual([
        { path: "/balances", message: "balances that some weights from 1 to 10000 fit" },
      ]);
    }
  });

  test("weigh up to a thousand where the rows tell no more, and past it only where none fit", () => {
    const given = (...balances: unknown[]) => {
      const r = readScene(ordered(["circle", "square"], { balances, box: [8, 17] }));
      if (!r.ok) throw new Error(JSON.stringify(r.errors));
      return r.scene;
    };
    const tops = (...balances: unknown[]) => topOf(given(...balances));
    expect(tops(row([t("circle")], [n(600), n(400)]))).toBe(commonRowNumber);
    expect(tops(row([t("circle")], [n(600), n(401)]))).toBe(maxRowNumber);
    // Two rows of hundreds whose sum a third shape is.
    const sum = ordered(["circle", "square", "triangle"], {
      balances: [
        row([t("circle")], [n(900)]),
        row([t("square")], [n(800)]),
        row([t("triangle")], [t("circle"), t("square")]),
      ],
      box: [900, 1700],
      goal: { weight: [t("triangle")] },
    });
    expect(read(sum).value).toBe(1700);
  });

  test("are told by rows of thousands that share their shapes, whatever two rows leave open", () => {
    const pairs = (goal: object, box: number[]) =>
      ordered(["circle", "square", "triangle"], {
        balances: [
          row([t("circle"), t("square")], [n(5000)]),
          row([t("square"), t("triangle")], [n(6000)]),
          row([t("circle"), t("triangle")], [n(7000)]),
        ],
        box,
        goal,
      });
    expect(read(pairs({ weight: [t("circle")] }, [2000, 3000])).value).toBe(3000);
    // Three rows that no whole numbers fit, and two that tell a sum by themselves and no shape.
    const { balances } = pairs({}, []) as unknown as { balances: unknown[] };
    const odd = [...balances.slice(0, 2), row([t("circle"), t("triangle")], [n(7001)])];
    expect(errorsOf({ ...pairs({ weight: [t("circle")] }, [2000, 3000]), balances: odd })).toEqual([
      { path: "/balances", message: "balances that some weights from 1 to 10000 fit" },
    ]);
    expect(
      errorsOf({
        ...pairs({ weight: [t("circle")] }, [2000, 3000]),
        balances: balances.slice(0, 2),
      }),
    ).toEqual([{ path: "/goal", message: "things asked that the balances give one number" }]);
  });
});
