// The new row beside the rows of a box: where the scene lays its place and where it is refused; what
// each move does and why the rules refuse it; what a state of no moves counts as; which shape rows
// joined tell, with the rows, the share and the row taken off; the goal of the new row; the schema
// against the reading; and how many states such scenes have.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { prove, stateGraph } from "../../cores/search.ts";
import { boxMoves, foundOf } from "./box.ts";
import { balance, limit } from "./index.ts";
import { canShare, heldIn, heldInAll, joinedOf } from "./join.ts";
import type { Move, Scene, State } from "./kind.ts";
import { maxRowNumber } from "./scene.ts";
import { balanceSchema, schemaId, version } from "./schema.ts";

const shape = (s: string, color: string) => ({ shape: s, color });
const things = {
  triangle: shape("triangle", "red"),
  circle: shape("circle", "blue"),
  square: shape("square", "green"),
};
const t = (thing: string, count?: number) => (count === undefined ? { thing } : { thing, count });
const row = (left: unknown[], number: number) => ({ left, right: [{ number }], tilt: "level" });

// The lesson's Ключ: a triangle + a circle = 17, the circle + a square = 13, the triangle + the
// square = 20, the "?" the square.
const pairs = [
  row([t("triangle"), t("circle")], 17),
  row([t("circle"), t("square")], 13),
  row([t("triangle"), t("square")], 20),
];
const key = {
  things,
  balances: pairs,
  box: [5, 8, 12, 25, 33],
  join: true,
  goal: { weight: [t("square")] },
};
// Two of one and one of the other: two triangles + a circle = 19, a triangle + two circles = 17.
const twos = {
  things: { triangle: things.triangle, circle: things.circle },
  balances: [row([t("triangle", 2), t("circle")], 19), row([t("triangle"), t("circle", 2)], 17)],
  box: [5, 7, 12],
  goal: { weight: [t("triangle")] },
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
const at = { version: 0, seed: "0" };
const play = (scene: Scene, state: unknown, ...moves: unknown[]) =>
  moves.reduce<unknown>((now, move) => {
    const done = balance.play(scene, now as State, move as Move, at);
    if (!done.ok) throw new Error(`${JSON.stringify(move)}: ${done.reason}`);
    return done.state;
  }, state);
const reason = (scene: Scene, state: unknown, move: unknown) => {
  const done = balance.play(scene, state as State, move as Move, at);
  return done.ok ? "ok" : done.reason;
};
const joinedIn = (rows: number[], halves = 0, off: number[] = []) => ({ rows, halves, off });
const all = [{ join: 1 }, { join: 2 }, { join: 3 }];
const half = { halve: true };

describe("where the scene lays the new row", () => {
  test("beside a box of rows, with a goal of a number, of the new row, or none", () => {
    expect(read(key).join).toBe(true);
    expect(read({ ...key, join: false }).join).toBe(false);
    expect(read(twos).join).toBe(false);
    expect(read({ ...key, goal: { joined: [t("circle")] } }).goal).toEqual({
      joined: [{ thing: "circle", count: 1 }],
    });
    const { goal: _goal, ...free } = key;
    expect(read(free).join).toBe(true);
  });

  test("not by another value, without a box, or beside things alone", () => {
    const { box: _box, goal: _goal, ...bare } = key;
    const message = 'the member "box" beside rows: they are joined there';
    expect(errorsOf({ ...key, join: 1 })).toEqual([
      { path: "/join", message: 'true, false, "less" or "share"' },
    ]);
    expect(errorsOf({ ...bare, moves: ["off"] })).toContainEqual({ path: "/join", message });
  });

  test("not where one row stands alone, or a row takes away, or lays a number left or a shape right", () => {
    expect(errorsOf({ ...key, balances: [row([t("square")], 8)] })).toEqual([
      { path: "/balances", message: "2 rows at least, to be joined" },
    ]);
    const message = "shapes added on the left and numbers added on the right: a row to be joined";
    const odd = [
      row([t("triangle"), { thing: "circle", minus: true }], 3),
      { left: [t("circle"), { number: 2 }], right: [{ number: 7 }], tilt: "level" },
      { left: [t("square")], right: [t("circle"), { number: 3 }], tilt: "level" },
      { left: [t("square")], right: [{ number: 9 }, { number: 1, minus: true }], tilt: "level" },
    ];
    expect(errorsOf({ ...key, balances: odd })).toEqual(
      odd.map((_, i) => ({ path: `/balances/${i}`, message })),
    );
  });

  test("not where all the rows hold more together than a row does", () => {
    const message = `rows that hold together at most 4 shapes, 12 of each and ${maxRowNumber}`;
    const past = [
      [row([t("circle", 7)], 7), row([t("circle", 6)], 6)],
      [row([t("circle")], 6000), row([t("circle"), t("square")], 4001)],
      [row([t("circle"), t("a"), t("b")], 3), row([t("square"), t("triangle")], 2)],
    ];
    const more = { ...things, a: shape("star", "red"), b: shape("moon", "blue") };
    for (const balances of past) {
      expect(errorsOf({ ...key, things: more, balances })).toEqual([
        { path: "/balances", message },
      ]);
    }
  });
});

describe("the moves on the new row", () => {
  const scene = read(key);
  const start = balance.start(scene);
  const joined = (state: unknown) => (state as { joined: unknown }).joined;

  test("add a row and take it out, whatever the order, the task's rows as they are", () => {
    expect(start).toEqual({ chosen: null, joined: joinedIn([]) });
    const one = play(scene, start, { join: 3 }, { join: 1 });
    expect(joined(one)).toEqual(joinedIn([1, 3]));
    expect(one).toEqual(play(scene, start, { join: 1 }, { join: 3 }));
    expect(heldIn(scene, joinedOf(scene, one))).toEqual({
      things: [
        { thing: "triangle", count: 2 },
        { thing: "circle", count: 1 },
        { thing: "square", count: 1 },
      ],
      number: 37,
    });
    expect(play(scene, one, { join: 1 }, { join: 3 })).toEqual(start);
  });

  test("halve what is even, take a row off the half and put it back, and give the half back", () => {
    const done = play(scene, start, ...all, half);
    expect(heldIn(scene, joinedOf(scene, done)).number).toBe(25);
    const off = play(scene, done, { join: 1 });
    expect(joined(off)).toEqual(joinedIn([1, 2, 3], 1, [1]));
    expect(heldIn(scene, joinedOf(scene, off))).toEqual({
      things: [{ thing: "square", count: 1 }],
      number: 8,
    });
    expect(play(scene, off, { join: 1 })).toEqual(done);
    expect(play(scene, done, half)).toEqual(play(scene, start, ...all));
  });

  test("halve again while everything is even, and then give every half back", () => {
    const four = read({
      ...twos,
      join: true,
      balances: [
        row([t("triangle", 3), t("circle")], 100),
        row([t("triangle"), t("circle", 3)], 60),
      ],
      box: [10, 30, 40],
    });
    let state = play(four, balance.start(four), { join: 1 }, { join: 2 });
    const numbers = [80, 40, 160].map((number) => {
      state = play(four, state, half);
      expect(heldIn(four, joinedOf(four, state)).number).toBe(number);
      return number;
    });
    expect(numbers).toHaveLength(3);
    expect(canShare(four, joinedOf(four, state))).toBe(true);
  });

  test("are refused by why", () => {
    const [two, done] = [play(scene, start, ...all.slice(0, 2)), play(scene, start, ...all, half)];
    const off = play(scene, done, { join: 1 });
    expect(reason(scene, start, half)).toBe("nothing-joined");
    expect(reason(scene, two, half)).toBe("not-even");
    expect(reason(scene, off, half)).toBe("row-off");
    expect(reason(scene, off, { join: 2 })).toBe("not-held");
    for (const n of [0, 4, 1.5, "1"]) expect(reason(scene, start, { join: n })).toBe("no-row");
    for (const move of [{ halve: false }, { join: 1, halve: true }, {}]) {
      expect(reason(scene, start, move)).toBe("not-a-move");
    }
    for (const move of [
      { swap: { shape: "square", number: 8 } },
      { take: { thing: "square", row: 2 } },
      { suppose: { shape: "square", number: 8 } },
    ]) {
      expect(reason(scene, start, move)).toBe("op-not-in-scene");
    }
    const plain = read({ ...key, join: false });
    for (const move of [{ join: 1 }, half]) {
      expect(reason(plain, balance.start(plain), move)).toBe("op-not-in-scene");
    }
  });

  test("list every move the rules take, and choose no number where the goal asks the new row", () => {
    const listed = (s: Scene, state: unknown) => boxMoves(s, state).filter((m) => !("choose" in m));
    expect(boxMoves(scene, start)).toHaveLength(key.box.length + 3);
    expect(listed(scene, start)).toEqual(all);
    const done = play(scene, start, ...all, half);
    expect(listed(scene, done)).toEqual([...all, half]);
    expect(listed(scene, play(scene, done, { join: 2 }))).toEqual([{ join: 2 }]);
    const steps = read({ ...key, goal: { joined: [t("circle")] } });
    expect(boxMoves(steps, balance.start(steps))).toEqual(all);
    expect(reason(steps, balance.start(steps), { choose: 8 })).toBe("op-not-in-scene");
  });

  test("choose a number beside the new row, and keep each through the other", () => {
    const both = play(scene, start, { choose: 25 }, { join: 2 }, { choose: 8 });
    expect(both).toEqual({ chosen: 8, joined: joinedIn([2]) });
    expect(balance.meets(scene, both as State)).toBe(true);
    expect(reason(scene, start, { choose: 9 })).toBe("not-in-box");
  });
});

describe("a state no moves leave", () => {
  const scene = read(key);

  test("counts as a new row with nothing in it", () => {
    const empty = joinedIn([]);
    for (const joined of [
      undefined,
      null,
      [1, 2],
      {},
      joinedIn([1, 2], 1),
      joinedIn([1, 2, 3], 2),
      joinedIn([1, 2, 3], -1),
      joinedIn([1, 2, 3], 0.5),
      joinedIn([1, 2, 3], 0, [1]),
      joinedIn([1, 2, 3], 1, [1, 2]),
      { rows: "123", halves: 0, off: [] },
    ]) {
      expect(joinedOf(scene, { chosen: null, joined }), JSON.stringify(joined)).toEqual(empty);
    }
    for (const state of [undefined, null, 5, "x"]) expect(joinedOf(scene, state)).toEqual(empty);
  });

  test("names each row once, in order, and none the scene lacks", () => {
    const given = { joined: { rows: [3, 1, 3, 9, "2"], halves: 0, off: [] } };
    expect(joinedOf(scene, given)).toEqual(joinedIn([1, 3]));
  });
});

describe("the shape rows joined tell", () => {
  test("where no row tells one alone: the rows, the parts of their sum and the row taken off", () => {
    expect(foundOf(read(key))[0]).toEqual({
      joined: [1, 2, 3],
      shared: 2,
      off: 1,
      thing: "square",
      number: 8,
    });
    // The rest is told row by row.
    expect(foundOf(read(key)).slice(1)).toEqual([
      { row: 2, thing: "circle", number: 5 },
      { row: 1, thing: "triangle", number: 12 },
    ]);
  });

  test("with no place of a new row too, a third of the sum taken off a row", () => {
    expect(foundOf(read(twos))).toEqual([
      { joined: [1, 2], shared: 3, from: 1, thing: "triangle", number: 7 },
      { row: 1, thing: "circle", number: 5 },
    ]);
  });

  test("alone in the sum, and in what a row leaves of half of it", () => {
    // Two and one of each shape with the third taken away: the sum is triangles alone.
    const alone = read({
      ...twos,
      balances: [
        row([t("triangle"), t("circle")], 12),
        row([t("triangle"), { thing: "circle", minus: true }], 2),
      ],
      box: [5, 7],
    });
    expect(foundOf(alone)[0]).toEqual({ joined: [1, 2], shared: 1, thing: "triangle", number: 7 });
    // One and three, five and one: half of the sum is three and two, and the third row two of each.
    const from = read({
      ...twos,
      balances: [
        row([t("triangle"), t("circle", 3)], 22),
        row([t("triangle", 5), t("circle")], 40),
        row([t("triangle", 2), t("circle", 2)], 24),
      ],
    });
    expect(foundOf(from)[0]).toEqual({
      joined: [1, 2],
      shared: 2,
      off: 3,
      thing: "triangle",
      number: 7,
    });
  });

  test("none of a row said twice, which the reading refuses with a goal", () => {
    const twice = { ...twos, balances: [twos.balances[0], twos.balances[0]] };
    expect(errorsOf(twice).length).toBeGreaterThan(0);
    const { goal: _goal, ...free } = twice;
    expect(foundOf(read(free))).toEqual([]);
  });

  test("one row alone where it does, whatever joining would tell", () => {
    const easy = read({ ...key, balances: [...pairs, row([t("circle")], 5)] });
    expect(foundOf(easy)[0]).toEqual({ row: 4, thing: "circle", number: 5 });
  });
});

describe("rows beside a box", () => {
  test("give a shape a number past any a row writes, up to a thousand", () => {
    const a = {
      ...twos,
      things: { a: things.triangle, b: things.circle },
      goal: { weight: [t("a")] },
    };
    const right = (left: unknown[], ...right: unknown[]) => ({ left, right, tilt: "level" });
    for (const [balances, number] of [
      [[right([t("a")], { number: 60 }, { number: 60 })], 120],
      [[right([t("a"), { number: 50, minus: true }], { number: 60 })], 110],
      [[row([t("b")], 90), right([t("a")], t("b", 2))], 180],
    ] as const) {
      expect(prove(balance, { ...a, balances, box: [number, 7] }, "0")).toMatchObject({
        key: number,
      });
    }
  });

  test("tell no shape by a balance that tips", () => {
    const tipped = read({
      things: twos.things,
      balances: [{ ...twos.balances[0], tilt: "left" }, twos.balances[1]],
      moves: ["off"],
    });
    expect(foundOf(tipped)).toEqual([]);
  });
});

describe("the goal of the new row", () => {
  const goal = { joined: [t("square"), t("triangle"), t("circle")] };

  test("is met by the shapes asked and no other, whatever their order", () => {
    const scene = read({ ...key, goal });
    const start = balance.start(scene);
    const met = (...moves: unknown[]) =>
      balance.meets(scene, play(scene, start, ...moves) as State);
    expect(balance.meets(scene, start)).toBe(false);
    expect(met(...all)).toBe(false);
    expect(met(...all, half)).toBe(true);
    expect(met(...all, half, { join: 1 })).toBe(false);
  });

  test("is proven by the fewest moves, or unreachable", () => {
    const proof = (joined: unknown[]) => prove(balance, { ...key, goal: { joined } }, "0");
    expect(proof(goal.joined)).toMatchObject({ key: 4 });
    expect(proof([t("triangle", 2), t("circle", 2), t("square", 2)])).toMatchObject({ key: 3 });
    expect(proof([t("triangle", 3)])).toMatchObject({ key: "unreachable" });
  });

  test("names shapes on the rows, and no number or minus", () => {
    for (const joined of [
      [],
      [t("star")],
      [{ number: 8 }],
      [{ thing: "circle", minus: true }],
      "circle",
    ]) {
      expect(errorsOf({ ...key, goal: { joined } }).length, JSON.stringify(joined)).toBeGreaterThan(
        0,
      );
    }
  });
});

describe("the schema of a scene that joins its rows", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false });
  ajv.addSchema(balanceSchema());
  const valid = ajv.compile({ $ref: schemaId(version) });
  const part = (name: string) =>
    ajv.compile({ $ref: `${schemaId(version)}#/$defs/${name}`, unevaluatedProperties: false });
  const [stateValid, moveValid] = [part("state"), part("move")];
  const { box: _box, ...noBox } = key;

  // The schema refuses all of these but what it cannot say: a sum over the rows.
  const samples: readonly [string, unknown, boolean, boolean][] = [
    ["the new row", key, true, true],
    ["no new row", { ...key, join: false }, true, true],
    ["a goal of the new row", { ...key, goal: { joined: [t("circle", 2)] } }, true, true],
    ["a new row by a word", { ...key, join: "yes" }, false, false],
    ["a goal of the new row with none", { ...twos, goal: { joined: [t("circle")] } }, false, false],
    ["a new row with no box", { ...noBox, moves: ["off"] }, false, false],
    ["a new row and numbers written", { ...key, goal: { values: [t("circle")] } }, false, false],
    ["a new row and a supposition", { ...key, suppose: true }, false, false],
    ["a new row of one row", { ...key, balances: [row([t("square")], 8)] }, false, false],
    [
      "a number left of a row",
      { ...key, balances: [...pairs, { ...row([t("circle"), { number: 2 }], 7) }] },
      false,
      false,
    ],
    [
      "a shape right of a row",
      {
        ...key,
        balances: [...pairs, { left: [t("square")], right: [t("circle")], tilt: "level" }],
      },
      false,
      false,
    ],
    [
      "rows past a thousand together",
      { ...key, balances: pairs.map((b) => ({ ...b, right: [{ number: 400 }] })) },
      true,
      false,
    ],
  ];

  test.each(samples)("takes %s as the kind reads it, or more", (_name, scene, schema, kind) => {
    expect(valid(scene), JSON.stringify(valid.errors)).toBe(schema);
    expect(balance.read(scene).ok).toBe(kind);
  });

  test("takes every state and move of such a scene, and no other", () => {
    const scene = read(key);
    const graph = stateGraph(balance, key, "0");
    if (!graph.ok) throw new Error("no graph");
    for (const { state } of graph.graph.nodes) {
      expect(stateValid(state), JSON.stringify(state)).toBe(true);
      for (const move of balance.moves(scene, state)) expect(moveValid(move)).toBe(true);
    }
    for (const move of [{ join: 0 }, { join: 7 }, { halve: false }, { join: 1, halve: true }]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    for (const state of [
      { chosen: null, joined: { rows: [1], halves: 0 } },
      { chosen: null, joined: joinedIn([7]) },
      { chosen: null, joined: joinedIn([1, 1]) },
      { chosen: null, joined: joinedIn([1], 4) },
      { chosen: null, joined: joinedIn([1]), values: {} },
      { joined: joinedIn([1]) },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
  });
});

describe("the states of a scene that joins its rows", () => {
  const states = (scene: unknown): number => {
    const graph = stateGraph(balance, scene, "0");
    if (!graph.ok) throw new Error("no graph");
    return graph.graph.nodes.length;
  };
  const vector = (name: string): Json =>
    JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")).scene;

  test("are few on the scenes of grade 3's lesson of shape sums", () => {
    expect(
      ["key", "key-one-of-each", "fork", "box"].map((name) =>
        states(vector(`shape-sums-3-${name}`)),
      ),
    ).toEqual([72, 12, 60, 72]);
  });

  test("stay under the kind's limit with five rows alike and a box of six, and pass it with six", {
    timeout: 60_000,
  }, () => {
    const alike = (length: number) => ({
      things: { circle: things.circle, square: things.square },
      balances: Array.from({ length }, () => row([t("circle", 2), t("square", 2)], 20)),
      box: [1, 2, 3, 4, 5, 10],
      join: true,
    });
    // Two of each shape on a row, the most six rows hold together: the most ways to take rows off a half.
    expect(heldInAll(read(alike(6))).things.map(({ count }) => count)).toEqual([12, 12]);
    expect(states(alike(5))).toBe(1211);
    expect(1211).toBeLessThan(limit);
    expect(stateGraph(balance, alike(6), "0")).toMatchObject({ undecided: "limit" });
  });
});
