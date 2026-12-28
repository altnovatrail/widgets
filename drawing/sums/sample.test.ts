// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector the engines play draws, and each draws a thing that no other of the sample
// does, so a new member of the scene or a move with no vector of the sample fails here, and so does
// a sample that grows past what it needs. Beside it, what waits for its own task: the throw, which
// the panel plays with no handle yet; the panel lays every member of the scene.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import {
  isDrawn,
  isHandled,
  PLAYED_AT,
  SAMPLE,
  type Sampled,
  things,
  UNDRAWN_SCENE,
  UNHANDLED,
} from "./sample.ts";

const folder = new URL("../../kinds/sums/vectors/", import.meta.url);
const vectorOf = (file: string): Sampled =>
  JSON.parse(readFileSync(new URL(`${file}.json`, folder), "utf8")) as Sampled;

// Read once a vector: the sample is tried again without each of its vectors, and a scene's proof on a
// wall of hundreds takes long enough for that to pass the test's time on a busy host.
const read = new Map<Sampled, ReadonlySet<string>>();
const thingsOnce = (vector: Sampled): ReadonlySet<string> => {
  const drawn = read.get(vector) ?? things(vector);
  read.set(vector, drawn);
  return drawn;
};

sampleOfEngines<Sampled>(folder, SAMPLE, PLAYED_AT, thingsOnce);

describe("what a vector draws", () => {
  test("reads the figure, the places asked and empty, the tags, the box, a scene that takes no choice and the goal", () => {
    expect([...things({ ...vectorOf("sums-key"), sequences: [] })]).toEqual([
      "a wall of 3 rows",
      "a place asked",
      "an empty place",
      "Options",
      "no choice of a card",
      "goal value",
    ]);
    expect([...things(vectorOf("sums-riddle"))]).not.toContain("no choice of a card");
    expect([...things(vectorOf("number-puzzles-triangle-own-sums"))]).toEqual(
      expect.arrayContaining(["a magic triangle of 3", "a sum's tag"]),
    );
    expect([...things(vectorOf("number-puzzles-cross-cards"))]).toEqual(
      expect.arrayContaining(["a magic cross of 1", "a pool"]),
    );
    expect([...things(vectorOf("sums-cross-two"))]).toContain("a magic cross of 2");
    expect([...things(vectorOf("sums-triangle-four"))]).toContain("a magic triangle of 4");
    expect([...things(vectorOf("sums-wall-four"))]).toContain("a wall of 4 rows");
    expect([...things(vectorOf("sums-grid"))]).toEqual(
      expect.arrayContaining(["a grid", "a sum's tag", "no choice of a card"]),
    );
    expect([...things(vectorOf("sums-grid"))]).not.toContain("a grid's diagonals");
    expect([...things(vectorOf("sums-magic-square"))]).toEqual(
      expect.arrayContaining(["a grid", "a grid's diagonals", "a pool"]),
    );
    expect([...things(vectorOf("sums-key-fill"))]).toContain("goal fill");
    expect([...things(vectorOf("cases"))]).toContain("a number twice");
  });

  test("names the taps played to a state, from the vector's start", () => {
    const played = [
      ...things({
        ...vectorOf("cases"),
        sequences: [
          [
            {
              move: { fill: { at: "brick-1-1", number: 9 } },
              state: { filled: { "brick-1-1": 9 } },
            },
            {
              move: { fill: { at: "brick-1-1", number: 5 } },
              state: { filled: { "brick-1-1": 5 } },
            },
            {
              move: { fill: { at: "brick-2-1", number: 5 } },
              state: { filled: { "brick-2-1": 5 } },
            },
            {
              move: { take: { at: "brick-2-1", number: 5 } },
              state: { filled: {} },
            },
            { move: { choose: 9 }, state: { filled: {}, chosen: 9 } },
            { move: { choose: 5 }, state: { filled: {}, chosen: 5 } },
            { move: { choose: 5 }, state: { filled: {}, chosen: null } },
            { move: { choose: 9 } },
            {
              move: { suppose: { at: "brick-1-1", number: 9 } },
              state: { filled: {}, chosen: 5, supposed: { at: "brick-1-1", number: 9 } },
            },
          ],
        ],
      }),
    ];
    for (const tap of [
      "a fill",
      "a fill in place of another",
      "a fill that moves a card",
      "a place emptied",
      "choose",
      "choose in place of another",
      "a choice let go",
      "a supposition",
    ]) {
      expect(played, tap).toContain(tap);
    }
  });

  test("reads a target's boards, labels, darts, options and goal, and its throws and choices", () => {
    expect([...things({ ...vectorOf("number-puzzles-most-points"), sequences: [] })]).toEqual([
      "two lines of boards",
      "a board's label",
      "darts given",
      "the goal of a board",
    ]);
    expect([...things(vectorOf("number-puzzles-nadia-two-darts"))]).toEqual([
      "one board",
      "a board's label",
      "darts to throw",
      "options",
      "goal impossible",
      "a throw",
      "an option chosen",
      "a choice let go",
    ]);
    expect([...things(vectorOf("sums-targets-look"))]).toEqual([
      "a line of boards",
      "a board's label",
      "darts given",
    ]);
    expect([...things(vectorOf("number-puzzles-kai-two-darts"))]).toContain("goal score");
  });

  test("is nothing for a vector the kind does not take or with no start", () => {
    const key = vectorOf("sums-key");
    expect(things({ scene: key.scene, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
  });
});

describe("what waits for its own task", () => {
  test("leaves out no member of the scene: the panel draws the targets too", () => {
    expect(UNDRAWN_SCENE).toEqual([]);
    expect(isDrawn(vectorOf("sums-targets-look"))).toBe(true);
    expect(isDrawn({ scene: "no scene" })).toBe(true);
  });

  test("names no move: each has its handle, and the handles' tests play every vector", () => {
    const file = JSON.parse(
      readFileSync(new URL("../../kinds/sums/sums.handles.json", import.meta.url), "utf8"),
    ) as { handles: { name: string }[] };
    const names = file.handles.map((handle) => handle.name);
    expect(UNHANDLED).toEqual([]);
    for (const move of ["fill", "take", "choose", "suppose", "take_apart", "throw"])
      expect(names, move).toContain(move);
    expect(isHandled(vectorOf("number-puzzles-nadia-two-darts"))).toBe(true);
    expect(isHandled(vectorOf("number-puzzles-kai-two-darts"))).toBe(true);
    expect(isHandled({ sequences: [[{ move: "no move" }]] })).toBe(true);
  });
});
