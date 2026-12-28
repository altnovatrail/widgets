// The table of numbers — the sheet's numbers, the counter, the sieve and their goals —, by the kind
// as the registry assembles it: what the scene vectors hold case by case, here rule by rule, with
// the errors of their reading.
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { cells } from "./index.ts";
import type { Scene } from "./kind.ts";
import { registry } from "./registry.ts";
import type { State } from "./sheet.ts";
import { isLeft } from "./sieve.ts";

function read(input: unknown): Scene {
  const r = cells.read(input);
  if (!r.ok) {
    throw new Error(JSON.stringify(r.errors));
  }
  return r.scene;
}

const errorsOf = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};

const table = (rows: number, cols: number, first: number, more: object = {}) => ({
  rows,
  cols,
  numbers: { first },
  ...more,
});

const counted = (cell: string): State => ({ marks: {}, counter_at: cell });

/** The measure the scene's goal asks of a state. */
function measure(scene: Scene, state: State): number {
  const asks = cells.asks?.(scene);
  if (asks?.key !== "max") {
    throw new Error("the goal asks a maximum");
  }
  return asks.measure(state);
}

describe("the table of numbers", () => {
  test("is in the registry", () => {
    expect(registry.operations.map((op) => op.name)).toEqual(
      expect.arrayContaining(["counter", "sieve"]),
    );
    expect(registry.goals.map((goal) => goal.name)).toEqual(
      expect.arrayContaining(["number_at", "counter_in", "counter_missed", "sieve_least"]),
    );
  });

  test("of the numbers to 100 in rows of 4 is a graph of a counter's 100 cells, within the limit", () => {
    const scene = {
      sheet: table(25, 4, 1),
      operations: { counter: { cell: "A1", steps: [1, -1, 4, -4] } },
      goal: { counter_in: {} },
    };
    expect(proofJson(prove(cells, scene, "0"))).toMatchObject({ key: 100, asks: "count" });
  });

  test("numbers the sheet from its first number, and refuses numbers it cannot read", () => {
    expect(read({ sheet: table(2, 3, 7), operations: {} }).sheet.first).toBe(7);
    expect(read({ sheet: { rows: 2, cols: 3 }, operations: {} }).sheet.first).toBeUndefined();
    expect(errorsOf({ sheet: { rows: 2, cols: 3, numbers: {} }, operations: {} })).toEqual([
      { path: "/sheet/numbers", message: 'the member "first" is missing' },
    ]);
    expect(errorsOf({ sheet: table(2, 3, -1), operations: {} })).toEqual([
      { path: "/sheet/numbers/first", message: "a whole number from 0 to 9999" },
    ]);
  });
});

describe("the number in a cell", () => {
  test("is the key, read off the one state of a table to look at", () => {
    const scene = { sheet: table(13, 7, 1), operations: {}, goal: { number_at: { cell: "M5" } } };
    const s = read(scene);
    expect(cells.meets(s, cells.start(s))).toBe(true);
    expect(proofJson(prove(cells, scene, "0"))).toMatchObject({ key: 89, asks: "max" });
  });

  test("needs a table, a cell of it, and no hole", () => {
    expect(
      errorsOf({
        sheet: { rows: 2, cols: 2 },
        operations: {},
        goal: { number_at: { cell: "A1" } },
      }),
    ).toEqual([
      { path: "/goal/number_at", message: "the sheet gives no numbers: no cell holds one to read" },
    ]);
    expect(
      errorsOf({
        sheet: table(2, 2, 1, { holes: ["B2"] }),
        operations: {},
        goal: { number_at: { cell: "B2" } },
      }),
    ).toEqual([{ path: "/goal/number_at/cell", message: "a hole: its number is cut out" }]);
    expect(errorsOf({ sheet: table(2, 2, 1), operations: {}, goal: { number_at: {} } })).toEqual([
      { path: "/goal/number_at", message: 'the member "cell" is missing' },
    ]);
  });
});

