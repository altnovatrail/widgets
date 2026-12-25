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
  for (const move of ["fill", "empty", "pour", "lay", "minute", "choose", "cross", "turn"])
    expect(names, move).toContain(move);
});
