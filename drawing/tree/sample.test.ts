// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector the engines play draws, and each draws a thing that no other of the sample
// does, so a new member of the scene or a move with no vector of the sample fails here, and so does
// a sample that grows past what it needs. Beside it, what waits for its own task: the moves of
// coins the panel plays with no handle of the kind's own.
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

  test("is nothing for a vector the kind does not take or with no start", () => {
    const key = vectorOf("tree-lesson-key");
    expect(things({ scene: key.scene, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
  });

  test("names a fork's grow-all, which the engines play by its handle", () => {
    expect([...things(vectorOf("tree-lesson-fork"))]).toContain("grow-all");
  });

  test("reads a scene of coins: its holders, labels, hidden coins, goods, strip, tray and options", () => {
    expect([...things({ ...vectorOf("tree-coins-key"), sequences: [] })]).toEqual([
      "a holder purse",
      "goods",
      "the tray",
      "options",
    ]);
    expect([...things(vectorOf("coins-piggy-least"))]).toEqual(
      expect.arrayContaining(["a holder piggy", "a holder's label", "an option names a holder"]),
    );
    expect([...things(vectorOf("tree-strip-cases"))]).toEqual(
      expect.arrayContaining(["a hidden coin", "the strip", "a take", "a take from the strip"]),
    );
    expect([...things(vectorOf("tree-guess-cases"))]).toEqual(
      expect.arrayContaining(["guess", "a guess let go"]),
    );
  });
});

describe("what waits for its own task", () => {
  test("leaves out no scene: the panel draws both modes", () => {
    expect(UNDRAWN_SCENE).toEqual([]);
    expect(isDrawn(vectorOf("tree-coins-key"))).toBe(true);
    expect(isDrawn({ scene: "no scene" })).toBe(true);
  });

  test("names the moves of coins, which the panel plays with no handle of the kind's own yet", () => {
    const file = JSON.parse(
      readFileSync(new URL("../../kinds/tree/tree.handles.json", import.meta.url), "utf8"),
    ) as { handles: { name: string }[] };
    const names = file.handles.map((handle) => handle.name);
    expect(UNHANDLED).toEqual(["take", "guess"]);
    for (const move of UNHANDLED) expect(names, move).not.toContain(move);
    for (const move of ["grow", "grow_all", "choose"]) expect(names, move).toContain(move);
  });
});
