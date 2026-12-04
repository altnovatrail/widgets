// The figures, in Node: a figure's card outlined as one piece, a hole in it the other way round,
// laid over its cells, carried with its shadow or being drawn dashed; and on the canvas a figure
// drawn by a drag or by taps and keys, and one laid carried to another cell or off the sheet.

import { describe, expect, test } from "vitest";
import type { State } from "../../kinds/cells/sheet.ts";
import { picture } from "./picture.ts";
import {
  box,
  laid,
  lineNamed,
  middle,
  origin,
  read,
  SCREEN,
  tableCamera,
} from "./table.fixture.ts";
import type { Vec3 } from "./table.ts";
import { FIGURE_INSET, figureLoops, joined } from "./tableFigures.ts";
import type { Item } from "./tableItems.ts";
import { type TableCell, type TableFlap, type TableSheet, tableList } from "./tableList.ts";
import { TablePlay } from "./tablePlay.ts";

describe("a figure's card", () => {
  test("outlines a figure as one card kept in from its outer sides, a hole in it the other way round", () => {
    const area = (loop: readonly Vec3[]) =>
      loop.reduce((sum, [x, y], n) => {
        const [u, v] = loop[(n + 1) % loop.length] as Vec3;
        return sum + (x * v - u * y) / 2;
      }, 0);
    const i = FIGURE_INSET;
    // A domino A1, A2 of 2 by 2: one loop of four corners, from x -1 to 1 and y 0 to 1.
    const [domino, ...none] = figureLoops(2, 2, [0, 1], i);
    expect(none).toEqual([]);
    expect(domino).toHaveLength(4);
    expect(Math.min(...(domino as Vec3[]).map((p) => p[0]))).toBeCloseTo(-1 + i, 9);
    expect(Math.max(...(domino as Vec3[]).map((p) => p[1]))).toBeCloseTo(1 - i, 9);
    expect(Math.abs(area(domino as Vec3[]))).toBeCloseTo((2 - 2 * i) * (1 - 2 * i), 9);
    // An L of three: six corners, the inner one moved in too, so the notch stays square.
    const [l] = figureLoops(2, 2, [0, 2, 3], i);
    expect(l).toHaveLength(6);
    expect(Math.abs(area(l as Vec3[]))).toBeCloseTo((1 - 2 * i) * (3 - 2 * i), 9);
    // A ring of eight round a hole: two loops the other way round each other, joined into one fill
    // that comes back to the first loop's start.
    const ring = figureLoops(3, 3, [0, 1, 2, 3, 5, 6, 7, 8], i);
    expect(ring).toHaveLength(2);
    expect(Math.sign(area(ring[0] as Vec3[]))).toBe(-Math.sign(area(ring[1] as Vec3[])));
    const fill = joined(ring);
    expect(fill).toHaveLength(4 + 1 + 4 + 2);
    expect(fill[fill.length - 1]).toEqual(ring[0]?.[0]);
    expect(joined([])).toEqual([]);
    // Two cells that meet only at a corner: a loop round each.
    expect(figureLoops(2, 2, [0, 3], i).map((loop) => loop.length)).toEqual([4, 4]);
    // A figure along a straight run from its first corner: no corner where it runs straight.
    expect(figureLoops(1, 3, [0, 1, 2], 0)).toEqual([
      [
        [-1.5, 0.5, 0],
        [1.5, 0.5, 0],
        [1.5, -0.5, 0],
        [-1.5, -0.5, 0],
      ],
    ]);
  });

  test("lays a figure's card over its cells, one carried farther with its shadow blurred, one being drawn dashed", () => {
    const camera = tableCamera(2, 2, 640, 400);
    const cells: TableCell[] = Array.from({ length: 4 }, () => ({ hole: false, ink: 0 }));
    const sheet = { rows: 2, cols: 2, cells, lines: [], on: new Set<string>() };
    const items = (figures: TableSheet["figures"], flap?: TableFlap) =>
      tableList({ ...sheet, ...(figures === undefined ? {} : { figures }) }, flap, camera, 1);
    const card = items([{ cells: [0, 1], look: "laid" }]);
    const tokens = card.slice(-3).map((item) => (item as { tone: { token: string } }).tone.token);
    expect(tokens).toEqual(["table-shadow", "figure-edge", "figure"]);
    expect(
      card.some(
        (item) => item.kind === "fill" && item.blur !== undefined && item.tone.token === "figure",
      ),
    ).toBe(false);
    const carried = items([{ cells: [0, 1], look: "carried", by: [0, -1, 0] }]);
    const shadow = carried.find(
      (item) =>
        item.kind === "fill" && item.tone.token === "table-shadow" && item.blur !== undefined,
    );
    expect(shadow).toBeDefined();
    // Carried a cell toward the near edge, its card lies lower on the canvas.
    const low = (list: Item[]) =>
      Math.max(
        ...list.flatMap((item) =>
          item.kind === "fill" && item.tone.token === "figure" ? item.points.map((p) => p[1]) : [],
        ),
      );
    expect(low(carried)).toBeGreaterThan(low(card));
    const hand = items([{ cells: [0, 2], look: "hand" }]);
    expect(
      hand.filter(
        (item) => item.kind === "stroke" && item.dash !== undefined && item.tone.token === "amber",
      ),
    ).toHaveLength(1);
    // A card on a cell a turning flap lifts is left out.
    const v1 = lineNamed(2, 2, "v1");
    const flap: TableFlap = { line: v1, side: "a", phi: 1, cells: [0, 2], paint: new Map() };
    expect(
      items([{ cells: [0, 1], look: "laid" }], flap).some(
        (item) => item.kind === "fill" && item.tone.token === "figure",
      ),
    ).toBe(false);
  });
});

