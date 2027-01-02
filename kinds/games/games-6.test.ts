// Grade 6's lesson of games on the kind, by its scene vectors: the right state of each step is one
// its moves reach and the proof lists, the states the lesson has words for as mistakes are reached
// and meet no goal, the fork's three partners are those its options light, and the options of the
// tasks of Сам are judged as their keys.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { games } from "./index.ts";
import type { AnyMove, AnyScene, AnyState } from "./modes.ts";

interface Proof {
  readonly key: Json;
  readonly witness: { readonly ways: number; readonly right: readonly AnyState[] };
}
const inputOf = (name: string): unknown => {
  const file = new URL(`./vectors/games-6-${name}.json`, import.meta.url);
  return (JSON.parse(readFileSync(file, "utf8")) as { scene: unknown }).scene;
};
const sceneOf = (name: string): AnyScene => {
  const read = games.read(inputOf(name));
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const proofOf = (name: string) => proofJson(prove(games, inputOf(name), "0")) as unknown as Proof;
const played = (scene: AnyScene, ...moves: readonly AnyMove[]): AnyState =>
  moves.reduce((state, move) => {
    const next = games.play(scene, state, move, { version: 0, seed: "0" });
    if (!next.ok) throw new Error(`${JSON.stringify(move)}: ${next.reason}`);
    return next.state;
  }, games.start(scene));
const covers = (...squares: number[]): AnyMove[] => squares.map((cover) => ({ cover }));

describe("grade 6's lesson of games", () => {
  test("the riddle and its box: the middle of five, then the one square left", () => {
    expect(proofOf("riddle")).toMatchObject({ key: 3, witness: { ways: 1 } });
    const box = sceneOf("box");
    expect(proofOf("box").witness.right).toEqual([played(box, ...covers(3, 5))]);
    for (const first of [1, 2, 4, 5]) {
      expect(games.meets(box, played(box, ...covers(first)))).toBe(false);
      expect(games.moves(box, played(box, ...covers(first)))).toEqual([]);
    }
  });

  test("the key: the partner lit, covered, and the game played to its one end", () => {
    const key = sceneOf("key");
    const lit: AnyMove = { partner: { of: 3, by: "turn" } };
    const start = { child: [], other: [3], turn: "child" };
    expect(played(key, lit)).toEqual({ ...start, pair: [3, 7] });
    const covered = { child: [7], other: [1, 3], turn: "child", pair: [] };
    expect(played(key, lit, ...covers(7))).toEqual(covered);
    expect(played(key, ...covers(7))).toEqual(covered);
    const { key: count, witness } = proofOf("key");
    expect(count).toBe(2);
    expect(witness.right).toEqual([played(key, ...covers(7, 5))]);
    // Every other first square loses at once.
    for (const first of [1, 5, 6, 8]) {
      expect(games.moves(key, played(key, ...covers(first)))).toEqual([]);
    }
    expect(proofOf("key-first")).toMatchObject({
      key: 7,
      witness: { right: [{ child: [7], other: [1, 3], turn: "child" }] },
    });
    expect(proofOf("key-partner").witness).toMatchObject({
      touch: false,
      right: [{ pair: [3, 7] }],
    });
  });

  test("the fork: two squares win, so it asks the rule, and two of the three rules' partners touch", () => {
    const fork = sceneOf("fork");
    expect(proofOf("fork").key).toEqual([4, 7]);
    const pairs = (["upright", "level", "turn"] as const).map(
      (by) => (played(fork, { partner: { of: 2, by } }) as { pair: readonly number[] }).pair,
    );
    expect(pairs).toEqual([
      [2, 3],
      [2, 6],
      [2, 7],
    ]);
    const start = games.start(fork);
    const taken = [3, 6, 7].map((cover) =>
      games.play(fork, start, { cover }, { version: 0, seed: "0" }),
    );
    expect(taken.map((each) => (each.ok ? "taken" : each.reason))).toEqual([
      "beside",
      "beside",
      "taken",
    ]);
    // The farthest square loses at once.
    expect(games.moves(fork, played(fork, ...covers(8)))).toEqual([]);
  });

  test("the tasks of Сам: 5, 9, the partner 6 and 3 from the larger heap", () => {
    const keys = ["own-row", "own-ring", "own-board", "own-heaps"].map((name) => proofOf(name).key);
    expect(keys).toEqual([5, 9, 6, 3]);
  });
});
