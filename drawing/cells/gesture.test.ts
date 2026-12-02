import { describe, expect, test } from "vitest";
import { cells } from "../../kinds/cells/index.ts";
import type { Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import {
  between,
  cellRect,
  framing,
  gridLine,
  gridLines,
  MARGIN,
  tabCentre,
  tabRect,
  toClient,
  toDrawing,
  UNIT,
  whole,
} from "./geometry.ts";
import {
  dragged,
  drop,
  foldMove,
  hit,
  narrower,
  pieceAt,
  pieceRect,
  smaller,
  tabSide,
  tap,
} from "./gesture.ts";
import { DURATION, ease, flap, foldAngle, foldLength, showsBack } from "./motion.ts";
import { type Picture, picture } from "./picture.ts";

function shown(input: unknown, state?: State): Picture {
  const read = cells.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  const scene: Scene = read.scene;
  return picture(scene, state ?? cells.start(scene));
}

const centre = (row: number, col: number) => ({ x: (col + 0.5) * UNIT, y: (row + 0.5) * UNIT });

describe("the geometry of the sheet", () => {
  test("frames the sheet with its margins and names its lines", () => {
    expect(whole(2, 3)).toEqual({
      x: -MARGIN.left * UNIT,
      y: -MARGIN.top * UNIT,
      width: (3 + MARGIN.left + MARGIN.right) * UNIT,
      height: (2 + MARGIN.top + MARGIN.bottom) * UNIT,
    });
    expect(gridLines(2, 3).map((l) => l.name)).toEqual(["v1", "v2", "h1"]);
    expect(gridLine("h12")).toEqual({ name: "h12", vertical: false, k: 12 });
    expect(gridLine("x1")).toBeUndefined();
    expect(cellRect(1, 2)).toEqual({ x: 2 * UNIT, y: UNIT, width: UNIT, height: UNIT });
    const v = gridLine("v1");
    const h = gridLine("h1");
    if (v === undefined || h === undefined) throw new Error("no line");
    expect(tabCentre(v, 3).y).toBeLessThan(0);
    expect(tabCentre(h, 3).x).toBeGreaterThan(3 * UNIT);
    expect(tabRect(v, 3).width).toBeGreaterThan(0);
  });

  test("maps the drawing to CSS pixels and back, centred as SVG lays a viewBox", () => {
    const view = { x: 0, y: 0, width: 100, height: 50 };
    const client = { x: 10, y: 20, width: 200, height: 200 };
    expect(toClient({ x: 0, y: 0, width: 100, height: 50 }, view, client)).toEqual({
      x: 10,
      y: 70,
      width: 200,
      height: 100,
    });
    expect(toDrawing({ x: 110, y: 120 }, view, client)).toEqual({ x: 50, y: 25 });
  });

  test("frames parts at the whole drawing's proportions, or the whole drawing", () => {
    const all = whole(10, 10);
    expect(framing([], all)).toBe(all);
    const one = framing([cellRect(0, 0)], all);
    expect(one.width / one.height).toBeCloseTo(all.width / all.height);
    expect(one.width).toBeGreaterThanOrEqual(3 * UNIT);
    expect(framing([cellRect(0, 0), cellRect(9, 11)], all)).toBe(all);
    const tall = framing([cellRect(0, 0), cellRect(5, 0)], all);
    expect(tall.height).toBeGreaterThan(tall.width * 0.5);
    expect(
      between({ x: 0, y: 0, width: 2, height: 2 }, { x: 2, y: 4, width: 4, height: 6 }, 0.5),
    ).toEqual({
      x: 1,
      y: 2,
      width: 3,
      height: 4,
    });
  });
});

describe("a touch", () => {
  const folds = shown({ sheet: { rows: 2, cols: 4 }, operations: { fold: { color: "red" } } });

  test("falls on a line's tab, a cell or nothing", () => {
    const v2 = gridLine("v2");
    if (v2 === undefined) throw new Error("no line");
    expect(hit(folds, tabCentre(v2, 4))).toEqual({ kind: "line", line: v2 });
    expect(hit(folds, centre(1, 3))).toEqual({ kind: "cell", index: 7 });
    expect(hit(folds, { x: -5, y: 5 })).toEqual({ kind: "none" });
  });

  test("on a cell paints it, moves the one piece or punches the paper", () => {
    const paint = shown({ sheet: { rows: 1, cols: 2 }, operations: { paint: { color: "blue" } } });
    expect(tap(paint, undefined, 1)).toEqual({ move: { paint: { cell: "A2" } } });
    const step = shown({ sheet: { rows: 1, cols: 3 }, operations: { step: { cell: "A1" } } });
    expect(tap(step, undefined, 1)).toEqual({ move: { step: { to: "A2" } } });
    expect(tap(step, undefined, 0)).toEqual({ selected: "step" });
    expect(tap(step, "step", 0)).toEqual({});
    expect(tap(step, "step", 2)).toEqual({ move: { step: { to: "A3" } } });
    const paper = shown({ sheet: { rows: 1, cols: 2 }, operations: { paper: {} } });
    expect(tap(paper, undefined, 0)).toEqual({ move: { paper: { punch: { cell: "A1" } } } });
    expect(tap(folds, undefined, 0)).toEqual({});
    expect(drop(step, "step", 2)).toEqual({ step: { to: "A3" } });
  });

  test("on a cell of two pieces chooses each in turn, then neither", () => {
    const two = shown({
      sheet: { rows: 2, cols: 3 },
      operations: { knight: { cell: "A1" }, bishop: { cell: "A1" } },
    });
    expect(tap(two, undefined, 0)).toEqual({ selected: "knight" });
    expect(tap(two, "knight", 0)).toEqual({ selected: "bishop" });
    expect(tap(two, "bishop", 0)).toEqual({});
    expect(tap(two, "bishop", 4)).toEqual({ move: { bishop: { to: "B2" } } });
    expect(tap(two, undefined, 4)).toEqual({});
  });

  test("on one of two pieces on a cell takes the piece it touched", () => {
    const two = shown({
      sheet: { rows: 2, cols: 3 },
      operations: { knight: { cell: "A1" }, bishop: { cell: "A1" } },
    });
    const a1 = two.places[0];
    if (a1 === undefined) throw new Error("no place");
    const knight = pieceRect(two, "knight", a1);
    const bishop = pieceRect(two, "bishop", a1);
    expect(knight.width).toBeLessThan(UNIT * 0.72);
    expect(bishop.x).toBeGreaterThan(knight.x);
    const middle = (r: typeof knight) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
    expect(pieceAt(two, 0, middle(bishop))).toBe("bishop");
    expect(pieceAt(two, 0, middle(knight))).toBe("knight");
    expect(pieceAt(two, 1, middle(knight))).toBeUndefined();
    expect(pieceAt(two, 99, middle(knight))).toBeUndefined();
    expect(tap(two, undefined, 0, "bishop")).toEqual({ selected: "bishop" });
    expect(tap(two, "bishop", 0, "bishop")).toEqual({});
    expect(tap(two, "bishop", 0, "knight")).toEqual({ selected: "knight" });
    const one = shown({ sheet: { rows: 1, cols: 2 }, operations: { step: { cell: "A1" } } });
    const alone = pieceRect(one, "step", one.places[0] as never);
    expect(alone.x + alone.width / 2).toBeCloseTo(UNIT / 2);
    expect(alone.width).toBeCloseTo(UNIT * 0.72);
  });

  test("on a tab folds the sheet, or lays the paper's narrower part over", () => {
    const v1 = gridLine("v1");
    const v3 = gridLine("v3");
    if (v1 === undefined || v3 === undefined) throw new Error("no line");
    expect(foldMove(folds, v1, tabSide(folds, v1))).toEqual({ fold: { line: "v1" } });
    expect(smaller(folds, v3)).toBe("b");
    expect(smaller(folds, v1)).toBe("a");
    const paper = shown({ sheet: { rows: 2, cols: 4 }, operations: { paper: {} } });
    expect(foldMove(paper, v3, tabSide(paper, v3))).toEqual({
      paper: { fold: { line: "v3", lay: "right" } },
    });
    const h1 = gridLine("h1");
    if (h1 === undefined) throw new Error("no line");
    expect(foldMove(paper, h1, "a")).toEqual({ paper: { fold: { line: "h1", lay: "top" } } });
    expect(foldMove(paper, h1, "b")).toEqual({ paper: { fold: { line: "h1", lay: "bottom" } } });
    const folded = shown(
      { sheet: { rows: 1, cols: 4 }, operations: { paper: {} } },
      {
        marks: {},
        paper: { folded: { A1: "A2", A4: "A3" } },
      },
    );
    expect(narrower(folded, v1)).toBe("a");
    expect(narrower(folded, gridLine("v2") as never)).toBe("a");
  });

  test("dragged across a line folds the part it starts on over it, as far as it went", () => {
    const from = centre(0, 0);
    const half = dragged(folds, from, { x: from.x + UNIT / 2, y: from.y });
    expect(half).toMatchObject({ line: { name: "v1" }, side: "a" });
    expect(half?.progress).toBeCloseTo(0.5);
    expect(dragged(folds, centre(0, 3), centre(0, 0))).toMatchObject({
      line: { name: "v2" },
      side: "b",
      progress: 1,
    });
    expect(dragged(folds, centre(1, 1), centre(0, 1))).toMatchObject({
      line: { name: "h1" },
      side: "b",
    });
    expect(dragged(folds, centre(0, 3), { x: 5 * UNIT, y: 0.5 * UNIT })).toBeUndefined();
    expect(dragged(folds, from, from)).toBeUndefined();
  });
});

describe("the motion of a fold", () => {
  test("turns over, presses, and opens again where the fold opens the sheet", () => {
    expect(foldAngle(0, 0, true)).toBe(0);
    expect(foldAngle(DURATION.turn / 2, 0, true)).toBeCloseTo(Math.PI / 2);
    expect(foldAngle(DURATION.turn + 1, 0, true)).toBe(Math.PI);
    expect(foldAngle(DURATION.turn + DURATION.press + DURATION.turn / 2, 0, true)).toBeCloseTo(
      Math.PI / 2,
    );
    expect(foldAngle(foldLength(0, true), 0, true)).toBeUndefined();
    expect(foldAngle(DURATION.turn, 0, false)).toBeUndefined();
    expect(foldLength(Math.PI / 2, false)).toBeCloseTo(DURATION.turn / 2);
    expect(ease(-1)).toBe(0);
    expect(ease(2)).toBe(1);
  });

  test("narrows the part across its line and shows its back past the middle", () => {
    const v1 = gridLine("v1");
    const h1 = gridLine("h1");
    if (v1 === undefined || h1 === undefined) throw new Error("no line");
    const [a, , , d, e] = flap(v1, Math.PI);
    expect(a).toBeCloseTo(-1);
    expect(d).toBe(1);
    expect(e).toBeCloseTo(2 * UNIT);
    expect(flap(h1, 0)).toEqual([1, 0, 0, 1, -0, 0]);
    expect(showsBack(Math.PI * 0.6)).toBe(true);
    expect(showsBack(Math.PI * 0.4)).toBe(false);
  });
});
