// The modes of cards with a root member of their own: the keys of heaps, of digits picked and of
// places against every laying, picking and day tried the long way; how many states a graph holds at
// the most; what a state from outside reads as; the moves of one mode on another's scene; what the
// reading refuses beside the vectors; and the parts, with what a step hides of them.
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import { type HeapsScene, heapsOf, maxProduct, primesOf, withAside, writtenOf } from "./heaps.ts";
import { heapsParts, hidesHeaps } from "./heapsParts.ts";
import { cards, limit, workLimit } from "./index.ts";
import type { AnyMove, AnyState, ModeScene } from "./modes.ts";
import { modeOf } from "./modes.ts";
import { parts } from "./parts.ts";
import { guessOf, type PlacesScene, standsOf, wrongOf } from "./places.ts";
import { foundOf, ordersIn, pickedOf, type SetScene, withoutOf } from "./set.ts";

type Json = Record<string, unknown>;

function read<S extends ModeScene>(scene: unknown): S {
  const done = cards.read(scene);
  if (!done.ok || modeOf(done.scene) === null) throw new Error(JSON.stringify(done));
  return done.scene as S;
}

/** What a scene is refused for, each message after its path. */
const refused = (scene: unknown): string[] => {
  const done = cards.read(scene);
  return done.ok ? [] : done.errors.map(({ path, message }) => `${path}: ${message}`);
};

const play = (scene: ModeScene, state: unknown, move: unknown) => {
  const done = cards.play(scene, state as AnyState, move as AnyMove, { version: 0, seed: "0" });
  return done.ok ? done.state : done.reason;
};

const plays = (scene: ModeScene, ...moves: unknown[]) =>
  moves.reduce((state, move) => play(scene, state, move), cards.start(scene) as unknown);

const graphOf = (scene: unknown): number => {
  const graph = stateGraph(cards, scene, "0");
  if (!graph.ok) throw new Error("no graph");
  expect(graph.graph.nodes.length).toBeLessThanOrEqual(limit);
  expect(graph.graph.work).toBeLessThan(workLimit / 2);
  return graph.graph.nodes.length;
};

const keyOf = (scene: unknown) => {
  const ask = cards.asks?.(read(scene));
  if (ask?.key !== "value") throw new Error("no value");
  return ask;
};

interface Deal {
  readonly cards: readonly number[];
  readonly by: "product" | "sum";
  readonly shares?: readonly number[];
  readonly leave?: number;
}

/** Every laying that is right, by every place tried for every card: 0 for a card that goes. */
function tried({ cards: numbers, by, shares = [1, 1], leave = 1 }: Deal): number[][] {
  const right: number[][] = [];
  const base = shares.length + 1;
  for (let code = 0; code < base ** numbers.length; code++) {
    const at = numbers.map((_, i) => Math.floor(code / base ** i) % base);
    if (at.filter((to) => to === 0).length !== leave) continue;
    const made = shares.map((_, i) => numbers.filter((_n, k) => at[k] === i + 1));
    if (made.some((heap) => heap.length === 0)) continue;
    const values = made.map((heap) =>
      by === "sum" ? heap.reduce((a, b) => a + b, 0) : heap.reduce((a, b) => a * b, 1),
    );
    const even = values.every(
      (value, i) => value * (shares[0] as number) === (values[0] as number) * (shares[i] as number),
    );
    if (even) right.push(at);
  }
  return right;
}

const heapsScene = (heaps: Deal & Json, goal: Json | null = { of: "left" }, put = true): Json => ({
  heaps: { ...heaps },
  ...(put ? { operations: { put: {} } } : {}),
  ...(goal === null ? {} : { goal: { heaps_value: goal } }),
});

