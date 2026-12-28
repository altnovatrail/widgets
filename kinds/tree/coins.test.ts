import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import {
  coinAt,
  hiddenValue,
  kindAt,
  maxCoinsIn,
  paidBy,
  takeable,
  takenJson,
  takenOf,
} from "./coins.ts";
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

// A strip of every kind but 20 beside a hand of 5 and 2, a tray of six.
const strip = {
  coins: {
    holders: [{ id: "A", look: "hand", coins: [5, 2] }],
    strip: [10, 5, 2, 1],
    tray: 6,
  },
  moves: ["take"],
  goal: { coins: { ask: "fewest", price: 18 } },
};

// The kite of the hidden coin: a hand of 5, 2 and a hidden coin that pays 12.
const kite = {
  coins: {
    holders: [{ id: "hand", look: "hand", coins: [5, 2, "?"] }],
    goods: [{ id: "kite", picture: "kite", price: 12 }],
    strip: [10, 5, 2, 1],
  },
  options: opts(2, 5, 7),
  moves: ["guess", "choose"],
  goal: { coins: { ask: "missing", good: "kite" } },
};

const coinsOf = (input: unknown) => {
  const coins = read(input).coins;
  if (coins === null) throw new Error("no coins");
  return coins;
};

describe("the strip", () => {
  test("names a kind by its value alone, and nothing else", () => {
    const coins = coinsOf(strip);
    expect(kindAt(coins, "strip-10")).toBe(10);
    for (const part of ["strip-20", "strip-05", "strip-", "strip", "strip.1", "A.1", "tray-5"]) {
      expect(kindAt(coins, part)).toBeNull();
    }
    expect(kindAt(coinsOf(key), "strip-5")).toBeNull();
  });

  test("gives a kind as often as the tray holds, kept as the state's last list", () => {
    const scene = read(strip);
    const state = play(scene, tree.start(scene), { take: "strip-1" }, { take: "A.2" });
    expect(state).toEqual({ taken: { A: [2], strip: [1] } });
    expect(tree.moves(scene, state)).toEqual(
      ["A.1", "strip-10", "strip-5", "strip-2", "strip-1"].map((part) => ({ take: part })),
    );
    const coins = coinsOf(strip);
    expect(
      takenJson(
        coins,
        new Map([
          ["strip", [5]],
          ["A", [2]],
        ]),
      ),
    ).toEqual({
      A: [2],
      strip: [5],
    });
    expect(takenOf(coins, { strip: [5, 5, 5, 1] })).toEqual(new Map([["strip", [5, 5, 5, 1]]]));
    for (const value of [{ strip: [20] }, { strip: [1, 5] }, { strip: [] }]) {
      expect(takenOf(coins, value)).toEqual(new Map());
    }
    expect(takenOf(coinsOf(key), { strip: [5] })).toEqual(new Map());
  });

  test("with a tray of six and four kinds has the brief's 210 payments", () => {
    const tray = { ...strip, coins: { strip: strip.coins.strip, tray: 6 } };
    const payments = stateGraph(tree, tray, "0");
    expect(payments.ok && payments.graph.nodes.length).toBe(210);
    expect(proofJson(prove(tree, tray, "0"))).toMatchObject({
      key: 4,
      ends: [{ taken: { strip: [10, 5, 2, 1] } }],
    });
  });
});

