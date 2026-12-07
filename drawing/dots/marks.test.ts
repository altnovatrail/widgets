// The marks of the panel of dots: which parts are marked, in their order, and the figure of each —
// a piece along its shape, the cursor within the square a piece is tapped in, a stretch along its
// band, a number of the box within its cell, what points at any other part round it, every
// rectangle within the panel.
import { describe, expect, test } from "vitest";
import type { Move, State } from "../../kinds/dots/kind.ts";
import type { Lesson } from "../../shell/widget.ts";
import { layout, pathOf } from "./layout.ts";
import { markFigures, panelMarks } from "./marks.ts";
import { heldOf, shownParts, stateLaid } from "./showing.ts";
import { bandsNamed, named, PANEL } from "./vectors.fixture.ts";

const scene = named("dots-lesson-key-copies");
const l = layout(scene, PANEL);
const state = { picked: [1], kept: [[2]], chosen: 6 };
const held = heldOf(scene, state);
const laid = stateLaid(l, held);
const parts = shownParts(l, held, laid, "en");

describe("the marks", () => {
  test("are the number chosen, the answer shown, a lesson's parts and its next tap, the highlights and the cursor, in that order", () => {
    const lesson = {
      parts: ["piece-2"],
      solver: { shows: ["best_path"], best: [{ move: { pick: 3 }, state }] },
    } as unknown as Lesson<State, Move>;
    const answer = [{ id: "box-6", kind: "answer" }];
    expect(panelMarks(held, answer, lesson, ["copy-new"], "box-3")).toEqual([
      { id: "box-6", kind: "chosen" },
      { id: "box-6", kind: "answer" },
      { id: "piece-2", kind: "lesson" },
      { id: "piece-3", kind: "hint" },
      { id: "copy-new", kind: "highlight" },
      { id: "box-3", kind: "cursor" },
    ]);
    expect(panelMarks(heldOf(scene, { picked: [] }), [], undefined, [], undefined)).toEqual([]);
  });

  test("lay a piece along its shape, and the cursor within the square it is tapped in", () => {
    const piece = l.pieces[0];
    const s = piece?.square ?? { x: 0, y: 0, width: 0, height: 0 };
    expect(
      markFigures(
        [
          { id: "piece-1", kind: "highlight" },
          { id: "piece-1", kind: "cursor" },
        ],
        parts,
        l,
        laid.height,
      ),
    ).toEqual([
      { el: "path", look: "mark highlight", d: pathOf(piece?.shape ?? [], true) },
      {
        el: "rect",
        look: "mark cursor",
        x: s.x + 2,
        y: s.y + 2,
        width: s.width - 4,
        height: s.height - 4,
        rx: 4,
      },
    ]);
  });

  test("lay a stretch along its band, and every other part by a rectangle", () => {
    const band = parts.find((part) => part.id === "seg:T-P");
    const item = parts.find((part) => part.id === "box-6")?.box;
    const copy = parts.find((part) => part.id === "copy:2")?.box;
    const figures = markFigures(
      [
        { id: "seg:T-P", kind: "lesson" },
        { id: "box-6", kind: "chosen" },
        { id: "box-6", kind: "answer" },
        { id: "copy:2", kind: "highlight" },
        { id: "copy-new", kind: "cursor" },
        { id: "piece-9", kind: "highlight" },
      ],
      parts,
      l,
      laid.height,
    );
    expect(figures[0]).toEqual({
      el: "path",
      look: "mark lesson",
      d: pathOf(band?.outline?.[0] ?? [], true),
    });
    expect(figures[1]).toMatchObject({
      el: "rect",
      look: "mark chosen",
      x: (item?.x ?? 0) + 3,
      width: (item?.width ?? 0) - 6,
      rx: 3,
    });
    // The answer framed within the ring of the number chosen.
    expect(figures[2]).toMatchObject({
      look: "mark answer",
      x: (item?.x ?? 0) + 7,
      width: (item?.width ?? 0) - 14,
      rx: 2,
    });
    expect(figures[3]).toMatchObject({
      look: "mark highlight",
      x: (copy?.x ?? 0) - 2,
      width: (copy?.width ?? 0) + 4,
      rx: 8,
    });
    expect(figures[4]).toMatchObject({ look: "mark cursor", rx: 6 });
    // A part the panel lacks lays no mark.
    expect(figures).toHaveLength(5);
  });

  test("lay a band along its shape, the cursor within its square, and a side along its band", () => {
    const fork = bandsNamed("dots-lesson-fork");
    const lf = layout(fork, PANEL);
    const heldF = heldOf(fork, { checked: [] });
    const laidF = stateLaid(lf, heldF);
    const c = lf.lattice?.bands[2];
    const s = c?.square ?? { x: 0, y: 0, width: 0, height: 0 };
    const figures = markFigures(
      [
        { id: "band-c", kind: "highlight" },
        { id: "band-c", kind: "cursor" },
        { id: "band-c:2", kind: "lesson" },
      ],
      shownParts(lf, heldF, laidF, "en"),
      lf,
      laidF.height,
    );
    expect(figures[0]).toEqual({
      el: "path",
      look: "mark highlight",
      d: pathOf(c?.corners ?? [], true),
    });
    expect(figures[1]).toMatchObject({ el: "rect", x: s.x + 2, width: s.width - 4 });
    expect(figures[2]).toEqual({
      el: "path",
      look: "mark lesson",
      d: pathOf(c?.sides[1]?.outline[0] ?? [], true),
    });
  });

  test("keep every rectangle within the panel", () => {
    const [ring] = markFigures([{ id: "copies", kind: "highlight" }], parts, l, laid.height);
    if (ring?.el !== "rect") throw new Error("no ring");
    expect(ring.x).toBeGreaterThanOrEqual(1.5);
    expect(ring.x + ring.width).toBeLessThanOrEqual(PANEL - 1.5);
    expect(ring.y + ring.height).toBeLessThanOrEqual(laid.height - 1.5);
  });
});
