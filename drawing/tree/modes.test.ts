// Over which scenes the panel of tree lays the learner's undo and reset: a scene of coins the
// learner takes, guesses or chooses on — the lesson's riddle and key, a task of Сам —, by the scene
// alone; none over Шкатулка's hand, which plays nothing, nor over any scene of ways.
import { expect, test } from "vitest";
import { undoes } from "./modes.ts";
import { coinVectors, named, namedCoins, vectors } from "./vectors.fixture.ts";

test("lays undo and reset over a scene of coins the learner moves on, and over no other", {
  timeout: 60_000,
}, () => {
  // The riddle chooses a number, the key and the fork take coins, a hidden coin is guessed at.
  for (const file of [
    "tree-coins-riddle",
    "tree-coins-key",
    "tree-coins-fork",
    "coins-kite-fewest-from-hand",
    "coins-guitar-two-hidden",
  ]) {
    expect(undoes(namedCoins(file)), file).toBe(true);
  }
  // Шкатулка's hand plays nothing: its steps are the marks'.
  expect(undoes(namedCoins("tree-coins-box"))).toBe(false);
  // A scene of ways grows and chooses with no bar, whatever it plays.
  expect(undoes(named("tree-lesson-key"))).toBe(false);
  expect(undoes(named("tree-lesson-riddle"))).toBe(false);
  expect(vectors.some(({ scene }) => undoes(scene))).toBe(false);
  // Every other scene of coins the learner moves on — every task of the topic chooses its answer.
  expect(coinVectors.filter(({ scene }) => !undoes(scene)).map(({ file }) => file)).toEqual([
    "tree-coins-box.json",
  ]);
});
