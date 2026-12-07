// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector the engines play draws, and each draws a thing that no other of the sample
// does, so a new member of the scene or a move with no vector of the sample fails here, and so does
// a sample that grows past what it needs. Beside it, what waits for its own task: the targets the
// panel does not lay yet, the moves it plays with no handle of the kind's own, and the fork's
// supposition, which no tap makes.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import {
  isDrawn,
  isPlayed,
  PLAYED_AT,
  SAMPLE,
  type Sampled,
  tapped,
  things,
  UNDRAWN_SCENE,
  UNHANDLED,
  UNTAPPED,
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
    ]) {
      expect(played, tap).toContain(tap);
    }
  });

  test("is nothing for a vector the kind does not take, with no start, or not played", () => {
    const key = vectorOf("sums-key");
    expect(things({ scene: key.scene, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
    expect(
      things({ ...vectorOf("sums-fork"), sequences: [[{ move: { suppose: {} } }]] }).size,
    ).toBe(0);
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

  test("plays each sequence up to the fork's supposition, which no tap makes, until its handle", () => {
    expect(UNTAPPED).toEqual(["suppose"]);
    const fill = { move: { fill: { at: "a", number: 1 } } };
    const suppose = { move: { suppose: {} } };
    expect(tapped([[fill, suppose, fill], [suppose, fill], [fill]])).toEqual([[fill], [fill]]);
    expect(isPlayed(vectorOf("sums-fork"))).toBe(true);
    expect(isPlayed(vectorOf("sums-pool-cases"))).toBe(true);
    expect(isPlayed({ scene: {}, sequences: [[suppose]] })).toBe(false);
    expect(isPlayed({ scene: {}, sequences: [] })).toBe(true);
    expect(isPlayed({ scene: {}, sequences: [[{ move: "no move" }]] })).toBe(true);
  });

  test("names the moves the panel plays with no handle of the kind's own, none of which its handles file has", () => {
    const file = JSON.parse(
      readFileSync(new URL("../../kinds/sums/sums.handles.json", import.meta.url), "utf8"),
    ) as { handles: { name: string }[] };
    const names = file.handles.map((handle) => handle.name);
    expect(UNHANDLED).toEqual(["fill", "choose"]);
    for (const move of [...UNHANDLED, ...UNTAPPED]) expect(names, move).not.toContain(move);
  });
});
