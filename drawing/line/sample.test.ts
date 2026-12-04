// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector of the kind draws, and each draws a thing that no other of the sample does,
// so a new operation, goal or move with no vector of the sample fails here, and so does a sample
// that grows past what it needs.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { PAGE_WIDTH } from "../../template/host.ts";
import { missed, PLAYED_AT, SAMPLE, type Sampled, things } from "./sample.ts";

const folder = new URL("../../kinds/line/vectors/", import.meta.url);
const vectors = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .sort()
  .map((file) => ({
    file,
    vector: JSON.parse(readFileSync(new URL(file, folder), "utf8")) as Sampled,
  }));

describe("the sample of the engines", () => {
  test("names vectors the kind takes, each once", () => {
    expect(new Set(SAMPLE).size).toBe(SAMPLE.length);
    for (const file of SAMPLE) {
      expect(vectors.find((v) => v.file === file)?.vector.start, file).toBeDefined();
    }
  });

  test("reads the line at the width the test host lays the iframe", () => {
    expect(PLAYED_AT).toBe(PAGE_WIDTH);
  });

  test("draws each thing any vector draws", () => {
    expect(missed(vectors, SAMPLE)).toEqual([]);
  });

  test("holds no vector whose things the others draw", () => {
    for (const file of SAMPLE) {
      expect(
        missed(
          vectors,
          SAMPLE.filter((f) => f !== file),
        ),
        file,
      ).not.toEqual([]);
    }
  });
});

describe("what a vector draws", () => {
  const vector = (scene: unknown, sequences: Sampled["sequences"] = []): Sampled => ({
    scene,
    start: { state: { posts: [] } },
    sequences,
  });

  test("reads the line's members beyond the defaults, its shape, the operations and the goal", () => {
    expect([
      ...things(
        vector({
          line: { places: 30, first: 0, spacing: 2, vertical: false, posts: [3] },
          operations: { post: {} },
          goal: { counters: { is: { posts: 4 }, max: "gaps" } },
        }),
      ),
    ]).toEqual([
      "line spacing",
      "line posts",
      "shape row",
      "numbers thinned",
      "operation post",
      "goal counters",
      "goal counters is",
      "goal counters max",
    ]);
    expect([
      ...things(vector({ line: { places: 8, closed: true, sides: [2, 2, 2, 2] }, operations: {} })),
    ]).toEqual(["line closed", "line sides", "shape figure"]);
  });

  test("names the moves played to a state: a jump by its way, a cut beside posts by a stroke", () => {
    const played = (operations: Record<string, unknown>) =>
      things({
        scene: { line: { places: 5 }, operations },
        start: { state: { posts: [] } },
        sequences: [
          [
            { move: { cut: { at: 2 } }, state: {} },
            { move: { jump: "forward" }, state: {} },
            { move: { jump: "back" } },
          ],
        ],
      });
    expect([...played({ cut: {}, jump: { from: 0, step: 1 } })]).toEqual([
      "shape row",
      "operation cut",
      "operation jump",
      "move cut",
      "move jump forward",
    ]);
    expect(played({ post: {}, cut: {} }).has("move cut by a stroke")).toBe(true);
  });

  test("is nothing for a vector the kind does not take, or with no start", () => {
    expect(things({ scene: { line: { places: 5 } }, sequences: [] }).size).toBe(0);
    expect(things(vector({ line: { places: 1 }, operations: {} })).size).toBe(0);
  });
});
