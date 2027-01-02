// The kind expr with a letter, in Node: what the reading refuses beyond the scene vectors; the moves
// that put a box, a sum and a number where they stand, wrong ones among them; a state reported from
// outside; the keys, each by its one exact division, held to a search of every number; and the graph,
// whose moves are the right ones alone.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { expr } from "./index.ts";
import type { Move } from "./kind.ts";
import { together, worth } from "./letter.ts";
import { type LetterState, letterMeets, writingOf } from "./letterKind.ts";
import { type LetterScene, readLetterScene, saidTwice } from "./letterScene.ts";

const read = (input: unknown): LetterScene => {
  const r = expr.read(input);
  if (!r.ok || r.scene.mode !== "letter") throw new Error(JSON.stringify(r));
  return r.scene;
};
const errorsOf = (input: unknown) => {
  const r = readLetterScene(input);
  return r.ok ? [] : r.errors.map(({ path }) => path);
};
const play = (scene: LetterScene, ...moves: readonly Move[]): LetterState => {
  let state = expr.start(scene);
  for (const move of moves) {
    const played = expr.play(scene, state, move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(`${JSON.stringify(move)}: ${played.reason}`);
    state = played.state;
  }
  return state as LetterState;
};
const refusal = (scene: LetterScene, state: LetterState, move: unknown) => {
  const played = expr.play(scene, state, move as Move, { version: 0, seed: "0" });
  return played.ok ? null : played.reason;
};
const proof = (input: unknown) =>
  proofJson(prove(expr, input, "0")) as { key: Json; witness: { [member: string]: Json } };

const row = (first: number | null, second: number | null, count: number, last: number) => ({
  row: [first, second, ...Array.from({ length: count - 3 }, () => null), last],
});
const key = { letter: row(5, null, 6, 50), box: [6, 7, 9], goal: { letter: true } };

describe("the reading of a scene with a letter", () => {
  test("names each thing wrong at its place", () => {
    const letter = key.letter;
    expect(errorsOf({})).toEqual([""]);
    expect(errorsOf({ letter: 5 })).toEqual(["/letter"]);
    expect(errorsOf({ letter: {} })).toEqual(["/letter"]);
    expect(errorsOf({ letter: { row: [5, null] } })).toEqual(["/letter/row"]);
    expect(errorsOf({ letter: { row: [101, "y", 9] } })).toEqual([
      "/letter/row/0",
      "/letter/row/1",
    ]);
    expect(errorsOf({ letter: { wall: [[9], [null], [1, null, 2]] } })).toEqual(["/letter/wall/1"]);
    expect(errorsOf({ letter: { wall: [[9], [null, 4], [1, null, 2]] } })).toEqual([
      "/letter/wall/1/1",
    ]);
    expect(errorsOf({ letter: { machines: [["+5"]] } })).toEqual(["/letter/machines"]);
    expect(errorsOf({ letter: { machines: [["+5", "÷2"], ["×13"]] } })).toEqual([
      "/letter/machines/0/1",
      "/letter/machines/1/0",
    ]);
    expect(errorsOf({ letter: { machines: [["+101"], ["double"]] } })).toEqual([
      "/letter/machines/0/0",
      "/letter/machines/1/0",
    ]);
    // Less than nothing of ones: three times a number less 4 would hold −4 beside its letters.
    expect(errorsOf({ letter: { machines: [["×3", "-4"], ["+20"]] } })).toEqual([
      "/letter/machines",
    ]);
    expect(errorsOf({ letter, box: [7, 7, "+3"] })).toEqual(["/box/1", "/box/2"]);
    expect(errorsOf({ letter, suppose: true })).toEqual(["/suppose"]);
    expect(errorsOf({ letter: row(60, null, 4, 100), box: [1000], suppose: [20] })).toEqual([]);
    expect(errorsOf({ letter: { machines: [["×12"], ["×2", "+10"]] }, box: [1000] })).toEqual([
      "/box/0",
    ]);
  });

  test("names a goal it cannot ask", () => {
    const goal = (value: unknown, more: object = {}) =>
      errorsOf({ letter: key.letter, goal: value, ...more });
    expect(goal(7)).toEqual(["/goal"]);
    expect(goal({})).toEqual(["/goal"]);
    expect(goal({ letter: true, tile: "tile-3" })).toEqual(["/goal"]);
    expect(goal({ letter: 7 })).toEqual(["/goal/letter"]);
    expect(goal({ tile: "tile-6" })).toEqual(["/goal/tile"]);
    expect(goal({ tile: "tile-9" })).toEqual(["/goal/tile"]);
    expect(goal({ expr: "tile-2" })).toEqual(["/goal/expr"]);
    expect(goal({ expr: 3 })).toEqual(["/goal/expr"]);
    expect(goal({ tile: "tile-4" }, { box: [5, 6] })).toEqual(["/goal/tile"]);
    // What a box holds is asked with no number at all, so none need be right.
    expect(goal({ expr: "tile-6" }, { box: [5, 6] })).toEqual([]);
  });

  test("keeps two boxes together within the most of each", () => {
    expect(together({ ones: 60, letters: 1 }, { ones: 41, letters: 0 })).toBeUndefined();
    expect(together({ ones: 60, letters: 60 }, { ones: 40, letters: 41 })).toBeUndefined();
    expect(together({ ones: 60, letters: 1 }, { ones: 40, letters: 2 })).toEqual({
      ones: 100,
      letters: 3,
    });
  });
});

describe("the keys with a letter", () => {
  // Every number to 200 put in the letter's place: the scene's own is the one that makes the two alike.
  const solutions = (scene: LetterScene): number[] =>
    Array.from({ length: 201 }, (_, n) => n).filter((n) => {
      const [a, b] = saidTwice(scene).map(({ id, told }) => {
        const expression = scene.right.get(id);
        return [expression === undefined ? Number.NaN : worth(expression, n), told] as const;
      });
      return b === undefined ? a?.[0] === a?.[1] : a?.[0] === b[0];
    });

  test.each([
    ["the key", key.letter, 7],
    ["the riddle", row(2, null, 4, 12), 5],
    ["a wall", { wall: [[30], [null, null], [3, null, 5]] }, 11],
    ["a row with the letter first", row(null, 1, 8, 29), 2],
    ["the fork", { machines: [["×2", "+5"], ["+17"]] }, 12],
    [
      "two ages",
      {
        machines: [
          ["×3", "+12"],
          ["+12", "×2"],
        ],
      },
      12,
    ],
    ["an amount taken away", { machines: [["+6", "×3", "-4"], ["+20"]] }, 3],
    ["nothing at all", row(5, null, 4, 5), 0],
    ["nothing, of more letters in the second", { machines: [["+5"], ["×2", "+5"]] }, 0],
  ] as const)("is the one number that fits: %s", (_name, letter, value) => {
    const scene = read({ letter, goal: { letter: true } });
    expect(scene.value).toBe(value);
    expect(solutions(scene)).toEqual([value]);
    expect(proof({ letter, goal: { letter: true } })).toMatchObject({ key: value, asks: "value" });
  });

  test("are a box's two counts, and its number, with every state that meets them", () => {
    const counts = proof({ ...key, goal: { expr: "tile-4" } });
    expect(counts).toMatchObject({ key: [5, 2], asks: "values" });
    const number = proof({ ...key, goal: { tile: "tile-4" } });
    expect(number).toMatchObject({ key: 19, asks: "value" });
    const scene = read({ ...key, goal: { tile: "tile-4" } });
    for (const state of number.witness.right as unknown as LetterState[]) {
      expect(letterMeets(scene, state)).toBe(true);
    }
    expect(number.witness.ways).toBe(3);
  });
});

describe("the moves with a letter", () => {
  const scene = read(key);
  const named = { name: "tile-2" } as const;
  const first = { add: ["tile-1", "tile-2"] } as const;

  test("stand where they are wrong, off the graph, and meet no goal", () => {
    const wrong = play(scene, named, first, { add: ["tile-1", "tile-3"] });
    expect(wrong.built["tile-4"]).toEqual({ ones: 10, letters: 1 });
    expect(expr.moves(scene, wrong)).toEqual(scene.numbers.map((number) => ({ put: { number } })));
    expect(expr.meets(scene, play(scene, named, { put: { number: 7 } }))).toBe(true);
    const right = expr.play(scene, wrong, { put: { number: 7 } }, { version: 0, seed: "0" });
    expect(right.ok && expr.meets(scene, right.state)).toBe(false);
    const graph = stateGraph(expr, key, "0");
    const keys = graph.ok ? graph.graph.nodes.map(({ state }) => JSON.stringify(state)) : [];
    expect(keys.length).toBeGreaterThan(5);
    expect(keys).not.toContain(JSON.stringify(wrong));
  });

  test("take any box not told for the letter, and let it go while nothing is made", () => {
    const other = play(scene, { name: "tile-4" }, { put: { number: 6 } });
    expect(other).toEqual({ named: "tile-4", built: {}, put: 6 });
    expect(play(scene, { name: "tile-4" }, named)).toEqual({
      named: "tile-2",
      built: {},
      put: null,
    });
    expect(play(scene, named, { put: { number: 6 } }, named)).toEqual(expr.start(scene));
    // Five and the letter on the fourth go to the fifth, with two boxes empty before.
    expect(play(scene, { name: "tile-4" }, { add: ["tile-4", "tile-1"] }).built).toEqual({
      "tile-5": { ones: 5, letters: 1 },
    });
  });

  test("refuse what is no move of the scene's", () => {
    const start = expr.start(scene) as LetterState;
    for (const [move, reason] of [
      [{ name: 2 }, "not-a-move"],
      [{ add: ["tile-1"] }, "not-a-move"],
      [{ add: ["tile-1", 2] }, "not-a-move"],
      [{ build: 1 }, "not-a-move"],
      [{ put: 7 }, "not-a-move"],
      [{ put: { number: 7, thing: "a" } }, "not-a-move"],
      [{ name: "tile-2", put: { number: 7 } }, "not-a-move"],
      [{ hop: {} }, "op-not-in-scene"],
      [{ put: { number: 7 } }, "no-letter"],
    ] as const) {
      expect(refusal(scene, start, move), JSON.stringify(move)).toBe(reason);
    }
    const none = read({ letter: key.letter });
    expect(refusal(none, play(none, named), { put: { number: 7 } })).toBe("op-not-in-scene");
  });

  test("keep every box to four digits with every number of the cards", () => {
    const large = read({ letter: row(null, 1, 8, 29), box: [2, 1000] });
    const sums = [
      [1, 2],
      [1, 3],
      [4, 3],
      [5, 4],
      [6, 5],
    ].map(([a, b]): Move => ({ add: [`tile-${a}`, `tile-${b}`] }));
    const most = play(large, { name: "tile-1" }, ...sums);
    expect(most.built["tile-7"]).toEqual({ ones: 5, letters: 8 });
    // The letter thirteen times with 1 000 in its place is past four digits; the row's own is not.
    expect(refusal(large, most, { add: ["tile-7", "tile-6"] })).toBe("too-large");
    expect(refusal(large, most, { add: ["tile-7", "tile-4"] })).toBe("too-large");
    expect(refusal(large, most, { add: ["tile-7", "tile-2"] })).toBeNull();
  });
});

describe("a state from outside", () => {
  const scene = read(key);

  test("counts for what the rules can have made of it", () => {
    const made = (state: unknown) => {
      const { named, held, put } = writingOf(scene, state as LetterState);
      return { named, held: [...held.keys()], put };
    };
    expect(made(null)).toEqual({ named: null, held: ["tile-1"], put: null });
    expect(made({ named: "tile-6", built: 3, put: 7 })).toEqual({
      named: null,
      held: ["tile-1"],
      put: null,
    });
    expect(
      made({
        named: "tile-2",
        built: { "tile-3": { ones: 5, letters: 1 }, "tile-4": { ones: 6, letters: 1 }, x: 1 },
        put: 8,
      }),
    ).toEqual({ named: "tile-2", held: ["tile-1", "tile-2", "tile-3"], put: null });
    // No sum of two lands past an empty box, and none holds halves.
    for (const built of [
      { "tile-4": { ones: 5, letters: 1 } },
      { "tile-3": { ones: 2.5, letters: 1 } },
      { "tile-3": { ones: 5 } },
    ]) {
      expect(made({ named: "tile-2", built, put: 7 }).held).toEqual(["tile-1", "tile-2"]);
    }
  });

  test("of machines holds a box once the one before it stands, right", () => {
    const fork = read({
      letter: { machines: [["×2", "+5"], ["+17"]] },
      goal: { expr: "tile-1-3" },
    });
    const held = (built: object) => [...writingOf(fork, { built } as LetterState).held.keys()];
    expect(held({ "tile-1-3": { ones: 5, letters: 2 } })).toEqual(["tile-1-1", "tile-2-1"]);
    expect(held({ "tile-1-2": { ones: 1, letters: 2 } })).toEqual(["tile-1-1", "tile-2-1"]);
    expect(held({ "tile-1-2": { ones: 0, letters: 2 } })).toHaveLength(3);
  });
});
