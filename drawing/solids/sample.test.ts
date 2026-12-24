// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector of the kind draws, and each draws a thing that no other of the sample does,
// so a new member of the scene or a tap with no vector of the sample fails here, and so does a
// sample that grows past what it needs.
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import { PLAYED_AT, SAMPLE, type Sampled, things } from "./sample.ts";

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

  test("names a supposition played to a state, broken by a face in sight or by none", () => {
    const fork = {
      dice: [{ id: "die", top: 6, front: 4, right: 5 }],
      faces: [{ id: "bottom", of: "die", face: "bottom", label: "bottom" }],
      box: [{ number: 3 }],
      suppose: true,
    };
    const supposed = (dots: number) => ({
      move: { suppose: { face: "bottom", dots } },
      state: { painted: {}, chosen: null, eye: null, supposed: { face: "bottom", dots } },
    });
    const played = (dots: number) =>
      things({ scene: fork, start: {}, sequences: [[supposed(dots)]] });
    expect(played(3).has("a supposition broken")).toBe(true);
    expect(played(3).has("a supposition")).toBe(false);
    expect(played(1).has("a supposition")).toBe(true);
    // A supposition refused lays nothing.
    const refused = things({ scene: fork, start: {}, sequences: [[{ move: supposed(9).move }]] });
    expect([...refused].some((thing) => thing.startsWith("a supposition"))).toBe(false);
  });

  test("names a block, a net and what is done with them", () => {
    const step = (move: object, own: object) => ({ move, state: { ...state({}, null), ...own } });
    const block = {
      block: { size: [2, 2, 2], lift: true, cuts: [{ id: "a", cubes: [[1, 2, 2]] }] },
      words: { arrow: "Front" },
    };
    const cut = things({
      scene: block,
      start: {},
      sequences: [
        [
          step({ take: "a" }, { taken: ["a"], lifted: [] }),
          step({ take: "a" }, { taken: [], lifted: [] }),
          step({ lift: 2 }, { taken: [], lifted: [2] }),
          step({ lift: 2 }, { taken: [], lifted: [] }),
        ],
      ],
    });
    expect([...cut]).toEqual([
      "a block of cubes",
      "a block's arrow",
      "a cut to take",
      "a cut taken",
      "a cut put back",
      "a layer lifted",
      "a layer laid back",
    ]);
    const faces = ["a", "b", "c", "d", "e", "f"].map((id) => ({ id }));
    const net = things({
      scene: { net: { rows: ["#...", "####", "..#."], faces, bottom: "b" } },
      start: {},
      sequences: [[step({ fold: "c" }, { folded: ["c"] }), step({ fold: "c" }, { folded: [] })]],
    });
    expect([...net]).toEqual([
      "a net of nothing",
      "the cube a net folds into",
      "a square folded",
      "a square unfolded",
    ]);
  });

  test("names a look played to a state, which the tutor's handle plays", () => {
    const look = { move: { look: "back" }, state: state({}, null) };
    expect(things({ scene, start: {}, sequences: [[look]] }).has("a look")).toBe(true);
  });
});
