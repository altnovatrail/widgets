// Lists of numbers one under the other: what the line refuses, the operation next with its room, a
// number held against the lists, the first number in them all, and the goal common, met by a card or
// by lists that have come to it, or asking a count the number gives.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { line } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import type { State } from "./line.ts";
import { firstCommon, indexIn, type List, lengthsOf, placeIn } from "./lists.ts";
import { parts } from "./parts.ts";

const at = { version: 0, seed: "0" };
const fives = { label: "In rows of 5: 3 left over", first: 3, step: 5 };
const sixes = { label: "In rows of 6: 1 left over", first: 1, step: 6 };
const lists = (more: object = {}, all: readonly object[] = [fives, sixes]) => ({
  places: 10,
  first: 1,
  lists: all,
  ...more,
});
const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errorsOf = (input: unknown) => {
  const r = line.read(input);
  return r.ok ? [] : r.errors.map(({ path }) => path);
};
const operations = { next: {}, suppose: {} };
const scene = read({ line: lists(), operations });
const start = line.start(scene);
const play = (move: Json, state: State = start) => {
  const played = line.play(scene, state, move as Move, at);
  return played.ok ? played.state : played.reason;
};
const lengths = (of: Json): State => ({ ...start, lengths: of }) as State;

describe("the lists of a line", () => {
  test("have room for as many cards each, and stand beside the row of options alone", () => {
    expect(errorsOf({ line: lists(), operations })).toEqual([]);
    for (const [more, path] of [
      [{ places: 9 }, "/line/places"],
      [{ places: 6 }, "/line/places"],
      [{ places: 18 }, "/line/places"],
      [{ posts: [1] }, "/line/posts"],
      [{ pairs: true }, "/line/pairs"],
      [{ lists: [fives] }, "/line/lists"],
      [{ lists: "many" }, "/line/lists"],
      [{ lists: [fives, 6] }, "/line/lists/1"],
      [{ lists: [fives, { ...sixes, label: " " }] }, "/line/lists/1/label"],
      [{ lists: [fives, { ...sixes, label: "a".repeat(41) }] }, "/line/lists/1/label"],
      [{ lists: [fives, { ...sixes, step: 0 }] }, "/line/lists/1/step"],
      [{ lists: [fives, { ...sixes, given: 6 }] }, "/line/lists/1/given"],
      [{ lists: [fives, { ...sixes, step: 3000 }] }, "/line/lists/1"],
      [{ places: 12, lists: [fives, { ...sixes, step: 300 }] }, "/line/lists/1"],
    ] as const) {
      expect(errorsOf({ line: lists(more), operations }), JSON.stringify(more)).toContain(path);
    }
  });

  test("have a part for each place and one for each list, and no gaps", () => {
    const places = Array.from({ length: 10 }, (_, i) => String(i + 1));
    expect(parts(scene).map(({ id }) => id)).toEqual([...places, "list-1", "list-2"]);
    expect(placeIn(scene.line, scene.line.lists ?? [], 1, 2)).toBe(8);
  });
});

describe("the next number", () => {
  test("goes on one list, up to its room", () => {
    expect(start).toMatchObject({ lengths: [1, 1] });
    expect(play({ next: 2 })).toMatchObject({ lengths: [1, 2] });
    expect(play({ next: 1 }, lengths([5, 1]))).toBe("list-full");
    for (const none of [0, 3, 1.5, "1", null] as readonly Json[]) {
      expect(play({ next: none }), String(none)).toBe("no-list");
    }
    const moves = (state: State) => line.moves(scene, state).filter((move) => "next" in move);
    expect(moves(start)).toEqual([{ next: 1 }, { next: 2 }]);
    expect(moves(lengths([5, 4]))).toEqual([{ next: 2 }]);
  });

  test("reads a state from outside, a length no list has taken for the one given", () => {
    const given = read({ line: lists({}, [fives, { ...sixes, given: 3 }]), operations });
    const of = (kept: Json) =>
      lengthsOf(given.line, given.line.lists ?? [], { ...start, lengths: kept } as State);
    expect(of([4, 5])).toEqual([4, 5]);
    expect(of([6, 2])).toEqual([1, 3]);
    expect(of([2.5])).toEqual([1, 3]);
    expect(of("all")).toEqual([1, 3]);
  });
});

describe("a number held against the lists", () => {
  test("goes with the next number laid after it", () => {
    const tried = play({ suppose: { number: 54 } });
    if (typeof tried === "string") throw new Error(tried);
    expect(play({ next: 1 }, tried)).toMatchObject({ supposed: null, lengths: [2, 1] });
  });

  test("is any whole number of a card, and nothing else beside it", () => {
    expect(play({ suppose: { number: 0 } })).toMatchObject({ supposed: { number: 0 } });
    for (const move of [
      { number: -1 },
      { number: 1.5 },
      { number: 10_001 },
      { number: 13, more: 1 },
      { at: 2 },
      null,
    ] as readonly Json[]) {
      expect(play({ suppose: move }), JSON.stringify(move)).toBe("no-number");
    }
  });

  test("stands at its index, or in none that starts past it or steps over it", () => {
    const list: List = { ...fives, given: 1 };
    expect([3, 13, 2, 14].map((n) => indexIn(list, n))).toEqual([0, 2, null, null]);
  });
});

