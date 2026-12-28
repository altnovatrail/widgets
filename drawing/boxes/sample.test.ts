// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector the engines play draws, and each draws a thing that no other of the sample
// does, so a new member of the scene or a move with no vector of the sample fails here, and so does
// a sample that grows past what it needs. Beside it, what waits for its own task: the moves the
// panel plays with no handle of the kind's own.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import { PLAYED_AT, SAMPLE, type Sampled, things, UNHANDLED } from "./sample.ts";

const folder = new URL("../../kinds/boxes/vectors/", import.meta.url);
const vectorOf = (file: string): Sampled =>
  JSON.parse(readFileSync(new URL(`${file}.json`, folder), "utf8")) as Sampled;

sampleOfEngines<Sampled>(folder, SAMPLE, PLAYED_AT, things);

describe("what a vector draws", () => {
  test("reads the bag's look, its colours, the button, the options and the goal", () => {
    expect([...things({ ...vectorOf("boxes-sure-key"), sequences: [] })]).toEqual([
      "a box",
      "colour red",
      "colour blue",
      "colour yellow",
      "the button",
      "options",
      "goal sure",
    ]);
    expect([...things(vectorOf("boxes-look"))]).toEqual(
      expect.arrayContaining(["a jar", "no taps"]),
    );
    expect([...things(vectorOf("boxes-cases"))]).toEqual(
      expect.arrayContaining(["a basket", "colour brown", "colour black", "colour gray"]),
    );
    expect([...things(vectorOf("boxes-unlucky-key"))]).toContain("goal unlucky");
    expect([...things(vectorOf("sure-to-get-play-tent-poles"))]).toContain("the most colours");
  });

  test("names the taps played to a state, from the vector's start, and the bag emptied", () => {
    const played = [...things(vectorOf("cases"))];
    for (const tap of [
      "a ball out",
      "a draw",
      "draws at once",
      "choose",
      "choose in place of another",
      "a choice let go",
      "the bag emptied",
    ]) {
      expect(played, tap).toContain(tap);
    }
  });

  test("is nothing for a vector the kind does not take or with no start", () => {
    const key = vectorOf("boxes-sure-key");
    expect(things({ scene: key.scene, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
  });

  test("passes a step with no state, a move that is no object and a state that is no table", () => {
    const key = vectorOf("boxes-unlucky-key");
    const found = things({
      scene: key.scene,
      start: "no start",
      sequences: [
        [
          { move: { out: "red" } },
          { move: "red", state: {} },
          { move: { out: "red" }, state: { out: 4 } },
        ],
      ],
    });
    expect([...found]).toContain("a ball out");
    expect(found.has("the bag emptied")).toBe(false);
  });
});

describe("the moves a tap plays", () => {
  test("each have their handle, so none waits for one", () => {
    const file = JSON.parse(
      readFileSync(new URL("../../kinds/boxes/boxes.handles.json", import.meta.url), "utf8"),
    ) as { handles: { name: string }[] };
    const names = file.handles.map((handle) => handle.name);
    expect(UNHANDLED).toEqual([]);
    for (const move of ["out", "draw", "round", "put", "give", "take", "suppose", "choose"])
      expect(names, move).toContain(move);
  });
});
