// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector of the kind draws, and each draws a thing that no other of the sample does,
// so a new operation, goal or move with no vector of the sample fails here, and so does a sample
// that grows past what it needs.
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import { isDrawn, PLAYED_AT, SAMPLE, type Sampled, things } from "./sample.ts";

sampleOfEngines<Sampled>(
  new URL("../../kinds/cells/vectors/", import.meta.url),
  SAMPLE,
  PLAYED_AT,
  things,
);

describe("what a vector draws", () => {
  const vector = (scene: unknown, sequences: Sampled["sequences"] = []): Sampled => ({
    scene,
    start: { state: { marks: {} } },
    sequences,
  });

  test("reads the sheet's members, its marks and where the eye first stands", () => {
    expect([
      ...things(
        vector({
          sheet: {
            rows: 3,
            cols: 12,
            holes: ["A1"],
            walls: [],
            torn: true,
            flat: false,
            marks: { B2: { number: 7 } },
          },
          operations: { paint: { color: "red" } },
          goal: { all_painted: { color: "red" } },
        }),
      ),
    ]).toEqual([
      "sheet holes",
      "sheet torn",
      "sheet marks",
      "mark number",
      "first above",
      "operation paint",
      "goal all_painted",
    ]);
  });

  test("names the moves played to a state, a line's direction, the side laid over and their parts", () => {
    const played: Sampled = {
      scene: { sheet: { rows: 4, cols: 4 }, operations: { fold: {}, paper: {} } },
      start: { state: { marks: {} } },
      sequences: [
        [
          { move: { paper: { fold: { line: "v1", lay: "left" } } }, state: {} },
          { move: { paper: { punch: { cell: "A1" } } } },
          { move: { fold: { line: "h2" } }, state: {} },
        ],
      ],
    };
    expect([...things(played)]).toEqual([
      "first table",
      "operation fold",
      "operation paper",
      "move paper",
      "move paper fold",
      "move paper fold line v",
      "move paper fold lay left",
      "move fold",
      "move fold line h",
    ]);
  });

  test("names a piece chosen by a tap, where there are several or one beside paint", () => {
    const chosen = (operations: Record<string, unknown>, state: Record<string, unknown>) =>
      things({
        scene: { sheet: { rows: 4, cols: 4 }, operations },
        start: { state: { marks: {}, ...state } },
        sequences: [],
      }).has("piece chosen by a tap");
    expect(chosen({ knight: {}, bishop: {} }, { knight_at: "C1", bishop_at: "A1" })).toBe(true);
    expect(chosen({ step: {}, paint: {} }, { step_at: "A1" })).toBe(true);
    expect(chosen({ step: {} }, { step_at: "A1" })).toBe(false);
    expect(chosen({ paint: {}, fold: {} }, {})).toBe(false);
    // The path's end is chosen as a piece is.
    expect(chosen({ path: {}, paint: {} }, { path: ["A1"] })).toBe(true);
    expect(chosen({ path: {}, step: {} }, { path: ["A1"], step_at: "A1" })).toBe(true);
    expect(chosen({ path: {} }, { path: ["A1"] })).toBe(false);
  });

  test("is nothing for a vector the kind does not take", () => {
    expect(things({ scene: { sheet: { rows: 2, cols: 2 } }, sequences: [] }).size).toBe(0);
  });

  test("is nothing for a vector of an operation or a member the drawing does not draw yet", () => {
    const sheet = { rows: 1, cols: 2, things: { a: { letter: "A" } }, holds: { A1: "a" } };
    const plain = { sheet: { rows: 2, cols: 2 }, operations: { paint: {} } };
    expect(isDrawn({ scene: plain })).toBe(true);
    expect(isDrawn({ scene: { sheet, operations: {} } })).toBe(false);
    expect(isDrawn({ scene: { sheet: { rows: 1, cols: 2 }, operations: { choose: {} } } })).toBe(
      false,
    );
    const marked = (member: string, mark: unknown) => ({
      scene: { sheet: { rows: 2, cols: 2, [member]: { "v1:h1": mark } }, operations: {} },
    });
    expect(isDrawn(marked("node_marks", { color: "red" }))).toBe(true);
    expect(isDrawn(marked("node_marks", { sign: "sun" }))).toBe(false);
    expect(isDrawn(marked("side_marks", { color: "red", sign: "sun" }))).toBe(false);
    const start = { state: { marks: {}, chosen: null } };
    const choose = { sheet, operations: { choose: {} } };
    expect(things({ scene: choose, start, sequences: [] }).size).toBe(0);
  });
});
