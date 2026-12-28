import { describe, expect, test } from "vitest";
import type { Box, Point } from "../frame.ts";
import { bounds } from "../line/shapes.ts";
import {
  BAND,
  boxLayout,
  inFigure,
  type Layout,
  layout,
  panelLayout,
  SIZES,
  TARGET,
} from "./layout.ts";
import { markShape } from "./marks.ts";
import { targetsOf } from "./shown.ts";
import { targetLayout } from "./targetLayout.ts";
import { named, overlap, PANEL, sceneOf, vectors, WIDTHS, within } from "./vectors.fixture.ts";

const place = (l: Layout, id: string) => {
  const laid = l.places.find((p) => p.id === id);
  if (laid === undefined) throw new Error(`no place ${id}`);
  return laid;
};

const right = (b: Box): number => b.x + b.width;
const bottom = (b: Box): number => b.y + b.height;

/** Whether a point lies within a convex polygon, its edges too. */
function inPolygon(p: Point, polygon: readonly Point[]): boolean {
  const sides = polygon.map((a, i) => {
    const b = polygon[(i + 1) % polygon.length] as Point;
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
  });
  return sides.every((s) => s >= -1e-9) || sides.every((s) => s <= 1e-9);
}

describe("the brief's sizes", () => {
  test("the key's wall on a phone's panel: bricks 64 by 36, each half over the two under it, the bottom row 192", () => {
    const l = layout(named("sums-key"), PANEL);
    expect(l.device).toBe("phone");
    expect(l.form).toBe("wall");
    for (const p of l.places) expect([p.box.width, p.box.height]).toEqual([64, 36]);
    const [a, b, c] = ["brick-1-1", "brick-1-2", "brick-1-3"].map((id) => place(l, id).box);
    expect(right(a as Box)).toBe((b as Box).x);
    expect(right(c as Box) - (a as Box).x).toBe(192);
    // The middle row's left brick stands half over the two under it, the top over the middle row.
    expect(place(l, "brick-2-1").at.x).toBe(right(a as Box));
    expect(place(l, "brick-3-1").at.x).toBe(right(place(l, "brick-2-1").box));
    expect(bottom(place(l, "brick-2-1").box)).toBe((a as Box).y);
    // Centred on the panel.
    expect((a as Box).x).toBe((PANEL - 192) / 2);
  });

  test("on an iPad: bricks 96 by 52", () => {
    const l = layout(named("sums-key"), 640);
    expect(l.device).toBe("ipad");
    for (const p of l.places) expect([p.box.width, p.box.height]).toEqual([96, 52]);
  });

  test("a triangle of six circles of 40, 220 wide and 190 high, clockwise from the top corner", () => {
    const l = layout(named("sums-fork"), PANEL);
    expect(l.form).toBe("triangle");
    const round = {
      x: Math.min(...l.places.map((p) => p.box.x)),
      y: Math.min(...l.places.map((p) => p.box.y)),
    };
    const across = Math.max(...l.places.map((p) => right(p.box))) - round.x;
    const down = Math.max(...l.places.map((p) => bottom(p.box))) - round.y;
    expect([across, down]).toEqual([220, 190]);
    for (const p of l.places) expect([p.box.width, p.box.height]).toEqual([40, 40]);
    const at = (n: number) => place(l, `slot-${n}`).at;
    // The top corner, then the right side down to the bottom right corner, along the bottom, and up the left.
    expect(at(1).y).toBeLessThan(at(2).y);
    expect(at(3).x).toBeGreaterThan(at(4).x);
    expect(at(4).x).toBeGreaterThan(at(5).x);
    expect(at(6).x).toBeLessThan(at(1).x);
    expect(at(2)).toEqual({ x: (at(1).x + at(3).x) / 2, y: (at(1).y + at(3).y) / 2 });
  });

  test("on an iPad circles of 60", () => {
    const l = layout(named("sums-fork"), 640);
    for (const p of l.places) expect(p.box.width).toBe(60);
  });

  test("a cross of five circles in cells of 44: top, left, middle, right, bottom", () => {
    const l = layout(named("number-puzzles-cross-of-ten"), PANEL);
    expect(l.form).toBe("cross");
    const at = (n: number) => place(l, `slot-${n}`).at;
    expect(at(3).x - at(2).x).toBe(44);
    expect(at(4).x - at(3).x).toBe(44);
    expect(at(3).y - at(1).y).toBe(44);
    expect(at(5).y - at(3).y).toBe(44);
    expect(at(1).x).toBe(at(3).x);
    expect(at(2).y).toBe(at(3).y);
    for (const p of l.places) expect(p.box.width).toBe(SIZES.phone.circle);
  });
});

