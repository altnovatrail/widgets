// Grade 4's lesson of games on the kind, by its scene vectors: every state a step of the lesson
// expects is one its moves reach and meets the goal of its step, whatever way the learner came, and
// each state the lesson has words for as a mistake is reached and is not that state; the fork's three
// takes end where its options say; and the options of the four tasks of Сам are judged as their keys.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { counted as games } from "./index.ts";
import type { Move, State } from "./kind.ts";
import type { Scene } from "./scene.ts";

const sceneOf = (name: string): Scene => {
  const file = new URL(`./vectors/games-4-${name}.json`, import.meta.url);
  const read = games.read((JSON.parse(readFileSync(file, "utf8")) as { scene: unknown }).scene);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const keyOf = (name: string): Json => {
  const file = new URL(`./vectors/games-4-${name}.json`, import.meta.url);
  const { scene } = JSON.parse(readFileSync(file, "utf8")) as { scene: unknown };
  return (proofJson(prove(games, scene, "0")) as { readonly key: Json }).key;
};
const played = (scene: Scene, ...moves: Move[]): State =>
  moves.reduce((state, move) => {
    const next = games.play(scene, state, move, { version: 0, seed: "0" });
    if (!next.ok) throw new Error(`${JSON.stringify(move)}: ${next.reason}`);
    return next.state;
  }, games.start(scene));
const marks = (...numbers: number[]): Move[] => numbers.map((mark) => ({ mark }));
const takes = (...numbers: number[]): Move[] => numbers.map((take) => ({ take }));

/** The states of a step, each by the moves that lead to it from the scene. */
interface Step {
  readonly scene: string;
  readonly right: readonly Move[];
  readonly state: State;
  readonly wrong: readonly (readonly [State, readonly Move[]])[];
}
const at = (left: number, ...bad: number[]): State => ({ left, turn: "child", bad });

const steps: { readonly [step: string]: Step } = {
  "the smallest bad number": {
    scene: "key-three",
    right: marks(4, 3, 4),
    state: at(7, 3),
    wrong: [
      [at(7), []],
      ...[[1], [2], [1, 2], [4], [5], [6], [3, 6], [7]].map(
        (bad) => [at(7, ...bad), marks(...bad)] as const,
      ),
    ],
  },
  "the next one": {
    scene: "key-six",
    right: marks(3, 6),
    state: at(7, 3, 6),
    wrong: [[3], [3, 4], [3, 5], [3, 4, 5], [3, 7], [3, 6, 7], [6], []].map(
      (bad) => [at(7, ...bad), marks(...bad)] as const,
    ),
  },
  "the game": {
    scene: "key",
    right: [...marks(3, 6), ...takes(1, 2, 2)],
    state: { left: 0, turn: "other", bad: [3, 6] },
    wrong: [
      [at(7, 3, 6), marks(3, 6)],
      [at(5, 3, 6), [...marks(3, 6), ...takes(1)]],
      [at(3, 3, 6), [...marks(3, 6), ...takes(2)]],
      [at(3, 3, 6), [...marks(3, 6), ...takes(1, 1)]],
      [at(2, 3, 6), [...marks(3, 6), ...takes(1, 2)]],
      [at(0, 3, 6), [...marks(3, 6), ...takes(2, 1)]],
    ],
  },
  "the riddle's game": {
    scene: "box",
    right: takes(1, 2),
    state: { left: 0, turn: "other" },
    wrong: [
      [{ left: 4, turn: "child" }, []],
      [{ left: 2, turn: "child" }, takes(1)],
      [{ left: 0, turn: "child" }, takes(2)],
      [{ left: 0, turn: "child" }, takes(1, 1)],
    ],
  },
};

describe("the steps of the lesson", () => {
  test.each(Object.entries(steps))("%s", (_, step) => {
    const scene = sceneOf(step.scene);
    const end = played(scene, ...step.right);
    expect(end).toEqual(step.state);
    expect(games.meets(scene, end)).toBe(true);
    for (const [state, moves] of step.wrong) {
      expect(played(scene, ...moves)).toEqual(state);
      expect(state).not.toEqual(step.state);
    }
  });

  test("a mark that is bad too is no fault of the first step's goal, and any wrong one is", () => {
    const scene = sceneOf("key-three");
    const met = steps["the smallest bad number"]?.wrong.filter(([state]) =>
      games.meets(scene, state),
    );
    expect(met?.map(([state]) => state.bad)).toEqual([[3, 6]]);
  });

  test("the fork's options end lost, won and at the bad 5", () => {
    const scene = sceneOf("fork");
    const supposed = (suppose: number) => played(scene, { suppose });
    expect(supposed(4)).toEqual({ left: 0, turn: "child", bad: [] });
    expect(supposed(3)).toEqual({ left: 0, turn: "other", bad: [] });
    expect(supposed(2)).toEqual(at(5));
  });
});

test("the tasks of Сам have one right option each, of the five", () => {
  const options: { readonly [task: string]: readonly Json[] } = {
    tulips: [1, 2, 3, 4, 6],
    strawberries: [
      [5, 9, 13],
      [3, 6, 9, 12],
      [1, 2, 3],
      [4, 8, 12],
      [4, 7, 10, 13],
    ],
    lemons: [1, 3, 4, 5, "unreachable"],
    apples: [1, 3, 4, 5, 16],
  };
  const right = Object.entries(options).map(([task, all]) => {
    const key = JSON.stringify(keyOf(task));
    return all.flatMap((option, i) => (JSON.stringify(option) === key ? [i + 1] : []));
  });
  expect(right).toEqual([[2], [4], [5], [3]]);
});
