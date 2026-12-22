// The strip under the sheet of the flat panel: its arrows in lines of cells at the briefs' sizes,
// ▶ after the last, the row of options under them as a line's; a frame's cells with the room of its count,
// its bracket and its count; a row broken into lines; an arrow's figure for each direction; the
// frames of the cells, dashed where the learner writes; the arrows a state puts and ▶ faded while
// it plays nothing; and the strip's parts with their labels in English and Russian, a frame's
// arrows each a part.
import { describe, expect, test } from "vitest";
import type { Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import type { StripOptions } from "../../kinds/cells/strip.ts";
import { bounds } from "../line/shapes.ts";
import { flat, middle, named, PANEL, read, stateAfter, within } from "./flat.fixture.ts";
import { FLAT_SIZES, flatLayout } from "./flat.ts";
import {
  arrowFigure,
  arrowSide,
  COUNT_SHARE,
  FRAME_INSET,
  inLines,
  itemWidth,
  LINE_GAP,
  lineWidth,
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
const robot = flat("paths-robot-frame-three-times");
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

describe("a row broken into lines", () => {
  test("keeps its pieces on one line while they fit, each after its gap, and none leads a line", () => {
    const row = [
      { width: 40, gap: 0 },
      { width: 40, gap: 0 },
      { width: 40, gap: 8 },
    ];
    expect(inLines(row, 128)).toEqual([
      { line: 0, along: 0, width: 40 },
      { line: 0, along: 40, width: 40 },
      { line: 0, along: 88, width: 40 },
    ]);
    const broken = inLines(row, 127);
    expect(broken[2]).toEqual({ line: 1, along: 0, width: 40 });
    expect(lineWidth(broken, 0)).toBe(80);
    expect(lineWidth(broken, 1)).toBe(40);
    expect(lineWidth(broken, 2)).toBe(0);
    // A piece wider than the room still takes a line of its own.
    expect(inLines([{ width: 90, gap: 0 }], 10)).toEqual([{ line: 0, along: 0, width: 90 }]);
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

  test("lays the row of options under the arrows, its four arrows in one line of cells of 40 or more", () => {
    const laid = stripLayout(optionsOf(key), PANEL, 136, 40, 9);
    const box = laid.box;
    if (box === null) throw new Error("Options");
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
    const laid = stripLayout(optionsOf(flat("paths-key-strip")), PANEL, 100, 40, 9);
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
    // The crab's eight arrows: seven, then the eighth with ▶ beside it.
    const crab = stripLayout(optionsOf(flat("paths-crab-eight-arrows")), PANEL, 0, 40, 9);
    expect(crab.items[7]?.box.y).toBe(40 + LINE_GAP);
    expect(crab.play.y).toBe(40 + LINE_GAP);
  });

  test("lays twelve arrows of 48 in one line at the test host's width", () => {
    const laid = stripLayout(optionsOf(long(12)), 640, 0, 48, 16);
    expect(new Set(laid.items.map((item) => item.box.y))).toEqual(new Set([0]));
    expect(laid.play.width).toBe(48);
  });

  test("gives a frame one item: a cell for each of its arrows, then the room of its count", () => {
    const laid = stripLayout(optionsOf(cases), PANEL, 0, 40, 9);
    const frame = laid.items[2];
    expect(frame?.at).toBe(3);
    expect(laid.items.map((item) => item.cells.length)).toEqual([1, 1, 1]);
    expect(laid.items.map((item) => item.count === undefined)).toEqual([true, true, false]);
    // The robot's frame of two arrows done three times, then one arrow, then ▶.
    const walked = stripLayout(optionsOf(robot), PANEL, 0, 40, 9);
    const [wide, last] = walked.items;
    if (wide?.count === undefined || last === undefined) throw new Error("the robot's frame");
    expect(wide.box.width).toBe(80 + 40 * COUNT_SHARE);
    expect(wide.cells.map((cell) => cell.x - wide.box.x)).toEqual([0, 40]);
    expect(wide.count).toEqual({ ...wide.box, x: wide.box.x + 80, width: 40 * COUNT_SHARE });
    expect(last.box.x).toBe(wide.box.x + wide.box.width);
    expect(walked.play.y).toBe(0);
    expect(itemWidth(optionsOf(robot).items[0] ?? null, 48)).toBe(Math.floor(2.6 * 48));
  });

  test("narrows its cells only where the longest frame with its count would pass the panel's room", () => {
    const framed = read({
      sheet: { rows: 3, cols: 3 },
      view: "flat",
      operations: {
        strip: { from: "A1", arrows: [{ repeat: 2, arrows: ["right", "down", "left", "up"] }] },
      },
    });
    const { items } = optionsOf(framed);
    expect(arrowSide(items, 40, 120)).toBe(26);
    expect(arrowSide(items, 40, 280)).toBe(40);
    // With a cell more beside it on its line, as the letter of an option's row.
    expect(arrowSide(items, 40, 120, 1)).toBe(21);
    const laid = stripLayout(optionsOf(framed), 138, 0, 40, 9);
    expect(laid.items[0]?.box).toEqual({ x: 9, y: 0, width: 119, height: 26 });
    expect(laid.play).toEqual({ x: 56, y: 26 + LINE_GAP, width: 26, height: 26 });
    expect(stripLayout(optionsOf(framed), PANEL, 0, 40, 9).items[0]?.box.width).toBe(184);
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
  test("frames each arrow's cell, dashed where the learner writes it, over the hairlines", () => {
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

  test("draws a frame's bracket round its arrows and its count, under the cells, and the count after them", () => {
    const options = optionsOf(robot);
    const laid = stripLayout(options, PANEL, 0, 40, 9);
    const figures = stripFigures(options, laid);
    expect(figures.map((f) => f.look)).toEqual([
      "strip-frame",
      "strip-cell",
      "strip-cell",
      "strip-count",
      "strip-cell",
    ]);
    const [bracket, , , count] = figures;
    const frame = laid.items[0];
    if (bracket?.el !== "rect" || count?.el !== "text" || frame?.count === undefined) {
      throw new Error("a frame's bracket and count");
    }
    expect(bracket.x).toBeGreaterThanOrEqual(frame.box.x);
    expect(bracket.x + bracket.width).toBeLessThanOrEqual(frame.box.x + frame.box.width);
    expect(bracket.height).toBeLessThanOrEqual(frame.box.height);
    expect(count.text).toBe("×3");
    expect(count.x).toBeGreaterThan(frame.count.x);
    expect(count.x).toBeLessThan(frame.count.x + frame.count.width);
    expect(count.y).toBe(frame.box.y + 20);
  });

  test("draws no hairline where the strip has no box", () => {
    const options = optionsOf(flat("paths-key-strip"));
    const figures = stripFigures(options, stripLayout(options, PANEL, 0, 40, 9));
    expect(figures.every((f) => f.look === "strip-cell")).toBe(true);
    expect(figures).toHaveLength(5);
  });

  test("stamps the arrows the scene gives, a frame's too, and those of the row of options", () => {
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
    expect(middle(stamps[1]?.box as never)).toEqual(middle(laid.items[2]?.cells[0] as never));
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
    const paths = flat("paths-key-strip");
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

  test("walks a frame's arrows as often as it repeats them, one for each ▶", () => {
    const given = optionsOf(robot);
    const walked = Array.from({ length: 8 }, (_, done) =>
      stripAt(robot.sheet, given, { ...stateAfter(robot), strip_at: done }),
    );
    // Up and right three times over from E1, then right: the last of seven arrows lands on B5.
    expect(walked.map((at) => at.cell)).toEqual([20, 15, 16, 11, 12, 7, 8, 9]);
    expect(walked.map((at) => at.ready)).toEqual([...Array.from({ length: 7 }, () => true), false]);
  });
});

describe("what a state lays of the strip", () => {
  const options = optionsOf(key);
  const l = flatLayout(key, PANEL);
  const laid = l.strip;
  if (laid === null) throw new Error("the key's strip");
  const shown = (state: State) => stripShown(stripAt(key.sheet, options, state), laid);

  test("is ▶ faded at the start", () => {
    const stamps = shown(stateAfter(key));
    expect(stamps.map((s) => s.look)).toEqual(["strip-play off"]);
    expect(stamps[0]?.box).toEqual(laid.play);
  });

  test("is each arrow put in its cell, and ▶ whole once none is empty", () => {
    const one = shown(stateAfter(key, left));
    expect(one.map((s) => s.look)).toEqual(["strip-arrow put", "strip-play off"]);
    expect(one[0]?.figures).toEqual([arrowFigure("left")]);
    expect(middle(one[0]?.box as never)).toEqual(middle(laid.items[1]?.box as never));
    const walked = shown(stateAfter(key, down, left, next));
    expect(walked.map((s) => s.look)).toEqual(["strip-arrow put", "strip-arrow put", "strip-play"]);
  });

  test("lays no arrow where the strip has no such place", () => {
    const at = { cell: 99, ready: true, put: new Map([[9, "up" as const]]) };
    expect(stripShown(at, laid).map((s) => s.look)).toEqual(["strip-play"]);
  });
});

describe("a strip only shown", () => {
  const played = named("paths-key-strip");
  const shown = named("paths-key-strip-shown");

  test("keeps the room of ▶ and lays none, so its arrows lie where the strip played has them", () => {
    for (const width of [PANEL, 640]) {
      const [a, b] = [flatLayout(played, width), flatLayout(shown, width)];
      expect(a.strip?.plays).toBe(true);
      expect(b.strip?.plays).toBe(false);
      expect({ ...b.strip, plays: true }).toEqual(a.strip);
      expect(b.cells).toEqual(a.cells);
      expect(b.height).toBe(a.height);
    }
    const options = optionsOf(shown);
    const laid = flatLayout(shown, PANEL).strip;
    if (laid === null) throw new Error("the strip shown");
    const at = stripAt(shown.sheet, options, stateAfter(shown));
    expect(stripShown(at, laid)).toEqual([]);
    // A state from outside that names a place leaves the figure on the cell it starts on.
    expect(stripAt(shown.sheet, options, { marks: {}, strip_at: 5 })).toMatchObject({
      cell: options.from,
      ready: false,
    });
    expect(stripAt(played.sheet, optionsOf(played), { marks: {}, strip_at: 5 }).cell).toBe(9);
    expect(stripParts(options, at, laid, "en").map((p) => p.id)).toEqual(
      [1, 2, 3, 4, 5].map((n) => `arrow-${n}`),
    );
  });
});

describe("the strip's parts", () => {
  const options = optionsOf(key);
  const l = flatLayout(key, PANEL);
  const parts = (state: State, lang: "en" | "ru" = "en") =>
    stripParts(options, stripAt(key.sheet, options, state), l.strip as never, lang);

  test("are the arrows by their order, ▶, the row of options and its arrows", () => {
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
    ]);
    expect(start.map((p) => p.label)).toEqual([
      "arrow 1",
      "arrow 2",
      "Next arrow",
      "Options",
      "up",
      "down",
      "left",
      "right",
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
    ]);
    const s = FLAT_SIZES.phone;
    for (const part of start) {
      expect(within(part.box, { x: 0, y: 0, width: PANEL, height: l.height })).toBe(true);
      expect(Math.min(part.box.width, part.box.height)).toBeGreaterThanOrEqual(s.arrow);
    }
    expect(start[3]?.box).toEqual(l.strip?.box?.box);
    expect(start[4]?.box).toEqual(l.strip?.box?.cells[0]);
  });

  test("say the arrow put and that ▶ plays", () => {
    const walked = parts(stateAfter(key, down, left, next));
    expect(walked[0]).toMatchObject({ label: "arrow 1", look: "down" });
    expect(walked[1]).toMatchObject({ label: "arrow 2", look: "left" });
    expect(walked[2]?.look).toBe("");
  });

  test("keep every box whatever the state", () => {
    const start = parts(stateAfter(key));
    const end = parts(stateAfter(key, down, left, next, next));
    expect(end.map((p) => p.box)).toEqual(start.map((p) => p.box));
  });

  test("are worded in Russian", () => {
    expect(parts(stateAfter(key, down), "ru").map((p) => p.label)).toEqual([
      "стрелка 1",
      "стрелка 2",
      "Следующая стрелка",
      "Варианты",
      "вверх",
      "вниз",
      "влево",
      "вправо",
    ]);
    expect(parts(stateAfter(key), "ru")[2]?.look).toBe("нет стрелки");
  });

  test("name a frame by its count and arrows, each of its arrows a part of its own, and a given arrow", () => {
    const bead = optionsOf(cases);
    const wide = flatLayout(cases, 640);
    const laid = (lang: "en" | "ru") =>
      stripParts(bead, stripAt(cases.sheet, bead, stateAfter(cases)), wide.strip as never, lang);
    expect(laid("en").map((p) => p.id)).toEqual([
      "arrow-1",
      "arrow-2",
      "arrow-3",
      "arrow-3-1",
      "strip-play",
      "box",
      "box-down",
      "box-up",
    ]);
    expect(laid("en").map((p) => p.label)).toEqual([
      "arrow 1, right",
      "arrow 2",
      "arrow 3, 2 times: left",
      "arrow 1 of frame 3, left",
      "Next arrow",
      "Options",
      "down",
      "up",
    ]);
    // A given arrow and a frame say nothing of the state; the arrow to write says that it is empty.
    expect(
      laid("en")
        .map((p) => p.look)
        .slice(0, 4),
    ).toEqual(["", "empty", "", ""]);
    expect(laid("ru")[1]).toMatchObject({ label: "стрелка 2", look: "пусто" });
    expect(laid("ru")[2]?.label).toBe("стрелка 3, 2 раза: влево");
    expect(laid("ru")[3]?.label).toBe("стрелка 1 рамки 3, влево");
    // An arrow of a frame has its own cell for its box, inside the frame's.
    const [frame, own] = [laid("en")[2], laid("en")[3]];
    expect(own?.box).toEqual(wide.strip?.items[2]?.cells[0]);
    expect(within(own?.box as never, frame?.box as never)).toBe(true);
    expect(frame?.box.width).toBeGreaterThan(own?.box.width ?? 0);
  });

  test("lay the robot's frame as its part and a part for each of its two arrows", () => {
    const given = optionsOf(robot);
    const laid = flatLayout(robot, PANEL);
    const robots = stripParts(
      given,
      stripAt(robot.sheet, given, stateAfter(robot)),
      laid.strip as never,
      "en",
    );
    expect(robots.map((p) => p.id)).toEqual([
      "arrow-1",
      "arrow-1-1",
      "arrow-1-2",
      "arrow-2",
      "strip-play",
    ]);
    expect(robots.map((p) => p.label)).toEqual([
      "arrow 1, 3 times: up, right",
      "arrow 1 of frame 1, up",
      "arrow 2 of frame 1, right",
      "arrow 2, right",
      "Next arrow",
    ]);
  });

  test("lay no part of the row of options where the strip has none", () => {
    const paths = flat("paths-key-strip");
    const given = optionsOf(paths);
    const laid = flatLayout(paths, PANEL);
    const ids = stripParts(
      given,
      stripAt(paths.sheet, given, stateAfter(paths)),
      laid.strip as never,
      "en",
    ).map((p) => p.id);
    expect(ids).toEqual(["arrow-1", "arrow-2", "arrow-3", "arrow-4", "arrow-5", "strip-play"]);
  });
});

describe("the runs of a frame", () => {
  const key = named("paths-2-key");
  const runParts = (scene: Scene, width: number, lang: "en" | "ru" = "en") => {
    const l = flatLayout(scene, width);
    const options = stripOf(scene) as StripOptions;
    if (l.strip === null) throw new Error("no strip");
    return {
      l,
      parts: stripParts(options, stripAt(scene.sheet, options, stateAfter(scene)), l.strip, lang),
    };
  };

  test("lays each run under its frame, a part of 24 by 24 with its number", () => {
    for (const width of [PANEL, 390, 640]) {
      const { l, parts } = runParts(key, width);
      const runs = parts.filter((p) => p.id.startsWith("run-"));
      expect(runs.map((p) => p.id)).toEqual(["run-2-1", "run-2-2", "run-2-3"]);
      const frame = l.strip?.items[1];
      if (frame === undefined) throw new Error("no frame");
      for (const run of runs) {
        expect(run.box.width).toBe(24);
        expect(run.box.height).toBe(24);
        expect(run.box.y).toBeGreaterThanOrEqual(frame.box.y + frame.box.height);
        expect(within(run.box, { x: 0, y: 0, width, height: l.height })).toBe(true);
      }
      // The runs lie apart, left to right, and centred under the frame.
      const xs = runs.map((p) => p.box.x);
      expect(xs).toEqual([...xs].sort((a, b) => a - b));
      expect((xs[1] ?? 0) - (xs[0] ?? 0)).toBeGreaterThan(24);
      const mid = (b: { x: number; width: number }) => b.x + b.width / 2;
      const first = runs[0]?.box;
      const last = runs[2]?.box;
      if (first === undefined || last === undefined) throw new Error("no runs");
      expect(Math.abs((first.x + last.x + last.width) / 2 - mid(frame.box))).toBeLessThanOrEqual(1);
      // The strip's room ends under the runs.
      expect(l.strip?.bottom).toBeGreaterThanOrEqual(last.y + last.height);
      const numbers = stripFigures(stripOf(key) as StripOptions, l.strip ?? (undefined as never))
        .filter((f) => f.el === "text")
        .map((f) => (f.el === "text" ? f.text : ""));
      expect(numbers).toEqual(["×3", "1", "2", "3"]);
    }
  });

  test("says each run in English and in Russian", () => {
    expect(
      runParts(key, PANEL)
        .parts.filter((p) => p.id.startsWith("run-"))
        .map((p) => p.label),
    ).toEqual(["run 1 of 3 of frame 2", "run 2 of 3 of frame 2", "run 3 of 3 of frame 2"]);
    expect(runParts(key, PANEL, "ru").parts.find((p) => p.id === "run-2-2")?.label).toBe(
      "круг 2 из 3 рамки 2",
    );
  });

  test("keeps a frame of many runs within the panel, the frame centred in their room", () => {
    const scene = read({
      sheet: { rows: 3, cols: 3 },
      view: "flat",
      operations: {
        strip: { from: "A1", arrows: ["right", { repeat: 9, arrows: ["down"] }, "up"], runs: true },
      },
    });
    for (const width of [PANEL, 390, 640]) {
      const { l, parts } = runParts(scene, width);
      const panel = { x: 0, y: 0, width, height: l.height };
      for (const part of parts)
        expect(within(part.box, panel), `${part.id} at ${width}`).toBe(true);
      const runs = parts.filter((p) => p.id.startsWith("run-"));
      expect(runs).toHaveLength(9);
      const frame = l.strip?.items[1]?.box;
      const after = l.strip?.items[2]?.box;
      // The arrow after the frame stands past its runs, not over them.
      const lastRun = runs[8]?.box;
      if (frame === undefined || after === undefined || lastRun === undefined) throw new Error("");
      expect(after.y > lastRun.y || after.x >= lastRun.x + lastRun.width).toBe(true);
    }
  });

  test("keeps the runs of two frames side by side a run's gap apart, each said by its frame", () => {
    const scene = read({
      sheet: { rows: 4, cols: 4 },
      view: "flat",
      operations: {
        strip: {
          from: "A1",
          arrows: [
            { repeat: 3, arrows: ["right"] },
            { repeat: 3, arrows: ["down"] },
          ],
          runs: true,
        },
      },
    });
    const { parts } = runParts(scene, 640);
    const last = parts.find((p) => p.id === "run-1-3");
    const first = parts.find((p) => p.id === "run-2-1");
    if (last === undefined || first === undefined) throw new Error("no runs");
    expect(first.box.y).toBe(last.box.y);
    expect(first.box.x - (last.box.x + last.box.width)).toBeGreaterThanOrEqual(6);
    expect(first.label).toBe("run 1 of 3 of frame 2");
  });

  test("lays no run where the strip does not ask its runs", () => {
    const scene = named("paths-robot-frame-three-times");
    const l = flatLayout(scene, PANEL);
    const options = stripOf(scene) as StripOptions;
    const parts = stripParts(
      options,
      stripAt(scene.sheet, options, stateAfter(scene)),
      l.strip ?? (undefined as never),
      "en",
    );
    expect(parts.some((p) => p.id.startsWith("run-"))).toBe(false);
    expect(l.strip?.items.every((item) => item.runs === undefined)).toBe(true);
  });
});