const deals: readonly (readonly [Deal, number])[] = [
  [{ cards: [2, 5, 8, 9, 10, 18, 22], by: "product" }, 11],
  [{ cards: [2, 3, 6, 8, 9, 24], by: "product" }, 2],
  [{ cards: [3, 4, 5, 9, 15, 20, 22, 36], by: "product", shares: [1, 1, 1] }, 22],
  [{ cards: [9, 14, 16, 20, 21, 26], by: "sum", shares: [1, 2] }, 16],
  [{ cards: [9, 10, 12, 23, 25, 28], by: "sum", shares: [1, 4] }, 12],
  [{ cards: [7, 8, 11, 13, 16, 19, 20], by: "sum", shares: [1, 1, 1] }, 13],
  [{ cards: [21, 59, 11, 34, 18, 27, 17], by: "sum", shares: [1, 6], leave: 2 }, 0],
];

describe("a scene of heaps", () => {
  test("has every right laying, and the key where they all leave one card", {
    timeout: 60_000,
  }, () => {
    for (const [deal] of deals) {
      const right = tried(deal);
      const gone = new Set(
        right.map((at) => deal.cards.filter((_, i) => at[i] === 0).reduce((a, b) => a + b, 0)),
      );
      const given = heapsScene({ ...deal });
      if (gone.size !== 1) {
        expect(refused(given)).toEqual([
          "/heaps/cards: cards that answer the goal in one way alone",
        ]);
        continue;
      }
      const ask = keyOf(given);
      expect(ask.value, deal.cards.join()).toBe([...gone][0]);
      const states = (ask.witness as { right: { heaps: number[][] }[] }).right;
      const laid = states.map(({ heaps }) =>
        deal.cards.map((n) => heaps.findIndex((heap) => heap.includes(n)) + 1),
      );
      const text = (all: number[][]) => all.map((at) => at.join("")).sort();
      expect(text(laid)).toEqual(text(right));
      expect(graphOf(given)).toBeGreaterThanOrEqual(deal.cards.length - (deal.leave ?? 1) + 1);
    }
  });

  test("agrees with every laying tried over cards of many sets", { timeout: 60_000 }, () => {
    let [asked, none] = [0, 0];
    for (let seed = 1; seed <= 120; seed++) {
      const numbers = [
        ...new Set(
          Array.from({ length: 6 }, (_, i) => ((seed * 7 + i * i * 5 + i * seed) % 23) + 2),
        ),
      ];
      if (numbers.length < 4) continue;
      for (const by of ["product", "sum"] as const) {
        const deal = { cards: numbers, by };
        const sums = new Set(
          tried(deal).map((at) => numbers.find((_, i) => at[i] === 0) as number),
        );
        const given = heapsScene(deal);
        if (sums.size === 1) {
          asked++;
          expect(keyOf(given).value, `${by} ${numbers}`).toBe([...sums][0]);
        } else {
          none++;
          expect(refused(given).length, `${by} ${numbers}`).toBe(1);
        }
      }
    }
    expect(asked).toBeGreaterThan(20);
    expect(none).toBeGreaterThan(20);
  });

  test("keeps to a graph far under the limit at the most layings a proof lists", () => {
    const most = { cards: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], by: "product" };
    expect(graphOf(heapsScene({ ...most, by: "product" }))).toBeLessThan(200);
    expect(refused(heapsScene({ cards: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], by: "sum" }))).toEqual([
      "/heaps/cards: cards that fall into the heaps 64 ways at most",
    ]);
    // With no goal the cards may fall any way, and the graph lays none of them.
    expect(graphOf(heapsScene({ cards: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], by: "sum" }, null))).toBe(
      1,
    );
    // Ten cards to write under are the largest graph of the kind: every set of them.
    const writes = { heaps: most, operations: { write: {} } };
    expect(graphOf(writes)).toBe(1024);
  });

  test("lays, moves and takes back a card, and holds none twice from outside", () => {
    const scene = read<HeapsScene>(heapsScene({ cards: [2, 5, 8, 9, 10, 18, 22], by: "product" }));
    const one = plays(scene, { put: { card: 18, to: 1 } }, { put: { card: 2, to: 1 } });
    expect(one).toEqual({ chosen: [], heaps: [[2, 18], []] });
    expect(play(scene, one, { put: { card: 18, to: 2 } })).toEqual({
      chosen: [],
      heaps: [[2], [18]],
    });
    expect(plays(scene, { put: { card: 18, to: 1 } }, { put: { card: 18, to: 0 } })).toEqual({
      chosen: [],
    });
    const outside = { heaps: [[18, 18, 77, "2"], [18, 5], [9]], chosen: ["card-2"], written: [2] };
    expect(heapsOf(scene, outside)).toEqual([[18], [5]]);
    expect(heapsOf(scene, { heaps: 5 })).toEqual([[], []]);
    expect(heapsOf(scene, null)).toEqual([[], []]);
    expect(play(scene, { ...outside }, { put: { card: 2, to: 2 } })).toEqual({
      chosen: [],
      heaps: [[18], [2, 5]],
    });
  });

  test("tells the primes of a number, and what stands where a card is supposed to go", () => {
    expect([1, 2, 12, 49, 97, 100].map(primesOf)).toEqual([
      [],
      [2],
      [2, 2, 3],
      [7, 7],
      [97],
      [2, 2, 5, 5],
    ]);
    const scene = read<HeapsScene>(heapsScene({ cards: [2, 5, 8, 9, 10, 18, 22], by: "product" }));
    expect(withAside(scene, 22).laying?.map((heap) => heap.reduce((a, b) => a * b, 1))).toEqual([
      360, 360,
    ]);
    expect(withAside(scene, 18).laying).toBeNull();
    // Heaps of a product no panel writes are none, though the primes fall into pairs.
    const large = read<HeapsScene>({
      heaps: { cards: [99, 98, 97, 96, 95, 94], by: "product", leave: 0 },
    });
    expect(large.right).toEqual([]);
    expect(99 * 98 * 97).toBeGreaterThan(maxProduct);
  });

  test("writes under a card once, and shows every other from the start", () => {
    const given = { cards: [9, 14, 16, 20, 21, 26], by: "sum", shares: [1, 2] };
    const some = read<HeapsScene>({ heaps: given, operations: { write: { of: [26, 9] } } });
    expect(writtenOf(some, {})).toEqual([14, 16, 20, 21]);
    expect(plays(some, { write: 26 }, { write: 9 }, { write: 26 })).toEqual({
      chosen: [],
      written: [9, 26],
    });
    expect(plays(some, { write: 14 })).toBe("shown-already");
    expect(writtenOf(read({ heaps: given }), { written: [9] })).toEqual([]);
  });

  test("is refused for what no heaps lay", () => {
    const heaps = { cards: [2, 5, 8, 9, 10, 18, 22], by: "product" };
    const why = (more: Json, root: Json = {}) => refused({ heaps: { ...heaps, ...more }, ...root });
    expect(refused({ heaps: 5 })).toHaveLength(1);
    expect(why({ by: "difference" })).toEqual(["/heaps/by: one of product, sum"]);
    expect(why({ cards: [2, 2, 3, 4] })[0]).toMatch(/^\/heaps\/cards\/1: each number once/);
    expect(why({ cards: [2, 3, 4, "5"] })[0]).toMatch(/^\/heaps\/cards\/3/);
    expect(why({ shares: [1, 2] })[0]).toMatch(/1 for every heap of a product/);
    expect(why({ by: "sum", shares: [2, 4] })[0]).toMatch(/no number above 1/);
    expect(why({ names: ["one", ""] })[0]).toMatch(/^\/heaps\/names\/1/);
    expect(why({ written: 1 })).toEqual(["/heaps/written: true or false"]);
    expect(why({ written: true }, { operations: { write: {} } })[0]).toMatch(
      /left out beside write/,
    );
    expect(why({ cards: [2, 3, 6, 9], shares: [1, 1, 1], leave: 2 })).toEqual([
      "/heaps/cards: a card at least for every heap",
    ]);
    expect(why({}, { operations: { write: { of: [5, 5, 7] } } })).toHaveLength(2);
    expect(why({}, { operations: { put: {}, choose: {} } })[0]).toMatch(/one thing/);
    expect(why({ leave: 2 }, { operations: { choose: {}, aside: {} } })).toHaveLength(2);
    expect(
      why({}, { operations: { choose: {} }, goal: { heaps_value: { of: "heap" } } })[0],
    ).toMatch(/asks the card left/);
    expect(why({ leave: 0 }, { goal: { heaps_value: { of: "left" } } }).join()).toMatch(
      /once those that go are gone/,
    );
    expect(why({}, { goal: { heaps_value: { of: "left", heap: 1 } } })[0]).toMatch(/left out/);
    expect(why({}, { goal: { heaps_value: { of: "heap", heap: 3 } } })[0]).toMatch(/heap/);
  });

  test("hides the heaps whole, with all that lies in them", () => {
    const scene = read<HeapsScene>({
      heaps: { cards: [2, 5, 8, 9, 10, 18, 22], by: "product", written: true },
      operations: { aside: {} },
    });
    const ids = (hidden: string[]) => heapsParts(scene, hidden).map(({ id }) => id);
    expect(ids([])).toEqual(parts(scene).map(({ id }) => id));
    expect(ids([])).toEqual(
      expect.arrayContaining(["card-18", "under-18", "prime-18-3-2", "heap-2", "made-2"]),
    );
    expect(ids(["heap-1", "heap-2"]).filter((id) => /^(heap|made)/.test(id))).toEqual([]);
    // One heap alone is not hidden: a card may be laid in either.
    expect(hidesHeaps(scene, ["heap-1"])).toBe(false);
    expect(ids(["heap-1"])).toEqual(ids([]));
  });
});

