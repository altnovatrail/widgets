// The rules of beads of three colours: what a change does to a gap and to what is left over of it,
// for every board of up to twenty; which colour can be alone, against the gaps; the rests written;
// what the scene and the rules refuse; the keys of grade 6's lesson on invariants; and how many
// states the fullest boards have.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import {
  aloneIn,
  alones,
  type Counts,
  change,
  type Gift,
  gapOf,
  gaps,
  restOf,
  stepOf,
} from "./counters.ts";
import { limit, moves, workLimit } from "./index.ts";
import type { Move, State } from "./kind.ts";
import type { Scene } from "./scene.ts";
import { movesSchema, schemaId, version } from "./schema.ts";

const beads = (counts: Counts, more: object = {}) => ({
  counters: {
    colors: ["red", "yellow", "blue"].map((color, i) => ({ color, count: counts[i] })),
    ...more,
  },
});
const shown = { gaps: true, rests: true };
const played = (counts: Counts, goal: object, more: object = shown) => ({
  ...beads(counts, more),
  moves: ["change"],
  goal,
});
const ALONE = { alone: true };

const keyOf = (scene: unknown) => (proofJson(prove(moves, scene, "0")) as { key?: unknown }).key;
const readOf = (input: unknown): Scene => {
  const read = moves.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const errorsOf = (input: unknown) => {
  const read = moves.read(input);
  return read.ok ? [] : read.errors;
};
const play = (input: unknown, ...made: readonly unknown[]): State | string => {
  const scene = readOf(input);
  let state = moves.start(scene);
  for (const move of made) {
    const next = moves.play(scene, state, move as Move, { version: 0, seed: "0" });
    if (!next.ok) return next.reason;
    state = next.state;
  }
  return state;
};
const change2 = (a: string, b: string) => ({ change: [a, b] });
const rest = (gap: number, is: number) => ({ rest: { gap, is } });

/** Every board of three colours with so many beads. */
const boards = (all: number): readonly Counts[] =>
  Array.from({ length: all + 1 }, (_, a) =>
    Array.from({ length: all + 1 - a }, (_, b): Counts => [a, b, all - a - b]),
  ).flat();

describe("a change of beads", () => {
  test("leaves of each gap the same rest", () => {
    for (const gives of [1, 2] as const) {
      for (const board of boards(9)) {
        for (const two of gaps) {
          const after = change(board, two, gives);
          if (typeof after === "string") continue;
          for (const gap of gaps) {
            const by = Math.abs(gapOf(after, gap) - gapOf(board, gap));
            // The greater may become the less, so a gap crosses nought within a change.
            const across = gapOf(after, gap) + gapOf(board, gap);
            expect([by, across].some((n) => n === 0 || n === stepOf(gives))).toBe(true);
          }
          const left = (counts: Counts) =>
            gaps.map((gap) => restOf(counts, gap, gives) === 0).join();
          expect(left(after)).toBe(left(board));
        }
      }
    }
  });

  test("takes two colours that are there", () => {
    expect(change([2, 4, 9], [0, 1], 2)).toEqual([1, 3, 11]);
    expect(change([4, 5, 6], [1, 2], 1)).toEqual([5, 4, 5]);
    expect(change([2, 4, 9], [1, 1], 2)).toBe("same-color");
    expect(change([0, 4, 9], [0, 1], 2)).toBe("none-left");
  });
});

describe("which colour can be alone", () => {
  // Two and two of the others must go evenly, so their gap goes into the step evenly; of one that
  // comes for two the last colour may be the one whose count is odd apart from the others' .
  test("is the one between whose others the gap goes evenly where two come", () => {
    for (let all = 2; all <= 20; all++) {
      for (const board of boards(all)) {
        if (board.filter((n) => n > 0).length < 2) continue;
        const even = [
          [1, 2],
          [0, 2],
          [0, 1],
        ] as const;
        const told = even.flatMap((two, color) => (restOf(board, two, 2) === 0 ? [color] : []));
        // Two beads of two colours are changed once, and their colours are gone.
        expect([...alones(board, 2).keys()].sort(), board.join()).toEqual(told);
      }
    }
  });

  test("names a way that leads there", () => {
    for (const gives of [1, 2] as readonly Gift[]) {
      for (const [color, way] of alones([4, 5, 6], gives)) {
        let now: Counts = [4, 5, 6];
        for (const two of way) now = change(now, two, gives) as Counts;
        expect(aloneIn(now)).toBe(color);
      }
    }
    expect([...alones([4, 5, 6], 1).keys()]).toEqual([1]);
  });
});

test("the keys of the lesson on invariants", () => {
  expect(keyOf(played([2, 4, 9], ALONE))).toBe("unreachable");
  expect(keyOf(played([1, 4, 7], ALONE))).toBe(4);
  expect(keyOf(played([1, 1, 4], ALONE))).toBe(1);
  expect(keyOf(played([2, 5, 8], ALONE))).toBe(5);
  expect(keyOf(played([1, 2, 8], { alone: "red" }))).toBe(8);
  expect(keyOf(played([1, 2, 8], { alone: "blue" }))).toBe("unreachable");
  const which = (counts: Counts, more?: object) =>
    keyOf({ ...beads(counts, more), goal: { alone: "which" } });
  expect(which([1, 2, 8])).toEqual(["color-red"]);
  expect(which([3, 6, 10])).toEqual(["color-blue"]);
  expect(which([4, 5, 6], { gives: 1 })).toEqual(["color-yellow"]);
  expect(which([1, 4, 7])).toEqual(["color-blue", "color-red", "color-yellow"]);
});

test("a change clears the rests written, which were those of the gaps before", () => {
  const scene = { ...beads([2, 4, 9], shown), moves: ["change", "rest"], goal: { rests: true } };
  expect(play(scene, rest(1, 2), rest(2, 2))).toMatchObject({ rests: [2, 2, null] });
  expect(play(scene, rest(1, 2), change2("red", "blue"))).toEqual({
    beads: { red: 1, yellow: 6, blue: 8 },
    rests: [null, null, null],
  });
  expect(moves.meets(readOf(scene), play(scene, rest(1, 2), rest(2, 2), rest(3, 1)) as State)).toBe(
    true,
  );
  expect(moves.meets(readOf(scene), play(scene, rest(1, 2)) as State)).toBe(false);
});

test("the rules refuse what moves nothing", () => {
  const scene = { ...played([1, 1, 4], ALONE), moves: ["change", "rest"] };
  expect(play(scene, change2("green", "red"))).toBe("no-color");
  expect(play(scene, change2("red", "red"))).toBe("same-color");
  expect(play(scene, change2("red", "yellow"), change2("red", "blue"))).toBe("none-left");
  expect(play(scene, rest(1, 0), rest(1, 0))).toBe("same");
  for (const move of [rest(0, 1), rest(1, 3), { rest: 1 }, { change: ["red"] }, { change: 2 }]) {
    expect(play(scene, move), JSON.stringify(move)).toBe("not-a-move");
  }
  const look = beads([1, 1, 4]);
  expect(play(look, change2("red", "yellow"))).toBe("op-not-in-scene");
  expect(play(played([1, 1, 4], ALONE), rest(1, 0))).toBe("op-not-in-scene");
});

test("a state from outside that is no state of beads is the start", () => {
  const scene = readOf({ ...played([2, 4, 9], ALONE), moves: ["change", "rest"] });
  const after = (state: unknown) =>
    moves.play(scene, state as State, { rest: { gap: 1, is: 0 } }, { version: 0, seed: "0" });
  for (const state of [{}, { beads: { red: 2 } }, { beads: { red: -1, yellow: 1, blue: 1 } }, 4]) {
    expect(after(state)).toMatchObject({ state: { beads: { red: 2, yellow: 4, blue: 9 } } });
  }
  expect(after({ beads: { red: 1, yellow: 3, blue: 11 }, rests: [7, 1] })).toEqual({
    ok: true,
    state: { beads: { red: 1, yellow: 3, blue: 11 }, rests: [0, 1, null] },
  });
});

const way = (id: string, ...made: readonly (readonly string[])[]) => ({
  id,
  label: id,
  moves: made.map((change) => ({ change })),
});

describe("two ways", () => {
  const scene = {
    ...beads([1, 2, 8]),
    ways: [way("one", ["yellow", "blue"]), way("other", ["red", "yellow"], ["yellow", "blue"])],
  };

  test("are laid whole, each from the beads as given", () => {
    expect(play(scene, { lay: "other" }, { lay: "one" })).toEqual({
      beads: { red: 3, yellow: 1, blue: 7 },
      laid: ["other", "one"],
    });
    expect(play(scene, { lay: "one" }, { lay: "one" })).toBe("laid");
    expect(play(scene, { lay: "none" })).toBe("no-way");
    expect(moves.moves(readOf(scene), moves.start(readOf(scene)))).toHaveLength(2);
  });

  test("are refused with a change that takes no beads", () => {
    const told = (...made: readonly (readonly string[])[]) => ({
      ...scene,
      ways: [scene.ways[0], way("other", ...made)],
    });
    const at = "/ways/1/moves/1";
    expect(errorsOf(told(["red", "yellow"], ["red", "blue"]))).toEqual([
      { path: at, message: "two colours that each have a bead" },
    ]);
    expect(errorsOf(told(["red", "yellow"], ["green", "blue"]))).toEqual([
      { path: at, message: "colours of the scene" },
    ]);
    expect(errorsOf(told(["red", "yellow"], ["blue", "blue"]))).toEqual([
      { path: at, message: "two colours" },
    ]);
    expect(errorsOf(told(["red", "yellow"], ["pink", "blue"]))).toEqual([
      { path: at, message: "colours of the scene" },
    ]);
    expect(errorsOf(told(["red", "yellow"], ["red"]))).toEqual([
      { path: at, message: "a move, change with two colours" },
    ]);
  });
});

describe("a scene of beads", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(movesSchema());
  const valid = ajv.compile({ $ref: schemaId(version) });
  const colored = (...colors: readonly (readonly [string, number])[]) => ({
    counters: { colors: colors.map(([color, count]) => ({ color, count })) },
  });
  const both = { ...beads([2, 4, 9], shown), moves: ["change", "rest"] };

  // A scene, where the kind refuses it or null where it reads, and whether the schema takes it.
  test.each<[string, unknown, string | null, boolean]>([
    ["with nothing but beads", beads([2, 4, 9]), null, true],
    ["with a colour of no bead", beads([2, 4, 0]), null, true],
    ["of two colours told", colored(["red", 1], ["blue", 2]), "/counters/colors", false],
    [
      "of a colour twice",
      colored(["red", 1], ["red", 2], ["blue", 1]),
      "/counters/colors/1/color",
      true,
    ],
    [
      "of a colour of no name",
      colored(["pinkish", 1], ["red", 2], ["blue", 1]),
      "/counters/colors/0/color",
      false,
    ],
    ["of twenty-one", beads([7, 7, 7]), "/counters/colors", true],
    ["of one colour alone", beads([0, 7, 0]), "/counters/colors", true],
    ["where three come", beads([2, 4, 9], { gives: 3 }), "/counters/gives", false],
    ["with rests and no gaps", beads([2, 4, 9], { rests: true }), "/counters/rests", false],
    [
      "with rests to write that stand nowhere",
      { ...beads([2, 4, 9]), moves: ["rest"] },
      "/moves",
      false,
    ],
    [
      "with both played where one comes",
      { ...both, counters: { ...both.counters, gives: 1 } },
      "/moves",
      true,
    ],
    ["with a colour asked it has not", played([1, 2, 8], { alone: "green" }), "/goal/alone", true],
    [
      "with no colour that can be alone",
      { ...beads([2, 4, 9]), goal: { alone: "which" } },
      "/goal/alone",
      true,
    ],
    [
      "with a goal of changes and none played",
      { ...beads([2, 4, 9]), goal: ALONE },
      "/goal/alone",
      true,
    ],
    [
      "with the rests asked and none played",
      played([2, 4, 9], { rests: true }),
      "/goal/rests",
      false,
    ],
    ["with the rests not asked", { ...both, goal: { rests: false } }, "/goal/rests", false],
    [
      "with a number of a colour it has not",
      played([2, 4, 9], { beads: { green: 1 } }),
      "/goal/beads/green",
      true,
    ],
    [
      "with too many of a colour",
      played([2, 4, 9], { beads: { red: 21 } }),
      "/goal/beads/red",
      false,
    ],
  ])("%s", (_, scene, path, takes) => {
    expect(errorsOf(scene).map((error) => error.path)).toEqual(path === null ? [] : [path]);
    expect(valid(scene)).toBe(takes);
  });
});

test("the fullest boards stay within the kind's limits", () => {
  const count = (scene: object) => {
    const found = stateGraph(moves, scene, "0");
    return found.ok ? [found.graph.nodes.length, found.graph.work] : found;
  };
  const scene = { ...played([6, 7, 7], ALONE), moves: ["change", "rest"] };
  expect(count(scene)).toEqual([4_928, 5_554_408]);
  expect(limit).toBeGreaterThan(4_928);
  expect(workLimit).toBeGreaterThan(5_554_408);
  for (const more of [{}, { gives: 1 }]) {
    const [states] = count(played([6, 7, 7], ALONE, more)) as [number];
    expect(states).toBeLessThan(300);
  }
  // Of every board of twenty with both played, none has more.
  const most = boards(20)
    .filter((board) => board.filter((n) => n > 0).length > 1)
    .map((board) => {
      const seen = new Set([board.join()]);
      const open = [board];
      for (const now of open) {
        for (const two of gaps) {
          const next = change(now, two, 2);
          if (typeof next === "string" || seen.has(next.join())) continue;
          seen.add(next.join());
          open.push(next);
        }
      }
      return seen.size;
    });
  expect(Math.max(...most) * 64).toBe(4_928);
});
