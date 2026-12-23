// A count asked of balances with the numbers that answer it beside them: the number chosen where the
// scene gives no moves, the one the balances tell; the swaps on the "?" alone where the balances stay
// as laid, with every state a step of the lesson expects or calls wrong; several of a thing off both
// pans at once; and some of a thing supposed off one pan or put on it, which the next move lets go.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { prove, stateGraph } from "../../cores/search.ts";
import { balance, limit } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { isWeighed, lowerOf, type Weighed } from "./level.ts";
import { parts } from "./parts.ts";
import { countMostOf, isRows, maxCount } from "./scene.ts";
import { balanceSchema, schemaId, version } from "./schema.ts";
import { countedOf } from "./weights.ts";

type Given = Record<string, unknown> & { box: number[]; balances: Record<string, unknown>[] };
const given = (name: string): Given =>
  (
    JSON.parse(
      readFileSync(new URL(`./vectors/balance-2-${name}.json`, import.meta.url), "utf8"),
    ) as { scene: Given }
  ).scene;
const [riddle, key, fork, box] = ["riddle", "key", "fork", "box"].map(given) as [
  Given,
  Given,
  Given,
  Given,
];

const read = (input: unknown): Scene => {
  const r = balance.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errorsOf = (input: unknown) => {
  const r = balance.read(input);
  return r.ok ? [] : r.errors;
};
const without = (scene: Given, ...members: readonly string[]) =>
  Object.fromEntries(Object.entries(scene).filter(([name]) => !members.includes(name)));

const at = { version: 0, seed: "0" };
const refusedOf = (scene: Scene, state: State, move: unknown): string | null => {
  const played = balance.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};
const play = (scene: Scene, moves: readonly Move[], from?: State): State =>
  moves.reduce((state, move) => {
    const played = balance.play(scene, state, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, from ?? balance.start(scene));
const swap = (thing: string, by: number): Move => ({ swap: thing, balance: "?", by });

/** The "?" of every state a scene's moves reach, each as "orange 9, watermelon 1". */
const reached = (scene: Given): ReadonlySet<string> => {
  const graph = stateGraph(balance, scene, "0");
  if (!graph.ok) throw new Error("no graph");
  return new Set(graph.graph.nodes.map((node) => panOf((node.state as Weighed).asked)));
};
const panOf = (pan: Weighed["asked"]): string =>
  (pan ?? []).map((item) => ("thing" in item ? `${item.thing} ${item.count}` : "")).join(", ");

describe("the numbers beside balances asked a count", () => {
  test("answer it with no moves: the number the balances tell, read off them", () => {
    const scene = read(riddle);
    expect(scene.value).toBe(7);
    expect(isRows(scene)).toBe(false);
    expect(countMostOf(scene)).toBe(maxCount);
    expect(balance.start(scene)).toEqual({ chosen: null });
    const chosen = play(scene, [{ choose: 7 }]);
    expect(chosen).toEqual({ chosen: 7 });
    expect(balance.meets(scene, chosen)).toBe(true);
    expect(balance.meets(scene, { chosen: 4 } as State)).toBe(false);
    expect(balance.meets(scene, { chosen: 99 } as State)).toBe(false);
    expect(balance.meets(scene, null as unknown as State)).toBe(false);
    expect(balance.moves(scene, chosen)).toEqual([3, 4, 7, 11].map((n) => ({ choose: n })));
    expect(refusedOf(scene, chosen, { choose: "melon" })).toBe("not-in-box");
    expect(refusedOf(scene, chosen, { off: "apple", balance: 1 })).toBe("not-a-move");
  });

  test('are parts beside the balances, and the scene lays no "?" where no swap answers it', () => {
    expect(parts(read(riddle)).map((p) => p.id)).toEqual([
      "b1",
      "b1-left",
      "b1-left-melon",
      "b1-right",
      "b1-right-pear",
      "b1-right-apple-1",
      "b1-right-apple-2",
      "b1-right-apple-3",
      "b2",
      "b2-left",
      "b2-left-pear",
      "b2-right",
      "b2-right-apple-1",
      "b2-right-apple-2",
      "b2-right-apple-3",
      "b2-right-apple-4",
      "number-3",
      "number-4",
      "number-7",
      "number-11",
    ]);
    expect(parts(read(fork)).some((p) => p.id.startsWith("asked"))).toBe(false);
    expect(parts(read(key)).map((p) => p.id)).toContain("asked-right-watermelon-2");
  });

  test("hold the count the balances tell, one whole number", () => {
    const lacks = [{ path: "/box", message: "a box that holds the answer" }];
    expect(errorsOf({ ...riddle, box: [3, 4, 11] })).toEqual(lacks);
    expect(errorsOf({ ...key, box: [3, 9] })).toEqual(lacks);
    const open = [{ path: "/goal", message: "balances that give one count, a whole number" }];
    const [first] = riddle.balances;
    expect(errorsOf({ ...riddle, balances: [first] })).toEqual(open);
    // Two melons are three apples: one melon is no whole number of them.
    const half = {
      ...riddle,
      balances: [
        {
          left: [{ thing: "melon", count: 2 }],
          right: [{ thing: "apple", count: 3 }],
          tilt: "level",
        },
      ],
    };
    expect(errorsOf(half)).toEqual(open);
    expect(countedOf(read(without(riddle, "goal", "box") as Given))).toMatchObject({
      path: "/goal",
    });
    // A pear may weigh as one apple or as two, past any top of the weights: the melon is no one count.
    const melon = {
      ...riddle,
      box: [11, 12],
      balances: [
        {
          left: [{ thing: "melon" }],
          right: [{ thing: "apple", count: 11 }, { thing: "pear" }],
          tilt: "level",
        },
      ],
    };
    expect(errorsOf(melon)).toEqual(open);
    // A tipped balance beside them leaves the count told; two that say the same tell no less.
    const [one, two] = riddle.balances;
    const tipped = { left: [{ thing: "melon" }], right: [{ thing: "pear" }], tilt: "left" };
    expect(read({ ...riddle, balances: [one, two, tipped, one] }).value).toBe(7);
    // The thing counted among the things asked counts once for itself.
    const more = { count: "apple", as: [{ thing: "melon" }, { thing: "apple", count: 4 }] };
    expect(read({ ...riddle, goal: more }).value).toBe(11);
  });
});

describe("balances that stay as laid", () => {
  test('take the swaps on the "?" alone', () => {
    const scene = read(key);
    const start = balance.start(scene);
    expect(refusedOf(scene, start, { swap: "pineapple", balance: 1, by: 2 })).toBe("balances-stay");
    const graph = stateGraph(balance, key, "0");
    for (const node of graph.ok ? graph.graph.nodes : []) {
      expect((node.state as Weighed).balances).toEqual((start as Weighed).balances);
      for (const move of balance.moves(scene, node.state))
        expect(move).toMatchObject({ balance: "?" });
    }
  });

  test("need a goal of a count and the swap alone", () => {
    const only = {
      path: "/fixed",
      message: 'a goal of a count and the swap alone: the only move that changes the "?"',
    };
    expect(errorsOf({ ...key, moves: ["off", "swap"] })).toEqual([only]);
    expect(errorsOf(without(key, "goal", "box"))).toEqual([only]);
    expect(errorsOf({ ...key, fixed: 1 })).toEqual([{ path: "/fixed", message: "true or false" }]);
    expect(read({ ...key, fixed: false }).fixed).toBe(false);
  });

  test("reach every state the key's steps expect or call wrong, and the box's", () => {
    const states = reached(key);
    for (const pan of [
      "watermelon 2",
      "orange 3, pineapple 1, watermelon 1",
      "orange 9, watermelon 1",
      "orange 6, pineapple 2",
      "orange 12, pineapple 1",
      "orange 18",
    ]) {
      expect(states.has(pan), pan).toBe(true);
    }
    expect(states.size).toBe(6);
    expect(reached(box)).toEqual(new Set(["melon 1", "apple 3, pear 1", "apple 7"]));
    const scene = read(key);
    const one = play(scene, [swap("watermelon", 1), swap("pineapple", 2)]);
    expect((one as Weighed).asked).toEqual([
      { thing: "orange", count: 9 },
      { thing: "watermelon", count: 1 },
    ]);
    expect(balance.meets(scene, one)).toBe(false);
    const both = play(scene, [swap("watermelon", 1), swap("pineapple", 2)], one);
    expect(balance.meets(scene, both)).toBe(true);
  });
});

describe("a step on the way, some of the things asked still there", () => {
  const asks = (goal: object) => ({ ...key, goal: { ...(key.goal as object), ...goal } });
  const oneLeft = asks({ beside: [{ thing: "watermelon" }] });
  const on = (...items: readonly (readonly [string, number])[]) => ({
    ...(balance.start(read(key)) as Weighed),
    asked: items.map(([thing, count]) => ({ thing, count })),
  });

  test('is met where the "?" holds what stays and only the thing counted beside it', () => {
    const scene = read(oneLeft);
    expect(balance.start(scene)).toEqual(balance.start(read(key)));
    const met = on(["orange", 9], ["watermelon", 1]);
    expect(play(scene, [swap("watermelon", 1), swap("pineapple", 2)])).toEqual(met);
    expect(balance.meets(scene, met)).toBe(true);
    for (const state of [
      on(["watermelon", 2]),
      on(["orange", 3], ["pineapple", 1], ["watermelon", 1]),
      on(["watermelon", 1]),
      on(["orange", 12], ["pineapple", 1]),
      on(["orange", 18]),
    ]) {
      expect(balance.meets(scene, state), JSON.stringify(state.asked)).toBe(false);
    }
    expect(balance.meets(scene, null as unknown as State)).toBe(false);
    expect(scene.value).toBe(9);
    expect(prove(balance, oneLeft, "0")).toMatchObject({ key: [9], asks: "measures" });
  });

  test("is met by no level balance of the things asked alone", () => {
    const [first, second] = key.balances;
    const told = {
      left: [{ thing: "watermelon", count: 2 }],
      right: [{ thing: "orange", count: 18 }],
      tilt: "level",
    };
    const scene = read({ ...oneLeft, balances: [first, second, told] });
    expect(balance.meets(scene, balance.start(scene))).toBe(false);
  });

  test("counts the thing counted that the question lays beside them", () => {
    const more = {
      as: [
        { thing: "watermelon", count: 2 },
        { thing: "orange", count: 9 },
      ],
      beside: [{ thing: "watermelon" }],
    };
    expect(prove(balance, asks(more), "0")).toMatchObject({ key: [18] });
  });

  test("keeps some of the things asked, never the thing counted nor all the rest, in a scene of moves", () => {
    const some = {
      path: "/goal/beside",
      message: "some of the things asked, none of them the thing counted",
    };
    const fewer = {
      path: "/goal/beside",
      message: "fewer than the things asked: one at least is left to weigh by the thing counted",
    };
    expect(errorsOf(asks({ beside: [{ thing: "pineapple" }] }))).toEqual([some]);
    expect(errorsOf(asks({ beside: [{ thing: "watermelon", count: 3 }] }))).toEqual([some]);
    expect(errorsOf(asks({ beside: [{ thing: "orange" }] }))).toEqual([some]);
    expect(errorsOf(asks({ beside: [{ thing: "watermelon", count: 2 }] }))).toEqual([fewer]);
    expect(errorsOf(asks({ beside: [] })).length).toBe(1);
    const still = {
      ...riddle,
      goal: {
        count: "apple",
        as: [{ thing: "melon", count: 2 }],
        beside: [{ thing: "melon" }],
      },
    };
    expect(errorsOf(still)).toEqual([
      {
        path: "/goal/beside",
        message: 'the member "moves": a step on the way is a state that moves reach',
      },
    ]);
    expect(errorsOf({ ...oneLeft, box: [3, 18] })).toEqual([
      { path: "/box", message: "a box that holds the answer" },
    ]);
  });
});

describe("several of a thing off both pans at once", () => {
  const scene = read(fork);
  const start = balance.start(scene);

  test("come off as one by one", () => {
    const once = play(scene, [{ off: "kiwi", balance: 1, count: 6 }]);
    expect(once).toEqual(
      play(
        scene,
        Array.from({ length: 6 }, () => ({ off: "kiwi", balance: 1 })),
      ),
    );
    expect(balance.meets(scene, once)).toBe(true);
  });

  test("are refused past what either pan holds, and of a count that is none", () => {
    expect(refusedOf(scene, start, { off: "kiwi", balance: 1, count: 7 })).toBe("not-level");
    for (const count of [0, 1.5, "6", maxCount + 1]) {
      expect(refusedOf(scene, start, { off: "kiwi", balance: 1, count })).toBe("not-a-move");
    }
    expect(refusedOf(scene, start, { off: 6, balance: 1, count: 1 })).toBe("not-a-move");
  });
});

describe("some of a thing supposed off one pan or put on it", () => {
  const scene = read(fork);
  const start = balance.start(scene);
  const take = { take: "kiwi", from: "left", balance: 1 } as const;
  const put = { put: "kiwi", on: "right", balance: 1, count: 6 } as const;

  test("leaves the balances as they are, and the next takes its place, one where no count is given", () => {
    const taken = play(scene, [{ suppose: { ...take, count: 6 } }]) as Weighed;
    expect(taken).toEqual({ ...start, supposed: { ...take, count: 6 } });
    expect(balance.meets(scene, taken)).toBe(false);
    expect(play(scene, [{ suppose: put }], taken)).toEqual({ ...start, supposed: put });
    const one = play(scene, [{ suppose: take } as unknown as Move]) as Weighed;
    expect(one.supposed).toEqual({ ...take, count: 1 });
  });

  test("goes with the next move, which plays on the balances as they were", () => {
    const off: Move = { off: "kiwi", balance: 1, count: 6 };
    expect(play(scene, [{ suppose: put }, off])).toEqual(play(scene, [off]));
  });

  test("tips the balance toward the pan put on, or away from the one taken off", () => {
    expect(lowerOf({ ...take, count: 1 })).toBe("right");
    expect(lowerOf({ ...take, from: "right", count: 1 })).toBe("left");
    expect(lowerOf(put)).toBe("right");
  });

  test("is refused off a pan that holds fewer, past twenty, on no balance or a tipped one, and where nothing is supposed", () => {
    for (const [move, reason] of [
      [{ ...take, count: 7 }, "no-thing"],
      [{ ...take, take: "melon" }, "no-thing"],
      [{ ...put, put: "melon" }, "no-thing"],
      [{ ...put, count: 10 }, "too-many"],
      [{ ...put, balance: 2 }, "no-balance"],
      [{ ...put, on: "?" }, "not-a-move"],
      [{ ...put, count: 0 }, "not-a-move"],
      [{ ...put, from: "left" }, "not-a-move"],
      ["kiwi", "not-a-move"],
    ] as const) {
      expect(refusedOf(scene, start, { suppose: move }), JSON.stringify(move)).toBe(reason);
    }
    expect(refusedOf(scene, null as unknown as State, { suppose: put })).toBe("not-a-state");
    expect(refusedOf(read(key), balance.start(read(key)), { suppose: put })).toBe(
      "op-not-in-scene",
    );
    const tipped = read({
      ...fork,
      things: { ...(fork.things as object), key: { picture: "key" } },
      balances: [
        ...fork.balances,
        { left: [{ thing: "key" }], right: [{ thing: "kiwi" }], tilt: "left" },
      ],
    });
    const on = { suppose: { put: "kiwi", on: "left", balance: 2, count: 1 } };
    expect(refusedOf(tipped, balance.start(tipped), on)).toBe("not-level");
  });

  test("stands in a state only as the pans allow it, its count given", () => {
    const state = start as Weighed;
    expect(isWeighed(scene, { ...state, supposed: put })).toBe(true);
    for (const supposed of [take, { ...take, count: 7 }, "kiwi", undefined]) {
      expect(isWeighed(scene, { ...state, supposed })).toBe(false);
    }
    const { supposed: _, ...bare } = state;
    expect(isWeighed(scene, bare)).toBe(false);
  });

  test("keeps the graph within the kind's limit, each supposition a state", () => {
    const graph = stateGraph(balance, fork, "0");
    if (!graph.ok) throw new Error("no graph");
    expect(graph.graph.nodes.length).toBeLessThan(limit);
    const supposed = graph.graph.nodes.map((node) =>
      JSON.stringify((node.state as Weighed).supposed),
    );
    expect(supposed).toContain(JSON.stringify({ ...take, count: 6 }));
    expect(supposed).toContain(JSON.stringify(put));
  });

  test("needs moves beside the box, and no shape's number", () => {
    expect(errorsOf({ ...riddle, suppose: true })).toEqual([
      {
        path: "/suppose",
        message: 'the member "moves": things are supposed off or on balances that move',
      },
    ]);
    expect(errorsOf({ ...fork, suppose: "number" })).toEqual([
      { path: "/suppose", message: "true or false: a count asks no shape's number" },
    ]);
  });
});

describe("the schema", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(balanceSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const level = { left: [{ thing: "melon" }], right: [{ number: 4 }], tilt: "level" };
  const minus = {
    left: [{ thing: "melon" }, { thing: "pear", minus: true }],
    right: [{ thing: "apple", count: 3 }],
    tilt: "level",
  };

  const stay = (scene: Given, item: object) => ({
    ...scene,
    goal: { ...(scene.goal as object), beside: [item] },
  });

  // A scene, whether the schema takes it, and whether the kind reads it: never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the riddle", riddle, true, true],
    ["the key", key, true, true],
    ["the fork", fork, true, true],
    ["the key's balances free", without(key, "fixed"), true, true],
    ["a step on the way", stay(key, { thing: "watermelon" }), true, true],
    ["a step on the way with no moves", stay(riddle, { thing: "melon" }), false, false],
    ["a thing that stays and is not asked", stay(key, { thing: "pineapple" }), true, false],
    ["balances that stay under two moves", { ...key, moves: ["off", "swap"] }, false, false],
    ["balances that stay with no goal", without(key, "goal", "box"), false, false],
    ["a box beside moves and no goal", without(fork, "goal", "suppose"), false, false],
    ["a supposition with no moves", { ...riddle, suppose: true }, false, false],
    ["a supposition with no box", without(fork, "box"), false, false],
    ["a shape's number supposed", { ...fork, suppose: "number" }, false, false],
    ["a number on a pan", { ...riddle, balances: [level] }, false, false],
    ["a term taken away", { ...riddle, balances: [minus] }, false, false],
    [
      "twenty of a thing",
      {
        ...riddle,
        balances: [
          { left: [{ thing: "melon" }], right: [{ thing: "apple", count: 20 }], tilt: "level" },
        ],
        box: [7, 20],
      },
      true,
      true,
    ],
    ["a count of no moves and no box", without(riddle, "box"), false, false],
    ["a box that lacks the count", { ...riddle, box: [3, 4] }, true, false],
  ];

  test.each(samples)("takes %s as the kind reads it", (_name, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(balance.read(scene).ok).toBe(kind);
  });

  test("takes every move and state of the fork and the riddle, and no other", () => {
    for (const scene of [fork, riddle]) {
      const graph = stateGraph(balance, scene, "0");
      const laid = read(scene);
      for (const node of graph.ok ? graph.graph.nodes : []) {
        expect(stateValid(node.state), JSON.stringify(node.state)).toBe(true);
        for (const move of balance.moves(laid, node.state)) {
          expect(moveValid(move), JSON.stringify(move)).toBe(true);
        }
      }
    }
    expect(moveValid({ off: "kiwi", balance: 1, count: 6 })).toBe(true);
    for (const move of [
      { off: 6, balance: 1, count: 6 },
      { off: "kiwi", balance: 1, count: 0 },
      { suppose: { take: "kiwi", balance: 1 } },
      { suppose: { put: "kiwi", on: "?", balance: 1 } },
      { suppose: { put: "kiwi", on: "left", balance: 1, count: 21 } },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    const start = balance.start(read(fork)) as Weighed;
    const bare = { take: "kiwi", from: "left", balance: 1 };
    expect(stateValid({ ...start, supposed: bare })).toBe(false);
    expect(stateValid({ ...start, supposed: { ...bare, count: 2 } })).toBe(true);
  });
});
