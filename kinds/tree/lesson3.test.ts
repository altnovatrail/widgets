// The third year's lesson of ways on the rules of tree: a forbidden branch cut off before it grows.
// The branch of the key's one card grown meets the goal of the step that expects it, whichever
// card grew first, and no state short of it does; no other card grows; the fork's options grow the
// allowed pair and the forbidden one, and no other; each part a step crosses out, rings or hints at
// is a part of its scene at the state the step's view lays; and each number asked is the count of
// its scene, the lesson's and those of Сам, whose scenes keep the rows of one branch.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { tree } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";
import { drawable, leaves } from "./scene.ts";

const at = { version: 0, seed: "0" };

function scene(name: string): Scene {
  const file = new URL(`./vectors/enumeration-3-${name}.json`, import.meta.url);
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

const idsOf = (on: Scene, state?: State) => parts(on, [], state).map((part) => part.id);
const TWO = ["two", "two.zero", "two.four", "two.eight"];

describe("the key", () => {
  const key = scene("key");
  const step2 = scene("key-grown");
  const met = (nodes: readonly string[]) => tree.meets(step2, stateAfter(key, nodes));

  test("step 2 expects the branch of the 2 grown, whichever card after it grew first", () => {
    const grown = ["root", "two", "two.eight", "two.four", "two.zero"];
    for (const nodes of [TWO, ["two", "two.eight", "two.zero", "two.four"]]) {
      expect(stateAfter(key, nodes)).toEqual({ grown });
      expect(met(nodes)).toBe(true);
    }
  });

  test("each wrong state of step 2 meets no goal: the view's own, the 2 alone, a card in the middle left", () => {
    for (const nodes of [[], ["two"], TWO.slice(0, 3)]) expect(met(nodes)).toBe(false);
  });

  test("no other card grows, so every tap leads to the state and none away from it", () => {
    for (const grow of ["zero", "four", "eight"])
      expect(tree.play(key, tree.start(key), { grow }, at)).toEqual({
        ok: false,
        reason: "closed",
      });
  });

  test("names each part a step crosses out, rings or hints at", () => {
    expect(idsOf(key)).toEqual(expect.arrayContaining(["group", "zero", "two", "four", "eight"]));
    const grown = idsOf(key, stateAfter(key, TWO));
    for (const id of ["two.zero.four", "two.zero.eight", "option-6", "option-18", "option-24"])
      expect(grown).toContain(id);
    expect(grown.filter((id) => /^two\..*\./.test(id))).toHaveLength(6);
  });
});

test("the fork grows the allowed pair or the forbidden one, two ends each, and no other", () => {
  const fork = scene("fork");
  for (const pair of ["cap.umbrella", "hat.umbrella"]) {
    const laid = idsOf(fork, stateAfter(fork, [pair]));
    expect(laid.filter((id) => id.startsWith(`${pair}.`))).toHaveLength(2);
  }
  for (const grow of ["hat.lantern", "cap.lantern", "crown.umbrella", "crown.lantern"])
    expect(tree.play(fork, tree.start(fork), { grow }, at)).toEqual({
      ok: false,
      reason: "closed",
    });
});

test("the riddle names its hint, and the box nine pairs that grow no more, the two forbidden among them", () => {
  expect(idsOf(scene("riddle"))).toContain("penguin");
  const pairs = idsOf(scene("box")).filter((id) => /^(giraffe|cat|penguin)\./.test(id));
  expect(pairs).toHaveLength(9);
  expect(pairs).toEqual(expect.arrayContaining(["giraffe.car", "cat.boat"]));
});

test.each([
  ["riddle", 14],
  ["key", 18],
  ["fork", 10],
  ["box", 14],
  ["four-cards-new-number", 24],
  ["fridge-magnets-with-zero", 4],
  ["block-tower-small-green", 18],
  ["poster-owl-and-sun", 15],
] as const)("the count of %s is %i", (name, count) => {
  expect(scene(name).count).toBe(count);
});

test.each([
  ["four-cards-new-number", 24, 6],
  ["block-tower-small-green", 24, 6],
  ["poster-owl-and-sun", 18, 6],
] as const)(
  "%s plays nothing and keeps the rows of one branch, of %i ends %i",
  (name, all, kept) => {
    const own = scene(name);
    const may = drawable(own);
    expect(tree.moves(own, tree.start(own))).toEqual([]);
    expect(leaves(own)).toHaveLength(all);
    const ends = leaves(own).filter((leaf) => may?.has(leaf.parent ?? ""));
    expect(ends).toHaveLength(kept);
  },
);
