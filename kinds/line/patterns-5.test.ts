// The rows of grade 5 by the kind's rules, and its three lessons that stand on them: a row whose
// steps are written, one that doubles, the first number past a bound; a row with signs joined by
// neighbours; and lists of divisors from the largest. What each refuses, the solver's way, what a
// supposition gives, every option of a lesson's question — one right, the others what a child may
// get wrong — and the scenes of a stage the same from step to step.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { line } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import type { State } from "./line.ts";
import { divisorsOf, firstCommon, indexIn, type List, lengthOf, numberIn } from "./lists.ts";
import { allPaired, loneOf, type Pair, pairsAsked, pairsSupposition, sumOf } from "./pairs.ts";
import { parts } from "./parts.ts";
import { numberOf, patternOf } from "./pattern.ts";
import { rowTried, stepAfter, stepGaps, stepsWritten } from "./steps.ts";
import { supposedRowOf } from "./suppose.ts";

const at = { version: 0, seed: "0" };
const given = (name: string): unknown =>
  (
    JSON.parse(readFileSync(new URL(`vectors/${name}.json`, import.meta.url), "utf8")) as {
      scene: unknown;
    }
  ).scene;
const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const sceneOf = (name: string) => read(given(name));
const errorsOf = (input: unknown) => {
  const r = line.read(input);
  return r.ok ? [] : r.errors.map(({ path }) => path);
};
/** How many states the solver finds of a scene. */
const statesOf = (input: unknown) => {
  const proof = prove(line, input, "0");
  return "graph" in proof ? proof.graph?.nodes.length : undefined;
};
const proofOf = (input: unknown) => proofJson(prove(line, input, "0"));
const options = (name: string) => {
  const { line: read } = sceneOf(name);
  return read.box.map((id) => numberOf(read.things.get(id))?.number);
};
/** The state of a scene after its moves, or the reason one is refused for. */
const playedTo = (scene: Scene, ...moves: readonly Json[]): State | string => {
  let state = line.start(scene);
  for (const move of moves) {
    const played = line.play(scene, state, move as Move, at);
    if (!played.ok) return played.reason;
    state = played.state;
  }
  return state;
};
const meets = (scene: Scene, ...moves: readonly Json[]) => {
  const state = playedTo(scene, ...moves);
  if (typeof state === "string") throw new Error(state);
  return line.meets(scene, state);
};
/** A row of cards by their numbers, "?" and an empty place as they are, with options beside. */
const row = (numbers: readonly (number | "?" | null)[], more: object = {}, box: number[] = []) => {
  const all = [...numbers.filter((n) => typeof n === "number"), ...box];
  return {
    places: numbers.length,
    first: 1,
    things: Object.fromEntries(all.map((n) => [`n${n}`, { card: n }])),
    holds: numbers.map((n) => (typeof n === "number" ? `n${n}` : n)),
    ...(box.length > 0 ? { box: box.map((n) => `n${n}`) } : {}),
    ...more,
  };
};
const stepped = [4, 7, 12, 19, 28];
const next = { step: "next" };

