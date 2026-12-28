// The lesson of motion of grade 5 by the kind's rules: every state a step of the lesson expects or
// has a word for is reached from where the step begins; the state a step waits for meets the step's
// own goal or the scene's, and no other state the step names does; the minutes each option of the
// fork and of the box plays; the gap the words tell at each hour; and the keys of the four tasks
// solved alone, each counted here hour by hour too.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { moves } from "./index.ts";
import type { State } from "./kind.ts";
import { gapAt } from "./road.ts";
import type { RoadScene } from "./scene.ts";

const given = (name: string): object =>
  (
    JSON.parse(readFileSync(new URL(`vectors/motion-5-${name}.json`, import.meta.url), "utf8")) as {
      scene: object;
    }
  ).scene;
const sceneOf = (input: unknown): RoadScene => {
  const read = moves.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene as RoadScene;
};
const keyOf = (input: unknown) => (proofJson(prove(moves, input, "0")) as { key?: unknown }).key;

const run = (scene: RoadScene, hours: readonly number[]): State =>
  hours.reduce((state: State, minute) => {
    const next = moves.play(scene, state, { minute }, { version: 0, seed: "0" });
    if (!next.ok) throw new Error(`${minute}: ${next.reason}`);
    return next.state;
  }, moves.start(scene));

const gaps = (scene: RoadScene, last: number) =>
  Array.from({ length: last + 1 }, (_, hour) => gapAt(scene.road, hour));

describe("the key", () => {
  const key = given("key");

  test("is six hours, and the gap 120 when the car sets off", () => {
    expect(keyOf(key)).toBe(6);
    expect(keyOf({ ...key, goal: { apart: { at: 2 } } })).toBe(120);
    expect({ ...key, goal: { apart: { at: 2 } } }).toEqual(given("key-gap"));
    expect(gaps(sceneOf(key), 6)).toEqual([0, 60, 120, 90, 60, 30, 0]);
  });

  // The hours before the step, the step's scene, the hours it waits for and those it has words for.
  test.each([
    ["the first step", 0, sceneOf(given("key-gap")), 2, [0, 1, 3]],
    ["the last step", 3, sceneOf(key), 6, [3, 4, 5]],
  ] as const)(
    "reaches what %s waits for, and it alone meets the goal",
    (_, from, scene, right, wrong) => {
      const at = (hour: number) =>
        run(
          scene,
          [from, ...Array.from({ length: hour - from }, () => 1)].filter((n) => n > 0),
        );
      expect(at(right)).toEqual({ minute: right });
      expect(moves.meets(scene, at(right))).toBe(true);
      for (const hour of wrong) {
        expect(at(hour)).toEqual({ minute: hour });
        expect(moves.meets(scene, at(hour)), String(hour)).toBe(false);
      }
    },
  );
});

test("the fork's options show the gap their words tell, and the right one alone meets", () => {
  const scene = sceneOf(given("fork"));
  expect(keyOf(given("fork"))).toBe(5);
  expect(gaps(scene, 5)).toEqual([480, 400, 320, 240, 120, 0]);
  for (const [hours, met] of [
    [5, true],
    [3, false],
    [4, false],
  ] as const) {
    expect(moves.meets(scene, run(scene, [hours])), String(hours)).toBe(met);
  }
});

test("the box runs the riddle's two, an hour alone and an hour together", () => {
  const scene = sceneOf(given("box"));
  const riddle = sceneOf(given("riddle"));
  expect(riddle.road).toEqual(scene.road);
  expect(riddle.box).toEqual([1, 2, 3, 6]);
  expect(keyOf(given("box"))).toBe(2);
  expect(gaps(scene, 2)).toEqual([0, 6, 0]);
  expect(moves.meets(scene, run(scene, [1]))).toBe(false);
  expect(moves.meets(scene, run(scene, [1, 1]))).toBe(true);
});

test("the tasks solved alone have the keys counted hour by hour", () => {
  const met = (scene: RoadScene) => {
    for (let hour = 1; ; hour++) if (gapAt(scene.road, hour) === 0) return hour;
  };
  expect([keyOf(given("hat")), met(sceneOf(given("hat")))]).toEqual([20, 20]);
  expect([keyOf(given("tents")), gapAt(sceneOf(given("tents")).road, 8)]).toEqual([18, 18]);
  expect([keyOf(given("old-bus")), met(sceneOf(given("old-bus")))]).toEqual([7, 7]);
  // Thirty seconds at 35 metres less 20 are both lengths together.
  expect(keyOf(given("goods-train"))).toBe(30 * (35 - 20) - 120);
});