/** Every number of so many digits of a row that rises, or falls, by every number tried. */
function numbersTried(digits: readonly number[], pick: number, order: string): string[] {
  const all: string[] = [];
  for (let n = 10 ** (pick - 1); n < 10 ** pick; n++) {
    const text = [...`${n}`].map(Number);
    const stands = text.every(
      (d, i) =>
        digits.includes(d) &&
        (i === 0 ||
          (order === "rising" ? (text[i - 1] as number) < d : (text[i - 1] as number) > d)),
    );
    if (stands) all.push(`${n}`);
  }
  return all;
}

const setScene = (set: Json, goal: Json = { of: "count" }, more: Json = {}): Json => ({
  set,
  operations: { pick: {}, keep: {}, ...more },
  goal: { set_value: goal },
});

describe("a scene of digits picked with no order", () => {
  const rows = [
    [1, 2, 3, 4],
    [1, 2, 3, 5, 7],
    [0, 1, 4, 6, 9],
    [8, 2, 5, 3, 7, 1],
    [2, 4, 5, 6, 7, 8, 9],
  ];

  test("counts the numbers as every number tried does", () => {
    let scenes = 0;
    for (const digits of rows) {
      for (const order of ["rising", "falling"]) {
        for (const pick of [2, 3, 4]) {
          const right = numbersTried(digits, pick, order);
          if (pick >= digits.length || right.length > 21) continue;
          scenes++;
          const ask = keyOf(setScene({ digits, pick, order }));
          expect(ask.value, `${digits} ${pick} ${order}`).toBe(right.length);
          expect([...(ask.witness as { found: string[] }).found].sort()).toEqual(right);
          const first = Number(right[0]?.charAt(0));
          const own = right.filter((text) => text.startsWith(`${first}`)).length;
          const one = setScene({ digits, pick, order }, { of: "first", digit: first });
          expect(keyOf(one).value).toBe(own);
          // The list is led to by one way: a state for each digit picked and each number kept.
          expect(graphOf(setScene({ digits, pick, order }))).toBe(right.length * (pick + 1) + 1);
        }
      }
    }
    expect(scenes).toBeGreaterThan(15);
  });

  test("takes the digits in any order of the taps, and every number of the list once", () => {
    const scene = read<SetScene>(setScene({ digits: [3, 1, 5, 7], pick: 3, order: "rising" }));
    const full = plays(scene, { pick: 7 }, { pick: 1 }, { pick: 5 });
    expect(full).toEqual({ kept: [], picked: [1, 5, 7] });
    expect(play(scene, full, { pick: 3 })).toBe("set-full");
    expect(play(scene, full, { pick: 5 })).toEqual({ kept: [], picked: [1, 7] });
    const kept = play(scene, full, { keep: "one" });
    expect(kept).toEqual({ kept: ["157"] });
    expect(plays(scene, { keep: "one" })).toBe("not-full");
    const again = [7, 5, 1].reduce((state, pick) => play(scene, state, { pick }), kept as unknown);
    expect(play(scene, again, { keep: "one" })).toBe("kept-already");
    const all = plays(scene, { keep: "all" });
    expect(all).toEqual({ kept: ["135", "137", "157", "357"] });
    expect([play(scene, all, { pick: 1 }), play(scene, all, { keep: "one" })]).toEqual([
      "all-kept",
      "all-kept",
    ]);
  });

  test("lets go of an order shown and of a digit forgotten by the same move, and reads no other", () => {
    const scene = read<SetScene>(
      setScene({ digits: [0, 1, 4, 6], pick: 3, order: "rising" }, undefined, {
        orders: {},
        without: {},
      }),
    );
    const orders = plays(scene, { orders: [6, 1, 4] });
    expect(orders).toEqual({ kept: [], orders: [1, 4, 6] });
    expect(play(scene, orders, { orders: [1, 4, 6] })).toEqual({ kept: [] });
    expect(plays(scene, { orders: [0, 1, 4] })).toBe("not-a-move");
    expect(plays(scene, { without: 4 }, { without: 4 })).toEqual({ kept: [] });
    expect(plays(scene, { without: 4 }, { pick: 1 })).toEqual({ kept: [], picked: [1] });
    expect(plays(scene, { without: 9 })).toBe("no-part");
    expect(plays(scene, { pick: 0 })).toBe("zero-first");
    expect(pickedOf(scene, { picked: [6, 0, 4, 4, 1, 9] })).toEqual([1, 4, 6]);
    expect([ordersIn(scene, { orders: [1, 1, 4] }), withoutOf(scene, { without: 9 })]).toEqual([
      null,
      null,
    ]);
    expect(foundOf(scene, { kept: ["146", "146", "999"] })).toEqual(["146"]);
  });

  test("is refused for what no row of digits has", () => {
    const why = (set: Json, root: Json = {}) =>
      refused({ set: { digits: [1, 2, 3, 4], pick: 2, order: "rising", ...set }, ...root });
    expect(refused({ set: 5 })).toHaveLength(1);
    expect(why({ digits: [1, 2, 2, 3] })[0]).toMatch(/each digit once/);
    expect(why({ digits: [1, 2, 2.5, 3] })[0]).toMatch(/^\/set\/digits\/2/);
    expect(why({ order: "any" })).toEqual(["/set/order: one of rising, falling"]);
    expect(why({ pick: 4 })).toEqual(["/set/pick: fewer than the digits"]);
    expect(why({ digits: [1, 2, 3, 4, 5, 6, 7], pick: 3 })[0]).toMatch(/21 numbers at most/);
    expect(why({}, { operations: { keep: {} } })).toEqual(["/operations/keep: pick beside it"]);
    expect(why({ digits: [1, 2, 3, 4, 5], pick: 4 }, { operations: { orders: {} } })[0]).toMatch(
      /3 digits picked/,
    );
    const goal = (set_value: Json) => why({}, { goal: { set_value } });
    expect(goal({ of: "count", digit: 2 })[0]).toMatch(/left out/);
    expect(goal({ of: "first", digit: 9 })[0]).toMatch(/a digit of the row/);
    expect(goal({ of: "first", digit: 4 })).toEqual([
      "/goal/set_value/digit: a digit some number begins with",
    ]);
  });
});

