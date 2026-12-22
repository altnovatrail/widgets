// The second year's lesson of ways on the rules of tree: a third group joined to the pairs of two.
// The key's tree grown whole meets the goal of the step that expects it, whichever node grew first,
// and none of the step's wrong states does; the fork's right option grows the one pair it may; each
// part a step's tap takes or a hint shows is a part of its scene at the state the step's view lays;
// and each number asked is the count of its scene, the lesson's and those of Сам.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { tree } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";

const at = { version: 0, seed: "0" };

function scene(name: string): Scene {
  const file = new URL(`./vectors/enumeration-2-${name}.json`, import.meta.url);
  const read = tree.read((JSON.parse(readFileSync(file, "utf8")) as { scene: unknown }).scene);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
}

/** The state the taps of a view or of a learner reach on a scene, node by node. */
function stateAfter(on: Scene, nodes: readonly string[]): State {
  let state = tree.start(on);
  for (const grow of nodes) {
    const played = tree.play(on, state, { grow } as Move, at);
    if (!played.ok) throw new Error(`${grow}: ${played.reason}`);
    state = played.state;
  }
  return state;
}

const FOX = ["fox", "fox.castle", "fox.island"];
const BEAR = ["bear", "bear.castle", "bear.island"];
const ends = (...pairs: string[]) => pairs.flatMap((p) => [`${p}.drum`, `${p}.lantern`]);

describe("the key", () => {
  const key = scene("key");
  const step2 = scene("key-grown");
  const met = (nodes: readonly string[]) => tree.meets(step2, stateAfter(key, nodes));

  test("step 2 expects the tree grown whole, whichever hero grew first", () => {
    const grown = ["bear", "bear.castle", "bear.island", "fox", "fox.castle", "fox.island", "root"];
    for (const nodes of [
      [...FOX, ...BEAR],
      [...BEAR, ...FOX],
      ["fox", "bear", "bear.island", "fox.island", "fox.castle", "bear.castle"],
    ]) {
      expect(stateAfter(key, nodes)).toEqual({ grown });
      expect(met(nodes)).toBe(true);
    }
  });

  test("each wrong state of step 2 meets no goal: the view's own, the fox's places, the pairs alone, the fox's list", () => {
    const wrong: [readonly string[], readonly string[]][] = [
      [[], ["root"]],
      [["fox"], ["fox", "root"]],
      [
        ["fox", "bear"],
        ["bear", "fox", "root"],
      ],
      [FOX, ["fox", "fox.castle", "fox.island", "root"]],
      [
        [...FOX, "bear", "bear.castle"],
        ["bear", "bear.castle", "fox", "fox.castle", "fox.island", "root"],
      ],
    ];
    for (const [nodes, grown] of wrong) {
      expect(stateAfter(key, nodes)).toEqual({ grown });
      expect(met(nodes), grown.join()).toBe(false);
    }
  });

  test("names each part a step rings or hints at the state its view lays", () => {
    const start = parts(key).map((p) => p.id);
    for (const id of ["level-1", "level-2", "level-3", "fox", "bear"]) expect(start).toContain(id);
    const grown = parts(key, [], stateAfter(key, [...FOX, ...BEAR])).map((p) => p.id);
    for (const id of [
      ...ends("fox.castle", "fox.island", "bear.castle", "bear.island"),
      ...["option-3", "option-4", "option-6", "option-8"],
    ])
      expect(grown).toContain(id);
  });
});

describe("the fork", () => {
  const fork = scene("fork");

  test("the right option grows the last pair's four ends, and no other pair grows", () => {
    const state = stateAfter(fork, ["cat.rocket"]);
    expect(state).toEqual({ grown: ["cat", "cat.rocket", "owl", "root"] });
    const laid = parts(fork, [], state).map((p) => p.id);
    expect(laid.filter((id) => id.startsWith("cat.rocket."))).toHaveLength(4);
    for (const grow of ["owl.boat", "owl.rocket", "cat.boat"])
      expect(tree.play(fork, state, { grow }, at)).toEqual({ ok: false, reason: "closed" });
  });

  test("the hint's pair stands from the start", () => {
    expect(parts(fork).map((p) => p.id)).toContain("cat.rocket");
  });
});

describe("the riddle and the box", () => {
  test("the riddle names the rabbit on the bus, its hint; the box the twelve ends, two of which the rule takes", () => {
    expect(parts(scene("riddle")).map((p) => p.id)).toContain("rabbit.bus");
    const laid = parts(scene("box")).map((p) => p.id);
    expect(laid.filter((id) => /^(rabbit|hedgehog)\..*\./.test(id))).toHaveLength(12);
    expect(scene("box").witness?.taken).toEqual({
      "rabbit.rocket.umbrella": 0,
      "hedgehog.rocket.umbrella": 0,
    });
  });
});

test.each([
  ["riddle", 10],
  ["key", 8],
  ["fork", 16],
  ["box", 10],
  ["lunch-box", 9],
  ["road-vehicles", 4],
  ["camp-cards", 20],
  ["day-out", 18],
] as const)("the count of %s is %i", (name, count) => {
  expect(scene(name).count).toBe(count);
});
