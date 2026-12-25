// The table of the ways to pay on the rules of tree: which counts of coins are ways and in which
// order, a payment kept as a line, a line supposed, what each is refused for, what a state from
// outside counts as, the search a table costs, and the parts it lays; the schema against the reading
// on the samples of both; and the fourth year's lesson on its scene vectors, whose Ключ and Развилка
// ask what the proof finds, step by step, each question with one right answer.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import type { Coins } from "./coins.ts";
import { tree } from "./index.ts";
import { keptIn, type Move, type Scene, type State, supposedOf } from "./kind.ts";
import { parts } from "./parts.ts";
import { schemaId, treeSchema, version } from "./schema.ts";
import {
  coinsOf,
  givenOf,
  heldOf,
  inTable,
  keptOf,
  keptWith,
  lineOf,
  maxWays,
  waysToPay,
} from "./table.ts";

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
const reach = (scene: Scene, moves: readonly Move[], from = tree.start(scene)): State =>
  moves.reduce((state, move) => {
    const played = tree.play(scene, state, move, at);
    if (!played.ok) throw new Error(`${JSON.stringify(move)}: ${played.reason}`);
    return played.state;
  }, from);
const refused = (scene: Scene, state: State, move: unknown) => {
  const played = tree.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};

const strip = (...values: number[]): Move[] => values.map((value) => ({ take: `strip-${value}` }));
const purse = (...places: number[]): Move[] => places.map((place) => ({ take: `purse.${place}` }));
const KEEP: Move = { keep: true };
const opts = (...ids: number[]) => ids.map((id) => ({ id: String(id), label: String(id) }));

// Forty in tens and fives, a tray of eight and a table of seven lines.
const forty = {
  coins: { strip: [10, 5], tray: 8, table: 7 },
  moves: ["take", "keep", "suppose"],
  goal: { coins: { ask: "ways", price: 40 } },
};
// Thirty from a purse of three tens and three fives.
const three = {
  coins: {
    holders: [{ id: "purse", look: "purse", coins: [10, 10, 10, 5, 5, 5] }],
    tray: 6,
    table: 5,
  },
  moves: ["take", "keep", "suppose"],
  goal: { coins: { ask: "ways", price: 30 } },
};
const coinsIn = (input: unknown): Coins => read(input).coins as Coins;

describe("the ways to pay", () => {
  test("stand from the most of the biggest kind down, each count of coins once", () => {
    expect(waysToPay(coinsIn(forty), 40)).toEqual([
      [4, 0],
      [3, 2],
      [2, 4],
      [1, 6],
      [0, 8],
    ]);
  });

  test("take no more of a kind than the holders have, of all of them together", () => {
    expect(waysToPay(coinsIn(three), 30)).toEqual([
      [3, 0],
      [2, 2],
    ]);
    const two = coinsIn({
      coins: {
        holders: [
          { id: "A", look: "purse", coins: [10, 5] },
          { id: "B", look: "purse", coins: [10, 5, 10] },
        ],
      },
    });
    expect(waysToPay(two, 30)).toEqual([
      [3, 0],
      [2, 2],
    ]);
  });

  test("are none where no coins make the price, and null past the most a goal counts", () => {
    expect(waysToPay(coinsIn(forty), 42)).toEqual([]);
    const pennies = coinsIn({ coins: { strip: [2, 1] } });
    expect(waysToPay(pennies, 2 * maxWays - 1)).toHaveLength(maxWays);
    expect(waysToPay(pennies, 2 * maxWays)).toBeNull();
  });

  test("cost no search where many kinds pay a price in no way or in very many", () => {
    const many = coinsIn({ coins: { strip: [999, 998, 997, 996, 995, 994] } });
    expect(waysToPay(many, 1000)).toEqual([]);
    const all = Array.from({ length: 20 }, (_, i) => 20 - i);
    const purses = coinsIn({ coins: { holders: [{ id: "A", look: "purse", coins: all }] } });
    expect(waysToPay(purses, 100)).toBeNull();
  });

  test("read a line of the coins taken, and its coins back, which holder gave them told by none", () => {
    const taken = new Map([
      ["A", [10, 5]],
      ["strip", [5, 10, 10]],
    ]);
    expect(lineOf([10, 5], taken)).toEqual([3, 2]);
    expect(coinsOf([10, 5], [3, 2])).toEqual([10, 10, 10, 5, 5]);
    expect(inTable([3, 2], [3, 2])).toBe(0);
    expect(inTable([3, 2], [2, 4])).toBeLessThan(0);
    expect(
      keptWith(
        [
          [4, 0],
          [1, 6],
        ],
        [3, 2],
      ),
    ).toEqual([
      [4, 0],
      [3, 2],
      [1, 6],
    ]);
  });

  test("tell the coins of a line the holders lack from those they give", () => {
    const coins = coinsIn(three);
    expect(heldOf(coins, [1, 4])).toEqual([true, true, true, true, false]);
    expect([...givenOf(coins, [1, 4])]).toEqual([["purse", [10, 5, 5, 5]]]);
    expect(heldOf(coinsIn(forty), [1, 6]).every(Boolean)).toBe(true);
    expect(givenOf(coinsIn(forty), [1, 6]).size).toBe(0);
  });
});

