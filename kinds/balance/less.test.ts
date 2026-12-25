// A row taken off a row in the new one, "join": "less": where the scene lays it; what each move does
// and why the rules refuse it; what a state of no moves counts as; which shape one row less another
// tells, before rows added and after, and one row taken two or three times; the goal of the new row;
// the states of the steps of grade 4's lesson, each right or one its words answer; the schema against the reading; and
// how many states such scenes have.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { prove, stateGraph } from "../../cores/search.ts";
import { boxMoves, breaksOf, foundOf } from "./box.ts";
import { balance } from "./index.ts";
import { canShare, heldIn, heldInAll, isShared, joinedOf } from "./join.ts";
import type { Move, Scene, State } from "./kind.ts";
import { balanceSchema, schemaId, version } from "./schema.ts";

const things = {
  triangle: { shape: "triangle", color: "red" },
  circle: { shape: "circle", color: "blue" },
};
const t = (thing: string, count = 1) => ({ thing, count });
const row = (left: unknown[], number: number) => ({ left, right: [{ number }], tilt: "level" });

// Two triangles + three circles = 84, two triangles + seven circles = 132.
const key = {
  things,
  balances: [
    row([t("triangle", 2), t("circle", 3)], 84),
    row([t("triangle", 2), t("circle", 7)], 132),
  ],
  box: [12, 24, 36, 48],
  join: "less",
  goal: { weight: [t("triangle")] },
};
// Two triangles + a circle = 50, three triangles + two circles = 80.
const fork = {
  things,
  balances: [row([t("triangle", 2), t("circle")], 50), row([t("triangle", 3), t("circle", 2)], 80)],
  box: [10, 15, 20, 30],
  suppose: "number",
  goal: { weight: [t("triangle")] },
};

const at = { version: 0, seed: "0" };
const read = (scene: unknown): Scene => {
  const done = balance.read(scene);
  if (!done.ok) throw new Error(JSON.stringify(done.errors));
  return done.scene;
};
const errorsOf = (scene: unknown) => {
  const done = balance.read(scene);
  return done.ok ? [] : done.errors;
};
const play = (scene: Scene, state: unknown, ...moves: unknown[]): unknown =>
  moves.reduce((now, move) => {
    const done = balance.play(scene, now as State, move as Move, at);
    if (!done.ok) throw new Error(`${JSON.stringify(move)}: ${done.reason}`);
    return done.state;
  }, state);
const reason = (scene: Scene, state: unknown, move: unknown) => {
  const done = balance.play(scene, state as State, move as Move, at);
  return done.ok ? "ok" : done.reason;
};
const made = (rows: number[], off: number[] = [], shared = 1) => ({ rows, off, shared });
const joined = (state: unknown) => (state as { joined: unknown }).joined;
const [one, two] = [{ join: 1 }, { join: 2 }];
const share = { share: true };

describe("where the scene takes a row off a row", () => {
  test("lays the place of a new row, beside a box of rows, with nothing supposed", () => {
    expect(read(key)).toMatchObject({ join: true, joinLess: true });
    expect(read({ ...key, join: true })).toMatchObject({ join: true, joinLess: false });
    expect(errorsOf({ ...key, suppose: "number" })).toContainEqual({
      path: "/suppose",
      message: "false: where rows are joined nothing is supposed",
    });
    expect(errorsOf({ ...key, goal: { values: [t("circle")] } })).toHaveLength(1);
    expect(errorsOf({ ...key, balances: key.balances.slice(0, 1) }).length).toBeGreaterThan(0);
  });

  test("takes rows that added would pass a row's bounds, since it never adds them", () => {
    const long = [
      row([t("triangle", 2), t("circle", 9)], 6000),
      row([t("triangle", 2), t("circle", 12)], 7200),
    ];
    const scene = { ...key, balances: long, box: [400, 1200], goal: { weight: [t("circle")] } };
    expect(errorsOf({ ...scene, join: true })).toHaveLength(1);
    expect(prove(balance, scene, "0")).toMatchObject({ key: 400 });
  });

  test("lays the place for the row of the most shapes with the greatest number", () => {
    const scene = read({
      ...key,
      balances: [row([t("triangle", 3)], 1500), row([t("triangle"), t("circle", 4)], 520)],
      goal: undefined,
    });
    expect(heldInAll(scene)).toEqual({
      things: [t("triangle"), t("circle", 4)],
      number: 1500,
    });
  });
});

