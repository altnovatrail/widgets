// A figure of thousands worked out by its rules as equations: a place told by a rule alone, by rules
// put together, by the ends of its range; the places two fillings differ at; and what no filling
// keeps, or none was found for.
import { describe, expect, test } from "vitest";
import { type Equation, narrowed, type Range, settle } from "./large.ts";

/** An equation of factors by their variables, named by its clue. */
const rule = (by: string, factors: readonly number[], total: number): Equation => ({
  by: [by],
  terms: factors.flatMap((factor, variable) => (factor === 0 ? [] : [{ variable, factor }])),
  total,
});
const within = (count: number, high = 10_000): Range[] =>
  Array.from({ length: count }, () => [0, high] as const);

describe("the ranges the rules leave", () => {
  test("close in from both sides, and none where a rule cannot hold", () => {
    expect(narrowed([rule("sum", [1, 1], 1700)], within(2, 1000))).toEqual([
      [700, 1000],
      [700, 1000],
    ]);
    expect(narrowed([rule("sum", [1, 1], 2001)], within(2, 1000))).toBeNull();
    expect(narrowed([rule("twice", [2], 801)], within(1))).toBeNull();
    expect(narrowed([rule("less", [1, -1], 9000)], within(2))).toEqual([
      [9000, 10_000],
      [0, 1000],
    ]);
  });
});

describe("what the rules tell", () => {
  test("is a rule's one open place first, then rules put together, each with its clues", () => {
    // The wall 2000 over 500, "?" and 700: the "?", then the bricks over it.
    const wall = [
      rule("left", [-1, 1, 0], 500),
      rule("right", [-1, 0, 1], 700),
      rule("top", [0, 1, 1], 2000),
    ];
    expect(settle(wall, within(3))).toEqual({
      end: "filled",
      told: [
        { variable: 0, value: 400, by: ["left", "right", "top"] },
        { variable: 1, value: 900, by: ["left"] },
        { variable: 2, value: 1100, by: ["right"] },
      ],
      apart: new Set(),
    });
    expect(settle([rule("a", [1, 1], 5000), rule("b", [1, 0], 1500)], within(2))).toMatchObject({
      told: [
        { variable: 0, value: 1500, by: ["b"] },
        { variable: 1, value: 3500, by: ["a"] },
      ],
    });
  });

  test("is a place the ends of its range pin", () => {
    const settled = settle([rule("sum", [1, 1], 20_000)], within(2));
    expect(settled).toMatchObject({
      end: "filled",
      told: [
        { variable: 0, value: 10_000, by: ["sum"] },
        { variable: 1, value: 10_000, by: ["sum"] },
      ],
    });
  });

  test("leaves a place open where two fillings differ, and tells the rest", () => {
    const rules = [rule("told", [1, 0, 0], 300), rule("open", [0, 1, 1], 4000)];
    expect(settle(rules, within(3))).toEqual({
      end: "filled",
      told: [{ variable: 0, value: 300, by: ["told"] }],
      apart: new Set([1, 2]),
    });
    // A place no rule holds may be any number.
    expect(settle([], within(1))).toMatchObject({ told: [], apart: new Set([0]) });
  });

  test("holds every place open of rules that hang together", () => {
    const rules = [rule("a", [1, 1, 1], 5000), rule("b", [1, -1, 0], 0)];
    expect(settle(rules, within(3))).toMatchObject({ apart: new Set([0, 1, 2]) });
    const middle = [rule("a", [1, 1, 0], 100), rule("b", [0, 1, 1], 100), rule("c", [1, 0, -1], 0)];
    expect(settle(middle, within(3))).toMatchObject({ told: [], apart: new Set([0, 1, 2]) });
  });

  test("finds a filling that no end of a range is part of", () => {
    // x and y between 1 and 9999 alone, as x + y = 10 000 with y = 4999 + 2z and z of 0 to 2500.
    const rules = [rule("sum", [1, 1, 0], 10_000), rule("odd", [0, 1, -2], 4999)];
    expect(settle(rules, within(3))).toMatchObject({ end: "filled", apart: new Set([0, 1, 2]) });
  });

  test("is none where the rules break one another or a number is no whole one", () => {
    expect(settle([rule("a", [1, 1], 5000), rule("b", [1, 1], 5001)], within(2)).end).toBe("none");
    expect(settle([rule("a", [2], 5001)], within(1)).end).toBe("none");
    expect(settle([rule("a", [1, 1], 30_000)], within(2)).end).toBe("none");
  });

  test("is left undecided where no filling is found and none is ruled out", () => {
    // Twice one place less twice another is even, though either range lets the odd total be.
    expect(settle([rule("even", [2, -2], 1001)], within(2)).end).toBe("undecided");
  });
});