describe("the steps of a row", () => {
  const scene = read({ line: row(stepped, { steps: {} }), operations: { step: {} } });

  test("stand between two cards given alone, each how much the second is more or less", () => {
    expect(stepGaps(scene.line)).toEqual([1, 2, 3, 4]);
    expect(stepGaps(scene.line).map((place) => stepAfter(scene.line, place))).toEqual([3, 5, 7, 9]);
    const holes = read({ line: row([9, 7, null, 4, 3], { steps: {} }), operations: { step: {} } });
    expect(stepGaps(holes.line)).toEqual([1, 4]);
    expect(stepAfter(holes.line, 1)).toBe(-2);
  });

  test("are written one after another from the left, and are full once each gap has its own", () => {
    expect(line.start(scene)).toMatchObject({ steps: 0 });
    expect(playedTo(scene, next, next)).toMatchObject({ steps: 2 });
    expect(playedTo(scene, next, next, next, next, next)).toBe("steps-full");
    for (const move of [{ step: 1 }, { step: null }]) expect(playedTo(scene, move)).toBe("no-step");
    const start = line.start(scene);
    expect(line.moves(scene, start)).toEqual([next]);
    expect(line.moves(scene, { ...start, steps: 4 } as State)).toEqual([]);
  });

  test("of a state from outside are those given where it holds no count the row can have", () => {
    const two = read({ line: row(stepped, { steps: { given: 2 } }), operations: { step: {} } });
    for (const [kept, of] of [
      [3, 3],
      [1, 2],
      [5, 2],
      [2.5, 2],
      ["all", 2],
    ] as const) {
      expect(stepsWritten(two.line, { posts: [], steps: kept } as State), String(kept)).toBe(of);
    }
  });

  test("are of an open row of cards lying flat, with nothing over it or under it", () => {
    const operations = { step: {} };
    expect(errorsOf({ line: row([1, 2, 4, 7], { steps: {} }), operations })).toEqual([]);
    for (const more of [
      { closed: true },
      { vertical: true },
      { posts: [1] },
      { pairs: true, numbers: "none" },
      { steps: 1 },
      { steps: { more: 1 } },
      { things: { ...row([1, 2, 7]).things, n4: { card: 4, dots: true } } },
    ]) {
      const errors = errorsOf({ line: row([1, 2, 4, 7], { steps: {}, ...more }), operations });
      expect(errors, JSON.stringify(more)).not.toEqual([]);
    }
  });

  test("ask the step after a place, met by all of them written where no option answers", () => {
    const goal = { pattern: { step: 5 } };
    const alone = { line: row(stepped, { steps: {} }), operations: { step: {} }, goal };
    expect(proofOf(alone)).toMatchObject({ key: 11 });
    expect(meets(read(alone), next, next, next)).toBe(false);
    expect(meets(read(alone), next, next, next, next)).toBe(true);
    // Eleven places are ten steps, one state each beside the start.
    const long = Array.from({ length: 11 }, (_, i) => 2 + (i * (i + 1)) / 2);
    expect(statesOf({ ...alone, line: row(long, { steps: {} }) })).toBe(11);
    expect(errorsOf({ ...alone, line: row([5, 5, 5, 5], { steps: {} }) })).toEqual([
      "/goal/pattern/step",
    ]);
  });
});

test("a question that no option answers and no step written is told beside the panel", () => {
  const told = (pattern: Json, more: object = {}) =>
    read({ line: row(stepped, more), operations: {}, goal: { pattern } });
  for (const scene of [
    told({ past: 100 }),
    told({ past: 100 }, { steps: {} }),
    told({ step: 5 }),
  ]) {
    expect(line.meets(scene, line.start(scene))).toBe(false);
  }
  const proof = { line: row(stepped), operations: {}, goal: { pattern: { past: 100 } } };
  expect(proofOf(proof)).toMatchObject({ key: 10 });
});

describe("a number held against a row by its rule", () => {
  const fork = sceneOf("patterns-5-fork");
  const tried = (number: number) => rowTried(fork.line, patternOf(fork.line), number);

  test("stands on its place, or falls between two, the row gone on as far as it", () => {
    expect(tried(47)).toMatchObject({ at: 10, out: null });
    expect(tried(47)?.laid.map(({ number }) => number)).toEqual([17, 23, 30, 38, 47]);
    expect(tried(24)).toMatchObject({ at: null, out: 7 });
    expect(tried(24)?.laid.map(({ place, number }) => [place, number])).toEqual([
      [6, 17],
      [7, 23],
      [8, 30],
    ]);
    expect(tried(4)).toMatchObject({ out: 2, laid: [] });
    expect(tried(8)).toMatchObject({ at: 4, laid: [] });
  });

  test("is none before the first card, past the last place, or where no step is kept", () => {
    expect(tried(1)).toBeNull();
    expect(tried(48)).toBeNull();
    expect(rowTried(fork.line, "no rule", 24)).toBeNull();
    const falls = read({
      line: row([30, 23, 17, 12], { steps: {} }),
      operations: { suppose: {} },
    });
    const of = (number: number) => rowTried(falls.line, patternOf(falls.line), number);
    expect(
      [of(31), of(20), of(12), of(11)].map((one) => one && (one.at ?? -(one.out ?? 0))),
    ).toEqual([null, -2, 4, null]);
  });

  test("goes with the next step written, and is read out of a state", () => {
    const both = read({
      line: row([2, 3, 5, 8, 12, "?"], { steps: {} }),
      operations: { suppose: {}, step: {} },
    });
    const held = playedTo(both, { suppose: { number: 14 } }) as State;
    expect(supposedRowOf(both.line, held)).toMatchObject({ number: 14, out: 5 });
    expect(playedTo(both, { suppose: { number: 14 } }, next)).toMatchObject({ supposed: null });
    expect(supposedRowOf(both.line, { ...held, supposed: { at: 1 } } as State)).toBeNull();
  });
});