/** Every date of a year of 365 days, and every minute of a day, as they are written. */
const calendar = (of: "date" | "time"): string[] =>
  of === "time"
    ? Array.from({ length: 24 * 60 }, (_, n) =>
        [Math.floor(n / 60), n % 60].map((k) => `${k}`.padStart(2, "0")).join(":"),
      )
    : Array.from({ length: 365 }, (_, n) => {
        const day = new Date(Date.UTC(2027, 0, 1 + n));
        return [day.getUTCDate(), day.getUTCMonth() + 1]
          .map((k) => `${k}`.padStart(2, "0"))
          .join(".");
      });

const sorted = (digits: readonly (number | string)[]): string =>
  [...digits].map(String).sort().join("");

const placesScene = (places: Json): Json => ({
  places,
  operations: { lay: {}, keep: {} },
  goal: { places_value: { of: "count" } },
});

describe("a scene of digits laid in a date or a time", () => {
  test("counts what the calendar and the clock have of the cards", { timeout: 60_000 }, () => {
    let most = 0;
    for (const of of ["date", "time"] as const) {
      const days = calendar(of);
      const sets = new Set(days.map((day) => sorted([...day].filter((c) => /\d/.test(c)))));
      for (const set of sets) {
        const right = days.filter((day) => sorted([...day].filter((c) => /\d/.test(c))) === set);
        const digits = [...set].map(Number);
        const ask = keyOf(placesScene({ digits, of }));
        expect(ask.value, `${of} ${set}`).toBe(right.length);
        expect([...(ask.witness as { found: string[] }).found].sort()).toEqual([...right].sort());
        most = Math.max(most, right.length);
        const pair = of === "date" ? "month" : "hours";
        const two = new Set(right.map((day) => (of === "date" ? day.slice(3) : day.slice(0, 2))));
        expect(keyOf(placesScene({ digits, of, only: pair })).value).toBe(two.size);
      }
    }
    // The most any four cards make: the list of a phone stands in lines of four.
    expect(most).toBe(18);
    expect(graphOf(placesScene({ digits: [0, 1, 2, 3], of: "time" }))).toBeLessThanOrEqual(101);
  });

  test("lays, moves, trades and takes back a card, and says why none may lie there", () => {
    const scene = read<PlacesScene>(placesScene({ digits: [0, 1, 2, 3], of: "date" }));
    const two = plays(
      scene,
      { lay: { digit: 2, at: "day-1" } },
      { lay: { digit: 1, at: "day-2" } },
    );
    expect(two).toEqual({ kept: [], stands: { "day-1": 2, "day-2": 1 } });
    expect(play(scene, two, { lay: { digit: 1, at: "day-1" } })).toEqual({
      kept: [],
      stands: { "day-1": 1, "day-2": 2 },
    });
    expect(play(scene, two, { back: "day-1" })).toEqual({ kept: [], stands: { "day-2": 1 } });
    expect(play(scene, two, { back: "month-1" })).toBe("not-laid");
    expect(play(scene, two, { lay: { digit: 3, at: "month-1" } })).toBe("no-month");
    // A month whole and a day begun fit no date either way round: February has no day of thirty.
    const february = [{ lay: { digit: 0, at: "month-1" } }, { lay: { digit: 2, at: "month-2" } }];
    expect(plays(scene, ...february, { lay: { digit: 3, at: "day-1" } })).toBe("day-past-month");
    expect(typeof plays(scene, ...february, { lay: { digit: 1, at: "day-1" } })).toBe("object");
    expect(plays(scene, { lay: { digit: 9, at: "day-1" } })).toBe("no-part");
    expect(plays(scene, { lay: { digit: 2, at: "hours-1" } })).toBe("no-part");
    expect(plays(scene, { lay: { digit: 2 } })).toBe("not-a-move");
    const day = ["day-1", "day-2", "month-1", "month-2"];
    const lay = (...digits: number[]) =>
      plays(scene, ...digits.map((digit, i) => ({ lay: { digit, at: day[i] } })));
    expect(lay(3, 2)).toBe("no-day");
    expect(play(scene, lay(2, 3, 0, 1), { keep: "one" })).toEqual({ kept: ["23.01"] });
    expect(standsOf(scene, { stands: { "day-1": 2, "day-2": 2, "month-1": 7 } }).size).toBe(1);
    expect(standsOf(scene, { stands: 5 }).size).toBe(0);
  });

  test("says what is wrong with an order of the cards by the calendar and the clock", () => {
    expect([
      wrongOf("date", ["31", "04"]),
      wrongOf("date", ["29", "02"]),
      wrongOf("date", ["32", "01"]),
      wrongOf("date", ["12", "30"]),
      wrongOf("time", ["31", "20"]),
      wrongOf("time", ["12", "60"]),
      wrongOf("date", ["28", "02"]),
      wrongOf("time", ["00", "59"]),
    ]).toEqual([
      { pair: "day", reason: "day-past-month" },
      { pair: "day", reason: "day-past-month" },
      { pair: "day", reason: "no-day" },
      { pair: "month", reason: "no-month" },
      { pair: "hours", reason: "no-hour" },
      { pair: "minutes", reason: "no-minute" },
      null,
      null,
    ]);
    const scene = read<PlacesScene>({
      places: { digits: [0, 1, 2, 3], of: "date" },
      operations: { guess: {} },
    });
    expect(plays(scene, { guess: [3, 2, 1, 0] })).toEqual({ kept: [], guess: [3, 2, 1, 0] });
    expect(plays(scene, { guess: [3, 2, 1, 0] }, { guess: [3, 2, 1, 0] })).toEqual({ kept: [] });
    expect(plays(scene, { guess: [3, 3, 1, 0] })).toBe("not-a-move");
    expect(guessOf(scene, { guess: [3, 2, 1] })).toBeNull();
  });

  test("asks one pair alone, the other laid already or spare", () => {
    const month = read<PlacesScene>(
      placesScene({ digits: [0, 1, 2, 3], of: "date", only: "month" }),
    );
    expect(plays(month, { lay: { digit: 1, at: "day-1" } })).toBe("not-open");
    expect(
      plays(
        month,
        { lay: { digit: 0, at: "month-1" } },
        { lay: { digit: 3, at: "month-2" } },
        { keep: "one" },
      ),
    ).toEqual({ kept: ["03"] });
    // March stands, and the cards left make no day of it where they are 9 and 9.
    const none = read<PlacesScene>(
      placesScene({ digits: [0, 1, 1, 9], of: "date", only: "month" }),
    );
    expect(
      plays(
        none,
        { lay: { digit: 1, at: "month-1" } },
        { lay: { digit: 1, at: "month-2" } },
        { keep: "one" },
      ),
    ).toEqual({ kept: ["11"] });
    const spare = read<PlacesScene>(
      placesScene({ digits: [0, 1, 4, 5], of: "date", only: "month" }),
    );
    expect(
      plays(
        spare,
        { lay: { digit: 0, at: "month-1" } },
        { lay: { digit: 1, at: "month-2" } },
        { keep: "one" },
      ),
    ).toBe("no-way");
    const day = read<PlacesScene>(
      placesScene({ digits: [0, 1, 2, 3], of: "date", only: "day", given: "03" }),
    );
    expect(plays(day, { lay: { digit: 3, at: "day-1" } })).toBe("no-part");
    expect(
      keyOf(placesScene({ digits: [0, 1, 2, 3], of: "date", only: "day", given: "03" })).value,
    ).toBe(2);
  });

  test("is refused for what no date and no time has", () => {
    const why = (places: Json, root: Json = {}) =>
      refused({ places: { digits: [0, 1, 2, 3], of: "date", ...places }, ...root });
    expect(refused({ places: 5 })).toHaveLength(1);
    expect(why({ of: "year" })).toEqual(["/places/of: one of date, time"]);
    expect(why({ only: "hours" })[0]).toMatch(/one of day, month/);
    expect(why({ only: "day", given: "33" })[0]).toMatch(/two digits of the cards/);
    expect(why({ given: "03" })[0]).toMatch(/only beside it/);
    expect(why({ digits: [7, 8, 9, 9] })[0]).toMatch(/digits that make a date/);
    expect(why({ digits: [7, 8, 9, 9], of: "time" })[0]).toMatch(/digits that make a time/);
    expect(why({}, { operations: { keep: {} } })[0]).toMatch(/lay beside it/);
  });
});

