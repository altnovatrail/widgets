// What lies on the sides and nodes of the grid, in Node: a wall kept to the sheet, a cut's slit and
// its edges, the marks of sides and nodes over them, and on the canvas the side a tap names and the
// cut a drag makes where the scene cuts.
import { describe, expect, test } from "vitest";
import { box, fold4, laid, middle, origin, read, tableCamera } from "./table.fixture.ts";
import { type TableCell, tableList } from "./tableList.ts";
import {
  CUT,
  MARK_DISC,
  MIDDLE,
  NODE_MARK,
  nearSide,
  nodePoint,
  SIDE_MARK,
  sideLine,
  slitEdges,
  slitOutline,
  WALL,
  wallOutline,
} from "./tableSides.ts";

test("a side a tap names: the nearest, the cell's square split by its diagonals, none in its middle", () => {
  // B2 of 3 by 3, its middle at the plane's origin.
  expect(nearSide(3, 3, 4, [0.4, 0.05, 0])).toBe("right");
  expect(nearSide(3, 3, 4, [-0.3, -0.1, 0])).toBe("left");
  expect(nearSide(3, 3, 4, [0.1, 0.4, 0])).toBe("top");
  expect(nearSide(3, 3, 4, [-0.1, -0.4, 0])).toBe("bottom");
  expect(nearSide(3, 3, 4, [MIDDLE - 0.01, MIDDLE - 0.01, 0])).toBeUndefined();
  // A1 of 2 by 3, its middle at (-1, 0.5): near its top or left border its inner sides take it.
  expect(nearSide(2, 3, 0, [-1.05, 0.95, 0])).toBe("right");
  expect(nearSide(2, 3, 0, [-1.45, 0.4, 0])).toBe("bottom");
  // A sheet of one cell has no side between two.
  expect(nearSide(1, 1, 0, [0.4, 0, 0])).toBeUndefined();
});

describe("walls, cuts and the marks of sides and nodes", () => {
  test("keeps a wall to the sheet, its round ends drawn in at the border and left to join inside", () => {
    // Below A1, along the sheet's left border; to the right of B2, inside.
    const edge = wallOutline({ row: 0, col: 0, below: true }, 3, 3);
    const xs = edge.map((p) => p[0]);
    expect(Math.min(...xs)).toBeCloseTo(-1.5, 9);
    expect(Math.max(...xs)).toBeCloseTo(-0.5 + WALL / 2, 9);
    for (const p of edge) expect(p[1]).toBeCloseTo(0.5, 0);
    const inner = wallOutline({ row: 1, col: 1, below: false }, 3, 3);
    const ys = inner.map((p) => p[1]);
    expect(Math.min(...ys)).toBeCloseTo(-0.5 - WALL / 2, 9);
    expect(Math.max(...ys)).toBeCloseTo(0.5 + WALL / 2, 9);
    for (const p of inner) expect(Math.abs(p[0] - 0.5)).toBeLessThanOrEqual(WALL / 2 + 1e-9);
  });

  test("lays a cut as a slit along its side, run past an end inside the sheet, flush at its border", () => {
    expect(CUT).toBeLessThan(WALL);
    // v1:B of 3 by 3, between B1 and B2; h3:2, the bottom edge under C2.
    expect(sideLine(3, 3, { vertical: true, k: 1, at: 1 })).toEqual([
      [-0.5, 0.5, 0],
      [-0.5, -0.5, 0],
    ]);
    expect(sideLine(3, 3, { vertical: false, k: 3, at: 1 })).toEqual([
      [-0.5, -1.5, 0],
      [0.5, -1.5, 0],
    ]);
    // Inside the sheet both ends run on, and its edge closes round them.
    const slit = slitOutline(3, 3, { vertical: true, k: 1, at: 1 });
    expect(Math.min(...slit.map((p) => p[0]))).toBeCloseTo(-0.5 - CUT / 2, 9);
    expect(Math.max(...slit.map((p) => p[0]))).toBeCloseTo(-0.5 + CUT / 2, 9);
    expect(Math.max(...slit.map((p) => p[1]))).toBeCloseTo(0.5 + CUT / 2, 9);
    expect(Math.min(...slit.map((p) => p[1]))).toBeCloseTo(-0.5 - CUT / 2, 9);
    expect(slitEdges(3, 3, { vertical: true, k: 1, at: 1 })).toEqual([[...slit, slit[0]]]);
    // h1:1 reaches the left border: flush with it there, its edge open across it.
    const border = slitOutline(3, 3, { vertical: false, k: 1, at: 0 });
    expect(Math.min(...border.map((p) => p[0]))).toBeCloseTo(-1.5, 9);
    expect(Math.max(...border.map((p) => p[0]))).toBeCloseTo(-0.5 + CUT / 2, 9);
    const [open] = slitEdges(3, 3, { vertical: false, k: 1, at: 0 });
    expect(open).toHaveLength(4);
    expect(open?.[0]?.[0]).toBeCloseTo(-1.5, 9);
    expect(open?.[3]?.[0]).toBeCloseTo(-1.5, 9);
    // Across a sheet one cell wide, both ends at the border: two lines.
    expect(slitEdges(1, 2, { vertical: true, k: 1, at: 0 })).toHaveLength(2);
    expect(slitEdges(3, 1, { vertical: false, k: 1, at: 0 })).toHaveLength(2);
    expect(slitEdges(3, 2, { vertical: false, k: 1, at: 1 })[0]?.[0]?.[0]).toBeCloseTo(1, 9);
    expect(nodePoint(3, 3, { v: 0, h: 3 })).toEqual([-1.5, -1.5, 0]);
  });

  test("draws the cuts' edges before their gaps, and the marks of sides and nodes in their colours over them", () => {
    const camera = tableCamera(2, 2, 640, 400);
    const cells: TableCell[] = Array.from({ length: 4 }, () => ({ hole: false, ink: 0 }));
    const items = tableList(
      {
        rows: 2,
        cols: 2,
        cells,
        lines: [],
        on: new Set(),
        cuts: [
          { vertical: true, k: 1, at: 0 },
          { vertical: false, k: 1, at: 0 },
        ],
        sideMarks: [
          { at: { vertical: false, k: 0, at: 1 }, mark: { color: "green" } },
          { at: { vertical: true, k: 2, at: 1 }, mark: { number: 5 } },
        ],
        nodeMarks: [
          { at: { v: 1, h: 1 }, mark: { color: "red" } },
          { at: { v: 0, h: 0 }, mark: { color: "blue", number: 12 } },
        ],
      },
      undefined,
      camera,
      1,
    );
    const at = (kind: string, token: string) =>
      items.flatMap((item, n) =>
        item.kind === kind && "tone" in item && item.tone.token === token ? [n] : [],
      );
    // The slits' edges, wider than the grid's lines.
    const edges = items.flatMap((item, n) =>
      item.kind === "stroke" && item.tone.token === "gridline" && item.width > 2 ? [n] : [],
    );
    const gaps = at("fill", "stage");
    expect(edges).toHaveLength(2);
    expect(gaps).toHaveLength(2);
    expect(Math.max(...edges)).toBeLessThan(Math.min(...gaps));
    // The green band, the paper's disc holding 5, the red disc, the blue one holding 12.
    expect(at("fill", "green")).toHaveLength(1);
    expect(at("fill", "red")).toHaveLength(1);
    expect(at("fill", "blue")).toHaveLength(1);
    expect(Math.min(...at("fill", "green"))).toBeGreaterThan(Math.max(...gaps));
    const words = items.filter((i) => i.kind === "text");
    expect(words.find((w) => w.text === "5")?.tone.token).toBe("paper-ink");
    expect(words.find((w) => w.text === "12")?.tone.token).toBe("on-blue");
    expect(SIDE_MARK).toBeLessThan(1);
    expect(NODE_MARK).toBeLessThan(MARK_DISC);
    // While a flap turns, the cuts and marks beside the cells it lifts are left out.
    const turning = tableList(
      {
        rows: 2,
        cols: 2,
        cells,
        lines: [],
        on: new Set(),
        cuts: [{ vertical: true, k: 1, at: 0 }],
        sideMarks: [{ at: { vertical: false, k: 1, at: 1 }, mark: { color: "green" } }],
        nodeMarks: [
          { at: { v: 0, h: 0 }, mark: { color: "red" } },
          { at: { v: 2, h: 2 }, mark: { color: "blue" } },
        ],
      },
      {
        line: { name: "v1", vertical: true, k: 1 },
        side: "a",
        phi: 0.5,
        cells: [0, 2],
        paint: new Map(),
      },
      camera,
      1,
    );
    const toned = (token: string) =>
      turning.filter((i) => i.kind === "fill" && i.tone.token === token).length;
    expect(toned("stage")).toBe(0);
    expect(toned("red")).toBe(0);
    expect(toned("green")).toBe(1);
    expect(toned("blue")).toBe(1);
  });
});

