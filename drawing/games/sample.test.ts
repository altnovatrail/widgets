// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector the engines play draws, and each draws a thing that no other of the sample
// does, so a new member of the scene or a move with no vector of the sample fails here, and so does
// a sample that grows past what it needs. Beside it, the moves the panel plays with no handle of the
// kind's own.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { placesOperations } from "../../kinds/games/placesScene.ts";
import { operations } from "../../kinds/games/scene.ts";
import { sampleOfEngines } from "../sample.fixture.ts";
import { PLAYED_AT, SAMPLE, type Sampled, things, UNHANDLED } from "./sample.ts";

const folder = new URL("../../kinds/games/vectors/", import.meta.url);
const vectorOf = (file: string): Sampled =>
  JSON.parse(readFileSync(new URL(`${file}.json`, folder), "utf8")) as Sampled;

sampleOfEngines<Sampled>(folder, SAMPLE, PLAYED_AT, things);

describe("what a vector draws", () => {
  test("reads the board, the rule, the goal, the moves played to a state and the game's end", () => {
    expect([...things(vectorOf("games-heap-8"))]).toEqual([
      ...["a heap of one row", "a table", "the look picture", "2 buttons", "the last one wins"],
      ...["goal win", "the move take", "the last taken by the learner"],
      ...["the last taken by the other", "the move mark"],
    ]);
    expect([...things(vectorOf("games-strip-bad"))]).toEqual([
      ...["a strip", "the look picture", "goal bad", "the move mark"],
    ]);
    expect([...things(vectorOf("games-6-key"))]).toEqual([
      ...["places in a ring", "squares covered before", "partners in a ring", "places, goal win"],
      ...["the move partner", "the move cover", "the last square covered by the learner"],
      "covered by the other",
    ]);
  });

  test("is nothing for a vector the kind does not take or with no start", () => {
    const { scene } = vectorOf("games-heap-8");
    expect(things({ scene, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
  });
});

test("each move a tap plays has its handle, so none waits for one", () => {
  const file = JSON.parse(
    readFileSync(new URL("../../kinds/games/games.handles.json", import.meta.url), "utf8"),
  ) as { handles: { name: string }[] };
  const names = file.handles.map((handle) => handle.name);
  expect(UNHANDLED).toEqual([]);
  for (const move of [...operations, ...placesOperations, "answer"]) {
    expect(names, move).toContain(move);
  }
});