describe("the first number in every list", () => {
  test("is the least from one bound to another", () => {
    const of = (...all: readonly (readonly [number, number])[]) =>
      all.map(([first, step]): List => ({ label: "a", first, step, given: 1 }));
    expect(firstCommon(of([3, 5], [1, 6]), 0, 10_000)).toBe(13);
    expect(firstCommon(of([3, 5], [1, 6]), 14, 10_000)).toBe(43);
    expect(firstCommon(of([3, 5], [1, 6]), 14, 42)).toBeNull();
    expect(firstCommon(of([1, 2], [1, 3], [1, 5]), 2, 10_000)).toBe(31);
    expect(firstCommon([], 0, 10)).toBeNull();
  });

  test("answers the goal by its card, or by the lists that have laid it", () => {
    const goal = { common: { to: 40 } };
    const alone = { line: lists(), operations: { next: {} }, goal };
    expect(proofJson(prove(line, alone, "0"))).toMatchObject({
      key: 13,
      witness: {
        lists: [
          [3, 8, 13],
          [1, 7, 13],
        ],
      },
    });
    const laid = read(alone);
    const at3 = (of: Json) => line.meets(laid, { ...line.start(laid), lengths: of } as State);
    expect([at3([3, 2]), at3([3, 3]), at3([5, 4])]).toEqual([false, true, true]);
    const boxed = read({
      line: lists({ things: { a: { card: 8 }, b: { card: 13 } }, box: ["a", "b"] }),
      operations: { choose: {}, next: {} },
      goal,
    });
    const chosen = (id: string) => ({ ...line.start(boxed), chosen: id }) as State;
    expect([line.meets(boxed, chosen("a")), line.meets(boxed, chosen("b"))]).toEqual([false, true]);
    expect(line.meets(boxed, { ...line.start(boxed), lengths: [5, 5] } as State)).toBe(false);
  });

  test("is refused off lists, by no number shared, too far on, and by bounds of no number", () => {
    const asks = (of: object, given: object = lists()) =>
      errorsOf({ line: given, operations: {}, goal: { common: of } });
    expect(asks({})).toEqual([]);
    expect(asks({ from: 14, to: 40 })).toEqual(["/goal/common"]);
    expect(asks({ from: "one" })).toEqual(["/goal/common/from"]);
    expect(asks({ least: 1 })).toEqual(["/goal/common/least"]);
    expect(asks({}, { places: 5 })).toEqual(["/goal/common"]);
    // 43 is their next, past the room of five cards each.
    expect(asks({ from: 14 })).toEqual(["/goal/common"]);
  });
});

describe("a count the number in every list gives", () => {
  const planks = [
    { label: "a", divisors: 72, given: 4 },
    { label: "b", divisors: 48, given: 4 },
  ];
  const by = (step: number, first = step) => ({ label: "a", first, step });
  const asking = (
    common: object,
    all: readonly object[] = planks,
    box: readonly number[] = [],
  ) => ({
    line: {
      places: 4 * all.length,
      first: 1,
      lists: all,
      ...(box.length === 0
        ? {}
        : {
            things: Object.fromEntries(box.map((n) => [`n${n}`, { card: n }])),
            box: box.map((n) => `n${n}`),
          }),
    },
    operations: box.length === 0 ? { next: {} } : { choose: {} },
    goal: { common },
  });
  const keyOf = (...of: Parameters<typeof asking>) => proofJson(prove(line, asking(...of), "0"));

  test("is one list's own, or the sum or the product of them all", () => {
    expect(keyOf({ want: "one", of: 1 })).toMatchObject({ key: 3, witness: { counts: [3, 2] } });
    expect(keyOf({ want: "one", of: 2 })).toMatchObject({ key: 2 });
    expect(keyOf({ want: "sum" })).toMatchObject({ key: 5 });
    expect(keyOf({ want: "product" })).toMatchObject({ key: 6 });
    // By 30 and by 54 to 270, past the room of four cards; from 0 the counts are the same.
    expect(keyOf({ want: "one", of: 1 }, [by(30), by(54)])).toMatchObject({ key: 9 });
    expect(keyOf({ want: "sum", from: 1 }, [by(30, 0), by(54, 0)])).toMatchObject({ key: 9 + 5 });
    expect(keyOf({ want: "product" }, [by(2), by(3), by(5)])).toMatchObject({ key: 15 * 10 * 6 });
    // Bounds choose the number, and the counts are its own.
    expect(keyOf({ want: "sum", to: 20 })).toMatchObject({ key: 72 / 12 + 48 / 12 });
  });

  test("is met by its option alone, never by the lists laid or by the number shared", () => {
    const read5 = read(asking({ want: "sum" }, planks, [24, 5]));
    const chosen = (id: string) => ({ ...line.start(read5), chosen: id }) as State;
    expect([line.meets(read5, chosen("n24")), line.meets(read5, chosen("n5"))]).toEqual([
      false,
      true,
    ]);
    const bare = read(asking({ want: "sum" }));
    expect(line.meets(bare, { ...line.start(bare), lengths: [4, 4] } as State)).toBe(false);
  });

  test("is refused with no list named or one too many, of lists that count from elsewhere, and past a card", () => {
    const refused = (common: object, all?: readonly object[]) => errorsOf(asking(common, all));
    expect(refused({ want: "all" })).toEqual(["/goal/common/want"]);
    expect(refused({ of: 1 })).toEqual(["/goal/common/want"]);
    expect(refused({ want: "one" })).toEqual(["/goal/common/of"]);
    expect(refused({ want: "one", of: 3 })).toEqual(["/goal/common/of"]);
    expect(refused({ want: "sum", of: 1 })).toEqual(["/goal/common/of"]);
    expect(refused({ want: "sum" }, [fives, sixes])).toEqual(["/goal/common/want"]);
    expect(refused({ want: "sum" }, [by(6, 0), by(8, 0)])).toEqual(["/goal/common/want"]);
    // 8,633 is the 89th by 97 and the 97th by 89; the product of the counts of three passes a card.
    expect(refused({ want: "product" }, [by(97), by(89)])).toEqual([]);
    expect(refused({ want: "product" }, [by(97), by(89), by(89)])).toEqual(["/goal/common/want"]);
  });
});