describe("cuts on the canvas", () => {
  test("by a drag where the scene cuts: a cut from the cell it starts on to the one it ends on", () => {
    const play = laid(read({ sheet: { rows: 2, cols: 3 }, operations: { cut: {} } }));
    const parts = play.parts("en", origin);
    const [a1, a2] = [box(parts, "A1"), box(parts, "A2")];
    play.down(middle(a1), 0);
    expect(play.move(middle(a2), 20)).toBe(false);
    expect(play.up(30)).toEqual({ kind: "cut", from: 0, to: 1 });
    // Back onto the cell it started on: no side between, which the drawing answers with how to cut.
    play.down(middle(a1), 100);
    play.move(middle(a2), 120);
    play.move(middle(a1), 130);
    expect(play.up(140)).toEqual({ kind: "cut", from: 0, to: 0 });
    // Off the sheet: a cut onto no cell, which the drawing answers with how to cut.
    play.down(middle(a1), 200);
    play.move([a1.x - a1.width * 3, a1.y + a1.height / 2], 220);
    expect(play.up(230)).toEqual({ kind: "cut", from: 0 });
  });

  test("by a tap where the scene cuts: the side it went down nearest, none in the middle", () => {
    const play = laid(read({ sheet: { rows: 2, cols: 3 }, operations: { cut: {} } }));
    const b2 = box(play.parts("en", origin), "B2");
    const [x, y] = middle(b2);
    play.down([b2.x + b2.width * 0.9, y], 0);
    expect(play.up(10)).toEqual({ kind: "cell", index: 4, near: "right" });
    play.down([x, b2.y + b2.height * 0.12], 20);
    expect(play.up(30)).toEqual({ kind: "cell", index: 4, near: "top" });
    play.down([x, y], 40);
    expect(play.up(50)).toEqual({ kind: "cell", index: 4 });
    // A scene that does not cut names no side.
    const folds = laid(fold4);
    const a1 = box(folds.parts("en", origin), "A1");
    folds.down([a1.x + a1.width * 0.9, middle(a1)[1]], 0);
    expect(folds.up(10)).toEqual({ kind: "cell", index: 0 });
  });
});