describe("a row each number of which is so many times the one before", () => {
  const goal = (pattern: Json) => ({ operations: { choose: {} }, goal: { pattern } });

  test("goes on so from four in a row on, wherever they stand", () => {
    const rule = (numbers: readonly (number | "?" | null)[]) => {
      const pattern = patternOf(read({ line: row(numbers), operations: {} }).line);
      return typeof pattern === "string" ? pattern.slice(0, 6) : pattern.row;
    };
    expect(rule([1, 2, 4, 8, "?"])).toEqual([1, 2, 4, 8, 16]);
    expect(rule(["?", null, 18, 54, 162, 486])).toEqual([2, 6, 18, 54, 162, 486]);
    // Three double by chance; a row before 3 halves would have no whole number; one card is off.
    for (const numbers of [
      [1, 2, 4, "?"],
      [null, 3, 6, 12, 24],
      [3, 6, 12, 24, null, 97],
    ] as const) {
      expect(rule(numbers), String(numbers)).toBe("a part");
    }
    // Numbers that fall by halves, or stay, are no such row.
    expect(rule([16, 8, 4, 2])).toBe("a part");
    expect(rule([5, 5, 5, 5])).toEqual(["n5", "n5", "n5", "n5"]);
  });

  test("is asked past its places as far as a card shows, and no farther", () => {
    const line = row([3, 6, 12, 24], {}, [48, 384]);
    expect(proofOf({ line, ...goal({ ask: "number", at: 8 }) })).toMatchObject({ key: 384 });
    const days = row([3, 6, 12, 24], {}, [7, 8]);
    expect(proofOf({ line: days, ...goal({ stage: 384 }) })).toMatchObject({ key: 8 });
    for (const stage of [385, 24, 10_000]) {
      expect(errorsOf({ line: days, ...goal({ stage }) }), String(stage)).not.toEqual([]);
    }
    const sum = row([1, 2, 4, 8], {}, [255, 256]);
    expect(proofOf({ line: sum, ...goal({ total: true, length: 8 }) })).toMatchObject({ key: 255 });
  });

  test("passes a bound at one place, as a row that steps does", () => {
    const first = (numbers: readonly number[], past: number, key: number) =>
      expect(
        proofOf({ line: row(numbers, {}, [key, 9999]), ...goal({ past }) }),
        `${numbers} past ${past}`,
      ).toMatchObject({ key });
    first([2, 4, 8, 16], 1000, 10);
    first([2, 4, 8, 16], 1024, 11);
    first([5, 12, 19, 26], 100, 15);
    first([4, 7, 12, 19], 100, 10);
    const refused = (numbers: readonly number[], past: Json) =>
      errorsOf({ line: row(numbers, {}, [9999]), ...goal({ past }) });
    expect(refused([2, 4, 8, 16], 7)).toEqual(["/goal/pattern/past"]);
    expect(refused([40, 37, 34, 31], 100)).toEqual(["/goal/pattern/past"]);
    expect(refused([2, 4, 8, 16], 9000)).toEqual(["/goal/pattern/past"]);
    expect(refused([2, 4, 8, 16], "far")).toEqual(["/goal/pattern/past"]);
  });
});