describe("the counter", () => {
  const scene = (steps: number[], more: object = {}) =>
    read({ sheet: table(2, 5, 1, more), operations: { counter: { cell: "A1", steps } } });

  test("starts on its cell and counts on or back by its steps, past a row's end", () => {
    const s = scene([4, -1]);
    expect(cells.start(s)).toEqual(counted("A1"));
    const on = cells.play(s, counted("A1"), { counter: { to: "A5" } }, { version: 0, seed: "0" });
    expect(on).toEqual({ ok: true, state: counted("A5") });
    const past = cells.play(s, counted("A5"), { counter: { to: "B4" } }, { version: 1, seed: "0" });
    expect(past).toEqual({ ok: true, state: counted("B4") });
    const back = cells.play(s, counted("B1"), { counter: { to: "A5" } }, { version: 1, seed: "0" });
    expect(back).toEqual({ ok: true, state: counted("A5") });
  });

  test("lists its moves in reading order, off the sheet and the holes left out", () => {
    const s = scene([3, -1, 1], { holes: ["A4"] });
    expect(cells.moves(s, counted("A1"))).toEqual([{ counter: { to: "A2" } }]);
    expect(cells.moves(s, counted("B5"))).toEqual([{ counter: { to: "B4" } }]);
    expect(cells.moves(s, counted("A3"))).toEqual([
      { counter: { to: "A2" } },
      { counter: { to: "B1" } },
    ]);
    expect(cells.moves(s, counted("A4"))).toEqual([]);
    expect(cells.moves(s, { marks: {} })).toEqual([]);
  });

  test("refuses a cell off the sheet, a state with no counter, a hole and a step not its own", () => {
    const s = scene([2], { holes: ["A3"] });
    const at = { version: 0, seed: "0" };
    const play = (state: State, move: unknown) =>
      cells.play(s, state, { counter: move } as never, at);
    expect(play(counted("A1"), { to: "C1" })).toEqual({ ok: false, reason: "no-cell" });
    expect(play(counted("A1"), { to: "A2", by: 1 })).toEqual({ ok: false, reason: "no-cell" });
    expect(play(counted("A1"), "A2")).toEqual({ ok: false, reason: "no-cell" });
    expect(play({ marks: {} }, { to: "A2" })).toEqual({ ok: false, reason: "no-piece" });
    expect(play(counted("Z9"), { to: "A2" })).toEqual({ ok: false, reason: "no-piece" });
    expect(play(counted("A3"), { to: "A5" })).toEqual({ ok: false, reason: "no-piece" });
    expect(play(counted("A1"), { to: "A3" })).toEqual({ ok: false, reason: "hole" });
    expect(play(counted("A1"), { to: "A2" })).toEqual({ ok: false, reason: "not-its-move" });
    expect(play(counted("A1"), { to: "A1" })).toEqual({ ok: false, reason: "not-its-move" });
  });

  test("needs a table, a cell of it that is no hole, and steps of some numbers, none twice", () => {
    const op = (sheet: object, counter: unknown) => errorsOf({ sheet, operations: { counter } });
    expect(op({ rows: 2, cols: 2 }, { cell: "A1", steps: [1] })).toEqual([
      {
        path: "/operations/counter",
        message: "the sheet gives no numbers: a counter counts along them",
      },
    ]);
    expect(op(table(2, 2, 1, { holes: ["A1"] }), { cell: "A1", steps: [1] })).toEqual([
      { path: "/operations/counter/cell", message: "a hole: the counter stands on no hole" },
    ]);
    expect(op(table(2, 2, 1), { cell: "C1", steps: [1, 1, 0, 700, "a"] })).toEqual([
      { path: "/operations/counter/cell", message: "no cell C1 on a sheet of 2 × 2" },
      { path: "/operations/counter/steps/1", message: "a step given twice" },
      { path: "/operations/counter/steps/2", message: "a step of no number moves nothing" },
      { path: "/operations/counter/steps/3", message: "a whole number from -675 to 675" },
      { path: "/operations/counter/steps/4", message: "a whole number from -675 to 675" },
    ]);
    expect(op(table(2, 2, 1), { cell: "A1", steps: [] })).toEqual([
      { path: "/operations/counter/steps", message: "an array of at least 1 items" },
    ]);
    expect(op(table(2, 2, 1), { cell: "A1" })).toEqual([
      { path: "/operations/counter", message: 'the member "steps" is missing' },
    ]);
  });
});

