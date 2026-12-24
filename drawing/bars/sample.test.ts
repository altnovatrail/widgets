// The sample of scene vectors played in WebKit and Firefox, and with its motion in every engine:
// between them its vectors draw each thing that any vector of the kind draws, and each draws a
// thing that no other of the sample does, so a new member of the scene or a tap with no vector of
// the sample fails here, and so does a sample that grows past what it needs. Beside it, the moves
// the panel plays with no handle of the kind's own.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import { PLAYED_AT, SAMPLE, type Sampled, things, UNHANDLED } from "./sample.ts";

const folder = new URL("../../kinds/bars/vectors/", import.meta.url);
const vectorOf = (file: string): Sampled =>
  JSON.parse(readFileSync(new URL(`${file}.json`, folder), "utf8")) as Sampled;

sampleOfEngines<Sampled>(folder, SAMPLE, PLAYED_AT, things);

describe("what a vector draws", () => {
  test("reads the holders, the fence, the parts, the bar, the buttons, the options and the goal", () => {
    expect([...things({ ...vectorOf("bars-lesson-notebook"), sequences: [] })]).toEqual([
      "holder yard",
      "holder fence",
      "a fence things join",
      "part leg",
      "a bar that fills",
      "a button «+»",
      "options",
      "goal reach",
    ]);
    expect([...things({ ...vectorOf("bars-lesson-key"), sequences: [] })]).toEqual(
      expect.arrayContaining(["a fence closed", "a plain bar"]),
    );
    expect([...things({ ...vectorOf("bars-lesson-fork"), sequences: [] })]).toEqual(
      expect.arrayContaining(["heads", "a button «+2»", "goal heads"]),
    );
    expect([...things(vectorOf("legs-and-ears-group-most-legs"))]).toEqual(
      expect.arrayContaining(["holder none", "a label", "goal most-parts"]),
    );
  });

  test("names the taps played to a state, from the vector's start, and a thing past the bar's end", () => {
    const notebook = vectorOf("bars-lesson-notebook");
    const add = (count: number, duck: number) => ({
      move: { add: { to: "fence", thing: "duck", count } },
      state: { counts: { yard: { dog: 1 }, fence: { duck } }, chosen: null },
    });
    const played = [
      ...things({
        ...notebook,
        sequences: [
          [
            add(1, 1),
            add(3, 4),
            { move: { choose: "5" }, state: { chosen: "5" } },
            { move: { choose: "7" }, state: { chosen: "7" } },
            { move: { choose: "7" }, state: { chosen: null } },
            { move: { add: { to: "pond", thing: "duck", count: 1 } } },
          ],
        ],
      }),
    ];
    for (const tap of [
      "a thing added",
      "things added at once",
      "past the bar's end",
      "choose",
      "choose in place of another",
      "a choice let go",
    ]) {
      expect(played, tap).toContain(tap);
    }
    const fork = vectorOf("bars-lesson-fork");
    const grown = things({
      ...fork,
      sequences: [
        [{ move: { grow: { in: "fence", count: 1 } }, state: {} }],
        [{ move: { grow: { in: "fence", count: 3 } }, state: {} }],
      ],
    });
    expect([...grown]).toEqual(expect.arrayContaining(["a head grown", "heads grown at once"]));
  });

  test("reads the rows, aligned, spread or by kind, and a thing moved, one or several at once", () => {
    expect([...things(vectorOf("bars-compare-fork"))]).toEqual(
      expect.arrayContaining([
        "rows aligned",
        "things a tap chooses to move",
        "holder tree",
        "a thing with no parts",
        "a button «+»",
        "goal difference",
        "things added at once",
        "things moved at once",
      ]),
    );
    expect([...things(vectorOf("bars-rows-spread"))]).toContain("rows spread");
    expect([...things(vectorOf("bars-rows-kinds"))]).toContain("rows by kind");
    const moved = things({
      ...vectorOf("bars-compare-fork"),
      sequences: [[{ move: { move: { from: "a", to: "b", count: 1 } }, state: {} }]],
    });
    expect([...moved]).toContain("a thing moved");
  });

  test("reads the strips, their braces, their buttons and numbers, and each tap on them", () => {
    expect([...things({ ...vectorOf("fractions-3-beads"), sequences: [] })]).toEqual([
      "a strip into",
      "a brace over strip",
      "a brace over left",
      "a brace that asks",
      "a button that cuts",
    ]);
    const strips = [...things(vectorOf("compare-groups-3-more"))];
    expect(strips).toEqual(expect.arrayContaining(["numbers to write", "a number written"]));
    const cut = [...things(vectorOf("fractions-3-three-cuts"))];
    expect(cut).toEqual(expect.arrayContaining(["a strip cut", "a part taken"]));
  });

  test("is nothing for a vector the kind does not take, or with no start", () => {
    const key = vectorOf("bars-lesson-key");
    expect(things({ scene: key.scene, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
  });
});

describe("what waits for its own task", () => {
  test("is nothing: every move a tap plays has its handle", () => {
    const file = JSON.parse(
      readFileSync(new URL("../../kinds/bars/bars.handles.json", import.meta.url), "utf8"),
    ) as { handles: { name: string }[] };
    const names = file.handles.map((handle) => handle.name);
    expect(UNHANDLED).toEqual([]);
    for (const move of ["add", "grow", "move", "choose"]) expect(names, move).toContain(move);
  });
});