describe("figures on the canvas", () => {
  test("by a drag where the scene lays figures: a figure on every cell it passed, each once", () => {
    const play = laid(
      read({ sheet: { rows: 2, cols: 3 }, operations: { polyomino: { cells: 3 } } }),
    );
    const parts = play.parts("en", origin);
    const [a1, a2, a3, b2] = [
      box(parts, "A1"),
      box(parts, "A2"),
      box(parts, "A3"),
      box(parts, "B2"),
    ];
    play.down(middle(a1), 0);
    play.move(middle(a2), 20);
    play.move(middle(a3), 30);
    play.move(middle(a2), 40);
    play.move(middle(b2), 50);
    expect(play.up(60)).toEqual({ kind: "lay", cells: [0, 1, 2, 4] });
    // A quick drag that skips a cell between two moves passes it still.
    play.down(middle(a1), 70);
    play.move(middle(a3), 80);
    expect(play.up(90)).toEqual({ kind: "lay", cells: [0, 1, 2] });
    // Past a cell's middle into the next one's edge and back: the next cell is not passed.
    play.down(middle(a1), 91);
    play.move([middle(a2)[0] + a2.width * 0.45, middle(a2)[1]], 92);
    play.move(middle(a2), 93);
    expect(play.up(94)).toEqual({ kind: "lay", cells: [0, 1] });
    // A drag that never leaves its cell lays nothing; a tap is a tap on its cell.
    play.down(middle(a1), 100);
    play.move([middle(a1)[0] + 1, middle(a1)[1]], 110);
    expect(play.up(120)).toEqual({ kind: "cell", index: 0 });
  });

  test("where the scene lays figures and folds, a drag draws a figure and lifts no flap", () => {
    const scene = read({
      sheet: { rows: 2, cols: 3 },
      operations: { fold: { color: "red" }, polyomino: { shapes: [["A1", "A2"]] } },
    });
    const play = laid(scene);
    const parts = play.parts("en", origin);
    play.down(middle(box(parts, "A1")), 0);
    play.move(middle(box(parts, "A2")), 20);
    // The figure being drawn is half through, and no flap turns.
    const items = play.draw(30, [], false).items;
    expect(
      items.some((i) => i.kind === "fill" && i.tone.token === "figure" && i.alpha === 0.5),
    ).toBe(true);
    expect(items.some((i) => i.kind === "fill" && i.tone.token === "paper-back")).toBe(false);
    expect(play.up(40)).toEqual({ kind: "lay", cells: [0, 1] });
    // The tab still folds.
    expect(play.down(middle(box(parts, "v1")), 50)).toMatchObject({ kind: "fold" });
  });

  test("a figure laid: a drag carries it, let go on a cell or off the sheet, back on its cell nothing", () => {
    const scene = read({
      sheet: { rows: 2, cols: 3 },
      operations: { polyomino: { shapes: [["A1", "A2"]] } },
    });
    const state: State = { marks: {}, polyomino: [["A1", "A2"]] };
    const play = new TablePlay(picture(scene, state));
    play.resize(SCREEN);
    play.draw(0, [], false);
    const parts = play.parts("en", origin);
    const [a2, b3] = [box(parts, "A2"), box(parts, "B3")];
    play.down(middle(a2), 0);
    play.move(middle(b3), 20);
    // Carried, it lies where the finger has it, its shadow blurred, and nowhere else.
    const items = play.draw(30, [], false).items;
    const blurred = items.filter((i) => i.kind === "fill" && i.blur !== undefined);
    expect(blurred.map((i) => (i as { tone: { token: string } }).tone.token)).toContain(
      "table-shadow",
    );
    expect(items.filter((i) => i.kind === "fill" && i.tone.token === "figure-edge")).toHaveLength(
      1,
    );
    expect(play.up(40)).toEqual({ kind: "carry", from: 1, to: 5 });
    play.down(middle(a2), 50);
    play.move([a2.x, a2.y - a2.height * 6], 60);
    expect(play.up(70)).toEqual({ kind: "carry", from: 1 });
    play.down(middle(a2), 80);
    play.move(middle(b3), 90);
    play.move(middle(a2), 100);
    expect(play.up(110)).toBeUndefined();
    // A tap on it is a tap: the rules lift it.
    play.down(middle(a2), 120);
    expect(play.up(130)).toEqual({ kind: "cell", index: 1 });
    expect(play.tapCell(1).move).toEqual({ polyomino: { lift: { cell: "A2" } } });
  });

  test("a figure drawn by taps: each free cell tapped joins it, any change of the state lets it go", () => {
    const scene = read({
      sheet: { rows: 2, cols: 3 },
      operations: { polyomino: { shapes: [["A1", "A2"]] } },
    });
    const play = laid(scene);
    expect(play.tapCell(0)).toEqual({ began: true });
    expect(play.tapCell(1)).toEqual({});
    expect(play.hand).toEqual([0, 1]);
    const items = play.draw(10, [], false).items;
    expect(items.some((i) => i.kind === "stroke" && i.tone.token === "amber")).toBe(true);
    expect(play.tapCell(1)).toEqual({ move: { polyomino: { lay: { cells: ["A1", "A2"] } } } });
    // The refusal, or the state the lay leads to, lets the hand go.
    play.show(play.picture, undefined, false, 20);
    expect(play.hand).toEqual([]);
    play.tapCell(4);
    expect(play.dropHand()).toBe(true);
    expect(play.dropHand()).toBe(false);
    play.tapCell(4);
    play.restart(play.picture);
    expect(play.hand).toEqual([]);
  });

  test("a figure drawn by Shift and Enter beside paint, which a tap on a free cell lays", () => {
    const play = laid(
      read({
        sheet: { rows: 2, cols: 3 },
        operations: {
          paint: { color: "red" },
          step: { cell: "B3" },
          polyomino: { shapes: [["A1", "A2"]] },
        },
      }),
    );
    // The piece chosen is let go by the key, as by a tap that moves it.
    play.tapCell(5);
    expect(play.selected).toBe("step");
    expect(play.figureCell(0)).toEqual({ began: true });
    expect(play.selected).toBeUndefined();
    expect(play.figureCell(1)).toEqual({});
    expect(play.hand).toEqual([0, 1]);
    // Enter on a cell of the figure drawn lays it too, before the paint it would make.
    expect(play.tapCell(1)).toEqual({ move: { polyomino: { lay: { cells: ["A1", "A2"] } } } });
    expect(play.figureCell(0)).toEqual({ move: { polyomino: { lay: { cells: ["A1", "A2"] } } } });
    expect(
      laid(
        read({ sheet: { rows: 1, cols: 2 }, operations: { paint: { color: "red" } } }),
      ).figureCell(0),
    ).toBeUndefined();
  });
});