describe("the moves where a row comes off a row", () => {
  const scene = read(key);
  const start = balance.start(scene);

  test("begin the new row as one, take another off it, and share the one shape left", () => {
    expect(start).toEqual({ chosen: null, joined: made([]) });
    const begun = play(scene, start, two);
    expect(joined(begun)).toEqual(made([2]));
    const less = play(scene, begun, one);
    expect(joined(less)).toEqual(made([2], [1]));
    expect(heldIn(scene, joinedOf(scene, less))).toEqual({ things: [t("circle", 4)], number: 48 });
    const shared = play(scene, less, share);
    expect(joined(shared)).toEqual(made([2], [1], 4));
    expect(heldIn(scene, joinedOf(scene, shared))).toEqual({ things: [t("circle")], number: 12 });
    expect([less, shared].map((state) => isShared(joinedOf(scene, state)))).toEqual([false, true]);
    expect(play(scene, shared, share)).toEqual(less);
    expect(play(scene, less, one)).toEqual(begun);
    for (const state of [begun, less]) expect(play(scene, state, two)).toEqual(start);
  });

  test("are refused by why", () => {
    const [short, long] = [play(scene, start, one), play(scene, start, two)];
    const shared = play(scene, long, one, share);
    expect(reason(scene, start, share)).toBe("nothing-joined");
    expect(reason(scene, short, two)).toBe("not-held");
    expect(reason(scene, long, share)).toBe("two-shapes");
    for (const move of [one, two]) expect(reason(scene, shared, move)).toBe("row-shared");
    for (const n of [0, 3, "1"]) expect(reason(scene, start, { join: n })).toBe("no-row");
    expect(reason(scene, long, { halve: true })).toBe("op-not-in-scene");
    for (const move of [
      { share: false },
      { share: 4 },
      { share: 4, balance: 1 },
      { join: 1, ...share },
    ])
      expect(reason(scene, start, move)).toBe("not-a-move");
    // One of a shape is left, and a row whole is not all taken.
    const same = read({ ...key, balances: [key.balances[0], key.balances[0]], goal: undefined });
    expect(reason(same, play(same, balance.start(same), one), two)).toBe("not-held");
    const more = read({
      ...key,
      balances: [key.balances[0], row([t("triangle", 2), t("circle", 4)], 96)],
    });
    expect(reason(more, play(more, balance.start(more), two, one), share)).toBe("one-left");
    // Where rows are added, and beside no new row, nothing is shared.
    for (const join of [true, false]) {
      const other = read({ ...key, join });
      expect(reason(other, balance.start(other), share)).toBe("op-not-in-scene");
    }
  });

  test("say whether a tap on the button does something", () => {
    const can = (...moves: unknown[]) =>
      canShare(scene, joinedOf(scene, play(scene, start, ...moves)));
    expect([can(), can(two), can(two, one), can(two, one, share)]).toEqual([
      false,
      false,
      true,
      true,
    ]);
  });

  test("are listed as the rules take them", () => {
    const listed = (...moves: unknown[]) =>
      boxMoves(scene, play(scene, start, ...moves)).filter((m) => !("choose" in m));
    expect(listed()).toEqual([one, two]);
    expect(listed(one)).toEqual([one]);
    expect(listed(two, one)).toEqual([one, two, share]);
    expect(listed(two, one, share)).toEqual([share]);
  });

  test("leave a state from outside that they do not reach an empty new row", () => {
    for (const given of [
      undefined,
      {},
      { rows: [1, 2], halves: 0, off: [] },
      made([1, 2]),
      made([], [1]),
      made([1], [2]),
      made([2], [2]),
      made([2], [1], 2),
      made([2], [1], 0),
      made([2], [1], 1.5),
      made([2], [], 7),
    ]) {
      expect(joinedOf(scene, { joined: given }), JSON.stringify(given)).toEqual(made([]));
    }
    expect(joinedOf(scene, { joined: made([2, 9], [1, 1], 4) })).toEqual(made([2], [1], 4));
  });
});