const signs = { numbers: "none", pairs: true, signs: true };
const neighbours = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ pair: [2 * i + 1, 2 * i + 2] }));

describe("a row with signs", () => {
  const total = { pattern: { total: true } };
  const even = read({ line: row([9, 8, 7, 6], signs), operations: { pair: {} }, goal: total });
  const odd = read({ line: row([9, 7, 5, 3, 1], signs), operations: { pair: {}, suppose: {} } });

  test("joins two neighbours alone, and leaves what their signs do", () => {
    expect(playedTo(even, { pair: [1, 3] })).toBe("not-neighbours");
    expect(playedTo(even, { pair: [2, 1] })).toMatchObject({ pairs: [[1, 2]] });
    expect(playedTo(even, { pair: [2, 1] }, { pair: [1, 2] })).toMatchObject({ pairs: [] });
    expect(sumOf(even.line, [1, 2])).toBe(1);
    // The second card of one pair and the first of the next: taken away and added.
    expect(sumOf(even.line, [2, 3])).toBe(-1);
  });

  test("is met by the pairs from the left, whichever comes first, the last card of an odd row alone", () => {
    expect(meets(even, { pair: [3, 4] }, { pair: [1, 2] })).toBe(true);
    expect(meets(even, { pair: [2, 3] })).toBe(false);
    expect([loneOf(even.line), loneOf(odd.line)]).toEqual([null, 5]);
    expect(pairsAsked(odd.line)).toEqual([
      [1, 2],
      [3, 4],
    ]);
    expect(allPaired(odd.line, playedTo(odd, ...neighbours(2)) as State)).toBe(true);
    const wrong = {
      ...line.start(odd),
      pairs: [
        [2, 3],
        [4, 5],
      ],
    } as State;
    expect(allPaired(odd.line, wrong)).toBe(false);
    // The solver's way, which a hint takes, is a pair of the answer in any order: 2 to the sixth.
    const { holds } = sceneOf("clever-counting-5-twelve").line;
    const numbers = (holds ?? []).map((id) => Number(id?.slice(1)));
    const twelve = { line: row(numbers, signs), operations: { pair: {} }, goal: total };
    expect(statesOf(twelve)).toBe(64);
  });

  test("supposes a count of its pairs, the last card left out, added or taken away", () => {
    const of = (pairs: number, alone = false, off = false) =>
      pairsSupposition(odd.line, { pairs, alone, ...(off ? { off: true as const } : {}) });
    const joined: readonly Pair[] = [
      [1, 2],
      [3, 4],
    ];
    const none = { doubled: null, alone: null, left: [] };
    expect(of(2)).toEqual({ ...none, joined, left: [5] });
    expect(of(2, true)).toEqual({ ...none, joined, alone: 5 });
    expect(of(2, false, true)).toEqual({ ...none, joined, alone: 5, off: true });
    for (const move of [
      { pairs: 3 },
      { pairs: 1, off: true },
      { pairs: 2, alone: true, off: true },
    ]) {
      expect(playedTo(odd, { suppose: move } as Json), JSON.stringify(move)).toBe("no-pairs");
    }
    // A row with no signs takes nothing away.
    const plain = read({
      line: row([5, 8, 11], { pairs: true, numbers: "none" }),
      operations: { suppose: {} },
    });
    expect(playedTo(plain, { suppose: { pairs: 1, off: true } })).toBe("no-pairs");
  });

  test("comes to nothing or more, to a length past its cards where an option answers", () => {
    const far = (length: number, box: number[]) => ({
      line: row([60, 57, 54, 51], signs, box),
      operations: { choose: {} },
      goal: { pattern: { total: true, length } },
    });
    expect(proofOf(far(20, [30, 60]))).toMatchObject({ key: 30 });
    expect(proofOf(far(5, [54, 60]))).toMatchObject({ key: 54 });
    expect(
      proofOf({ line: row([9, 9, 9, 9], signs, [0, 1]), operations: {}, goal: total }),
    ).toEqual(expect.objectContaining({ undecided: "invalid" }));
  });
});

