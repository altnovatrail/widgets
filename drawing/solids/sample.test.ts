// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector of the kind draws, and each draws a thing that no other of the sample does,
// so a new member of the scene or a tap with no vector of the sample fails here, and so does a
// sample that grows past what it needs.
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import { isPlayed, PLAYED_AT, SAMPLE, type Sampled, things } from "./sample.ts";

sampleOfEngines<Sampled>(
  new URL("../../kinds/solids/vectors/", import.meta.url),
  SAMPLE,
  PLAYED_AT,
  things,
);

const scene = {
  building: {
    rows: [
      [2, 2, 1],
      [0, 1, 1],
    ],
    label: "Kim",
  },
  ground: ["back-1", "back-2", "back-3", "front-2", "front-3"],
  plan: true,
  box: [{ number: 1 }, { number: 2 }],
};
const state = (filled: object, chosen: string | null) => ({
  painted: {},
  chosen,
  eye: null,
  filled,
});

describe("what a vector draws", () => {
  test("reads the building, its caption, the hidden cube, the plan and the box", () => {
    expect([...things({ scene, start: {}, sequences: [] })]).toEqual([
      "a building of two rows",
      "a cube hidden",
      "a building's caption",
      "the plan",
      "a card in the box",
    ]);
  });

  test("names the taps played to a state", () => {
    const played = things({
      scene,
      start: {},
      sequences: [
        [
          { move: { choose: "1" }, state: state({}, "1") },
          { move: { choose: "2" }, state: state({}, "2") },
          { move: { choose: "2" }, state: state({}, null) },
          { move: { fill: { at: "back-1", number: 2 } }, state: state({ "back-1": 2 }, null) },
          { move: { fill: { at: "back-1", number: 1 } }, state: state({ "back-1": 1 }, null) },
          { move: { choose: "9" } },
        ],
      ],
    });
    for (const tap of [
      "choose",
      "choose in place of another",
      "a choice let go",
      "fill",
      "fill in place of another",
    ]) {
      expect(played.has(tap), tap).toBe(true);
    }
  });

  test("is nothing for a vector the kind does not take or with no start", () => {
    expect(things({ scene, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
  });

  test("is nothing where it plays a supposition to a state, which no tap or handle makes yet", () => {
    const suppose = { move: { suppose: { face: "bottom", dots: 3 } }, state: {} };
    expect(isPlayed({ scene, sequences: [[suppose]] })).toBe(false);
    expect(isPlayed({ scene, sequences: [[{ move: suppose.move }]] })).toBe(true);
    expect(isPlayed({ scene })).toBe(true);
    expect(things({ scene, start: {}, sequences: [[suppose]] }).size).toBe(0);
  });

  test("names a look played to a state, which the tutor's handle plays", () => {
    const look = { move: { look: "back" }, state: state({}, null) };
    expect(isPlayed({ scene, sequences: [[look]] })).toBe(true);
    expect(things({ scene, start: {}, sequences: [[look]] }).has("a look")).toBe(true);
  });
});
