// The sample of scene vectors played in WebKit and Firefox, and with its motion in every engine:
// between them its vectors draw each thing that any vector of the kind draws, and each draws a
// thing that no other of the sample does, so a new member of the scene or a tap with no vector of
// the sample fails here, and so does a sample that grows past what it needs. Beside it, the scenes
// the panel does not draw yet and the moves it plays with no handle of the kind's own.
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

const folder = new URL("../../kinds/cycle/vectors/", import.meta.url);
const vectorOf = (file: string): Sampled =>
  JSON.parse(readFileSync(new URL(`${file}.json`, folder), "utf8")) as Sampled;

sampleOfEngines<Sampled>(folder, SAMPLE, PLAYED_AT, things);

describe("what a vector draws", () => {
  test("reads the faces, a label, the clocks to choose and to turn, and the goal", () => {
    expect([...things({ ...vectorOf("cycle-lesson-key"), sequences: [] })]).toEqual([
      "face numbers",
      "a label",
      "a clock to choose",
      "a clock that turns",
      "goal later",
    ]);
    expect([...things({ ...vectorOf("cycle-swapped"), sequences: [] })]).toEqual(
      expect.arrayContaining(["face quarters", "hands swapped", 'a "?"', "goal which"]),
    );
  });

  test("names the taps played to a state, from the vector's start", () => {
    const key = vectorOf("cycle-lesson-key");
    const hop = (by: number) => ({ move: { hop: { clock: "A", by } }, state: {} });
    const played = [
      ...things({
        ...key,
        sequences: [
          [
            hop(1),
            hop(-1),
            hop(3),
            { move: { hop: { clock: "A", by: 13 } } },
            { move: { choose: "x" }, state: { chosen: "x" } },
            { move: { choose: "y" }, state: { chosen: "y" } },
            { move: { choose: "y" }, state: { chosen: null } },
          ],
        ],
      }),
    ];
    for (const tap of [
      "a hop on",
      "a hop back",
      "a hop of several hours",
      "choose",
      "choose in place of another",
      "a choice let go",
    ]) {
      expect(played, tap).toContain(tap);
    }
    // The start holds no choice: the first is no choice in another's place.
    const first = things({ ...key, sequences: [[{ move: { choose: "x" }, state: {} }]] });
    expect([...first]).toContain("choose");
    expect([...first]).not.toContain("choose in place of another");
  });

  test("is nothing for a vector the kind does not take, with no start, or not drawn", () => {
    const key = vectorOf("cycle-lesson-key");
    expect(things({ scene: key.scene, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
    for (const file of ["cycle-wheel-cases", "cycle-page-cases", "cycle-strip-cases"]) {
      const vector = vectorOf(file);
      expect(isDrawn(vector), file).toBe(false);
      expect(things(vector).size, file).toBe(0);
    }
  });
});

describe("what waits for its own task", () => {
  test("leaves undrawn the wheel, a month's page and a strip of dates", () => {
    expect(UNDRAWN_SCENE).toEqual(["wheel", "page", "strip"]);
    expect(isDrawn(vectorOf("cycle-lesson-key"))).toBe(true);
    expect(isDrawn({ scene: "no scene" })).toBe(true);
  });

  test("names the moves the panel plays with no handle of the kind's own, none of which its handles file has", () => {
    const file = JSON.parse(
      readFileSync(new URL("../../kinds/cycle/cycle.handles.json", import.meta.url), "utf8"),
    ) as { handles: { name: string }[] };
    const names = file.handles.map((handle) => handle.name);
    expect(UNHANDLED).toEqual(["hop", "choose"]);
    for (const move of UNHANDLED) expect(names, move).not.toContain(move);
  });
});