describe("two rows by turns", () => {
  const sum = (numbers: readonly (number | null)[], length?: number, more: object = {}) => ({
    line: row(numbers, more),
    operations: {},
    goal: { pattern: { total: true, ...(length === undefined ? {} : { length }) } },
  });

  test("come to what a count number by number gives, to an even length and an odd one", () => {
    for (const [numbers, up, down, length] of [
      [[12, 78, 16, 74, 20, 70], 4, -4, 25],
      [[3, 97, 6, 94, 9, 91], 3, -3, 30],
      [[1, 50, 3, 50, 5, 50, 7], 2, 0, 9],
    ] as const) {
      let byHand = 0;
      for (let i = 0; i < length; i++) {
        const [from, step] = i % 2 === 0 ? [numbers[0], up] : [numbers[1], down];
        byHand += from + step * Math.floor(i / 2);
      }
      expect(proofOf(sum(numbers, length)), String(numbers)).toMatchObject({
        key: byHand,
        witness: { rule: { turns: [up, down] }, row: numbers },
      });
    }
    // Drawn whole, with no length past it.
    expect(proofOf(sum([12, 78, 16, 74, 20, 70]))).toMatchObject({ key: 270 });
  });

  test("keep a step each, told by three numbers of each, and are asked for their sum alone", () => {
    const far = [12, 78, 16, 74, 20, 70];
    for (const scene of [
      sum([12, 78, 16, 74, 20], 25),
      sum([12, 78, 16, 74, 21, 70], 25),
      // One row's steps grow, or multiply.
      sum([1, 90, 2, 80, 4, 70, 7, 60], 9),
      sum([1, 90, 2, 80, 4, 70, 8, 60], 9),
      // The row that falls comes below nothing.
      sum([12, 18, 16, 14, 20, 10], 25),
      { ...sum(far), goal: { pattern: { ask: "number", at: 25 } } },
      { ...sum(far), goal: { pattern: { stage: 60 } } },
    ]) {
      expect(errorsOf(scene).length, JSON.stringify(scene)).toBeGreaterThan(0);
    }
    expect(errorsOf(sum(far, undefined, { pairs: true, numbers: "none" }))).toEqual([
      "/goal/pattern",
    ]);
    expect(errorsOf(sum([5, 8, 11, 14], 9, { closed: true }))).not.toEqual([]);
  });
});

