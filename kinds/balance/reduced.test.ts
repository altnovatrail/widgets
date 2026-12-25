// The equations of rows solved for each other: a variable by itself where the rows tell it, by as few
// others as they leave open where they do not; every solution kept; and an equation whose numbers
// grow past an exact sum left out.
import { describe, expect, test } from "vitest";
import type { Constraint } from "../../cores/constraints.ts";
import { reducedOf } from "./reduced.ts";

const equal = (factors: readonly number[], total: number): Constraint => ({
  kind: "linear",
  terms: factors.flatMap((factor, variable) => (factor === 0 ? [] : [{ variable, factor }])),
  relation: "equal",
  total,
});

const holds = (constraint: Constraint, values: readonly number[]): boolean => {
  if (constraint.kind !== "linear") throw new Error("no equation");
  const sum = constraint.terms.reduce((s, t) => s + t.factor * (values[t.variable] as number), 0);
  return sum === constraint.total;
};

describe("rows reduced", () => {
  test("tell each variable by itself where the rows do", () => {
    const pairs = [equal([1, 1, 0], 5000), equal([0, 1, 1], 6000), equal([1, 0, 1], 7000)];
    const told = reducedOf(pairs, 3);
    expect(told).toHaveLength(3);
    for (const constraint of told) {
      expect(constraint.kind === "linear" && constraint.terms).toHaveLength(1);
      expect(holds(constraint, [3000, 2000, 4000])).toBe(true);
    }
  });

  test("keep every solution where they leave some open, and drop a row that says nothing more", () => {
    const rows = [equal([2, 3, 0], 1100), equal([4, 6, 0], 2200), equal([0, 1, 1], 700)];
    const told = reducedOf(rows, 3);
    expect(told).toHaveLength(2);
    for (const values of [
      [100, 300, 400],
      [250, 200, 500],
    ]) {
      expect(told.every((constraint) => holds(constraint, values))).toBe(true);
    }
    expect(told.every((constraint) => holds(constraint, [100, 200, 500]))).toBe(false);
  });

  test("take equations alone, and none from constraints that hold none", () => {
    const less: Constraint = { ...equal([1, 1], 9), relation: "less" } as Constraint;
    expect(reducedOf([less], 2)).toEqual([]);
    expect(reducedOf([less, equal([1, 0], 4)], 2)).toEqual([equal([1, 0], 4)]);
  });

  test("leave out an equation whose numbers no exact sum holds", () => {
    const [p, q] = [99_991, 99_989];
    // Taking the first variable out makes a factor of about ten thousand millions in
    // the second, which the first has none of.
    const rows = [equal([p, 1, 3], 7), equal([7, 2, q], 9), equal([0, 0, 0, 1], 5)];
    expect(reducedOf(rows, 4)).toEqual([
      equal([2 * p - 7, 0, 6 - q, 0], 5),
      equal([0, 0, 0, 1], 5),
    ]);
  });
});
