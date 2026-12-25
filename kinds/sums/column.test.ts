import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { constraintsLimit, solve } from "../../cores/constraints.ts";
import { stateGraph } from "../../cores/search.ts";
import { columnOf, isCell, maxUnknowns } from "./column.ts";
import { maxFillings } from "./columnGoals.ts";
import { figureProblem } from "./goals.ts";
import { limit, sums, workLimit } from "./index.ts";
import { filledOf, heldAt, type Move, type Scene, type State } from "./kind.ts";
import { parts } from "./parts.ts";
import { figureOf } from "./scene.ts";
import { schemaId, sumsSchema, version } from "./schema.ts";
import { answer, solvingSteps } from "./showings.ts";
import { supposition } from "./suppose.ts";

const read = (input: unknown): Scene => {
  const r = sums.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = sums.read(input);
  return r.ok ? [] : r.errors;
};

const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = sums.play(scene, s, move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const fill = (at: string, number: number): Move => ({ fill: { at, number } });
const take = (at: string, number: number): Move => ({ take: { at, number } });

const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/** A sum with one digit asked, its ones all given: ?7 + 26 = 63. */
const asked = {
  column: {
    sign: "+",
    operands: [
      ["?", 7],
      [2, 6],
    ],
    result: [6, 3],
  },
  box: digits,
  goal: { value: "cell-1-2" },
};

/** The lesson of digits' column: 46 + 27, the result to fill. */
const carry = {
  column: {
    sign: "+",
    operands: [
      [4, 6],
      [2, 7],
    ],
    result: [null, null],
  },
  box: digits,
  goal: { fill: true },
};

const letters = {
  column: { sign: "+", operands: [["A", 5], ["A"]], result: ["B", 1] },
  box: digits,
};

describe("the column", () => {
  test("keeps its carry places from the left, then its cells, the rows from the top", () => {
    const scene = read({
      column: {
        sign: "+",
        operands: [
          [4, 6],
          [5, 7],
        ],
        result: [1, 0, 3],
      },
    });
    expect(scene.places.map((p) => p.id)).toEqual([
      ...["carry-3", "carry-2", "cell-1-2", "cell-1-1", "cell-2-2", "cell-2-1"],
      ...["cell-3-3", "cell-3-2", "cell-3-1"],
    ]);
    expect(scene.column).toEqual({ sign: "+", rows: [2, 2, 3], width: 3 });
    expect(scene.places.map(columnOf)).toEqual([3, 2, 2, 1, 2, 1, 3, 2, 1]);
    expect(scene.places.filter(isCell)).toHaveLength(7);
    expect(parts(scene).map((p) => p.id)).toEqual([
      ...scene.places.map((p) => p.id),
      ...["column-3", "column-2", "column-1"],
    ]);
    expect(parts(scene).at(-1)).toEqual({
      id: "column-1",
      of: "column",
      column: 1,
      places: ["cell-1-1", "cell-2-1", "cell-3-1"],
    });
    expect(parts(scene).find((p) => p.id === "column-2")).toMatchObject({
      places: ["carry-2", "cell-1-2", "cell-2-2", "cell-3-2"],
    });
  });

  test("is a problem of the core: a rule each column, from the ones, a carry 10 to the next", () => {
    const scene = read(carry);
    expect(scene.rules.map((rule) => rule.clue)).toEqual(["column-1", "column-2"]);
    // 6 + 7 - ones - 10 × carry = 0; 4 + 2 + carry - tens = 0, the digits given among the terms.
    expect(scene.rules[0]?.terms).toEqual([
      { at: 2, factor: 1 },
      { at: 4, factor: 1 },
      { at: 6, factor: -1 },
      { at: 0, factor: -10 },
    ]);
    expect(scene.rules[1]?.terms).toEqual([
      { at: 1, factor: 1 },
      { at: 3, factor: 1 },
      { at: 5, factor: -1 },
      { at: 0, factor: 1 },
    ]);
    const { problem } = figureProblem(figureOf(scene));
    // The carry over the tens 0 or 1; the result's tens from 1, a number of two digits.
    expect(problem.domains).toEqual([[0, 1], digits.slice(1), digits]);
    // A difference lends: the tens lend 10 to the ones, and lose one.
    const sub = read({
      column: {
        sign: "-",
        operands: [
          [9, 1],
          [5, 6],
        ],
        result: ["?", 5],
      },
    });
    expect(sub.rules.map((rule) => rule.terms)).toEqual([
      [
        { at: 2, factor: 1 },
        { at: 4, factor: -1 },
        { at: 6, factor: -1 },
        { at: 0, factor: 10 },
      ],
      [
        { at: 1, factor: 1 },
        { at: 3, factor: -1 },
        { at: 5, factor: -1 },
        { at: 0, factor: -1 },
      ],
    ]);
    // Three operands carry up to two tens.
    const three = read({
      column: {
        sign: "+",
        operands: [
          [2, 7],
          [1, 8],
          [3, 6],
        ],
        result: ["?", 1],
      },
    });
    expect(three.places[0]?.values).toEqual([0, 1, 2]);
  });

  test("holds a letter one digit by a rule of each later cell, two letters apart", () => {
    const scene = read(letters);
    expect(scene.rules.map((rule) => rule.clue)).toEqual(["column-1", "column-2", "cell-2-1"]);
    expect(scene.distinct).toEqual({ clue: "cell-3-2", places: [1, 4] });
    const made = figureProblem(figureOf(scene));
    expect(made.problem.constraints.at(-1)).toEqual({ kind: "distinct", variables: [1, 3] });
    expect(made.clues.at(-1)).toBe("cell-3-2");
    // A5 + A = B1: A is 6 and B 7; with A and B the same digit, no filling.
    expect(read({ ...letters, goal: { letter: "A" } }).goal).toMatchObject({ answer: 6 });
    expect(solve(made.problem, constraintsLimit, true)).toMatchObject({ outcome: "one" });
  });

  test("refuses with a path for each error", () => {
    expect(
      errorsOf({
        column: {
          sign: "x",
          operands: [
            [1, 2, 3, 4, 5],
            [0, 5],
          ],
          result: ["ab"],
        },
      }),
    ).toEqual([
      { path: "/column/sign", message: "one of +, -, ×" },
      { path: "/column/operands/0", message: "an array of 1 to 4 items" },
      {
        path: "/column/operands/1/0",
        message: "a digit from 1: a number of two digits or more starts with none of 0",
      },
      {
        path: "/column/result/0",
        message: 'a digit from 0 to 9, null, "?", "*" or a capital letter',
      },
    ]);
    expect(errorsOf({ column: { sign: "-", operands: [[3], [2], [1]], result: [0] } })).toEqual([
      { path: "/column/operands", message: "an array of exactly 2 items" },
    ]);
    expect(errorsOf({ column: { sign: "+", operands: [[1.5], [2]], result: [10] } })).toEqual([
      { path: "/column/operands/0/0", message: "a whole number from 0 to 9" },
      { path: "/column/result/0", message: "a whole number from 0 to 9" },
    ]);
    expect(errorsOf({ column: { sign: "+", operands: [[3], [2]] } })).toEqual([
      { path: "/column", message: 'the member "result" is missing' },
    ]);
    expect(
      errorsOf({
        column: {
          sign: "+",
          operands: [
            ["?", null],
            [null, null],
          ],
          result: ["?", null, null],
        },
      }),
    ).toEqual([
      { path: "/column/result/0", message: 'one "?" at most' },
      { path: "/column", message: `at most ${maxUnknowns} cells hidden and letters together` },
    ]);
    expect(
      errorsOf({
        column: {
          sign: "+",
          operands: [
            [3, 6],
            [2, 8],
          ],
          result: [6, 5],
        },
      }),
    ).toEqual([{ path: "/column/result", message: "the sum of the operands, 64" }]);
    expect(errorsOf({ column: { sign: "-", operands: [[3], [2]], result: [2] } })).toEqual([
      { path: "/column/result", message: "the difference of the operands, 1" },
    ]);
    expect(errorsOf({ ...asked, box: [1, 12], once: true })).toEqual([
      { path: "/box/1", message: "a digit from 0 to 9 beside a column" },
      { path: "/once", message: "no pool beside a column, whose box is its digits" },
    ]);
    expect(errorsOf({ ...asked, once: false })).toEqual([
      { path: "/once", message: "no pool beside a column, whose box is its digits" },
    ]);
    expect(errorsOf({ column: asked.column, options: [1, 2] })).toEqual([
      { path: "/options", message: "options only beside a target" },
    ]);
  });

  test("answers the goals of a column on the core, and refuses one it cannot answer", () => {
    const goal = (scene: object, members: unknown) => errorsOf({ ...scene, goal: members });
    expect(read(asked).goal).toMatchObject({ asks: "value", answer: 3 });
    expect(read(carry).goal).toMatchObject({
      asks: "fill",
      filling: new Map([
        [0, 1],
        [5, 7],
        [6, 3],
      ]),
    });
    expect(read({ ...letters, goal: { letter: "B" } }).goal).toMatchObject({
      answer: 7,
      cells: [4],
    });
    expect(goal(letters, { letter: "C" })).toEqual([
      { path: "/goal/letter", message: "a letter the column holds" },
    ]);
    expect(goal({ ...letters, box: [6] }, { letter: "B" })).toEqual([
      { path: "/box", message: "a box that holds the answer, 7" },
    ]);
    // A + A = 3 has no filling, A + B = 9 many.
    expect(
      goal(
        { column: { sign: "+", operands: [["A"], ["A"]], result: [3] }, box: digits },
        { letter: "A" },
      ),
    ).toEqual([{ path: "/goal/letter", message: "a column some digits fill" }]);
    expect(
      goal(
        { column: { sign: "+", operands: [["A"], ["B"]], result: [9] }, box: digits },
        { letter: "A" },
      ),
    ).toEqual([
      {
        path: "/goal/letter",
        message: "a column that tells the letter A: two fillings differ there",
      },
    ]);
    const peach = {
      column: { sign: "-", operands: [["A", "A"], ["B"]], result: [5, "B"] },
      box: digits,
    };
    expect(read({ ...peach, goal: { number: 1 } }).goal).toMatchObject({ answer: 66 });
    expect(read({ ...peach, goal: { number: "result" } }).goal).toMatchObject({ answer: 58 });
    expect(goal({ ...peach, box: [5, 8] }, { number: 1 })).toEqual([
      { path: "/box", message: "a box that holds each digit of the row: it lacks 6" },
    ]);
    const shown =
      '"result", or an operand by its row from the top, that holds a cell hidden or a letter';
    expect(goal(asked, { number: 2 })).toEqual([{ path: "/goal/number", message: shown }]);
    expect(goal(asked, { number: 3 })).toEqual([{ path: "/goal/number", message: shown }]);
    expect(
      goal(
        {
          ...asked,
          column: {
            ...asked.column,
            operands: [
              [null, 7],
              [2, null],
            ],
            result: [6, null],
          },
        },
        { number: 1 },
      ),
    ).toEqual([
      {
        path: "/goal/number",
        message: "a column that tells the row's number: its fillings make 37 or 47",
      },
    ]);
    const stars = {
      column: {
        sign: "+",
        operands: [
          [2, "*"],
          ["*", 7],
        ],
        result: [6, 1],
      },
      box: digits,
    };
    expect(read({ ...stars, goal: { "hidden-sum": true } }).goal).toMatchObject({ answer: 7 });
    expect(goal(asked, { "hidden-sum": true })).toEqual([
      { path: "/goal/hidden-sum", message: "true, on a column with an empty cell or a star" },
    ]);
    expect(
      goal(
        { ...stars, column: { sign: "+", operands: [["*"], [5]], result: [1, "*"] } },
        { "hidden-sum": true },
      ),
    ).toEqual([
      {
        path: "/goal/hidden-sum",
        message:
          "a column that tells what the hidden digits add up to: its fillings make 5 or 7 or 9 or 11 or 13",
      },
    ]);
    expect(
      goal({ ...stars, column: { ...stars.column, result: [1, 0] } }, { "hidden-sum": true }),
    ).toEqual([{ path: "/goal/hidden-sum", message: "a column some digits fill" }]);
    expect(
      goal({ ...stars, column: { ...stars.column, result: [1, 0] } }, { fillings: true }),
    ).toEqual([{ path: "/goal/fillings", message: "a column some digits fill" }]);
    expect(read({ ...stars, goal: { fillings: true } }).goal).toMatchObject({ answer: 1 });
    expect(goal(stars, { fillings: 2 })).toEqual([{ path: "/goal/fillings", message: "true" }]);
    expect(
      goal(
        {
          column: {
            sign: "+",
            operands: [
              [null, null],
              [null, null],
            ],
            result: [9, null],
          },
          box: digits,
        },
        { fillings: true },
      ),
    ).toEqual([
      {
        path: "/goal/fillings",
        message: `a column of at most ${maxFillings} fillings, which a child lists`,
      },
    ]);
    expect(goal({ column: stars.column }, { fillings: true })).toEqual([
      { path: "/goal", message: "a goal only beside the row of options, whose numbers meet it" },
    ]);
    expect(goal(stars, { fillings: true, letter: "A" })).toEqual([
      { path: "/goal", message: "one goal, value, fill, letter, number, hidden-sum, fillings" },
    ]);
    expect(goal(stars, { most: true })).toHaveLength(1);
    // A goal of a column stands on no wall.
    expect(errorsOf({ wall: [[5], [2, 3]], box: [5], goal: { fillings: true } })).toHaveLength(1);
  });

  test("fills one column by its part: its cells, the carry over it and the one it sends on, whatever the others leave open", () => {
    const goal = (scene: object, fill: unknown) => errorsOf({ ...scene, goal: { fill } });
    const ones = read({ ...carry, goal: { fill: "column-1" } });
    expect(ones.goal).toMatchObject({
      asks: "fill",
      filling: new Map([
        [0, 1],
        [6, 3],
      ]),
      witness: { places: ["carry-2", "cell-3-1"] },
    });
    expect(sums.asks?.(ones)).toMatchObject({ key: "values", values: [1, 3] });
    const start = sums.start(ones);
    expect(sums.meets(ones, play(ones, start, fill("cell-3-1", 3)))).toBe(false);
    const done = play(ones, start, fill("cell-3-1", 3), fill("carry-2", 1));
    expect(sums.meets(ones, done)).toBe(true);
    // The tens take the carry the ones send them.
    expect(sums.asks?.(read({ ...carry, goal: { fill: "column-2" } }))).toMatchObject({
      values: [1, 7],
    });
    // The tens open to more than one filling leave the ones told: 47 + ?6 = ?3.
    const open = {
      column: {
        sign: "+",
        operands: [
          [4, 7],
          [null, 6],
        ],
        result: [null, null],
      },
      box: digits,
    };
    expect(sums.asks?.(read({ ...open, goal: { fill: "column-1" } }))).toMatchObject({
      values: [1, 3],
    });
    expect(goal(open, "column-2")).toEqual([
      {
        path: "/goal/fill",
        message: "a column with one filling: two fillings differ at cell-2-2, cell-3-2",
      },
    ]);
    // A ten lent by the tens on a difference.
    const less = {
      column: {
        sign: "-",
        operands: [
          [9, 1],
          [5, 6],
        ],
        result: ["?", null],
      },
    };
    expect(sums.asks?.(read({ ...less, box: digits, goal: { fill: "column-1" } }))).toMatchObject({
      values: [1, 5],
    });
    const none = "a column by its part, column-1 the ones, with a cell or a carry to fill";
    for (const part of ["column-3", "cell-3-1", "columns"]) {
      expect(goal(carry, part), part).toEqual([{ path: "/goal/fill", message: none }]);
    }
    expect(goal(letters, "cell-2-1")).toEqual([{ path: "/goal/fill", message: none }]);
    expect(goal({ ...carry, box: [1, 7] }, "column-1")).toEqual([
      { path: "/box", message: "a box that holds each number of the filling: it lacks 3" },
    ]);
    const broken = { ...carry, column: { ...carry.column, result: [9, null] } };
    expect(goal(broken, "column-1")).toEqual([
      { path: "/goal/fill", message: "a column some digits fill" },
    ]);
    // 43 + 25 sends no ten: with its ones given there is nothing to write, on the ones or the whole.
    const nothing = {
      path: "/goal/fill",
      message: "a column with a number to write, not carries of no ten alone",
    };
    const flat = (result: unknown[]) => ({
      column: {
        sign: "+",
        operands: [
          [4, 3],
          [2, 5],
        ],
        result,
      },
      box: digits,
    });
    expect(goal(flat([null, 8]), "column-1")).toEqual([nothing]);
    expect(goal(flat([6, 8]), true)).toEqual([nothing]);
    expect(goal(flat([null, 8]), "column-2")).toEqual([]);
    // A wall has no column.
    expect(errorsOf({ wall: [[null], [2, 3]], box: [5], goal: { fill: "column-1" } })).toEqual([
      expect.objectContaining({ path: "/goal/fill" }),
    ]);
  });

  test("a digit too many comes out, back to the state a step compares whole", () => {
    // Step 2 of the key of grade 2's lesson of digits, 49 + 24: the ones and their carry alone.
    const scene = read({
      column: {
        sign: "+",
        operands: [
          [4, 9],
          [2, 4],
        ],
        result: ["?", null],
      },
      box: digits,
      choose: false,
      goal: { fill: "column-1" },
    });
    const ones = play(scene, sums.start(scene), fill("cell-3-1", 3), fill("carry-2", 1));
    const past = play(scene, ones, fill("cell-3-2", 7));
    expect(past.filled).toEqual({ "carry-2": 1, "cell-3-2": 7, "cell-3-1": 3 });
    expect(JSON.stringify(play(scene, past, take("cell-3-2", 7)))).toBe(JSON.stringify(ones));
    // A carry place empties as a cell does; another digit takes the place.
    expect(play(scene, past, take("carry-2", 1)).filled).toEqual({ "cell-3-2": 7, "cell-3-1": 3 });
    expect(play(scene, past, fill("cell-3-2", 6)).filled).toMatchObject({ "cell-3-2": 6 });
  });

  test("meets each goal by the state, a carry of no ten left empty or 0", () => {
    const scene = read(carry);
    const start = sums.start(scene);
    const ones = play(scene, start, fill("cell-3-1", 3), fill("cell-3-2", 7));
    expect(sums.meets(scene, ones)).toBe(false);
    expect(sums.meets(scene, play(scene, ones, fill("carry-2", 1)))).toBe(true);
    expect(sums.meets(scene, play(scene, ones, fill("carry-2", 0)))).toBe(false);
    const none = read({
      ...carry,
      column: {
        ...carry.column,
        operands: [
          [4, 3],
          [2, 5],
        ],
      },
    });
    const filled = play(none, sums.start(none), fill("cell-3-1", 8), fill("cell-3-2", 6));
    expect(sums.meets(none, filled)).toBe(true);
    expect(sums.meets(none, play(none, filled, fill("carry-2", 0)))).toBe(true);
    expect(sums.meets(none, play(none, filled, fill("carry-2", 1)))).toBe(false);
    // A letter: its cells hold the digit, or none and its card chosen.
    const b = read({ ...letters, goal: { letter: "A" } });
    const five = play(b, sums.start(b), fill("cell-1-2", 5));
    expect(sums.meets(b, five)).toBe(false);
    expect(sums.meets(b, play(b, five, fill("cell-2-1", 6)))).toBe(true);
    expect(sums.meets(b, play(b, sums.start(b), { choose: 6 }))).toBe(true);
    expect(sums.meets(b, play(b, five, { choose: 6 }))).toBe(false);
    // A row's number: each of its cells hidden holding its digit; a count, no state.
    const peach = read({
      column: { sign: "-", operands: [["A", "A"], ["B"]], result: [5, "B"] },
      box: digits,
      goal: { number: "result" },
    });
    expect(sums.meets(peach, play(peach, sums.start(peach), fill("cell-3-1", 8)))).toBe(true);
    expect(sums.meets(peach, play(peach, sums.start(peach), { choose: 8 }))).toBe(false);
    const stars = read({
      column: {
        sign: "+",
        operands: [
          [2, "*"],
          ["*", 7],
        ],
        result: [6, 1],
      },
      box: digits,
      goal: { "hidden-sum": true },
    });
    expect(sums.meets(stars, play(stars, sums.start(stars), { choose: 7 }))).toBe(false);
    expect(sums.asks?.(stars)).toMatchObject({ key: "value", value: 7 });
    expect(sums.asks?.(read(carry))).toMatchObject({ key: "values", values: [1, 7, 3] });
  });

  test("plays a fill, a choice and a supposition on its cells and carries, refusing a digit given", () => {
    const scene = read(asked);
    const start = sums.start(scene);
    expect(play(scene, start, fill("carry-2", 1), fill("cell-1-2", 3))).toEqual({
      filled: { "carry-2": 1, "cell-1-2": 3 },
      chosen: null,
    });
    expect(sums.play(scene, start, fill("cell-2-2", 2), { version: 0, seed: "0" })).toEqual({
      ok: false,
      reason: "given",
    });
    expect(sums.play(scene, start, fill("carry-3", 2), { version: 0, seed: "0" })).toEqual({
      ok: false,
      reason: "no-place",
    });
    expect(filledOf(scene, { filled: { "cell-1-2": 3, "cell-2-2": 2, "carry-2": 12 } })).toEqual(
      new Map([[1, 3]]),
    );
    // The fork: 4 on the "?", the ten of the ones left out, carries 1 and rings the tens.
    const supposed = play(scene, start, { suppose: { at: "cell-1-2", number: 4 } });
    expect(supposition(scene, supposed)).toEqual({
      at: "cell-1-2",
      number: 4,
      forced: [{ at: "carry-2", number: 1, by: "column-1" }],
      ring: "column-2",
    });
    expect(
      supposition(scene, play(scene, start, { suppose: { at: "cell-1-2", number: 3 } }))?.ring,
    ).toBeNull();
    // On a take-away, ?5 − 46 = 39, the ten lent comes with each: 7 forgets it and rings the tens.
    const lent = read({
      ...asked,
      column: {
        sign: "-",
        operands: [
          ["?", 5],
          [4, 6],
        ],
        result: [3, 9],
      },
    });
    for (const [number, ring] of [
      [1, "column-2"],
      [7, "column-2"],
      [8, null],
    ] as const) {
      const tried = play(lent, sums.start(lent), { suppose: { at: "cell-1-2", number } });
      expect(supposition(lent, tried)).toEqual({
        at: "cell-1-2",
        number,
        forced: [{ at: "carry-2", number: 1, by: "column-1" }],
        ring,
      });
    }
    // A letter supposed lays its other cell, by the letter's rule.
    const both = read(letters);
    const a = play(both, sums.start(both), { suppose: { at: "cell-1-2", number: 6 } });
    expect(supposition(both, a)?.forced).toEqual([
      { at: "cell-2-1", number: 6, by: "cell-2-1" },
      { at: "carry-2", number: 1, by: "column-1" },
      { at: "cell-3-2", number: 7, by: "column-2" },
    ]);
    // B supposed the digit A holds breaks the two letters apart.
    const same = play(both, sums.start(both), fill("cell-1-2", 6), fill("cell-2-1", 6), {
      suppose: { at: "cell-3-2", number: 6 },
    });
    expect(supposition(both, same)?.ring).toBe("column-2");
    // A box with no 0 keeps a carry of none: 4 on the "?" of ?7 + 21 = 68 forces it and breaks nothing.
    const noZero = read({
      ...asked,
      column: {
        ...asked.column,
        operands: [
          ["?", 7],
          [2, 1],
        ],
        result: [6, 8],
      },
      box: digits.slice(1),
    });
    const right = play(noZero, sums.start(noZero), { suppose: { at: "cell-1-2", number: 4 } });
    expect(supposition(noZero, right)).toEqual({
      at: "cell-1-2",
      number: 4,
      forced: [{ at: "carry-2", number: 0, by: "column-1" }],
      ring: null,
    });
  });

  test("shows its steps from the ones, a carry of no ten laid and not shown", () => {
    expect(solvingSteps(read(asked))).toEqual([
      { at: "carry-2", number: 1, by: "column-1", ring: ["column-1"] },
      { at: "cell-1-2", number: 3, by: "column-2", ring: ["column-2"] },
    ]);
    // 46 + 27: no column has one cell unknown, so the ones' result first, then the rules.
    expect(solvingSteps(read(carry))?.map((step) => [step.at, step.number, step.by])).toEqual([
      ["cell-3-1", 3, null],
      ["carry-2", 1, "column-1"],
      ["cell-3-2", 7, "column-2"],
    ]);
    const none = read({
      ...carry,
      column: {
        ...carry.column,
        operands: [
          [4, 3],
          [2, 5],
        ],
      },
    });
    expect(solvingSteps(none)?.map((step) => step.at)).toEqual(["cell-3-1", "cell-3-2"]);
    expect(answer(none)).toEqual({ numbers: { "cell-3-2": 6, "cell-3-1": 8 }, asked: null });
    expect(answer(read(asked))).toEqual({
      numbers: { "carry-2": 1, "cell-1-2": 3 },
      asked: "cell-1-2",
    });
    // A letter's cell laid by the letter's rule rings its other cell, the number's source.
    expect(solvingSteps(read(letters))).toContainEqual({
      at: "cell-1-2",
      number: 6,
      by: "cell-2-1",
      ring: ["cell-2-1"],
    });
  });

  test("writes a letter once into every cell of it, takes it out of all, and supposes it in all", () => {
    const scene = read({ ...letters, goal: { letter: "B" } });
    const start = sums.start(scene);
    const put = play(scene, start, fill("cell-2-1", 6));
    expect(JSON.stringify(put.filled)).toBe('{"cell-1-2":6,"cell-2-1":6}');
    // B stands in one cell, and A's digit is not B's to move.
    expect(play(scene, put, fill("cell-3-2", 7)).filled).toMatchObject({ "cell-3-2": 7 });
    expect(play(scene, put, take("cell-1-2", 6))).toEqual(start);
    // A state from before, or from outside, that holds the digit in one cell alone reads alike, by
    // the first cell that holds one.
    expect(filledOf(scene, { filled: { "cell-2-1": 6 } })).toEqual(filledOf(scene, put));
    expect([...filledOf(scene, { filled: { "cell-1-2": 5, "cell-2-1": 6 } }).values()]).toEqual([
      5, 5,
    ]);
    // Another digit supposed takes the place of the one put there, in every cell.
    const tried = play(scene, put, { suppose: { at: "cell-1-2", number: 4 } });
    expect(supposition(scene, tried)?.forced[0]).toMatchObject({ at: "cell-2-1", number: 4 });
    expect(heldAt(scene, tried, "cell-2-1")).toBe(null);
    // A 0 supposed for a letter that starts a number too stands in every cell, whatever was put
    // there, and rings the first digit, which takes no 0.
    for (const [from, at, other] of [
      [put, "cell-2-1", "cell-1-2"],
      [start, "cell-2-1", "cell-1-2"],
      [put, "cell-1-2", "cell-2-1"],
    ] as const) {
      const none = supposition(scene, play(scene, from, { suppose: { at, number: 0 } }));
      expect(none?.ring).toBe("cell-1-2");
      expect(none?.forced.find((step) => step.at === other)?.number).toBe(0);
    }
    expect(heldAt(scene, put, "cell-2-1")).toBe(6);
  });

  test('holds operands of three places, a letter beside a "?" in one column', () => {
    // The key and the fork of grade 3's lesson of missing digits, 1AA + A6 = 2?3 and 2AA + 3A = 326.
    const key = {
      column: {
        sign: "+",
        operands: [
          [1, "A", "A"],
          ["A", 6],
        ],
        result: [2, "?", 3],
      },
      box: digits,
    };
    expect(sums.asks?.(read({ ...key, goal: { value: "cell-3-2" } }))).toMatchObject({ value: 5 });
    expect(sums.asks?.(read({ ...key, goal: { letter: "A" } }))).toMatchObject({ value: 7 });
    const fork = read({
      column: {
        sign: "+",
        operands: [
          [2, "A", "A"],
          [3, "A"],
        ],
        result: [3, 2, 6],
      },
      box: digits,
      goal: { letter: "A" },
    });
    const ring = (number: number) =>
      supposition(fork, play(fork, sums.start(fork), { suppose: { at: "cell-1-1", number } }))
        ?.ring;
    // 3 fits the ones and breaks the tens; 9 fits the tens with no ten carried and breaks the ones.
    expect([ring(3), ring(9), ring(8)]).toEqual(["column-2", "column-1", null]);
    // A take-away over a 0: 604 less 257.
    const over = (operands: unknown, result: unknown, goal: unknown) =>
      sums.asks?.(read({ column: { sign: "-", operands, result }, box: digits, goal }));
    const hidden = [null, null, null];
    expect(over([[6, 0, 4], hidden], [3, 4, 7], { number: 2 })).toMatchObject({ value: 257 });
    expect(
      over(
        [
          [6, 0, 4],
          [2, 5, 7],
        ],
        hidden,
        { number: "result" },
      ),
    ).toMatchObject({
      value: 347,
    });
    expect(over([hidden, [2, 5, 7]], [3, 4, 7], { number: 1 })).toMatchObject({ value: 604 });
    expect(
      over(
        [
          [7, 4, 1],
          [1, 0, 4],
        ],
        ["*", "*", "*"],
        { "hidden-sum": true },
      ),
    ).toMatchObject({
      value: 6 + 3 + 7,
    });
  });

  test("keeps its graph and its goals far within the kind's limits", () => {
    // A "?" beside the box of digits: its fills, each choice and the suppositions of the start.
    const graph = stateGraph(sums, asked, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(11 * 11 + 10);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 20);
    expect(11 * 11 + 10).toBeLessThan(limit);
    // A row's number, or a letter with no choice of a card: the graph holds the way to the goal,
    // its cells filled from the ones, beside each choice.
    const number = stateGraph(sums, { ...carry, goal: { number: "result" } }, "0");
    if (!number.ok) throw new Error("no graph");
    expect(number.graph.nodes).toHaveLength(3 * 11);
    const met = number.graph.nodes.filter((node) => node.goal);
    expect(met.map((node) => node.state)).toContainEqual({
      filled: { "cell-3-2": 7, "cell-3-1": 3 },
      chosen: null,
    });
    expect(sums.moves(read({ ...carry, goal: { number: "result" } }), { filled: {} })[0]).toEqual(
      fill("cell-3-1", 3),
    );
    const letter = stateGraph(sums, { ...letters, choose: false, goal: { letter: "A" } }, "0");
    expect(letter.ok && letter.graph.nodes.map((node) => node.goal)).toEqual([false, true]);
    // Beside a "?" in the row, every fill of the "?" and the way of the other cells.
    const both = { ...carry, column: { ...carry.column, result: ["?", null] } };
    const row = stateGraph(sums, { ...both, choose: false, goal: { number: "result" } }, "0");
    expect(row.ok && row.graph.nodes.filter((node) => node.goal)).toHaveLength(1);
    // Six cells hidden under three operands, every filling listed, a small part of the core's limit.
    const widest = read({
      column: {
        sign: "+",
        operands: [
          [null, null],
          [null, null],
          [null, null],
        ],
        result: [1, 9, 8],
      },
    });
    const all = solve(figureProblem(figureOf(widest)).problem, constraintsLimit, true);
    expect("work" in all && all.work).toBeLessThan(constraintsLimit / 20);
    expect(solvingSteps(widest)).toHaveLength(1);
    // Three operands of four places, six cells hidden.
    const four = read({
      column: {
        sign: "+",
        operands: [
          [null, null, 4, 5],
          [null, null, 6, 7],
          [null, null, 8, 1],
        ],
        result: [9, 9, 9, 3],
      },
    });
    const of4 = solve(figureProblem(figureOf(four)).problem, constraintsLimit, true);
    expect("work" in of4 && of4.work).toBeLessThan(constraintsLimit / 20);
    // Three operands of three places, the six hidden cells and two letters' worth of the widest.
    const three = read({
      column: {
        sign: "+",
        operands: [
          ["?", null, null],
          [null, null, null],
          [1, 0, 2],
        ],
        result: [9, 8, 7],
      },
    });
    const listed = solve(figureProblem(figureOf(three)).problem, constraintsLimit, true);
    expect("work" in listed && listed.work).toBeLessThan(constraintsLimit / 2);
    const graphed = stateGraph(
      sums,
      {
        column:
          three.column === null
            ? null
            : {
                sign: "+",
                operands: [
                  ["?", 9, 9],
                  [9, 9, 9],
                  [1, 0, 2],
                ],
                result: [null, null, null],
              },
        box: digits,
      },
      "0",
    );
    expect(graphed.ok && graphed.graph.nodes.length).toBe(11 * 11 + 10);
  });
});

describe("the schema of a column", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(sumsSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });
  const column = asked.column;

  // A scene, whether the schema takes it, and whether the kind reads it: the kind refuses some the
  // schema takes — a second "?", a column that does not hold, a goal it does not answer —, never
  // the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["a digit asked", asked, true, true],
    ["a column alone", { column }, true, true],
    ["letters", { ...letters, goal: { letter: "B" } }, true, true],
    ["a row's number", { ...letters, goal: { number: "result" } }, true, true],
    ["one column to fill", { ...carry, goal: { fill: "column-1" } }, true, true],
    ["a column past the thousands", { ...carry, goal: { fill: "column-5" } }, false, false],
    [
      "a star",
      {
        column: {
          sign: "+",
          operands: [
            [2, "*"],
            ["*", 7],
          ],
          result: [6, 1],
        },
        box: digits,
        goal: { "hidden-sum": true },
      },
      true,
      true,
    ],
    [
      "three operands",
      { column: { sign: "+", operands: [[1], [2], [3]], result: [6] } },
      true,
      true,
    ],
    [
      "a difference of three",
      { column: { sign: "-", operands: [[3], [2], [1]], result: [0] } },
      false,
      false,
    ],
    ["a sign that is none", { column: { ...column, sign: "x" } }, false, false],
    [
      "a column of four cells in a row",
      {
        column: {
          sign: "-",
          operands: [
            [8, 0, null, 0],
            [2, 5, 6],
          ],
          result: [null, 7, 4, 4],
        },
      },
      true,
      true,
    ],
    [
      "an operand of five cells",
      { column: { ...column, operands: [[1, 2, 3, 4, 5], [2]] } },
      false,
      false,
    ],
    ["a result of five cells", { column: { ...column, result: [1, 2, 3, 4, 5] } }, false, false],
    ["a cell of two letters", { column: { ...column, result: ["AB"] } }, false, false],
    ["a small letter", { column: { ...column, result: ["a", 3] } }, false, false],
    ["a digit past 9", { column: { ...column, result: [6, 13] } }, false, false],
    ["a member no column has", { column: { ...column, carries: "1." } }, false, false],
    ["a box past 9", { ...asked, box: [1, 12] }, false, false],
    ["a pool", { ...asked, once: true }, false, false],
    ["no pool, by name", { ...asked, once: false }, false, false],
    ["options", { column, options: [1, 2] }, false, false],
    ["a goal of a target", { ...asked, goal: { most: true } }, false, false],
    ["a goal with no box", { column, goal: { fillings: true } }, false, false],
    ["a letter that is none", { ...letters, goal: { letter: "ab" } }, false, false],
    ["a row past the operands", { ...letters, goal: { number: 4 } }, false, false],
    ["a count said false", { ...letters, goal: { fillings: false } }, false, false],
    ['two "?"', { column: { ...column, result: ["?", 3] } }, true, false],
    [
      "a column that does not hold",
      { column: { sign: "+", operands: [[3], [2]], result: [6] } },
      true,
      false,
    ],
    ["a letter the column lacks", { ...letters, goal: { letter: "C" } }, true, false],
  ];

  test.each(samples)("%s: the schema %s, the kind %s", (_, scene, schema, kind) => {
    expect(sceneValid(scene)).toBe(schema);
    expect(sums.read(scene).ok).toBe(kind);
  });

  test("takes a column's moves, states and keys", () => {
    const scene = read(asked);
    const state = play(scene, sums.start(scene), fill("carry-2", 1), {
      suppose: { at: "cell-1-2", number: 4 },
    });
    expect(stateValid(state)).toBe(true);
    for (const move of sums.moves(scene, sums.start(scene))) expect(moveValid(move)).toBe(true);
    expect(moveValid(fill("cell-5-1", 1))).toBe(false);
    expect(moveValid(fill("carry-1", 1))).toBe(false);
    expect(moveValid(fill("cell-4-3", 1))).toBe(true);
    expect(keyValid(9999)).toBe(true);
    expect(keyValid([1, 7, 3])).toBe(true);
  });
});

