// The lesson of grade 4 on what never changes, of cups turned over, by the kind's rules: every
// state a step has words for is reached; the state a step waits for meets the step's own goal in the
// fewest moves, though the scene's own goal is never met; the fork's two ways stand as its options
// tell them; and the keys of the four tasks solved alone stand among the answers their tasks offer.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { moves } from "./index.ts";
import type { Move } from "./kind.ts";
import type { Scene, ThingsScene } from "./scene.ts";

const given = (name: string): object =>
  (
    JSON.parse(readFileSync(new URL(`vectors/${name}.json`, import.meta.url), "utf8")) as {
      scene: object;
    }
  ).scene;
const sceneOf = (name: string): Scene => {
  const read = moves.read(given(name));
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const keyOf = (name: string) =>
  (proofJson(prove(moves, given(name), "0")) as { key?: unknown }).key;

/** How many of those turned stood, and how many did not. */
const turn = (up: number, down: number): Move => ({ turn: { up, down } });
const more = turn(0, 2);
const [same, fewer] = [turn(1, 1), turn(2, 0)];

/** How many stand after each of the moves, the start first. */
const standing = (scene: Scene, ...made: readonly Move[]): readonly unknown[] => {
  let state = moves.start(scene);
  const all: unknown[] = [state.up];
  for (const move of made) {
    const next = moves.play(scene, state, move, { version: 0, seed: "0" });
    if (!next.ok) throw new Error(`${JSON.stringify(move)}: ${next.reason}`);
    state = next.state;
    all.push(state.up);
  }
  return all;
};

describe("the key, five cups by two", () => {
  test("waits for two cups and then for four by goals of its steps, on the key's own row", () => {
    expect(keyOf("moves-turned-key")).toBe("unreachable");
    expect(keyOf("moves-turned-two-stand")).toBe(1);
    expect(keyOf("alternation-4-key-four")).toBe(2);
    const rest = (name: string) => ({ ...given(name), goal: null });
    expect(rest("moves-turned-two-stand")).toEqual(rest("moves-turned-key"));
    expect(rest("alternation-4-key-four")).toEqual(rest("moves-turned-key"));
    const met = (name: string) => [0, 2, 4].filter((up) => moves.meets(sceneOf(name), { up }));
    expect(met("moves-turned-key")).toEqual([]);
    expect(met("moves-turned-two-stand")).toEqual([2]);
    expect(met("alternation-4-key-four")).toEqual([4]);
  });

  test("shows in four moves all that one does to the number, and no fifth cup on the way", () => {
    const scene = sceneOf("moves-turned-key");
    expect(standing(scene, more, more, same, fewer)).toEqual([0, 2, 4, 4, 2]);
    expect(standing(scene, more, fewer)).toEqual([0, 2, 0]);
    const last = moves.play(scene, { up: 4 }, turn(0, 1), { version: 0, seed: "0" });
    expect(last).toMatchObject({ ok: false, reason: "not-so-many" });
  });
});

test("the fork, four cups by three, tries 3 and 2, and to the end comes to all four", () => {
  const scene = sceneOf("moves-turned-fork") as ThingsScene;
  expect(scene.ways?.map(({ id, lines }) => [id, lines])).toEqual([
    ["tries", [0, 3, 2]],
    ["four", [0, 3, 2, 1, 4]],
  ]);
});

test("the box, three cups by two, comes to two in a move, to none back, and never to three", () => {
  const scene = sceneOf("alternation-4-box-two");
  expect(keyOf("alternation-4-box-two")).toBe(1);
  expect(keyOf("moves-turned-riddle")).toBe("unreachable");
  expect(standing(scene, more, same, fewer)).toEqual([0, 2, 2, 0]);
  expect([0, 2].filter((up) => moves.meets(scene, { up }))).toEqual([2]);
});

test.each([
  ["four-lamps", 2, [2, 1, 4, 8]],
  ["plates", 9, [8, 9, 6, 11, 10]],
  ["felix-cups", 6, [6, 7, 1, 5, 3]],
  ["seven-cups", 5, [4, 3, 5, 7]],
])("the task %s has the key %i, one of the numbers it offers", (name, key, offered) => {
  expect(keyOf(`alternation-4-${name}`)).toBe(key);
  expect(offered).toContain(key);
});
