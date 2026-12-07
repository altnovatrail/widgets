// The drawing of a line of gears, worked out with no DOM: the gears' sizes and teeth, the row and the
// column on a phone's sheet and the test host's stage, a gear apart, the panel of ways, every gear's
// and every way's target, what each gear shows, the parts with their labels in both languages, and
// the marks on the panel.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import { colors } from "../../kinds/line/things.ts";
import {
  arrow,
  GEAR,
  gearFigures,
  gearSize,
  gearsLayout,
  glyphSize,
  PANEL,
  panelPart,
  panelSign,
  phaseOf,
  shownGears,
  teethOf,
  WAY,
  waySign,
} from "./gears.ts";
import { layout, nearest, placeBox, TARGET } from "./layout.ts";
import { picture, placeLabel, stageParts } from "./picture.ts";
import type { Drawn } from "./shapes.ts";
import { placeRing, splitRuns, stageMarks } from "./showing.ts";
import { text, wayName } from "./text.ts";

const scene = (input: unknown): Scene => {
  const read = line.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};

const folder = join(import.meta.dirname, "../../kinds/line/vectors");
const gearVectors = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .map((file) => ({ file, vector: JSON.parse(readFileSync(join(folder, file), "utf8")) }))
  .filter(({ vector }) => vector.start !== undefined && vector.scene.line.gears !== undefined);

const row = (places: number, gears: object, more: object = {}) =>
  scene({ line: { places, first: 1, gears, ...more }, operations: { turn: {} } });

const looks = (drawn: readonly Drawn[]) => drawn.map((d) => d.look);

/** The phone's sheet beside the tool bar, a phone's width and the test host's. */
const WIDTHS = [298, 390, 640];

describe("a gear", () => {
  test("has teeth about 10 px apart, a multiple of four and at least eight", () => {
    expect(teethOf(41)).toBe(12);
    expect(teethOf(48)).toBe(16);
    expect(teethOf(56)).toBe(16);
    expect(teethOf(10)).toBe(8);
    for (const pitch of [20, 33, 41, 47, 56]) expect(teethOf(pitch) % 4).toBe(0);
  });

  test("reaches past half its pitch, its roots clear of the next one's tips", () => {
    const size = gearSize(41);
    expect(size.outer).toBeGreaterThan(41 / 2);
    expect(size.outer + size.root + GEAR.clearance).toBeCloseTo(41, 6);
    expect(size.hub).toBeCloseTo(GEAR.hub * 41, 6);
    expect(size.hub).toBeLessThan(size.root);
  });

  test("meshes with the next: every other one turned half a tooth", () => {
    expect(phaseOf(0, 12)).toBe(0);
    expect(phaseOf(1, 12)).toBeCloseTo(Math.PI / 12, 9);
    expect(phaseOf(2, 12)).toBe(0);
  });
});