describe("the modes as one kind", () => {
  const heaps = read(heapsScene({ cards: [2, 5, 8, 9, 10, 18, 22], by: "product" }));
  const set = read(setScene({ digits: [1, 2, 3, 4], pick: 2, order: "rising" }));
  const places = read(placesScene({ digits: [0, 1, 2, 3], of: "date" }));

  test("refuses a move of another mode, and one that is none", () => {
    for (const scene of [heaps, set, places]) {
      expect(plays(scene, { turn: "card-1" })).toBe("op-not-in-scene");
      for (const move of [{}, { jump: 1 }, 5, null, { pick: 1, keep: "one" }]) {
        expect(typeof plays(scene, move), JSON.stringify(move)).toBe("string");
      }
    }
    expect(plays(heaps, { lay: { digit: 1, at: "day-1" } })).toBe("op-not-in-scene");
    expect(plays(set, { put: { card: 2, to: 1 } })).toBe("op-not-in-scene");
    expect(plays(places, { pick: 1 })).toBe("op-not-in-scene");
  });

  test("refuses every move a scene lists no operation for, and every value that is none", () => {
    const bare = [
      [{ heaps: { cards: [2, 5, 8, 9], by: "product" } }, "write", 2],
      [{ heaps: { cards: [2, 5, 8, 9], by: "product" } }, "put", { card: 2, to: 1 }],
      [{ heaps: { cards: [2, 5, 8, 9], by: "product" } }, "choose", "card-2"],
      [{ heaps: { cards: [2, 5, 8, 9], by: "product" } }, "aside", 2],
      [{ set: { digits: [1, 2, 3, 4], pick: 2, order: "rising" } }, "pick", 1],
      [{ set: { digits: [1, 2, 3, 4], pick: 2, order: "rising" } }, "keep", "one"],
      [{ set: { digits: [1, 2, 3, 4], pick: 2, order: "rising" } }, "orders", [1, 2]],
      [{ set: { digits: [1, 2, 3, 4], pick: 2, order: "rising" } }, "without", 1],
      [{ places: { digits: [0, 1, 2, 3], of: "date" } }, "lay", { digit: 1, at: "day-1" }],
      [{ places: { digits: [0, 1, 2, 3], of: "date" } }, "back", "day-1"],
      [{ places: { digits: [0, 1, 2, 3], of: "date" } }, "keep", "one"],
      [{ places: { digits: [0, 1, 2, 3], of: "date" } }, "guess", [0, 1, 2, 3]],
    ] as const;
    for (const [scene, name, value] of bare) {
      const why = name === "choose" ? "not-choosable" : "op-not-in-scene";
      expect(plays(read(scene), { [name]: value }), name).toBe(why);
      const play = name === "back" ? "lay" : name;
      const beside = name === "keep" ? { [Object.hasOwn(scene, "set") ? "pick" : "lay"]: {} } : {};
      const able = read({ ...scene, operations: { ...beside, [play]: {} } });
      expect(plays(able, { [name]: [7.5] }), name).toBe("not-a-move");
    }
    const able = (op: string) =>
      read({ heaps: { cards: [2, 5, 8, 9], by: "product" }, operations: { [op]: {} } });
    expect(plays(able("write"), { write: 7 })).toBe("no-part");
    expect(plays(able("put"), { put: { card: 7, to: 1 } })).toBe("no-part");
    expect(plays(able("put"), { put: { card: 2, to: 3 } })).toBe("no-part");
    expect(plays(able("choose"), { choose: "card-7" })).toBe("no-part");
    expect(plays(able("choose"), { choose: "card-2" }, { choose: "card-2" })).toEqual({
      chosen: [],
    });
    expect(plays(able("aside"), { aside: 7 })).toBe("no-part");
    expect(plays(able("aside"), { aside: 0 }, { aside: 0 })).toEqual({ chosen: [] });
  });

  test("has parts of its own, each once, and hides the list with its button", () => {
    for (const scene of [set, places]) {
      const ids = parts(scene).map(({ id }) => id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).toEqual(expect.arrayContaining(["keep", "list"]));
      const left = parts(scene, ["list"]).map(({ id }) => id);
      expect(left.filter((id) => /^(keep|list|first|kept)/.test(id))).toEqual([]);
      expect(left).toEqual(ids.slice(0, left.length));
    }
  });
});
