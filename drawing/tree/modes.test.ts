// Over which scenes the panel of tree lays the learner's undo and reset: a scene of coins the
// learner takes or tries a value on — the lesson's key, a task of Сам —, by the scene alone; none
// where an option alone is chosen, as in the riddle, nor over Шкатулка's hand, which plays nothing,
// nor over any scene of ways.
// Beside it, when a tree of ways laid is laid anew: in the order a state holds, and whole under a
// showing where the scene's moves leave some of it undrawn.
import { expect, test } from "vitest";
import type { Layout } from "./layout.ts";
import { laidFor, outgrown, undoes } from "./modes.ts";
import { coinVectors, named, namedCoins, PANEL, vectors } from "./vectors.fixture.ts";

test("lays a tree anew for another order, and one partly undrawn whole under a showing and low again", () => {
  const fork = named("enumeration-2-fork");
  const low = laidFor(fork, PANEL, {}) as Layout;
  const whole = laidFor(fork, PANEL, {}, [], [], true) as Layout;
  expect(outgrown(low, fork, {}, false)).toBe(false);
  expect(outgrown(low, fork, {}, true)).toBe(true);
  expect(outgrown(whole, fork, {}, true)).toBe(false);
  expect(outgrown(whole, fork, {}, false)).toBe(true);
  // The key's tree is whole whatever is shown.
  const key = named("enumeration-2-key");
  for (const shown of [true, false])
    expect(outgrown(laidFor(key, PANEL, {}) as Layout, key, {}, shown)).toBe(false);
  const hands = named("tree-lesson-fork");
  const any = laidFor(hands, PANEL, {}) as Layout;
  expect(outgrown(any, hands, { grown: ["root"], order: "after" }, false)).toBe(true);
});

test("lays undo and reset over a scene whose coins the learner moves, and over no other", {
  timeout: 60_000,
}, () => {
  // The key and the fork take coins, a hidden coin is guessed at.
  for (const file of [
    "tree-coins-key",
    "tree-coins-fork",
    "coins-kite-fewest-from-hand",
    "coins-guitar-two-hidden",
  ]) {
    expect(undoes(namedCoins(file)), file).toBe(true);
  }
  // The riddle's number is let go by a tap on it again; Шкатулка's hand plays nothing.
  expect(undoes(namedCoins("tree-coins-riddle"))).toBe(false);
  expect(undoes(namedCoins("coins-2-riddle"))).toBe(false);
  expect(undoes(namedCoins("tree-coins-box"))).toBe(false);
  // A scene of ways grows and chooses with no bar, whatever it plays.
  expect(undoes(named("tree-lesson-key"))).toBe(false);
  expect(undoes(named("tree-lesson-riddle"))).toBe(false);
  expect(vectors.some(({ scene }) => undoes(scene))).toBe(false);
  // Every scene of coins with a coin to take or to try is laid the bar, and no other.
  for (const { file, scene } of coinVectors) {
    expect(undoes(scene), file).toBe(scene.take || scene.guess);
  }
});
