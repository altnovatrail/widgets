// The rectangle on the canvas, in Node: the one drawn a band along the grid's lines round its cells
// and the one being drawn a dashed outline; drawn by a drag from a corner to the other with its
// outline live, by a tap on each corner, by Enter or by Shift and Enter beside paint, the keys'
// cursor drawing it on; its cells' labels and refusals; and what the bar says on a rectangle drawn
// that does not meet the goal, where the solver tries no move.
import { describe, expect, test } from "vitest";
import { cells } from "../../kinds/cells/index.ts";
import type { Move } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { answersAt, sceneGraph } from "../../shell/lesson.ts";
import type { Answers } from "../../shell/widget.ts";
import { cornersByTaps, cornerTap, rectangleMove, tap } from "./gesture.ts";
import { type Place, picture } from "./picture.ts";
import { cellsBarLines, moveParts } from "./showing.ts";
import { box, laid, middle, origin, played, read } from "./table.fixture.ts";
import { leastSide, PRESETS } from "./table.ts";
import { firstPosition, RATIO, TARGET } from "./tableEye.ts";
import type { Item } from "./tableItems.ts";
import { rectanglesOf, redraws, spanned } from "./tableRectangle.ts";
import { placeLabel, refusal, text } from "./text.ts";

const task = {
  sheet: { rows: 6, cols: 6 },
  operations: { rectangle: {} },
  goal: { rectangle_area_perimeter: { square: false } },
};
const sheet = read(task);
const beside = read({
  sheet: { rows: 2, cols: 3, holes: ["B2"] },
  operations: { paint: { color: "red" }, rectangle: {} },
});

const bands = (items: readonly Item[]) =>
  items.filter((i) => i.kind === "fill" && i.tone.token === "piece");
const dashed = (items: readonly Item[]) =>
  items.filter((i) => i.kind === "stroke" && i.tone.token === "amber");

