// Grade 6's lesson of averages on the kind, by its scene vectors: the right state of each step is one
// its moves reach and the proof lists, the states the lesson has words for as mistakes are reached and
// meet no goal, and the keys of the tasks of Сам are the answers told by the means alone.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { balance } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { type LeverScene, leverMeets, leverStanding, turnsOf } from "./leverKind.ts";

const inputOf = (name: string): { readonly lever: Record<string, never> } => {
  const file = new URL(`./vectors/averages-6-${name}.json`, import.meta.url);
  return (JSON.parse(readFileSync(file, "utf8")) as { scene: never }).scene;
};
const sceneOf = (name: string): Scene & LeverScene => {
  const read = balance.read(inputOf(name));
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene as Scene & LeverScene;
};
const proofOf = (name: string) =>
  proofJson(prove(balance, inputOf(name), "0")) as unknown as {
    readonly key: Json;
    readonly witness: { readonly right?: readonly State[] };
  };
const played = (scene: Scene, ...moves: readonly Move[]): State =>
  moves.reduce<State>((state, move) => {
    const next = balance.play(scene, state, move, { version: 0, seed: "0" });
    if (!next.ok) throw new Error(`${JSON.stringify(move)}: ${next.reason}`);
    return next.state;
  }, balance.start(scene));
const turns = (scene: LeverScene, state: State) =>
  Object.values(turnsOf(scene.lever, leverStanding(scene, state)) ?? {});
const write = (group: "left" | "right", number: number): Move => ({ distance: { group, number } });
const shift = (group: "left" | "right", by: number): Move => ({ shift: { group, by } });
const set = (group: "left" | "right", to: number): Move => ({ shift: { group, to } });

describe("grade 6's lesson of averages", () => {
  test("the riddle tells no number, and its box comes to four for one", () => {
    expect(proofOf("riddle").key).toBe(4);
    expect(balance.start(sceneOf("riddle"))).toEqual({});
    const box = sceneOf("box");
    expect(proofOf("box").key).toBe(4);
    expect(proofOf("box").witness.right).toContainEqual(played(box, set("left", 4)));
    // As many of each, and the two groups the other way round.
    expect(turns(box, played(box, set("left", 1)))).toEqual([2, 8]);
    expect(leverMeets(box, played(box, set("left", 1)))).toBe(false);
  });

  test("the key: both distances, then twenty and ten, forty on each side", () => {
    const first = sceneOf("key-distances");
    const both = played(first, write("left", 2), write("right", 4));
    expect(balance.meets(first, both)).toBe(true);
    for (const [left, right] of [
      [4, 2],
      [6, 6],
      [2, 6],
    ] as const) {
      const wrong = played(first, write("left", left), write("right", right));
      expect(balance.meets(first, wrong)).toBe(false);
    }
    const key = sceneOf("key");
    const level = played(key, write("left", 2), write("right", 4), shift("left", 5));
    expect(turns(key, level)).toEqual([40, 40]);
    expect(proofOf("key").key).toBe(20);
    expect(proofOf("key-per").key).toBe(2);
    expect(proofOf("key").witness.right).toContainEqual(level);
    expect(turns(key, played(key))).toEqual([30, 60]);
    expect(turns(key, played(key, shift("right", 5)))).toEqual([20, 80]);
  });

  test("the fork: of the three ways to pour, eight of the strong alone level the beam", () => {
    const fork = sceneOf("fork");
    const ways = [12, 10, 8].map((n) => turns(fork, played(fork, set("right", n))));
    expect(ways).toEqual([
      [80, 180],
      [100, 150],
      [120, 120],
    ]);
    expect(proofOf("fork").witness.right).toEqual([played(fork, set("right", 8))]);
  });

  test("the keys of the tasks of Сам are those their means tell", () => {
    for (const [name, answer, other] of [
      ["own-points", 6, 12],
      ["own-nuts", 8, 16],
      ["own-juice", 8, 4],
      ["own-adults", 70, 5],
    ] as const) {
      expect(proofOf(name).key, name).toBe(answer);
      const { groups, mean } = sceneOf(name).lever;
      const asked = (sceneOf(name).goal as unknown as { group: "left" | "right" }).group;
      const rest = groups[asked === "left" ? "right" : "left"].mean;
      const sum = answer * groups[asked].mean + other * rest;
      expect(sum, name).toBe((answer + other) * mean);
    }
  });
});
