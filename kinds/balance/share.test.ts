// The sum of the rows shared, "join": "share": how every row at once tells what one of each thing
// comes to; what each move does and why the rules refuse it; what a state of no moves counts as; the
// goal of one of each together, beside a new row and beside none; what a fork supposes of it; letters
// in place of shapes; the steps of grade 5's lesson, each right or one its words answer; the schema
// against the reading, of scenes, moves and states; and how many states such scenes have.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { prove, stateGraph } from "../../cores/search.ts";
import { boxMoves, togetherOf } from "./box.ts";
import { balance } from "./index.ts";
import {
  canShare,
  heldIn,
  heldInAll,
  isShared,
  joinedOf,
  supposedSum,
  toldTogether,
} from "./join.ts";
import type { Move, Scene, State } from "./kind.ts";
import { letterOf, maxShared, timesEach } from "./scene.ts";
import { balanceSchema, schemaId, version } from "./schema.ts";

const t = (thing: string, count = 1) => ({ thing, count });
const row = (left: unknown[], number: number) => ({ left, right: [{ number }], tilt: "level" });
const letter = (name: string) => ({ letter: name });

const things = { x: letter("x"), y: letter("y"), z: letter("z"), k: letter("k") };
const one = [t("x"), t("y"), t("z"), t("k")];
// Every letter in three of the four rows: 252 in all, 84 of one of each.
const key = {
  things,
  balances: [
    row([t("x"), t("y"), t("z")], 60),
    row([t("y"), t("z"), t("k")], 66),
    row([t("z"), t("k"), t("x")], 72),
    row([t("k"), t("x"), t("y")], 54),
  ],
  box: [18, 24, 63, 84],
  join: "share",
  goal: { together: true } as unknown,
};
// Two pens + a pad = 70, a pen + two pads = 80.
const fork = {
  things: { pen: { picture: "pencil" }, pad: { picture: "notebook" } },
  balances: [row([t("pen", 2), t("pad")], 70), row([t("pen"), t("pad", 2)], 80)],
  box: [10, 50, 75, 150],
  join: "share",
  suppose: "together",
  goal: { together: true },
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
const paths = (scene: unknown) => errorsOf(scene).map(({ path }) => path);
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
const join = (n: number) => ({ join: n });
const every = [1, 2, 3, 4].map(join);
const share = { share: true };
const suppose = (together: unknown) => ({ suppose: { together } });

const ajv = new Ajv2020({ strict: false }).addSchema(balanceSchema());
const checks = (name?: string) => {
  const at = name === undefined ? schemaId(version) : `${schemaId(version)}#/$defs/${name}`;
  const check = ajv.compile({ $ref: at, unevaluatedProperties: false });
  return (value: unknown) => check(value) === true;
};
const valid = checks();

describe("where the scene shares the sum of its rows", () => {
  test("lays the place of a new row laid for every row at once", () => {
    const scene = read(key);
    expect(scene).toMatchObject({ join: true, joinShare: true, joinLess: false });
    expect(read({ ...key, join: true })).toMatchObject({ join: true, joinShare: false });
    expect(heldInAll(scene)).toEqual({ things: one.map((i) => t(i.thing, 3)), number: 252 });
  });

  test("tells one of each by every row and by how many it is shared", () => {
    expect(toldTogether(read(key))).toEqual({ joined: [1, 2, 3, 4], shared: 3, number: 84 });
    expect(prove(balance, key, "0")).toMatchObject({
      key: 84,
      witness: { together: { joined: [1, 2, 3, 4], shared: 3, number: 84 } },
    });
    // No letter of these is told alone.
    const pairs = [
      row([t("x"), t("y")], 14),
      row([t("y"), t("z")], 20),
      row([t("z"), t("k")], 20),
      row([t("k"), t("x")], 14),
    ];
    const scene = { things, balances: pairs, box: [17, 34], goal: { together: true } };
    expect(prove(balance, scene, "0")).toMatchObject({ key: 34 });
    expect(prove(balance, { ...scene, goal: { weight: [t("x")] } }, "0")).toMatchObject({
      undecided: "invalid",
    });
  });

  test("counts how often each thing stands, and none where one stands otherwise or too often", () => {
    const { things: ids, balances } = read(key);
    expect(timesEach(ids, balances)).toBe(3);
    expect(timesEach(ids, balances.slice(1))).toBeUndefined();
    expect(timesEach(ids, balances.slice(0, 1))).toBeUndefined();
    const many = (n: number) => [{ left: [t("x", n)] }] as never;
    expect(timesEach(new Map([["x", 0]]), many(maxShared))).toBe(maxShared);
    expect(timesEach(new Map([["x", 0]]), many(maxShared + 1))).toBeUndefined();
    expect(timesEach(new Map(), balances)).toBeUndefined();
  });

  test.each([
    ["a letter in two rows of three", { ...key, balances: key.balances.slice(0, 3) }, "/balances"],
    [
      "the same rows with no place of a new one",
      { ...key, join: undefined, balances: key.balances.slice(0, 3) },
      "/balances",
    ],
    [
      "a sum with no equal parts",
      { ...key, balances: [...key.balances.slice(0, 3), row([t("k"), t("x"), t("y")], 55)] },
      "/balances",
    ],
    [
      "a shape on the right of a row of no new one",
      {
        ...fork,
        join: undefined,
        suppose: undefined,
        balances: [
          { left: [t("pen", 2)], right: [t("pad", 2)], tilt: "level" },
          row([t("pad", 2)], 80),
        ],
      },
      "/balances/0",
    ],
    ["a goal together of nothing", { ...key, goal: { together: false } }, "/goal/together"],
    [
      "a goal together and a shape",
      { ...key, goal: { together: true, weight: one } },
      "/goal/together",
    ],
    ["a goal together beside no box", { ...key, box: undefined, join: undefined }, "/goal"],
    ["a supposition with another goal", { ...fork, goal: { weight: [t("pen")] } }, "/suppose"],
    ["a supposition with no new row", { ...fork, join: undefined }, "/suppose"],
    ["a supposition where a row comes off a row", { ...fork, join: "less" }, "/suppose"],
    ["another word for the new row", { ...key, join: "shared" }, "/join"],
    ["a letter of spaces", { ...key, things: { ...things, k: letter(" ") } }, "/things/k/letter"],
    [
      "a letter too long",
      { ...key, things: { ...things, k: letter("letters") } },
      "/things/k/letter",
    ],
    ["a letter twice", { ...key, things: { ...things, k: letter("x") } }, "/things/k/letter"],
  ])("refuses %s", (_, scene, path) => {
    expect(paths(scene)).toContain(path);
    expect(balance.read(scene).ok).toBe(false);
  });

  test("takes a letter on rows alone, never on pans", () => {
    const pans = {
      things: { x: letter("x"), y: { shape: "circle", color: "blue" } },
      balances: [{ left: [t("x")], right: [t("y")], tilt: "level" }],
    };
    expect(paths(pans)).toContain("/things/x/letter");
    expect(letterOf({ letter: "x" })).toBe("x");
    expect(letterOf({ shape: "circle", color: "blue" })).toBeUndefined();
    expect(letterOf(undefined)).toBeUndefined();
  });
});

describe("the moves where the sum is shared", () => {
  const scene = read(key);
  const start = balance.start(scene);

  test("add every row, share by how often each stands, and take a row off the share", () => {
    expect(start).toEqual({ chosen: null, joined: made([]) });
    const all = play(scene, start, ...every);
    expect(joined(all)).toEqual(made([1, 2, 3, 4]));
    expect(heldIn(scene, joinedOf(scene, all)).number).toBe(252);
    const part = play(scene, all, share);
    expect(joined(part)).toEqual(made([1, 2, 3, 4], [], 3));
    expect(heldIn(scene, joinedOf(scene, part))).toEqual({ things: one, number: 84 });
    expect([all, part].map((s) => isShared(joinedOf(scene, s)))).toEqual([false, true]);
    const off = play(scene, part, join(1));
    expect(joined(off)).toEqual(made([1, 2, 3, 4], [1], 3));
    expect(heldIn(scene, joinedOf(scene, off))).toEqual({ things: [t("k")], number: 24 });
    expect(play(scene, off, join(1))).toEqual(part);
    expect(play(scene, part, share)).toEqual(all);
    expect(play(scene, all, ...every)).toEqual(start);
    expect(play(scene, start, ...[...every].reverse())).toEqual(all);
  });

  test("are refused by why", () => {
    const one1 = play(scene, start, join(1));
    const part = play(scene, start, ...every, share);
    const off = play(scene, part, join(1));
    expect(reason(scene, start, share)).toBe("nothing-joined");
    expect(reason(scene, one1, share)).toBe("one-of-each");
    expect(reason(scene, play(scene, one1, join(2)), share)).toBe("unlike-counts");
    expect(reason(scene, off, share)).toBe("row-off");
    expect(reason(scene, off, join(2))).toBe("not-held");
    expect(reason(scene, start, { halve: true })).toBe("op-not-in-scene");
    for (const n of [0, 5, "1"]) expect(reason(scene, start, join(n as number))).toBe("no-row");
    for (const move of [{ share: false }, { share: 3 }, { join: 1, ...share }]) {
      expect(reason(scene, start, move)).toBe("not-a-move");
    }
    expect(reason(scene, start, suppose(84))).toBe("op-not-in-scene");
  });

  test("light the button where a tap does something", () => {
    const lit = (...moves: unknown[]) =>
      canShare(scene, joinedOf(scene, play(scene, start, ...moves)));
    expect(lit()).toBe(false);
    expect(lit(join(1))).toBe(false);
    expect(lit(...every)).toBe(true);
    expect(lit(...every, share)).toBe(true);
    expect(lit(...every, share, join(1))).toBe(false);
  });

  test.each([
    ["a share by another number", made([1, 2, 3, 4], [], 2)],
    ["a share of a sum of unlike counts", made([1, 2], [], 2)],
    ["a row off no share", made([1, 2, 3, 4], [1])],
    ["two rows off one of each", made([1, 2, 3, 4], [1, 2], 3)],
    ["a share by none", made([1, 2, 3, 4], [], 0)],
    ["a new row that is halved", { rows: [1, 2, 3, 4], halves: 1, off: [] }],
    ["no new row", null],
  ])("count %s as an empty new row", (_, given) => {
    expect(joinedOf(scene, { chosen: null, joined: given })).toEqual(made([]));
  });

  test("keep a graph far within the kind's limits, with a supposition or none", () => {
    for (const [given, most] of [
      [key, 200],
      [{ ...key, goal: { weight: [t("k")] } }, 200],
      [fork, 200],
    ] as const) {
      const built = stateGraph(balance, given, "0");
      if (!built.ok) throw new Error(JSON.stringify(built));
      expect(built.graph.nodes.length).toBeLessThanOrEqual(most);
    }
  });
});

describe("what a fork supposes of one of each", () => {
  const scene = read(fork);
  const start = balance.start(scene);

  test("stands beside the new row, one number of the box at a time", () => {
    expect(start).toEqual({ chosen: null, joined: made([]), supposed: null });
    const state = play(scene, start, suppose(75), join(1));
    expect(state).toEqual({ chosen: null, joined: made([1]), supposed: { together: 75 } });
    expect(play(scene, state, suppose(50), { choose: 50 })).toEqual({
      chosen: 50,
      joined: made([1]),
      supposed: { together: 50 },
    });
    expect(boxMoves(scene, state).filter((m) => "suppose" in m)).toEqual(
      [10, 50, 150].map((n) => suppose(n)),
    );
    expect(togetherOf(scene, state)).toEqual({ together: 75 });
    for (const supposed of [{ together: 30 }, { together: "75" }, { shape: "pen", number: 10 }, 75])
      expect(togetherOf(scene, { ...start, supposed })).toBeNull();
    expect(togetherOf(read(key), { supposed: { together: 84 } })).toBeNull();
  });

  test("is refused with a number the box lacks, and of one shape or a side of a row", () => {
    expect(reason(scene, start, suppose(30))).toBe("not-in-box");
    expect(reason(scene, start, suppose("75"))).toBe("not-in-box");
    expect(reason(scene, start, { suppose: { shape: "pen", number: 10 } })).toBe("op-not-in-scene");
    expect(reason(scene, start, { suppose: { take: 1, balance: 1, from: "left" } })).toBe(
      "op-not-in-scene",
    );
  });

  test("makes of the new row so many times itself, and of unlike counts nothing", () => {
    const of = (together: number, ...moves: unknown[]) =>
      supposedSum(scene, joinedOf(scene, play(scene, start, ...moves)), { together });
    expect(of(75, join(1), join(2))).toEqual({ times: 3, number: 225, fits: false });
    expect(of(10, join(1), join(2))).toEqual({ times: 3, number: 30, fits: false });
    expect(of(50, join(1), join(2))).toEqual({ times: 3, number: 150, fits: true });
    expect(of(50, join(1), join(2), share)).toEqual({ times: 1, number: 50, fits: true });
    expect(of(50)).toBeUndefined();
    expect(of(50, join(1))).toBeUndefined();
  });
});

// Each step's expected state is one the taps reach, and each other state its words answer is too.
describe("the steps of grade 5's lesson of shape sums", () => {
  const vector = (name: string) =>
    (
      JSON.parse(
        readFileSync(new URL(`./vectors/shape-sums-5-${name}.json`, import.meta.url), "utf8"),
      ) as { scene: Record<string, unknown> }
    ).scene;

  test.each([
    {
      step: "Key, all rows",
      scene: "key-three-of-each",
      right: every,
      key: 4,
      wrong: [
        [],
        ...every.map((move) => [move]),
        ...every.map((_, n) => every.filter((_, at) => at !== n)),
      ],
    },
    {
      step: "Key, the sum shared",
      scene: "key-one-of-each",
      right: [...every, share],
      key: 5,
      wrong: [[], every, every.slice(1), ...every.map((move) => [...every, share, move])],
    },
    {
      step: "Key, k left alone",
      scene: "key-k-left",
      right: [...every, share, join(1)],
      key: 6,
      wrong: [[...every, share], ...every.slice(1).map((move) => [...every, share, move])],
    },
    {
      step: "Box, both rows",
      scene: "box-three-of-each",
      right: [join(1), join(2)],
      key: 2,
      wrong: [[], [join(1)], [join(2)]],
    },
  ])("$step: its state is reached and meets its goal", (step) => {
    const given = vector(step.scene);
    const scene = read(given);
    const start = balance.start(scene);
    const right = play(scene, start, ...step.right);
    expect(prove(balance, given, "0")).toMatchObject({ key: step.key });
    expect(balance.meets(scene, right as State)).toBe(true);
    for (const moves of step.wrong) {
      expect(balance.meets(scene, play(scene, start, ...moves) as State)).toBe(false);
    }
  });

  test.each([
    ["riddle", 9],
    ["key", 84],
    ["key-one-letter", 24],
    ["key-x-alone", 18],
    ["fork", 50],
    ["fork-pencil", 20],
    ["fork-halves", 50],
    ["parcels", 180],
    ["letters-in-pairs", 34],
    ["box", 9],
    ["box-buttons-in-three-jars", 90],
    ["box-honey-on-both-pans", 240],
    ["box-two-long-paper-strips", 69],
    ["box-three-bills-at-toy-stall", 63],
  ])("%s: its number", (name, number) => {
    expect(prove(balance, vector(name), "0")).toMatchObject({ key: number });
  });
});

describe("the schema of a shared sum", () => {
  test("holds the scenes the kind reads, and none it refuses by a member of its own", () => {
    for (const scene of [
      key,
      fork,
      { ...fork, join: true },
      { ...fork, suppose: undefined, join: undefined },
      { ...key, goal: { weight: [t("k")] } },
      { ...key, goal: { joined: one } },
    ].map((scene) => JSON.parse(JSON.stringify(scene)) as unknown)) {
      expect(errorsOf(scene)).toEqual([]);
      expect(valid(scene)).toBe(true);
    }
    for (const scene of [
      { ...key, join: "shared" },
      { ...key, goal: { together: false } },
      { ...key, goal: { together: true, weight: one } },
      { ...fork, suppose: "all" },
      { ...key, things: { ...things, k: { letter: "" } } },
      { ...key, things: { ...things, k: { letter: "letters" } } },
    ]) {
      expect(errorsOf(scene)).not.toEqual([]);
      expect(valid(scene)).toBe(false);
    }
  });

  test("holds every state its moves leave, and every move", () => {
    for (const given of [key, fork, { ...fork, join: true }]) {
      const built = stateGraph(balance, given, "0");
      if (!built.ok) throw new Error(JSON.stringify(built));
      const scene = read(given);
      const [state, move] = [checks("state"), checks("move")];
      for (const node of built.graph.nodes) {
        expect(state(node.state), JSON.stringify(node.state)).toBe(true);
        for (const m of boxMoves(scene, node.state)) expect(move(m), JSON.stringify(m)).toBe(true);
      }
    }
  }, 30_000);
});
