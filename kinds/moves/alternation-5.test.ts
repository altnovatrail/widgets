// The lesson of grade 5 on what can be left on a board, by the kind's rules: every state a step has
// words for is reached from where the step begins; the state a step waits for meets the step's own
// goal, though the scene's is never met; the sums the words tell; the fork's ways stand as its options tell them; and the keys of the four tasks
// solved alone, each found here by every order of the moves too.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { type Left, sumOf, type Wiped } from "./board.ts";
import type { BoardScene } from "./boardScene.ts";
import { moves } from "./index.ts";

type Given = { readonly board: { readonly numbers: readonly number[] }; readonly goal?: object };

const given = (name: string): Given =>
  (
    JSON.parse(
      readFileSync(new URL(`vectors/alternation-5-${name}.json`, import.meta.url), "utf8"),
    ) as { scene: Given }
  ).scene;
const sceneOf = (input: unknown): BoardScene => {
  const read = moves.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene as BoardScene;
};
const keyOf = (input: unknown) => (proofJson(prove(moves, input, "0")) as { key?: unknown }).key;

/** The numbers left after each move, those of the start first. */
function played(scene: BoardScene, made: readonly Wiped[]): readonly Left[] {
  let state = moves.start(scene);
  const all = [state.board as Left];
  for (const two of made) {
    const next = moves.play(scene, state, { wipe: two }, { version: 0, seed: "0" });
    if (!next.ok) throw new Error(`${two}: ${next.reason}`);
    state = next.state;
    all.push(state.board as Left);
  }
  return all;
}

const NINE: Wiped = [9, 6];
const THREES: Wiped = [3, 3];

/** A state with the moves to it from where its step begins. */
interface Reached {
  readonly left: Left;
  readonly by: readonly Wiped[];
}

interface Step {
  readonly scene: string;
  /** The moves the step's view plays. */
  readonly view: readonly Wiped[];
  readonly goal: { readonly left: number } | { readonly last: number };
  /** The fewest moves to the goal, from the scene's start. */
  readonly key: number;
  /** What the step waits for, by each way there is to it. */
  readonly right: Left;
  readonly ways: readonly (readonly Wiped[])[];
  readonly wrong: readonly Reached[];
}

const STEPS: Readonly<Record<string, Step>> = {
  "the first move": {
    ...{ scene: "key", view: [], goal: { left: 4 }, key: 1 },
    right: [2, 3, 3, 5],
    ways: [[NINE]],
    wrong: [
      { left: [2, 3, 5, 6, 9], by: [] },
      { left: [2, 3, 4, 6], by: [[9, 5]] },
    ],
  },
  "the two threes": {
    ...{ scene: "key", view: [NINE], goal: { left: 3 }, key: 2 },
    right: [0, 2, 5],
    ways: [[THREES]],
    wrong: [
      { left: [2, 3, 3, 5], by: [] },
      { left: [2, 2, 3], by: [[5, 3]] },
      { left: [1, 3, 5], by: [[3, 2]] },
      { left: [3, 3, 3], by: [[5, 2]] },
    ],
  },
  "the end": {
    ...{ scene: "key", view: [NINE, THREES], goal: { left: 1 }, key: 4 },
    right: [3],
    // Any order from 0, 2 and 5 ends at three.
    ways: (
      [
        [5, 2],
        [2, 0],
        [5, 0],
      ] as const
    ).map((two, i) => [two, i === 0 ? [3, 0] : [5, 2]]),
    wrong: [
      { left: [0, 2, 5], by: [] },
      { left: [2, 5], by: [[2, 0]] },
      { left: [0, 3], by: [[5, 2]] },
    ],
  },
  "the box": {
    ...{ scene: "box", view: [], goal: { last: 2 }, key: 2 },
    right: [2],
    ways: [
      [
        [2, 1],
        [3, 1],
      ],
    ],
    wrong: [
      { left: [1, 2, 3], by: [] },
      { left: [1, 3], by: [[2, 1]] },
      { left: [1, 1], by: [[3, 2]] },
      { left: [2, 2], by: [[3, 1]] },
      {
        left: [0],
        by: [
          [3, 2],
          [1, 1],
        ],
      },
    ],
  },
};

