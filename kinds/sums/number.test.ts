import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import { limit, sums, workLimit } from "./index.ts";
import { heldAt, type Move, placesTogether, type Scene, type State } from "./kind.ts";
import { byTurns, numberOf, readBy, type TestNumber } from "./number.ts";
import { offered, parts } from "./parts.ts";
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

const tryMove = (scene: Scene, state: State, move: Move) =>
  sums.play(scene, state, move, { version: 0, seed: "0" });

const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = tryMove(scene, s, move);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const fill = (at: string, number: number): Move => ({ fill: { at, number } });
const suppose = (at: string, number: number): Move => ({ suppose: { at, number } });

const of = (places: number, box: readonly number[], goal?: unknown) => ({
  number: { places },
  box,
  ...(goal === undefined ? {} : { goal }),
});

/** The fork of grade 3's lesson of digits: the smallest odd number of 6, 0, 9 and 5, 509. */
const fork = of(3, [6, 0, 9, 5], { smallest: "odd" });

const keyOf = (input: unknown) => {
  const ask = sums.asks?.(read(input));
  return ask?.key === "value" ? ask.value : undefined;
};

describe("a number of digit cards", () => {
  test("keeps its places from the first, each empty, and its cards a pool", () => {
    const scene = read(of(4, [1, 2, 3, 4]));
    expect(scene.places.map((spot) => [spot.id, spot.holds])).toEqual([
      ["place-4", null],
      ["place-3", null],
      ["place-2", null],
      ["place-1", null],
    ]);
    expect([scene.number, scene.once, scene.asked]).toEqual([
      { places: 4, given: false, by: [], digitSum: false, alternating: false },
      true,
      null,
    ]);
    expect(parts(scene).map((part) => part.id)).toEqual([
      ...["place-4", "place-3", "place-2", "place-1", "box"],
      ...["box-1", "box-2", "box-3", "box-4"],
    ]);
    // The cards are given by the puzzle, as every pool's, so a task's own buttons leave them.
    expect(offered(scene)).toEqual([]);
    expect(placesTogether(scene, "place-3")).toEqual(["place-3"]);
    expect(placesTogether(scene, "cell-1-1")).toEqual([]);
  });

  test("answers the largest and the smallest, a condition changing the choice as late as it can", () => {
    expect(keyOf(of(3, [4, 1, 0, 7], { smallest: true }))).toBe(104);
    expect(keyOf(of(3, [4, 1, 0, 7], { largest: true }))).toBe(741);
    expect(keyOf(fork)).toBe(509);
    expect(keyOf(of(3, [7, 4, 9], { largest: "even" }))).toBe(974);
    expect(keyOf(of(3, [5, 0, 3, 8], { smallest: "even" }))).toBe(308);
    // The one odd card is kept for the ones, though it is the largest.
    expect(keyOf(of(3, [9, 8, 6, 2], { largest: "odd" }))).toBe(869);
    // Two cards alike, and a 0 the only card left for the ones.
    expect(keyOf(of(3, [5, 8, 5, 2], { largest: true }))).toBe(855);
    expect(keyOf(of(2, [0, 0, 7], { smallest: true }))).toBe(70);
    expect(keyOf(of(4, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], { largest: "odd" }))).toBe(9875);
  });

  test("agrees with every number the cards make, listed whole", () => {
    const boxes = [
      [6, 0, 9, 5],
      [3, 3, 0, 8],
      [2, 7, 7, 4, 1],
      [0, 0, 5, 6],
    ];
    const all = (box: readonly number[], places: number): number[] =>
      places === 0
        ? [0]
        : box.flatMap((digit, i) =>
            all(
              box.filter((_, k) => k !== i),
              places - 1,
            ).map((rest) => digit * 10 ** (places - 1) + rest),
          );
    for (const box of boxes) {
      for (const places of [2, 3, 4]) {
        const made = all(box, places).filter((n) => n >= 10 ** (places - 1));
        for (const [ask, kept] of [
          [true, made],
          ["even", made.filter((n) => n % 2 === 0)],
          ["odd", made.filter((n) => n % 2 === 1)],
        ] as const) {
          const at = `${box} ${places} ${ask}`;
          expect(keyOf(of(places, box, { largest: ask })), at).toBe(Math.max(...kept));
          expect(keyOf(of(places, box, { smallest: ask })), at).toBe(Math.min(...kept));
        }
      }
    }
  });

  test("refuses with a path for each error", () => {
    expect(errorsOf({ number: { places: 3 } })).toEqual([
      { path: "", message: 'a "box" of digit cards, one for each of the 3 places' },
    ]);
    expect(errorsOf(of(3, [1, 2]))).toEqual([
      { path: "/box", message: "more digit cards, one for each of the 3 places" },
    ]);
    expect(errorsOf(of(5, [1, 2]))).toEqual([
      { path: "/number/places", message: "a whole number from 2 to 4" },
    ]);
    expect(errorsOf({ number: {}, box: [1] })).toEqual([
      { path: "/number", message: 'the member "places" is missing' },
    ]);
    expect(errorsOf({ ...of(2, [1, 12]), once: true, options: [1, 2] })).toEqual([
      { path: "/options", message: "options only beside a target" },
      { path: "/box/1", message: "a digit from 0 to 9 beside a number" },
      { path: "/once", message: "not beside a number, whose cards are always each to use once" },
    ]);
    const goal = (g: unknown, box = [3, 5, 7]) => errorsOf(of(3, box, g));
    expect(goal({ largest: "even" })).toEqual([
      {
        path: "/goal/largest",
        message: "an even number of 3 places that the cards of the box make, its first digit not 0",
      },
    ]);
    expect(goal({ smallest: true }, [0, 0, 0])).toEqual([
      {
        path: "/goal/smallest",
        message: "a number of 3 places that the cards of the box make, its first digit not 0",
      },
    ]);
    expect(goal({ largest: "prime" })).toEqual([
      { path: "/goal/largest", message: 'true, "even" or "odd"' },
    ]);
    expect(goal({ largest: true, smallest: true })).toEqual([
      { path: "/goal", message: "one goal, largest or smallest" },
    ]);
    expect(goal({})).toEqual([{ path: "/goal", message: "one goal, largest or smallest" }]);
    expect(goal({ fill: true })).toEqual([
      { path: "/goal/fill", message: "no member of this name is allowed here" },
    ]);
  });

  test("lays each card once, refuses a 0 first, and meets the goal by its digits alone", () => {
    const scene = read(of(3, [4, 1, 0, 7], { smallest: true }));
    const start = sums.start(scene);
    expect(tryMove(scene, start, fill("place-3", 0))).toEqual({ ok: false, reason: "first-zero" });
    expect(tryMove(scene, start, fill("place-4", 1))).toEqual({ ok: false, reason: "no-place" });
    // A card laid in a second place leaves the first.
    const moved = play(scene, start, fill("place-2", 1), fill("place-3", 1));
    expect(moved).toEqual({ filled: { "place-3": 1 }, chosen: null });
    const met = play(scene, moved, fill("place-1", 4), fill("place-2", 0));
    expect(JSON.stringify(met.filled)).toBe('{"place-3":1,"place-2":0,"place-1":4}');
    expect(sums.meets(scene, met)).toBe(true);
    expect(sums.meets(scene, play(scene, met, fill("place-1", 7)))).toBe(false);
    expect(sums.meets(scene, play(scene, start, { choose: 4 }))).toBe(false);
    // From outside, a 0 first, which no move lays, counts as nothing there.
    expect(heldAt(scene, { filled: { "place-3": 0, "place-1": 4 } }, "place-3")).toBe(null);
    expect(heldAt(scene, { filled: { "place-3": 0, "place-1": 4 } }, "place-1")).toBe(4);
  });
});

