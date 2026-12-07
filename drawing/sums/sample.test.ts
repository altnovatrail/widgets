// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector the engines play draws, and each draws a thing that no other of the sample
// does, so a new member of the scene or a move with no vector of the sample fails here, and so does
// a sample that grows past what it needs. Beside it, what waits for its own task: the targets the
// panel does not lay yet; every move it plays has its handle.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import {
  isDrawn,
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

sampleOfEngines<Sampled>(folder, SAMPLE, PLAYED_AT, things);

describe("what a vector draws", () => {
  test("reads the figure, the places asked and empty, the tags, the box and the goal", () => {
    expect([...things({ ...vectorOf("sums-key"), sequences: [] })]).toEqual([
      "a wall of 3 rows",
      "a place asked",
      "an empty place",
      "Pip's box",
      "goal value",
    ]);
    expect([...things(vectorOf("number-puzzles-triangle-own-sums"))]).toEqual(
      expect.arrayContaining(["a magic triangle", "a sum's tag"]),
    );
    expect([...things(vectorOf("number-puzzles-cross-cards"))]).toEqual(
      expect.arrayContaining(["a magic cross", "a pool"]),
    );
    expect([...things(vectorOf("sums-key-fill"))]).toContain("goal fill");
    expect([...things(vectorOf("sums-cases"))]).toContain("a number twice");
  });

  test("names the taps played to a state, from the vector's start", () => {
    const played = [
      ...things({
        ...vectorOf("sums-cases"),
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
      "choose",
      "choose in place of another",
      "a choice let go",
      "a supposition",
    ]) {
      expect(played, tap).toContain(tap);
    }
  });

  test("is nothing for a vector the kind does not take, with no start, or not drawn", () => {
    const key = vectorOf("sums-key");
    expect(things({ scene: key.scene, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
    expect(things(vectorOf("sums-targets-look")).size).toBe(0);
  });
});

describe("what waits for its own task", () => {
  test("leaves out the targets, which lay a bare panel", () => {
    expect(UNDRAWN_SCENE).toEqual(["targets"]);
    expect(isDrawn(vectorOf("sums-targets-look"))).toBe(false);
    expect(isDrawn(vectorOf("sums-key"))).toBe(true);
    expect(isDrawn({ scene: "no scene" })).toBe(true);
  });

  test("names no move the panel plays with no handle: its handles file has each", () => {
    const file = JSON.parse(
      readFileSync(new URL("../../kinds/sums/sums.handles.json", import.meta.url), "utf8"),
    ) as { handles: { name: string }[] };
    const names = file.handles.map((handle) => handle.name);
    expect(UNHANDLED).toEqual([]);
    for (const move of ["fill", "choose", "suppose"]) expect(names, move).toContain(move);
  });
});
