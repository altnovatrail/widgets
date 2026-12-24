// The lesson of pouring of grade 3 by the kind's rules: every state a step of the lesson has a word
// for is reached, and holds the litres its words say; the state a step waits for meets the scene's
// goal or the step's own in the fewest moves; the fork's two ways come to 4 litres; and the keys of
// the four tasks solved alone stand among the numbers their tasks offer.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { moves } from "./index.ts";
import type { Move, State } from "./kind.ts";
import { parts } from "./parts.ts";
import type { JugScene } from "./scene.ts";

const given = (name: string): object =>
  (
    JSON.parse(
      readFileSync(new URL(`vectors/moves-pouring-${name}.json`, import.meta.url), "utf8"),
    ) as { scene: object }
  ).scene;
const sceneOf = (input: unknown): JugScene => {
  const read = moves.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene as JugScene;
};
const keyOf = (input: unknown) => (proofJson(prove(moves, input, "0")) as { key?: unknown }).key;

const played = (scene: JugScene, ...made: readonly Move[]): State =>
  made.reduce((state: State, move) => {
    const next = moves.play(scene, state, move, { version: 0, seed: "0" });
    if (!next.ok) throw new Error(`${JSON.stringify(move)}: ${next.reason}`);
    return next.state;
  }, moves.start(scene));

const fill = (jug: string): Move => ({ fill: jug });
const empty = (jug: string): Move => ({ empty: jug });
const over: Move = { pour: { from: "big", to: "small" } };
const backs: Move = { pour: { from: "small", to: "big" } };
const two = [fill("big"), over];
const four = [...two, empty("small"), over];

/** What the small jug and the big one hold after moves. */
const held = (scene: JugScene, ...made: readonly Move[]) => {
  const { holds } = played(scene, ...made);
  return [holds?.small, holds?.big];
};

describe("the key", () => {
  const scene = sceneOf(given("key"));

  test("waits for 5 litres in the big jug by the step's own goal, 2 moves, then for the scene's 2", () => {
    const step = { ...given("key"), goal: { amount: { litres: 5, in: "big" } } };
    expect(keyOf(step)).toBe(2);
    expect(moves.meets(sceneOf(step), played(scene, ...two))).toBe(true);
    expect(moves.meets(scene, played(scene, ...two))).toBe(false);
    expect(keyOf(given("key"))).toBe(4);
    expect(moves.meets(scene, played(scene, ...four))).toBe(true);
  });

  test("comes from its start to each state step 1 has a word for", () => {
    expect(held(scene, fill("big"))).toEqual([0, 8]);
    expect(held(scene, fill("small"))).toEqual([3, 0]);
    expect(held(scene, fill("small"), backs)).toEqual([0, 3]);
    expect(held(scene, fill("small"), fill("big"))).toEqual([3, 8]);
    expect(held(scene, ...two, empty("small"))).toEqual([0, 5]);
    expect(held(scene, ...four)).toEqual([3, 2]);
  });

  test("comes from 3 and 5 to each state step 3 has a word for", () => {
    expect(held(scene, ...two)).toEqual([3, 5]);
    expect(held(scene, ...two, backs)).toEqual([0, 8]);
    expect(held(scene, ...two, empty("big"))).toEqual([3, 0]);
    expect(held(scene, ...two, fill("big"))).toEqual([3, 8]);
    expect(held(scene, ...four, empty("small"))).toEqual([0, 2]);
    expect(held(scene, ...four, empty("small"), over)).toEqual([2, 0]);
  });

  test("hides the big jug's number and the one of line 2, and no other part", () => {
    const hidden = ["level-big", "log.2.big"];
    const ids = (gone: readonly string[]) => parts(scene, gone).map(({ id }) => id);
    expect(ids([]).filter((id) => !ids(hidden).includes(id))).toEqual(hidden);
    expect(ids([])).toEqual(expect.arrayContaining(["tap", "jug-small", "jug-big", "log.0"]));
  });
});

test("the fork's two ways come to 4 litres, by the small jug first in 8 moves, by the big in 6", () => {
  const scene = sceneOf(given("fork"));
  expect(scene.ways?.map(({ id, moves: told }) => [id, told.length])).toEqual([
    ["small-first", 8],
    ["big-first", 6],
  ]);
  for (const { lines } of scene.ways ?? []) expect(lines.at(-1)?.[1]).toBe(4);
  const { ways: _, ...jugs } = given("fork") as Record<string, unknown>;
  const asked = { ...jugs, moves: ["fill", "empty", "pour"], goal: { amount: { litres: 4 } } };
  expect(keyOf(asked)).toBe(6);
});

test("the box comes to 3 litres in 4 moves, and to each state the step has a word for", () => {
  const scene = sceneOf(given("box"));
  expect(keyOf(given("box"))).toBe(4);
  expect(held(scene, ...four)).toEqual([4, 3]);
  expect(moves.meets(scene, played(scene, ...four))).toBe(true);
  expect(held(scene, fill("small"))).toEqual([4, 0]);
  expect(held(scene, fill("small"), backs)).toEqual([0, 4]);
  expect(held(scene, fill("big"))).toEqual([0, 11]);
  expect(held(scene, ...two)).toEqual([4, 7]);
  expect(held(scene, ...two, empty("small"))).toEqual([0, 7]);
  expect(held(scene, ...four, empty("small"))).toEqual([0, 3]);
  expect(held(scene, ...four, empty("small"), over)).toEqual([3, 0]);
});

test.each([
  ["bubble-mix", 1, [1, 2, 3, 6, 10]],
  ["scooter-wash", 2, [1, 2, 3, 4, 7]],
  ["rain-bucket", 4, [1, 2, 3, 4, 6]],
  ["sea-water", 5, [1, 5, 6, 7, 8]],
])("the task %s has the key %i, one of the numbers it offers", (name, key, offered) => {
  expect(keyOf(given(name))).toBe(key);
  expect(offered).toContain(key);
});