describe("the lesson of clever counting", () => {
  const join = (...pairs: readonly Pair[]) => pairs.map((pair) => ({ pair }) as unknown as Json);
  const cards = (name: string) =>
    (sceneOf(name).line.holds ?? []).map((id) => Number(id?.slice(1)));
  const byHand = (numbers: readonly number[]) =>
    numbers.reduce((sum, n, i) => sum + (i % 2 === 0 ? n : -n), 0);

  test("proves each stage's value, the one a count from the left gives", () => {
    for (const name of ["riddle", "key-join", "key", "fork-next", "box-join", "box"]) {
      const vector = `clever-counting-5-${name}`;
      expect(proofOf(given(vector)), name).toMatchObject({ key: byHand(cards(vector)) });
    }
    for (const name of ["key-first", "key-next", "key-pairs", "fork"]) {
      expect(proofOf(given(`clever-counting-5-${name}`)), name).toEqual({ undecided: "no-goal" });
    }
  });

  test("asks what the first two leave, the next two, and how many pairs, by marks of its steps", () => {
    const { line: key } = sceneOf("clever-counting-5-key-join");
    const pairs = pairsAsked(key);
    expect(pairs.map((pair) => sumOf(key, pair))).toEqual([5, 5, 5, 5, 5]);
    expect(options("clever-counting-5-key-first")).toEqual([50 - 45, 15, 50 + 45]);
    expect(options("clever-counting-5-key-next")).toEqual([40 - 35, 35, 40 + 35]);
    expect(options("clever-counting-5-key-pairs")).toEqual([4, pairs.length, key.places]);
    // The ring round a right 5 has no part to stay on in the next question.
    const names = ["key-first", "key-next", "key-pairs", "key"].flatMap(
      (name) => sceneOf(`clever-counting-5-${name}`).line.box,
    );
    expect(new Set(names).size).toBe(names.length);
    // An arc writes what a pair leaves: the first step joins none, and the panel plays nothing.
    expect(sceneOf("clever-counting-5-key-first").operations).toEqual([]);
  });

  test("keeps the row from step to step, with no choice on the panel but the riddle's", () => {
    for (const [stage, ...steps] of [
      ["key", "key-first", "key-next", "key-join", "key-pairs"],
      ["fork", "fork-next"],
      ["riddle", "box-join", "box"],
    ] as const) {
      const row = cards(`clever-counting-5-${stage}`);
      for (const step of steps) {
        const { line: of, operations } = sceneOf(`clever-counting-5-${step}`);
        expect(cards(`clever-counting-5-${step}`), step).toEqual(row);
        expect([of.pairs, of.signs, of.numbers], step).toEqual([true, true, "none"]);
        expect(
          operations.map(({ op }) => op.name),
          step,
        ).not.toContain("choose");
      }
    }
  });

  test("ends each step that joins on the pairs from the left alone", () => {
    const key = sceneOf("clever-counting-5-key-join");
    const first = join([1, 2], [3, 4]);
    const rest: readonly Pair[] = [
      [5, 6],
      [7, 8],
      [9, 10],
    ];
    expect(meets(key, ...first)).toBe(false);
    for (const [i, one] of rest.entries()) {
      expect(meets(key, ...first, ...join(one))).toBe(false);
      expect(meets(key, ...first, ...join(...rest.filter((_, k) => k !== i)))).toBe(false);
    }
    expect(meets(key, ...first, ...join(...rest))).toBe(true);
    const shifted: readonly Pair[][] = [
      [[6, 7]],
      [[8, 9]],
      [
        [6, 7],
        [8, 9],
      ],
    ];
    for (const wrong of shifted) expect(meets(key, ...first, ...join(...wrong))).toBe(false);

    const box = sceneOf("clever-counting-5-box-join");
    for (const wrong of [
      [],
      [[1, 2]],
      [[5, 6]],
      [
        [1, 2],
        [3, 4],
      ],
      [[2, 3]],
      [[4, 5]],
      [
        [2, 3],
        [4, 5],
      ],
    ] as Pair[][])
      expect(meets(box, ...join(...wrong)), JSON.stringify(wrong)).toBe(false);
    expect(meets(box, ...join([5, 6], [1, 2], [3, 4]))).toBe(true);
  });

  test.each([
    ["row-down", 44, [40, 44, 88, 1056, 48]],
    ["game-with-a-win", 41, [861, 30, 41, 19, 38]],
    ["pages", 585, [518, 1170, 546, 624, 585]],
    ["printer", 1140, [1140, 1080, 1170, 1136, 1050]],
  ])("proves %s, solved alone, %i among its task's options once", (name, key, among) => {
    const scene = sceneOf(`clever-counting-5-${name}`);
    expect(proofOf(given(`clever-counting-5-${name}`))).toMatchObject({ key });
    expect(among.filter((option) => option === key)).toHaveLength(1);
    expect([scene.line.goesOn, scene.line.box, scene.operations]).toEqual([true, [], []]);
  });

  test("leaves the answer of a row with signs that goes on beside the panel, on a scene that plays nothing", () => {
    const far = given("clever-counting-5-row-down") as { readonly line: object };
    const scene = read(far);
    const pairs = [
      [1, 2],
      [3, 4],
    ];
    expect(line.meets(scene, line.start(scene))).toBe(false);
    expect(line.meets(scene, { posts: [], pairs } as unknown as State)).toBe(false);
    expect(errorsOf({ ...far, operations: { pair: {} } })).toEqual(["/line/pairs"]);
    // With no signs the pairs join the ends, which a row that goes on has not.
    const pages = given("clever-counting-5-pages") as { readonly line: object };
    const joined = { ...pages.line, pairs: true, goes_on: false };
    expect(errorsOf({ ...pages, line: joined })).toContain("/line/pairs");
  });
});