describe("the rectangle on the canvas", () => {
  test("lays the rectangle drawn as a band round its cells, and the one being drawn dashed over it", () => {
    const state = played(sheet, cells.start(sheet), { rectangle: { from: "C6", to: "A1" } });
    const shown = picture(sheet, state);
    expect(shown.rectangle).toEqual({ r0: 0, r1: 2, c0: 0, c1: 5 });
    expect(shown.places.filter((p) => p.framed)).toHaveLength(18);
    expect(placeLabel(shown.places[0] as Place, shown, "en")).toBe("A1, in the rectangle");
    expect(placeLabel(shown.places[0] as Place, shown, "ru")).toBe("A1, в прямоугольнике");
    expect(placeLabel(shown.places[18] as Place, shown, "en")).toBe("D1");
    const play = laid(sheet);
    play.show(shown, { rectangle: { from: "C6", to: "A1" } }, false, 0);
    // The outline round, then back the other way inside, so that its cells stay bare.
    const [band] = bands(play.draw(10, [], false).items);
    expect(band?.kind === "fill" ? band.points : []).toHaveLength(11);
    expect(dashed(play.draw(20, [], false).items)).toHaveLength(0);
    play.tapCell(35);
    play.cursor = 28;
    const items = play.draw(30, [], false).items;
    expect(bands(items)).toHaveLength(1);
    expect(dashed(items)).toHaveLength(1);
    expect(rectanglesOf(shown.rectangle, spanned(6, 35, 28))).toEqual([
      { r0: 0, r1: 2, c0: 0, c1: 5, look: "laid" },
      { r0: 4, r1: 5, c0: 4, c1: 5, look: "hand" },
    ]);
    // A state the rules never draw, corners out of order, shows none.
    expect(picture(sheet, { marks: {}, rectangle: { from: "C6", to: "A1" } }).rectangle).toBe(
      undefined,
    );
  });

  test("a drag from a cell draws it to the cell it is let go on, live, back on its cell one cell, off the sheet none", () => {
    const play = laid(sheet, "above");
    const parts = play.parts("en", origin);
    const at = (id: string) => middle(box(parts, id));
    play.down(at("F6"), 0);
    expect(play.move(at("D3"), 10)).toBe(true);
    expect(dashed(play.draw(15, [], false).items)).toHaveLength(1);
    expect(play.up(20)).toEqual({ kind: "rectangle", from: 35, to: 20 });
    expect(rectangleMove(play.picture, 35, 20)).toEqual({ rectangle: { from: "F6", to: "D3" } });
    play.down(at("B2"), 30);
    play.move(at("B4"), 40);
    play.move(at("B2"), 50);
    expect(play.up(60)).toEqual({ kind: "rectangle", from: 7, to: 7 });
    const [x, y] = at("A1");
    play.down(at("A1"), 70);
    play.move([x - 400, y - 400], 80);
    expect(dashed(play.draw(85, [], false).items)).toHaveLength(0);
    expect(play.up(90)).toBeUndefined();
    // A press that never went far is a tap: the first corner; so is one that wavered on its cell.
    play.down(at("A1"), 100);
    expect(play.up(110)).toEqual({ kind: "cell", index: 0 });
    const a1 = box(parts, "A1");
    play.down([a1.x + 2, a1.y + 2], 120);
    expect(play.move([a1.x + a1.width - 2, a1.y + a1.height - 2], 130)).toBe(true);
    expect(play.up(140)).toEqual({ kind: "cell", index: 0 });
  });

  test("beside cuts, a drag draws it and a tap near a side still cuts", () => {
    const cut = read({ sheet: { rows: 3, cols: 3 }, operations: { cut: {}, rectangle: {} } });
    const play = laid(cut, "above");
    const at = (id: string) => middle(box(play.parts("en", origin), id));
    play.down(at("B2"), 0);
    play.move(at("B3"), 10);
    expect(play.up(20)).toEqual({ kind: "rectangle", from: 4, to: 5 });
    const shown = picture(cut, cells.start(cut));
    expect(tap(shown, undefined, 4, undefined, "right")).toEqual({
      move: { cut: { side: "v2:B" } },
    });
    expect(tap(shown, undefined, 4)).toEqual({ corner: 4 });
  });

  test("a tap on each corner draws it, the keys' cursor drawing it on live; a change or Escape lets the corner go", () => {
    expect(cornersByTaps(picture(sheet, cells.start(sheet)))).toBe(true);
    const play = laid(sheet);
    expect(play.tapCell(14)).toEqual({ cornered: true });
    expect(play.corner).toBe(14);
    expect(play.tapCell(0)).toEqual({ move: { rectangle: { from: "C3", to: "A1" } } });
    // The rules' state, or their refusal, lets the corner go.
    play.show(play.picture, undefined, false, 10);
    expect(play.corner).toBeUndefined();
    play.tapCell(14);
    expect(play.dropHand()).toBe(true);
    expect(play.dropHand()).toBe(false);
    play.tapCell(14);
    play.restart(play.picture);
    expect(play.corner).toBeUndefined();
    // A hole is no corner.
    const holed = picture(read({ ...task, sheet: { rows: 6, cols: 6, holes: ["A1"] } }), {
      marks: {},
      rectangle: null,
    });
    expect(tap(holed, undefined, 0)).toEqual({});
  });

  test("beside paint, a tap paints and Shift and Enter take the corners, which a tap then ends too", () => {
    const shown = picture(beside, cells.start(beside));
    expect(cornersByTaps(shown)).toBe(false);
    const play = laid(beside);
    expect(play.tapCell(0)).toEqual({ move: { paint: { cell: "A1" } } });
    expect(play.rectangleCell(4)).toEqual({});
    expect(play.rectangleCell(0)).toEqual({ cornered: true });
    expect(play.tapCell(2)).toEqual({ move: { rectangle: { from: "A1", to: "A3" } } });
    play.rectangleCell(2);
    expect(play.rectangleCell(5)).toEqual({ move: { rectangle: { from: "A3", to: "B3" } } });
    const painted = read({ sheet: { rows: 1, cols: 2 }, operations: { paint: { color: "red" } } });
    expect(cornerTap(picture(painted, cells.start(painted)), 0)).toBeUndefined();
    expect(laid(painted).rectangleCell(0)).toBeUndefined();
  });

  test("says a rectangle over a hole in its own words, and marks both corners of its move", () => {
    expect(refusal("hole", "en", "rectangle")).toBe("A rectangle cannot go over a hole.");
    expect(refusal("hole", "ru", "rectangle")).toBe(
      "Прямоугольник не может проходить через дырку.",
    );
    expect(refusal("hole", "en", "paint")).toBe("Nothing lies on a hole.");
    expect(refusal("no-rectangle", "en", "rectangle")).toBe("The rectangle is not on the sheet.");
    const shown = picture(sheet, cells.start(sheet));
    expect(moveParts(shown, { rectangle: { from: "A1", to: "C6" } })).toEqual(["A1", "C6"]);
    expect(moveParts(shown, { rectangle: { from: "B2", to: "B2" } })).toEqual(["B2"]);
  });

  test("lays the task's cells at a pointer's target on a phone and on the page, from where the eye first stands", () => {
    for (const width of [390, 640]) {
      const place = firstPosition(6, 6, width);
      expect(place, `${width}`).toBe(width === 390 ? "above" : "table");
      expect(
        leastSide(6, 6, PRESETS[place], width, width / RATIO),
        `${width}`,
      ).toBeGreaterThanOrEqual(TARGET);
    }
  });
});

