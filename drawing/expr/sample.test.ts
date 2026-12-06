// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector of the kind draws, and each draws a thing that no other of the sample does,
// so a new member of the scene or a tap with no vector of the sample fails here, and so does a
// sample that grows past what it needs.
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import { isDrawn, isPlayed, PLAYED_AT, SAMPLE, type Sampled, things } from "./sample.ts";

sampleOfEngines<Sampled>(
  new URL("../../kinds/expr/vectors/", import.meta.url),
  SAMPLE,
  PLAYED_AT,
  things,
);

const scene = {
  chain: { ops: ["+4", "+6", "-6"], tiles: ["?", null, 12, 6] },
  turned: ["-4", null, null],
  box: [2, 5, "+3", "-3"],
  goal: { tile: "tile-1" },
};
const state = (filled: object, chosen: number | string | null) => ({ filled, chosen });

describe("what a vector draws", () => {
  test("reads the chain, the tiles and boxes asked or empty, the turned row, the box and the goal", () => {
    expect([...things({ scene, start: {}, sequences: [] })]).toEqual([
      "a chain of 3 boxes",
      "a tile asked",
      "an empty tile",
      "the turned row",
      "a turned box given",
      "Pip's box of numbers and operations",
      "goal tile",
    ]);
    const one = { chain: { ops: ["+1"], tiles: [0, 1] } };
    expect([...things({ scene: one, start: {}, sequences: [] })]).toEqual(["a chain of 1 box"]);
    const asked = { chain: { ops: ["+8", "?"], tiles: [7, null, 12] }, box: ["-3"] };
    expect([...things({ scene: asked, start: {}, sequences: [] })]).toContain("a box asked");
  });

  test("names the taps played to a state", () => {
    const played = things({
      scene,
      start: {},
      sequences: [
        [
          { move: { choose: 2 }, state: state({}, 2) },
          { move: { choose: 5 }, state: state({}, 5) },
          { move: { choose: 5 }, state: state({}, null) },
          { move: { fill: { at: "tile-2", card: 2 } }, state: state({ "tile-2": 2 }, null) },
          { move: { fill: { at: "tile-2", card: 5 } }, state: state({ "tile-2": 5 }, null) },
          { move: { fill: { at: "op-2", card: "+3" } }, state: state({ "op-2": "+3" }, null) },
          {
            move: { fill: { at: "turn-op-2", card: "-3" } },
            state: state({ "turn-op-2": "-3" }, null),
          },
          { move: { choose: 9 } },
        ],
      ],
    });
    for (const tap of [
      "choose",
      "choose in place of another",
      "a choice let go",
      "fill a tile",
      "fill in place of another",
      "fill a box asked",
      "fill a turned box",
    ]) {
      expect(played.has(tap), tap).toBe(true);
    }
  });

  test("is nothing for a vector the kind does not take, with no start, or not drawn", () => {
    expect(things({ scene, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
    const rules = {
      things: { a: { bead: "red" } },
      rules: { cards: [{ from: "a", to: ["a", "a"] }], row: ["a"] },
    };
    expect(isDrawn({ scene: rules })).toBe(false);
    expect(isDrawn({ scene: { walk: {} } })).toBe(false);
    expect(isDrawn({ scene })).toBe(true);
    expect(isDrawn({ scene: null })).toBe(true);
    expect(things({ scene: rules, start: {}, sequences: [] }).size).toBe(0);
  });

  test("is nothing where it plays a supposition to a state, which no tap makes", () => {
    const fork = { chain: { ops: ["-4", "+6"], tiles: ["?", null, 13] }, suppose: true };
    const suppose = { move: { suppose: { number: 3 } }, state: {} };
    expect(isPlayed({ scene: fork, sequences: [[suppose]] })).toBe(false);
    expect(isPlayed({ scene: fork, sequences: [[{ move: suppose.move }]] })).toBe(true);
    expect(isPlayed({ scene: fork })).toBe(true);
    expect(things({ scene: fork, start: {}, sequences: [[suppose]] }).size).toBe(0);
  });
});
