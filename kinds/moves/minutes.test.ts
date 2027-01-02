// A river whose riders are told by their minutes: a crossing takes as many as the slowest aboard
// does; the fewest minutes against every plan gone through, for the rules look at a few alone; the
// minutes a scene counts; what it refuses; the keys of grade 6's lesson on pouring; and the litres
// that can or never can be in a jug.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import {
  allOver,
  atStart,
  type Boat,
  cross,
  crossings,
  crossingTakes,
  maxGone,
  quickestTo,
  type Standing,
} from "./boat.ts";
import { limit, moves, workLimit } from "./index.ts";
import type { Move, State } from "./kind.ts";
import type { BoatScene, Scene } from "./scene.ts";
import { movesSchema, schemaId, version } from "./schema.ts";

const river = (minutes: readonly number[], seats = 2) => ({
  boat: {
    seats,
    riders: minutes.map((n, i) => ({ id: "abcde".charAt(i), picture: "cat", minutes: n })),
  },
  moves: ["cross"],
});
const quickest = (minutes: readonly number[], seats?: number) => ({
  ...river(minutes, seats),
  goal: { quickest: true },
});
const keyOf = (scene: unknown) => (proofJson(prove(moves, scene, "0")) as { key?: unknown }).key;
const readOf = (input: unknown): Scene => {
  const read = moves.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const boatOf = (minutes: readonly number[], seats?: number): Boat =>
  (readOf(river(minutes, seats)) as BoatScene).boat;
const aboard = (...ids: readonly string[]) => ({
  cross: Object.fromEntries(ids.map((id) => [id, 1])),
});
const play = (input: unknown, ...made: readonly Move[]): State | string => {
  const scene = readOf(input);
  let state = moves.start(scene);
  for (const move of made) {
    const next = moves.play(scene, state, move, { version: 0, seed: "0" });
    if (!next.ok) return next.reason;
    state = next.state;
  }
  return state;
};

/** The fewest minutes of every plan of so many crossings, each gone through whole. */
function least(boat: Boat, left: number, at: Standing = atStart(boat)): number {
  if (allOver(boat, at)) return at.minutes as number;
  if (left === 0) return Number.POSITIVE_INFINITY;
  return Math.min(
    ...crossings(boat, at).map((who) => least(boat, left - 1, cross(boat, at, who) as Standing)),
  );
}

test("the fewest minutes are those of the best of all the plans", () => {
  for (const minutes of [
    [1, 2, 5],
    [3, 5, 10],
    [2, 4, 9],
    [6, 6, 6],
  ]) {
    const boat = boatOf(minutes);
    expect(quickestTo(boat, (at) => allOver(boat, at))?.minutes).toBe(least(boat, 5));
  }
  for (const minutes of [
    [2, 4, 9, 12],
    [2, 7, 8, 9],
    [1, 2, 6, 9],
  ]) {
    const boat = boatOf(minutes);
    expect(quickestTo(boat, (at) => allOver(boat, at))?.minutes).toBe(least(boat, 5));
  }
});

test("the keys of the lesson on pouring", () => {
  expect(keyOf(quickest([2, 4, 9, 12]))).toBe(26);
  expect(keyOf(quickest([2, 7, 8, 9]))).toBe(28);
  expect(keyOf(quickest([1, 2, 5]))).toBe(8);
  expect(keyOf(quickest([1, 5, 6, 7]))).toBe(20);
  expect(keyOf(quickest([1, 3, 6, 8, 12]))).toBe(29);
  expect(keyOf(quickest([3, 5, 10]))).toBe(18);
  const each = [aboard("a", "d"), aboard("a"), aboard("a", "c"), aboard("a"), aboard("a", "b")];
  const state = play(river([2, 4, 9, 12]), ...each);
  expect(state).toMatchObject({ minutes: 29, boat: "far" });
  const at29 = { ...river([2, 4, 9, 12]), goal: { across: { minutes: 29 } } };
  expect(keyOf(at29)).toBe(5);
  expect(moves.meets(readOf(at29), state as State)).toBe(true);
  expect(moves.meets(readOf(quickest([2, 4, 9, 12])), state as State)).toBe(false);
});

test("a crossing takes as long as the slowest aboard, and the last minute counted ends them", () => {
  const boat = boatOf([2, 4, 9, 12]);
  expect(crossingTakes(boat, { a: 1, d: 1 })).toBe(12);
  expect(crossingTakes(boat, {})).toBe(0);
  const slow = river([20, 1]);
  expect(play(slow, aboard("a"), aboard("a"), aboard("a"))).toMatchObject({ minutes: 60 });
  expect(play(slow, aboard("a"), aboard("a"), aboard("a"), aboard("a"))).toBe("too-long");
});

test("a state from outside with no minutes told is the start", () => {
  const scene = readOf(river([2, 4]));
  const far = { a: 1, b: 0 };
  const next = (state: unknown) =>
    moves.play(scene, state as State, aboard("b"), { version: 0, seed: "0" });
  expect(next({ far, boat: "near", minutes: 2 })).toMatchObject({ state: { minutes: 6 } });
  for (const minutes of [undefined, -1, 61, "2"]) {
    expect(next({ far, boat: "near", minutes })).toMatchObject({
      state: { far: { a: 0, b: 1 }, minutes: 4 },
    });
  }
});

describe("a scene of riders told by their minutes", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(movesSchema());
  const valid = ajv.compile({ $ref: schemaId(version) });
  const untimed = (count: number) => ({
    boat: {
      seats: 2,
      riders: river(Array(count).fill(1)).boat.riders.map(({ id, picture }) => ({ id, picture })),
    },
  });
  const [one, other] = river([2, 4]).boat.riders;
  const stands = { far: { a: 1 }, boat: "far" };

  // A scene, where the kind refuses it or null where it reads, and whether the schema takes it.
  test.each<[string, unknown, string | null, boolean]>([
    ["of five", river([1, 2, 3, 4, 5]), null, true],
    ["of four with none told", untimed(4), null, true],
    ["of five with none told", untimed(5), "/boat/riders", false],
    [
      "of six in five sorts",
      {
        boat: {
          seats: 2,
          riders: [
            ...river([1, 2, 3, 4]).boat.riders,
            { id: "e", picture: "cat", minutes: 5, count: 2 },
          ],
        },
      },
      "/boat/riders",
      true,
    ],
    [
      "of one told and one not",
      { boat: { seats: 2, riders: [one, { id: "b", picture: "cat" }] } },
      "/boat/riders",
      true,
    ],
    [
      "of more than twenty minutes",
      { boat: { seats: 2, riders: [one, { ...other, minutes: 21 }] } },
      "/boat/riders/1/minutes",
      false,
    ],
    ["all over at a minute", { ...river([2, 4]), goal: { across: { minutes: 4 } } }, null, true],
    [
      "all over at a minute of no count",
      { ...river([2, 4]), goal: { across: { minutes: 61 } } },
      "/goal/across/minutes",
      false,
    ],
    [
      "with none told and a minute asked",
      { ...untimed(2), moves: ["cross"], goal: { across: { minutes: 4 } } },
      "/goal/across/minutes",
      true,
    ],
    [
      "with none told and the fewest asked",
      { ...untimed(2), moves: ["cross"], goal: { quickest: true } },
      "/goal/quickest",
      true,
    ],
    [
      "with the fewest asked and no crossing",
      { ...untimed(2), goal: { quickest: true } },
      "/goal/quickest",
      false,
    ],
    [
      "with a broken rule asked among crossings told",
      {
        boat: river([2, 4]).boat,
        goal: { breaks: { moves: [{ cross: { a: 1 } }, { cross: {} }] } },
      },
      "/goal/breaks",
      true,
    ],
    ["whose fewest pass the last minute", quickest([20, 20, 20, 20]), "/goal/quickest", true],
    [
      "whose crossings pass the last minute",
      { ...river([20, 20, 20, 20]), goal: { across: true } },
      "/goal/across",
      true,
    ],
    [
      "of a place at a minute",
      { ...river([2, 4]), goal: { stands: { ...stands, minutes: 2 } } },
      null,
      true,
    ],
    ["of a place at any minute", { ...river([2, 4]), goal: { stands } }, null, true],
    [
      "whose place is past the last minute",
      {
        ...river([20, 20, 20, 20]),
        goal: { stands: { far: { a: 1, b: 1, c: 1, d: 1 }, boat: "far" } },
      },
      "/goal/stands",
      true,
    ],
  ])("%s", (_, scene, path, takes) => {
    const read = moves.read(scene);
    expect(read.ok ? [] : read.errors.map((error) => error.path)).toEqual(
      path === null ? [] : [path],
    );
    expect(valid(scene)).toBe(takes);
  });
});