describe("a list of divisors", () => {
  const list = (n: number, given = 1): List => ({ label: "a", given, divisors: divisorsOf(n) });

  test("lays them from the largest, the number itself, to 1", () => {
    expect(divisorsOf(72)).toEqual([72, 36, 24, 18, 12, 9, 8, 6, 4, 3, 2, 1]);
    expect(divisorsOf(36)).toEqual([36, 18, 12, 9, 6, 4, 3, 2, 1]);
    expect(divisorsOf(1)).toEqual([1]);
    expect(lengthOf(list(8))).toBe(4);
    expect([0, 3].map((i) => numberIn(list(8), i))).toEqual([8, 1]);
    expect([24, 5, 100].map((n) => indexIn(list(72), n))).toEqual([2, null, null]);
  });

  test("shares the largest first, between bounds as lists of steps do", () => {
    const both = [list(72), list(48)];
    expect(firstCommon(both, 0, 10_000)).toBe(24);
    expect(firstCommon(both, 0, 20)).toBe(12);
    expect(firstCommon(both, 13, 20)).toBeNull();
    expect(firstCommon([list(60), list(36), list(24)], 0, 10_000)).toBe(12);
  });

  test("ends at 1, though its room goes on", () => {
    const scene = sceneOf("gcd-lcm-5-box");
    expect(playedTo(scene, ...Array.from({ length: 4 }, () => ({ next: 2 })))).toBe("list-full");
    const moves = line.moves(scene, { ...line.start(scene), lengths: [6, 4] } as State);
    expect(moves.filter((move) => "next" in move)).toEqual([]);
  });
});

describe("the three lessons", () => {
  test("have one option right in each question, the others what a child may get wrong", () => {
    for (const [name, key, among] of [
      ["patterns-5-riddle", 18, [17, 18, 22]],
      ["patterns-5-key-next", 11, [9, 10, 11]],
      // Without the 3 the place times itself; with it, and at the places beside.
      ["patterns-5-key-square", 121, [10 * 10, 11 * 11, 12 * 12]],
      ["patterns-5-key", 124, [10 * 10 + 3, 11 * 11, 11 * 11 + 3, 12 * 12 + 3]],
      // Twice place 5, by 4 more each time, and the nine steps on 2.
      ["patterns-5-fork-number", 47, [2 * 12, 12 + 5 * 4, 2 + 45]],
      ["patterns-5-fork-next", 45, [36, 45, 55]],
      ["patterns-5-box", 18, [17, 18, 22]],
      ["clever-counting-5-riddle", 3, [3, 6, 9 + 8 + 7 + 6 + 5 + 4]],
      ["clever-counting-5-key", 25, [5, 5 * 5, 10 * 5, 275]],
      ["clever-counting-5-fork-next", 13, [8 - 5, 4 * 2, 8 + 5]],
      ["gcd-lcm-5-riddle", 4, [2, 4, 24]],
      ["gcd-lcm-5-fork-next", 60, [4, 60, 12 * 20]],
    ] as const) {
      expect(proofOf(given(name)), name).toMatchObject({ key });
      expect(options(name), name).toEqual(among);
      expect(among.filter((option) => option === key)).toHaveLength(1);
    }
  });

  test("keep a stage's scene from step to step", () => {
    const told = (name: string) => {
      const { line: read } = sceneOf(name);
      return {
        places: read.places,
        holds: read.holds,
        lists: read.lists?.map(({ label }) => label),
      };
    };
    for (const [stage, ...steps] of [
      ["patterns-5-key", "patterns-5-key-steps", "patterns-5-key-next", "patterns-5-key-less"],
      ["patterns-5-fork", "patterns-5-fork-number", "patterns-5-fork-sum"],
      ["patterns-5-box", "patterns-5-box-steps", "patterns-5-riddle"],
      [
        "clever-counting-5-key",
        "clever-counting-5-key-first",
        "clever-counting-5-key-next",
        "clever-counting-5-key-join",
      ],
      ["clever-counting-5-fork", "clever-counting-5-fork-next"],
      ["gcd-lcm-5-key", "gcd-lcm-5-key-lists", "gcd-lcm-5-key-ring"],
      ["gcd-lcm-5-fork", "gcd-lcm-5-fork-next"],
    ] as const) {
      for (const step of steps) expect(told(step), step).toEqual(told(stage));
    }
    expect(parts(sceneOf("patterns-5-key-steps")).map(({ id }) => id)).toContain("4-5");
  });

  test("lay in a fork what each option comes to", () => {
    const { line: nine } = sceneOf("clever-counting-5-fork");
    const lone = loneOf(nine) ?? 0;
    const pairs = pairsAsked(nine).map((pair) => sumOf(nine, pair));
    expect(pairs).toEqual([2, 2, 2, 2]);
    expect(numberOf(nine.things.get(nine.holds?.[lone - 1] ?? ""))?.number).toBe(5);
  });
});

