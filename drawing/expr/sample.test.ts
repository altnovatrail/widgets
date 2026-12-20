// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector of the kind draws, and each draws a thing that no other of the sample does,
// so a new member of the scene or a tap with no vector of the sample fails here, and so does a
// sample that grows past what it needs.
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import { isDrawn, PLAYED_AT, SAMPLE, type Sampled, things } from "./sample.ts";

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
      "the row of options of numbers and operations",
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
          { move: { fill: { at: "tile-2", card: 5 } }, state: state({}, null) },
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
      "a fill that takes the card off",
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

  test("names a supposition played to a state, which the tutor's handle plays: one that fits, one a box breaks and one a given tile breaks", () => {
    const fork = { chain: { ops: ["-4", "+6"], tiles: ["?", null, 13] }, suppose: true };
    const supposed = (number: number) => ({
      move: { suppose: { number } },
      state: { filled: {}, chosen: null, supposed: number },
    });
    const played = (number: number) =>
      [...things({ scene: fork, start: {}, sequences: [[supposed(number)]] })].filter((thing) =>
        thing.startsWith("a supposition"),
      );
    expect(played(11)).toEqual(["a supposition that fits"]);
    expect(played(3)).toEqual(["a supposition broken at a box"]);
    expect(played(15)).toEqual(["a supposition broken at a tile"]);
    // A supposition the rules refuse lays nothing.
    const refused = things({ scene: fork, start: {}, sequences: [[{ move: supposed(21).move }]] });
    expect([...refused].some((thing) => thing.startsWith("a supposition"))).toBe(false);
  });
});
