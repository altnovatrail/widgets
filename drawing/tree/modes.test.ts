// Over which scenes the panel of tree lays the learner's undo and reset: a scene of coins the
// learner takes or tries a value on — the lesson's key, a task of Сам —, by the scene alone; none
// where an option alone is chosen, as in the riddle, nor over Шкатулка's hand, which plays nothing,
// nor over any scene of ways.
import { expect, test } from "vitest";
import { undoes } from "./modes.ts";
import { coinVectors, named, namedCoins, vectors } from "./vectors.fixture.ts";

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
