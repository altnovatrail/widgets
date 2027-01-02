// The pictures of sums that take the whole panel: what their keys are read off, against a count of
// every laying or every set of numbers made here by brute force; what each refuses to read; what a
// state given from outside counts for; how a move plays; the states their graphs hold; and that the
// kind's schema takes and refuses what the kind does, but for what a schema cannot say.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { prove, stateGraph } from "../../cores/search.ts";
import { limit, sums, workLimit } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { setsByTwos, toldBy } from "./lines.ts";
import { offered, parts } from "./parts.ts";
import { sumsSchema } from "./schema.ts";
import { answer, solvingSteps } from "./showings.ts";
import { linesOf } from "./tally.ts";

const read = (input: unknown): Scene => {
  const r = sums.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errorsOf = (input: unknown): readonly string[] => {
  const r = sums.read(input);
  return r.ok ? [] : r.errors.map(({ path }) => path);
};
const keyOf = (input: unknown): unknown => {
  const proof = prove(sums, input as never, "0");
  if ("undecided" in proof) throw new Error(JSON.stringify(proof));
  return proof.key;
};
const at = { version: 0, seed: "0" };
const play = (scene: Scene, ...moves: unknown[]): State =>
  moves.reduce<State>((state, move) => {
    const played = sums.play(scene, state, move as Move, at);
    if (!played.ok) throw new Error(`${JSON.stringify(move)}: ${played.reason}`);
    return played.state;
  }, sums.start(scene));
const refusal = (scene: Scene, state: State, move: unknown): string | null => {
  const played = sums.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};
const ids = (input: unknown, hidden: readonly string[] = []): readonly string[] =>
  parts(read(input), hidden).map(({ id }) => id);

const key = { numbers: ["ABC", "AB", "A"], sum: 745, worth: true };
const row = { cells: [null, 4, null, null, null, 7, null, null, null], frame: 3, sum: 20 };
const ring = { places: 5, by: "ring", sums: [8, 11, 9, 12, 13] };
const to = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe("digits with their weights", () => {
  test("have the key every laying of digits gives", () => {
    for (const [numbers, sum] of [
      [["ABC", "AB", "A"], 745],
      [["ABC", "BC", "C"], 186],
      [["AB", "A", "B"], 82],
      [["AB", "BA", "BA"], 186],
    ] as const) {
      const letters = [...new Set(numbers.join(""))];
      const found = new Set<number>();
      for (let n = 0; n < 10 ** letters.length; n += 1) {
        const digits = String(n).padStart(letters.length, "0");
        const made = numbers.map((number) =>
          [...number].map((letter) => digits[letters.indexOf(letter)]).join(""),
        );
        if (made.some((one) => one.length > 1 && one.startsWith("0"))) continue;
        if (made.reduce((all, one) => all + Number(one), 0) === sum) found.add(Number(made[0]));
      }
      expect([...found]).toHaveLength(1);
      expect(keyOf({ weights: { numbers, sum }, goal: { number: 1 } })).toBe([...found][0]);
    }
  });

  test("make the largest and the smallest sum the cards do", () => {
    const row = { numbers: ["AB", "BC"], cards: [3, 5, 8] };
    expect(keyOf({ weights: row, goal: { largest: true } })).toBe(141);
    expect(keyOf({ weights: row, goal: { smallest: true } })).toBe(91);
    // Two layings that reach it are both in the witness, and the goal is met by either.
    const scene = read({
      weights: { numbers: ["AB", "BC", "CD"], cards: [1, 3, 6, 8] },
      goal: { largest: true },
    });
    const lay = (...digits: number[]) =>
      play(
        scene,
        ...digits.map((digit, i) => ({ weights: { lay: { letter: "ABCD"[i], digit } } })),
      );
    expect(sums.meets(scene, lay(3, 8, 6, 1))).toBe(true);
    expect(sums.meets(scene, lay(3, 6, 8, 1))).toBe(true);
    expect(sums.meets(scene, lay(6, 3, 8, 1))).toBe(false);
  });

  test("ask the weight of a letter, and every letter's", () => {
    const weights = { ...key, worth: [1, 10, 11, 100, 111] };
    expect(keyOf({ weights, goal: { worth: "B" } })).toBe(11);
    expect(keyOf({ weights, goal: { worth: true } })).toEqual([111, 11, 1]);
    const scene = read({ weights, goal: { worth: "B" } });
    expect(sums.meets(scene, play(scene, { weights: { weigh: { letter: "B", worth: 11 } } }))).toBe(
      true,
    );
  });

  test("refuse what is no scene of theirs, each at its path", () => {
    const of = (more: object, goal?: object) =>
      errorsOf({ weights: { ...key, ...more }, ...(goal === undefined ? {} : { goal }) });
    expect(of({ numbers: [] })).toEqual(["/weights/numbers"]);
    expect(of({ numbers: ["ab"] })).toEqual(["/weights/numbers"]);
    expect(of({ numbers: ["ABC", "ABC", "ABC", "AB"] })).toEqual(["/weights/numbers"]);
    expect(of({ numbers: ["ABCDE"] })).toEqual(["/weights/numbers"]);
    expect(of({ worth: false })).toEqual(["/weights/worth"]);
    expect(of({ worth: [1, 1] })).toEqual(["/weights/worth"]);
    expect(of({ sum: -1 })).toEqual(["/weights/sum"]);
    expect(of({ cards: [1, 2] })).toEqual(["/weights/cards"]);
    expect(of({}, { letter: "D" })).toEqual(["/goal/letter"]);
    expect(of({}, { number: 4 })).toEqual(["/goal/number"]);
    expect(of({}, { "hidden-sum": 5 })).toEqual(["/goal/hidden-sum"]);
    expect(of({}, { worth: true })).toEqual(["/goal/worth"]);
    expect(of({}, { largest: true })).toEqual(["/goal/largest"]);
    expect(of({}, { cell: 1 })).toEqual(["/goal"]);
    expect(of({}, { letter: "A", number: 1 })).toEqual(["/goal"]);
    expect(of({ worth: [1, 11, 111] }, { letter: "A" })).toEqual(["/goal/letter"]);
    expect(errorsOf({ weights: { numbers: ["AB"] }, goal: { letter: "A" } })).toEqual([
      "/goal/letter",
    ]);
    // Cards of 0 alone begin no number.
    expect(
      errorsOf({ weights: { numbers: ["A", "AB", "BA"], cards: [0, 1] }, goal: { largest: true } }),
    ).toEqual(["/goal/largest"]);
    expect(errorsOf({ weights: key, box: [1] })).toEqual(["/box"]);
    expect(errorsOf({ weights: 5 })).toEqual(["/weights"]);
  });

  test("read a state from outside by what a move could write", () => {
    const scene = read({ weights: { numbers: ["AB", "B"], cards: [0, 3, 5] } });
    const lay = { weights: { lay: { letter: "B", digit: 5 } } };
    const laidAfter = (weights: Json) => {
      const played = sums.play(scene, { weights }, lay as Move, at);
      return played.ok ? played.state : played.reason;
    };
    const only = { weights: { laid: { B: 5 } } };
    expect(laidAfter({ laid: { A: 0 } })).toEqual(only);
    expect(laidAfter({ laid: { A: 7 } })).toEqual(only);
    expect(laidAfter({ laid: { A: "3" } })).toEqual(only);
    expect(laidAfter(null)).toEqual(only);
    expect(laidAfter({ laid: { A: 3, B: 3 } })).toEqual({ weights: { laid: { A: 3, B: 5 } } });
  });

  test("hold a graph within the limits at their largest", () => {
    for (const input of [
      { weights: { numbers: ["ABC"], sum: 999 }, goal: { number: 1 } },
      { weights: { numbers: ["ABCD", "E"], cards: [1, 2, 3, 4, 5] }, goal: { largest: true } },
      {
        weights: { numbers: ["ABC", "BC", "C"], sum: 186, worth: [1, 2, 3, 10, 20, 100] },
        goal: { worth: true },
      },
      // Four letters, whose weights are written and no digit laid.
      {
        weights: { numbers: ["ABCD", "ABC", "AB", "A"], worth: [1111, 111, 11, 1, 1000, 10000] },
        goal: { worth: true },
      },
    ]) {
      const result = stateGraph(sums, input, at.seed);
      if (!result.ok) throw new Error(JSON.stringify(input));
      const { graph } = result;
      expect(graph.nodes.length).toBeLessThan(limit);
      expect(graph.work).toBeLessThan(workLimit);
    }
  });
});

describe("a frame along a row", () => {
  test("gives a cell what every row of whole numbers that holds the clues does", () => {
    // Every row of six cells from 0 to 12 with the frame's three told is its first three cells.
    for (const cells of [
      [2, null, null, null, 5, null],
      [null, 4, null, 6, null, null],
    ]) {
      const found = new Set<number>();
      for (let a = 0; a <= 12; a += 1) {
        for (let b = 0; a + b <= 12; b += 1) {
          const own = [a, b, 12 - a - b];
          if (cells.every((n, i) => n === null || n === own[i % 3])) found.add(own[2] as number);
        }
      }
      expect([...found]).toHaveLength(1);
      expect(keyOf({ window: { cells, frame: 3, sum: 12 }, goal: { cell: 6 } })).toBe(
        [...found][0],
      );
    }
  });

  test("reads a cell off the whole row, off a ring and off a product", () => {
    const empty = (n: number): null[] => Array.from({ length: n }, () => null);
    expect(
      keyOf({ window: { cells: empty(7), frame: 3, sum: 12, total: 31 }, goal: { cell: 4 } }),
    ).toBe(7);
    expect(
      keyOf({ window: { cells: empty(8), frame: 3, sum: 15, ring: true }, goal: { cell: 3 } }),
    ).toBe(5);
    // A ring of nine holds three classes still, each once in a frame of three.
    expect(
      keyOf({
        window: { cells: [1, 2, ...empty(7)], frame: 3, sum: 9, ring: true },
        goal: { cell: 9 },
      }),
    ).toBe(6);
    expect(
      keyOf({
        window: { cells: [3, null, null, null, null, 5, null], frame: 3, product: 60 },
        goal: { cell: 2 },
      }),
    ).toBe(4);
    // Two frames and the two cells past them: those two make 5, so the third of a frame 7.
    expect(
      keyOf({ window: { cells: empty(8), frame: 3, sum: 12, total: 29 }, goal: { cell: 6 } }),
    ).toBe(7);
  });

  test("refuses what is no scene of its own, each at its path", () => {
    const of = (more: object, goal?: object) =>
      errorsOf({ window: { ...row, ...more }, ...(goal === undefined ? {} : { goal }) });
    expect(of({ cells: [1, 2, 3] })).toEqual(["/window/cells"]);
    expect(of({ cells: [1, "?", 3, 4] })).toEqual(["/window/cells"]);
    expect(of({ frame: 5 })).toEqual(["/window/frame"]);
    expect(of({ cells: [null, null, null, null], frame: 4 })).toEqual(["/window/frame"]);
    expect(of({ product: 60 })).toEqual(["/window/product"]);
    expect(of({ sum: "20" })).toEqual(["/window/sum"]);
    expect(of({ ring: false })).toEqual(["/window/ring"]);
    expect(of({ ring: true, total: 60 })).toEqual(["/window/total"]);
    expect(of({ sum: undefined, product: 60, ring: true })).toEqual(["/window/ring"]);
    expect(of({ sum: undefined, total: 60 })).toEqual(["/window/total"]);
    expect(of({ numbers: [1, 1] })).toEqual(["/window/numbers"]);
    expect(of({ total: 61 })).toEqual(["/window"]);
    expect(of({ sum: undefined, product: 60 })).toEqual(["/window"]);
    expect(of({}, { cell: 2 })).toEqual(["/goal/cell"]);
    expect(of({}, { cell: 12 })).toEqual(["/goal/cell"]);
    expect(of({}, { fill: false })).toEqual(["/goal/fill"]);
    expect(of({}, { fill: true })).toEqual(["/window/numbers"]);
    expect(of({ cells: [1, 2, 3, 1], sum: 6 }, { fill: true })).toEqual(["/goal/fill"]);
    // A ring's frame that holds each class twice adds up to an even number.
    const ring = { cells: [null, null, null, null, null, null], frame: 4, ring: true };
    expect(errorsOf({ window: { ...ring, sum: 9 } })).toEqual(["/window"]);
    expect(errorsOf({ window: { ...ring, sum: 10 } })).toEqual([]);
    expect(errorsOf({ window: 5 })).toEqual(["/window"]);
  });

  test("leads from any state to its goal a step at a time, the number nearest carried", () => {
    const scene = read({
      window: { ...row, numbers: to(9) },
      goal: { cell: 7 },
    });
    let state = play(scene, { window: { write: { cell: 7, number: 3 } } });
    const taken: unknown[] = [];
    for (let n = 0; n < 5; n += 1) {
      const [move] = sums.moves(scene, state);
      if (move === undefined) break;
      taken.push(move);
      const played = sums.play(scene, state, move, at);
      if (!played.ok) throw new Error(played.reason);
      state = played.state;
    }
    expect(taken).toEqual([
      { window: { carry: { from: 2, to: 5 } } },
      { window: { write: { cell: 7, number: 9 } } },
    ]);
    expect(sums.meets(scene, state)).toBe(true);
  });

  test("reads a state from outside by what a move could write", () => {
    const scene = read({ window: row });
    const on = (window: Json) => {
      const played = sums.play(scene, { window }, { window: { slide: "on" } }, at);
      return played.ok ? played.state : played.reason;
    };
    expect(on(5)).toEqual({ window: { at: 2, written: {} } });
    expect(on({ at: 99, written: { "cell-2": 5, "cell-3": -1, "cell-4": 6 } })).toEqual({
      window: { at: 2, written: { "cell-4": 6 } },
    });
    expect(on({ at: 1, supposed: { cell: 2, number: 1 } })).toEqual({
      window: { at: 2, written: {} },
    });
  });
});

describe("a tally of sums", () => {
  /** Every set of numbers from 0 to a bound whose sums are those told, in any order or in theirs. */
  const sets = (places: number, by: "ring" | "twos" | "threes", told: number[], most: number) => {
    const lines = linesOf(places, by);
    const wanted = by === "twos" ? [...told].sort((a, b) => a - b) : told;
    const found: number[][] = [];
    const numbers: number[] = [];
    const next = (): void => {
      if (numbers.length === places) {
        const made = lines.map((of) => of.reduce((all, i) => all + (numbers[i] as number), 0));
        if (by === "twos") made.sort((a, b) => a - b);
        if (made.every((sum, i) => sum === wanted[i])) found.push([...numbers]);
        return;
      }
      for (let n = 0; n <= most; n += 1) {
        numbers.push(n);
        next();
        numbers.pop();
      }
    };
    next();
    return found;
  };

  test("can be just where some set of whole numbers makes the sums", () => {
    let can = 0;
    for (const [places, by, all] of [
      [3, "twos", 3],
      [4, "ring", 4],
      [4, "threes", 4],
      [3, "ring", 3],
    ] as const) {
      for (let code = 0; code < 4 ** all; code += 1) {
        const told = Array.from({ length: all }, (_, i) => 1 + (Math.floor(code / 4 ** i) % 4) * 2);
        // Half the codes take even sums, so that the parity alone does not settle them.
        const given = told.map((sum, i) => (code % 3 === i ? sum + 1 : sum));
        const scene = { tally: { places, by, sums: given }, goal: { possible: true } };
        const exists = sets(places, by, given, 8).length > 0;
        const errors = errorsOf(scene);
        if (errors.length > 0) {
          expect(errors).toEqual(["/tally/sums"]);
          expect(exists).toBe(true);
          continue;
        }
        expect(keyOf(scene), JSON.stringify(given)).toEqual([exists ? "can" : "never"]);
        can += exists ? 1 : 0;
      }
    }
    expect(can).toBeGreaterThan(20);
  });

  test("finds the sets of four and five numbers from their sums by two, as a count of all does", () => {
    for (const numbers of [
      [1, 2, 4, 7],
      [0, 3, 3, 5],
      [1, 1, 1, 1],
      [0, 1, 2, 4, 6],
    ]) {
      const told = linesOf(numbers.length, "twos").map(
        ([a, b]) => (numbers[a as number] as number) + (numbers[b as number] as number),
      );
      const sorted = (all: readonly (readonly number[])[]) =>
        [...new Set(all.map((one) => [...one].sort((a, b) => a - b).join()))].sort();
      expect(sorted(setsByTwos(numbers.length, told))).toEqual(
        sorted(sets(numbers.length, "twos", told, 7)),
      );
    }
    expect(setsByTwos(4, [11, 13, 14, 16, 17, 18])).toEqual([]);
  });

  test("reads a number off the lines that hold it alone, and none off those that do not", () => {
    expect(toldBy(2, [{ of: [0, 1], makes: 5 }])).toEqual([undefined, undefined]);
    expect(
      toldBy(2, [
        { of: [0, 1], makes: 5 },
        { of: [0], makes: 2 },
      ]),
    ).toEqual([2, 3]);
    expect(
      toldBy(2, [
        { of: [0, 1], makes: 5 },
        { of: [0], makes: 6 },
      ]),
    ).toBe(null);
    // Two lines on the same numbers clash, or say one thing twice.
    expect(
      toldBy(3, [
        { of: [0, 1], makes: 5 },
        { of: [0, 1], makes: 6 },
      ]),
    ).toBe(null);
    expect(
      toldBy(3, [
        { of: [0, 1], makes: 5 },
        { of: [0, 1], makes: 5 },
        { of: [2], makes: 1 },
      ]),
    ).toEqual([undefined, undefined, 1]);
    // A ring of four whose every line holds alone, and no whole numbers from 0 hold them all.
    expect(
      toldBy(
        4,
        linesOf(4, "ring").map((of, i) => ({ of, makes: [0, 5, 5, 0][i] as number })),
      ),
    ).toEqual([0, 0, 5, 0]);
    expect(
      toldBy(
        4,
        linesOf(4, "ring").map((of, i) => ({ of, makes: [1, 5, 9, 5][i] as number })),
      ),
    ).toEqual([undefined, undefined, undefined, undefined]);
  });

  test("refuses what is no scene of its own, each at its path", () => {
    const of = (more: object, goal?: object) =>
      errorsOf({ tally: { ...ring, ...more }, ...(goal === undefined ? {} : { goal }) });
    expect(of({ places: 6 })).toEqual(["/tally/places"]);
    expect(of({ by: "fours" })).toEqual(["/tally/by"]);
    expect(of({ by: "threes" })).toEqual(["/tally/places"]);
    expect(of({ sums: [1, 2, 3] })).toEqual(["/tally/sums"]);
    expect(of({ sums: [1, 2, 3, 4, "5"] })).toEqual(["/tally/sums/4"]);
    expect(of({ sums: undefined })).toEqual(["/tally/total"]);
    expect(of({ write: false })).toEqual(["/tally/write"]);
    expect(of({ numbers: [] })).toEqual(["/tally/numbers"]);
    expect(of({}, { possible: false })).toEqual(["/goal/possible"]);
    expect(of({}, { card: 6 })).toEqual(["/goal/card"]);
    expect(of({ numbers: to(5) }, { possible: true })).toEqual(["/tally/numbers"]);
    expect(
      errorsOf({
        tally: { places: 3, by: "twos", sums: [4, null, null], total: 12 },
        goal: { possible: true },
      }),
    ).toEqual(["/tally/sums"]);
    const can = { sums: [8, 11, 9, 12, 10] };
    expect(of(can, { fill: true })).toEqual(["/tally/numbers"]);
    expect(of({ ...can, numbers: [2, 6] }, { card: 3 })).toEqual(["/tally/numbers"]);
    expect(errorsOf({ tally: 5 })).toEqual(["/tally"]);
  });

  test("asks a number with no tray as the task's option does, and no state meets it", () => {
    const scene = { tally: { ...ring, sums: [8, 11, 9, 12, 10] }, goal: { card: 3 } };
    expect(keyOf(scene)).toBe(5);
    expect(sums.moves(read(scene), sums.start(read(scene)))).toEqual([]);
  });

  test("reads a state from outside by what a move could write", () => {
    const scene = read({ tally: { ...ring, sums: [8, 11, 9, 12, 10], numbers: [2, 6] } });
    const played = sums.play(
      scene,
      { tally: { counted: [4, 9, "1", 2], laid: { "card-1": 3, "card-2": 6 }, said: "no" } },
      { tally: { count: 1 } },
      at,
    );
    expect(played).toEqual({
      ok: true,
      state: { tally: { counted: [1, 2, 4], laid: { "card-2": 6 } } },
    });
  });
});

describe("the parts of a picture of its own", () => {
  test("are its own, its buttons and its tray, and a step hides the tray, a card and an answer", () => {
    const window = { ...row, numbers: [1, 2] };
    expect(ids({ window }).slice(-6)).toEqual(["sum", "back", "on", "box", "box-1", "box-2"]);
    expect(ids({ window }, ["box"]).at(-1)).toBe("on");
    expect(ids({ window }, ["box-1", "box-2"]).at(-1)).toBe("on");
    expect(ids({ window }, ["box-1", "cell-1", "on"]).slice(-3)).toEqual(["on", "box", "box-2"]);
    const tally = { tally: { ...ring, write: true }, goal: { possible: true } };
    expect(ids(tally).slice(-3)).toEqual(["total", "can", "never"]);
    expect(ids(tally, ["can", "never"]).at(-1)).toBe("total");
    expect(ids({ weights: { ...key, worth: [1, 11, 111] } })).not.toContain("digit-A");
  });

  test("leave out of a child's task what its buttons say already, but a puzzle's own cards", () => {
    expect(offered(read({ weights: key }))).toEqual(["box"]);
    expect(offered(read({ weights: { numbers: ["AB"], cards: [1, 2] } }))).toEqual([]);
    expect(offered(read({ window: row }))).toEqual([]);
    expect(offered(read({ tally: ring, goal: { possible: true } }))).toEqual(["can", "never"]);
  });

  test("show the solver's steps where it lays numbers, and none where it answers in words", () => {
    const steps = (input: unknown) => solvingSteps(read(input))?.map(({ at: on }) => on);
    expect(steps({ weights: key, goal: { letter: "B" } })).toEqual([
      "digit-A",
      "digit-B",
      "digit-C",
    ]);
    expect(answer(read({ weights: key, goal: { letter: "B" } }))?.asked).toBe("digit-B");
    expect(steps({ tally: ring, goal: { possible: true } })).toEqual([]);
    expect(steps({ tally: ring })).toEqual([]);
    expect(answer(read({ tally: ring }))).toEqual({ numbers: {}, asked: null });
    // Ten layings make 99, nine in A in each: that letter alone is laid.
    const loose = { weights: { numbers: ["AB", "C"], sum: 99 }, goal: { letter: "A" } };
    expect(answer(read(loose))?.numbers).toEqual({ "digit-A": 9 });
    expect(steps(loose)).toEqual(["digit-A"]);
  });
});

describe("the schema of a picture of its own", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  const valid = ajv.compile(sumsSchema());
  test.each([
    ["digits with weights", { weights: key, goal: { number: 1 } }, true],
    ["with a row of options", { weights: key, box: [1] }, false],
    ["beside a wall", { weights: key, wall: [[3], [1, 2]] }, false],
    ["with a goal of another", { weights: key, goal: { cell: 1 } }, false],
    ["a window", { window: row, goal: { cell: 7 } }, true],
    ["a window of a frame of five", { window: { ...row, frame: 5 } }, false],
    ["a tally", { tally: ring, goal: { possible: true } }, true],
    ["a tally of six", { tally: { ...ring, places: 6 } }, false],
    ["a tally with a member of none", { tally: { ...ring, cards: [1] } }, false],
  ] as const)("%s", (_, scene, takes) => {
    expect(valid(scene)).toBe(takes);
    expect(sums.read(scene).ok).toBe(takes);
  });

  test("refuses a move of two pictures, or of two kinds", () => {
    const scene = read({ window: row });
    const start = sums.start(scene);
    expect(refusal(scene, start, { window: { slide: "on" }, tally: { count: 1 } })).toBe(
      "not-a-move",
    );
    expect(refusal(scene, start, { window: { slide: "on", take: 1 } })).toBe("not-a-move");
    expect(refusal(scene, start, { choose: 1 })).toBe("op-not-in-scene");
    expect(refusal(scene, start, null)).toBe("not-a-move");
    expect(
      refusal(read({ wall: [[3], [1, null]], box: [2] }), {}, { window: { slide: "on" } }),
    ).toBe("not-a-move");
  });
});
