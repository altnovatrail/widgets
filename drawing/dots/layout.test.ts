// Where the panel of dots lays a drawing of lines: the key of the lesson and its flag at the
// brief's sizes on a phone's panel and at the test host's width; a sheet of squared paper as the
// same drawing; the row of options as line's and the room of the line of copies; the parts' IDs and labels;
// a piece as a target only where every piece holds a finger's square; a piece of more corners than
// a polygon may have; a drawing of one line, a panel too narrow, a scene of bands; and,
// on every scene vector of lines and paper, every part within the panel with an outline the
// protocol takes.
import { describe, expect, test } from "vitest";
import { inside } from "../../kinds/dots/pieces.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box, Point } from "../frame.ts";
import { CELL, LEAST_CELL } from "../line/box.ts";
import { BAND, layout, panelParts, SIZES, TARGET } from "./layout.ts";
import {
  expectOutlines,
  named,
  overlap,
  PANEL,
  sceneOf,
  vectors,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const looksOf = (l: { figures: readonly { look: string }[] }, look: string) =>
  l.figures.filter((f) => f.look === look);

/** The corners of a box drawn in by a hair, which lie inside a shape that holds the box. */
const cornersIn = (box: Box): Point[] =>
  [
    [0.01, 0.01],
    [box.width - 0.01, 0.01],
    [box.width - 0.01, box.height - 0.01],
    [0.01, box.height - 0.01],
  ].map(([dx, dy]) => ({ x: box.x + (dx as number), y: box.y + (dy as number) }));

/** A ring of teeth, one piece of 38 corners: 25 points along the top and 13 along the bottom. */
const teeth = () => {
  const top = Array.from({ length: 25 }, (_, i) => [`A${i}`, [i, i % 2 === 0 ? 0 : 3]] as const);
  const bottom = Array.from(
    { length: 13 },
    (_, j) => [`B${j}`, [24 - 2 * j, j % 2 === 0 ? 20 : 24]] as const,
  );
  const round = [...top, ...bottom].map(([name]) => name);
  return sceneOf({
    points: Object.fromEntries([...top, ...bottom]),
    lines: round.map((name, i) => [name, round[(i + 1) % round.length]]),
    operations: { pick: {} },
  });
};

describe("the key of the lesson", () => {
  const scene = named("dots-lesson-key");

  test("is laid on a phone's panel at the brief's sizes: the triangle 260 wide and 195 high", () => {
    const l = layout(scene, PANEL);
    expect(l.device).toBe("phone");
    expect(l.drawn).toEqual({ x: 19, y: SIZES.phone.top, width: 260, height: 195 });
    expect(l.points.map((p) => [p.name, Math.round(p.at.x), p.at.y])).toEqual([
      ["T", 149, 6],
      ["A", 19, 201],
      ["P", 106, 201],
      ["Q", 192, 201],
      ["B", 279, 201],
    ]);
    // The pieces from the left, each a triangle from its top, clockwise.
    expect(l.pieces.map((piece) => piece.number)).toEqual([1, 2, 3]);
    expect(l.pieces[0]?.shape.map((p) => [Math.round(p.x), p.y])).toEqual([
      [149, 6],
      [106, 201],
      [19, 201],
    ]);
    expect(l.pieces[0]?.box).toEqual({ x: 19, y: 6, width: 130, height: 195 });
  });

  test("holds a square of 44 by 44 in its least piece, as the brief measures it", () => {
    const l = layout(scene, PANEL);
    expect(Math.min(...l.pieces.map((piece) => piece.square.width))).toBeGreaterThanOrEqual(44);
    expect(l.picks).toBe(true);
  });

  test("draws each line through its points, and nothing of a point or a letter", () => {
    const l = layout(scene, PANEL);
    expect(looksOf(l, "line").map((f) => "d" in f && f.d)).toEqual([
      "M149 6 L19 201",
      "M149 6 L105.67 201",
      "M149 6 L192.33 201",
      "M149 6 L279 201",
      "M19 201 L105.67 201 L192.33 201 L279 201",
    ]);
    expect(l.figures.filter((f) => f.el === "text" || f.el === "circle")).toEqual([]);
  });

  test("lays the row of options as line's under the drawing: four cells of 46 by 40, no caption", () => {
    const l = layout(scene, PANEL);
    expect(l.box?.rule.y).toBe(217);
    expect(l.items.map((item) => item.thing)).toEqual([3, 5, 6, 7]);
    for (const item of l.items) {
      expect([item.box.y, item.box.width, item.box.height]).toEqual([225, CELL, 40]);
    }
    // A card of a number in the middle of each cell.
    expect(l.stamps).toHaveLength(4);
    l.stamps.forEach((stamp, i) => {
      expect(stamp.look).toBe("thing");
      expect(within(stamp.box, l.items[i]?.box as Box)).toBe(true);
      expect(stamp.figures.at(-1)).toMatchObject({ el: "text", text: String(scene.box[i]) });
    });
    expect(looksOf(l, "hair")).toHaveLength(4);
    expect(l.copies).toBeNull();
    expect(l.height).toBe(275);
  });

  test("is laid at the test host's width within 480 by 400", () => {
    const l = layout(scene, PAGE_WIDTH);
    expect(l.device).toBe("ipad");
    expect(l.drawn).toEqual({ x: 120, y: SIZES.ipad.top, width: 400, height: 300 });
    expect(l.picks).toBe(true);
  });

  test("names its parts: the pieces, the points, the stretches, the box and its numbers", () => {
    const l = layout(scene, PANEL);
    expect(panelParts(l, "en").map((part) => [part.id, part.label])).toEqual([
      ["piece-1", "Piece 1"],
      ["piece-2", "Piece 2"],
      ["piece-3", "Piece 3"],
      ["point:T", "Point T"],
      ["point:A", "Point A"],
      ["point:P", "Point P"],
      ["point:Q", "Point Q"],
      ["point:B", "Point B"],
      ["seg:T-A", "Line T–A"],
      ["seg:T-P", "Line T–P"],
      ["seg:T-Q", "Line T–Q"],
      ["seg:T-B", "Line T–B"],
      ["seg:A-P", "Line A–P"],
      ["seg:P-Q", "Line P–Q"],
      ["seg:Q-B", "Line Q–B"],
      ["box", "Options"],
      ["box-3", "Options: 3"],
      ["box-5", "Options: 5"],
      ["box-6", "Options: 6"],
      ["box-7", "Options: 7"],
    ]);
    expect(
      panelParts(l, "ru")
        .filter((part) => /^(piece-2|point:T|seg:T-P|box|box-6)$/.test(part.id))
        .map((part) => part.label),
    ).toEqual(["Кусок 2", "Точка T", "Отрезок T–P", "Варианты", "Варианты: 6"]);
  });

  test("gives a piece its shape as its outline, a stretch its band and a point a square", () => {
    const l = layout(scene, PANEL);
    const parts = panelParts(l, "en");
    const part = (id: string) => parts.find((p) => p.id === id);
    expect(part("piece-2")?.outline).toEqual([l.pieces[1]?.shape]);
    // A stretch across: its band is its box, 12 high about the line.
    expect(part("seg:P-Q")?.box).toEqual({
      x: l.points[2]?.at.x,
      y: 201 - BAND / 2,
      width: (l.points[3]?.at.x as number) - (l.points[2]?.at.x as number),
      height: BAND,
    });
    expect(part("seg:P-Q")?.outline).toHaveLength(1);
    // A slanted stretch: its band lies within its box, which is wider than the band.
    expect(part("seg:T-A")?.outline?.[0]).toHaveLength(4);
    expect(part("seg:T-A")?.box.width).toBeGreaterThan(130);
    expect(part("point:T")?.box).toEqual({ x: 143, y: 0, width: BAND, height: BAND });
    expect(part("point:T")?.outline).toBeUndefined();
    expect(part("box")?.box).toEqual(l.box?.box);
  });
});

describe("the other drawings", () => {
  test("the flag is 150 across on a phone over its options, and no piece of it a target: the scene plays no pick", () => {
    const l = layout(named("dots-lesson-riddle"), PANEL);
    expect(l.drawn).toEqual({ x: 74, y: 6, width: 150, height: 150 });
    expect(l.pieces.map((piece) => piece.number)).toEqual([1, 2, 3, 4]);
    expect(l.picks).toBe(false);
    expect(l.items.map((item) => item.thing)).toEqual([4, 6, 8]);
  });

  test("a sheet of squared paper is the same drawing: its cells the pieces, each a square", () => {
    const scene = named("figure-counting-paper-boot");
    const l = layout(scene, PANEL);
    const cell = 150 / 2;
    expect(l.drawn?.width).toBeCloseTo(3 * cell, 9);
    expect(l.drawn?.height).toBeCloseTo(2 * cell, 9);
    expect(l.pieces).toHaveLength(4);
    for (const piece of l.pieces) {
      expect(piece.shape).toHaveLength(4);
      expect(piece.square.width).toBeCloseTo(cell, 9);
      expect(within(piece.square, piece.box)).toBe(true);
    }
    // No point and no side where no cell is: the place left out at the top has neither.
    expect(panelParts(l, "en").map((part) => part.id)).not.toContain("point:A2");
    expect(panelParts(l, "en").map((part) => part.id)).toContain("seg:B0-B1");
  });

  test("a line that bounds nothing is drawn and is a part, and is left out of its piece's outline", () => {
    const l = layout(named("dots-loose-lines"), PANEL);
    const parts = panelParts(l, "en");
    expect(parts.map((part) => part.id)).toEqual(expect.arrayContaining(["seg:T-K", "seg:M-N"]));
    expect(looksOf(l, "line")).toHaveLength(9);
    // The triangle with a line that ends inside it keeps three corners.
    expect(l.pieces[0]?.shape).toHaveLength(3);
  });

  test("a piece is a target only where every piece holds a finger's square", () => {
    // A strip of twelve cells: 21.67 wide each on a phone's panel, 40 at the test host's width.
    const scene = named("dots-limit");
    const narrow = layout(scene, PANEL);
    expect(Math.min(...narrow.pieces.map((piece) => piece.square.width))).toBeLessThan(TARGET);
    expect(narrow.picks).toBe(false);
    const wide = layout(scene, PAGE_WIDTH);
    expect(Math.min(...wide.pieces.map((piece) => piece.square.width))).toBeGreaterThan(TARGET);
    expect(wide.picks).toBe(true);
    // The topic's drawing whose lines cross close by keeps a square of 36 in its least piece.
    const crossed = layout(named("figure-counting-two-lines-cross"), PANEL);
    expect(Math.min(...crossed.pieces.map((piece) => piece.square.width))).toBeGreaterThan(36);
    expect(crossed.picks).toBe(true);
  });

  test("a piece of more corners than a polygon may have is cut into polygons the protocol takes", () => {
    const l = layout(teeth(), PANEL);
    expect(l.pieces).toHaveLength(1);
    expect(l.pieces[0]?.shape).toHaveLength(38);
    expect(l.pieces[0]?.outline.map((polygon) => polygon.length)).toEqual([32, 3, 3, 3, 3, 3, 3]);
    expectOutlines(panelParts(l, "en"), "teeth");
  });
});

describe("the height of a drawing over the things to tap under it", () => {
  const foot = (box: Box | null | undefined) => (box as Box).y + (box as Box).height;

  test("keeps the numbers, and the empty copy, in the 230 a phone's sheet shows", () => {
    const riddle = layout(named("figure-counting-2-riddle"), PANEL);
    expect(riddle.drawn?.height).toBe(SIZES.phone.over.options);
    expect(foot(riddle.items[0]?.box)).toBeLessThanOrEqual(230);
    const box = layout(named("figure-counting-2-box"), PANEL);
    expect(box.drawn?.height).toBe(SIZES.phone.over.copies);
    expect((box.copies?.y as number) + 36).toBeLessThanOrEqual(230);
    // The strip is low as it is: its numbers and two lines of copies, the ten of its last step.
    const strip = layout(named("figure-counting-2-key"), PANEL);
    expect(strip.drawn).toMatchObject({ width: 260, height: 65 });
    expect((strip.copies?.y as number) + 40 + 36).toBeLessThanOrEqual(230);
  });

  test("is 300 on an iPad, and the device's whole room where nothing lies under it", () => {
    for (const file of ["figure-counting-2-riddle", "figure-counting-2-box"]) {
      expect(layout(named(file), PAGE_WIDTH).drawn?.height, file).toBe(300);
    }
    const tiles = named("figure-counting-2-tiles-in-an-l");
    expect(layout(tiles, PAGE_WIDTH).drawn?.height).toBe(400);
    expect(layout(tiles, PANEL).drawn?.height).toBe(220);
  });

  test("stays the device's whole where a piece would hold less than 44", () => {
    // The first year's flag has 37 over the copies of a phone's panel, and its key 40 over the
    // options; a drawing whose lines cross close by, for the pen alone, 25.
    for (const [file, height] of [
      ["dots-lesson-flag-copies", 220],
      ["dots-lesson-key", 195],
      ["figure-counting-two-lines-cross", 220],
    ] as const) {
      expect(layout(named(file), PANEL).drawn?.height, file).toBe(height);
    }
    const flag = layout(named("dots-lesson-flag-copies"), PAGE_WIDTH);
    expect(flag.drawn?.height).toBe(300);
  });
});

describe("the room of the line of copies", () => {
  test("is under the row of options, six places of 44 by 36 to a line of 288 on a phone", () => {
    const l = layout(named("dots-lesson-key-copies"), PANEL);
    expect(l.copies).toEqual({
      x: 5,
      y: 275,
      size: { width: 44, height: 36 },
      pitch: 44 + (288 - 6 * 44) / 5,
      line: 40,
      across: 6,
    });
    expect(l.height).toBe(275 + 36 + SIZES.phone.top);
  });

  test("holds places of 72 by 60 at the test host's width", () => {
    const l = layout(named("dots-lesson-key-copies"), PAGE_WIDTH);
    expect(l.copies?.size).toEqual({ width: 72, height: 60 });
    expect(l.copies?.across).toBe(8);
    const line = 7 * (l.copies?.pitch as number) + 72;
    expect(line).toBeLessThanOrEqual(PAGE_WIDTH - 10 + 1e-9);
    expect(l.copies?.x).toBeCloseTo((PAGE_WIDTH - line) / 2, 9);
  });

  test("is parted from the drawing by a hairline of its own where the scene has no box", () => {
    const l = layout(named("figure-counting-paper-cross"), PANEL);
    expect(l.box).toBeNull();
    expect(l.items).toEqual([]);
    expect(looksOf(l, "hair")).toEqual([
      { el: "rect", look: "hair", x: 12, y: 226 + 16 - 0.5, width: PANEL - 24, height: 1, rx: 0 },
    ]);
    expect(l.copies?.y).toBe(226 + 24);
    expect(l.height).toBe(226 + 24 + 36 + 6);
  });

  test("is one place wide on a panel too narrow for two, and spread no wider than its most", () => {
    expect(layout(named("dots-lesson-key-copies"), 60).copies).toMatchObject({
      x: 8,
      pitch: 44,
      across: 1,
    });
    // At a phone's whole width eight places stand 4 apart; a wider room spreads them to 8 at most.
    expect(layout(named("dots-lesson-key-copies"), 390).copies).toMatchObject({
      across: 8,
      pitch: 48,
    });
    const wide = layout(named("dots-lesson-key-copies"), 480).copies;
    expect(wide).toMatchObject({ across: 9, pitch: 52 });
    expect(wide?.x).toBe((480 - (8 * 52 + 44)) / 2);
  });
});

describe("a drawing at its edges", () => {
  test("of one line across has no height, and of one line down no width", () => {
    const across = layout(
      sceneOf({ points: { A: [0, 0], B: [5, 0] }, lines: [["A", "B"]] }),
      PANEL,
    );
    expect(across.drawn).toEqual({ x: 19, y: 6, width: 260, height: 0 });
    expect(across.pieces).toEqual([]);
    expect(across.stretches[0]?.box).toEqual({ x: 19, y: 0, width: 260, height: BAND });
    expect(across.picks).toBe(false);
    expect(across.height).toBe(12);
    const down = layout(sceneOf({ points: { A: [3, 0], B: [3, 4] }, lines: [["A", "B"]] }), PANEL);
    expect(down.drawn).toEqual({ x: PANEL / 2, y: 6, width: 0, height: 220 });
    expect(down.stretches[0]?.box).toEqual({
      x: PANEL / 2 - BAND / 2,
      y: 6,
      width: BAND,
      height: 220,
    });
  });

  test("on a panel too narrow for it is a pixel wide, every number of it finite", () => {
    const l = layout(named("dots-lesson-key"), 10);
    expect(l.drawn?.width).toBe(1);
    for (const part of panelParts(l, "en")) {
      const numbers = [
        ...Object.values(part.box),
        ...(part.outline ?? []).flat().flatMap((p) => [p.x, p.y]),
      ];
      expect(numbers.every(Number.isFinite), part.id).toBe(true);
    }
  });

  test("of a scene of bands is nothing: its lattice lays its bands, its box under them", () => {
    const l = layout(
      sceneOf({
        lattice: { across: 3, down: 3, look: "pegs" },
        bands: [
          {
            id: "a",
            color: "red",
            corners: [
              [0, 0],
              [1, 0],
              [1, 1],
              [0, 1],
            ],
          },
        ],
        box: [1, 2],
        operations: { choose: {} },
        goal: { count: { of: "square", in: "bands" } },
      }),
      PANEL,
    );
    expect(l.drawn).toBeNull();
    expect([l.lines, l.pieces, l.points, l.stretches]).toEqual([[], [], [], []]);
    expect(panelParts(l, "en").map((part) => part.id)).toEqual([
      "band-a",
      "band-a:1",
      "band-a:2",
      "band-a:3",
      "band-a:4",
      "box",
      "box-1",
      "box-2",
    ]);
    expect(l.box?.box.y).toBeGreaterThan(l.lattice?.bottom ?? 0);
    expect(l.height).toBe(l.box?.bottom);
  });
});

describe("every scene vector of lines and of squared paper", () => {
  test("is read", { timeout: 60_000 }, () => {
    expect(vectors.length).toBeGreaterThanOrEqual(29);
    expect(vectors.every(({ scene }) => scene.drawing.points.length > 0)).toBe(true);
  });

  for (const { file, scene } of vectors) {
    for (const width of WIDTHS) {
      test(`${file} at ${width}: the drawing in its room, every part within the panel, every outline the protocol's`, () => {
        const l = layout(scene, width);
        const at = `${file} at ${width}`;
        const panel = { x: 0, y: 0, width, height: l.height };
        const s = SIZES[l.device];
        const drawn = l.drawn as Box;
        expect(drawn.width).toBeLessThanOrEqual(s.room.width + 1e-9);
        expect(drawn.height).toBeLessThanOrEqual(s.room.height + 1e-9);
        expect(drawn.x + drawn.width / 2).toBeCloseTo(width / 2, 9);
        const parts = panelParts(l, "en");
        expect(new Set(parts.map((part) => part.id)).size, at).toBe(parts.length);
        for (const part of parts) {
          expect(within(part.box, panel), `${at} ${part.id}`).toBe(true);
          expect(part.id, at).toMatch(/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/);
        }
        expectOutlines(parts, at);
        expect(parts.filter((part) => part.outline !== undefined)).toHaveLength(
          l.pieces.length + l.stretches.length,
        );
        expect(looksOf(l, "line")).toHaveLength(scene.drawing.lines.length);
        // The square a piece holds lies inside it, and a tap shades where every square is a finger's.
        for (const piece of l.pieces) {
          for (const corner of cornersIn(piece.square)) {
            expect(inside(corner, piece.shape), `${at} piece ${piece.number}`).toBe(true);
          }
        }
        expect(l.picks, at).toBe(
          scene.plays.has("pick") && l.pieces.every((piece) => piece.square.width >= TARGET),
        );
        // The row of options under the drawing, its numbers targets of a finger, apart from one another.
        expect(l.items.map((item) => item.thing)).toEqual(scene.box);
        l.items.forEach((item, i) => {
          expect(item.box.y, at).toBeGreaterThan(drawn.y + drawn.height);
          expect(item.box.width, at).toBeGreaterThanOrEqual(LEAST_CELL);
          expect(item.box.height, at).toBeGreaterThanOrEqual(TARGET);
          expect(within(l.stamps[i]?.box as Box, item.box), at).toBe(true);
          for (const other of l.items.slice(i + 1))
            expect(overlap(item.box, other.box)).toBe(false);
        });
        // The room of the copies under them all, where the scene keeps them.
        expect(l.copies !== null, at).toBe(scene.plays.has("keep"));
        if (l.copies !== null) {
          expect(l.copies.y, at).toBeGreaterThanOrEqual(l.box?.bottom ?? drawn.y + drawn.height);
          expect(l.copies.x, at).toBeGreaterThanOrEqual(5 - 1e-9);
          expect(l.copies.pitch, at).toBeGreaterThanOrEqual(l.copies.size.width + 4);
        }
      });
    }
  }
});
