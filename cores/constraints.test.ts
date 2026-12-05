import { describe, expect, test } from "vitest";
import {
  type Constraint,
  type Problem,
  type Solution,
  type Solved,
  shared,
  solve,
} from "./constraints.ts";

const LIMIT = 1_000_000;

const places = (count: number, size: number): number[][] =>
  Array.from({ length: count }, () => Array.from({ length: size }, (_, index) => index + 1));

const found = (result: Solved): Exclude<Solved, { undecided: "limit" }> => {
  if ("undecided" in result) throw new Error("the problem passed the limit");
  return result;
};

// A square of whole numbers from 1 to size, each row and each column holding each once; its cells
// by rows from the top left, given as [row, column, value] counted from 1.
const square = (size: number, given: readonly (readonly [number, number, number])[]): Problem => {
  const cell = (row: number, column: number): number => (row - 1) * size + column - 1;
  const lines: Constraint[] = [];
  for (let line = 1; line <= size; line += 1) {
    const across = Array.from({ length: size }, (_, index) => cell(line, index + 1));
    const down = Array.from({ length: size }, (_, index) => cell(index + 1, line));
    lines.push({ kind: "distinct", variables: across }, { kind: "distinct", variables: down });
  }
  return {
    domains: places(size * size, size),
    constraints: [
      ...given.map(
        ([row, column, value]): Constraint => ({
          kind: "in",
          variable: cell(row, column),
          values: [value],
        }),
      ),
      ...lines,
    ],
  };
};

describe("the scenes of the course's tasks", () => {
  test("ordering-ages-third-oldest: Ike is third, the oldest first", () => {
    const [zak, ren, ike, uma] = [0, 1, 2, 3];
    const result = found(
      solve(
        {
          domains: places(4, 4),
          constraints: [
            { kind: "distinct", variables: [zak, ren, ike, uma] },
            { kind: "less", a: zak, b: ren },
            { kind: "less", a: ren, b: ike },
            { kind: "less", a: ike, b: uma },
            { kind: "less", a: zak, b: ike },
          ],
        },
        LIMIT,
        true,
      ),
    );
    expect(result.outcome).toBe("one");
    expect(shared(result.solutions, (s) => s.indexOf(3))).toBe(ike);
  });

  test("ordering-youngest-open: Raj and Ben may each be the youngest", () => {
    const [mia, raj, ben, ola] = [0, 1, 2, 3];
    const result = found(
      solve(
        {
          domains: places(4, 4),
          constraints: [
            { kind: "distinct", variables: [mia, raj, ben, ola] },
            { kind: "less", a: mia, b: raj },
            { kind: "less", a: mia, b: ben },
            { kind: "less", a: ola, b: mia },
          ],
        },
        LIMIT,
        true,
      ),
    );
    expect(result.outcome).toBe("many");
    expect(result.solutions).toEqual([
      [2, 3, 4, 1],
      [2, 4, 3, 1],
    ]);
    expect(shared(result.solutions, (s) => s.indexOf(4))).toBeUndefined();
    expect(shared(result.solutions, (s) => s[mia] as number)).toBe(2);
  });

  const houses: Constraint[] = [
    { kind: "distinct", variables: [0, 1, 2, 3] },
    { kind: "in", variable: 1, values: [4] },
    { kind: "adjacent", a: 2, b: 1 },
    { kind: "apart", a: 0, b: 2 },
  ];

  test("who-has-what-four-houses: Lou is in the second house", () => {
    const lou = 3;
    const result = found(solve({ domains: places(4, 4), constraints: houses }, LIMIT, true));
    expect(result.outcome).toBe("one");
    expect(result.solutions).toEqual([[1, 4, 3, 2]]);
    expect(shared(result.solutions, (s) => s[lou] as number)).toBe(2);
  });

  test("a scene whose clues disagree has no solution", () => {
    const result = found(
      solve(
        {
          domains: places(4, 4),
          constraints: [...houses, { kind: "in", variable: 3, values: [1] }],
        },
        LIMIT,
      ),
    );
    expect(result).toMatchObject({ solutions: [], outcome: "none" });
    expect(shared(result.solutions, (s) => s[0] as number)).toBeUndefined();
  });

  test("who-has-what-tents-tariq-second: Tariq is second, which only a try finds", () => {
    const [asha, tariq, wren, nils] = [0, 1, 2, 3];
    const result = found(
      solve(
        {
          domains: places(4, 4),
          constraints: [
            { kind: "distinct", variables: [asha, tariq, wren, nils] },
            { kind: "in", variable: wren, values: [1] },
            { kind: "apart", a: asha, b: wren },
            { kind: "apart", a: tariq, b: asha },
          ],
        },
        LIMIT,
        true,
      ),
    );
    expect(result.solutions).toEqual([[4, 2, 1, 3]]);
    expect(shared(result.solutions, (s) => s.indexOf(2))).toBe(tariq);
  });

  test("who-has-what-treats-undecided: Rafe and Cleo may each have the cupcake", () => {
    // Jada, Rafe and Cleo; 1 the cupcake, 2 the doughnut, 3 the lollipop.
    const result = found(
      solve(
        {
          domains: places(3, 3),
          constraints: [
            { kind: "distinct", variables: [0, 1, 2] },
            { kind: "out", variable: 1, values: [2] },
            { kind: "out", variable: 2, values: [2] },
          ],
        },
        LIMIT,
        true,
      ),
    );
    expect(result.outcome).toBe("many");
    expect(shared(result.solutions, (s) => s.indexOf(1))).toBeUndefined();
    expect(shared(result.solutions, (s) => s.indexOf(2))).toBe(0);
  });

  test("rows-and-columns-digits-four-corner: 2 goes under the question mark", () => {
    const problem = square(4, [
      [1, 1, 1],
      [1, 3, 3],
      [2, 2, 4],
      [2, 3, 1],
      [3, 3, 2],
      [4, 4, 3],
    ]);
    const result = found(solve(problem, LIMIT, true));
    expect(result.outcome).toBe("one");
    expect(result.solutions).toEqual([[1, 2, 3, 4, 3, 4, 1, 2, 4, 3, 2, 1, 2, 1, 4, 3]]);
    expect(shared(result.solutions, (s) => s[12] as number)).toBe(2);
  });

  test("rows-and-columns-frame-of-six-four: 2 is under the question mark", () => {
    const problem = square(4, [
      [1, 2, 4],
      [1, 4, 3],
      [3, 3, 1],
      [4, 1, 2],
    ]);
    const framed: Problem = {
      domains: problem.domains,
      constraints: [...problem.constraints, { kind: "sum", variables: [5, 6], total: 6 }],
    };
    const result = found(solve(framed, LIMIT, true));
    expect(shared(result.solutions, (s) => s[5] as number)).toBe(2);
    expect(result.solutions).toContainEqual([1, 4, 2, 3, 3, 2, 4, 1, 4, 3, 1, 2, 2, 1, 3, 4]);
    // Without its frame the square leaves the question mark open.
    expect(
      shared(found(solve(problem, LIMIT, true)).solutions, (s) => s[5] as number),
    ).toBeUndefined();
  });

  test("two runs give the same solutions in the same order", () => {
    const problem = square(4, [[1, 1, 1]]);
    const first = found(solve(problem, LIMIT, true));
    expect(first.solutions.length).toBeGreaterThan(2);
    expect(found(solve(problem, LIMIT, true))).toEqual(first);
  });
});