describe("the lesson of the row of the steps", () => {
  test("ends each step that writes on all four steps alone, with no option to tap", () => {
    for (const [name, key] of [
      ["patterns-5-key-steps", 11],
      ["patterns-5-box-steps", 5],
    ] as const) {
      const scene = sceneOf(name);
      expect(proofOf(given(name)), name).toMatchObject({ key });
      const met = [0, 1, 2, 3, 4].map((count) => meets(scene, ...Array(count).fill(next)));
      expect(met, name).toEqual([false, false, false, false, true]);
      expect(options(name), name).toEqual([]);
    }
  });

  test("gives the steps written wherever it asks by them, and takes no choice on the panel", () => {
    for (const name of ["key-next", "key-less", "key-square", "key", "fork", "fork-sum", "box"]) {
      const { line: of } = sceneOf(`patterns-5-${name}`);
      expect(stepsWritten(of, { posts: [] } as unknown as State), name).toBe(4);
    }
    for (const name of ["key-steps", "key-less", "key-square", "key", "fork-sum", "box"]) {
      const played = sceneOf(`patterns-5-${name}`).operations.map(({ op }) => op.name);
      expect(played, name).not.toContain("choose");
    }
    // The riddle hints at no steps.
    expect(sceneOf("patterns-5-riddle").line.steps).toBeNull();
  });

  test("takes 3 from each card of the key and finds each place times itself, by the same steps", () => {
    const { line: key } = sceneOf("patterns-5-key-less");
    const { line: less } = sceneOf("patterns-5-key-square");
    const cards = (of: Scene["line"]) =>
      (of.holds ?? []).map((id) => numberOf(of.things.get(id ?? ""))?.number ?? 0);
    expect(cards(less)).toEqual([1, 2, 3, 4, 5].map((place) => place * place));
    expect(cards(key).map((number) => number - 3)).toEqual(cards(less));
    expect(stepGaps(less).map((place) => stepAfter(less, place))).toEqual([3, 5, 7, 9]);
  });

  test("lays all nine steps of the fork for its second question, which 45 answers", () => {
    const scene = sceneOf("patterns-5-fork-sum");
    const tried = rowTried(scene.line, patternOf(scene.line), 47);
    expect(tried).toMatchObject({ at: 10, out: null });
    expect(options("patterns-5-fork-sum")).toEqual([36, 45, 55]);
    expect(proofOf(given("patterns-5-fork-sum"))).toEqual({ undecided: "no-goal" });
    expect(proofOf(given("patterns-5-fork-next"))).toMatchObject({ key: 47 - 2 });
  });

  test.each([
    ["dragon-scales", 86, [20, 74, 86, 78, 99]],
    ["drum-claps", 297, [115, 264, 289, 332, 297]],
    ["lamp-posts", 23, [22, 23, 24, 45, 61]],
    ["paper-stars", 1029, [26, 952, 1008, 1029, 1109]],
  ])("proves %s, solved alone, %i among its task's options once", (name, key, among) => {
    expect(proofOf(given(`patterns-5-${name}`))).toMatchObject({ key });
    expect(among.filter((option) => option === key)).toHaveLength(1);
    expect(sceneOf(`patterns-5-${name}`).line.goesOn).toBe(true);
  });
});