describe("the larger figures and the grid", () => {
  test("a triangle of four on a side: its circles even along each side, in the triangle's box", () => {
    const l = layout(named("sums-triangle-four"), PANEL);
    expect(l.form).toBe("triangle");
    const at = (n: number) => place(l, `slot-${n}`).at;
    const left = Math.min(...l.places.map((p) => p.box.x));
    expect(Math.max(...l.places.map((p) => right(p.box))) - left).toBe(SIZES.phone.triangle.width);
    // The bottom from the right corner to the left, in three equal steps.
    expect(at(4).x - at(5).x).toBeCloseTo(at(5).x - at(6).x, 9);
    expect(at(6).x - at(7).x).toBeCloseTo(at(5).x - at(6).x, 9);
    expect([at(5).y, at(6).y]).toEqual([at(4).y, at(7).y]);
    expect(at(1).y).toBeLessThan(at(2).y);
    expect(at(8).x).toBeLessThan(at(9).x);
  });

  test("a cross of arms of two in cells of 44, row by row from the top", () => {
    const l = layout(named("sums-cross-two"), PANEL);
    expect(l.form).toBe("cross");
    const at = (n: number) => place(l, `slot-${n}`).at;
    for (const n of [1, 2, 5, 8, 9]) expect(at(n).x).toBe(at(5).x);
    for (const n of [3, 4, 6, 7]) expect(at(n).y).toBe(at(5).y);
    expect([at(5).y - at(1).y, at(9).y - at(5).y, at(7).x - at(3).x]).toEqual([88, 88, 176]);
    // The row's tag past its right end, the column's under its foot.
    const tag = (id: string) => l.tags.find((t) => t.id === id)?.box as Box;
    expect(tag("sum-row").x).toBeGreaterThan(right(place(l, "slot-7").box));
    expect(tag("sum-column").y).toBeGreaterThan(bottom(place(l, "slot-9").box));
  });

  test("a grid's boxes square in cells of 50, 80 on an iPad, its tags at each line's end, a diagonal's at a corner", () => {
    for (const [width, device] of [
      [PANEL, "phone"],
      [640, "ipad"],
    ] as const) {
      const l = layout(named("sums-grid-diagonals"), width);
      const s = SIZES[device];
      expect(l.form).toBe("grid");
      for (const p of l.places) expect([p.box.width, p.box.height]).toEqual([s.circle, s.circle]);
      const at = (n: number) => place(l, `slot-${n}`).at;
      expect(at(2).x - at(1).x).toBeCloseTo(s.grid, 9);
      expect(at(4).y - at(1).y).toBeCloseTo(s.grid, 9);
      const tag = (id: string) => l.tags.find((t) => t.id === `sum-${id}`)?.box as Box;
      const last = (n: number) => place(l, `slot-${n}`).box;
      expect(tag("row-2").x).toBeGreaterThan(right(last(6)));
      expect(tag("row-2").y + tag("row-2").height / 2).toBe(at(6).y);
      expect(tag("column-1").y).toBeGreaterThan(bottom(last(7)));
      expect(tag("column-1").x + tag("column-1").width / 2).toBe(at(7).x);
      // The diagonal from the top left ends past the bottom right box, the other past the bottom left.
      expect(tag("diagonal-1")).toMatchObject({ x: tag("row-3").x, y: tag("column-3").y });
      expect(tag("diagonal-2").y).toBe(tag("column-1").y);
      expect(right(tag("diagonal-2"))).toBeLessThan(last(7).x);
      // Its hairline runs on to the tag.
      const middle = right(tag("diagonal-2")) - tag("diagonal-2").width / 2;
      const end = Math.round(middle * 100) / 100;
      const hairs = l.figures.flatMap((f) => (f.el === "path" ? [f.d] : []));
      expect(hairs.some((d) => d.includes(`L${end} `))).toBe(true);
    }
  });

  test("the farthest mark round a grid's row or column keeps off the next one's numbers", () => {
    for (const width of [PANEL, 640]) {
      const l = layout(named("sums-grid"), width);
      const half = l.type / 2;
      for (const line of l.lines) {
        const shape = markShape(
          { id: line.id, kind: "hint" },
          { ...line, outline: [line.outline] },
          l,
        );
        if (!("polygon" in shape)) throw new Error(`${line.id} is no band`);
        const ys = shape.polygon.map((p) => p.y);
        const xs = shape.polygon.map((p) => p.x);
        // Every place off the line has its number clear of the mark's band.
        for (const p of l.places.filter((q) => !inPolygon(q.at, line.outline))) {
          const clear = line.name.startsWith("row")
            ? p.at.y - half > Math.max(...ys) || p.at.y + half < Math.min(...ys)
            : p.at.x - half > Math.max(...xs) || p.at.x + half < Math.min(...xs);
          expect(clear, `${width} ${line.id} ${p.id}`).toBe(true);
        }
      }
    }
  });

  test("a line of a grid runs on over its own tag, a row and a column over no other's, so a tap on a total is its line's", () => {
    for (const name of ["number-puzzles-2-key", "sums-grid-diagonals"]) {
      for (const width of WIDTHS) {
        const l = layout(named(name), width);
        for (const tag of l.tags) {
          const { x, y, width: w, height: h } = tag.box;
          const corners = [
            { x, y },
            { x: x + w, y },
            { x: x + w, y: y + h },
            { x, y: y + h },
          ];
          for (const line of l.lines) {
            const held = corners.filter((p) => inPolygon(p, line.outline)).length;
            const own = line.name === tag.line;
            // A diagonal's band ends at its last box, its hairline alone running on.
            if (line.name.startsWith("diagonal")) {
              expect(held).toBe(0);
              continue;
            }
            expect(held, `${name} ${width} ${tag.id} ${line.id}`).toBe(own ? 4 : 0);
          }
        }
      }
    }
    // A cross's row ends at its last circle, its tag past the band.
    const cross = layout(named("sums-cross-two"), PANEL);
    const row = cross.lines.find((line) => line.id === "line-row")?.box as Box;
    expect(cross.tags.find((t) => t.id === "sum-row")?.box.x).toBeGreaterThan(right(row));
  });

  test("on a phone the cards beside a grid, two to a line, past a hairline down the panel; under it where the two do not fit, and on an iPad", () => {
    const key = named("number-puzzles-2-key");
    const l = layout(key, PANEL);
    const cells = l.cards.map((c) => c.cell);
    expect(cells).toHaveLength(8);
    expect(new Set(cells.map((c) => c.x)).size).toBe(2);
    for (const c of cells) {
      expect([c.width, c.height]).toEqual([42, 38]);
      expect(c.x).toBeGreaterThan(right(l.figure));
    }
    // The grid and its cards stand in the sheet's room under a statement, 230 px.
    expect(l.height).toBeLessThan(200);
    expect(
      l.figures.filter((f) => f.el === "rect" && f.look === "rule" && f.height > 100),
    ).toHaveLength(1);
    // A step that hides the box moves nothing.
    expect(layout(key, PANEL, ["box"]).places).toEqual(l.places);
    for (const [name, width] of [
      ["sums-grid-diagonals", PANEL],
      ["number-puzzles-2-key", 640],
      ["number-puzzles-2-key", 270],
    ] as const) {
      const under = layout(named(name), width);
      for (const c of under.cards) expect(c.cell.y).toBeGreaterThan(bottom(under.figure));
    }
  });

  test("a mark round a box of a grid on a phone stays off its line's sum, drawn further in than round a circle", () => {
    const l = layout(named("number-puzzles-2-key"), PANEL);
    const box = place(l, "slot-8").box;
    const outline = [
      { x: box.x, y: box.y },
      { x: right(box), y: box.y },
      { x: right(box), y: bottom(box) },
      { x: box.x, y: bottom(box) },
    ];
    const shape = markShape(
      { id: "slot-8", kind: "highlight" },
      { id: "slot-8", box, outline: [outline] },
      l,
    );
    if (!("polygon" in shape)) throw new Error("no square");
    const tag = l.tags.find((t) => t.id === "sum-column-2")?.box as Box;
    const text = tag.y + tag.height / 2 - SIZES.phone.tag.type / 2;
    expect(Math.max(...shape.polygon.map((p) => p.y))).toBeLessThan(text);
  });

  test("a wall of four rows on a phone's panel, its bottom row 256 wide", () => {
    const l = layout(named("sums-wall-four"), PANEL);
    const row = l.places.filter((p) => p.id.startsWith("brick-1-")).map((p) => p.box);
    expect(right(row[3] as Box) - (row[0] as Box).x).toBe(256);
    expect(place(l, "brick-4-1").at.x).toBe(PANEL / 2);
  });
});

