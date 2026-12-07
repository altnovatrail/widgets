// The learner's gestures as moves, in Node: the lines by their names, a tap on a cell, of one
// piece or two, of a path, a cut dragged across a side, tapped near it or by a key, a figure drawn
// by taps or by Shift and Enter, carried or turned, and the side a fold by a tab lays over.
import { describe, expect, test } from "vitest";
import { cells } from "../../kinds/cells/index.ts";
import type { Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { keyLetter } from "../keys.ts";
import { gridLine, gridLines } from "./geometry.ts";
import {
  carried,
  cutKey,
  cutMove,
  drawsByTaps,
  drop,
  figureKey,
  figureTap,
  foldMove,
  layMove,
  narrower,
  type Placing,
  relay,
  smaller,
  tabSide,
  tap,
} from "./gesture.ts";
import { type Picture, picture } from "./picture.ts";

function shown(input: unknown, state?: State): Picture {
  const read = cells.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  const scene: Scene = read.scene;
  return picture(scene, state ?? cells.start(scene));
}

test("names the lines of a sheet", () => {
  expect(gridLines(2, 3).map((l) => l.name)).toEqual(["v1", "v2", "h1"]);
  expect(gridLine("h12")).toEqual({ name: "h12", vertical: false, k: 12 });
  expect(gridLine("x1")).toBeUndefined();
});

describe("a touch", () => {
  const folds = shown({ sheet: { rows: 2, cols: 4 }, operations: { fold: { color: "red" } } });

  test("on a cell paints it, moves the one piece, steps the path or punches the paper", () => {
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
    const path = shown({ sheet: { rows: 1, cols: 2 }, operations: { path: { from: "A1" } } });
    expect(tap(path, undefined, 1)).toEqual({ move: { path: { to: "A2" } } });
    expect(drop(step, "step", 2)).toEqual({ step: { to: "A3" } });
  });

  test("beside paint or a piece chooses the path's end first, as a piece; alone, a closed route is refused", () => {
    const painted = shown({
      sheet: { rows: 2, cols: 2 },
      operations: { paint: { color: "red" }, path: { from: "A1" } },
    });
    expect(tap(painted, undefined, 1)).toEqual({ move: { paint: { cell: "A2" } } });
    expect(tap(painted, undefined, 0)).toEqual({ selected: "path" });
    expect(tap(painted, "path", 1)).toEqual({ move: { path: { to: "A2" } } });
    const beside = shown({
      sheet: { rows: 2, cols: 2 },
      operations: { step: { cell: "B2" }, path: { from: "A1" } },
    });
    expect(tap(beside, undefined, 1)).toEqual({});
    expect(tap(beside, "step", 1)).toEqual({ move: { step: { to: "A2" } } });
    expect(tap(beside, "path", 2)).toEqual({ move: { path: { to: "B1" } } });
    const closed = shown(
      { sheet: { rows: 2, cols: 2 }, operations: { path: { from: "A1" } } },
      { marks: {}, path: ["A1", "A2", "B2", "B1", "A1"] },
    );
    expect(closed.pieces).toEqual([]);
    expect(tap(closed, undefined, 1)).toEqual({ move: { path: { to: "A2" } } });
  });

  test("on a cell of a table of numbers counts it out by the cell's number, or moves the counter", () => {
    const table = { rows: 2, cols: 3, numbers: { first: 1 } };
    const sieve = shown({ sheet: table, operations: { sieve: { by: [2, 3] } } });
    expect(sieve.first).toBe(1);
    expect(tap(sieve, undefined, 2)).toEqual({ move: { sieve: { by: 3 } } });
    const counter = shown({ sheet: table, operations: { counter: { cell: "A1", steps: [4] } } });
    expect(tap(counter, undefined, 4)).toEqual({ move: { counter: { to: "B2" } } });
    expect(folds.first).toBeUndefined();
  });

  test("on a cell of two pieces chooses each in turn, then neither, or the one it touched", () => {
    const two = shown({
      sheet: { rows: 2, cols: 3 },
      operations: { knight: { cell: "A1" }, bishop: { cell: "A1" } },
    });
    expect(tap(two, undefined, 0)).toEqual({ selected: "knight" });
    expect(tap(two, "knight", 0)).toEqual({ selected: "bishop" });
    expect(tap(two, "bishop", 0)).toEqual({});
    expect(tap(two, "bishop", 4)).toEqual({ move: { bishop: { to: "B2" } } });
    expect(tap(two, undefined, 4)).toEqual({});
    expect(tap(two, undefined, 0, "bishop")).toEqual({ selected: "bishop" });
    expect(tap(two, "bishop", 0, "bishop")).toEqual({});
    expect(tap(two, "bishop", 0, "knight")).toEqual({ selected: "knight" });
  });

  test("dragged from a cell onto the next one cuts the side between them", () => {
    const cuts = shown({ sheet: { rows: 2, cols: 3 }, operations: { cut: {} } });
    expect(cutMove(cuts, 1, 2)).toEqual({ cut: { side: "v2:A" } });
    expect(cutMove(cuts, 4, 3)).toEqual({ cut: { side: "v1:B" } });
    expect(cutMove(cuts, 5, 2)).toEqual({ cut: { side: "h1:3" } });
    // From a row's end onto the next row's start, or onto a cell apart: no side between.
    expect(cutMove(cuts, 2, 3)).toBeUndefined();
    expect(cutMove(cuts, 0, 5)).toBeUndefined();
    // Off the sheet, or back on the cell it started on: no side crossed.
    expect(cutMove(cuts, 0, undefined)).toBeUndefined();
    expect(cutMove(cuts, 0, 0)).toBeUndefined();
  });

  test("near a side of a cell, or by Shift and an arrow, cuts that side, the sheet's edge too", () => {
    const cuts = shown({ sheet: { rows: 2, cols: 3 }, operations: { cut: {} } });
    expect(tap(cuts, undefined, 4, undefined, "right")).toEqual({
      move: { cut: { side: "v2:B" } },
    });
    expect(tap(cuts, undefined, 4, undefined, "left")).toEqual({ move: { cut: { side: "v1:B" } } });
    expect(tap(cuts, undefined, 4, undefined, "top")).toEqual({ move: { cut: { side: "h1:2" } } });
    expect(tap(cuts, undefined, 4, undefined, "bottom")).toEqual({
      move: { cut: { side: "h2:2" } },
    });
    // In the middle no side is named: the drawing says how to cut.
    expect(tap(cuts, undefined, 4)).toEqual({ how: true });
    expect(cutKey(cuts, 0, "ArrowLeft")).toEqual({ cut: { side: "v0:A" } });
    expect(cutKey(cuts, 0, "ArrowDown")).toEqual({ cut: { side: "h1:1" } });
    expect(cutKey(cuts, 0, "Enter")).toBeUndefined();
    // Where the scene paints too, a tap paints, and only a scene that cuts takes a key's cut.
    const both = shown({
      sheet: { rows: 1, cols: 2 },
      operations: { paint: { color: "blue" }, cut: {} },
    });
    expect(tap(both, undefined, 0, undefined, "right")).toEqual({
      move: { paint: { cell: "A1" } },
    });
    expect(cutKey(folds, 0, "ArrowRight")).toBeUndefined();
    expect(tap(folds, undefined, 0, undefined, "right")).toEqual({});
  });

  test("dragged across cells lays a figure on them, and a tap lifts the figure off a cell", () => {
    const figures = shown({
      sheet: { rows: 2, cols: 3 },
      operations: { polyomino: { shapes: [["A1", "A2"]] } },
    });
    expect(layMove(figures, [4, 1])).toEqual({ polyomino: { lay: { cells: ["B2", "A2"] } } });
    // A tap on a free cell adds it to the figure drawn by taps; one on a cell of it lays it.
    expect(tap(figures, undefined, 5)).toEqual({ hand: [5] });
    expect(tap(figures, undefined, 4, undefined, undefined, [5])).toEqual({ hand: [5, 4] });
    expect(tap(figures, undefined, 5, undefined, undefined, [5, 4])).toEqual({
      move: { polyomino: { lay: { cells: ["B3", "B2"] } } },
    });
    // Where the scene cuts too, a tap near a side cuts it, and one in the cell's middle draws.
    const cut = shown({
      sheet: { rows: 2, cols: 3 },
      operations: { cut: { along: "side" }, polyomino: { shapes: [["A1", "A2"]] } },
    });
    expect(tap(cut, undefined, 0, undefined, "right")).toEqual({
      move: { cut: { side: "v1:A" } },
    });
    expect(tap(cut, undefined, 0)).toEqual({ hand: [0] });
    // A hole joins no figure; where a tap on a free cell paints, the keys of taps draw none.
    const holed = shown({
      sheet: { rows: 2, cols: 3, holes: ["B3"] },
      operations: { polyomino: { shapes: [["A1", "A2"]] } },
    });
    expect(tap(holed, undefined, 5, undefined, undefined, [2])).toEqual({});
    expect(drawsByTaps(holed)).toBe(true);
    // A sheet covered whole draws by taps once a figure is lifted.
    expect(
      drawsByTaps(
        shown(
          { sheet: { rows: 1, cols: 2 }, operations: { polyomino: { shapes: [["A1", "A2"]] } } },
          { marks: {}, polyomino: [["A1", "A2"]] },
        ),
      ),
    ).toBe(true);
    expect(
      drawsByTaps(
        shown({
          sheet: { rows: 2, cols: 3 },
          operations: { paint: { color: "red" }, polyomino: { shapes: [["A1", "A2"]] } },
        }),
      ),
    ).toBe(false);
    expect(drawsByTaps(folds)).toBe(false);
    // On a figure, a tap lifts it, though the scene paints.
    const painted = shown(
      {
        sheet: { rows: 2, cols: 3 },
        operations: { paint: { color: "red" }, polyomino: { shapes: [["A1", "A2"]] } },
      },
      { marks: {}, polyomino: [["B2", "B3"]] },
    );
    expect(tap(painted, undefined, 5)).toEqual({
      move: { polyomino: { lift: { cell: "B3" } } },
    });
    expect(tap(painted, undefined, 0)).toEqual({ move: { paint: { cell: "A1" } } });
  });

  test("Shift and Enter draw, lay and lift a figure where a tap on a free cell does something else", () => {
    const beside = shown(
      {
        sheet: { rows: 2, cols: 3, holes: ["A3"] },
        operations: {
          paint: { color: "red" },
          step: { cell: "A1" },
          polyomino: { shapes: [["A1", "A2"]] },
        },
      },
      { marks: {}, step: "A1", polyomino: [["B2", "B3"]] },
    );
    // A free cell joins the figure drawn, the piece's own among them, which a tap would choose.
    expect(figureTap(beside, 1)).toEqual({ hand: [1] });
    expect(figureTap(beside, 0, [1])).toEqual({ hand: [1, 0] });
    expect(figureTap(beside, 1, [1, 0])).toEqual({
      move: { polyomino: { lay: { cells: ["A2", "A1"] } } },
    });
    // Enter lays it too, on the piece's cell before the piece, as a cell the figure shows on.
    expect(tap(beside, "step", 0, undefined, undefined, [1, 0])).toEqual({
      move: { polyomino: { lay: { cells: ["A2", "A1"] } } },
    });
    expect(drawsByTaps(beside)).toBe(false);
    // A figure is lifted, a hole joins none, and with no figures the key is Enter's.
    expect(figureTap(beside, 4, [1])).toEqual({ move: { polyomino: { lift: { cell: "B2" } } } });
    expect(figureTap(beside, 2, [1])).toEqual({});
    expect(
      figureTap(shown({ sheet: { rows: 1, cols: 2 }, operations: { paint: { color: "red" } } }), 0),
    ).toBeUndefined();
  });

  describe("a figure laid again", () => {
    // An S of four cells, turned but never turned over, on 3 by 4 with a hole at B4.
    const read = cells.read({
      sheet: { rows: 3, cols: 4, holes: ["B4"] },
      operations: { polyomino: { shapes: [["A1", "B1", "B2", "C2"]], flip: false } },
    });
    if (!read.ok) throw new Error(JSON.stringify(read.errors));
    const scene = read.scene;
    const state: State = { marks: {}, polyomino: [["A1", "B1", "B2", "C2"]] };
    const laid = picture(scene, state);

    test("carried by whole cells is lifted and laid there, the rules asked first", () => {
      expect(relay(scene, state, laid, 4, carried(laid, 4, 5))).toEqual({
        moves: [
          { polyomino: { lift: { cell: "B1" } } },
          { polyomino: { lay: { cells: ["A2", "B2", "B3", "C3"] } } },
        ],
      });
      // Onto the hole, off the sheet, back where it lay, or from a cell with no figure.
      expect(relay(scene, state, laid, 0, carried(laid, 0, 2))).toEqual({ reason: "hole" });
      expect(relay(scene, state, laid, 0, carried(laid, 0, 3))).toEqual({ reason: "no-cell" });
      expect(relay(scene, state, laid, 0, carried(laid, 0, 0))).toEqual({ moves: [] });
      expect(relay(scene, state, laid, 11, carried(laid, 11, 0))).toEqual({
        reason: "not-laid",
      });
    });

    test("by a key, turned about the cursor's cell or turned over in its own columns", () => {
      expect(figureKey(laid, 2, "r")).toBeUndefined();
      expect(figureKey(laid, 5, "x")).toBeUndefined();
      expect(figureKey(laid, 5, undefined)).toBeUndefined();
      // R under a Russian layout, where the key types К.
      const turn = figureKey(laid, 5, keyLetter("К", "KeyR")) as Placing;
      expect([turn(0, 0), turn(1, 0), turn(1, 1), turn(2, 1)]).toEqual([
        [0, 2],
        [0, 1],
        [1, 1],
        [1, 0],
      ]);
      expect(relay(scene, state, laid, 5, turn)).toEqual({
        moves: [
          { polyomino: { lift: { cell: "B2" } } },
          { polyomino: { lay: { cells: ["A3", "A2", "B2", "B1"] } } },
        ],
      });
      // Turned about B1, it would reach off the sheet; turned over, it is no shape the scene has.
      expect(relay(scene, state, laid, 4, figureKey(laid, 4, "r") as Placing)).toEqual({
        reason: "no-cell",
      });
      const flip = figureKey(laid, 5, keyLetter("а", "KeyF")) as Placing;
      expect([flip(0, 0), flip(1, 0), flip(1, 1), flip(2, 1)]).toEqual([
        [0, 1],
        [1, 1],
        [1, 0],
        [2, 0],
      ]);
      expect(relay(scene, state, laid, 5, flip)).toEqual({ reason: "not-a-shape" });
    });

    test("of a set, turned over into another figure's shape, is refused", () => {
      // An L of four and its mirror, two figures of a set that is never turned over.
      const inSet = cells.read({
        sheet: { rows: 3, cols: 3 },
        operations: {
          polyomino: {
            set: [
              { id: "a", cells: ["A1", "B1", "C1", "C2"] },
              { id: "b", cells: ["A2", "B2", "C2", "C1"] },
            ],
            flip: false,
          },
        },
      });
      if (!inSet.ok) throw new Error(JSON.stringify(inSet.errors));
      const one: State = { marks: {}, polyomino: [["A1", "B1", "C1", "C2"]] };
      const shownOne = picture(inSet.scene, one);
      const over = figureKey(shownOne, 0, "f") as Placing;
      expect(relay(inSet.scene, one, shownOne, 0, over)).toEqual({ reason: "not-a-shape" });
      expect(relay(inSet.scene, one, shownOne, 0, carried(shownOne, 0, 1))).toEqual({
        moves: [
          { polyomino: { lift: { cell: "A1" } } },
          { polyomino: { lay: { cells: ["A2", "B2", "C2", "C3"] } } },
        ],
      });
    });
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
});