describe("a digit supposed in a number", () => {
  const scene = read(fork);
  const laid = (given: Scene, ...moves: Move[]) => {
    const s = supposition(given, play(given, sums.start(given), ...moves));
    if (s === null) throw new Error("no supposition");
    const digits = new Map([[s.at, s.number], ...s.forced.map((f) => [f.at, f.number] as const)]);
    return [
      given.places.map((spot) => digits.get(spot.id) ?? "_").join(""),
      s.ring,
      s.forced.every((f) => f.by === "box"),
    ];
  };

  test("lays the rest of the number the goal asks, and rings what breaks", () => {
    expect(laid(scene, suppose("place-3", 5))).toEqual(["509", null, true]);
    expect(laid(scene, suppose("place-3", 6))).toEqual(["605", null, true]);
    expect(laid(scene, suppose("place-3", 0))).toEqual(["059", "place-3", true]);
    // Ones of the other parity, and a digit that leaves the ones none of theirs.
    expect(laid(scene, suppose("place-1", 6))).toEqual(["506", "place-1", true]);
    const one = read(of(3, [6, 0, 8, 5], { smallest: "odd" }));
    expect(laid(one, suppose("place-3", 5))).toEqual(["506", "place-1", true]);
    // Both conditions broken ring the first place.
    expect(laid(read(of(2, [0, 6, 5], { smallest: "odd" })), suppose("place-2", 0))).toEqual([
      "05",
      "place-2",
      true,
    ]);
    const both = read(of(2, [0, 0, 6, 5], { largest: "odd" }));
    expect(laid(both, fill("place-1", 0), suppose("place-2", 0))).toEqual(["0_", "place-2", true]);
  });

  test("keeps the digits put there, and lays its digit alone where no goal asks a number", () => {
    const filled = supposition(
      scene,
      play(scene, sums.start(scene), fill("place-2", 9), suppose("place-3", 6)),
    );
    expect(filled?.forced).toEqual([{ at: "place-1", number: 5, by: "box" }]);
    const open = read(of(3, [6, 0, 9, 5]));
    expect(laid(open, suppose("place-3", 6))).toEqual(["6__", null, true]);
    expect(laid(open, suppose("place-3", 0))).toEqual(["0__", "place-3", true]);
  });

  test("has no number where the cards run out", () => {
    const laidTwice = new Map([
      [0, 5],
      [1, 5],
    ]);
    const keeps = { first: true, parity: null, by: [] };
    const cards = { box: [5, 6], once: true };
    expect(numberOf(2, cards, "largest", laidTwice, keeps)).toBe(null);
  });
});