describe("a payment kept", () => {
  const scene = read(forty);

  test("is a line in the table's order whatever the order it was kept in, and empties the tray", () => {
    const late = reach(scene, [...strip(5, 10, 5, 10, 10), KEEP, ...strip(10, 10, 10, 10), KEEP]);
    expect(late).toEqual({
      taken: {},
      kept: [
        [4, 0],
        [3, 2],
      ],
      supposed: null,
    });
    expect(
      reach(scene, [...strip(10, 10, 10, 10), KEEP, ...strip(10, 10, 10, 5, 5), KEEP]),
    ).toEqual(late);
  });

  test("is refused where the tray does not make the price, and where the way stands", () => {
    const start = tree.start(scene);
    expect(refused(scene, start, KEEP)).toBe("not-price");
    expect(refused(scene, reach(scene, strip(10, 10, 10)), KEEP)).toBe("not-price");
    expect(refused(scene, reach(scene, strip(10, 10, 10, 10, 5)), KEEP)).toBe("not-price");
    const kept = reach(scene, [...strip(10, 10, 10, 5, 5), KEEP, ...strip(5, 5, 10, 10, 10)]);
    expect(refused(scene, kept, KEEP)).toBe("kept");
    for (const no of [{ keep: false }, { keep: 1 }, { keep: true, take: "strip-5" }]) {
      expect(refused(scene, start, no)).toBe("not-a-move");
    }
    const plain = read({ coins: { strip: [10, 5], tray: 8 }, moves: ["take"] });
    expect(refused(plain, tree.start(plain), KEEP)).toBe("op-not-in-scene");
    expect(refused(plain, tree.start(plain), { suppose: [1, 0] })).toBe("op-not-in-scene");
  });

  test("meets the goal once every way stands, whatever the empty lines", () => {
    const one = read(three);
    const first = reach(one, [...purse(1, 2, 3), KEEP]);
    expect(tree.meets(one, first)).toBe(false);
    expect(tree.meets(one, reach(one, [...purse(1, 2, 4, 5), KEEP], first))).toBe(true);
  });

  test("answers less than the option chosen", () => {
    const asked = read({ ...three, options: opts(2, 4), moves: ["take", "keep", "choose"] });
    const table = reach(asked, [...purse(1, 2, 3), KEEP, ...purse(1, 2, 4, 5), KEEP]);
    expect(tree.meets(asked, table)).toBe(true);
    expect(tree.meets(asked, reach(asked, [{ choose: "4" }], table))).toBe(false);
    expect(tree.meets(asked, reach(asked, [{ choose: "2" }]))).toBe(true);
  });
});

describe("a line supposed", () => {
  const scene = read(three);

  test("lies on the tray in place of the coins there, pays nothing, and goes with the next coin", () => {
    const state = reach(scene, [...purse(1), { suppose: [1, 4] }]);
    expect(state).toEqual({ taken: {}, kept: [], supposed: [1, 4] });
    expect(refused(scene, state, KEEP)).toBe("not-price");
    expect(refused(scene, reach(scene, [{ suppose: [3, 0] }]), KEEP)).toBe("not-price");
    expect(reach(scene, purse(1), state)).toEqual({
      taken: { purse: [10] },
      kept: [],
      supposed: null,
    });
    expect(reach(scene, [{ suppose: [1, 4] }], state)).toEqual(tree.start(scene));
    expect(reach(scene, [{ suppose: [0, 6] }], state)).toMatchObject({ supposed: [0, 6] });
  });

  test("is one of the scene's kinds, a coin at least, as many as the tray's slots at most", () => {
    const start = tree.start(scene);
    for (const no of [[0, 0], [3], [1, 1, 1], [3, 4], [-1, 2], [1.5, 1], ["1", 1]]) {
      expect(refused(scene, start, { suppose: no }), JSON.stringify(no)).toBe("no-line");
    }
    for (const no of [null, "3,0", 3, {}]) {
      expect(refused(scene, start, { suppose: no })).toBe("not-a-move");
    }
  });
});