describe("the hidden coins", () => {
  test("are no coin to take, and leave the coins shown takeable", () => {
    const scene = read({ coins: { holders: kite.coins.holders }, moves: ["take"] });
    expect(coinAt(coinsOf(kite), "hand.3")?.value).toBe("?");
    expect(tree.play(scene, tree.start(scene), { take: "hand.3" }, at)).toEqual({
      ok: false,
      reason: "hidden",
    });
    expect(tree.moves(scene, tree.start(scene))).toEqual([{ take: "hand.1" }, { take: "hand.2" }]);
  });

  test("take the value a guess puts on them, which the goal reads off the scene", () => {
    const scene = read(kite);
    expect(scene.count).toBe(5);
    expect(scene.answering).toBe("5");
    expect(tree.moves(scene, tree.start(scene))).toEqual([
      ...[10, 5, 2, 1].map((value) => ({ guess: value })),
      ...["2", "5", "7"].map((id) => ({ choose: id })),
    ]);
    const guessed = play(scene, tree.start(scene), { guess: 5 });
    expect(guessed).toEqual({ guess: 5, chosen: null });
    expect(tree.meets(scene, guessed)).toBe(true);
    expect(tree.meets(scene, { guess: 3, chosen: "5" })).toBe(true);
    expect(tree.meets(scene, { guess: 2, chosen: "5" })).toBe(true);
    expect(tree.meets(scene, { guess: 5, chosen: "2" })).toBe(false);
    expect(tree.meets(scene, { guess: 2, chosen: null })).toBe(false);
    expect(proofJson(prove(tree, kite, "0"))).toEqual({
      key: 5,
      asks: "value",
      witness: { counting: [7, 8, 9, 10, 11, 12] },
    });
  });

  test("have a value only where all alike make the money with a coin's value", () => {
    const coins = (list: unknown[]) =>
      coinsOf({ coins: { holders: [{ id: "A", look: "purse", coins: list }] } });
    expect(hiddenValue(coins([10, "?", "?"]), 14)).toEqual({
      value: 2,
      counting: [10, 11, 12, 13, 14],
    });
    expect(hiddenValue(coins(["?"]), 20)?.counting).toHaveLength(21);
    expect(hiddenValue(coins([10, "?", "?"]), 13)).toBeNull();
    expect(hiddenValue(coins([10, "?"]), 13)?.value).toBe(3);
    expect(hiddenValue(coins([1, "?"]), 1000)?.value).toBe(999);
    expect(hiddenValue(coins(["?"]), 1000)).toBeNull();
    expect(hiddenValue(coins([10, "?"]), 10)).toBeNull();
    expect(hiddenValue(coins([10, 2]), 12)).toBeNull();
    expect(errorsOf({ ...kite, goal: { coins: { ask: "missing", total: 7 } } })).toEqual([
      {
        path: "/goal/coins",
        message: "hidden coins alike, each a coin's value, that make 7 with the coins shown",
      },
    ]);
  });

  test("let a scene with no strip or no guess read them, and refuse a guess it does not play", () => {
    const plain = { coins: { holders: kite.coins.holders }, goal: { coins: kite.goal.coins } };
    expect(errorsOf({ coins: plain.coins })).toEqual([]);
    expect(errorsOf(plain)).toEqual([{ path: "/goal/coins/good", message: "a good of the scene" }]);
    const chosen = {
      ...plain,
      options: opts(2, 5),
      moves: ["choose"],
      goal: { coins: { ask: "missing", total: 12 } },
    };
    const total = read(chosen);
    expect(total.answering).toBe("5");
    expect(tree.start(total)).toEqual({ chosen: null });
    expect(tree.meets(total, { guess: 5, chosen: null })).toBe(false);
    expect(tree.meets(total, play(total, tree.start(total), { choose: "5" }))).toBe(true);
    expect(tree.play(total, {}, { guess: 5 }, at)).toEqual({
      ok: false,
      reason: "op-not-in-scene",
    });
    expect(
      errorsOf({ ...strip, moves: [], goal: { coins: { ask: "missing", total: 7 } } }),
    ).toEqual([
      { path: "/moves", message: "an array of 1 to 11 items" },
      { path: "/goal/coins", message: "missing only where a holder has a hidden coin" },
    ]);
    expect(errorsOf({ coins: chosen.coins, moves: ["take"], goal: chosen.goal })).toEqual([
      { path: "/goal/coins", message: "missing only where the scene plays guess or choose" },
    ]);
    expect(errorsOf({ ...plain, moves: ["guess"] })).toEqual([
      { path: "/goal/coins/good", message: "a good of the scene" },
      { path: "/moves", message: "guess only where the scene has a strip" },
    ]);
    expect(
      errorsOf({
        things: { bus: { picture: "bus" } },
        levels: [{ things: ["bus"] }],
        moves: ["guess"],
      }),
    ).toEqual([{ path: "/moves", message: "guess only where the scene has coins" }]);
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
    const asks = "one of fewest, missing, total, most, least, difference, change, ways";
    expect(goal({ coins: { ask: "best", good: "kite", price: 0 } })).toEqual([
      { path: "/goal/coins/ask", message: asks },
      { path: "/goal/coins/price", message: "a whole number from 1 to 1000" },
      { path: "/goal/coins/good", message: "a good of the scene" },
    ]);
    expect(goal({ coins: { ask: "fewest", good: "kite" } })).toEqual([
      { path: "/goal/coins/good", message: "a good of the scene" },
    ]);
    expect(goal({ coins: { ask: "most", price: 0 } })).toEqual([
      { path: "/goal/coins/price", message: "price only where fewest or ways asks" },
      { path: "/goal/coins/price", message: "a whole number from 1 to 1000" },
    ]);
    expect(goal({ ways: { ask: "count" } })).toEqual([
      { path: "/goal", message: "one goal, of coins" },
    ]);
    expect(goal({ coins: { ask: "fewest", total: 8 } })).toEqual([
      { path: "/goal/coins/total", message: "total only where missing asks" },
      { path: "/goal/coins", message: "the good or the price, one of them" },
    ]);
    expect(errorsOf({ ...kite, goal: { coins: { ask: "missing", price: 12 } } })).toEqual([
      { path: "/goal/coins/price", message: "price only where fewest or ways asks" },
      { path: "/goal/coins", message: "the good or the total, one of them" },
    ]);
    expect(errorsOf({ ...key, coins: { goods: key.coins.goods } })).toEqual([
      { path: "/coins", message: "the holders or the strip, one at least" },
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

// Two hands to count, compare and pay from: A of 10 and 5, B of 2, 2, 1.
const hands = {
  coins: {
    holders: [
      { id: "A", look: "hand", coins: [5, 10] },
      { id: "B", look: "hand", coins: [2, 1, 2] },
    ],
    goods: [{ id: "book", picture: "book", price: 12 }],
  },
  options: opts(3, 5, 10, 15, 20),
  moves: ["choose"],
};

const proofOf = (goal: unknown, options: unknown = hands.options) =>
  proofJson(prove(tree, { ...hands, options, goal: { coins: goal } }, "0"));

describe("the goals read off the holders", () => {
  test("total counts on each holder it reads, biggest first, one or all", () => {
    expect(proofOf({ ask: "total", in: "A" })).toEqual({
      key: 15,
      asks: "value",
      witness: { holders: { A: [10, 15] } },
    });
    expect(proofOf({ ask: "total" })).toEqual({
      key: 20,
      asks: "value",
      witness: { holders: { A: [10, 15], B: [2, 4, 5] } },
    });
    const scene = read({ ...hands, goal: { coins: { ask: "total" } } });
    expect(scene.answering).toBe("20");
    expect(tree.meets(scene, { chosen: "15" })).toBe(false);
    expect(tree.meets(scene, play(scene, tree.start(scene), { choose: "20" }))).toBe(true);
  });

  test("most and least name the holder by its part, an option of its ID answering", () => {
    const letters = [
      { id: "A", label: "A" },
      { id: "B", label: "B" },
      { id: "same", label: "They all hold the same" },
    ];
    expect(proofOf({ ask: "most" }, letters)).toEqual({
      key: ["holder-A"],
      asks: "parts",
      witness: { holders: { A: [10, 15], B: [2, 4, 5] } },
    });
    expect(proofOf({ ask: "least" }, letters)).toMatchObject({ key: ["holder-B"] });
    const scene = read({ ...hands, options: letters, goal: { coins: { ask: "least" } } });
    expect(scene.holder).toBe("holder-B");
    expect(tree.meets(scene, play(scene, tree.start(scene), { choose: "B" }))).toBe(true);
    expect(tree.meets(scene, { chosen: "same" })).toBe(false);
    expect(errorsOf({ ...hands, goal: { coins: { ask: "most" } } })).toEqual([
      { path: "/options", message: "an option whose ID is the holder's" },
    ]);
    const tie = holders(
      { id: "A", look: "hand", coins: [5] },
      { id: "B", look: "hand", coins: [2, 2, 1] },
      { id: "C", look: "hand", coins: [1] },
    );
    expect(errorsOf({ ...tie, options: letters, goal: { coins: { ask: "most" } } })).toEqual([
      { path: "/goal/coins", message: "one holder alone with the most money" },
    ]);
    expect(
      proofJson(prove(tree, { coins: tie.coins, goal: { coins: { ask: "least" } } }, "0")),
    ).toEqual({
      key: ["holder-C"],
      asks: "parts",
      witness: { holders: { A: [5], B: [2, 4, 5], C: [1] } },
    });
  });

  test("difference and change count up from the less money to the more", () => {
    expect(proofOf({ ask: "difference", a: "A", b: "B" })).toEqual({
      key: 10,
      asks: "value",
      witness: {
        holders: { A: [10, 15], B: [2, 4, 5] },
        counting: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      },
    });
    expect(proofOf({ ask: "change", good: "book", paid: "A" })).toEqual({
      key: 3,
      asks: "value",
      witness: { holders: { A: [10, 15] }, counting: [12, 13, 14, 15] },
    });
    expect(errorsOf({ ...hands, goal: { coins: { ask: "difference", a: "B", b: "A" } } })).toEqual([
      { path: "/goal/coins", message: "a with more money than b" },
    ]);
    expect(
      errorsOf({ ...hands, goal: { coins: { ask: "change", good: "book", paid: "B" } } }),
    ).toEqual([{ path: "/goal/coins", message: "coins paid that make the price at least" }]);
    const even = holders(
      { id: "A", look: "hand", coins: [5] },
      { id: "B", look: "hand", coins: [5] },
    );
    expect(errorsOf({ ...even, goal: { coins: { ask: "difference", a: "A", b: "B" } } })).toEqual([
      { path: "/goal/coins", message: "a with more money than b" },
    ]);
    const exact = {
      ...hands,
      options: opts(0, 3),
      goal: { coins: { ask: "change", good: "book", paid: "A" } },
    };
    expect(errorsOf(exact)).toEqual([]);
    expect(
      proofJson(
        prove(
          tree,
          {
            ...exact,
            coins: { ...hands.coins, goods: [{ id: "book", picture: "book", price: 15 }] },
          },
          "0",
        ),
      ),
    ).toMatchObject({ key: 0, witness: { counting: [15] } });
  });

  test("change is met by the tray where no option is chosen, its coins counted on from the price", () => {
    const drum = {
      coins: {
        holders: [{ id: "ravi", look: "hand", coins: [50] }],
        goods: [{ id: "drum", picture: "drum", price: 36 }],
        strip: [20, 10, 5, 2, 1],
        tray: 8,
      },
      moves: ["take"],
      goal: { coins: { ask: "change", good: "drum", paid: "ravi" } },
    };
    const counting = Array.from({ length: 15 }, (_, i) => 36 + i);
    expect(proofJson(prove(tree, drum, "0"))).toEqual({
      key: 14,
      asks: "value",
      witness: { holders: { ravi: [50] }, counting },
    });
    const scene = read(drum);
    const meets = (...moves: Move[]) => tree.meets(scene, play(scene, tree.start(scene), ...moves));
    expect(meets()).toBe(false);
    // Counted on from 36 to the next ten, 40, then on to the 50 paid.
    expect(meets({ take: "strip-2" }, { take: "strip-2" })).toBe(false);
    expect(meets({ take: "strip-2" }, { take: "strip-2" }, { take: "strip-10" })).toBe(true);
    expect(meets({ take: "strip-10" }, { take: "strip-2" }, { take: "strip-2" })).toBe(true);
    expect(
      meets({ take: "strip-5" }, { take: "strip-5" }, { take: "strip-2" }, { take: "strip-2" }),
    ).toBe(true);
    // Past the change, or the coin paid itself in the tray, meets nothing.
    expect(meets({ take: "strip-10" }, { take: "strip-5" })).toBe(false);
    expect(meets({ take: "ravi.1" })).toBe(false);
    // A buyer's own coin is the payment, not change, though it makes the change's money.
    const many = {
      ...drum,
      coins: { ...drum.coins, holders: [{ id: "ravi", look: "hand", coins: [20, 10, 5] }] },
      goal: { coins: { ask: "change", good: "drum", paid: "ravi" } },
    };
    const own = read({
      ...many,
      coins: { ...many.coins, goods: [{ id: "drum", picture: "drum", price: 30 }] },
    });
    const ownMeets = (...moves: Move[]) => tree.meets(own, play(own, tree.start(own), ...moves));
    expect(ownMeets({ take: "ravi.3" })).toBe(false);
    expect(ownMeets({ take: "strip-5" })).toBe(true);
    expect(ownMeets({ take: "strip-5" }, { take: "ravi.3" })).toBe(false);
    // A change of 0 the tray alone would give is refused, as an empty tray gives none; beside
    // options it stands, its option the answer, and an empty tray meets nothing.
    const exact = {
      ...many,
      coins: { ...many.coins, goods: [{ id: "drum", picture: "drum", price: 35 }] },
    };
    expect(errorsOf(exact)).toEqual([
      {
        path: "/goal/coins",
        message: "coins paid that make more than the price, where the tray gives the change",
      },
    ]);
    const zero = read({ ...exact, options: opts(0, 5), moves: ["take", "choose"] });
    expect(tree.meets(zero, tree.start(zero))).toBe(false);
    expect(tree.meets(zero, play(zero, tree.start(zero), { choose: "0" }))).toBe(true);
    // Every payment of eight coins at most from five kinds, the coin paid in it or not.
    const graph = stateGraph(tree, drum, "0");
    const kinds = (n: number, k: number) => {
      let c = 1;
      for (let i = 1; i <= k; i++) c = (c * (n + i)) / i;
      return c;
    };
    expect(graph.ok && graph.graph.nodes.length).toBe(kinds(8, 5) + kinds(7, 5));
    expect(graph.ok && graph.graph.nodes.length).toBe(2079);
    // A scene that lays options answers by the option chosen, the tray then read no more; with
    // none chosen, the tray answers there too.
    const chosen = read({ ...drum, options: opts(4, 14, 24), moves: ["take", "choose"] });
    const at = (...moves: Move[]) => tree.meets(chosen, play(chosen, tree.start(chosen), ...moves));
    expect(at({ take: "strip-10" }, { take: "strip-2" }, { take: "strip-2" })).toBe(true);
    expect(
      at({ take: "strip-10" }, { take: "strip-2" }, { take: "strip-2" }, { choose: "4" }),
    ).toBe(false);
    expect(at({ choose: "14" })).toBe(true);
    // Without take, the option alone answers, as before.
    const told = read({ ...drum, options: opts(4, 14, 24), moves: ["choose"] });
    expect(tree.meets(told, tree.start(told))).toBe(false);
  });

  test("are refused of no form, past the scene's holders, and beside a hidden coin", () => {
    const goal = (value: unknown, input: object = hands) =>
      errorsOf({ ...input, goal: { coins: value } });
    expect(goal({ ask: "difference", a: "A", in: "B", good: "book" })).toEqual([
      { path: "/goal/coins/in", message: "in only where total asks" },
      { path: "/goal/coins/good", message: "good only where fewest, missing, change or ways asks" },
      { path: "/goal/coins", message: 'the member "b" is missing' },
    ]);
    expect(goal({ ask: "change", paid: "C" })).toEqual([
      { path: "/goal/coins", message: 'the member "good" is missing' },
      { path: "/goal/coins/paid", message: "a holder of the scene" },
    ]);
    expect(goal({ ask: "difference", a: "A", b: "A" })).toEqual([
      { path: "/goal/coins/b", message: "a holder other than a" },
    ]);
    expect(goal({ ask: "total", in: 1 })).toEqual([
      { path: "/goal/coins/in", message: "a holder of the scene" },
    ]);
    expect(goal({ ask: "most", of: 1 }, { coins: hands.coins })).toEqual([
      { path: "/goal/coins/of", message: "no member of this name is allowed here" },
    ]);
    expect(goal({ ask: "total" }, { ...hands, options: opts(3, 5) })).toEqual([
      { path: "/options", message: "an option whose ID is the value, in figures" },
    ]);
    expect(goal({ ask: "total" }, { coins: kite.coins })).toEqual([
      { path: "/goal/coins", message: "total only where no coin is hidden" },
    ]);
    expect(goal({ ask: "total" }, { coins: { strip: [5, 2] } })).toEqual([
      { path: "/goal/coins", message: "total only where the scene has a holder at least" },
    ]);
    expect(goal({ ask: "least" }, { coins: { holders: [hands.coins.holders[0]] } })).toEqual([
      { path: "/goal/coins", message: "least only where the scene has two holders at least" },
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

  test("hold a strip of six kinds and a tray of eight: 3,003 payments", () => {
    const every = {
      coins: { strip: [50, 20, 10, 5, 2, 1], tray: 8 },
      moves: ["take"],
      goal: { coins: { ask: "fewest", price: 100 } },
    };
    const payments = stateGraph(tree, every, "0");
    // Eight coins at most of six kinds: the multisets of eight of seven, the empty slot the seventh.
    expect(payments.ok && payments.graph.nodes.length).toBe(3003);
    expect(payments.ok && payments.graph.work).toBeLessThan(workLimit / 4);
    expect(proofJson(prove(tree, every, "0"))).toMatchObject({
      key: 2,
      ends: [{ taken: { strip: [50, 50] } }],
    });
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
    ["a coin of 35", holders({ id: "A", look: "purse", coins: [35] }), true, true],
    ["a coin of 999", holders({ id: "A", look: "purse", coins: [999] }), true, true],
    ["a coin of 1000", holders({ id: "A", look: "purse", coins: [1000] }), false, false],
    ["a coin of 0", holders({ id: "A", look: "purse", coins: [0] }), false, false],
    ["coins past 1000", holders({ id: "A", look: "purse", coins: [999, 2] }), true, false],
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
      "a price of 1000",
      { ...key, coins: { ...key.coins, goods: [{ id: "boat", picture: "boat", price: 1000 }] } },
      true,
      true,
    ],
    [
      "a price of 1001",
      { ...key, coins: { ...key.coins, goods: [{ id: "boat", picture: "boat", price: 1001 }] } },
      false,
      false,
    ],
    ["a strip beside a hand", strip, true, true],
    ["a strip alone", { ...strip, coins: { strip: [5, 2], tray: 8 } }, true, true],
    ["neither holders nor a strip", { ...strip, coins: { tray: 8 } }, false, false],
    ["a strip played by take, no tray", { ...strip, coins: { strip: [5, 2] } }, false, false],
    ["a strip only to look at", { coins: { strip: [5, 2] } }, true, true],
    ["a kind twice", { ...strip, coins: { strip: [5, 5], tray: 2 } }, false, false],
    ["a kind of 1000", { ...strip, coins: { strip: [1000], tray: 2 } }, false, false],
    ["six kinds", { ...strip, coins: { strip: [50, 20, 10, 5, 2, 1], tray: 2 } }, true, true],
    [
      "seven kinds",
      { ...strip, coins: { strip: [50, 20, 10, 5, 2, 1, 1], tray: 2 } },
      false,
      false,
    ],
    ["the hidden coin's goal", kite, true, true],
    ["a total of its own", { ...kite, goal: { coins: { ask: "missing", total: 12 } } }, true, true],
    [
      "missing with a price",
      { ...kite, goal: { coins: { ask: "missing", price: 12 } } },
      false,
      false,
    ],
    [
      "fewest with a total",
      { ...strip, goal: { coins: { ask: "fewest", total: 18 } } },
      false,
      false,
    ],
    [
      "missing with no hidden coin",
      { ...strip, goal: { coins: { ask: "missing", total: 7 } } },
      false,
      false,
    ],
    [
      "missing of no coin's value",
      { ...kite, goal: { coins: { ask: "missing", total: 7 } } },
      true,
      false,
    ],
    ["guess beside take", { ...kite, moves: ["guess", "take"] }, false, false],
    ["guess with no strip", { ...kite, coins: { holders: kite.coins.holders } }, false, false],
    ["guess with no hidden coin", { coins: strip.coins, moves: ["guess"] }, false, false],
    ["guess beside levels", { ...trip, moves: ["guess"] }, false, false],
    ["a hidden coin to mark", { coins: { holders: kite.coins.holders } }, true, true],
    ["a total of all", { ...hands, goal: { coins: { ask: "total" } } }, true, true],
    ["a total of one", { ...hands, goal: { coins: { ask: "total", in: "A" } } }, true, true],
    [
      "a total with a good",
      { ...hands, goal: { coins: { ask: "total", good: "book" } } },
      false,
      false,
    ],
    [
      "a total beside a hidden coin",
      { coins: kite.coins, goal: { coins: { ask: "total" } } },
      false,
      false,
    ],
    [
      "a total of a strip alone",
      { coins: { strip: [5] }, goal: { coins: { ask: "total" } } },
      false,
      false,
    ],
    [
      "the most with options of letters",
      {
        ...hands,
        options: [{ id: "A", label: "A" }, ...opts(3)],
        goal: { coins: { ask: "most" } },
      },
      true,
      true,
    ],
    [
      "the least of one holder",
      { coins: { holders: [hands.coins.holders[0]] }, goal: { coins: { ask: "least" } } },
      false,
      false,
    ],
    ["the most with an in", { ...hands, goal: { coins: { ask: "most", in: "A" } } }, false, false],
    [
      "a difference",
      { ...hands, goal: { coins: { ask: "difference", a: "A", b: "B" } } },
      true,
      true,
    ],
    [
      "a difference with no b",
      { ...hands, goal: { coins: { ask: "difference", a: "A" } } },
      false,
      false,
    ],
    [
      "a difference of one holder",
      { ...hands, goal: { coins: { ask: "difference", a: "A", b: "A" } } },
      true,
      false,
    ],
    [
      "a difference the wrong way",
      { ...hands, goal: { coins: { ask: "difference", a: "B", b: "A" } } },
      true,
      false,
    ],
    [
      "change",
      { ...hands, goal: { coins: { ask: "change", good: "book", paid: "A" } } },
      true,
      true,
    ],
    [
      "change with a price",
      { ...hands, goal: { coins: { ask: "change", price: 12, paid: "A" } } },
      false,
      false,
    ],
    [
      "change of a holder the scene lacks",
      { ...hands, goal: { coins: { ask: "change", good: "book", paid: "C" } } },
      true,
      false,
    ],
    [
      "change short of the price",
      { ...hands, goal: { coins: { ask: "change", good: "book", paid: "B" } } },
      true,
      false,
    ],
    [
      "fewest with paid",
      { ...key, goal: { coins: { ask: "fewest", good: "boat", paid: "purse" } } },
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
    expect(stateValid({ taken: { A: [1000] } })).toBe(false);
    expect(stateValid({ taken: { tray: [1] } })).toBe(false);
  });

  test("takes the kind's moves and states of the strip and the hidden coins, and refuses others", () => {
    for (const input of [strip, kite]) {
      const scene = read(input);
      const start = tree.start(scene);
      expect(stateValid(start)).toBe(true);
      for (const move of tree.moves(scene, start)) {
        expect(moveValid(move)).toBe(true);
        const played = tree.play(scene, start, move, at);
        expect(played.ok && stateValid(played.state)).toBe(true);
      }
    }
    expect(moveValid({ take: "strip-20" })).toBe(true);
    expect(moveValid({ take: "strip-50" })).toBe(true);
    expect(moveValid({ take: "strip-999" })).toBe(true);
    expect(moveValid({ take: "strip-1000" })).toBe(false);
    expect(moveValid({ take: "strip-0" })).toBe(false);
    expect(moveValid({ take: "strip-05" })).toBe(false);
    expect(moveValid({ guess: 1000 })).toBe(false);
    expect(moveValid({ guess: "?" })).toBe(false);
    expect(stateValid({ taken: { A: [5], strip: [2, 2] }, guess: null })).toBe(true);
    expect(stateValid({ guess: 1000 })).toBe(false);
    expect(stateValid({ taken: { A: ["?"] } })).toBe(false);
  });
});