describe("the goals of the counter", () => {
  const scene = (goal: unknown, steps: number[] = [4], sheet: object = table(16, 4, 40)) =>
    read({ sheet, operations: { counter: { cell: "A1", steps } }, goal });

  test("count the numbers of a range the counter stands on", () => {
    const s = scene({ counter_in: { least: 44, most: 100 } });
    expect(cells.meets(s, counted("A1"))).toBe(false);
    expect(cells.meets(s, counted("B1"))).toBe(true);
    expect(cells.meets(s, counted("P1"))).toBe(true);
    expect(cells.meets(s, counted("P2"))).toBe(false);
    expect(cells.meets(s, { marks: {} })).toBe(false);
    expect(cells.asks?.(s)).toEqual({ key: "count" });
    const whole = scene({ counter_in: {} });
    expect(cells.meets(whole, counted("A1"))).toBe(true);
    expect(
      proofJson(prove(cells, { ...wholeScene(), goal: { counter_in: {} } }, "0")),
    ).toMatchObject({ key: 16, asks: "count" });
  });

  test("ask the greatest number the counter never stands on, read before one it does", () => {
    const s = scene({ counter_missed: {} }, [3, 8], table(10, 3, 0));
    expect(cells.meets(s, counted("A1"))).toBe(false);
    expect(cells.meets(s, counted("A2"))).toBe(false);
    expect(cells.meets(s, counted("C3"))).toBe(true);
    expect(cells.meets(s, counted("E3"))).toBe(true);
    expect(cells.meets(s, counted("F1"))).toBe(false);
    expect(cells.meets(s, { marks: {} })).toBe(false);
    expect(measure(s, counted("E3"))).toBe(13);
  });

  test("ask it on a table with no hole whose last number the counter stands on", () => {
    const missed = (sheet: object, steps: number[]) =>
      errorsOf({
        sheet,
        operations: { counter: { cell: "A1", steps } },
        goal: { counter_missed: {} },
      });
    // From 0 by 3 and 8, 13 is missed and 14 reached; a table to 13 would end on the missed one.
    expect(missed(table(7, 2, 0), [3, 8])).toEqual([
      {
        path: "/goal/counter_missed",
        message:
          "the counter never stands on the table's last number: the greatest missed is past it",
      },
    ]);
    expect(missed(table(10, 3, 0, { holes: ["G3"] }), [3, 8])).toEqual([
      {
        path: "/goal/counter_missed",
        message: "a table with holes: a number cut out is no sum missed",
      },
    ]);
    expect(missed(table(5, 3, 0), [3, 8])).toEqual([]);
  });

  test("need the counter alone, and a range whose least is no more than its greatest", () => {
    const goalErrors = (operations: object, goal: object) =>
      errorsOf({ sheet: table(2, 2, 1), operations, goal });
    expect(goalErrors({}, { counter_in: {} })).toEqual([
      {
        path: "/goal/counter_in",
        message: "the scene allows no operation counter, so nothing stands on a number",
      },
    ]);
    expect(goalErrors({}, { counter_missed: {} })).toEqual([
      {
        path: "/goal/counter_missed",
        message: "the scene allows no operation counter, so no number is missed",
      },
    ]);
    const both = { counter: { cell: "A1", steps: [1] }, paint: { color: "red" } };
    expect(goalErrors(both, { counter_missed: {} })).toEqual([
      {
        path: "/goal/counter_missed",
        message:
          "the scene allows paint beside counter: the goal's states are to be the counter's cells",
      },
    ]);
    const alone = { counter: { cell: "A1", steps: [1] } };
    expect(goalErrors(alone, { counter_in: { least: 3, most: 2, more: 1 } })).toEqual([
      { path: "/goal/counter_in/more", message: "no member of this name is allowed here" },
      { path: "/goal/counter_in/least", message: "no more than the greatest number" },
    ]);
    expect(goalErrors(alone, { counter_in: { least: -1, most: 99_999 } })).toEqual([
      { path: "/goal/counter_in/least", message: "a whole number from 0 to 10674" },
      { path: "/goal/counter_in/most", message: "a whole number from 0 to 10674" },
    ]);
    expect(goalErrors(alone, { counter_missed: { more: 1 } })).toEqual([
      { path: "/goal/counter_missed/more", message: "no member of this name is allowed here" },
    ]);
    // A counter whose own parameters fail is refused for them alone.
    const failed = { counter: { cell: "A1", steps: [0] }, paint: { color: "red" } };
    expect(goalErrors(failed, { counter_missed: {} })).toEqual([
      { path: "/operations/counter/steps/0", message: "a step of no number moves nothing" },
    ]);
    expect(goalErrors(failed, { counter_in: {} })).toEqual([
      { path: "/operations/counter/steps/0", message: "a step of no number moves nothing" },
    ]);
  });
});

function wholeScene() {
  return {
    sheet: table(16, 4, 40),
    operations: { counter: { cell: "A1", steps: [4] } },
  };
}