describe("the gears' layout", () => {
  test("lays a row of seven on a phone's sheet at a pitch of 38, each 44 across its teeth, its rings within the stage", () => {
    const laid = gearsLayout(row(7, { driver: 1, way: "clockwise" }).line, 298);
    expect(laid.size.pitch).toBeCloseTo(38.4, 1);
    expect(2 * laid.size.outer).toBeCloseTo(43.7, 1);
    expect((laid.centres[0]?.x ?? 0) - laid.size.outer).toBeGreaterThanOrEqual(GEAR.edge - 1e-9);
    expect((laid.centres[6]?.x ?? 0) + laid.size.outer).toBeLessThanOrEqual(298 - GEAR.edge + 1e-9);
  });

  test("lays a row of six there at a pitch of 45, and any row at most 56 apart", () => {
    expect(gearsLayout(row(6, { driver: 1 }).line, 298).size.pitch).toBeCloseTo(44.6, 1);
    expect(gearsLayout(row(6, { driver: 1 }).line, 640).size.pitch).toBe(GEAR.most);
  });

  test("keeps a gear apart 12 px farther from the next, its teeth not meeting", () => {
    const laid = gearsLayout(row(6, { driver: 1, apart: [5] }).line, 640);
    const [e, f] = [laid.centres[4]?.x ?? 0, laid.centres[5]?.x ?? 0];
    const [d] = [laid.centres[3]?.x ?? 0];
    expect(e - d).toBeCloseTo(laid.size.pitch, 6);
    expect(f - e).toBeCloseTo(laid.size.pitch + GEAR.apart, 6);
    expect(f - e).toBeGreaterThan(2 * laid.size.outer);
    const narrow = gearsLayout(row(6, { driver: 1, apart: [5] }).line, 298);
    expect((narrow.centres[5]?.x ?? 0) + narrow.size.outer).toBeLessThanOrEqual(298);
  });

  test("lays a column from the bottom at a pitch of 56 in the stage's middle", () => {
    const column = scene({
      line: { places: 4, first: 1, vertical: true, gears: { driver: 4 } },
      operations: { turn: {} },
    });
    const laid = gearsLayout(column.line, 298);
    expect(laid.size.pitch).toBe(56);
    expect(laid.centres.map((c) => c.x)).toEqual([149, 149, 149, 149]);
    expect((laid.centres[0]?.y ?? 0) - (laid.centres[1]?.y ?? 0)).toBeCloseTo(56, 6);
    const l = layout(column.line, 298);
    expect(l.shape).toBe("upright");
    expect(l.spots[0]?.normal).toEqual({ x: 1, y: 0 });
  });

  test("puts the panel of ways under the gears: three cells of 46 by 40, centred", () => {
    const laid = gearsLayout(row(7, { driver: 1 }).line, 298);
    expect(laid.ways.cells).toHaveLength(3);
    for (const cell of laid.ways.cells) {
      expect(cell.width).toBe(WAY.width);
      expect(cell.height).toBe(WAY.height);
      expect(cell.y).toBeGreaterThan((laid.centres[0]?.y ?? 0) + laid.size.outer);
    }
    expect(laid.ways.box.x + laid.ways.box.width / 2).toBeCloseTo(149, 6);
    expect(laid.height).toBe(laid.ways.bottom);
  });

  test("writes the places' numbers under the gears only where they have no letters", () => {
    const plain = layout(row(3, { driver: 1 }).line, 298);
    expect(plain.labelled).toEqual([true, true, true]);
    expect(plain.numberOff).toBeGreaterThan(plain.gear?.outer ?? 0);
    const lettered = layout(
      row(2, { driver: 1, looks: [{ letter: "A" }, { letter: "B" }] }).line,
      298,
    );
    expect(lettered.labelled).toEqual([false, false]);
  });

  test("gives every gear of every vector a target its pitch on a side, 24 or more, and a touch on it", () => {
    expect(gearVectors.length).toBeGreaterThan(10);
    for (const { vector } of gearVectors) {
      const read = scene(vector.scene);
      for (const width of WIDTHS) {
        const l = layout(read.line, width);
        l.spots.forEach((spot, i) => {
          const box = placeBox(l, i);
          expect(box.width).toBeGreaterThanOrEqual(TARGET);
          expect(box.height).toBe(box.width);
          expect(nearest(l, spot.at)).toBe(i);
        });
        for (const cell of l.ways?.cells ?? []) expect(cell.width).toBeGreaterThanOrEqual(TARGET);
      }
    }
  });
});

