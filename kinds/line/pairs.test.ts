// The cards of a row joined in pairs: what the line refuses, the operation pair with its refusals
// and the way the solver goes, the pairs a state from outside holds, a count of pairs supposed, and
// the goal of the row's sum, met by a card or by the pairs from the ends.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { line } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import type { State } from "./line.ts";
import { allPaired, middleOf, pairsOf, pairsSupposition } from "./pairs.ts";
import { hiddenFrom, parts } from "./parts.ts";

const at = { version: 0, seed: "0" };
const row = (numbers: readonly number[], more: object = {}) => ({
  places: numbers.length,
  first: 1,
  things: Object.fromEntries(numbers.map((n) => [`n${n}`, { card: n }])),
  holds: numbers.map((n) => `n${n}`),
  numbers: "none",
  pairs: true,
  ...more,
});
const five = [5, 8, 11, 14, 17];
const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errorsOf = (input: unknown) => {
  const r = line.read(input);
  return r.ok ? [] : r.errors.map(({ path }) => path);
};
const joins = read({ line: row(five), operations: { pair: {}, suppose: {} } });
const start = line.start(joins);
const play = (move: Json, state: State = start) =>
  line.play(joins, state, move as Move, at) as
    | { ok: true; state: State }
    | { ok: false; reason: string };
const withPairs = (pairs: Json): State => ({ ...start, pairs }) as State;

describe("the row joined in pairs", () => {
  test("is an open row of at most ten cards in figures, each given, with nothing beside", () => {
    const operations = { pair: {} };
    expect(errorsOf({ line: row(five), operations })).toEqual([]);
    for (const more of [
      { closed: true },
      { vertical: true },
      { goes_on: true },
      { posts: [1] },
      { room: 7 },
      { holds: ["n5", "n8", "?", "n14", "n17"] },
      { things: Object.fromEntries(five.map((n) => [`n${n}`, { card: n, dots: true }])) },
    ]) {
      expect(errorsOf({ line: row(five, more), operations }), JSON.stringify(more)).not.toEqual([]);
    }
    expect(errorsOf({ line: row(five, { pairs: 1 }), operations })).toContain("/line/pairs");
  });

  test("hides no end of the row in a lesson's step, whose arcs would lose a card", () => {
    const fork = read({ line: row(five), operations: { suppose: {} } });
    expect(hiddenFrom(fork, ["4"])).toBeNull();
    expect(parts(fork, ["4"]).map(({ id }) => id)).toContain("5");
  });
});

describe("a pair", () => {
  test("joins two cards in either order, keeps the pairs in order, and parts by the same two", () => {
    const one = play({ pair: [4, 2] });
    expect(one).toMatchObject({ ok: true, state: { pairs: [[2, 4]] } });
    if (!one.ok) return;
    const two = play({ pair: [1, 5] }, one.state);
    expect(two).toMatchObject({
      state: {
        pairs: [
          [1, 5],
          [2, 4],
        ],
      },
    });
    if (!two.ok) return;
    expect(play({ pair: [4, 2] }, two.state)).toMatchObject({ state: { pairs: [[1, 5]] } });
  });

  test("is refused of one card, of no place, and of a card in a pair", () => {
    const reason = (move: Json, state?: State) => {
      const played = play({ pair: move }, state);
      return played.ok ? "taken" : played.reason;
    };
    expect(reason([2, 2])).toBe("no-pair");
    expect(reason([2])).toBe("no-pair");
    expect(reason("2")).toBe("no-pair");
    expect(reason([0, 2])).toBe("no-place");
    expect(reason([2, 6])).toBe("no-place");
    expect(reason([1, 4], withPairs([[2, 4]]))).toBe("paired");
  });

  test("reads a state from outside, what names no pair left out", () => {
    const from = (pairs: Json) => pairsOf(joins.line, withPairs(pairs));
    expect(from([[2, 4], [4, 5], [3, 1], [1, 9], "1-5", [1, 5]])).toEqual([
      [1, 5],
      [2, 4],
    ]);
    expect(from("none")).toEqual([]);
    expect(pairsOf({ ...joins.line, pairs: false }, withPairs([[1, 5]]))).toEqual([]);
  });

  test("is tried by the solver from the ends alone, in any order, after other cards not at all", () => {
    const next = (pairs: Json) => line.moves(joins, withPairs(pairs)).filter((m) => "pair" in m);
    expect(next([])).toEqual([{ pair: [1, 5] }, { pair: [2, 4] }]);
    expect(next([[2, 4]])).toEqual([{ pair: [1, 5] }]);
    expect(next([[1, 5]])).toEqual([{ pair: [2, 4] }]);
    expect(
      next([
        [1, 5],
        [2, 4],
      ]),
    ).toEqual([]);
    expect(next([[1, 2]])).toEqual([]);
  });
});

