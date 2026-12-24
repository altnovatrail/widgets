// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector of the kind draws, and each draws a thing that no other of the sample does,
// so a new member of the scene or a tap with no vector of the sample fails here, and so does a
// sample that grows past what it needs.
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import { PLAYED_AT, SAMPLE, type Sampled, things } from "./sample.ts";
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
      "the row of options of names",
      "goal whose",
    ]);
    expect(drawn(jsonOf("who-has-what-creature-sela"))).toEqual([
      "a table of up to three creatures",
      "slots under names",
      "the row of options of creatures",
      "the option untold",
      "the option none",
      "goal what",
    ]);
    expect(drawn(jsonOf("logic-cases"))).toEqual([
      "a pair given",
      "slots under names",
      "the row of options of things",
      "the option untold",
      "the option none",
      "goal what",
    ]);
  });

  test("reads two tables of two lists by the count of each, and what goes with a thing", () => {
    expect(drawn(jsonOf("who-has-what-3-key"))).toEqual([
      "two tables of up to three things",
      "the row of options of things",
      "goal with",
    ]);
    expect(drawn(jsonOf("logic-lists-four"))).toEqual([
      "two tables of four things",
      "the row of options of names",
      "the option untold",
      "goal whose",
    ]);
  });

  test("reads a row of places, its slots and a box of cards of numbers", () => {
    expect(drawn(jsonOf("logic-row-cases"))).toEqual([
      "a row of places",
      "a pair given",
      "slots under places",
      "the row of options of names",
      "goal at",
    ]);
    expect(drawn(jsonOf("who-has-what-castles-ravi"))).toEqual([
      "a row of places",
      "the row of options of cards of numbers",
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

  test("names each supposition played to a state by how it ends, as its handle plays it", () => {
    const fork = jsonOf("logic-lesson-fork");
    const supposing = (house: string) => ({
      move: { suppose: { pairs: { mae: house } } },
      state: { pairs: {}, chosen: null, supposed: { pairs: { mae: house } } },
    });
    expect(drawn(fork, [[supposing("3")]])).toContain("a supposition that breaks a clue");
    expect(drawn(fork, [[supposing("2")]])).toContain(
      "a supposition that leaves a name with nothing",
    );
    expect(drawn(fork, [[supposing("1")]])).toContain("a supposition that holds");
    // One the rules refuse plays nothing, and neither does one that names no pairs.
    const refused = [{ move: supposing("3").move }, { move: { suppose: {} }, state: state({}) }];
    expect(drawn(fork, [refused]).filter((thing) => thing.startsWith("a supposition"))).toEqual([]);
  });

  test("reads the tellers, what is hidden, the table of the cases, the options and the goal", () => {
    expect(drawn(jsonOf("logic-tellers-key"))).toEqual([
      "tellers as chests",
      "a prize hidden",
      "a table of cases",
      "the row of options of tellers",
      "the option untold",
      "goal where",
    ]);
    expect(drawn(jsonOf("logic-tellers-try"))).toContain("the row of options of sets of tellers");
    expect(drawn(jsonOf("true-and-false-3-key"))).toContain("squares for marks");
    expect(drawn(jsonOf("logic-tellers-one-false"))).toEqual(
      expect.arrayContaining(["the row of options of cards of numbers", "goal how-many"]),
    );
  });

  test("names each case of the tellers played to a state by what it breaks", () => {
    const ends = (file: string, id: string) =>
      drawn(jsonOf(file), [
        [{ move: { suppose: { case: id } }, state: { chosen: null, supposed: { case: id } } }],
      ]).filter((thing) => thing.startsWith("a case that"));
    const key = ["in-a", "in-b", "in-c"].flatMap((id) => ends("logic-tellers-key", id));
    expect(key).toContain("a case that fits");
    expect(key).toContain("a case that breaks the rule");
    expect(ends("logic-tellers-key", "in-z")).toEqual([]);
  });

  test("is nothing for a vector the kind does not take or with no start", () => {
    const key = jsonOf("logic-lesson-key");
    expect(things({ scene: key, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
  });
});
