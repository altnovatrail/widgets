// The strip under the sheet of the flat panel: its arrows in lines of cells at the briefs' sizes,
// ▶ after the last, Pip's box under them as a line's; an arrow's figure for each direction; the
// frames, dashed where the learner writes; the arrows a state puts, ▶ faded while it plays
// nothing, the figure on its cell — Pip's finger in the cell's corner, or the scene's look —; and
// the strip's parts with their labels in English and Russian.
import { describe, expect, test } from "vitest";
import type { Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import type { StripOptions } from "../../kinds/cells/strip.ts";
import { bounds } from "../line/shapes.ts";
import { flat, middle, PANEL, read, stateAfter, within } from "./flat.fixture.ts";
import { FLAT_SIZES, flatLayout } from "./flat.ts";
import {
  arrowFigure,
  FINGER_SHARE,
  FRAME_INSET,
  LINE_GAP,
  PLAY_GAP,
  stripAt,
  stripFigures,
  stripLayout,
  stripOf,
  stripParts,
  stripShown,
  stripStamps,
} from "./flatStrip.ts";

const key = flat("positions-key");
const cases = flat("strip-fill-cases");
const optionsOf = (scene: Scene): StripOptions => stripOf(scene) as StripOptions;
const down = { strip: { fill: { at: 1, arrow: "down" } } };
const left = { strip: { fill: { at: 2, arrow: "left" } } };
const next = { strip: {} };

/** A strip of a count of arrows down a sheet of one column. */
const long = (count: number): Scene =>
  read({
    sheet: { rows: 13, cols: 1 },
    view: "flat",
    operations: { strip: { from: "A1", arrows: Array.from({ length: count }, () => "down") } },
  });

describe("the strip a scene plays", () => {
  test("is its operation's, and none on a scene with no strip", () => {
    expect(stripOf(key)?.items).toEqual([null, null]);
    expect(stripOf(flat("positions-riddle"))).toBeUndefined();
  });
});

describe("the strip's layout", () => {
  test("lays the key's two arrows and ▶ in one centred line of cells of 40 on a phone", () => {
    const laid = stripLayout(optionsOf(key), PANEL, 136, 40, 9);
    expect(laid.items.map((item) => item.at)).toEqual([1, 2]);
    const [a, b] = laid.items.map((item) => item.box);
    expect(a).toEqual({ x: 85, y: 136, width: 40, height: 40 });
    expect(b).toEqual({ x: 125, y: 136, width: 40, height: 40 });
    expect(laid.play).toEqual({ x: 165 + PLAY_GAP, y: 136, width: 40, height: 40 });
    expect(a?.x).toBe(PANEL - (laid.play.x + laid.play.width));
  });

  test("lays Pip's box under the arrows, its four arrows in one line of cells of 40 or more", () => {
    const laid = stripLayout(optionsOf(key), PANEL, 136, 40, 9);
    const box = laid.box;
    if (box === null) throw new Error("Pip's box");
    expect(box.cells).toHaveLength(4);
    expect(new Set(box.cells.map((cell) => cell.y)).size).toBe(1);
    for (const cell of box.cells) {
      expect(cell.width).toBeGreaterThanOrEqual(40);
      expect(cell.height).toBeGreaterThanOrEqual(40);
      expect(cell.y).toBeGreaterThan(136 + 40);
    }
    expect(box.rule.y).toBeGreaterThan(136 + 40);
    expect(laid.bottom).toBe(box.bottom);
  });

  test("lays no box where every arrow is given, its room ending under the arrows", () => {
    const laid = stripLayout(optionsOf(flat("paths-key")), PANEL, 100, 40, 9);
    expect(laid.box).toBeNull();
    expect(laid.bottom).toBe(140);
    expect(laid.items).toHaveLength(5);
    expect(laid.play.y).toBe(100);
  });

  test("keeps up to seven arrows of a phone's panel in one line, ▶ on the next where it has no room", () => {
    const five = stripLayout(optionsOf(long(5)), PANEL, 0, 40, 9);
    expect(new Set(five.items.map((item) => item.box.y))).toEqual(new Set([0]));
    expect(five.play.y).toBe(0);
    expect(stripLayout(optionsOf(long(6)), PANEL, 0, 40, 9).play.y).toBe(40 + LINE_GAP);
    const seven = stripLayout(optionsOf(long(7)), PANEL, 0, 40, 9);
    expect(new Set(seven.items.map((item) => item.box.y))).toEqual(new Set([0]));
    expect(seven.items[0]?.box.x).toBe(9);
    expect(seven.play).toEqual({ x: 129, y: 40 + LINE_GAP, width: 40, height: 40 });
    expect(seven.bottom).toBe(2 * 40 + LINE_GAP);
  });

  test("lays eight to twelve arrows of a phone's panel in two lines", () => {
    for (const count of [8, 12]) {
      const laid = stripLayout(optionsOf(long(count)), PANEL, 0, 40, 9);
      const lines = laid.items.map((item) => item.box.y);
      expect(new Set(lines)).toEqual(new Set([0, 40 + LINE_GAP]));
      expect(lines.filter((y) => y === 0)).toHaveLength(7);
      for (const item of laid.items) {
        expect(within(item.box, { x: 0, y: 0, width: PANEL, height: laid.bottom })).toBe(true);
      }
    }
  });

  test("lays twelve arrows of 48 in one line at the test host's width", () => {
    const laid = stripLayout(optionsOf(long(12)), 640, 0, 48, 16);
    expect(new Set(laid.items.map((item) => item.box.y))).toEqual(new Set([0]));
    expect(laid.play.width).toBe(48);
  });

  test("gives a frame one item as wide as its arrows, a cell for each", () => {
    const laid = stripLayout(optionsOf(cases), PANEL, 0, 40, 9);
    const frame = laid.items[2];
    expect(frame?.at).toBe(3);
    expect(laid.items.map((item) => item.cells.length)).toEqual([1, 1, 1]);
    const twice = read({
      sheet: { rows: 3, cols: 3 },
      view: "flat",
      operations: {
        strip: { from: "A1", arrows: ["down", { repeat: 2, arrows: ["right", "down"] }] },
      },
    });
    const wide = stripLayout(optionsOf(twice), PANEL, 0, 40, 9).items[1];
    expect(wide?.box.width).toBe(80);
    expect(wide?.cells.map((cell) => cell.x - (wide?.box.x ?? 0))).toEqual([0, 40]);
  });

  test("narrows its cells only where the longest frame would pass the panel's room", () => {
    const framed = read({
      sheet: { rows: 3, cols: 3 },
      view: "flat",
      operations: {
        strip: { from: "A1", arrows: [{ repeat: 2, arrows: ["right", "down", "left", "up"] }] },
      },
    });
    const laid = stripLayout(optionsOf(framed), 138, 0, 40, 9);
    expect(laid.items[0]?.box).toEqual({ x: 9, y: 0, width: 120, height: 30 });
    expect(laid.play).toEqual({ x: 54, y: 30 + LINE_GAP, width: 30, height: 30 });
    expect(stripLayout(optionsOf(framed), PANEL, 0, 40, 9).items[0]?.box.width).toBe(160);
  });

  test("keeps a line for each arrow on a panel narrower than two", () => {
    const laid = stripLayout(optionsOf(key), 30, 0, 40, 9);
    expect(laid.items.map((item) => item.box)).toEqual([
      { x: 9, y: 0, width: 12, height: 12 },
      { x: 9, y: 12 + LINE_GAP, width: 12, height: 12 },
    ]);
    expect(laid.play.y).toBe(2 * (12 + LINE_GAP));
    expect(stripLayout(optionsOf(key), 10, 0, 40, 9).play.width).toBe(1);
  });
});

describe("an arrow's figure", () => {
  test.each([
    ["up", 50, 12],
    ["right", 88, 50],
    ["down", 50, 88],
    ["left", 12, 50],
  ] as const)("points %s", (arrow, x, y) => {
    const figure = arrowFigure(arrow);
    if (figure.el !== "path") throw new Error("a path");
    expect(figure.d.startsWith(`M${x} ${y} `)).toBe(true);
    const b = bounds(figure);
    expect(b.x0).toBeGreaterThanOrEqual(12);
    expect(b.x1).toBeLessThanOrEqual(88);
    expect(b.y0).toBeGreaterThanOrEqual(12);
    expect(b.y1).toBeLessThanOrEqual(88);
  });
});

describe("what the strip draws that no state changes", () => {
  test("frames each arrow's cell, dashed where the learner writes it, over Pip's hairlines", () => {
    const options = optionsOf(cases);
    const laid = stripLayout(options, PANEL, 0, 40, 9);
    const figures = stripFigures(options, laid);
    const frames = figures.filter((f) => f.look.startsWith("strip-cell"));
    expect(frames.map((f) => f.look)).toEqual(["strip-cell", "strip-cell empty", "strip-cell"]);
    const [first] = frames;
    const cell = laid.items[0]?.box;
    if (first?.el !== "rect" || cell === undefined) throw new Error("a frame");
    expect(first.x).toBe(cell.x + FRAME_INSET);
    expect(first.width).toBe(40 - 2 * FRAME_INSET);
    // The rule above the box, and a hairline between its two arrows.
    expect(figures.filter((f) => f.look === "flat-hair")).toHaveLength(2);
  });

  test("draws no hairline where the strip has no box", () => {
    const options = optionsOf(flat("paths-key"));
    const figures = stripFigures(options, stripLayout(options, PANEL, 0, 40, 9));
    expect(figures.every((f) => f.look === "strip-cell")).toBe(true);
    expect(figures).toHaveLength(5);
  });

  test("stamps the arrows the scene gives, a frame's too, and those of Pip's box", () => {
    const options = optionsOf(cases);
    const laid = stripLayout(options, PANEL, 0, 40, 9);
    const stamps = stripStamps(options, laid);
    expect(stamps.map((s) => s.look)).toEqual([
      "strip-arrow",
      "strip-arrow",
      "strip-arrow boxed",
      "strip-arrow boxed",
    ]);
    expect(stamps[0]?.figures).toEqual([arrowFigure("right")]);
    expect(stamps[1]?.figures).toEqual([arrowFigure("left")]);
    expect(middle(stamps[0]?.box as never)).toEqual(middle(laid.items[0]?.box as never));
    expect(middle(stamps[1]?.box as never)).toEqual(middle(laid.items[2]?.box as never));
    expect(stamps[2]?.figures).toEqual([arrowFigure("down")]);
    expect(stamps[2]?.box.width).toBe(laid.box?.size);
    expect(middle(stamps[3]?.box as never)).toEqual(middle(laid.box?.cells[1] as never));
  });
});

describe("where a state stands on the strip", () => {
  const options = optionsOf(key);
  const at = (state: State) => stripAt(key.sheet, options, state);

  test("is the cell it starts on, with nothing to play, while an arrow is empty", () => {
    expect(at(stateAfter(key))).toEqual({ cell: 2, ready: false, put: new Map() });
    const one = at(stateAfter(key, down));
    expect(one.cell).toBe(2);
    expect(one.ready).toBe(false);
    expect([...one.put]).toEqual([[1, "down"]]);
  });

  test("walks the arrows put: the drum, the boat, the teddy bear, and then plays no more", () => {
    expect(at(stateAfter(key, down, left))).toMatchObject({ cell: 2, ready: true });
    expect(at(stateAfter(key, down, left, next))).toMatchObject({ cell: 6, ready: true });
    expect(at(stateAfter(key, down, left, next, next))).toMatchObject({ cell: 5, ready: false });
  });

  test("leaves ▶ ready before an arrow the figure cannot do, which the rules refuse", () => {
    const up = { strip: { fill: { at: 1, arrow: "up" } } };
    expect(at(stateAfter(key, up, left))).toMatchObject({ cell: 2, ready: true });
  });

  test("is the cell it starts on at a place the rules never reach", () => {
    const state = { ...stateAfter(key, down, left), strip_at: 7 };
    expect(at(state)).toMatchObject({ cell: 2, ready: false });
  });

  test("is the scene's own walk where every arrow is given", () => {
    const paths = flat("paths-key");
    const given = optionsOf(paths);
    expect(stripAt(paths.sheet, given, stateAfter(paths))).toMatchObject({
      cell: given.from,
      ready: true,
    });
    const end = stateAfter(paths, next, next, next, next, next);
    expect(stripAt(paths.sheet, given, end)).toMatchObject({
      cell: given.way.at(-1),
      ready: false,
    });
  });
});

describe("what a state lays of the strip", () => {
  const options = optionsOf(key);
  const l = flatLayout(key, PANEL);
  const laid = l.strip;
  if (laid === null) throw new Error("the key's strip");
  const shown = (state: State) =>
    stripShown(key.sheet, options, stripAt(key.sheet, options, state), laid, l.cells, l.thing);

  test("is ▶ faded and Pip's finger in the corner of the drum's cell at the start", () => {
    const stamps = shown(stateAfter(key));
    expect(stamps.map((s) => s.look)).toEqual(["strip-play off", "flat-figure"]);
    expect(stamps[0]?.box).toEqual(laid.play);
    const finger = stamps[1]?.box;
    const cell = l.cells[2];
    if (finger === undefined || cell === undefined) throw new Error("the finger");
    expect(finger.width).toBe(Math.round(40 * FINGER_SHARE));
    expect(within(finger, cell)).toBe(true);
    expect(finger.x + finger.width).toBe(cell.x + cell.width - 1);
    expect(finger.y + finger.height).toBe(cell.y + cell.height - 1);
    for (const figure of stamps[1]?.figures ?? []) {
      const b = bounds(figure);
      expect(Math.min(b.x0, b.y0)).toBeGreaterThanOrEqual(0);
      expect(Math.max(b.x1, b.y1)).toBeLessThanOrEqual(100);
    }
  });

  test("is each arrow put in its cell, ▶ whole once none is empty, the finger where it walked", () => {
    const one = shown(stateAfter(key, left));
    expect(one.map((s) => s.look)).toEqual(["strip-arrow put", "strip-play off", "flat-figure"]);
    expect(one[0]?.figures).toEqual([arrowFigure("left")]);
    expect(middle(one[0]?.box as never)).toEqual(middle(laid.items[1]?.box as never));
    const walked = shown(stateAfter(key, down, left, next));
    expect(walked.map((s) => s.look)).toEqual([
      "strip-arrow put",
      "strip-arrow put",
      "strip-play",
      "flat-figure",
    ]);
    expect(within(walked[3]?.box as never, l.cells[6] as never)).toBe(true);
  });

  test("is the scene's look of the figure at a thing's side, in the middle of a cell that holds none", () => {
    const bead = optionsOf(cases);
    const wide = flatLayout(cases, 640);
    const stamps = stripShown(
      cases.sheet,
      bead,
      stripAt(cases.sheet, bead, stateAfter(cases)),
      wide.strip as never,
      wide.cells,
      wide.thing,
    );
    const figure = stamps.at(-1);
    expect(figure?.look).toBe("thing flat-figure");
    expect(figure?.box.width).toBe(48);
    expect(middle(figure?.box as never)).toEqual(middle(wide.cells[0] as never));
  });

  test("is the scene's look of the figure in the corner of a cell that holds a thing, as the finger is", () => {
    const bee = read({
      sheet: { rows: 1, cols: 2, things: { rose: { picture: "rose" } }, holds: { A2: "rose" } },
      view: "flat",
      operations: { strip: { from: "A1", figure: { bead: "red" }, arrows: ["right"] } },
    });
    const options = optionsOf(bee);
    const l = flatLayout(bee, PANEL);
    const at = (state: State) => {
      const args = [options, stripAt(bee.sheet, options, state), l.strip as never] as const;
      return {
        stamp: stripShown(bee.sheet, ...args, l.cells, l.thing).at(-1)?.box,
        part: stripParts(bee.sheet, ...args, l.cells, l.thing, "en").at(-1)?.box,
      };
    };
    const [first, rose] = l.cells;
    if (first === undefined || rose === undefined) throw new Error("the row's two cells");
    const start = at(stateAfter(bee));
    expect(start.stamp).toEqual({ x: first.x + 4, y: first.y + 4, width: 32, height: 32 });
    expect(start.part).toEqual(start.stamp);
    const side = Math.round(40 * FINGER_SHARE);
    const end = at(stateAfter(bee, next));
    expect(end.stamp).toEqual({
      x: rose.x + 40 - side - 1,
      y: rose.y + 40 - side - 1,
      width: side,
      height: side,
    });
    expect(end.part).toEqual(end.stamp);
  });

  test("lays no figure and no arrow where the panel has no such cell", () => {
    const at = { cell: 99, ready: true, put: new Map([[9, "up" as const]]) };
    expect(stripShown(key.sheet, options, at, laid, l.cells, l.thing).map((s) => s.look)).toEqual([
      "strip-play",
    ]);
    expect(
      stripParts(key.sheet, options, at, laid, l.cells, l.thing, "en").map((p) => p.id),
    ).not.toContain("figure");
  });
});

describe("the strip's parts", () => {
  const options = optionsOf(key);
  const l = flatLayout(key, PANEL);
  const parts = (state: State, lang: "en" | "ru" = "en") =>
    stripParts(
      key.sheet,
      options,
      stripAt(key.sheet, options, state),
      l.strip as never,
      l.cells,
      l.thing,
      lang,
    );

  test("are the arrows by their order, ▶, Pip's box, its arrows and the figure", () => {
    const start = parts(stateAfter(key));
    expect(start.map((p) => p.id)).toEqual([
      "arrow-1",
      "arrow-2",
      "strip-play",
      "box",
      "box-up",
      "box-down",
      "box-left",
      "box-right",
      "figure",
    ]);
    expect(start.map((p) => p.label)).toEqual([
      "arrow 1",
      "arrow 2",
      "Next arrow",
      "Pip's box",
      "up",
      "down",
      "left",
      "right",
      "Pip's finger",
    ]);
    expect(start.map((p) => p.look)).toEqual([
      "empty",
      "empty",
      "no arrow to play",
      "",
      "",
      "",
      "",
      "",
      "A3",
    ]);
    const s = FLAT_SIZES.phone;
    for (const part of start) {
      expect(within(part.box, { x: 0, y: 0, width: PANEL, height: l.height })).toBe(true);
      if (part.id !== "figure") {
        expect(Math.min(part.box.width, part.box.height)).toBeGreaterThanOrEqual(s.arrow);
      }
    }
    expect(start[3]?.box).toEqual(l.strip?.box?.box);
    expect(start[4]?.box).toEqual(l.strip?.box?.cells[0]);
  });

  test("say the arrow put, that ▶ plays, and the cell the figure stands on", () => {
    const walked = parts(stateAfter(key, down, left, next));
    expect(walked[0]).toMatchObject({ label: "arrow 1", look: "down" });
    expect(walked[1]).toMatchObject({ label: "arrow 2", look: "left" });
    expect(walked[2]?.look).toBe("");
    expect(walked.at(-1)?.look).toBe("B3");
  });

  test("keep every box whatever the state, but the figure's", () => {
    const start = parts(stateAfter(key));
    const end = parts(stateAfter(key, down, left, next, next));
    expect(end.slice(0, -1).map((p) => p.box)).toEqual(start.slice(0, -1).map((p) => p.box));
    expect(end.at(-1)?.box).not.toEqual(start.at(-1)?.box);
  });

  test("are worded in Russian", () => {
    expect(parts(stateAfter(key, down), "ru").map((p) => p.label)).toEqual([
      "стрелка 1",
      "стрелка 2",
      "Следующая стрелка",
      "Коробка Пипа",
      "вверх",
      "вниз",
      "влево",
      "вправо",
      "Палец Пипа",
    ]);
    expect(parts(stateAfter(key), "ru")[2]?.look).toBe("нет стрелки");
  });

  test("name a frame by its count and arrows, a given arrow, and the figure by its look", () => {
    const bead = optionsOf(cases);
    const wide = flatLayout(cases, 640);
    const laid = (lang: "en" | "ru") =>
      stripParts(
        cases.sheet,
        bead,
        stripAt(cases.sheet, bead, stateAfter(cases)),
        wide.strip as never,
        wide.cells,
        wide.thing,
        lang,
      );
    expect(laid("en").map((p) => p.label)).toEqual([
      "arrow 1, right",
      "arrow 2",
      "arrow 3, 2 times: left",
      "Next arrow",
      "Pip's box",
      "down",
      "up",
      "red",
    ]);
    // A given arrow and a frame say nothing of the state; the arrow to write says that it is empty.
    expect(
      laid("en")
        .map((p) => p.look)
        .slice(0, 3),
    ).toEqual(["", "empty", ""]);
    expect(laid("ru")[1]).toMatchObject({ label: "стрелка 2", look: "пусто" });
    expect(laid("ru")[2]?.label).toBe("стрелка 3, 2 раза: влево");
    expect(laid("ru").at(-1)?.label).toBe("красная");
    expect(laid("en").at(-1)?.box).toEqual({
      x: (wide.cells[0]?.x ?? 0) + 8,
      y: (wide.cells[0]?.y ?? 0) + 8,
      width: 48,
      height: 48,
    });
  });

  test("lay no part of Pip's box where the strip has none", () => {
    const paths = flat("paths-key");
    const given = optionsOf(paths);
    const laid = flatLayout(paths, PANEL);
    const ids = stripParts(
      paths.sheet,
      given,
      stripAt(paths.sheet, given, stateAfter(paths)),
      laid.strip as never,
      laid.cells,
      laid.thing,
      "en",
    ).map((p) => p.id);
    expect(ids).toEqual([
      "arrow-1",
      "arrow-2",
      "arrow-3",
      "arrow-4",
      "arrow-5",
      "strip-play",
      "figure",
    ]);
  });
});