describe("the lines and their tags", () => {
  test("each line of the triangle is a band along its three circles, holding each of their middles", () => {
    const l = layout(named("sums-fork"), PANEL);
    expect(l.lines.map((line) => line.id)).toEqual(["line-right", "line-bottom", "line-left"]);
    const circles: Record<string, number[]> = {
      "line-right": [1, 2, 3],
      "line-bottom": [3, 4, 5],
      "line-left": [5, 6, 1],
    };
    for (const line of l.lines) {
      expect(line.outline).toHaveLength(4);
      for (const n of circles[line.id] as number[]) {
        expect(inPolygon(place(l, `slot-${n}`).at, line.outline), `${line.id} ${n}`).toBe(true);
      }
      // A circle off the line lies outside its band.
      for (const p of l.places) {
        if ((circles[line.id] as number[]).includes(Number(p.id.slice(5)))) continue;
        expect(inPolygon(p.at, line.outline), `${line.id} ${p.id}`).toBe(false);
      }
      for (const p of line.outline) {
        expect(within({ x: p.x, y: p.y, width: 0, height: 0 }, line.box)).toBe(true);
      }
    }
    // The band is a circle's width and its reach on each side.
    const band = l.lines[1]?.outline as Point[];
    expect(
      Math.hypot(
        (band[0] as Point).x - (band[3] as Point).x,
        (band[0] as Point).y - (band[3] as Point).y,
      ),
    ).toBeCloseTo(40 + 2 * BAND);
  });

  test("a sum the statement gives has no tag; each line's own sum stands in its tag, beside its side and outside the figure", () => {
    expect(layout(named("sums-fork"), PANEL).tags).toEqual([]);
    const l = layout(named("number-puzzles-triangle-own-sums"), PANEL);
    expect(l.tags.map((t) => [t.id, t.sum])).toEqual([
      ["sum-right", 11],
      ["sum-bottom", 9],
      ["sum-left", 12],
    ]);
    const [r, b, left] = l.tags.map((t) => t.box) as [Box, Box, Box];
    expect(r.x).toBeGreaterThan(place(l, "slot-2").at.x);
    expect(b.y).toBeGreaterThan(bottom(place(l, "slot-4").box));
    expect(right(left)).toBeLessThan(place(l, "slot-6").at.x);
    for (const t of l.tags) {
      expect([t.box.width, t.box.height]).toEqual([32, 24]);
      for (const p of l.places) expect(overlap(t.box, p.box), `${t.id} ${p.id}`).toBe(false);
    }
  });

  test("a cross's tags stand past the row's right end and the column's bottom", () => {
    const l = layout(
      sceneOf({
        magic: { shape: "cross", slots: [1, null, 2, null, 3], sums: { row: 9, column: 6 } },
        box: [3, 4],
      }),
      PANEL,
    );
    const [row, column] = l.tags.map((t) => t.box) as [Box, Box];
    expect(row.x).toBeGreaterThan(right(place(l, "slot-4").box));
    expect(row.y + row.height / 2).toBe(place(l, "slot-4").at.y);
    expect(column.y).toBeGreaterThan(bottom(place(l, "slot-5").box));
    expect(column.x + column.width / 2).toBe(place(l, "slot-5").at.x);
  });
});

