// The fourth year's lesson of ways on tree: everybody meets everybody, each meeting on the tree
// twice, so half its ends are the ways; and postcards, which go one way, where no half is taken.
// The state each step of the key and of the box expects meets the goal of the step, in either order
// of taps, and no state short of it does; each part a step takes a tap on, frames or hints at is a
// part of its scene at the state the step's view lays; no number of a step stands on an option an
// earlier step of its stage ringed; and each number asked is the count of its scene.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { tree } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";
import { drawable, leaves, waysOf } from "./scene.ts";

const at = { version: 0, seed: "0" };

function scene(name: string): Scene {
  const file = new URL(`./vectors/enumeration-4-${name}.json`, import.meta.url);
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

/** The parts of a scene once the nodes named are grown. */
const laid = (name: string, ...nodes: readonly string[]) => {
  const on = scene(name);
  return parts(on, [], stateAfter(on, nodes)).map((part) => part.id);
};
const options = (name: string) => laid(name).filter((id) => id.startsWith("option-"));
const PLAYERS = ["cat", "fox", "owl", "penguin", "bear"];

describe("the key", () => {
  test("step 1 expects the cat's branch grown, by a goal of its own, not met before", () => {
    const [key, step] = [scene("key"), scene("key-grown")];
    const grown = stateAfter(key, ["cat"]);
    expect(grown).toEqual({ grown: ["cat", "root"] });
    expect(tree.meets(step, grown)).toBe(true);
    expect(tree.meets(step, tree.start(key))).toBe(false);
    expect(tree.meets(key, grown)).toBe(false);
  });

  test.each(["key", "key-all", "key-left"])("no branch of %s but the cat's grows", (name) => {
    const on = scene(name);
    for (const grow of PLAYERS.slice(1))
      expect(tree.play(on, tree.start(on), { grow }, at)).toEqual({ ok: false, reason: "closed" });
  });

  test("step 3 lays the match of the cat and the fox on both branches, neither joined to the other", () => {
    const ids = laid("key-twice", "cat", "fox");
    expect(ids).toEqual(
      expect.arrayContaining(["cat.fox", "fox.cat", "fox.owl", "fox.penguin", "fox.bear"]),
    );
    expect(waysOf(scene("key-twice")).joined.size).toBe(0);
    expect(options("key-twice")).toEqual([]);
  });

  test("the hints name parts of their steps: the players, the cat's four ends, the ten matches", () => {
    expect(laid("key", "cat")).toEqual(expect.arrayContaining(PLAYERS));
    for (const name of ["key-all", "key-left"])
      expect(laid(name, "cat")).toEqual(
        expect.arrayContaining(PLAYERS.slice(1).map((other) => `cat.${other}`)),
      );
    expect(options("key-left")).toContain("option-ten");
  });

  test("the 20 ringed on step 2 and the 10 of step 4 are no options of a later step", () => {
    expect(options("key")).toEqual(["option-4", "option-9", "option-20", "option-25"]);
    expect(options("key-all")).toEqual(["option-5", "option-10", "option-15", "option-twenty"]);
    expect(options("key-left")).toEqual(["option-7", "option-ten", "option-13", "option-17"]);
  });

  test("the three matches that are over touch none of the cat's ends", () => {
    const over = scene("key-left").rules.map((rule) => JSON.stringify(rule));
    expect(over).toHaveLength(3);
    for (const rule of over) expect(rule).not.toContain("cat");
  });
});

test("the fork grows the cat's branch or the owl's, three ends each and none its own, and no other", () => {
  const fork = scene("fork");
  for (const friend of ["cat", "owl"]) {
    const ends = laid("fork", friend).filter((id) => id.startsWith(`${friend}.`));
    expect(ends).toHaveLength(3);
    expect(ends).not.toContain(`${friend}.${friend}`);
  }
  for (const grow of ["penguin", "giraffe"])
    expect(tree.play(fork, tree.start(fork), { grow }, at)).toEqual({
      ok: false,
      reason: "closed",
    });
});

describe("the box", () => {
  const [box, step] = [scene("box"), scene("box-grown")];

  test("step 1 expects both branches grown, by a goal of its own, whichever grew first", () => {
    for (const nodes of [
      ["cat", "owl"],
      ["owl", "cat"],
    ]) {
      const grown = stateAfter(box, nodes);
      expect(grown).toEqual({ grown: ["cat", "owl", "root"] });
      expect(tree.meets(step, grown)).toBe(true);
      expect(tree.meets(box, grown)).toBe(false);
    }
  });

  test("each wrong state of step 1 meets no goal: nothing grown, the cat's alone, the owl's alone", () => {
    for (const [nodes, grown] of [
      [[], ["root"]],
      [["cat"], ["cat", "root"]],
      [["owl"], ["owl", "root"]],
    ] as const) {
      const state = stateAfter(box, nodes);
      expect(state).toEqual({ grown });
      expect(tree.meets(step, state)).toBe(false);
    }
  });

  test("the hint's two ends are one hug: the owl's with the cat is joined to the cat's with the owl", () => {
    expect(laid("box", "cat", "owl")).toEqual(expect.arrayContaining(["cat.owl", "owl.cat"]));
    expect(waysOf(box).joined.get("owl.cat")).toBe("cat.owl");
  });
});

test.each([
  ["riddle", 6],
  ["key", 20],
  ["key-twice", 20],
  ["key-all", 10],
  ["key-left", 7],
  ["fork", 12],
  ["box", 6],
  ["two-stamps-tickets", 16],
  ["toy-train-wagons", 18],
  ["red-toy-car-plates", 8],
  ["teapot-table-plants", 17],
] as const)("the count of %s is %i", (name, count) => {
  expect(scene(name).count).toBe(count);
});

test.each([
  ["two-stamps-tickets", 16, 8],
  ["toy-train-wagons", 24, 6],
  ["red-toy-car-plates", 24, 6],
  ["teapot-table-plants", 24, 6],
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
