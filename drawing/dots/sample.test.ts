// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector of the kind draws, and each draws a thing that no other of the sample does,
// so a new member of the scene or a tap with no vector of the sample fails here, and so does a
// sample that grows past what it needs. Beside it, the scenes the panel does not draw yet, and a
// handle for every move it plays by a tap.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import { isPlayed, PLAYED_AT, SAMPLE, type Sampled, things, UNHANDLED } from "./sample.ts";
import { jsonOf } from "./vectors.fixture.ts";

sampleOfEngines<Sampled>(
  new URL("../../kinds/dots/vectors/", import.meta.url),
  SAMPLE,
  PLAYED_AT,
  things,
);

const drawn = (scene: unknown, sequences: Sampled["sequences"] = [], start: unknown = {}) => [
  ...things({ scene, start, sequences }),
];

describe("what a vector draws", () => {
  test("reads the drawing or the sheet, a point on no piece's outline, the box, the copies and the goal", () => {
    expect(drawn(jsonOf("dots-lesson-key-copies"))).toEqual([
      "a drawing of lines",
      "Pip's box",
      "the line of copies",
      "goal count of triangle",
    ]);
    expect(drawn(jsonOf("figure-counting-paper-cross"))).toEqual([
      "a sheet of squared paper",
      "the line of copies",
      "goal count of square",
    ]);
    expect(drawn(jsonOf("dots-loose-lines"))).toContain("a point on no piece's outline");
    expect(drawn(jsonOf("dots-no-operations"))).toEqual([
      "a drawing of lines",
      "goal count of triangle",
    ]);
  });

  test("names the taps played to a state", () => {
    const state = (picked: number[], kept: number[][], chosen: number | null) => ({
      picked,
      kept,
      chosen,
    });
    const played = drawn(
      jsonOf("dots-lesson-key-copies"),
      [
        [
          { move: { pick: 1 }, state: state([1], [], null) },
          { move: { pick: 1 }, state: state([], [], null) },
          { move: { pick: 2 }, state: state([2], [], null) },
          { move: { keep: {} }, state: state([], [[2]], null) },
          { move: { keep: {} } },
          { move: { drop: [2] }, state: state([], [], null) },
          { move: { choose: 6 }, state: state([], [], 6) },
          { move: { choose: 5 }, state: state([], [], 5) },
          { move: { choose: 5 }, state: state([], [], null) },
        ],
      ],
      state([], [], null),
    );
    for (const tap of [
      "pick",
      "a pick let go",
      "keep",
      "drop",
      "choose",
      "choose in place of another",
      "a choice let go",
    ]) {
      expect(played, tap).toContain(tap);
    }
    // A scene that plays no pick holds no choice in its start: the first is no choice in another's place.
    const riddle = drawn(
      jsonOf("dots-lesson-riddle"),
      [[{ move: { choose: 8 }, state: { chosen: 8 } }]],
      {},
    );
    expect(riddle).toContain("choose");
    expect(riddle).not.toContain("choose in place of another");
  });

  test("reads a lattice by its look, and a band checked by a tap, let go and several at once", () => {
    const fork = jsonOf("dots-lesson-fork");
    const state = (checked: string[]) => ({ checked });
    expect(
      drawn(
        fork,
        [
          [
            { move: { check: ["b"] }, state: state(["b"]) },
            { move: { check: ["b"] }, state: state([]) },
            { move: { check: ["a", "c"] }, state: state(["a", "c"]) },
          ],
        ],
        state([]),
      ),
    ).toEqual([
      "a lattice of pegs",
      "goal count of square",
      "a check by a tap",
      "a check let go",
      "a check of several bands",
    ]);
    expect(drawn(jsonOf("figure-counting-dot-paper-triangles"))).toEqual([
      "a lattice of dots",
      "Pip's box",
      "goal count of triangle",
    ]);
  });

  test("reads a lattice of sticks, its empty places and the tally, and a stick laid", () => {
    const notebook = jsonOf("matchsticks-lesson-key-notebook");
    expect(
      drawn(notebook, [[{ move: { lay: "2.0-3.0" }, state: { laid: ["2.0-3.0"] } }]], {
        laid: [],
      }),
    ).toEqual([
      "a lattice of sticks",
      "empty places",
      "the tally",
      "Pip's box",
      "goal count of sticks",
      "lay",
    ]);
    // A lay refused reaches no state, and a scene that gives every stick has no empty place.
    expect(
      drawn(jsonOf("matchsticks-pair-of-squares-sticks"), [[{ move: { lay: "0.0-1.0" } }]]),
    ).toEqual(["a lattice of sticks", "Pip's box", "goal count of sticks"]);
  });

  test("reads a text of digits, its signs, a box of sums and a stick moved", () => {
    const fix = jsonOf("matchsticks-sum-answer-fix");
    expect(
      drawn(
        fix,
        [
          [
            {
              move: { move: { from: "s5:lower-left", to: "s5:upper-right" } },
              state: { symbols: {}, moves: 1, chosen: null },
            },
            { move: { move: { from: "s2:upright", to: "s1:top" } } },
          ],
        ],
        { symbols: {}, moves: 0, chosen: null },
      ),
    ).toEqual(["a text of digits", "a sign", "a box of sums", "Pip's box", "move"]);
    expect(drawn(jsonOf("matchsticks-shirt-number"))).toEqual([
      "a text of digits",
      "Pip's box",
      "goal count of sticks",
    ]);
  });

  test("is nothing for a vector the kind does not take, with no start, or the engines do not play", () => {
    const key = jsonOf("dots-lesson-key");
    expect(things({ scene: key, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
    const lays = [[{ move: { lay: "s1:lower-right" }, state: { symbols: {}, moves: 1 } }]];
    const vector = { scene: jsonOf("matchsticks-lesson-fork"), start: {}, sequences: lays };
    expect(isPlayed(vector)).toBe(false);
    expect(things(vector).size).toBe(0);
  });
});

describe("what waits for its own task", () => {
  test("leaves out of the engines a vector that lays a stick on a text, and no other", () => {
    const lays = [[{ move: { lay: "2.0-3.0" }, state: { laid: ["2.0-3.0"] } }]];
    expect(isPlayed({ scene: jsonOf("matchsticks-lesson-key"), sequences: lays })).toBe(true);
    // A lay the rules refuse reaches no state, so no tap need make it.
    const refused = [[{ move: { lay: "s1:top" } }]];
    expect(isPlayed({ scene: jsonOf("dots-digits-lay"), sequences: refused })).toBe(true);
    expect(isPlayed({ scene: "no scene", sequences: [] })).toBe(true);
  });

  test("names every move the panel plays with no handle of the kind's own, and its handles file has the others", () => {
    const file = JSON.parse(
      readFileSync(new URL("../../kinds/dots/dots.handles.json", import.meta.url), "utf8"),
    ) as { handles: { name: string }[] };
    const names = file.handles.map((handle) => handle.name);
    expect(UNHANDLED).toEqual(["lay", "move"]);
    for (const move of UNHANDLED) expect(names, move).not.toContain(move);
    for (const move of ["pick", "keep", "drop", "check", "choose"]) {
      expect(names, move).toContain(move);
    }
  });
});
