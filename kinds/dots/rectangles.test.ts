// The second year's lesson of counting figures on the rules of dots: rectangles listed by the line
// they start at. Each step that expects copies has a goal of its own that its state meets and none
// of its wrong states does, by the scene's count and the pieces a rectangle starts at; the copies
// a step's view lays again are those of the steps before it; the fork's options check bands that
// break nothing or break at a corner; and each part a hint shows is a part of its scene.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Copy } from "./copies.ts";
import { dots } from "./index.ts";
import { checks, type Move, type Scene, type State } from "./kind.ts";
import { parts } from "./parts.ts";

const at = { version: 0, seed: "0" };

function scene(name: string): Scene {
  const file = new URL(`./vectors/figure-counting-2-${name}.json`, import.meta.url);
  const read = dots.read((JSON.parse(readFileSync(file, "utf8")) as { scene: unknown }).scene);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
}

/** The taps that keep copies: each copy's pieces, then the empty copy. */
const kept = (...copies: readonly Copy[]): Move[] =>
  copies.flatMap((copy): Move[] => [...copy.map((pick) => ({ pick })), { keep: {} }]);

/** The state the taps of a view or of a learner reach on a scene. */
function stateAfter(on: Scene, moves: readonly Move[]): State {
  let state = dots.start(on);
  for (const move of moves) {
    const played = dots.play(on, state, move, at);
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  }
  return state;
}

const LEFT = [[1], [1, 2], [1, 2, 3], [1, 2, 3, 4]];
const SECOND = [[2], [2, 3], [2, 3, 4]];
const REST = [[3], [3, 4], [4]];
const SEVEN = [...LEFT, ...SECOND];
const TEN = [...SEVEN, ...REST];
const WINDOW = [[1], [1, 2], [1, 2, 3, 4], [1, 3], [2], [2, 4]];
const without = (all: readonly Copy[], ...gone: readonly Copy[]) =>
  all.filter((copy) => !gone.some((one) => one.join() === copy.join()));

describe("the steps that keep rectangles by the line they start at", () => {
  const steps: [string, readonly Copy[], readonly (readonly Copy[])[]][] = [
    [
      "key-first",
      LEFT,
      [
        [],
        [[1]],
        without(LEFT, [1, 2, 3, 4]),
        without(LEFT, [1]),
        [...LEFT, [2]],
        [...LEFT, [1, 3]],
      ],
    ],
    [
      "key-second",
      SEVEN,
      [
        LEFT,
        without(SEVEN, [2, 3, 4]),
        without(SEVEN, [2]),
        without(SEVEN, [2, 3]),
        [...SEVEN, [3]],
      ],
    ],
    [
      "key",
      TEN,
      [SEVEN, without(TEN, [4]), without(TEN, [3]), without(TEN, [3, 4]), [...TEN, [2, 4]]],
    ],
    [
      "box-left",
      WINDOW,
      [[], ...WINDOW.map((copy) => without(WINDOW, copy)), [...WINDOW, [3]], [...WINDOW, [1, 4]]],
    ],
  ];

  test.each(steps)(
    "%s: its state meets its goal, and no wrong state does",
    (name, right, wrong) => {
      const on = scene(name);
      const state = stateAfter(on, kept(...right));
      expect(state).toEqual({ picked: [], kept: right });
      expect(dots.meets(on, state)).toBe(true);
      // The copies kept from the last to the first are the same state.
      expect(stateAfter(on, kept(...[...right].reverse()))).toEqual(state);
      for (const copies of wrong) {
        expect(dots.meets(on, stateAfter(on, kept(...copies))), JSON.stringify(copies)).toBe(false);
      }
    },
  );
});

describe("the parts the lesson names", () => {
  test.each([
    ["riddle", ["piece-1", "box-4", "box-6", "box-8", "box-9"]],
    [
      "key",
      ["seg:A-F", "seg:B-G", "seg:C-H", "copies", "copy-new", "box-4", "box-6", "box-7", "box-10"],
    ],
    ["fork", ["band-a", "band-b", "band-c", "band-d"]],
    ["box", ["seg:A-N", "seg:N-D", "seg:M-O", "seg:O-Q", "box-4", "box-6", "box-8", "box-9"]],
  ])("%s: each is a part of its scene", (name, named) => {
    const all = parts(scene(name)).map(({ id }) => id);
    for (const part of named) expect(all, part).toContain(part);
  });
});

describe("the fork's options", () => {
  test("lay the rectangles with nothing broken, and the leaning band's first corner ringed", () => {
    const fork = scene("fork");
    const broken = (...check: string[]) =>
      checks(fork, stateAfter(fork, [{ check }])).map(({ band, breaks }) => [band, breaks]);
    const none = (...bands: string[]) => bands.map((band) => [band, null]);
    expect(broken("b", "c")).toEqual(none("b", "c"));
    expect(broken("c")).toEqual(none("c"));
    expect(broken("a", "b", "c")).toEqual(none("a", "b", "c"));
    expect(broken("d")).toEqual([["d", { corner: 1 }]]);
  });
});