describe("what a gear shows", () => {
  const key = scene({
    line: {
      places: 4,
      first: 1,
      gears: {
        driver: 1,
        way: "clockwise",
        apart: [3],
        looks: [
          { color: "blue", letter: "A" },
          { color: "orange", letter: "B" },
          { letter: "C" },
          { letter: "D" },
        ],
      },
    },
    operations: { turn: {} },
    goal: { gears: { way: 4 } },
  });
  const state = { posts: [], turns: { "2": "anticlockwise", "4": "still" } };

  test("is its colour, its letter or the goal's \"?\", the way marked and the driver's way", () => {
    const shown = picture(key, state);
    const gears = shownGears(shown.gears, layout(key.line, 640));
    expect(gears.map((g) => g.glyph)).toEqual(["A", "B", "C", "?"]);
    expect(gears.map((g) => g.color)).toEqual(["blue", "orange", undefined, undefined]);
    expect(gears.map((g) => g.mark)).toEqual([undefined, "anticlockwise", undefined, "still"]);
    expect(gears.map((g) => g.driver)).toEqual(["clockwise", undefined, undefined, undefined]);
    expect(shownGears(null, layout(key.line, 640))).toEqual([]);
  });

  test("lays its body, hub, mark, letter and the driver's arrow or knob", () => {
    const shown = picture(key, state);
    const [a, b, , d] = shownGears(shown.gears, layout(key.line, 640));
    expect(looks(gearFigures(a as never))).toEqual([
      "gear-body p-blue",
      "gear-hub",
      "gear-letter",
      "driver",
      "driver-head",
    ]);
    expect(looks(gearFigures(b as never))).toEqual([
      "gear-body p-orange",
      "gear-hub",
      "turn-mark",
      "turn-mark-head",
      "gear-letter",
    ]);
    expect(looks(gearFigures(d as never))).toEqual([
      "gear-body",
      "gear-hub",
      "turn-mark-head",
      "turn-mark-head",
      "gear-letter",
    ]);
    const untold = row(3, { driver: 2 });
    const knobbed = shownGears(picture(untold, { posts: [] }).gears, layout(untold.line, 640));
    expect(looks(gearFigures(knobbed[1] as never))).toEqual(["gear-body", "gear-hub", "gear-knob"]);
  });

  test("writes a letter smaller where a mark goes round it", () => {
    expect(glyphSize("A", 16, undefined)).toBe(18);
    expect(glyphSize("AB", 12, "clockwise")).toBeLessThan(glyphSize("AB", 12, undefined));
    expect(glyphSize("WW", 4, "still")).toBe(8);
  });

  test("draws a way's arrow with its tip where the arc ends, mirrored for anticlockwise", () => {
    const [arc, head] = arrow("driver", { x: 0, y: 0 }, 10, 0, Math.PI / 2, 4);
    expect(arc?.look).toBe("driver");
    expect(head?.look).toBe("driver-head");
    expect(head?.el === "path" && head.d.startsWith("M 0 10")).toBe(true);
    const clockwise = waySign("s", "clockwise", { x: 50, y: 50 }, 32);
    const anticlockwise = waySign("s", "anticlockwise", { x: 50, y: 50 }, 32);
    expect(clockwise[0]?.el === "path" && clockwise[0].d.includes(" 0 1 1 ")).toBe(true);
    expect(anticlockwise[0]?.el === "path" && anticlockwise[0].d.includes(" 0 1 0 ")).toBe(true);
    expect(looks(waySign("s", "still", { x: 0, y: 0 }, 20))).toEqual(["s-head", "s-head"]);
    expect(looks(panelSign("still", { x: 0, y: 0 }))).toEqual([
      "way-gear",
      "way-sign-head",
      "way-sign-head",
    ]);
  });
});

describe("the parts of a line of gears", () => {
  const scene3 = scene({
    line: {
      places: 3,
      first: 1,
      gears: {
        driver: 1,
        way: "clockwise",
        apart: [2],
        looks: [{ color: "green" }, { color: "white" }, { color: "red" }],
      },
    },
    operations: { turn: {} },
    goal: { gears: { way: 3 } },
  });

  test("are each gear, its box round its teeth, and the panel with each way", () => {
    const shown = picture(scene3, { posts: [], turns: { "2": "anticlockwise" } });
    const l = layout(scene3.line, 640);
    const parts = stageParts(shown, l, "en");
    expect(parts.map((p) => p.id)).toEqual([
      "1",
      "2",
      "3",
      "ways",
      "way-clockwise",
      "way-anticlockwise",
      "way-still",
    ]);
    const outer = l.gear?.outer ?? 0;
    expect(parts[0]?.box.width).toBeCloseTo(2 * outer, 6);
    expect(parts[1]?.look).toBe("anticlockwise");
    expect(parts[4]?.box).toEqual(l.ways?.cells[0]);
    expect(parts.slice(4).map((p) => p.label)).toEqual(["Clockwise", "Anticlockwise", "Still"]);
    expect(PANEL.map((_, i) => panelPart(i))).toEqual(parts.slice(4).map((p) => p.id));
  });

  test("say each gear's name, colour and what it does, in English and Russian", () => {
    const shown = picture(scene3, { posts: [], turns: { "2": "anticlockwise" } });
    expect(placeLabel(shown, 1, "en")).toBe("Gear 1, green: turns clockwise, as given");
    expect(placeLabel(shown, 2, "en")).toBe(
      "Gear 2, white: marked anticlockwise, does not touch the next",
    );
    expect(placeLabel(shown, 3, "en")).toBe("Gear 3, red: which way it turns is asked");
    expect(placeLabel(shown, 1, "ru")).toBe(
      "Шестерня 1, зелёная: крутится по часовой стрелке, так дано",
    );
    expect(placeLabel(shown, 2, "ru")).toBe(
      "Шестерня 2, белая: отмечено: против часовой стрелки, не касается следующей",
    );
    const untold = row(2, { driver: 2, looks: [{ letter: "A" }, { letter: "B" }] });
    const quiet = picture(untold, { posts: [] });
    expect(placeLabel(quiet, 1, "en")).toBe("Gear A");
    expect(placeLabel(quiet, 2, "ru")).toBe(
      "Шестерня B: крутит остальные, в какую сторону — не сказано",
    );
    expect(wayName("still", "ru", true)).toBe("Не крутится");
  });

  test("take the marks: a way ringed in its cell, the panel outlined, neighbouring gears grouped", () => {
    const shown = picture(scene3, { posts: [] });
    const l = layout(scene3.line, 640);
    const laid = stageMarks(shown, l, [
      { id: "way-still", kind: "highlight" },
      { id: "ways", kind: "lesson" },
      { id: "1", kind: "highlight" },
      { id: "2", kind: "highlight" },
      { id: "3", kind: "cursor" },
    ]);
    const cell = l.ways?.cells[2];
    expect(laid[0]).toEqual({
      kind: "highlight",
      ring: {
        at: { x: (cell?.x ?? 0) + WAY.width / 2, y: (cell?.y ?? 0) + WAY.height / 2 },
        r: 17 + WAY.sign / 2 - 8,
      },
    });
    expect("outline" in (laid[1] ?? {})).toBe(true);
    expect(laid.filter((mark) => "outline" in mark)).toHaveLength(2);
    expect(laid.at(-1)).toMatchObject({
      kind: "cursor",
      ring: { r: (l.gear?.outer ?? 0) + 10 },
    });
  });
});

