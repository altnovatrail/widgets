// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector the engines play draws, and each draws a thing that no other of the sample
// does, so a new member of the scene or a move with no vector of the sample fails here, and so does
// a sample that grows past what it needs. Beside it, the moves the panel plays with no handle of the
// kind's own.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import { PLAYED_AT, SAMPLE, type Sampled, things, UNHANDLED } from "./sample.ts";

const folder = new URL("../../kinds/moves/vectors/", import.meta.url);
const vectorOf = (file: string): Sampled =>
  JSON.parse(readFileSync(new URL(`${file}.json`, folder), "utf8")) as Sampled;

sampleOfEngines<Sampled>(folder, SAMPLE, PLAYED_AT, things);

describe("what a vector draws", () => {
  test("reads the jugs, the road, the goal and the moves played to a state", () => {
    expect([...things(vectorOf("moves-pouring-key"))]).toEqual([
      ...["2 jugs", "a tap and a sink", "goal amount"],
      ...["the move fill", "the move pour", "the move empty"],
    ]);
    expect([...things(vectorOf("moves-motion-late"))]).toEqual([
      ...["a road", "a picture as it is drawn", "a late start", "goal meet"],
      ...["minutes at once", "a minute"],
    ]);
    expect([...things(vectorOf("moves-jugs-look"))]).toEqual([
      ...["2 jugs", "water at first", "nothing to tap"],
    ]);
  });

  test("reads the train, what it passes, its places and the length asked", () => {
    expect([...things(vectorOf("moves-train-bridge-asked"))]).toEqual([
      ...["a train and a bridge", "the bridge's length asked", "goal length"],
      ...["seconds at once", "a second"],
    ]);
    expect([...things(vectorOf("moves-train-riddle"))]).toEqual([
      ...["a train and a post", "a riddle's row", "the move choose"],
    ]);
    expect(things(vectorOf("moves-train-places")).has("places on the way")).toBe(true);
    const tree = things(vectorOf("moves-train-past-tree"));
    expect([tree.has("a train and a tree"), tree.has("letters of the place")]).toEqual([
      true,
      true,
    ]);
  });

  test("reads the board, the clock with the gap and the way another train goes", () => {
    expect([...things(vectorOf("moves-board-comes"))]).toEqual([
      ...["a board of numbers", "goal comes", "the move wipe"],
    ]);
    const road = things(vectorOf("moves-motion-clock"));
    expect([road.has("times of day"), road.has("the gap drawn in the log")]).toEqual([true, true]);
    expect(things(vectorOf("moves-train-overtakes-train"))).toContain(
      "a train going right beside the train",
    );
  });

  test("is nothing for a vector the kind does not take or with no start", () => {
    const { scene } = vectorOf("moves-pouring-key");
    expect(things({ scene, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
  });
});

test("each move a tap plays has its handle, so none waits for one", () => {
  const file = JSON.parse(
    readFileSync(new URL("../../kinds/moves/moves.handles.json", import.meta.url), "utf8"),
  ) as { handles: { name: string }[] };
  const names = file.handles.map((handle) => handle.name);
  expect(UNHANDLED).toEqual([]);
  const moved = [
    ...["fill", "empty", "pour", "lay", "minute", "choose", "cross", "turn", "second", "wipe"],
    ...["change", "rest", "meet", "view"],
  ];
  for (const move of moved) expect(names, move).toContain(move);
});
