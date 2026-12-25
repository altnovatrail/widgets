// What a tap on each part of the panel of games means, in Node.
import { expect, test } from "vitest";
import { act, movedParts, movedSaid, undoes } from "./gesture.ts";
import { layout } from "./layout.ts";
import { partsOf, targetsOf } from "./shown.ts";
import { named, PLAIN, seenOf, vectors } from "./vectors.fixture.ts";

const key = named("games-heap-8");
const strip = named("games-strip-bad");

test("a tap takes, lets the opponent take, or marks a number or a cell", () => {
  expect(act(key, "take-2")).toEqual({ take: 2 });
  expect(act(key, "answer")).toEqual({ answer: 1 });
  expect(act(key, "number-3")).toEqual({ mark: 3 });
  expect(act(strip, "cell-4")).toEqual({ mark: 4 });
  for (const part of ["take-3", "number-0", "log", "heap"]) expect(act(key, part)).toBeUndefined();
});

test("every target of every state makes a move whose tap lands on it again", {
  timeout: 60_000,
}, () => {
  for (const { file, scene, states } of vectors) {
    for (const state of states) {
      for (const { id } of targetsOf({ scene, state }, layout(scene, 640))) {
        const move = act(scene, id);
        expect(move === undefined ? [] : movedParts(scene, move), `${file}: ${id}`).toEqual([id]);
      }
    }
  }
  expect(movedParts(key, { suppose: 2 })).toEqual([]);
});

test("after a take the panel says the turn, after a mark the number", () => {
  const seen = seenOf(key, [{ take: 2 }, { mark: 3 }]);
  const parts = partsOf(seen, layout(key, 640), PLAIN);
  expect(movedSaid("take-2", { take: 2 }, parts)).toBe("The other took 1. Your turn.");
  expect(movedSaid("number-3", { mark: 3 }, parts)).toBe("3, bad number");
});

test("the undo and reset stand over a scene that plays takes alone", () => {
  expect([undoes(key), undoes(strip)]).toEqual([true, false]);
});