describe("the row of options", () => {
  test("nine cards on a phone's panel lie in two lines of five and four, cells 46 by 40, no caption", () => {
    const l = layout(named("sums-key"), PANEL);
    const box = l.box;
    if (box === null) throw new Error("no box");
    expect(box.box.y).toBe(box.rule.y + 8);
    const lines = new Map<number, Box[]>();
    for (const card of l.cards)
      lines.set(card.cell.y, [...(lines.get(card.cell.y) ?? []), card.cell]);
    expect([...lines.values()].map((line) => line.length)).toEqual([5, 4]);
    for (const card of l.cards) expect([card.cell.width, card.cell.height]).toEqual([46, 40]);
    // Each line centred: the shorter one half a cell in.
    const [first, second] = [...lines.values()] as [Box[], Box[]];
    expect((second[0] as Box).x - (first[0] as Box).x).toBe(23);
    expect(l.card).toBe(32);
    // The hairline lies under the figure, the box under it.
    expect(box.rule.y).toBeGreaterThan(l.figure.y + l.figure.height);
    expect(l.cards.map((c) => c.id)).toEqual([
      "box-2",
      "box-3",
      "box-4",
      "box-5",
      "box-6",
      "box-7",
      "box-9",
      "box-10",
      "box-12",
    ]);
  });

  test("on an iPad nine cards lie in one line, centred, cells 56 by 48", () => {
    const l = layout(named("sums-key"), 640);
    expect(l.box?.box.x).toBeCloseTo((640 - (l.box?.box.width ?? 0)) / 2, 9);
    expect(new Set(l.cards.map((c) => c.cell.y)).size).toBe(1);
    for (const card of l.cards) expect([card.cell.width, card.cell.height]).toEqual([56, 48]);
    expect(l.card).toBe(40);
  });

  test("lines stay balanced, the longer first, and a box that fits one line takes one", () => {
    const per = (count: number, width: number) => {
      const laid = boxLayout(count, width, 0, SIZES.phone);
      const lines = new Map<number, number>();
      for (const c of laid.cells) lines.set(c.y, (lines.get(c.y) ?? 0) + 1);
      return [...lines.values()];
    };
    expect(per(10, PANEL)).toEqual([5, 5]);
    expect(per(7, PANEL)).toEqual([4, 3]);
    expect(per(6, PANEL)).toEqual([6]);
    expect(per(3, PANEL)).toEqual([3]);
    expect(per(10, 150)).toEqual([3, 3, 2, 2]);
    expect(boxLayout(1, 10, 0, SIZES.phone).size).toBe(0);
    expect(per(10, 640)).toEqual([10]);
  });

  test("a wall with no box lays no hairline and no cards, the panel ending under the wall", () => {
    const l = layout(named("sums-look"), PANEL);
    expect(l.box).toBeNull();
    expect(l.cards).toEqual([]);
    expect(l.height).toBe(l.figure.y + l.figure.height + SIZES.phone.top);
    expect(targetsOf(l, named("sums-look"))).toEqual([]);
  });
});