describe("the solver on a number", () => {
  test("shows its steps from the first place and its answer, and neither with no goal", () => {
    const scene = read(fork);
    expect(solvingSteps(scene)).toEqual([
      { at: "place-3", number: 5, by: null, ring: [] },
      { at: "place-2", number: 0, by: null, ring: [] },
      { at: "place-1", number: 9, by: null, ring: [] },
    ]);
    expect(answer(scene)).toEqual({
      numbers: { "place-3": 5, "place-2": 0, "place-1": 9 },
      asked: null,
    });
    const open = read(of(3, [6, 0, 9, 5]));
    expect(solvingSteps(open)).toEqual([]);
    expect(answer(open)).toEqual({ numbers: {}, asked: null });
  });

  test("names in its witness what each place was tried with", () => {
    expect(sums.asks?.(read(fork))).toMatchObject({
      witness: {
        steps: [
          { place: "place-3", lost: [0], left: [5] },
          { place: "place-2", lost: [], left: [0] },
          { place: "place-1", lost: [0, 5, 6], left: [9] },
        ],
      },
    });
  });

  test("keeps its graph far within the kind's limits, the way to the goal in it", () => {
    // The widest: four places beside ten cards, each place filled in turn, a card chosen beside
    // it, and each card supposed in the first place from the start.
    const widest = of(4, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], { largest: true });
    const graph = stateGraph(sums, widest, "0");
    if (!graph.ok) throw new Error(graph.undecided);
    expect(graph.graph.nodes.length).toBe(11 + 10 + 9 + 8 + 7 + 10);
    expect(graph.graph.nodes.length).toBeLessThan(limit / 20);
    expect(graph.graph.work).toBeLessThan(workLimit / 20);
    expect(graph.graph.nodes.some((node) => node.goal)).toBe(true);
    expect(sums.moves(read(fork), { filled: {}, chosen: null })[0]).toEqual(fill("place-3", 5));
  });
});

