import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { coinAt, maxCoinsIn, paidBy, takeable, takenOf } from "./coins.ts";
import { tree, workLimit } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { schemaId, treeSchema, version } from "./schema.ts";

const read = (input: unknown): Scene => {
  const r = tree.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = tree.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = tree.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const opts = (...ids: number[]) => ids.map((id) => ({ id: String(id), label: String(id) }));

// The lesson's key: a boat of 8 paid from a purse, the tray of six.
const key = {
  coins: {
    holders: [{ id: "purse", look: "purse", coins: [5, 5, 2, 1, 1, 1] }],
    goods: [{ id: "boat", picture: "boat", price: 8 }],
    tray: 6,
  },
  options: opts(2, 3, 4, 6),
  moves: ["take", "choose"],
  goal: { coins: { ask: "fewest", good: "boat" } },
};

const holders = (...lists: { id: string; look: string; label?: string; coins: number[] }[]) => ({
  ...key,
  coins: { ...key.coins, holders: lists },
});

describe("the coins", () => {
  test("name a coin by its holder and place, and nothing else", () => {
    const coins = read(key).coins;
    if (coins === null) throw new Error("no coins");
    expect(coinAt(coins, "purse.3")).toEqual({ holder: coins.holders[0], value: 2 });
    for (const part of ["purse.7", "purse.0", "purse.03", "purse", "tray.1", "A.1", "purse.x"]) {
      expect(coinAt(coins, part)).toBeNull();
    }
  });

  test("take one of a value from a holder, kept biggest first, whatever the order of taps", () => {
    const scene = read(key);
    const start = tree.start(scene);
    expect(start).toEqual({ taken: {}, chosen: null });
    const one = play(scene, start, { take: "purse.6" }, { take: "purse.3" }, { take: "purse.1" });
    const other = play(scene, start, { take: "purse.2" }, { take: "purse.4" }, { take: "purse.3" });
    expect(one).toEqual({ taken: { purse: [5, 2, 1] }, chosen: null });
    expect(other).toEqual(one);
    expect(tree.meets(scene, one)).toBe(true);
    expect(play(scene, one, { choose: "3" })).toEqual({ ...one, chosen: "3" });
  });

  test("list for each holder each value not all taken, biggest first by its first coin, then the options", () => {
    const scene = read(
      holders(
        { id: "A", look: "hand", coins: [2, 5, 2] },
        { id: "B", look: "piggy", coins: [1, 10] },
      ),
    );
    const start = tree.start(scene);
    expect(tree.moves(scene, start)).toEqual([
      { take: "A.2" },
      { take: "A.1" },
      { take: "B.2" },
      { take: "B.1" },
      ...["2", "3", "4", "6"].map((id) => ({ choose: id })),
    ]);
    const taken = play(scene, start, { take: "A.2" }, { take: "B.1" });
    expect(tree.moves(scene, taken).slice(0, 2)).toEqual([{ take: "A.1" }, { take: "B.2" }]);
  });

  test("list no take with the tray full, and with no tray take past it", () => {
    const full = read({ ...key, coins: { ...key.coins, tray: 1 } });
    const state = play(full, tree.start(full), { take: "purse.1" });
    expect(tree.moves(full, state)).toEqual(opts(2, 3, 4, 6).map((o) => ({ choose: o.id })));
    expect(tree.play(full, state, { take: "purse.2" }, at)).toEqual({ ok: false, reason: "full" });
    const open = read({ ...key, coins: { holders: key.coins.holders, goods: key.coins.goods } });
    const taps = ["purse.1", "purse.1", "purse.3", "purse.4", "purse.4", "purse.4"];
    const all = play(open, tree.start(open), ...taps.map((part) => ({ take: part })));
    expect(all.taken).toEqual({ purse: [5, 5, 2, 1, 1, 1] });
    expect(tree.moves(open, all)).toEqual(opts(2, 3, 4, 6).map((o) => ({ choose: o.id })));
  });

  test("read a state from outside as nothing taken where it is no payment the holders allow", () => {
    const coins = read(key).coins;
    if (coins === null) throw new Error("no coins");
    const none = new Map();
    expect(takenOf(coins, { purse: [5, 1] })).toEqual(new Map([["purse", [5, 1]]]));
    for (const value of [
      null,
      [5],
      { hand: [5] },
      { purse: [] },
      { purse: [1, 5] },
      { purse: [2, 2] },
      { purse: ["5"] },
      { purse: 5 },
    ]) {
      expect(takenOf(coins, value)).toEqual(none);
    }
    const small = read({ ...key, coins: { ...key.coins, tray: 2 } }).coins;
    if (small === null) throw new Error("no coins");
    expect(takenOf(small, { purse: [5, 5, 2] })).toEqual(none);
    expect(paidBy(takenOf(coins, { purse: [5, 2, 1] }))).toBe(8);
    expect(takeable(coins, takenOf(coins, { purse: [5, 5] }))).toEqual(["purse.3", "purse.4"]);
  });

  test("read a scene with no options, no moves, no goods and no goal", () => {
    const scene = read({ coins: { holders: key.coins.holders } });
    expect(scene.coins?.goods).toEqual([]);
    expect(scene.coins?.tray).toBeNull();
    expect(tree.start(scene)).toEqual({});
    expect(tree.moves(scene, {})).toEqual([]);
    expect(proofJson(prove(tree, { coins: { holders: key.coins.holders } }, "0"))).toEqual({
      undecided: "no-goal",
    });
  });
});

describe("the goal", () => {
  test("fewest is the fewest taps that pay the price exactly, a good's or its own", () => {
    expect(proofJson(prove(tree, key, "0"))).toMatchObject({
      key: 3,
      ends: [{ taken: { purse: [5, 2, 1] }, chosen: null }],
    });
    const price = { ...key, goal: { coins: { ask: "fewest", price: 10 } } };
    expect(proofJson(prove(tree, price, "0"))).toMatchObject({ key: 2 });
    const none = { ...key, goal: { coins: { ask: "fewest", price: 20 } } };
    expect(proofJson(prove(tree, none, "0"))).toMatchObject({ key: "unreachable" });
  });

  test("is refused of no form, beside the ways, or past the scene", () => {
    const goal = (value: unknown) => errorsOf({ ...key, goal: value });
    expect(goal({ coins: { ask: "fewest" } })).toEqual([
      { path: "/goal/coins", message: "the good or the price, one of them" },
    ]);
    expect(goal({ coins: { ask: "most", good: "kite", price: 0 } })).toEqual([
      { path: "/goal/coins/ask", message: "one of fewest" },
      { path: "/goal/coins", message: "the good or the price, one of them" },
      { path: "/goal/coins/price", message: "a whole number from 1 to 20" },
      { path: "/goal/coins/good", message: "a good of the scene" },
    ]);
    expect(goal({ coins: { ask: "fewest", good: "kite" } })).toEqual([
      { path: "/goal/coins/good", message: "a good of the scene" },
    ]);
    expect(goal({ coins: { ask: "most", price: 0 } })).toEqual([
      { path: "/goal/coins/ask", message: "one of fewest" },
      { path: "/goal/coins/price", message: "a whole number from 1 to 20" },
    ]);
    expect(goal({ ways: { ask: "count" } })).toEqual([
      { path: "/goal", message: "one goal, of coins" },
    ]);
    expect(errorsOf({ ...key, moves: ["choose"] })).toEqual([
      { path: "/goal/coins", message: "fewest only where the scene plays take" },
    ]);
    expect(
      errorsOf({
        things: { bus: { picture: "bus" } },
        levels: [{ things: ["bus"] }],
        moves: ["take"],
        goal: { coins: { ask: "fewest", price: 2 } },
      }),
    ).toEqual([
      { path: "/goal", message: "one goal, of ways" },
      { path: "/moves", message: "take only where the scene has coins" },
    ]);
  });
});

describe("the reading", () => {
  test("refuses holders, goods and a tray of no form", () => {
    expect(
      errorsOf(
        holders(
          { id: "Ab", look: "hand", coins: [5] },
          { id: "strip", look: "none", coins: [1] },
          { id: "purse-two", look: "purse", coins: [] },
        ),
      ),
    ).toEqual([
      {
        path: "/coins/holders/0/id",
        message:
          "a holder's ID: a capital letter or kebab-case of at most 8 characters, neither tray nor strip",
      },
      {
        path: "/coins/holders/1/id",
        message:
          "a holder's ID: a capital letter or kebab-case of at most 8 characters, neither tray nor strip",
      },
      {
        path: "/coins/holders/2/id",
        message:
          "a holder's ID: a capital letter or kebab-case of at most 8 characters, neither tray nor strip",
      },
      { path: "/coins/holders/2/coins", message: "an array of 1 to 20 items" },
    ]);
    expect(
      errorsOf(holders({ id: "P", look: "piggy", coins: Array(maxCoinsIn.piggy + 1).fill(1) })),
    ).toEqual([{ path: "/coins/holders/0/coins", message: "an array of 1 to 12 items" }]);
    expect(errorsOf(holders({ id: "P", look: "pocket", coins: Array(21).fill(1) }))).toEqual([
      { path: "/coins/holders/0/look", message: "one of hand, purse, piggy, none" },
      { path: "/coins/holders/0/coins", message: "an array of 1 to 20 items" },
    ]);
    expect(errorsOf({ ...key, coins: { ...key.coins, holders: [], goods: 3 } })).toEqual([
      { path: "/coins/holders", message: "an array of 1 to 4 items" },
      { path: "/coins/goods", message: "an array of 0 to 6 items" },
    ]);
    expect(errorsOf({ ...key, coins: { ...key.coins, goods: [{ id: "Boat" }] } })).toEqual([
      { path: "/coins/goods/0", message: 'the member "picture" is missing' },
      { path: "/coins/goods/0", message: 'the member "price" is missing' },
    ]);
    expect(
      errorsOf({
        ...key,
        coins: { ...key.coins, goods: [{ id: "Boat", picture: "boat", price: 1 }] },
      }),
    ).toEqual([
      { path: "/coins/goods/0/id", message: "a good's ID in kebab-case of 1 to 12 characters" },
    ]);
    expect(errorsOf({ ...key, coins: { holders: key.coins.holders, tray: 0, pay: 1 } })).toEqual([
      { path: "/coins/pay", message: "no member of this name is allowed here" },
      { path: "/coins/tray", message: "a whole number from 1 to 8" },
    ]);
    expect(errorsOf({ ...key, coins: [] })).toEqual([{ path: "/coins", message: "an object" }]);
    expect(
      errorsOf(holders({ id: "A", look: "hand", label: "", coins: [5] }, { id: "B" } as never)),
    ).toEqual([
      { path: "/coins/holders/0/label", message: "a text of 1 to 24 characters" },
      { path: "/coins/holders/1", message: 'the member "look" is missing' },
      { path: "/coins/holders/1", message: 'the member "coins" is missing' },
    ]);
  });

  test("refuses the ways' members and moves beside coins, an option that names things, and choose with no options", () => {
    const { options: _, ...bare } = key;
    expect(errorsOf({ ...key, levels: [], grown: [] })).toEqual([
      { path: "/levels", message: "no member of this name is allowed here" },
      { path: "/grown", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ ...bare, moves: ["grow-all", "take", "choose"] })).toEqual([
      { path: "/moves", message: "grow and grow-all only beside the ways' choices" },
      { path: "/moves", message: "choose only where the scene lays options" },
    ]);
    expect(
      errorsOf({ ...key, options: [{ id: "a", label: "A", things: ["boat"] }, ...opts(3)] }),
    ).toEqual([{ path: "/options/0/things/0", message: "a thing of the scene" }]);
  });
});

describe("the limits", () => {
  test("hold the brief's purse, 405 payments, with six options, in a part of the work", () => {
    const purse = {
      coins: {
        holders: [
          {
            id: "purse",
            look: "purse",
            coins: [...Array(4).fill(5), ...Array(8).fill(2), ...Array(8).fill(1)],
          },
        ],
      },
      moves: ["take"],
      goal: { coins: { ask: "fewest", price: 20 } },
    };
    const payments = stateGraph(tree, purse, "0");
    expect(payments.ok && payments.graph.nodes.length).toBe(5 * 9 * 9);
    const chosen = stateGraph(
      tree,
      { ...purse, options: opts(1, 2, 3, 4, 5, 6), moves: ["take", "choose"] },
      "0",
    );
    expect(chosen.ok && chosen.graph.nodes.length).toBe(405 * 7);
    expect(chosen.ok && chosen.graph.work).toBeLessThan(workLimit / 2);
    const tray = stateGraph(tree, { ...purse, coins: { ...purse.coins, tray: 8 } }, "0");
    expect(tray.ok && tray.graph.nodes.length).toBe(145);
    expect(proofJson(prove(tree, purse, "0"))).toMatchObject({ key: 4 });
  });
});

describe("the schema", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(treeSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });

  const trip = {
    things: { bus: { picture: "bus" } },
    levels: [{ things: ["bus"] }],
  };

  // A scene, whether the schema takes it, and whether the kind reads it; the kind refuses some
  // that the schema takes, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the key", key, true, true],
    ["a price of its own", { ...key, goal: { coins: { ask: "fewest", price: 8 } } }, true, true],
    [
      "no tray",
      { ...key, coins: { holders: key.coins.holders, goods: key.coins.goods } },
      true,
      true,
    ],
    ["holders alone", { coins: { holders: key.coins.holders } }, true, true],
    ["a holder's label", holders({ id: "A", look: "none", label: "Ann", coins: [1] }), true, true],
    [
      "the good and a price",
      { ...key, goal: { coins: { ask: "fewest", good: "boat", price: 8 } } },
      false,
      false,
    ],
    ["no good and no price", { ...key, goal: { coins: { ask: "fewest" } } }, false, false],
    [
      "a good the scene lacks",
      { ...key, goal: { coins: { ask: "fewest", good: "kite" } } },
      true,
      false,
    ],
    ["fewest with no take", { ...key, moves: ["choose"] }, false, false],
    ["fewest with no moves", { coins: key.coins, goal: key.goal }, false, false],
    ["a goal of ways beside coins", { ...key, goal: { ways: { ask: "count" } } }, false, false],
    [
      "a goal of coins beside levels",
      { ...trip, goal: { coins: { ask: "fewest", price: 2 } } },
      false,
      false,
    ],
    ["take beside levels", { ...trip, moves: ["take"] }, false, false],
    ["grow beside coins", { ...key, moves: ["grow", "take"] }, false, false],
    ["grow-all beside coins", { ...key, moves: ["grow-all", "take"] }, false, false],
    ["things beside coins", { ...key, things: trip.things }, false, false],
    ["levels beside coins", { ...key, ...trip }, false, false],
    ["ticks beside coins", { ...key, ticks: true }, false, false],
    ["a hand of seven", holders({ id: "A", look: "hand", coins: Array(7).fill(1) }), false, false],
    [
      "a piggy bank of twelve",
      holders({ id: "A", look: "piggy", coins: Array(12).fill(1) }),
      true,
      true,
    ],
    ["a purse of 21", holders({ id: "A", look: "purse", coins: Array(21).fill(1) }), false, false],
    ["a coin of 3", holders({ id: "A", look: "purse", coins: [3] }), false, false],
    ["a holder's ID tray", holders({ id: "tray", look: "purse", coins: [1] }), false, false],
    [
      "a holder's ID of two capitals",
      holders({ id: "AB", look: "purse", coins: [1] }),
      false,
      false,
    ],
    [
      "two holders of one ID",
      holders({ id: "A", look: "purse", coins: [1] }, { id: "A", look: "hand", coins: [2] }),
      true,
      false,
    ],
    ["a tray of nine", { ...key, coins: { ...key.coins, tray: 9 } }, false, false],
    [
      "a price of 21",
      { ...key, coins: { ...key.coins, goods: [{ id: "boat", picture: "boat", price: 21 }] } },
      false,
      false,
    ],
  ];

  test.each(samples)("%s: the schema %s, the kind %s", (_, scene, schema, kind) => {
    expect(sceneValid(scene)).toBe(schema);
    expect(tree.read(scene).ok).toBe(kind);
  });

  test("takes the kind's moves and states of coins, and refuses others", () => {
    const scene = read(key);
    const state = play(scene, tree.start(scene), { take: "purse.1" }, { choose: "3" });
    expect(stateValid(state)).toBe(true);
    for (const move of tree.moves(scene, state)) expect(moveValid(move)).toBe(true);
    expect(moveValid({ take: "A.20" })).toBe(true);
    expect(moveValid({ take: "A.21" })).toBe(false);
    expect(moveValid({ take: "A.0" })).toBe(false);
    expect(moveValid({ take: "purse" })).toBe(false);
    expect(moveValid({ take: "tray.1" })).toBe(false);
    expect(stateValid({ taken: { A: [20, 1] }, chosen: null })).toBe(true);
    expect(stateValid({ taken: { A: [] } })).toBe(false);
    expect(stateValid({ taken: { A: [3] } })).toBe(false);
    expect(stateValid({ taken: { tray: [1] } })).toBe(false);
  });
});