describe("the steps that play", () => {
  test("stand on scenes whose own goal never comes", () => {
    expect([keyOf(given("key")), keyOf(given("box"))]).toEqual(["unreachable", "unreachable"]);
  });

  test.each(Object.entries(STEPS))("%s: what it waits for meets its own goal", (_, step) => {
    const input = { ...given(step.scene), goal: step.goal };
    const scene = sceneOf(input);
    expect(keyOf(input)).toBe(step.key);
    const end = (by: readonly Wiped[]) => played(scene, [...step.view, ...by]).at(-1);
    for (const way of step.ways) expect(end(way)).toEqual(step.right);
    expect(moves.meets(scene, { board: step.right })).toBe(true);
    for (const { left, by } of step.wrong) {
      expect(end(by)).toEqual(left);
      // A goal of a count is met by another board of as many numbers: the step compares the board.
      const met = "left" in step.goal && left.length === step.goal.left;
      expect(moves.meets(scene, { board: left }), left.join()).toBe(met);
    }
  });

  test("bring the sums the words read, and one move alone brings four at once", () => {
    const key = sceneOf(given("key"));
    expect(played(key, [NINE, THREES]).map(sumOf)).toEqual([25, 13, 7]);
    expect(played(key, [[9, 5]])[1]).toContain(4);
    const box = sceneOf(given("box"));
    const two: readonly Wiped[] = [
      [2, 1],
      [3, 1],
    ];
    expect(played(box, two).map(sumOf)).toEqual([6, 4, 2]);
  });

  test("end the key at any odd number up to nine, as its last words say", () => {
    const { goal: _, ...rest } = given("key");
    const comes = (number: number) => keyOf({ ...rest, goal: { last: number } });
    expect([1, 3, 5, 7, 9].map(comes)).toEqual([4, 4, 4, 4, 4]);
    expect([0, 2, 4, 6, 8].map(comes)).toEqual(Array.from({ length: 5 }, () => "unreachable"));
  });
});

test("the fork lays a way to nought, a try that ends at four and a way to two", () => {
  const ways = (name: string) =>
    sceneOf(given(name)).ways?.map(({ id, lines }) => [id, lines.map(sumOf)]);
  const zero = ["zero", [28, 16, 8, 4, 2, 0, 0]];
  expect(ways("fork")).toEqual([zero, ["tried", [28, 26, 24, 20, 16, 10, 4]]]);
  expect(ways("fork-more")).toEqual([zero, ["two", [28, 26, 24, 20, 16, 10, 2]]]);
  const more = (number: number) =>
    keyOf({ ...given("fork"), ways: undefined, moves: ["wipe"], goal: { last: number } });
  expect([0, 2, 4, 6].map(more)).toEqual([6, 6, 6, 6]);
  expect([1, 3, 5].map(more)).toEqual(["unreachable", "unreachable", "unreachable"]);
});

describe("the tasks solved alone", () => {
  /** Every number that can be the last one, by every order of the moves. */
  function ends(left: readonly number[], become: (a: number, b: number) => number): Set<number> {
    if (left.length === 1) return new Set(left);
    const found = new Set<number>();
    left.forEach((a, i) => {
      left.slice(i + 1).forEach((b, j) => {
        const rest = left.filter((_, n) => n !== i && n !== i + 1 + j);
        for (const end of ends([...rest, become(a, b)], become)) found.add(end);
      });
    });
    return found;
  }
  const inOrder = (found: Set<number>) => [...found].sort((a, b) => a - b);
  const apart = (a: number, b: number) => Math.abs(a - b);

  test.each([
    ["robot-cards", 8, [2, 4, 6, 8, 10, 12], apart],
    ["chalk", 2, [1, 3, 5, 7], apart],
    ["machine", 44, [44], (a: number, b: number) => a + b + 2],
    ["clouds", 30, [18, 24, 28, 30, 34, 36, 40], apart],
  ] as const)("%s has the key %i", (name, key, can, become) => {
    expect(keyOf(given(name))).toBe(key);
    expect(inOrder(ends(given(name).board.numbers, become))).toEqual(can);
  });
});