describe("the sieve", () => {
  const options = { by: [2, 3], left: 1 };
  const scene = (sieve: unknown = options, goal?: unknown) =>
    read({
      sheet: table(3, 4, 1, { holes: ["A1"] }),
      operations: { sieve },
      ...(goal === undefined ? {} : { goal }),
    });
  const sieved = (...by: number[]): State => ({ marks: {}, sieve: by });
  const at = { version: 0, seed: "0" };

  test("keeps the widths counted out by, ascending", () => {
    const s = scene();
    expect(cells.start(s)).toEqual(sieved());
    expect(cells.play(s, sieved(), { sieve: { by: 3 } }, at)).toEqual({
      ok: true,
      state: sieved(3),
    });
    expect(cells.play(s, sieved(3), { sieve: { by: 2 } }, at)).toEqual({
      ok: true,
      state: sieved(2, 3),
    });
    expect(cells.moves(s, sieved())).toEqual([{ sieve: { by: 2 } }, { sieve: { by: 3 } }]);
    expect(cells.moves(s, sieved(2))).toEqual([{ sieve: { by: 3 } }]);
    expect(cells.moves(s, { marks: {} })).toEqual([]);
  });

  test("refuses a width not given, one counted out, and a state with no sieve", () => {
    const s = scene();
    const play = (state: State, move: unknown) =>
      cells.play(s, state, { sieve: move } as never, at);
    expect(play(sieved(), { by: 4 })).toEqual({ ok: false, reason: "no-width" });
    expect(play(sieved(), { by: 2, more: 1 })).toEqual({ ok: false, reason: "no-width" });
    expect(play(sieved(), 2)).toEqual({ ok: false, reason: "no-width" });
    expect(play(sieved(2), { by: 2 })).toEqual({ ok: false, reason: "counted" });
    expect(play({ marks: {} }, { by: 2 })).toEqual({ ok: false, reason: "no-sieve" });
    expect(play(sieved(3, 2), { by: 2 })).toEqual({ ok: false, reason: "no-sieve" });
    expect(play(sieved(5), { by: 2 })).toEqual({ ok: false, reason: "no-sieve" });
    expect(play({ marks: {}, sieve: ["2"] }, { by: 3 })).toEqual({ ok: false, reason: "no-sieve" });
  });

  test("of primes crosses out what a width goes into but itself, and 1 from the start", () => {
    const s = read({
      sheet: table(3, 4, 1),
      operations: { sieve: { by: [2, 3], primes: true } },
      goal: { sieve_least: {} },
    });
    expect(measure(s, sieved())).toBe(2);
    expect(measure(s, sieved(2, 3))).toBe(2);
    const after = { by: [2, 3], left: 0, primes: true } as const;
    const left = Array.from({ length: 12 }, (_, i) => i + 1).filter((n) =>
      isLeft(after, [2, 3], n),
    );
    expect(left).toEqual([2, 3, 5, 7, 11]);
    expect(isLeft(after, [], 1)).toBe(false);
    const op = (sieve: unknown) => errorsOf({ sheet: table(2, 2, 1), operations: { sieve } });
    expect(op({ by: [2], primes: false })).toEqual([
      { path: "/operations/sieve/primes", message: "true, or left out" },
    ]);
    expect(op({ by: [2], left: 0, primes: true })).toEqual([
      {
        path: "/operations/sieve/primes",
        message: "no primes beside left: a prime leaves any remainder",
      },
    ]);
  });

  test("needs a table, widths none twice, and a remainder left below every width", () => {
    const op = (sheet: object, sieve: unknown) => errorsOf({ sheet, operations: { sieve } });
    expect(op({ rows: 2, cols: 2 }, { by: [2] })).toEqual([
      { path: "/operations/sieve", message: "the sheet gives no numbers: a sieve counts them out" },
    ]);
    expect(op(table(2, 2, 1), { by: [2, 2, 1], left: 2 })).toEqual([
      { path: "/operations/sieve/by/1", message: "a width given twice" },
      { path: "/operations/sieve/by/2", message: "a whole number from 2 to 10674" },
      { path: "/operations/sieve/left", message: "less than every width: no remainder reaches it" },
    ]);
    expect(op(table(2, 2, 1), { by: [2], left: -1 })).toEqual([
      { path: "/operations/sieve/left", message: "a whole number from 0 to 10674" },
    ]);
    expect(op(table(2, 2, 1), {})).toEqual([
      { path: "/operations/sieve", message: 'the member "by" is missing' },
    ]);
    expect(read({ sheet: table(2, 2, 1), operations: { sieve: { by: [2] } } }).operations).toEqual([
      expect.objectContaining({ options: { by: [2], left: 0 } }),
    ]);
  });

  test("asks the least number left above the goal's, at its greatest", () => {
    const s = scene(options, { sieve_least: { above: 1 } });
    // 1 is a hole, so 2 is the least number left before any width.
    expect(measure(s, sieved())).toBe(2);
    expect(measure(s, sieved(2))).toBe(3);
    expect(measure(s, sieved(2, 3))).toBe(7);
    expect(cells.meets(s, sieved(2, 3))).toBe(true);
    expect(cells.meets(s, { marks: {} })).toBe(false);
    const any = scene({ by: [2], left: 0 }, { sieve_least: {} });
    expect(measure(any, sieved())).toBe(2);
    expect(measure(any, sieved(2))).toBe(2);
    // Counted out by 5 with 1 left, only 6 and 11 of 2 to 12 are left; by 7 too, none is, and the
    // key would be 6, a number the statement's sieve does not leave.
    expect(
      errorsOf({
        sheet: table(3, 4, 1, { holes: ["A1"] }),
        operations: { sieve: { by: [5, 7], left: 1 } },
        goal: { sieve_least: { above: 1 } },
      }),
    ).toEqual([
      {
        path: "/goal/sieve_least",
        message: "no number of the table above it is left once every width is counted out",
      },
    ]);
  });

  test("of primes counts out by widths below a table begun late, and leaves its primes", () => {
    const late = (by: number[], more: object = { primes: true }) =>
      errorsOf({ sheet: table(3, 3, 91), operations: { sieve: { by, ...more } } });
    expect(late([2, 3, 5, 7])).toEqual([]);
    // Past the table's last number none is a width, nor below its first where any remainder is left.
    expect(late([101]).map(({ path }) => path)).toEqual(["/operations/sieve/by/0"]);
    expect(late([7], {}).map(({ path }) => path)).toEqual(["/operations/sieve/by/0"]);
    const s = read({
      sheet: table(3, 3, 91),
      operations: { sieve: { by: [2, 3, 5, 7], primes: true } },
      goal: { sieve_least: {} },
    });
    expect(
      [[], [2], [2, 3], [2, 3, 5], [2, 3, 5, 7]].map((by) => measure(s, sieved(...by))),
    ).toEqual([91, 91, 91, 91, 97]);
  });

  test("counts out by numbers of the table alone, none on a hole", () => {
    expect(
      errorsOf({
        sheet: table(2, 5, 3, { holes: ["A2"] }),
        operations: { sieve: { by: [2, 4, 13, 5] } },
      }),
    ).toEqual([
      {
        path: "/operations/sieve/by/0",
        message: "a number of the table, no hole: a tap on it counts out by it",
      },
      {
        path: "/operations/sieve/by/1",
        message: "a number of the table, no hole: a tap on it counts out by it",
      },
      {
        path: "/operations/sieve/by/2",
        message: "a number of the table, no hole: a tap on it counts out by it",
      },
    ]);
  });

  test("needs the sieve, and a number above the table's least", () => {
    const goalErrors = (operations: object, goal: object) =>
      errorsOf({ sheet: table(2, 2, 1), operations, goal });
    expect(goalErrors({}, { sieve_least: {} })).toEqual([
      {
        path: "/goal/sieve_least",
        message: "the scene allows no operation sieve, so nothing is left",
      },
    ]);
    expect(goalErrors({ sieve: { by: [2] } }, { sieve_least: { above: -1 } })).toEqual([
      { path: "/goal/sieve_least/above", message: "a whole number from 0 to 10674" },
    ]);
    // A sieve whose own parameters fail is refused for them alone.
    expect(goalErrors({ sieve: { by: [1] } }, { sieve_least: {} })).toEqual([
      { path: "/operations/sieve/by/0", message: "a whole number from 2 to 10674" },
    ]);
    expect(
      errorsOf({
        sheet: { rows: 2, cols: 2 },
        operations: { sieve: { by: [2] } },
        goal: { sieve_least: {} },
      }),
    ).toEqual([
      { path: "/operations/sieve", message: "the sheet gives no numbers: a sieve counts them out" },
    ]);
  });
});