test("five riders of many minutes stay within the kind's limits", () => {
  // The most of a search over many sets of minutes; each of five on a bank, the boat on one and a
  // minute of the sixty are more than any scene has.
  const found = stateGraph(moves, river([1, 2, 2, 3, 6], 3), "0");
  expect(found.ok && [found.graph.nodes.length, found.graph.work]).toEqual([3_359, 2_644_963]);
  expect(limit).toBeGreaterThan(2 ** 5 * 2 * (maxGone + 1));
  expect(workLimit).toBeGreaterThan(2 * 2_644_963);
});

describe("the litres in a jug", () => {
  const tank = {
    jugs: [
      { id: "tank", capacity: 20, holds: 20 },
      { id: "nine", capacity: 9 },
      { id: "six", capacity: 6 },
    ],
    moves: ["pour"],
  };

  test("never are four, out of a full tank", () => {
    expect(keyOf({ ...tank, goal: { never: { among: [4, 5, 8, 9] } } })).toBe(4);
    const found = stateGraph(moves, tank, "0");
    const held = found.ok
      ? new Set(found.graph.nodes.flatMap(({ state }) => Object.values(state.holds ?? {})))
      : new Set();
    expect([4, 5, 8, 9].map((n) => held.has(n))).toEqual([false, true, true, true]);
  });

  test("are one of those told, or the scene is refused", () => {
    const asks = (goal: object) => {
      const read = moves.read({ ...tank, goal });
      return read.ok ? [] : read.errors;
    };
    expect(asks({ comes: { among: [4, 7, 12, 5] } })).toEqual([]);
    expect(asks({ comes: { among: [5, 8] } })).toHaveLength(1);
    expect(asks({ never: { among: [5, 8] } })).toHaveLength(1);
    expect(asks({ never: { among: [5, 21] } })).toHaveLength(1);
  });

  test("are those the learner's own moves can come to, or any where none is played", () => {
    const two = {
      jugs: [
        { id: "a", capacity: 3 },
        { id: "b", capacity: 5 },
      ],
      tap: true,
      goal: { comes: { among: [4, 6] } },
    };
    expect(keyOf(two)).toBe(4);
    expect(keyOf({ ...two, moves: ["fill", "pour", "empty"] })).toBe(4);
    for (const some of [["pour"], ["fill", "empty"]]) {
      expect(moves.read({ ...two, moves: some }).ok, some.join()).toBe(false);
    }
  });
});