describe("a state from outside", () => {
  const scene = read(three);

  test("keeps no ways of another form, out of order, twice or that pay nothing", () => {
    const ways = scene.payments;
    expect(
      keptOf(ways, [
        [3, 0],
        [2, 2],
      ]),
    ).toEqual(ways);
    for (const no of [
      null,
      "x",
      [
        [2, 2],
        [3, 0],
      ],
      [
        [3, 0],
        [3, 0],
      ],
      [[1, 4]],
      [[3]],
      [3, 0],
    ]) {
      expect(keptOf(ways, no), JSON.stringify(no)).toEqual([]);
    }
    expect(keptIn(scene, { kept: [[3, 0]] })).toEqual([[3, 0]]);
    expect(keptIn(read({ ...three, moves: ["take"] }), { kept: [[3, 0]] })).toEqual([]);
    expect(keptIn(scene, null as unknown as State)).toEqual([]);
  });

  test("supposes no line beside coins taken, of another form or where the scene plays none", () => {
    expect(supposedOf(scene, { supposed: [1, 4] })).toEqual([1, 4]);
    expect(supposedOf(scene, { taken: { purse: [10] }, supposed: [1, 4] })).toBeNull();
    expect(supposedOf(scene, { supposed: [9, 9] })).toBeNull();
    expect(supposedOf(scene, null as unknown as State)).toBeNull();
    const none = read({ ...three, moves: ["take", "keep"] });
    expect(supposedOf(none, { supposed: [1, 4] })).toBeNull();
  });

  test("a line supposed reads as none to the solver, which finds its state", () => {
    const state = reach(scene, [...purse(1, 2, 3), KEEP, { suppose: [1, 4] }]);
    expect(tree.graphState?.(scene, state)).toEqual({ taken: {}, kept: [[3, 0]], supposed: null });
    const free = reach(scene, purse(1));
    expect(tree.graphState?.(scene, free)).toBe(free);
  });
});

describe("the search of a table", () => {
  const states = (input: unknown): number => {
    const built = stateGraph(tree, input, "0");
    if (!built.ok) throw new Error("no graph");
    return built.graph.nodes.length;
  };

  test("keeps the ways in one order and takes no coin past the price", () => {
    expect(states(forty)).toBe(150);
    expect(states(three)).toBe(36);
  });

  test("stays within the limits at a tray of ten in two purses of three kinds", () => {
    const purses = {
      coins: {
        holders: [
          { id: "A", look: "purse", coins: [20, 20, 10, 10, 5, 5] },
          { id: "B", look: "purse", coins: [20, 10, 10, 5, 5] },
        ],
        tray: 10,
        table: 10,
      },
      moves: ["take", "keep"],
      goal: { coins: { ask: "ways", price: 60 } },
    };
    expect(proofJson(prove(tree, purses, "0"))).toMatchObject({ key: 8, asks: "value" });
    expect(states(purses)).toBeLessThan(tree.limit / 2);
  });
});

describe("the parts of a table", () => {
  test("lie after the tray, every line from the start, the options after them", () => {
    const scene = read({ ...three, options: opts(2, 3) });
    const ids = (hidden: string[] = []) => parts(scene, hidden).map((part) => part.id);
    const last = ["tray.6", "keep", "ways", "way-1", "way-2", "way-3", "way-4", "way-5"];
    expect(ids().slice(-10)).toEqual([...last, "option-2", "option-3"]);
    expect(ids(["option-2", "option-3"]).slice(-8)).toEqual(last);
    const plain = read({ ...three, moves: ["take"] });
    expect(parts(plain).map((part) => part.id)).not.toContain("keep");
  });
});