describe("the shape one row less another tells", () => {
  test("alone, shared among its copies, before any rows added", () => {
    // The two rows added, halved and less row 1 would tell the circle too.
    expect(foundOf(read(key))).toEqual([
      { joined: [2], less: 1, shared: 4, thing: "circle", number: 12 },
      { row: 1, thing: "triangle", number: 24 },
    ]);
    expect(foundOf(read({ ...key, join: false }))[0]).toMatchObject({ less: 1, shared: 4 });
  });

  test("beside another, with a row taken off it or taken off a row, once no rows added do", () => {
    expect(foundOf(read(fork))).toEqual([
      { joined: [2], less: 1, shared: 1, from: 1, thing: "triangle", number: 20 },
      { row: 1, thing: "circle", number: 10 },
    ]);
    const twice = read({
      ...fork,
      balances: [
        row([t("triangle"), t("circle")], 30),
        row([t("triangle", 2), t("circle", 4)], 80),
      ],
    });
    // Row 1 off row 2, and once more off what is left: two circles.
    const told = { joined: [2], less: 1, shared: 1, off: 1, thing: "circle", number: 10 };
    expect(foundOf(twice)[0]).toEqual(told);
  });

  test("breaks each row with a number supposed that does not keep it level", () => {
    const scene = read(fork);
    const breaks = (shape: string, number: number) =>
      breaksOf(scene, { shape, number }, foundOf(scene));
    expect([breaks("triangle", 30), breaks("triangle", 20)]).toEqual([[1, 2], []]);
    expect(breaks("circle", 30)).toEqual([1, 2]);
  });

  const told = (...balances: unknown[]) => {
    const { goal: _goal, ...free } = { ...fork, balances };
    return foundOf(read(free));
  };

  test("none where no row holds another whole and the rows added share into nothing", () => {
    expect(
      told(row([t("triangle", 2), t("circle", 5)], 38), row([t("triangle", 3), t("circle")], 18)),
    ).toEqual([]);
  });

  test("alone, a row taken two or three times, last of all, in the order of the rows", () => {
    const [short, long] = [
      row([t("triangle"), t("circle", 3)], 710),
      row([t("triangle", 2), t("circle")], 820),
    ];
    const circle = { times: 2, shared: 5, thing: "circle", number: 120 };
    expect(told(short, long)).toEqual([
      { joined: [1], less: 2, ...circle },
      { row: 1, thing: "triangle", number: 350 },
    ]);
    expect(told(long, short)[0]).toEqual({ joined: [2], less: 1, ...circle });
    // Three of row 1 hold row 2, with seven circles more; two of it do not.
    const three = row([t("triangle", 3), t("circle", 2)], 130);
    expect(told(row([t("triangle"), t("circle", 3)], 90), three)[0]).toEqual({
      ...{ joined: [1], times: 3, less: 2, shared: 7, thing: "circle", number: 20 },
    });
    // A row that takes a circle away is no part of another, taken twice or not.
    const away = row([t("triangle", 3), { thing: "circle", minus: true }], 40);
    expect(told(row([t("triangle", 2), t("circle", 3)], 100), away)).toEqual([]);
  });
});

describe("the goal of the new row", () => {
  test("is proven by the fewest taps, or unreachable", () => {
    const proof = (asked: unknown) => prove(balance, { ...key, goal: { joined: [asked] } }, "0");
    expect(proof(t("circle", 4))).toMatchObject({ key: 2 });
    expect(proof(t("circle"))).toMatchObject({ key: 3 });
    expect(proof(t("triangle"))).toMatchObject({ key: "unreachable" });
  });
});