describe("the tests by the end and by turns", () => {
  const every = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

  test("agree with every number of two to four digits, one hidden, one test and two", {
    timeout: 60_000,
  }, () => {
    const pairs: readonly (readonly TestNumber[])[] = [
      [4],
      [8],
      [11],
      [25],
      [4, 11],
      [8, 9],
      [11, 9],
    ];
    let told = 0;
    for (const number of [16, 75, 40, 528, 132, 700, 909, 7536, 2574, 1925, 1000]) {
      const digits = [...String(number)].map(Number);
      for (const by of pairs) {
        for (const hidden of digits.keys()) {
          const fits = every.filter((digit) => {
            const all = Number(digits.map((d, i) => (i === hidden ? digit : d)).join(""));
            return (hidden > 0 || digit > 0) && by.every((n) => all % n === 0);
          });
          const places = digits.map((d, i) => (i === hidden ? "?" : d));
          const at = `place-${digits.length - hidden}`;
          const input = { number: { places, by }, box: every, goal: { value: at } };
          expect(keyOfRead(input), JSON.stringify(input.number)).toBe(
            fits.length === 1 ? fits[0] : undefined,
          );
          told += fits.length === 1 ? 1 : 0;
        }
      }
    }
    expect(told).toBeGreaterThan(20);
  });

  /** The key of a scene, undefined too where the kind refuses it. */
  const keyOfRead = (input: unknown) => (sums.read(input).ok ? keyOf(input) : undefined);

  test("tell the digit of 52★ by 4 and by 11, the sums by turns the clue of the 11", () => {
    const scene = read({
      number: { places: [5, 2, "?"], by: [4, 11], alternating: true },
      box: every,
      goal: { value: "place-1" },
    });
    expect(sums.asks?.(scene)).toMatchObject({ value: 8 });
    expect(solvingSteps(scene)).toEqual([
      { at: "place-1", number: 8, by: null, ring: ["test-4", "test-11", "alternating"] },
    ]);
    expect(parts(scene).map(({ id }) => id)).toEqual(
      expect.arrayContaining(["alternating", "test-4", "test-11"]),
    );
  });

  test("read the last two digits for 4 and 25, the last three for 8, and no digits for the rest", () => {
    expect([4, 25, 8].map((by) => readBy([7, 5, 0, 8], by))).toEqual(["08", "08", "508"]);
    expect([2, 3, 5, 9, 10, 11].map((by) => readBy([7, 5, 3, 8], by))).toEqual(Array(6).fill(null));
    expect(byTurns([5, 2, 8])).toEqual([[5, 8], [2]]);
  });

  test("choose the largest and the smallest number of cards that passes them", () => {
    const largest = (by: number, box: number[]) => ({
      number: { places: 4, by: [by] },
      box,
      goal: { largest: true },
    });
    expect(keyOf(largest(25, [2, 5, 7, 0]))).toBe(7250);
    expect(keyOf(largest(8, [1, 2, 3, 6]))).toBe(6312);
    expect(keyOf(largest(11, [1, 2, 3, 4]))).toBe(4312);
  });
});

describe("the schema of a number", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(sumsSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  // A scene, whether the schema takes it, and whether the kind reads it.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the fork", fork, true, true],
    ["no goal", of(2, [1, 2]), true, true],
    ["no choice of a card", { ...fork, choose: false }, true, true],
    ["one place", of(1, [1, 2]), false, false],
    ["five places", of(5, [1, 2, 3, 4, 5]), false, false],
    ["no box", { number: { places: 2 } }, false, false],
    ["fewer cards than places", of(4, [1, 2, 3]), false, false],
    ["a card past 9", of(2, [1, 12]), false, false],
    ["a pool named", { ...fork, once: true }, false, false],
    ["options", { ...fork, options: [1, 2] }, false, false],
    ["a goal of a figure", { ...fork, goal: { fill: true } }, false, false],
    ["a goal said false", { ...fork, goal: { largest: false } }, false, false],
    [
      "a number's goal on a wall",
      { wall: [[3], [1, null]], box: [2], goal: { largest: true } },
      false,
      false,
    ],
    ["cards that make no such number", of(2, [1, 3], { largest: "even" }), true, false],
  ];

  test.each(samples)("%s: the schema %s, the kind %s", (_, scene, schema, kind) => {
    expect(sceneValid(scene)).toBe(schema);
    expect(sums.read(scene).ok).toBe(kind);
  });

  test("takes a number's moves, states and keys", () => {
    const scene = read(fork);
    for (const move of sums.moves(scene, sums.start(scene))) expect(moveValid(move)).toBe(true);
    expect(moveValid(fill("place-5", 1))).toBe(false);
    const state = play(scene, sums.start(scene), fill("place-2", 9), suppose("place-3", 0));
    expect(stateValid(state)).toBe(true);
    expect(keyValid(9999)).toBe(true);
  });
});

const every = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const given = (places: readonly unknown[], by: readonly number[], goal?: unknown, more = {}) => ({
  number: { places, by, digit_sum: true, ...more },
  box: every,
  ...(goal === undefined ? {} : { goal }),
});
/** 53? shared by 2 and 3, the key of grade 4's lesson of divisibility. */
const shared = given([5, 3, "?"], [2, 3], { value: "place-1" });