describe("every vector of a wall or a magic figure", () => {
  test("the vectors hold every figure: walls of two to four rows, triangles, crosses, stars, grids, columns, products and numbers", {
    timeout: 60_000,
  }, () => {
    const forms = new Set(vectors.map((v) => layout(v.scene, PANEL).form));
    expect([...forms].sort((a, b) => Number(a > b) - Number(a < b))).toEqual([
      "column",
      "cross",
      "grid",
      "number",
      "product",
      "star",
      "triangle",
      "wall",
    ]);
    expect(vectors.every((v) => inFigure(v.scene))).toBe(true);
  });

  test.each(vectors.map((v) => [v.file, v] as const))("%s at every width", (_, v) => {
    const { scene } = v;
    for (const width of WIDTHS) {
      const l = layout(scene, width);
      const panel: Box = { x: 0, y: 0, width, height: l.height };
      const at = `${v.file} ${width}`;
      // Every part within the panel; no two places, tags or cells overlapping.
      const boxes: Box[] = [
        ...l.places.map((p) => p.box),
        ...l.tags.map((t) => t.box),
        ...l.lines.flatMap((line) => line.end ?? []),
        ...l.rows.map((row) => row.box),
        ...l.cards.map((c) => c.cell),
      ];
      for (const [i, a] of boxes.entries()) {
        expect(within(a, panel), at).toBe(true);
        for (const b of boxes.slice(i + 1)) expect(overlap(a, b), at).toBe(false);
      }
      for (const line of l.lines) expect(within(line.box, panel), at).toBe(true);
      if (l.box !== null) {
        expect(within(l.box.box, panel), at).toBe(true);
        // Under the figure, or, on a phone beside a figure it fits beside, at its right.
        const beside = l.box.box.x > right(l.figure);
        if ((l.form === "column" || scene.number?.given === true) && l.device === "phone") {
          expect(beside, at).toBe(true);
        }
        if (beside) {
          expect(["column", "grid", "number"], at).toContain(l.form);
          expect(l.device, at).toBe("phone");
          expect(l.box.rule.from, at).toBeGreaterThan(right(l.figure));
          expect(l.box.box.x, at).toBeGreaterThan(l.box.rule.to);
        } else expect(l.box.rule.y, at).toBeGreaterThan(l.figure.y + l.figure.height);
        for (const c of l.cards) expect(within(c.cell, l.box.box), at).toBe(true);
      }
      for (const f of l.figures) {
        const b = bounds(f);
        const box = { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
        expect(within(box, panel, 1), at).toBe(true);
      }
      // What a tap acts on: at least 24 on a side, within the panel, none overlapping.
      const targets = targetsOf(l, scene);
      expect(targets.length, at).toBe(
        scene.box === null
          ? 0
          : scene.places.filter((p) => typeof p.holds !== "number").length +
              (scene.product?.apart === true ? 1 : 0) +
              scene.box.length,
      );
      for (const [i, t] of targets.entries()) {
        expect(t.box.width, at).toBeGreaterThanOrEqual(TARGET);
        expect(t.box.height, at).toBeGreaterThanOrEqual(TARGET);
        expect(within(t.box, panel), at).toBe(true);
        for (const u of targets.slice(i + 1)) expect(overlap(t.box, u.box), at).toBe(false);
      }
    }
  });
});

describe("a scene this layout does not lay", () => {
  test("a target is laid by its own layout, which the panel's holds, with no part of a figure", () => {
    const darts = sceneOf({ targets: [{ id: "a", rings: [3, 1], hits: [1] }] });
    expect(inFigure(darts)).toBe(false);
    for (const width of WIDTHS) {
      const l = panelLayout(darts, width);
      const target = targetLayout(darts, width);
      expect(l).toMatchObject({ form: "target", width, places: [], cards: [], box: null });
      expect(l.figures).toEqual([]);
      expect(l.target).toEqual(target);
      expect(l.height).toBe(target.height);
      expect(l.device).toBe(target.device);
    }
    expect(panelLayout(named("sums-key"), PANEL)).toEqual(layout(named("sums-key"), PANEL));
    expect(layout(named("sums-key"), PANEL).target).toBeNull();
  });
});