describe("the bar on a rectangle drawn that does not meet the goal", () => {
  const graph = sceneGraph(cells, task, "0");
  if (graph === undefined) throw new Error("the task's scene has no graph");
  const trap = played(sheet, cells.start(sheet), { rectangle: { from: "A1", to: "D4" } });
  const met = played(sheet, cells.start(sheet), { rectangle: { from: "A1", to: "C6" } });
  const at = (state: State) => answersAt(graph, state) as Answers<State, Move>;
  const en = text("en");
  const lines = (
    state: State,
    shows: readonly ("distance" | "best_path" | "outcomes" | "graph")[],
  ) => cellsBarLines(en, undefined, { answers: at(state), shows: new Set(shows) }, () => 1, state);

  test("says to draw it again where the solver gives it no distance, in either language", () => {
    expect(at(trap).distance).toBeNull();
    expect(redraws(at(trap), trap)).toBe(true);
    expect(lines(trap, ["distance"])).toEqual([en.redraw]);
    expect(lines(trap, ["best_path"])).toEqual([en.redraw]);
    expect(lines(trap, ["outcomes", "graph"])).toEqual([
      en.redraw,
      expect.stringMatching(/^States/),
    ]);
    expect(lines(trap, ["graph"])).toEqual([expect.stringMatching(/^States/)]);
    expect(text("ru").redraw).toBe("Этот прямоугольник не подходит: нарисуй его заново.");
    // The step of a lesson says it too.
    const solver = { ...at(trap), shows: ["distance" as const] };
    expect(cellsBarLines(en, solver, undefined, () => 1, trap)).toEqual([en.redraw]);
  });

  test("says nothing of drawing again where the state with no rectangle cannot reach the goal either", () => {
    const drawn = { from: "A1", to: "A1" };
    const lost = { marks: { A3: { color: "red" } }, rectangle: drawn };
    const answers: Answers<State, Move> = {
      ...at(trap),
      layers: [
        [{ state: { marks: {}, rectangle: null }, distance: 1 }],
        [
          { state: { marks: {}, rectangle: drawn }, distance: null },
          { state: { marks: { A3: { color: "red" } }, rectangle: null }, distance: null },
        ],
        [{ state: lost, distance: null }],
      ],
    };
    expect(redraws(answers, { marks: {}, rectangle: drawn })).toBe(true);
    expect(redraws(answers, lost)).toBe(false);
    expect(redraws(answers, { marks: { B1: { color: "red" } }, rectangle: drawn })).toBe(false);
  });

  test("says what every kind's bar says elsewhere", () => {
    expect(lines(met, ["distance"])).toEqual([en.distance(0)]);
    expect(lines(cells.start(sheet), ["distance"])).toEqual([en.distance(1)]);
    expect(cellsBarLines(en, undefined, undefined, () => 1, trap)).toEqual([]);
    // Where no rectangle on the sheet meets the goal, the goal is out of reach.
    const none = { ...task, sheet: { rows: 4, cols: 4 } };
    const small = sceneGraph(cells, none, "0");
    const scene = read(none);
    const drawn = played(scene, cells.start(scene), { rectangle: { from: "A1", to: "B2" } });
    const answers = answersAt(small as NonNullable<typeof small>, drawn) as Answers<State, Move>;
    expect(redraws(answers, drawn)).toBe(false);
    expect(
      cellsBarLines(en, undefined, { answers, shows: new Set(["distance"]) }, () => 1, drawn),
    ).toEqual([en.unreachable]);
  });
});