describe("a number with digits given and tests", () => {
  test('tells the digit on its "?", with the tests that tell it', () => {
    expect(sums.asks?.(read(shared))).toMatchObject({ key: "value", value: 4 });
    const steps = JSON.stringify(sums.asks?.(read(shared)));
    for (const part of ["test-2", "test-3", "digit-sum"]) expect(steps).toContain(part);
    expect(parts(read(shared)).map((part) => part.id)).toEqual([
      "place-3",
      "place-2",
      "place-1",
      "digit-sum",
      "test-2",
      "test-3",
      "box",
      ...every.map((n) => `box-${n}`),
    ]);
  });

  test("agrees with every number of its places tried in turn", () => {
    // Each pair of tests over a number with one digit hidden and, in half of them, a second one.
    const tests = [2, 3, 5, 9, 10];
    const pairs = tests.flatMap((a, i) => [[a], ...tests.slice(i + 1).map((b) => [a, b])]);
    let told = 0;
    for (const by of pairs) {
      for (const places of [
        [4, "?", 0],
        [1, 2, 7, "?"],
        ["?", 5, 0],
        [3, "?", null],
        [null, "?", 5],
      ]) {
        const fits = new Set<number>();
        for (let n = 10 ** (places.length - 1); n < 10 ** places.length; n++) {
          const row = [...String(n)].map(Number);
          const held = places.every((p, i) => typeof p !== "number" || p === row[i]);
          if (held && by.every((k) => n % k === 0)) fits.add(row[places.indexOf("?")] as number);
        }
        const at = `place-${places.length - places.indexOf("?")}`;
        const r = sums.read(given(places, by, { value: at }));
        expect(r.ok, `${places} by ${by}`).toBe(fits.size === 1);
        if (!r.ok) continue;
        told++;
        expect(sums.asks?.(r.scene)).toMatchObject({ value: [...fits][0] });
      }
    }
    expect(told).toBeGreaterThan(5);
  });

  test("makes the largest and the smallest that its tests pass, of digits and of cards", () => {
    for (const by of [[3], [9], [2, 9], [5, 3], [10]]) {
      for (const box of [every, [2, 4, 5, 7, 9]]) {
        for (const pool of [true, false]) {
          const made: number[] = [];
          for (let n = 100; n < 1000; n++) {
            const row = [...String(n)].map(Number);
            const cards = row.every((digit) => box.includes(digit));
            const once = !pool || new Set(row).size === 3;
            if (cards && once && by.every((k) => n % k === 0)) made.push(n);
          }
          for (const asks of ["largest", "smallest"] as const) {
            const places = pool ? 3 : [null, null, null];
            const r = sums.read({ number: { places, by }, box, goal: { [asks]: true } });
            expect(r.ok, `${by} of ${box}`).toBe(made.length > 0);
            if (!r.ok) continue;
            const best = asks === "largest" ? Math.max(...made) : Math.min(...made);
            expect(sums.asks?.(r.scene)).toMatchObject({ value: best });
          }
        }
      }
    }
  });

  test("answers each test for a digit supposed, and rings every one that fails", () => {
    const scene = read(shared);
    const tried = (number: number) =>
      supposition(scene, play(scene, sums.start(scene), suppose("place-1", number)));
    expect(tried(4)).toEqual({
      at: "place-1",
      number: 4,
      forced: [],
      ring: null,
      tests: [
        { by: 2, holds: true },
        { by: 3, holds: true },
      ],
    });
    expect(tried(6)).toMatchObject({ ring: "test-3" });
    expect(tried(6)?.also).toBeUndefined();
    expect(tried(5)).toMatchObject({ ring: "test-2", also: ["test-3"] });
    // A place still open answers nothing.
    const open = read(given([4, "?", null], [9, 10], { value: "place-2" }));
    const half = supposition(open, play(open, sums.start(open), suppose("place-2", 5)));
    expect(half).toEqual({ at: "place-2", number: 5, forced: [], ring: null });
    const whole = play(open, sums.start(open), fill("place-1", 0), suppose("place-2", 5));
    expect(supposition(open, whole)?.tests).toHaveLength(2);
  });

  test("lets a test go where the digit supposed leaves no number that passes both", () => {
    const scene = read(given([null, null, null], [2, 9], { smallest: true }));
    const tried = (at: string, number: number) =>
      supposition(scene, play(scene, sums.start(scene), suppose(at, number)));
    // An odd digit in the ones: the smallest that 9 shares round it, the test of 2 failed.
    expect(tried("place-1", 7)).toMatchObject({ ring: "test-2" });
    expect(tried("place-1", 7)?.forced.map((f) => f.number)).toEqual([1, 1]);
    // A 0 first is supposed too, its place ringed before any test.
    expect(tried("place-3", 0)).toMatchObject({ ring: "place-3" });
  });

  test("shows the digit asked and rings what tells it", () => {
    const scene = read(shared);
    expect(solvingSteps(scene)).toEqual([
      { at: "place-1", number: 4, by: null, ring: ["test-2", "test-3", "digit-sum"] },
    ]);
    expect(answer(scene)).toEqual({ numbers: { "place-1": 4 }, asked: "place-1" });
    // Another place the tests settle comes first, with the test that tells it.
    const open = read(given([4, "?", null], [9, 10], { value: "place-2" }));
    expect(solvingSteps(open)).toEqual([
      { at: "place-1", number: 0, by: null, ring: ["test-10"] },
      { at: "place-2", number: 5, by: null, ring: ["test-9", "digit-sum"] },
    ]);
    expect(answer(open)?.numbers).toEqual({ "place-1": 0, "place-2": 5 });
    const ones = read(given([5, 1, "?"], [10], { value: "place-1" }, { digit_sum: false }));
    expect(solvingSteps(ones)?.[0]?.ring).toEqual(["test-10"]);
  });

  test("takes a digit as often as it is tapped, and is met by the digit asked", () => {
    const scene = read(given([4, "?", null], [9, 10], { value: "place-2" }));
    expect(scene.once).toBe(false);
    const both = play(scene, sums.start(scene), fill("place-2", 5), fill("place-1", 5));
    expect(both.filled).toEqual({ "place-2": 5, "place-1": 5 });
    expect(sums.meets(scene, both)).toBe(true);
    expect(sums.moves(scene, sums.start(scene))[0]).toEqual(fill("place-2", 0));
    const graph = stateGraph(sums, { ...shared, choose: false }, "0");
    if (!graph.ok) throw new Error(graph.undecided);
    expect(graph.graph.nodes.length).toBeLessThan(limit / 20);
    expect(graph.graph.work).toBeLessThan(workLimit / 20);
  });

  test("holds the widest, four open places, well within the limits of states", () => {
    const widest = given([null, null, null, null], [3, 9], { smallest: true });
    const graph = stateGraph(sums, widest, "0");
    if (!graph.ok) throw new Error(graph.undecided);
    expect(graph.graph.nodes.length).toBeLessThan(limit / 20);
    expect(graph.graph.nodes.some((node) => node.goal)).toBe(true);
  });

  const at = (input: unknown) => errorsOf(input).map((error) => error.path);
  test.each([
    ["a 0 first", given([0, 3, "?"], [2]), ["/number/places/0"]],
    ["two of ?", given(["?", 3, "?"], [2]), ["/number/places/2"]],
    ["a letter", given([5, "A", "?"], [2]), ["/number/places/1"]],
    ["one place", given([5], [2]), ["/number/places"]],
    ["a test by 7", given([5, "?"], [7]), ["/number/by/0"]],
    [
      "the digits by turns by a word",
      given([5, "?"], [2], undefined, { alternating: "yes" }),
      ["/number/alternating"],
    ],
    ["a test twice", given([5, "?"], [3, 3]), ["/number/by/1"]],
    ["three tests", given([5, "?"], [2, 3, 5]), ["/number/by"]],
    [
      "a sum of digits by a word",
      given([5, "?"], [2], undefined, { digit_sum: 1 }),
      ["/number/digit_sum"],
    ],
    ["a pool", { ...shared, once: true }, ["/once"]],
    ["a digit untold", given([4, "?", 3], [3], { value: "place-2" }), ["/goal/value"]],
    ["no digit at all", given([4, "?", 3], [2], { value: "place-2" }), ["/goal/value"]],
    ["another place", given([4, "?", 3], [9], { value: "place-1" }), ["/goal/value"]],
    ["no ?", given([4, null, 3], [9], { value: "place-2" }), ["/goal/value"]],
    ["a box with no answer", { ...shared, box: [1, 2] }, ["/box"]],
    ["nothing open", given([4, 5, 3], [], undefined), ["/number/by"]],
    [
      "the largest with nothing open",
      { number: { places: [4, 5] }, box: every, goal: { largest: true } },
      ["/goal/largest"],
    ],
    ["two goals", { ...shared, goal: { value: "place-1", largest: true } }, ["/goal"]],
    ["the ? asked of cards", of(3, [1, 2, 3], { value: "place-1" }), ["/goal/value"]],
    [
      "no number its tests pass",
      { ...of(2, [1, 3], { largest: true }), number: { places: 2, by: [2] } },
      ["/goal/largest"],
    ],
  ])("refuses %s", (_, input, paths) => {
    expect(at(input)).toEqual(paths);
  });
});