describe("the wrong states of grade 3's lesson of missing digits", () => {
  // 1AA + A6 = 2?3: the ones filled are 7 under the letter and a ten; the whole, 5 and a hundred too.
  const key = {
    column: {
      sign: "+",
      operands: [
        [1, "A", "A"],
        ["A", 6],
      ],
      result: [2, "?", 3],
    },
    box: digits,
    choose: false,
  };
  const whole = read({ ...key, goal: { fill: true } });
  const ones = read({ ...key, goal: { fill: "column-1" } });
  const letter = (n: number, ten?: number) => [
    fill("cell-1-1", n),
    ...(ten === undefined ? [] : [fill("carry-2", ten)]),
  ];
  const filled = letter(7, 1);
  // The "?" over the ones filled, with the hundred carried and without it.
  const asked = digits.flatMap((n) => [
    [...filled, fill("cell-3-2", n)],
    [...filled, fill("cell-3-2", n), fill("carry-3", 1)],
  ]);
  const laid = (scene: Scene, moves: readonly Move[]) => play(scene, sums.start(scene), ...moves);

  test("the ones filled are one state, whatever the order, and each wrong one another, kept as read", () => {
    const right = laid(ones, filled);
    expect(laid(ones, [fill("carry-2", 1), fill("cell-2-2", 7)])).toEqual(right);
    expect(sums.meets(ones, right)).toBe(true);
    const wrong = [
      [],
      [fill("cell-1-1", 7), take("cell-2-2", 7)],
      letter(7),
      [fill("carry-2", 1)],
      letter(1, 7),
      ...[3, 6, 8, 9].flatMap((n) => [letter(n), letter(n, 1)]),
    ].map((moves) => laid(ones, moves));
    for (const state of wrong) expect(sums.meets(ones, state), JSON.stringify(state)).toBe(false);
    // The ones right with more beside them meet the step's goal, and are other states than its own.
    const more = [...asked, [...filled, fill("carry-3", 1)]].map((moves) => laid(ones, moves));
    for (const state of more) expect(sums.meets(ones, state), JSON.stringify(state)).toBe(true);
    for (const state of [...wrong, ...more]) {
      expect(state).not.toEqual(right);
      expect(new Map(Object.entries(state.filled ?? {})).size).toBe(filledOf(ones, state).size);
    }
  });

  test("the whole is met by one of the digits on the question mark, with the hundred beside it", () => {
    const met = [...asked, [...filled, fill("cell-3-2", 1), fill("carry-3", 5)]]
      .map((moves) => laid(whole, moves))
      .filter((state) => sums.meets(whole, state));
    expect(met).toEqual([laid(whole, [...filled, fill("carry-3", 1), fill("cell-3-2", 5)])]);
  });
});

