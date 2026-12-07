// The marks of the panel of bars: a lesson's parts and its next tap, the tutor's highlights and the
// keys' cursor in the order they are laid.
import { describe, expect, test } from "vitest";
import type { Move, State } from "../../kinds/bars/kind.ts";
import type { Lesson } from "../../shell/widget.ts";
import { panelMarks } from "./marks.ts";

describe("the marks", () => {
  test("lay a lesson's parts, its next tap, the highlights and the cursor, the last over all", () => {
    const lesson = {
      step: 3,
      parts: ["5"],
      solver: {
        shows: ["best_path"],
        best: [{ move: { add: { to: "fence", thing: "duck", count: 1 } }, state: {} }],
      },
    } as unknown as Lesson<State, Move>;
    expect(panelMarks(lesson, ["yard-1"], "option-5")).toEqual([
      { id: "5", kind: "lesson" },
      { id: "add-fence-duck", kind: "hint" },
      { id: "yard-1", kind: "highlight" },
      { id: "option-5", kind: "cursor" },
    ]);
    expect(panelMarks(undefined, [], undefined)).toEqual([]);
  });
});