describe("solve", () => {
  const pair: Problem = {
    domains: [
      [1, 2],
      [1, 2],
    ],
    constraints: [{ kind: "distinct", variables: [1, 0] }],
  };

  test("tries the variables in order, each one's values ascending, counting its work", () => {
    // Each value tried costs one, and its check the two variables the constraint names.
    expect(solve(pair, LIMIT)).toEqual({
      solutions: [
        [1, 2],
        [2, 1],
      ],
      outcome: "many",
      work: 11,
    });
  });

  test("is undecided past the limit of work, and decides at it", () => {
    expect(solve(pair, 10)).toEqual({ undecided: "limit", work: 11 });
    expect(solve(pair, 11)).toMatchObject({ outcome: "many", work: 11 });
    expect(solve(pair, 0)).toEqual({ undecided: "limit", work: 1 });
  });

  test("stops at the second solution unless asked for all", () => {
    const free: Problem = { domains: places(3, 3), constraints: [] };
    expect(found(solve(free, LIMIT)).solutions).toEqual([
      [1, 1, 1],
      [1, 1, 2],
    ]);
    expect(found(solve(free, LIMIT, true)).solutions).toHaveLength(27);
  });

  test("gives one solution of a problem with no variable, and none where a domain is empty", () => {
    expect(solve({ domains: [], constraints: [] }, LIMIT)).toEqual({
      solutions: [[]],
      outcome: "one",
      work: 0,
    });
    expect(solve({ domains: [[1], []], constraints: [] }, LIMIT)).toMatchObject({
      solutions: [],
      outcome: "none",
    });
  });

  test("keeps each pair of variables by its order, whichever comes first", () => {
    const all = (constraint: Constraint): readonly Solution[] =>
      found(solve({ domains: places(2, 3), constraints: [constraint] }, LIMIT, true)).solutions;
    expect(all({ kind: "less", a: 1, b: 0 })).toEqual([
      [2, 1],
      [3, 1],
      [3, 2],
    ]);
    expect(all({ kind: "next", a: 1, b: 0 })).toEqual([
      [2, 1],
      [3, 2],
    ]);
    expect(all({ kind: "adjacent", a: 0, b: 1 })).toEqual([
      [1, 2],
      [2, 1],
      [2, 3],
      [3, 2],
    ]);
    expect(all({ kind: "apart", a: 0, b: 1 })).toEqual([
      [1, 1],
      [1, 3],
      [2, 2],
      [3, 1],
      [3, 3],
    ]);
  });

  test("keeps a value in or out of a set", () => {
    const all = (constraint: Constraint): readonly Solution[] =>
      found(solve({ domains: [[1, 2, 3, 4]], constraints: [constraint] }, LIMIT, true)).solutions;
    expect(all({ kind: "in", variable: 0, values: [4, 2, 9] })).toEqual([[2], [4]]);
    expect(all({ kind: "out", variable: 0, values: [4, 2, 9] })).toEqual([[1], [3]]);
  });

  test("refuses a sum while it is partial, by what the free variables can still add", () => {
    const problem: Problem = {
      domains: [
        [1, 2, 3],
        [-1, 0, 4],
        [1, 2],
      ],
      constraints: [{ kind: "sum", variables: [2, 0, 1], total: 8 }],
    };
    const result = found(solve(problem, LIMIT, true));
    expect(result.solutions).toEqual([
      [2, 4, 2],
      [3, 4, 1],
    ]);
    // Without the partial check every one of the 27 assignments would be tried in full: the first
    // value of the first variable already leaves at most 1 + 4 + 2 = 7.
    const unpruned = 3 * (1 + 3) + 9 * (1 + 3) + 27 * (1 + 3);
    expect(result.work).toBeLessThan(unpruned);
  });

  test("refuses a problem that is no problem, the kind's fault", () => {
    const refused =
      (problem: Problem): (() => Solved) =>
      () =>
        solve(problem, LIMIT);
    expect(refused({ domains: [[2, 1]], constraints: [] })).toThrow(RangeError);
    expect(refused({ domains: [[1, 1]], constraints: [] })).toThrow(RangeError);
    expect(refused({ domains: [[0.5]], constraints: [] })).toThrow(RangeError);
    expect(
      refused({ domains: [[1]], constraints: [{ kind: "in", variable: 1, values: [1] }] }),
    ).toThrow("no variable 1");
    expect(refused({ domains: [[1]], constraints: [{ kind: "less", a: 0, b: 0 }] })).toThrow(
      "twice",
    );
    expect(
      refused({ domains: [[1]], constraints: [{ kind: "distinct", variables: [0, -1] }] }),
    ).toThrow("no variable -1");
    expect(
      refused({ domains: [[1]], constraints: [{ kind: "sum", variables: [0], total: 0.5 }] }),
    ).toThrow("safe integers");
    const huge = Number.MAX_SAFE_INTEGER;
    expect(
      refused({
        domains: [[huge], [huge]],
        constraints: [{ kind: "sum", variables: [0, 1], total: 0 }],
      }),
    ).toThrow("safe integers");
    expect(
      refused({ domains: [[1]], constraints: [{ kind: "sum", variables: [], total: 5 }] }),
    ).toThrow("a sum has variables");
    expect(
      refused({ domains: [[1]], constraints: [{ kind: "in", variable: 0, values: [Number.NaN] }] }),
    ).toThrow("safe integers");
    expect(() => solve({ domains: [], constraints: [] }, Number.NaN)).toThrow("limit of work");
    expect(() => solve({ domains: [], constraints: [] }, -1)).toThrow("limit of work");
  });
});

describe("shared", () => {
  test("gives the one value read on every solution", () => {
    const solutions = [
      [1, 2],
      [1, 3],
    ];
    expect(shared(solutions, (s) => s[0] as number)).toBe(1);
    expect(shared(solutions, (s) => s[1] as number)).toBeUndefined();
    expect(shared([], (s) => s[0] as number)).toBeUndefined();
  });

  test("reads nobody holding a value as -1, which may differ or agree", () => {
    // Four on five places: the fifth is someone's on some solutions, nobody's on others.
    const four = found(
      solve(
        { domains: places(4, 5), constraints: [{ kind: "distinct", variables: [0, 1, 2, 3] }] },
        LIMIT,
        true,
      ),
    );
    expect(shared(four.solutions, (s) => s.indexOf(5))).toBeUndefined();
    const short: Problem = {
      domains: places(2, 3),
      constraints: [
        { kind: "out", variable: 0, values: [3] },
        { kind: "out", variable: 1, values: [3] },
      ],
    };
    expect(shared(found(solve(short, LIMIT, true)).solutions, (s) => s.indexOf(3))).toBe(-1);
  });
});
