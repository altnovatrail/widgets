// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector of the kind draws, and each draws a thing that no other of the sample does,
// so a new member of the scene or a tap with no vector of the sample fails here, and so does a
// sample that grows past what it needs.
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import { isPlayed, PLAYED_AT, SAMPLE, type Sampled, things, UNTAPPED } from "./sample.ts";
import { jsonOf } from "./vectors.fixture.ts";

sampleOfEngines<Sampled>(
  new URL("../../kinds/logic/vectors/", import.meta.url),
  SAMPLE,
  PLAYED_AT,
  things,
);

const drawn = (scene: unknown, sequences: Sampled["sequences"] = []) => [
  ...things({ scene, start: {}, sequences }),
];
const state = (pairs: object, chosen: string | null = null) => ({ pairs, chosen });

describe("what a vector draws", () => {
  test("reads the table, what stands at its heads, the slots, the box, its options and the goal", () => {
    expect(drawn(jsonOf("logic-lesson-key"))).toEqual([
      "a table of up to three things",
      "slots under the table's columns",
      "Pip's box of names",
      "goal whose",
    ]);
    expect(drawn(jsonOf("who-has-what-creature-sela"))).toEqual([
      "a table of up to three creatures",
      "slots under names",
      "Pip's box of creatures",
      "the option untold",
      "the option none",
      "goal what",
    ]);
    expect(drawn(jsonOf("logic-cases"))).toEqual([
      "a pair given",
      "slots under names",
      "Pip's box of things",
      "the option untold",
      "the option none",
      "goal what",
    ]);
  });

  test("reads a row of places, its slots and a box of cards of numbers", () => {
    expect(drawn(jsonOf("logic-row-cases"))).toEqual([
      "a row of places",
      "a pair given",
      "slots under places",
      "Pip's box of names",
      "goal at",
    ]);
    expect(drawn(jsonOf("who-has-what-castles-ravi"))).toEqual([
      "a row of places",
      "Pip's box of cards of numbers",
      "the option untold",
      "goal place-of",
    ]);
  });

  test("reads a table of four, a name with a picture, and slots under things with no table", () => {
    const key = jsonOf("logic-lesson-key");
    // A fourth pair leaves the clues' answer open, so the scene of four asks nothing.
    const { goal: _, ...asksNothing } = key;
    const four = {
      ...asksNothing,
      who: [...(key.who as object[]), { id: "abe", name: "Abe", picture: "cat" }],
      what: [...(key.what as object[]), { id: "bell", picture: "bell" }],
      box: ["kit", "remy", "zuri", "abe"],
    };
    expect(drawn(four)).toEqual(
      expect.arrayContaining(["a table of four things", "a name with a picture"]),
    );
    const bare = { ...key, table: false };
    expect(drawn(bare)).toContain("slots under things");
    expect(drawn(bare).some((thing) => thing.startsWith("a table"))).toBe(false);
  });

  test("names the taps played to a state", () => {
    const played = drawn(jsonOf("logic-lesson-key"), [
      [
        { move: { choose: "kit" }, state: state({}, "kit") },
        { move: { choose: "remy" }, state: state({}, "remy") },
        { move: { choose: "remy" }, state: state({}) },
        { move: { fill: { at: "drum", thing: "kit" } }, state: state({ kit: "drum" }) },
        // The same name put there again changes nothing, and is no name in place of another.
        { move: { fill: { at: "drum", thing: "kit" } }, state: state({ kit: "drum" }) },
        { move: { fill: { at: "kit", thing: "drum" } } },
      ],
    ]);
    expect(played).toEqual(
      expect.arrayContaining([
        "choose",
        "choose in place of another",
        "a choice let go",
        "fill a slot of a thing or a place",
      ]),
    );
    expect(played).not.toContain("fill in place of another");
    const over = [
      { move: { fill: { at: "drum", thing: "kit" } }, state: state({ kit: "drum" }) },
      { move: { fill: { at: "drum", thing: "remy" } }, state: state({ remy: "drum" }) },
    ];
    expect(drawn(jsonOf("logic-lesson-key"), [over])).toContain("fill in place of another");
    const names = [
      { move: { fill: { at: "ben", thing: "pencil" } }, state: state({ ben: "pencil" }) },
      { move: { fill: { at: "ben", thing: "cup" } }, state: state({ ben: "cup" }) },
    ];
    expect(drawn(jsonOf("logic-cases"), [names])).toEqual(
      expect.arrayContaining(["fill a slot of a name", "fill in place of another"]),
    );
  });

  test("is nothing for a vector the kind does not take, with no start, or that plays a move no tap makes", () => {
    const key = jsonOf("logic-lesson-key");
    expect(things({ scene: key, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
    expect(UNTAPPED).toEqual(["suppose"]);
    const supposed = {
      move: { suppose: { pairs: { mae: "1" } } },
      state: { pairs: {}, chosen: null, supposed: { pairs: { mae: "1" } } },
    };
    const fork = jsonOf("logic-lesson-fork");
    expect(isPlayed({ sequences: [[supposed]] })).toBe(false);
    expect(things({ scene: fork, start: {}, sequences: [[supposed]] }).size).toBe(0);
    // A supposition the rules refuse plays nothing, and what is no move is no move of the list.
    expect(isPlayed({ sequences: [[{ move: supposed.move }, { move: 3, state: {} }]] })).toBe(true);
    expect(drawn(fork, [[{ move: supposed.move }]])).toContain("slots under places");
  });
});