describe("a count of pairs supposed", () => {
  test("goes with the first pair joined after it", () => {
    const tried = play({ suppose: { pairs: 2 } });
    if (!tried.ok) throw new Error(tried.reason);
    expect(tried.state).toMatchObject({ supposed: { pairs: 2 } });
    expect(play({ pair: [1, 2] }, tried.state)).toMatchObject({
      state: { supposed: null, pairs: [[1, 2]] },
    });
  });

  test("joins from the ends, and leaves, doubles or adds alone the middle card", () => {
    expect(middleOf(joins.line)).toBe(3);
    const ends = [
      [1, 5],
      [2, 4],
    ];
    const none = { doubled: null, alone: null, left: [] };
    const of = (pairs: number, alone = false) => pairsSupposition(joins.line, { pairs, alone });
    expect(of(1)).toEqual({ ...none, joined: [[1, 5]], left: [2, 3, 4] });
    expect(of(2)).toEqual({ ...none, joined: ends, left: [3] });
    expect(of(2, true)).toEqual({ ...none, joined: ends, alone: 3 });
    expect(of(3)).toEqual({ ...none, joined: ends, doubled: 3 });
  });

  test("is refused past the row's cards, of a card alone where none is, and of another form", () => {
    const reason = (move: Json) => {
      const played = play({ suppose: move });
      return played.ok ? "taken" : played.reason;
    };
    expect(reason({ pairs: 2, alone: true })).toBe("taken");
    for (const move of [
      { pairs: 0 },
      { pairs: 4 },
      { pairs: 1.5 },
      { pairs: 1, alone: true },
      { pairs: 3, alone: true },
      { pairs: 2, alone: "yes" },
      { pairs: 2, more: 1 },
      { part: ["n5"] },
      null,
    ] as readonly Json[]) {
      expect(reason(move), JSON.stringify(move)).toBe("no-pairs");
    }
  });
});

describe("the sum of a row", () => {
  test("is met by its pairs from the ends where no option answers, and by a card where one does", () => {
    const total = { pattern: { total: true } };
    const alone = read({ line: row(five), operations: { pair: {} }, goal: total });
    const pairs = (...of: number[][]) => ({ ...line.start(alone), pairs: of }) as State;
    expect(line.meets(alone, pairs([1, 5]))).toBe(false);
    expect(line.meets(alone, pairs([1, 5], [2, 4]))).toBe(true);
    expect(allPaired(alone.line, pairs([1, 4], [2, 5]))).toBe(false);
    const box = {
      line: row(five, {
        things: Object.fromEntries([...five, 44, 55].map((n) => [`n${n}`, { card: n }])),
        box: ["n44", "n55"],
      }),
      operations: { choose: {} },
      goal: total,
    };
    const asked = read(box);
    const chosen = (id: string) => ({ ...line.start(asked), chosen: id }) as State;
    expect(line.meets(asked, chosen("n55"))).toBe(true);
    expect(line.meets(asked, chosen("n44"))).toBe(false);
    expect(proofJson(prove(line, box, "0"))).toMatchObject({ key: 55 });
  });
});
