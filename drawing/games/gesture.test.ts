// What a tap on each part of the panel of games means, in Node.
import { expect, test } from "vitest";
import { positionOf } from "../../kinds/games/kind.ts";
import { act, movedParts, movedSaid, undoes } from "./gesture.ts";
import { type HeapsAct, heapsAct } from "./heaps.ts";
import { layout } from "./layout.ts";
import { partsOf, targetsOf } from "./shown.ts";
import { named, PLAIN, seenOf, vectors } from "./vectors.fixture.ts";

const key = named("games-heap-8");
const strip = named("games-strip-bad");
const heaps = named("games-heaps-named");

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
      const seen = { scene, state };
      const l = layout(scene, 640);
      for (const { id } of targetsOf(seen, l)) {
        const at = `${file}: ${id}`;
        if (scene.board.of !== "heaps" || id === "answer") {
          const move = act(scene, id);
          expect(move === undefined ? [] : movedParts(seen, move), at).toEqual([id]);
          continue;
        }
        const position = positionOf(scene, state);
        expect(heapsAct(scene, position, id, undefined), at).toEqual({ choose: id });
        expect(targetsOf(seen, l, id).at(-1)?.id, at).toBe("take");
        const does = heapsAct(scene, position, "take", id) as { move: { take: number } };
        expect(movedParts(seen, does.move), at).toEqual([id, "take"]);
      }
    }
  }
  expect(movedParts(seenOf(key), { suppose: 2 })).toEqual([]);
});

test("of two heaps a tap chooses a thing with those after it, and the button takes them", () => {
  const on = (part: string, chosen?: string, turn: "child" | "other" = "child") =>
    heapsAct(heaps, { left: [4, 5], turn }, part, chosen) as HeapsAct;
  expect(on("heap-2.thing-4")).toEqual({ choose: "heap-2.thing-4" });
  expect(on("heap-2.thing-4", "heap-2.thing-4")).toEqual({ choose: undefined });
  expect(on("heap-1.thing-4", "heap-2.thing-4")).toEqual({ choose: "heap-1.thing-4" });
  expect(on("take", "heap-2.thing-4")).toEqual({ move: { take: { heap: 2, count: 2 } } });
  expect(on("answer", undefined, "other")).toEqual({ move: { answer: 1 } });
  // One or two go at a time here, none while nothing is chosen, and none on the opponent's turn.
  expect(on("heap-2.thing-3")).toBeUndefined();
  expect(on("take")).toBeUndefined();
  expect(on("take", "heap-2.thing-3")).toBeUndefined();
  expect(on("heap-2.thing-4", undefined, "other")).toBeUndefined();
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