describe("the marks round gears", () => {
  test("stand 2 px a kind past the tips, the cursor's within the row's edge, the hint a dot", () => {
    const l = layout(row(7, { driver: 1 }).line, 298);
    const outer = l.gear?.outer ?? 0;
    expect(placeRing(l, "outcome")).toBeCloseTo(outer + 2, 9);
    expect(placeRing(l, "cursor")).toBeCloseTo(outer + 10, 9);
    expect(placeRing(l, "hint")).toBe(5);
    expect((l.spots[0]?.at.x ?? 0) - placeRing(l, "cursor") - 1.5).toBeGreaterThan(0);
    const fence = scene({ line: { places: 3 }, operations: { post: {} } });
    expect(placeRing(layout(fence.line, 298), "cursor")).toBe(20);
  });

  test("group a run of gears but never across a gap", () => {
    expect(splitRuns([[0, 5]], new Set([2]))).toEqual([
      [0, 2],
      [3, 5],
    ]);
    expect(splitRuns([[0, 3]], new Set([0, 2]))).toEqual([[1, 2]]);
    expect(splitRuns([[0, 1]], new Set([0]))).toEqual([]);
    expect(splitRuns([[5, 1]], new Set())).toEqual([[5, 1]]);
    const apart = row(6, { driver: 1, apart: [5] });
    const laid = stageMarks(picture(apart, { posts: [] }), layout(apart.line, 640), [
      { id: "4", kind: "highlight" },
      { id: "5", kind: "highlight" },
      { id: "6", kind: "highlight" },
    ]);
    expect(laid.map((mark) => ("outline" in mark ? "outline" : "ring"))).toEqual([
      "outline",
      "ring",
    ]);
  });

  test("say the stage a row or a column of gears, the gap only where one is drawn", () => {
    const said = text("en");
    expect(said.gears(6, false, true)).toBe(
      "A row of 6 gears, each touching the next but where a gap is drawn.",
    );
    expect(said.gears(1, true, false)).toBe("A column of 1 gear.");
    expect(text("ru").gears(4, true, false)).toBe(
      "Столбик из 4 шестерён, каждая касается следующей.",
    );
    expect(text("ru").gears(21, false, true)).toBe(
      "Ряд из 21 шестерни, каждая касается следующей, кроме нарисованного промежутка.",
    );
  });
});

describe("the gears' look", () => {
  const css = readFileSync(join(import.meta.dirname, "style.css"), "utf8");

  test("paints a gear in every colour of things, the gears' own grey in either theme", () => {
    for (const color of colors) expect(css).toMatch(new RegExp(`\\.gear \\.p-${color} \\{`));
    expect(css.match(/--gear: #/g)).toHaveLength(2);
    for (const look of ["gear-body", "gear-hub", "gear-letter", "gear-knob", "driver", "turn-mark"])
      expect(css).toContain(`.${look}`);
  });
});