describe("a product by one digit", () => {
  type Cell = number | string | null;
  const product = (number: Cell[], factor: Cell, result: Cell[], goal?: object) => ({
    column: { sign: "×", operands: [number, [factor]], result },
    box: digits,
    ...(goal === undefined ? {} : { goal }),
  });
  /** The key of grade 4's lesson of missing digits: 3? × 6 = 2*2. */
  const key = product([3, "?"], 6, [2, "*", 2], { value: "cell-1-1" });

  test("tells the digit hidden, with the digits the ones alone leave", () => {
    expect(sums.asks?.(read(key))).toMatchObject({
      value: 7,
      witness: { ends: { "cell-1-1": [2, 7] } },
    });
    const whole = sums.asks?.(read({ ...key, goal: { fill: true } }));
    expect(whole).toMatchObject({ key: "values", values: [2, 4, 7, 2] });
    // A sum has no such ends.
    expect(JSON.stringify(sums.asks?.(read(asked)))).not.toContain("ends");
  });

  test("agrees with every product tried in turn", () => {
    const cases: [Cell[], Cell, Cell[]][] = [
      [[3, "?"], 6, [2, "*", 2]],
      [[2, "?"], 8, [2, "*", 4]],
      [[7, "?"], 4, [3, "*", 4]],
      [[2, 3, 6], "?", [2, 1, 2, 4]],
      [[4, 7], "?", [3, "*", 9]],
      [["?"], 7, ["*", 1]],
      [["*", "?"], 4, [1, "*", 6]],
      [[1, "?", "*"], 5, ["*", "*", 0]],
      [["?", 2, 5], 8, [5, 0, 0, 0]],
      [["?", 5], 3, ["*", 5]],
      [[9, 9, "?"], 9, [8, 9, 9, 1]],
      [[1, "?"], 5, ["*", 0]],
    ];
    for (const [number, factor, result] of cases) {
      const fits = new Set<number>();
      const matches = (cells: Cell[], n: number, asked: number[]) => {
        const row = [...String(n)].map(Number);
        if (row.length !== cells.length) return false;
        asked.push(...row.filter((_, i) => cells[i] === "?"));
        return cells.every((cell, i) => typeof cell !== "number" || cell === row[i]);
      };
      for (let a = 1; a < 1000; a++) {
        for (const b of digits) {
          const found: number[] = [];
          if (
            matches(number, a, found) &&
            matches([factor], b, found) &&
            matches(result, a * b, found)
          ) {
            fits.add(found[0] as number);
          }
        }
      }
      const at = factor === "?" ? "cell-2-1" : `cell-1-${number.length - number.indexOf("?")}`;
      const r = sums.read(product(number, factor, result, { value: at }));
      expect(r.ok, `${number} × ${factor} = ${result}`).toBe(fits.size === 1);
      if (r.ok) expect(sums.asks?.(r.scene)).toMatchObject({ value: [...fits][0] });
    }
  });

  test("lays what a digit supposed gives, the tens carried up to 8, and rings the column that breaks", () => {
    const tried = (input: unknown, number: number) => {
      const scene = read(input);
      return supposition(
        scene,
        play(scene, sums.start(scene), { suppose: { at: "cell-1-1", number } }),
      );
    };
    const laid = (input: unknown, number: number) =>
      tried(input, number)?.forced.map((f) => [f.at, f.number]);
    expect(laid(key, 7)).toEqual([
      ["carry-2", 4],
      ["cell-3-2", 2],
      ["carry-3", 2],
    ]);
    expect(tried(key, 7)?.ring).toBe(null);
    expect(tried(key, 2)?.ring).toBe("column-3");
    // 71 × 4 = 284 breaks in front, a 0 carried over the tens; 76 × 4 = 304 holds.
    const fork = product([7, "?"], 4, [3, "*", 4], { value: "cell-1-1" });
    expect(laid(fork, 1)).toEqual([
      ["carry-2", 0],
      ["cell-3-2", 8],
      ["carry-3", 2],
    ]);
    expect(tried(fork, 1)?.ring).toBe("column-3");
    expect(laid(fork, 6)).toEqual([
      ["carry-2", 2],
      ["cell-3-2", 0],
      ["carry-3", 3],
    ]);
    expect(tried(fork, 6)?.ring).toBe(null);
    const nines = product([9, 9, "?"], 9, [8, 9, 9, 1], { value: "cell-1-1" });
    expect(laid(nines, 9)).toEqual([
      ["carry-2", 8],
      ["carry-3", 8],
      ["carry-4", 8],
    ]);
  });

  test("meets the ones and the whole of the lesson's key by their one filling alone", () => {
    const ones = read({ ...key, choose: false, goal: { fill: "column-1" } });
    const whole = read({ ...key, choose: false, goal: { fill: true } });
    expect(sums.asks?.(ones)).toMatchObject({ key: "values", values: [4, 7] });
    const meets = (scene: typeof ones, ...moves: Move[]) =>
      sums.meets(scene, play(scene, sums.start(scene), ...moves));
    // Every digit under the line and over the tens, the state each step's words answer.
    for (const digit of digits) {
      for (const tens of digits.slice(0, 9)) {
        const moves = [fill("cell-1-1", digit), fill("carry-2", tens)];
        expect(meets(ones, ...moves), `${digit} and ${tens}`).toBe(digit === 7 && tens === 4);
      }
      // The star and the hundreds are the last step's: the ones hold whatever stands there.
      const early = [fill("cell-1-1", 7), fill("carry-2", 4), fill("cell-3-2", digit)];
      const hundreds = [...early, fill("carry-3", 2)];
      expect([meets(ones, ...early), meets(ones, ...hundreds)]).toEqual([true, true]);
      expect(meets(whole, ...early), String(digit)).toBe(false);
      expect(meets(whole, ...hundreds), String(digit)).toBe(digit === 2);
    }
    expect(meets(whole, fill("cell-1-1", 7), fill("carry-2", 4), fill("carry-3", 2))).toBe(false);
  });

  test("shows its steps, the front first where it gives what is carried there, a carry of nothing left out", () => {
    const steps = solvingSteps(read(key));
    expect(steps?.map((step) => [step.at, step.number])).toEqual([
      ["carry-3", 2],
      ["cell-1-1", 7],
      ["carry-2", 4],
      ["cell-3-2", 2],
    ]);
    const plain = product([1, 2], 4, [null, null], { fill: true });
    expect(answer(read(plain))?.numbers).toEqual({ "cell-3-2": 4, "cell-3-1": 8 });
  });

  test("holds stars, letters and the count of its fillings as a sum does", () => {
    const letters = product([1, "A"], "A", [7, "A"], { letter: "A" });
    expect(sums.asks?.(read(letters))).toMatchObject({ value: 5 });
    const fillings = product([1, "*"], 5, ["*", 0], { fillings: true });
    // 10, 12, 14, 16 and 18 by 5.
    expect(sums.asks?.(read(fillings))).toMatchObject({ value: 5 });
  });

  test("keeps its widest within the kind's limits, or says that it is undecided", () => {
    const widest = read(product([null, null, null], null, [1, 7, null, 1]));
    const all = solve(figureProblem(figureOf(widest)).problem, constraintsLimit, true);
    expect("undecided" in all || all.work <= constraintsLimit).toBe(true);
    const graph = stateGraph(sums, { ...key, choose: false }, "0");
    if (!graph.ok) throw new Error(graph.undecided);
    expect(graph.graph.nodes.length).toBeLessThan(limit / 20);
    expect(graph.graph.work).toBeLessThan(workLimit / 20);
  });

  test("refuses what no such column holds", () => {
    const at = (input: unknown) => errorsOf(input).map((error) => error.path);
    expect(at(product([1, 2, 3, 4], 2, [2, 4, 6, 8]))).toEqual(["/column/operands/0"]);
    const wide = {
      sign: "×",
      operands: [
        [1, 2],
        [1, 2],
      ],
      result: [1, 4, 4],
    };
    expect(at({ column: wide })).toEqual(["/column/operands/1"]);
    const three = { sign: "×", operands: [[2], [2], [2]], result: [8] };
    expect(at({ column: three })).toEqual(["/column/operands"]);
    expect(errorsOf(product([1, 2], 5, [6, 1]))).toEqual([
      { path: "/column/result", message: "the product of the operands, 60" },
    ]);
    // The ones given whole hold or not, whatever the "?" is, with a goal and without.
    const ones = product(["?", 4], 3, [7, 3]);
    expect(errorsOf(ones)).toEqual([
      { path: "/column/result/1", message: "the ones of the product, 2" },
    ]);
    expect(sums.read(product(["?", 4], 3, [7, 2], { value: "cell-1-2" })).ok).toBe(true);
    // 7 times nothing ends in 1 and stays one digit.
    expect(at(product(["?"], 7, [1], { value: "cell-1-1" }))).toEqual(["/goal/value"]);
  });
});
