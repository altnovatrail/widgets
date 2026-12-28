// A product in one line, both factors hidden: its goals against every pair of factors; the last
// digits and the division a supposition reads; the factor told the smaller; the result taken
// apart; the solver's steps; what the kind refuses; and the bound of the pairs tried, of the core's
// work and of the states.
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import type { Holds } from "./figure.ts";
import { limit, sums, workLimit } from "./index.ts";
import { heldAt, isApart, type Move, placesTogether, type Scene } from "./kind.ts";
import { parts } from "./parts.ts";
import { fillingsOf, keepsLetters, numbersOf, pairsOf } from "./product.ts";
import { answer, solvingSteps } from "./showings.ts";
import { supposition } from "./suppose.ts";

const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

const read = (input: unknown): Scene => {
  const r = sums.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const at = (input: unknown): string[] => {
  const r = sums.read(input);
  return r.ok ? [] : r.errors.map(({ path }) => path);
};

const scene = (
  first: readonly Holds[],
  second: readonly Holds[],
  result: readonly Holds[],
  goal?: object,
  more: object = {},
) => ({
  product: { factors: [first, second], result, ...more },
  box: digits,
  ...(goal === undefined ? {} : { goal }),
});

const ddd = (goal: object, more: object = { apart: true, smaller: 1 }) =>
  scene(["A", "B"], ["C", "B"], ["D", "D", "D"], goal, more);
const fork = scene(["*", "*", "*"], ["?"], [2, 3, 5, 9], { value: "cell-2-1" });

const play = (of: Scene, moves: readonly Move[]) =>
  moves.reduce((state, move) => {
    const played = sums.play(of, state, move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, sums.start(of));

const supposed = (of: Scene, place: string, number: number) =>
  supposition(of, play(of, [{ suppose: { at: place, number } }]));

describe("two hidden factors", () => {
  test("of 2359 are 337 and 7: the last digits leave four, and one goes in", () => {
    const asked = sums.asks?.(read(fork));
    expect(asked).toMatchObject({
      value: 7,
      witness: {
        ends: { "cell-1-1": [1, 3, 7, 9], "cell-2-1": [1, 3, 7, 9] },
        shared: [
          [1, 2359, 0],
          [3, 786, 1],
          [7, 337, 0],
          [9, 262, 1],
        ],
      },
    });
  });

  test("of one digit three times are 27 and 37, one filling where one is told the smaller", () => {
    const whole = read(ddd({ fill: true }));
    expect(sums.asks?.(whole)).toMatchObject({ values: [2, 7, 3, 7, 9, 9, 9] });
    expect(sums.asks?.(read(ddd({ number: "result" })))).toMatchObject({ value: 999 });
    expect(sums.asks?.(read(ddd({ number: 1 })))).toMatchObject({ value: 27 });
    // The other way round is the other factor told.
    const turned = read(ddd({ number: 1 }, { smaller: 2 }));
    expect(sums.asks?.(turned)).toMatchObject({ value: 37 });
    // With neither told the two change places, though the digit of the product is one.
    expect(at(ddd({ fill: true }, {}))).toEqual(["/goal/fill"]);
    expect(sums.asks?.(read(ddd({ letter: "D" }, {})))).toMatchObject({ value: 9 });
    expect(sums.asks?.(read(ddd({ fillings: true }, {})))).toMatchObject({ value: 2 });
  });

  test("agree with every pair of factors, letters and stars and digits given", () => {
    const cases: readonly (readonly [Holds[], Holds[], Holds[]])[] = [
      [["*", "*"], ["*"], [2, "*", 8]],
      [["A", "B"], [6], ["C", "C", "C"]],
      [
        ["A", "B"],
        ["B", "A"],
        ["*", "*", "*"],
      ],
      [
        ["*", 7],
        [2, "*"],
        ["*", 0, "*"],
      ],
      [["*"], ["*"], [0]],
      [["*"], [0], ["*"]],
      [["A"], ["A"], ["B", "A"]],
      [
        ["*", "*"],
        ["*", "*"],
        [1, 0, 0, 8],
      ],
      [["*", "*", "*"], ["*"], ["*", "*", 5]],
      [[3], ["*", "*", "*"], ["*", 1, "*"]],
    ];
    for (const rows of cases) {
      const cells = rows.flat();
      const [first, second, result] = rows;
      const every: number[][] = [];
      const span = (row: readonly Holds[]) => (row.length === 1 ? 0 : 10 ** (row.length - 1));
      for (let a = span(first); a < 10 ** first.length; a++) {
        for (let b = span(second); b < 10 ** second.length; b++) {
          const all = [...`${a}${b}${a * b}`].map(Number);
          const fits =
            String(a * b).length === result.length &&
            cells.every((holds, i) => typeof holds !== "number" || holds === all[i]) &&
            keepsLetters(cells, all);
          if (fits) every.push(all);
        }
      }
      expect(fillingsOf(rows), JSON.stringify(rows)).toEqual(every);
    }
  });

  test("lay a letter's digit into its every cell, and take it out of them", () => {
    const of = read(ddd({ letter: "D" }));
    expect(placesTogether(of, "cell-3-2")).toEqual(["cell-3-3", "cell-3-2", "cell-3-1"]);
    const nine = play(of, [{ fill: { at: "cell-3-2", number: 9 } }]);
    expect([heldAt(of, nine, "cell-3-1"), sums.meets(of, nine)]).toEqual([9, true]);
    expect(
      play(of, [{ fill: { at: "cell-3-2", number: 9 } }, { take: { at: "cell-3-1", number: 9 } }]),
    ).toEqual(sums.start(of));
  });

  test("name each cell, each number and the lines under them", () => {
    const ids = (input: unknown) => parts(read(input)).map(({ id }) => id);
    expect(ids(fork).slice(0, 13)).toEqual([
      ...["cell-1-3", "cell-1-2", "cell-1-1", "cell-2-1"],
      ...["cell-3-4", "cell-3-3", "cell-3-2", "cell-3-1"],
      ...["factor-1", "factor-2", "result", "working", "box"],
    ]);
    expect(ids(ddd({ fill: true }))).toEqual(expect.arrayContaining(["smaller", "working"]));
    // Nothing is worked out under a product to look at, or one whose result is hidden.
    expect(ids({ product: { factors: [[2], [3]], result: [6] } })).toEqual(
      expect.not.arrayContaining(["working"]),
    );
    expect(ids(scene(["?"], [3], ["*"]))).toEqual(expect.not.arrayContaining(["working"]));
  });
});

describe("a digit supposed in a product", () => {
  const of = read(fork);

  test("that goes in lays the other factor, the division written with nothing over", () => {
    expect(supposed(of, "cell-2-1", 7)).toEqual({
      at: "cell-2-1",
      number: 7,
      forced: [
        { at: "cell-1-3", number: 3, by: "result" },
        { at: "cell-1-2", number: 3, by: "result" },
        { at: "cell-1-1", number: 7, by: "result" },
      ],
      ring: null,
      division: { whole: 2359, by: 7, each: 337, rest: 0 },
    });
  });

  test("that ends it right and does not go in rings the division, what is left over told", () => {
    expect(supposed(of, "cell-2-1", 3)).toMatchObject({
      forced: [],
      ring: "working",
      division: { each: 786, rest: 1 },
    });
    expect(supposed(of, "cell-2-1", 9)).toMatchObject({ ring: "working", division: { rest: 1 } });
  });

  test("that ends it wrong rings the ones of the result, with no division", () => {
    const laid = supposed(of, "cell-2-1", 4);
    expect(laid).toEqual({ at: "cell-2-1", number: 4, forced: [], ring: "cell-3-1" });
    expect(supposed(read(ddd({ fill: true })), "cell-1-1", 5)?.ring).toBe("cell-3-1");
  });

  test("shares the result by the factor the digit is in, never by one given beside it", () => {
    const beside = read(scene(["?", 7], [7], [1, 8, 9], { value: "cell-1-2" }));
    expect(supposed(beside, "cell-1-2", 3)).toMatchObject({
      ring: "working",
      division: { whole: 189, by: 37, each: 5, rest: 4 },
    });
    // A factor the digit leaves open shares nothing, and the one given is not shown to answer.
    const open = read(scene(["*", "?"], [7], [1, 8, 9], { value: "cell-1-1" }));
    const three = supposed(open, "cell-1-2", 3);
    expect(three?.ring).toBe("cell-1-2");
    expect(three).not.toHaveProperty("division");
  });

  test("rings the digit where the division comes out and does not fit the other factor", () => {
    const short = read(scene(["?"], ["*", "*"], [1, 2], { value: "cell-1-1" }));
    expect(supposed(short, "cell-1-1", 2)).toMatchObject({
      ring: "cell-1-1",
      division: { each: 6, rest: 0 },
    });
  });

  test("rings the line of the smaller factor where the two only turn round, else its own cell", () => {
    const key = read(ddd({ fill: true }));
    expect(supposed(key, "cell-1-2", 3)).toMatchObject({ forced: [], ring: "smaller" });
    expect(supposed(key, "cell-1-2", 2)).toMatchObject({ ring: null });
    expect(supposed(key, "cell-1-2", 8)?.ring).toBe("cell-1-2");
    // A digit supposed in a letter's cell stands in its every cell, whatever breaks.
    expect(supposed(key, "cell-3-1", 4)).toMatchObject({
      forced: [
        { at: "cell-3-3", number: 4 },
        { at: "cell-3-2", number: 4 },
      ],
      ring: "cell-3-1",
    });
  });
});

describe("the result taken apart", () => {
  const input = ddd({ apart: true });
  const of = read(input);
  const apart: Move = { "take-apart": true };

  test("is a move of its own, once, which the state keeps through every other", () => {
    expect(sums.start(of)).toEqual({ filled: {}, chosen: null, apart: false });
    const state = play(of, [apart]);
    expect(state).toEqual({ filled: {}, chosen: null, apart: true });
    expect([isApart(of, state), sums.meets(of, state)]).toEqual([true, true]);
    const again = sums.play(of, state, apart, { version: 0, seed: "0" });
    expect(again).toEqual({ ok: false, reason: "already-apart" });
    const more = play(of, [
      apart,
      { fill: { at: "cell-3-1", number: 9 } },
      { take: { at: "cell-3-1", number: 9 } },
      { choose: 3 },
      { suppose: { at: "cell-1-2", number: 2 } },
    ]);
    expect(more).toMatchObject({ apart: true, supposed: { at: "cell-1-2", number: 2 } });
    expect(sums.play(of, more, { choose: 3 }, { version: 0, seed: "0" })).toMatchObject({
      state: { apart: true },
    });
  });

  test("is refused where the scene lets none be, and by any other value", () => {
    const whole = read(fork);
    expect(sums.play(whole, sums.start(whole), apart, { version: 0, seed: "0" })).toEqual({
      ok: false,
      reason: "op-not-in-scene",
    });
    expect(isApart(whole, sums.start(whole))).toBe(false);
    const wrong = { "take-apart": 1 } as unknown as Move;
    expect(sums.play(of, sums.start(of), wrong, { version: 0, seed: "0" })).toEqual({
      ok: false,
      reason: "not-a-move",
    });
  });

  test("is asked by a step alone, the fewest moves its key", () => {
    expect(sums.asks?.(of)).toEqual({ key: "fewest" });
    expect(at(ddd({ apart: true }, {}))).toEqual(["/goal/apart"]);
    expect(at(ddd({ apart: false }))).toEqual(["/goal/apart"]);
    expect(at(ddd({ apart: true, letter: "D" }))).not.toEqual([]);
  });
});

describe("the solver's steps of a product", () => {
  const steps = (input: unknown) =>
    solvingSteps(read(input))?.map(({ at, number, by, ring }) => [at, number, by, ring]);

  test("lay what the last digits tell first, then the other cells of a factor laid", () => {
    const seven = scene([null, null, null], [7], [2, 3, 5, 9], { number: 1 });
    expect(steps(seven)).toEqual([
      ["cell-1-1", 7, "result", ["cell-2-1", "cell-3-1"]],
      ["cell-1-2", 3, "result", ["factor-2", "result"]],
      ["cell-1-3", 3, "result", ["factor-2", "result"]],
    ]);
  });

  test("lay the result from both factors, once both are laid", () => {
    expect(steps(scene([1, 2], [1, 3], [null, null, null], { number: "result" }))).toEqual([
      ["cell-3-1", 6, "result", ["cell-1-1", "cell-2-1"]],
      ["cell-3-2", 5, "result", ["factor-1", "factor-2"]],
      ["cell-3-3", 1, "result", ["factor-1", "factor-2"]],
    ]);
    const mixed = scene([1, 2], ["?", 3], [1, "*", 6], { value: "cell-2-2" });
    expect(steps(mixed)?.map(([at, , , ring]) => [at, ring])).toEqual([
      ["cell-2-2", ["factor-1", "result"]],
      ["cell-3-2", ["factor-1", "factor-2"]],
    ]);
  });

  test('try the "?" where the last digits leave some, a letter laid at once in its cells', () => {
    expect(steps(fork)?.[0]).toEqual(["cell-2-1", 7, null, []]);
    expect(steps(ddd({ fill: true }))?.slice(0, 2)).toEqual([
      ["cell-1-1", 7, null, []],
      ["cell-2-1", 7, null, ["cell-1-1"]],
    ]);
    expect(answer(read(fork))).toEqual({
      numbers: { "cell-1-3": 3, "cell-1-2": 3, "cell-1-1": 7, "cell-2-1": 7 },
      asked: "cell-2-1",
    });
  });
});

describe("a product refused", () => {
  const free = ["*", "*", "*"] as const;
  test.each([
    ["one factor", { product: { factors: [[1]], result: [1] } }, ["/product/factors"]],
    ["a factor of four", scene([1, 2, 3, 4], [1], [1]), ["/product/factors/0"]],
    ["a result of five", scene([1], [1], [1, 2, 3, 4, 5]), ["/product/result"]],
    ["a 0 first", scene([0, 1], ["?"], [7]), ["/product/factors/0/0"]],
    ["two ?", scene(["?"], ["?"], [6]), ["/product/factors/1/0"]],
    ["seven hidden", scene(free, free, ["*", 0, 0, 0]), ["/product"]],
    ["one that does not hold", scene([2], [3], [7]), ["/product/result"]],
    ["the wrong smaller", scene([3], [2], [6], undefined, { smaller: 1 }), ["/product/smaller"]],
    ["a third factor", scene([3], ["?"], [6], undefined, { smaller: 3 }), ["/product/smaller"]],
    [
      "unlike digits apart",
      scene(["*"], ["?"], [6, 6, 5], undefined, { apart: true }),
      ["/product/apart"],
    ],
    [
      "a false apart",
      scene(["*"], ["?"], [6, 6, 6], undefined, { apart: false }),
      ["/product/apart"],
    ],
    ["a pool", { ...scene([3], ["?"], [6]), once: true }, ["/once"]],
    ["a card of ten", { ...scene([3], ["?"], [6]), box: [10] }, ["/box/0"]],
    ["a digit untold", scene(["*"], ["?"], [6], { value: "cell-2-1" }), ["/goal/value"]],
    ["none that fit", scene(["*"], ["?"], [1, 1], { value: "cell-2-1" }), ["/goal/value"]],
    ["a part filled", scene(["*"], [3], [6], { fill: "factor-1" }), ["/goal/fill"]],
  ])("for %s", (_, input, paths) => {
    expect(at(input)).toEqual(paths);
  });
});

describe("the bound", () => {
  test("a number's row holds what its cells may: letters alike alike, two letters two digits", () => {
    expect(numbersOf(["*", 5])).toEqual([15, 25, 35, 45, 55, 65, 75, 85, 95]);
    expect(numbersOf(["A", "A"])).toEqual([11, 22, 33, 44, 55, 66, 77, 88, 99]);
    expect(numbersOf(["A", "B", "C"])).toHaveLength(9 * 9 * 8);
    expect(numbersOf(["*"])).toEqual(digits);
  });

  test("no product tries more pairs than its two factors make, 810 000 with all hidden", () => {
    const all = numbersOf(["*", "*", "*"]);
    const most = numbersOf(["*", "*", "*", "*"]);
    expect(all.length * all.length).toBe(810_000);
    // The last digits pass over the pairs that end it in no digit of the result.
    expect(pairsOf(all, all, most).tried).toBeLessThanOrEqual(810_000);
    // The result shared by the shorter factor where fewer: one result, nine numbers.
    expect(pairsOf(all, numbersOf(["?"]), [2359])).toEqual({ pairs: [[337, 7, 2359]], tried: 10 });
    expect(pairsOf([0, 1], [0, 1, 2], [0])).toMatchObject({
      pairs: [
        [0, 0, 0],
        [0, 1, 0],
        [0, 2, 0],
        [1, 0, 0],
      ],
    });
  });

  test("every shape with six cells hidden, wherever they stand, is decided", {
    timeout: 60_000,
  }, () => {
    let decided = 0;
    let most = 0;
    // True products of every length, their hidden cells in every place.
    for (const [a, b] of [
      [3, 2],
      [7, 8],
      [12, 8],
      [24, 9],
      [13, 7],
      [32, 27],
      [48, 73],
      [337, 7],
      [111, 9],
      [123, 45],
      [101, 99],
    ] as const) {
      const all = [...`${a}${b}${a * b}`].map(Number);
      const [x, y] = [String(a).length, String(b).length];
      for (let mask = 1; mask < 1 << all.length; mask++) {
        const hidden = [...mask.toString(2)].filter((bit) => bit === "1").length;
        // Every mask of the most hidden, and a share of the rest.
        if (hidden > 6 || (hidden < 6 && mask % 7 !== 0)) continue;
        const row = all.map((digit, i): Holds => ((mask >> i) & 1 ? "*" : digit));
        const rows = [row.slice(0, x), row.slice(x, x + y), row.slice(x + y)] as const;
        const { tried } = pairsOf(...(rows.map(numbersOf) as [number[], number[], number[]]));
        most = Math.max(most, tried);
        const of = sums.read(scene(...rows, { fillings: true }));
        const errors = of.ok ? "" : JSON.stringify(of.errors);
        // Past the most fillings a goal counts it is refused for that, never for the work.
        expect(errors, JSON.stringify(rows)).not.toContain("limit of work");
        decided += 1;
      }
    }
    expect(decided).toBeGreaterThan(400);
    expect(most).toBeLessThanOrEqual(10_000);
  });

  test("the states of the widest are far within the limit", () => {
    // The graph leads to the "?" and to the result taken apart: the rest is the solver's steps.
    for (const [input, leads] of [
      [fork, true],
      [ddd({ apart: true }), true],
      [ddd({ letter: "D" }), true],
      [ddd({ fill: true }), false],
    ] as const) {
      const graph = stateGraph(sums, input, "0");
      if (!graph.ok) throw new Error(graph.undecided);
      expect(graph.graph.nodes.length).toBeLessThan(limit / 5);
      expect(graph.graph.work).toBeLessThan(workLimit / 5);
      expect(graph.graph.nodes.some((node) => node.goal)).toBe(leads);
    }
  });
});
