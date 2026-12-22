import { describe, expect, test } from "vitest";
import {
  type Constraint,
  type Derived,
  derive,
  force,
  matches,
  type Problem,
  type Solution,
  type Solved,
  type Step,
  shared,
  solve,
  type Told,
  tell,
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

// The scenes of the course's tasks, each name a place counted from 1.

// Zak, Ren, Ike and Uma by age, the oldest first.
const thirdOldest: Problem = {
  domains: places(4, 4),
  constraints: [
    { kind: "distinct", variables: [0, 1, 2, 3] },
    { kind: "less", a: 0, b: 1 },
    { kind: "less", a: 1, b: 2 },
    { kind: "less", a: 2, b: 3 },
    { kind: "less", a: 0, b: 2 },
  ],
};

// Mia, Raj, Ben and Ola by age, the oldest first.
const youngestOpen: Problem = {
  domains: places(4, 4),
  constraints: [
    { kind: "distinct", variables: [0, 1, 2, 3] },
    { kind: "less", a: 0, b: 1 },
    { kind: "less", a: 0, b: 2 },
    { kind: "less", a: 3, b: 0 },
  ],
};

// Four in four houses, Lou the fourth name.
const houses: Problem = {
  domains: places(4, 4),
  constraints: [
    { kind: "distinct", variables: [0, 1, 2, 3] },
    { kind: "in", variable: 1, values: [4] },
    { kind: "adjacent", a: 2, b: 1 },
    { kind: "apart", a: 0, b: 2 },
  ],
};

// The houses with a clue more, that Lou is in the first: no solution.
const disagree: Problem = {
  domains: houses.domains,
  constraints: [...houses.constraints, { kind: "in", variable: 3, values: [1] }],
};

const [asha, tariq, wren, nils] = [0, 1, 2, 3];

// Asha, Tariq, Wren and Nils in four tents: Wren is at the left end, Asha is not next to Wren,
// Tariq is not next to Asha.
const tents: Problem = {
  domains: places(4, 4),
  constraints: [
    { kind: "distinct", variables: [asha, tariq, wren, nils] },
    { kind: "in", variable: wren, values: [1] },
    { kind: "apart", a: asha, b: wren },
    { kind: "apart", a: tariq, b: asha },
  ],
};

// Ike, Fay, Dan and Noa queue for the ship, Noa last: Ike stands behind Fay.
const [ike, fay, dan] = [0, 1, 2];
const shipQueue: Problem = {
  domains: places(4, 4),
  constraints: [
    { kind: "distinct", variables: [0, 1, 2, 3] },
    { kind: "in", variable: 3, values: [4] },
    { kind: "less", a: fay, b: ike },
  ],
};

// Jada, Rafe and Cleo; 1 the cupcake, 2 the doughnut, 3 the lollipop.
const treats: Problem = {
  domains: places(3, 3),
  constraints: [
    { kind: "distinct", variables: [0, 1, 2] },
    { kind: "out", variable: 1, values: [2] },
    { kind: "out", variable: 2, values: [2] },
  ],
};

const digits = square(4, [
  [1, 1, 1],
  [1, 3, 3],
  [2, 2, 4],
  [2, 3, 1],
  [3, 3, 2],
  [4, 4, 3],
]);

const unframed = square(4, [
  [1, 2, 4],
  [1, 4, 3],
  [3, 3, 1],
  [4, 1, 2],
]);
const framed: Problem = {
  domains: unframed.domains,
  constraints: [...unframed.constraints, { kind: "sum", variables: [5, 6], total: 6 }],
};

describe("the scenes of the course's tasks", () => {
  test("ordering-ages-third-oldest: Ike is third, the oldest first", () => {
    const result = found(solve(thirdOldest, LIMIT, true));
    expect(result.outcome).toBe("one");
    expect(shared(result.solutions, (s) => s.indexOf(3))).toBe(2);
  });

  test("ordering-youngest-open: Raj and Ben may each be the youngest", () => {
    const result = found(solve(youngestOpen, LIMIT, true));
    expect(result.outcome).toBe("many");
    expect(result.solutions).toEqual([
      [2, 3, 4, 1],
      [2, 4, 3, 1],
    ]);
    expect(shared(result.solutions, (s) => s.indexOf(4))).toBeUndefined();
    expect(shared(result.solutions, (s) => s[0] as number)).toBe(2);
  });

  test("who-has-what-four-houses: Lou is in the second house", () => {
    const result = found(solve(houses, LIMIT, true));
    expect(result.outcome).toBe("one");
    expect(result.solutions).toEqual([[1, 4, 3, 2]]);
    expect(shared(result.solutions, (s) => s[3] as number)).toBe(2);
  });

  test("a scene whose clues disagree has no solution", () => {
    const result = found(solve(disagree, LIMIT));
    expect(result).toMatchObject({ solutions: [], outcome: "none" });
    expect(shared(result.solutions, (s) => s[0] as number)).toBeUndefined();
  });

  test("who-has-what-tents-tariq-second: Tariq is second, which only a try finds", () => {
    const result = found(solve(tents, LIMIT, true));
    expect(result.solutions).toEqual([[4, 2, 1, 3]]);
    expect(shared(result.solutions, (s) => s.indexOf(2))).toBe(tariq);
  });

  test("who-has-what-treats-undecided: Rafe and Cleo may each have the cupcake", () => {
    const result = found(solve(treats, LIMIT, true));
    expect(result.outcome).toBe("many");
    expect(shared(result.solutions, (s) => s.indexOf(1))).toBeUndefined();
    expect(shared(result.solutions, (s) => s.indexOf(2))).toBe(0);
  });

  test("rows-and-columns-digits-four-corner: 2 goes under the question mark", () => {
    const result = found(solve(digits, LIMIT, true));
    expect(result.outcome).toBe("one");
    expect(result.solutions).toEqual([[1, 2, 3, 4, 3, 4, 1, 2, 4, 3, 2, 1, 2, 1, 4, 3]]);
    expect(shared(result.solutions, (s) => s[12] as number)).toBe(2);
  });

  test("rows-and-columns-frame-of-six-four: 2 is under the question mark", () => {
    const result = found(solve(framed, LIMIT, true));
    expect(shared(result.solutions, (s) => s[5] as number)).toBe(2);
    expect(result.solutions).toContainEqual([1, 4, 2, 3, 3, 2, 4, 1, 4, 3, 1, 2, 2, 1, 3, 4]);
    // Without its frame the square leaves the question mark open.
    expect(
      shared(found(solve(unframed, LIMIT, true)).solutions, (s) => s[5] as number),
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

  test("stands a value so many places on round a ring, past its last place the first", () => {
    const all = (by: readonly number[], places = 4): readonly Solution[] =>
      found(
        solve(
          {
            domains: [
              [1, 2, 3, 4],
              [1, 2, 3, 4],
            ],
            constraints: [{ kind: "around", a: 0, b: 1, places, by }],
          },
          LIMIT,
          true,
        ),
      ).solutions;
    expect(all([1])).toEqual([
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 1],
    ]);
    // Half the ring on is half the ring back, so the two read either way round.
    expect(all([2])).toEqual([
      [1, 3],
      [2, 4],
      [3, 1],
      [4, 2],
    ]);
    expect(all([1, 3])).toHaveLength(8);
    expect(all([])).toEqual([]);
    expect(() => all([1], 0)).toThrow("a ring's places are a whole number from 1");
    expect(() => all([4])).toThrow("the counts of around are places of its ring");
    expect(() => all([-1])).toThrow("the counts of around are places of its ring");
  });

  test("takes values off a ring's neighbours from either of the two, as a child does", () => {
    const derived = derive(
      {
        domains: [[2], [1, 2, 3, 4], [1, 3]],
        constraints: [
          { kind: "around", a: 0, b: 1, places: 4, by: [2] },
          { kind: "around", a: 2, b: 1, places: 4, by: [3] },
        ],
      },
      LIMIT,
    );
    if ("undecided" in derived) throw new Error("the problem passed the limit");
    expect(derived.steps.map(({ variable, lost }) => [variable, lost])).toEqual([
      [1, [1, 2, 3]],
      [2, [3]],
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

  test("keeps a sum with factors equal to its total or under it, by what the free terms can add", () => {
    // Two eggs and a cake on the left pan, a pie on the right, which is lower: 2e + c - p < 0.
    const tipped: Problem = {
      domains: places(3, 3),
      constraints: [
        {
          kind: "linear",
          terms: [
            { variable: 0, factor: 2 },
            { variable: 1, factor: 1 },
            { variable: 2, factor: -1 },
          ],
          relation: "less",
          total: 0,
        },
      ],
    };
    expect(found(solve(tipped, LIMIT, true)).solutions).toEqual([]);
    const wider = { ...tipped, domains: places(3, 4) };
    expect(found(solve(wider, LIMIT, true)).solutions).toEqual([[1, 1, 4]]);
    // A boot as heavy as a hat and a scarf together: b - h - s = 0.
    const level: Problem = {
      domains: places(3, 3),
      constraints: [
        {
          kind: "linear",
          terms: [
            { variable: 2, factor: -1 },
            { variable: 0, factor: 1 },
            { variable: 1, factor: -1 },
          ],
          relation: "equal",
          total: 0,
        },
      ],
    };
    const result = found(solve(level, LIMIT, true));
    expect(result.solutions).toEqual([
      [2, 1, 1],
      [3, 1, 2],
      [3, 2, 1],
    ]);
    // The first value of the first variable, 1, already leaves the rest at most 1 - 1 - 1 < 0.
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
    const linear = (
      terms: readonly { variable: number; factor: number }[],
      total = 0,
      relation: "equal" | "less" = "equal",
    ): Problem => ({
      domains: [[1], [1]],
      constraints: [{ kind: "linear", terms, relation, total }],
    });
    expect(refused(linear([]))).toThrow("a linear constraint has variables");
    expect(refused(linear([{ variable: 0, factor: 0 }]))).toThrow("other than 0");
    expect(refused(linear([{ variable: 0, factor: 1.5 }]))).toThrow("other than 0");
    expect(refused(linear([{ variable: 0, factor: 1 }], 0, "more" as unknown as "less"))).toThrow(
      "relation is equal or less",
    );
    expect(
      refused(
        linear([
          { variable: 0, factor: 1 },
          { variable: 0, factor: -1 },
        ]),
      ),
    ).toThrow("twice");
    expect(refused(linear([{ variable: 2, factor: 1 }]))).toThrow("no variable 2");
    expect(refused(linear([{ variable: 0, factor: 1 }], 0.5))).toThrow("safe integers");
    // Each is safe, and the total less what the term adds would not be.
    expect(refused(linear([{ variable: 0, factor: 2 ** 52 }], -(huge - 1)))).toThrow(
      "safe integers",
    );
    expect(
      refused({
        domains: [[2 ** 52]],
        constraints: [{ kind: "sum", variables: [0], total: -(huge - 1) }],
      }),
    ).toThrow("safe integers");
    expect(
      refused(
        linear([
          { variable: 0, factor: huge },
          { variable: 1, factor: huge },
        ]),
      ),
    ).toThrow("safe integers");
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

// A step in short: the variable, its values left and the constraints that leave them, or the value
// tried and refused with its own steps.
const line = (step: Step): string =>
  "tried" in step
    ? `${step.variable}:${step.left.join("|")} tried ${step.lost[0]} [${step.tried.map(line).join("; ")}]`
    : `${step.variable}:${step.left.join("|") || "-"} by ${step.by.join(",")}`;

// The domains the steps leave, each step held to the domains before it: what it loses and leaves
// is its variable's values, its constraints named in order, and a try's own steps, from the value
// supposed, end in a variable with no value left.
const replay = (domains: readonly (readonly number[])[], steps: readonly Step[]): number[][] => {
  const now = domains.map((domain) => [...domain]);
  for (const step of steps) {
    const before = now[step.variable] as number[];
    expect([...step.lost, ...step.left].sort((x, y) => x - y)).toEqual(before);
    expect(step.lost.length).toBeGreaterThan(0);
    if ("tried" in step) {
      const supposed = now.map((values, at) => (at === step.variable ? [step.lost[0]] : values));
      expect(replay(supposed, step.tried).some((values) => values.length === 0)).toBe(true);
      expect(step.tried.at(-1)?.left).toEqual([]);
    } else {
      expect(step.by.length).toBeGreaterThan(0);
      expect([...step.by].sort((x, y) => x - y)).toEqual(step.by);
    }
    now[step.variable] = [...step.left];
  }
  return now;
};

const told = (result: Told): Extract<Told, { outcome: string }> => {
  if ("undecided" in result) throw new Error("the problem passed the limit");
  return result;
};

const derived = (result: Derived): Extract<Derived, { end: string }> => {
  if ("undecided" in result) throw new Error("the problem passed the limit");
  return result;
};

describe("derive and tell", () => {
  test("who-has-what-tents-tariq-second: Wren in 1, Asha in 3 or 4, 3 tried and refused, Tariq in 2", () => {
    const result = told(tell(tents, { holder: 2 }, LIMIT));
    expect(result).toMatchObject({ outcome: "told", value: tariq });
    if (result.outcome !== "told") return;
    expect(result.steps.map(line)).toEqual([
      // Wren is at the left end.
      `${wren}:1 by 1`,
      // Wren is in tent 1, and Asha is not next to her: Asha is in tent 3 or 4.
      `${asha}:3|4 by 0,2`,
      `${tariq}:2|3|4 by 0`,
      `${nils}:2|3|4 by 0`,
      // In tent 3, Tariq would have no tent left: neither 3 nor one next to Asha.
      `${asha}:4 tried 3 [${tariq}:- by 0,3]`,
      // Tariq is not next to Asha in tent 4: he is in tent 2.
      `${tariq}:2 by 0,3`,
      `${nils}:3 by 0`,
    ]);
    expect(replay(tents.domains, result.steps)).toEqual([[4], [2], [1], [3]]);
  });

  test("ordering-ship-queue-undecided: Fay, Ike, Dan and Dan, Fay, Ike both fit", () => {
    const result = told(tell(shipQueue, { holder: 1 }, LIMIT));
    expect(result).toMatchObject({ outcome: "untold" });
    if (result.outcome !== "untold") return;
    const queue = (solution: Solution): number[] =>
      [ike, fay, dan].sort((x, y) => (solution[x] as number) - (solution[y] as number));
    expect(result.solutions.map(queue)).toEqual([
      [fay, ike, dan],
      [dan, fay, ike],
    ]);
  });

  test("the chains of the course's scenes, each to its key", () => {
    const chains: readonly [Problem, Parameters<typeof tell>[1], number, readonly string[]][] = [
      // Ike is third oldest.
      [
        thirdOldest,
        { holder: 3 },
        2,
        [
          "0:1|2|3 by 1",
          "1:2|3 by 1,2",
          "0:1|2 by 1",
          "2:3 by 2,3",
          "0:1 by 0",
          "1:2 by 0",
          "3:4 by 0",
        ],
      ],
      // Lou is in the second house.
      [
        houses,
        { variable: 3 },
        2,
        ["1:4 by 1", "0:1|2|3 by 0", "2:3 by 0,2", "0:1 by 0,3", "3:2 by 0"],
      ],
      // Mia is second oldest, though who is youngest is left open.
      [
        youngestOpen,
        { variable: 0 },
        2,
        ["0:2|3 by 1,3", "1:3|4 by 1", "2:3|4 by 2", "0:2 by 0", "3:1 by 0"],
      ],
      // Jada picks the doughnut.
      [treats, { holder: 2 }, 0, ["1:1|3 by 1", "2:1|3 by 2", "0:2 by 0"]],
    ];
    for (const [problem, question, value, chain] of chains) {
      const result = told(tell(problem, question, LIMIT));
      expect(result).toMatchObject({ outcome: "told", value });
      if (result.outcome !== "told") continue;
      expect(result.steps.map(line)).toEqual(chain);
      replay(problem.domains, result.steps);
    }
  });

  test("a square is derived to its one solution, a frame's sum among its clues", () => {
    for (const [problem, cell, solution] of [
      [digits, 12, [1, 2, 3, 4, 3, 4, 1, 2, 4, 3, 2, 1, 2, 1, 4, 3]],
      [framed, 5, [1, 4, 2, 3, 3, 2, 4, 1, 4, 3, 1, 2, 2, 1, 3, 4]],
    ] as const) {
      const result = told(tell(problem, { variable: cell }, LIMIT));
      expect(result).toMatchObject({ outcome: "told", value: 2 });
      if (result.outcome !== "told") continue;
      expect(replay(problem.domains, result.steps)).toEqual(solution.map((value) => [value]));
      expect(derived(derive(problem, LIMIT))).toMatchObject({ end: "solved", steps: result.steps });
    }
  });

  test("a scene whose clues disagree is derived to a variable with no value left", () => {
    const result = told(tell(disagree, { variable: 3 }, LIMIT));
    expect(result).toMatchObject({ outcome: "none" });
    if (result.outcome !== "none") return;
    expect(result.steps.map(line).at(-1)).toBe("3:- by 0,4");
    replay(disagree.domains, result.steps);
    expect(derived(derive(disagree, LIMIT))).toMatchObject({ end: "contradiction" });
  });

  test("two solutions that differ on the answer, the first of the search first", () => {
    // The first two solutions differ on the youngest.
    expect(tell(youngestOpen, { holder: 4 }, LIMIT)).toMatchObject({
      outcome: "untold",
      solutions: [
        [2, 3, 4, 1],
        [2, 4, 3, 1],
      ],
    });
    // The first two agree, so a search with the first answer kept out finds the other.
    for (const [problem, question] of [
      [unframed, { variable: 5 }],
      [treats, { holder: 1 }],
    ] as const) {
      const result = told(tell(problem, question, LIMIT));
      expect(result.outcome).toBe("untold");
      if (result.outcome !== "untold") continue;
      const [first, other] = result.solutions;
      expect(found(solve(problem, LIMIT)).solutions[0]).toEqual(first);
      expect(
        found(solve({ domains: other.map((v) => [v]), constraints: problem.constraints }, LIMIT))
          .outcome,
      ).toBe("one");
    }
  });

  test("nobody holding a value is an answer, told or not", () => {
    // Two on three places, neither on the third: nobody is there on every solution.
    const nobody: Problem = {
      domains: places(2, 3),
      constraints: [
        { kind: "out", variable: 0, values: [3] },
        { kind: "out", variable: 1, values: [3] },
      ],
    };
    expect(tell(nobody, { holder: 3 }, LIMIT)).toMatchObject({ outcome: "told", value: -1 });
    // Only the second may be on the third, on a solution after the first two.
    const second: Problem = {
      domains: places(2, 3),
      constraints: [{ kind: "out", variable: 0, values: [3] }],
    };
    expect(tell(second, { holder: 3 }, LIMIT)).toMatchObject({
      outcome: "untold",
      solutions: [
        [1, 1],
        [1, 3],
      ],
    });
  });

  test("a holder is the first variable that holds the value, so one before it answers apart", () => {
    // The second is always on the third place, and the first is too on the last solution.
    const both: Problem = {
      domains: places(2, 3),
      constraints: [{ kind: "in", variable: 1, values: [3] }],
    };
    expect(tell(both, { holder: 3 }, LIMIT)).toMatchObject({
      outcome: "untold",
      solutions: [
        [1, 3],
        [3, 3],
      ],
    });
    // Where none before it can, the holder kept from the value finds none either: told.
    const alone: Problem = {
      domains: both.domains,
      constraints: [...both.constraints, { kind: "out", variable: 0, values: [3] }],
    };
    expect(tell(alone, { holder: 3 }, LIMIT)).toMatchObject({ outcome: "told", value: 1 });
  });

  test("ends where every value left is some solution's, and where there is nothing to derive", () => {
    expect(derive(youngestOpen, LIMIT)).toMatchObject({
      end: "open",
      domains: [[2], [3, 4], [3, 4], [1]],
    });
    expect(derive({ domains: [], constraints: [] }, LIMIT)).toEqual({
      steps: [],
      end: "solved",
      domains: [],
      work: 0,
    });
    expect(derive({ domains: [[1], []], constraints: [] }, LIMIT)).toMatchObject({
      steps: [],
      end: "contradiction",
    });
  });

  test("counts its work the same on every run, undecided past the limit at any point", () => {
    const whole = told(tell(tents, { holder: 2 }, LIMIT));
    expect(told(tell(tents, { holder: 2 }, LIMIT))).toEqual(whole);
    for (let limit = 0; limit < whole.work; limit += 1) {
      const passed = tell(tents, { holder: 2 }, limit);
      expect(passed).toMatchObject({ undecided: "limit" });
      expect(passed.work).toBeGreaterThan(limit);
    }
    expect(tell(tents, { holder: 2 }, whole.work)).toEqual(whole);
    const all = derived(derive(tents, LIMIT));
    expect(derive(tents, all.work - 1)).toMatchObject({ undecided: "limit" });
    expect(derive(tents, all.work)).toEqual(all);
  });

  test("derives by sums with factors, equal or under their total", () => {
    // The pear is heavier than an apple and a banana together, and the apple as heavy as two
    // cherries: p - a - b > 0, a - 2c = 0, weights 1 to 4.
    const pans: Problem = {
      domains: places(4, 4),
      constraints: [
        {
          kind: "linear",
          terms: [
            { variable: 1, factor: 1 },
            { variable: 2, factor: 1 },
            { variable: 0, factor: -1 },
          ],
          relation: "less",
          total: 0,
        },
        {
          kind: "linear",
          terms: [
            { variable: 1, factor: 1 },
            { variable: 3, factor: -2 },
          ],
          relation: "equal",
          total: 0,
        },
      ],
    };
    const { steps, end, domains } = derived(derive(pans, LIMIT));
    expect(steps[0]).toEqual({ variable: 0, lost: [1, 2], left: [3, 4], by: [0] });
    expect(steps[1]).toEqual({ variable: 1, lost: [1, 3, 4], left: [2], by: [0, 1] });
    expect(end).toBe("solved");
    expect(domains).toEqual([[4], [2], [1], [1]]);
  });

  test("refuses a question or a limit that is none, and a problem that is no problem", () => {
    for (const variable of [-1, 4, 1.5]) {
      expect(() => tell(tents, { variable }, LIMIT)).toThrow(`no question of ${variable}`);
    }
    expect(() => tell(tents, { holder: Number.NaN }, LIMIT)).toThrow("no question");
    expect(() => tell(tents, { holder: 2 }, -1)).toThrow("limit of work");
    expect(() => derive(tents, Number.NaN)).toThrow("limit of work");
    expect(() => derive({ domains: [[2, 1]], constraints: [] }, LIMIT)).toThrow(RangeError);
  });
});

describe("pool", () => {
  const pool = (count: number, values: number[], domain: number[]): Problem => ({
    domains: Array.from({ length: count }, () => domain),
    constraints: [{ kind: "pool", variables: [0, 1, 2].slice(0, count), values }],
  });

  test("takes each value of the list no more often than the list holds it", () => {
    expect(found(solve(pool(3, [5, 3, 5], [3, 5]), LIMIT, true)).solutions).toEqual([
      [3, 5, 5],
      [5, 3, 5],
      [5, 5, 3],
    ]);
    // Of values each once it is distinct, the values kept to the list.
    expect(found(solve(pool(2, [3, 5], [1, 3, 5]), LIMIT, true)).solutions).toEqual([
      [3, 5],
      [5, 3],
    ]);
    expect(found(solve(pool(3, [5, 5], [5]), LIMIT)).outcome).toBe("none");
  });

  test("derives what the cards left allow, a second card of one number counted", () => {
    const cards: Problem = {
      domains: [
        [3, 5],
        [3, 5],
        [3, 5],
      ],
      constraints: [
        { kind: "in", variable: 0, values: [3] },
        { kind: "pool", variables: [0, 1, 2], values: [3, 5, 5] },
      ],
    };
    const { steps, end, domains } = derived(derive(cards, LIMIT));
    expect(steps.map(line)).toEqual(["0:3 by 0", "1:5 by 1", "2:5 by 1"]);
    expect([end, domains]).toEqual(["solved", [[3], [5], [5]]]);
    expect(told(tell(cards, { variable: 2 }, LIMIT))).toMatchObject({ outcome: "told", value: 5 });
    // A value the pool lacks is refused at once.
    const lacks = derived(derive(pool(1, [3], [1, 3]), LIMIT));
    expect(lacks.steps.map(line)).toEqual(["0:3 by 0"]);
  });

  test("refuses values that are no safe integers", () => {
    expect(() => solve(pool(1, [1.5], [1]), LIMIT)).toThrow(
      "the values of a pool are safe integers",
    );
  });
});

describe("match", () => {
  // A key of three lines, each a code of signs by their numbers: 0 and 1, 1 and 1, 2 alone.
  const rows = [[0, 1], [1, 1], [2]];
  const code = (pattern: (number | null)[], most = 0): Problem => ({
    domains: [[0, 1, 2]],
    constraints: [{ kind: "match", variable: 0, rows, pattern, most }],
  });
  const values = (problem: Problem) =>
    found(solve(problem, LIMIT, true)).solutions.map(([value]) => value);

  test("reads a row like a pattern: as long, differing at most places at most, a null at none", () => {
    expect(matches([0, 1], [0, 1], 0)).toBe(true);
    expect(matches([0, 1], [0, 2], 0)).toBe(false);
    expect(matches([0, 1], [3, 2], 1)).toBe(false);
    expect(matches([0, 1], [0, 2], 1)).toBe(true);
    expect(matches([0, 1], [null, 1], 0)).toBe(true);
    expect(matches([0, 1], [0], 1)).toBe(false);
    expect(matches(undefined, [0], 1)).toBe(false);
  });

  test("takes the values whose row is like the pattern: a code, a smudged sign, a code mended by one", () => {
    expect(values(code([0, 1]))).toEqual([0]);
    expect(values(code([null, 1]))).toEqual([0, 1]);
    expect(values(code([null]))).toEqual([2]);
    expect(values(code([2, 1]))).toEqual([]);
    expect(values(code([2, 1], 1))).toEqual([0, 1]);
    // A value past the rows is like no pattern.
    expect(values({ ...code([2]), domains: [[2, 3]] })).toEqual([2]);
  });

  test("derives the values a code leaves, and is one of what a variable may take to force", () => {
    const smudged = derived(derive(code([null, 1]), LIMIT));
    expect([smudged.steps.map(line), smudged.end]).toEqual([["0:0|1 by 0"], "open"]);
    const mended = derived(derive(code([0, 2], 1), LIMIT));
    expect([mended.steps.map(line), mended.end]).toEqual([["0:0 by 0"], "solved"]);
    // A supposition fixes each value; the first code it breaks is rung, a value past the rows too.
    const supposed = (value: number): Problem => ({
      domains: [[2], [value]],
      constraints: [
        { kind: "match", variable: 0, rows, pattern: [2], most: 0 },
        { kind: "match", variable: 1, rows, pattern: [null, 1], most: 0 },
      ],
    });
    expect(force(supposed(1), LIMIT)).toMatchObject({ steps: [], end: "held" });
    expect(force(supposed(2), LIMIT)).toMatchObject({ steps: [], end: "broken", constraint: 1 });
    expect(force(supposed(3), LIMIT)).toMatchObject({ steps: [], end: "broken", constraint: 1 });
  });

  test("refuses rows, a pattern or a most that are no safe integers, and a most under 0", () => {
    const fault = "the rows and pattern of match are safe integers, its most from 0";
    const fractional: Constraint = {
      kind: "match",
      variable: 0,
      rows: [[0.5]],
      pattern: [0],
      most: 0,
    };
    expect(() => solve({ ...code([0]), constraints: [fractional] }, LIMIT)).toThrow(fault);
    for (const pattern of [[0.5], [Number.NaN]]) {
      expect(() => solve(code(pattern), LIMIT)).toThrow(fault);
    }
    expect(() => solve(code([0], -1), LIMIT)).toThrow(fault);
    expect(() => solve(code([0], 0.5), LIMIT)).toThrow(fault);
  });
});

describe("together", () => {
  // A prize in box 0, 1 or 2 and a sign of box 0, 1 where it is true: "The prize is not here".
  const sign: Constraint = {
    kind: "together",
    variables: [0, 1],
    rows: [
      [0, 0],
      [1, 1],
      [2, 1],
    ],
  };
  const boxes = (prize: number[], truth: number[], constraint = sign): Problem => ({
    domains: [prize, truth],
    constraints: [constraint],
  });

  test("takes the values of its rows alone, whichever variable it names first", () => {
    const all = (problem: Problem) => found(solve(problem, LIMIT, true)).solutions;
    expect(all(boxes([0, 1, 2], [0, 1]))).toEqual([
      [0, 0],
      [1, 1],
      [2, 1],
    ]);
    const turned: Constraint = {
      kind: "together",
      variables: [1, 0],
      rows: [
        [0, 0],
        [1, 2],
      ],
    };
    expect(all(boxes([0, 1, 2], [0, 1], turned))).toEqual([
      [0, 0],
      [2, 1],
    ]);
    expect(all(boxes([0, 1, 2], [0, 1], { ...sign, rows: [] }))).toEqual([]);
  });

  test("refuses a value as soon as no row can hold it, a row counted one of the work", () => {
    // Only a true sign is left: the prize in box 0 is refused before the sign is tried.
    const result = found(solve(boxes([0, 1], [1]), LIMIT, true));
    expect(result.solutions).toEqual([[1, 1]]);
    expect(result.work).toBe(2 * (1 + 3) + (1 + 3));
  });

  test("derives what is left on either side, and forces the last variable", () => {
    const left = derived(derive(boxes([0, 1, 2], [0]), LIMIT));
    expect([left.steps.map(line), left.end]).toEqual([["0:0 by 0"], "solved"]);
    const told = derived(derive(boxes([1, 2], [0, 1]), LIMIT));
    expect([told.steps.map(line), told.end]).toEqual([["1:1 by 0"], "open"]);
    const none = derived(derive(boxes([1, 2], [0]), LIMIT));
    expect(none.end).toBe("contradiction");
    expect(force(boxes([2], [0, 1]), LIMIT)).toMatchObject({
      steps: [{ variable: 1, value: 1, by: 0 }],
      end: "held",
    });
    expect(force(boxes([2], [0]), LIMIT)).toMatchObject({ end: "broken", constraint: 0 });
  });

  test("refuses no variables, and a row that is not a safe integer for each", () => {
    expect(() => solve(boxes([0], [0], { ...sign, variables: [], rows: [] }), LIMIT)).toThrow(
      "a constraint together has variables",
    );
    for (const row of [[0], [0, 0.5]]) {
      expect(() => solve(boxes([0], [0], { ...sign, rows: [row] }), LIMIT)).toThrow(
        "a row of together has a safe integer for each of its variables",
      );
    }
  });
});

describe("force", () => {
  // The lesson's triangle, each side 12: the "?", the bottom right corner and the bottom left one,
  // the cards 3, 4 and 6 each once; the right side 5 with the "?" and the corner, the bottom the
  // two corners with 2, the left the bottom left corner with 1 and 5.
  const triangle = (supposed?: number): Problem => ({
    domains: [supposed === undefined ? [3, 4, 6] : [supposed], [3, 4, 6], [3, 4, 6]],
    constraints: [
      { kind: "sum", variables: [0, 1], total: 7 },
      { kind: "sum", variables: [1, 2], total: 10 },
      { kind: "sum", variables: [2], total: 6 },
      { kind: "pool", variables: [0, 1, 2], values: [3, 4, 6] },
    ],
  });

  test("lays what a supposition forces, then the first rule it breaks", () => {
    // 4 gives the corner 3 by the right side; the bottom needs 7, no card, so the left side gives
    // its corner 6 first, and the bottom, 3, 2 and 6, breaks.
    expect(force(triangle(4), LIMIT)).toMatchObject({
      steps: [
        { variable: 1, value: 3, by: 0 },
        { variable: 2, value: 6, by: 2 },
      ],
      end: "broken",
      constraint: 1,
    });
  });

  test("ends at the first rule that leaves its one variable no value it may take", () => {
    // 6 leaves the right side needing 1, no card, and the left side 6, a card spent.
    expect(force(triangle(6), LIMIT)).toMatchObject({
      steps: [],
      end: "stuck",
      constraint: 0,
      variable: 1,
    });
  });

  test("holds where every variable gets its value and every rule holds", () => {
    expect(force(triangle(3), LIMIT)).toMatchObject({
      steps: [
        { variable: 1, value: 4, by: 0 },
        { variable: 2, value: 6, by: 1 },
      ],
      end: "held",
    });
    // With nothing supposed the left side's one empty corner comes first.
    expect(force(triangle(), LIMIT)).toMatchObject({
      steps: [
        { variable: 2, value: 6, by: 2 },
        { variable: 1, value: 4, by: 1 },
        { variable: 0, value: 3, by: 0 },
      ],
      end: "held",
    });
  });

  test("forces by sums with factors, as a wall's bricks", () => {
    // The lesson's key wall, 5 tried in the "?": the middle row 7 and 12, the top 15 broken.
    const box = [2, 3, 4, 5, 6, 7, 9, 10, 12];
    const term = (variable: number, factor: number) => ({ variable, factor });
    const wall: Problem = {
      domains: [[5], box, box],
      constraints: [
        { kind: "linear", terms: [term(1, 1), term(0, -1)], relation: "equal", total: 2 },
        { kind: "linear", terms: [term(2, 1), term(0, -1)], relation: "equal", total: 7 },
        { kind: "linear", terms: [term(1, -1), term(2, -1)], relation: "equal", total: -15 },
      ],
    };
    expect(force(wall, LIMIT)).toMatchObject({
      steps: [
        { variable: 1, value: 7, by: 0 },
        { variable: 2, value: 12, by: 1 },
      ],
      end: "broken",
      constraint: 2,
    });
  });

  test("leaves open what no rule gives one value, and gives nothing by a rule of many", () => {
    const open: Problem = {
      domains: [[1, 2, 3], [1, 2, 3], [0]],
      constraints: [
        { kind: "sum", variables: [0, 1], total: 4 },
        { kind: "less", a: 2, b: 1 },
        { kind: "out", variable: 0, values: [3] },
      ],
    };
    expect(force(open, LIMIT)).toMatchObject({ steps: [], end: "open" });
    // A value kept out breaks where it is fixed.
    const out: Problem = {
      domains: [[3]],
      constraints: [{ kind: "out", variable: 0, values: [3] }],
    };
    expect(force(out, LIMIT)).toMatchObject({ steps: [], end: "broken", constraint: 0 });
  });

  test("counts its work the same on every run, undecided past the limit", () => {
    const first = force(triangle(4), LIMIT);
    expect(force(triangle(4), LIMIT)).toEqual(first);
    expect(force(triangle(4), first.work)).toEqual(first);
    expect(force(triangle(4), first.work - 1)).toEqual({ undecided: "limit", work: first.work });
    expect(() => force(triangle(4), -1)).toThrow("limit of work");
    expect(() => force({ domains: [[2, 1]], constraints: [] }, LIMIT)).toThrow(RangeError);
  });
});