describe("the schema and the reading", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(treeSchema());
  const takes = ajv.compile({ $ref: schemaId(version) });
  const { coins, goal } = forty;
  const seven = [10, 5, 2, 1, 20, 50];

  // Each sample, whether the schema takes it, and what the kind refuses in it; a scene the schema
  // refuses the kind refuses too.
  const samples: readonly [string, unknown, boolean, readonly string[]][] = [
    ["a table", forty, true, []],
    ["one with no moves", { coins, goal }, true, []],
    ["ways with no table", { coins: { strip: [10, 5] }, goal }, true, []],
    ["a tray of ten beside a table", { ...forty, coins: { ...coins, tray: 10 } }, true, []],
    ["a tray of eleven", { ...forty, coins: { ...coins, tray: 11 } }, false, ["/coins/tray"]],
    ["ten with no table", { coins: { strip: [10, 5], tray: 10 } }, false, ["/coins/tray"]],
    ["one line", { ...forty, coins: { ...coins, table: 1 } }, false, ["/coins/table"]],
    ["eleven lines", { ...forty, coins: { ...coins, table: 11 } }, false, ["/coins/table"]],
    ["fewer lines than ways", { ...forty, coins: { ...coins, table: 4 } }, true, ["/coins/table"]],
    ["too few slots", { ...forty, coins: { ...coins, tray: 7 } }, true, ["/coins/tray"]],
    ["a table with no goal", { coins, moves: ["take", "keep"] }, false, ["/coins/table"]],
    [
      "a table with another goal",
      { ...forty, moves: ["take"], goal: { coins: { ask: "fewest", price: 40 } } },
      false,
      ["/coins/table"],
    ],
    ["keep with no table", { ...forty, coins: { strip: [10, 5], tray: 8 } }, false, ["/moves"]],
    ["keep with no take", { ...forty, moves: ["keep"] }, false, ["/moves"]],
    [
      "a line supposed beside the fewest coins",
      {
        coins: { strip: [10, 5], tray: 8 },
        moves: ["take", "suppose"],
        goal: { coins: { ask: "fewest", price: 40 } },
      },
      false,
      ["/moves"],
    ],
    [
      "a line supposed with no goal",
      { coins: { strip: [10, 5], tray: 8 }, moves: ["suppose"] },
      false,
      ["/moves"],
    ],
    ["a line supposed alone", { ...forty, moves: ["suppose"] }, true, []],
    [
      "a line supposed with no tray",
      { coins: { strip: [10, 5] }, moves: ["suppose"], goal },
      false,
      ["/moves"],
    ],
    [
      "a line supposed on six kinds",
      {
        coins: { strip: seven, tray: 8 },
        moves: ["suppose"],
        goal: { coins: { ask: "ways", price: 5 } },
      },
      true,
      ["/moves"],
    ],
    [
      "five kinds beside a table",
      { ...forty, coins: { ...coins, strip: [10, 5, 4, 2, 1] } },
      true,
      ["/coins/table"],
    ],
    [
      "a price none pays",
      { ...forty, goal: { coins: { ask: "ways", price: 42 } } },
      true,
      ["/goal/coins"],
    ],
    ["no option of the count", { ...forty, options: opts(4, 6) }, true, ["/options"]],
    ["no price", { ...forty, goal: { coins: { ask: "ways" } } }, false, ["/goal/coins"]],
  ];

  test.each(samples)("%s", (_, scene, schema, paths) => {
    expect(takes(scene), JSON.stringify(takes.errors)).toBe(schema);
    expect(errorsOf(scene).map(({ path }) => path)).toEqual(paths);
  });
});

describe("the lesson of the fourth year", () => {
  const given = (name: string): unknown =>
    (
      JSON.parse(
        readFileSync(new URL(`./vectors/coins-4-${name}.json`, import.meta.url), "utf8"),
      ) as { scene: unknown }
    ).scene;

  test.each([
    ["riddle", 3, "3"],
    ["key", 5, "5"],
    ["fork", 2, "2"],
    ["own-hundred", 6, null],
    ["own-purse", 3, null],
    ["own-sacks", 3, null],
  ] as const)("%s asks %d ways, and one option alone is the count", (name, ways, option) => {
    expect(proofJson(prove(tree, given(name), "0"))).toMatchObject({ key: ways });
    expect(read(given(name)).answering).toBe(option);
  });

  test("Ключ steps from the most tens to none, each step a table of its own", () => {
    const key = read(given("key"));
    const lines = [strip(10, 10, 10, 10), strip(10, 10, 10, 5, 5), strip(10, 10, 5, 5, 5, 5)];
    lines.push(strip(10, 5, 5, 5, 5, 5, 5), strip(5, 5, 5, 5, 5, 5, 5, 5));
    const table = (ways: number) =>
      reach(
        key,
        lines.slice(0, ways).flatMap((coins) => [...coins, KEEP]),
      );
    for (const ways of [1, 2, 5]) {
      expect(table(ways)).toEqual({ taken: {}, kept: key.payments.slice(0, ways) });
      expect(tree.meets(key, table(ways))).toBe(ways === 5);
    }
  });

  test("Развилка supposes the ways the purse cannot pay, which its table never takes", () => {
    const fork = read(given("fork"));
    expect(fork.payments).toEqual([
      [3, 0],
      [2, 2],
    ]);
    for (const line of [
      [1, 4],
      [0, 6],
    ]) {
      const state = reach(fork, [{ suppose: line }]);
      expect(state).toMatchObject({ supposed: line });
      expect(heldOf(fork.coins as Coins, line)).toContain(false);
      expect(refused(fork, state, KEEP)).toBe("not-price");
    }
  });
});
