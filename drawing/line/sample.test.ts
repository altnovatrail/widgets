// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector of the kind draws, and each draws a thing that no other of the sample does,
// so a new operation, goal or move with no vector of the sample fails here, and so does a sample
// that grows past what it needs.
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import { isDrawn, PLAYED_AT, SAMPLE, type Sampled, things } from "./sample.ts";

sampleOfEngines<Sampled>(
  new URL("../../kinds/line/vectors/", import.meta.url),
  SAMPLE,
  PLAYED_AT,
  things,
);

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

  test("is nothing for a vector of an operation or a member of the line not drawn yet", () => {
    const box = { places: 3, things: { red: { bead: "red" } }, box: ["red"] };
    expect(isDrawn({ scene: { line: { places: 3 }, operations: { post: {} } } })).toBe(true);
    expect(isDrawn({ scene: { line: box, operations: {} } })).toBe(false);
    expect(isDrawn({ scene: { line: { places: 3 }, operations: { choose: {} } } })).toBe(false);
    expect(things(vector({ line: box, operations: { fill: {} } })).size).toBe(0);
  });
});
