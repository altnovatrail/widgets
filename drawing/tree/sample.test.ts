// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector the engines play draws, and each draws a thing that no other of the sample
// does, so a new member of the scene or a tap with no vector of the sample fails here, and so does
// a sample that grows past what it needs. Beside it, what waits for its own task: the scenes of
// coins, the moves with no handle of the kind's own, and the fork's move no tap makes.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import {
  isDrawn,
  isPlayed,
  PLAYED_AT,
  SAMPLE,
  type Sampled,
  things,
  UNDRAWN_SCENE,
  UNHANDLED,
  UNTAPPED,
} from "./sample.ts";

const folder = new URL("../../kinds/tree/vectors/", import.meta.url);
const vectorOf = (file: string): Sampled =>
  JSON.parse(readFileSync(new URL(`${file}.json`, folder), "utf8")) as Sampled;

sampleOfEngines<Sampled>(folder, SAMPLE, PLAYED_AT, things);

describe("what a vector draws", () => {
  test("reads the choices, a label, each look of a thing, tick cells, the root, the options and the goal", () => {
    expect([...things({ ...vectorOf("tree-lesson-key"), sequences: [] })]).toEqual([
      "levels 2",
      "a label",
      "a picture",
      "the root grown",
      "options",
      "goal count",
    ]);
    expect([...things(vectorOf("tree-look"))]).toEqual(
      expect.arrayContaining(["a friend", "a name tag", "a shape"]),
    );
    expect([...things(vectorOf("enumeration-two-of-five-stickers"))]).toEqual(
      expect.arrayContaining(["one group of sets, order any", "tick cells"]),
    );
    expect([...things(vectorOf("enumeration-castle-tree-house"))]).toContain("a map's roads");
    expect([...things(vectorOf("enumeration-paper-masks"))]).toContain("a bead");
    expect([...things(vectorOf("tree-lesson-riddle"))]).toContain("the root alone");
    expect([...things(vectorOf("enumeration-missing-ride"))]).toEqual(
      expect.arrayContaining(["an option's things", "goal missing"]),
    );
  });

  test("names the taps played to a state, from the vector's start", () => {
    const riddle = vectorOf("tree-lesson-riddle");
    const choose = (id: string, chosen: string | null) => ({
      move: { choose: id },
      state: { grown: [], chosen },
    });
    const played = [
      ...things({
        ...riddle,
        sequences: [
          [
            { move: { grow: "root" }, state: { grown: ["root"], chosen: null } },
            choose("8", "8"),
            choose("6", "6"),
            { move: { choose: "6" } },
            choose("6", null),
          ],
        ],
      }),
    ];
    for (const tap of ["grow", "choose", "choose in place of another", "a choice let go"]) {
      expect(played, tap).toContain(tap);
    }
  });

  test("is nothing for a vector the kind does not take, with no start, or that the engines do not play", () => {
    const key = vectorOf("tree-lesson-key");
    expect(things({ scene: key.scene, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
    expect(things(vectorOf("tree-coins-key")).size).toBe(0);
    expect(things(vectorOf("tree-lesson-fork")).size).toBe(0);
  });
});

describe("what waits for its own task", () => {
  test("leaves out the scenes of coins, which lay a bare panel", () => {
    expect(UNDRAWN_SCENE).toEqual(["coins"]);
    expect(isDrawn(vectorOf("tree-coins-key"))).toBe(false);
    expect(isDrawn(vectorOf("tree-lesson-key"))).toBe(true);
    expect(isDrawn({ scene: "no scene" })).toBe(true);
  });

  test("leaves out a vector that plays the fork's grow-all, which no tap makes, until its handle", () => {
    expect(UNTAPPED).toEqual(["grow-all"]);
    expect(isPlayed(vectorOf("tree-lesson-fork"))).toBe(false);
    expect(isPlayed(vectorOf("tree-group-cases"))).toBe(false);
    expect(isPlayed(vectorOf("tree-lesson-key"))).toBe(true);
    expect(isPlayed({ scene: {}, sequences: [[{ move: "no move" }]] })).toBe(true);
  });

  test("names the moves the panel plays with no handle of the kind's own, none of which its handles file has", () => {
    const file = JSON.parse(
      readFileSync(new URL("../../kinds/tree/tree.handles.json", import.meta.url), "utf8"),
    ) as { handles: { name: string }[] };
    const names = file.handles.map((handle) => handle.name);
    expect(UNHANDLED).toEqual(["grow", "choose"]);
    for (const move of [...UNHANDLED, ...UNTAPPED]) expect(names, move).not.toContain(move);
  });
});
