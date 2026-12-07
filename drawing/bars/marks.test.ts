// The marks of the panel of bars: a lesson's parts and its next tap, the tutor's highlights and the
// keys' cursor in the order they are laid; and the rectangle round a part, a pill round an option,
// within the panel.
import { describe, expect, test } from "vitest";
import type { Move, State } from "../../kinds/bars/kind.ts";
import type { Lesson } from "../../shell/widget.ts";
import { markBox, panelMarks } from "./marks.ts";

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

describe("a mark's rectangle", () => {
  const panel = { width: 298, height: 300 };
  const box = { x: 100, y: 100, width: 44, height: 36 };

  test("lies 2 round what it points at, the cursor on the edge", () => {
    expect(markBox({ id: "add-fence-duck", kind: "highlight" }, box, panel)).toEqual({
      x: 98,
      y: 98,
      width: 48,
      height: 40,
      r: 6,
    });
    expect(markBox({ id: "add-fence-duck", kind: "cursor" }, box, panel)).toEqual({ ...box, r: 4 });
  });

  test("is a pill round an option", () => {
    expect(markBox({ id: "option-5", kind: "hint" }, box, panel).r).toBe(20);
  });

  test("keeps within the panel", () => {
    const m = markBox(
      { id: "yard", kind: "lesson" },
      { x: 0, y: 0, width: 298, height: 50 },
      panel,
    );
    expect(m.x).toBeGreaterThan(0);
    expect(m.x + m.width).toBeLessThan(298);
  });
});
