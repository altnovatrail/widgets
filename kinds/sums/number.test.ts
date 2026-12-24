import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import { limit, sums, workLimit } from "./index.ts";
import { heldAt, type Move, placesTogether, type Scene, type State } from "./kind.ts";
import { numberOf } from "./number.ts";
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
    expect([scene.number, scene.once, scene.asked]).toEqual([{ places: 4 }, true, null]);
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
    const keeps = { first: true, parity: null };
    expect(numberOf(2, [5, 6], "largest", laidTwice, keeps)).toBe(null);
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