describe("the steps of grade 4's lesson of shape sums", () => {
  const scene = (name: string) => {
    const file = new URL(`./vectors/shape-sums-4-${name}.json`, import.meta.url);
    return JSON.parse(readFileSync(file, "utf8")).scene;
  };
  const less = [two, one];

  // Each step on the scene of its own goal: what it opens with, its right state, and the states that
  // its words answer, the one it opens with first; with the button hidden no tap shares.
  test.each([
    ["key-four-circles", [], less, false, [[], [one], [two]]],
    ["key-one-circle", less, [...less, share], true, [less, [two], [], [one]]],
    ["box-two-squares", [], less, false, [[], [one], [two]]],
  ] as const)(
    "%s: every state is right or one its words answer",
    (name, opens, right, button, wrong) => {
      const laid = read(scene(name));
      const reached = (moves: readonly unknown[]) => play(laid, balance.start(laid), ...moves);
      expect(reached(wrong[0])).toEqual(reached(opens));
      expect(balance.meets(laid, reached(right) as State)).toBe(true);
      for (const moves of wrong) expect(balance.meets(laid, reached(moves) as State)).toBe(false);
      const seen = new Map<string, unknown>();
      const queue = [reached(opens)];
      for (let state = queue.pop(); state !== undefined; state = queue.pop()) {
        if (seen.has(JSON.stringify(state))) continue;
        seen.set(JSON.stringify(state), state);
        const moves = balance.moves(laid, state as State);
        for (const move of moves)
          if (button || !("share" in move)) queue.push(play(laid, state, move));
      }
      const worded = [right, ...wrong].map((moves) => JSON.stringify(reached(moves)));
      expect([...seen.keys()].sort()).toEqual(worded.sort());
    },
  );

  test("the fork's wrong options each break both rows, and the right one's number none", () => {
    const tried = read(scene("fork"));
    const breaks = (number: number) =>
      breaksOf(tried, { shape: "diamond", number }, foundOf(tried));
    expect([30, 15, 20].map(breaks)).toEqual([[1, 2], [1, 2], []]);
    expect(play(tried, balance.start(tried), { choose: 30 })).toMatchObject({ supposed: null });
  });
});

describe("the schema of a scene that takes a row off a row", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false });
  ajv.addSchema(balanceSchema());
  const valid = ajv.compile({ $ref: schemaId(version) });
  const part = (name: string) =>
    ajv.compile({ $ref: `${schemaId(version)}#/$defs/${name}`, unevaluatedProperties: false });
  const [stateValid, moveValid] = [part("state"), part("move")];

  test("takes the scene as the kind reads it", () => {
    for (const [scene, ok] of [
      [key, true],
      [{ ...key, goal: { joined: [t("circle", 4)] } }, true],
      [{ ...key, join: "more" }, false],
      [{ ...key, suppose: "number" }, false],
      [{ ...key, box: undefined, moves: ["off"] }, false],
      [{ ...key, goal: { values: [t("circle")] } }, false],
      [{ ...key, balances: [key.balances[0]] }, false],
      [
        {
          ...key,
          balances: [...key.balances, row([{ thing: "circle", minus: true }, t("triangle")], 12)],
        },
        false,
      ],
    ] as const) {
      const given = JSON.parse(JSON.stringify(scene));
      expect(valid(given), JSON.stringify(given)).toBe(ok);
      expect(balance.read(given).ok).toBe(ok);
    }
  });

  test("takes every state and move of it, and no other", () => {
    const scene = read(key);
    const graph = stateGraph(balance, key, "0");
    if (!graph.ok) throw new Error("no graph");
    for (const { state } of graph.graph.nodes) {
      expect(stateValid(state), JSON.stringify(state)).toBe(true);
      for (const move of balance.moves(scene, state)) expect(moveValid(move)).toBe(true);
    }
    for (const move of [{ share: false }, { share: 4 }, { ...share, join: 1 }])
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    for (const other of [
      made([1, 2]),
      made([2], [7]),
      made([2], [1], 0),
      made([2], [1], 13),
      { rows: [2], off: [1] },
      { ...made([2]), halves: 0 },
    ]) {
      expect(stateValid({ chosen: null, joined: other }), JSON.stringify(other)).toBe(false);
    }
  });
});

describe("the states of such a scene", () => {
  const states = (scene: unknown): number => {
    const graph = stateGraph(balance, scene, "0");
    if (!graph.ok) throw new Error("no graph");
    return graph.graph.nodes.length;
  };

  test("are few, on the lesson's scenes and on six rows that each hold the one before", () => {
    expect([states(key), states({ ...key, goal: { joined: [t("circle", 4)] } })]).toEqual([25, 5]);
    const six = Array.from({ length: 6 }, (_, i) =>
      row([t("triangle", 2 * (i + 1)), t("circle", i + 1)], 50 * (i + 1)),
    );
    const { goal: _goal, ...free } = { ...key, balances: six, box: [1, 2, 3, 4, 5, 6] };
    expect(states(free)).toBe(203);
  });
});
