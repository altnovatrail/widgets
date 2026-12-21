// The finger's way on the flat panel of cells, the operation path laid flat: a tap on a cell is its next
// step, his finger stands on its last cell, a band runs from the middle of each cell to the next
// under the things with a dot on the first, the refusals are said in the table's words, and the
// panel keeps its line for them.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import { named, PANEL, stateAfter, written } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import { belowFloor, walkersOf, wayFigures } from "./flatFigure.ts";
import { refusesTap, tapOn, targets } from "./flatGesture.ts";
import { isDrawn } from "./sample.ts";
import { flatTapRefused, flatTapSaid } from "./text.ts";

const way = named("positions-key-way");

describe("the finger's way on the flat panel", () => {
  test("takes a tap on every cell as its next step, and keeps the line for a refusal", () => {
    const l = flatLayout(way, PANEL);
    const cells = targets(way, l);
    expect(cells.map((t) => t.id)).toEqual([
      ...["A1", "A2", "A3", "A4", "B1", "B2", "B3", "B4", "C1", "C2", "C3", "C4"],
    ]);
    const b3 = cells.find((t) => t.id === "B3");
    if (b3 === undefined) throw new Error("no target B3");
    expect(tapOn(b3, null).move).toEqual({ path: { to: "B3" } });
    expect(refusesTap(way, l)).toBe(true);
  });

  test("lays the finger on its last cell, the band from cell to cell and a dot on its first", () => {
    const l = flatLayout(way, PANEL);
    const start = kind.start(way);
    expect(walkersOf(way, start)).toEqual([{ part: "figure", cell: 2, bare: "finger" }]);
    expect(wayFigures(way, start, l.cells).map((f) => f.look)).toEqual(["flat-way-start"]);
    const walked = stateAfter(way, { path: { to: "B3" } }, { path: { to: "B2" } });
    expect(walkersOf(way, walked)).toEqual([{ part: "figure", cell: 5, bare: "finger" }]);
    const drawn = wayFigures(way, walked, l.cells);
    expect(drawn.map((f) => f.look)).toEqual(["flat-way", "flat-way-start"]);
    const band = drawn[0];
    expect(band?.el === "path" ? band.d.split(/[ML]/).filter(Boolean) : []).toHaveLength(3);
    expect(flatShown(way, walked, l).way).toEqual(drawn);
    const finger = flatParts(way, walked, l, "en").find((p) => p.id === "figure");
    expect(finger?.look).toBe("B2");
    // A state whose way the rules never draw lays the first cell alone.
    expect(wayFigures(way, { marks: {}, path: ["A3", "C3"] }, l.cells)).toHaveLength(1);
    expect(wayFigures(named("positions-key"), start, l.cells)).toEqual([]);
  });

  test("takes the last step back by a tap on the cell before its last, never past the lesson's", () => {
    const go = (to: string) => ({ path: { to } });
    const past = stateAfter(way, go("B3"), go("B2"));
    expect(stateAfter(way, go("B3"), go("B2"), go("B3"))).toEqual({
      marks: {},
      path: ["A3", "B3"],
    });
    expect(walkersOf(way, stateAfter(way, go("B3"), go("B2"), go("B3")))).toEqual([
      { part: "figure", cell: 6, bare: "finger" },
    ]);
    // The way of step 2 laid by step 3's view is its floor; the learner's own steps on it are not.
    const laid = stateAfter(way, go("B3"));
    expect(belowFloor(way, laid, laid, go("A3"))).toBe(true);
    expect(belowFloor(way, past, laid, go("B3"))).toBe(false);
    expect(belowFloor(way, laid, kind.start(way), go("A3"))).toBe(false);
    expect(belowFloor(way, laid, undefined, go("A3"))).toBe(false);
    expect(belowFloor(way, laid, laid, { strip: {} })).toBe(false);
    expect(belowFloor(named("paths-key"), laid, laid, go("A3"))).toBe(false);
  });

  test("says a refusal in the table's words, on the line under the panel", () => {
    const jump = { move: { path: { to: "C3" } } };
    expect(flatTapSaid(jump, "", "not-a-step", "en")).toBe("The path does not step there.");
    expect(flatTapSaid(jump, "", "visited", "ru")).toBe(
      "Путь уже был на этой клетке: шагни назад по нему.",
    );
    expect(flatTapSaid(jump, "", "closed", "en")).toBe("The route is closed: it only steps back.");
    expect(flatTapRefused({}, "visited")).toBe(true);
  });

  test("is drawn beside no strip and no cell's other tap, on the flat panel and on the table", () => {
    expect(isDrawn({ scene: written("positions-key-way") })).toBe(true);
    expect(isDrawn({ scene: written("positions-toy-box-up-right-flat") })).toBe(true);
    const beside = (operations: Record<string, unknown>) => ({
      scene: {
        ...written("positions-key-way"),
        operations: { path: { from: "A3" }, ...operations },
      },
    });
    expect(isDrawn(beside({ strip: { from: "A1", arrows: ["right"] } }))).toBe(false);
    expect(isDrawn(beside({ cut: {} }))).toBe(false);
  });
});
