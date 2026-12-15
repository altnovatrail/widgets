import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import { boxMoves, foundOf, shapesOf, supposedOf, takenOf, tipOf, valuesOf } from "./box.ts";
import { balance, limit, workLimit } from "./index.ts";
import type { Scene } from "./kind.ts";
import { numberPart } from "./scene.ts";
import { balanceSchema, schemaId, version } from "./schema.ts";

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
        message: "a box beside no options nor moves: a tap on its numbers answers the rows",
      },
    ]);
    const { box: _, ...noBox } = key;
    const lies = "a thing: a number lies only on a balance of moves or beside a box";
    expect(errorsOf(noBox)).toEqual([
      { path: "/balances/0/right/0", message: lies },
      { path: "/balances/1/right/0", message: lies },
      { path: "", message: 'the member "box" is missing: its numbers are written in the shapes' },
    ]);
    expect(errorsOf({ ...key, goal: { count: "star", as: [t("circle")] } })).toEqual([
      { path: "", message: 'the member "moves" is missing: they reach a count or a number' },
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
        row([t("circle"), t("square")], [n(10)]),
        row([t("circle", 2), t("square")], [n(14)]),
      ],
      box: [4, 6],
    };
    expect(errorsOf({ ...apart, goal: { values: [t("circle")] } })).toEqual([
      { path: "/goal", message: "rows that tell every shape's number, one row at a time" },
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

  test("three shapes beside a box of five keep within the limit of work, of six pass it", () => {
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
    ["a number past 99", { ...key, box: [4, 7, 100] }, false, false],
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
      { chosen: 100, values: {}, taken: {} },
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
