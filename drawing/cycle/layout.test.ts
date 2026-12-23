// Where the panel of cycle lays a dial: the key of the lesson on a phone's panel, its clock
// and its buttons in the sheet's sight, at the brief's sizes on an iPad's and the test host's width, stepping nowhere as the width grows; rows too long
// for a phone in two lines; the buttons' room kept under the clock a goal counts from as under a
// clock that turns; the three faces, the four numbers of a small clock, a "?"
// and hands swapped; a clock to choose as one part; and, on every scene vector of a dial at every
// width, every part within the panel, the frames of no two gaps overlapping, no clock's parts
// overlapping another's, the buttons and the clocks to choose a finger's targets, and every
// outline one the protocol takes; the bare panel of a scene the dial does not lay; and the clocks
// to choose a lesson's step hides, unlaid, their room kept among the clocks shown and gone at the
// panel's bottom.
import { describe, expect, test } from "vitest";
import { hourAfter } from "../../kinds/cycle/dial.ts";
import { overlap as polygonsOverlap } from "../../template/outline.ts";
import { reckon } from "../cards/picture.ts";
import { type Box, boxAround } from "../frame.ts";
import type { Drawn } from "../line/shapes.ts";
import { jsonIn } from "../vectors.fixture.ts";
import {
  BUTTON,
  buttonParts,
  clockParts,
  handParts,
  handsAt,
  hopFigure,
  type LaidClock,
  type Layout,
  layout,
  linesOf,
  onDial,
  SHARES,
  SIZED,
  SIZES,
  sizesAt,
  TARGET,
  unlaid,
} from "./layout.ts";
import {
  dialOf,
  expectOutlines,
  named,
  overlap,
  PANEL,
  vectors,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const folder = new URL("../../kinds/cycle/vectors/", import.meta.url);

const clockIn = (l: Layout, id: string): LaidClock => {
  const c = l.clocks.find((laid) => laid.clock.id === id);
  if (c === undefined) throw new Error(`no clock ${id}`);
  return c;
};

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

/** Every part of a clock at its start, as the panel reports it. */
const partsOf = (c: LaidClock) => [
  ...clockParts(c, "en"),
  ...handParts(c, c.clock.time, "en"),
  ...buttonParts(c, "en"),
];

/** The box round every part of a clock and its label's room. */
const extent = (c: LaidClock): Box =>
  boxAround(
    partsOf(c).flatMap(({ box }) => [
      { x: box.x, y: box.y },
      { x: box.x + box.width, y: box.y + box.height },
    ]),
    0,
  );

describe("the key of the lesson", () => {
  const scene = named("cycle-lesson-key");

  test("is laid on a phone's panel with the clock and its buttons in sight: clock A 185 across over three of 91", () => {
    const l = layout(scene, PANEL);
    expect(l.device).toBe("phone");
    const a = clockIn(l, "A");
    expect(a.size).toBe(185);
    expect(a.centre.x).toBe(149);
    expect(a.centre.y).toBeCloseTo(8 + 1.16 * 92.5);
    // Its numbers 13 px on a ring of radius 72, each hour's box a finger's target of 24 on a side; the
    // clocks to choose write 12, 3, 6 and 9 alone, at 12 px.
    const nine = a.hours[8];
    expect(nine?.hour).toBe(9);
    expect(distance(nine?.at ?? a.centre, a.centre)).toBeCloseTo(0.39 * 185);
    expect(nine?.box.width).toBeGreaterThanOrEqual(TARGET);
    expect(
      l.figures
        .filter((f) => f.look === "number")
        .map((f) => f.el === "text" && Math.round(f.size)),
    ).toEqual(Array.from({ length: 12 }, () => 13).concat(Array.from({ length: 12 }, () => 12)));
    const small = ["x", "y", "z"].map((id) => clockIn(l, id));
    expect(small.map((c) => Math.round(c.size))).toEqual([91, 91, 91]);
    expect(new Set(small.map((c) => c.centre.y)).size).toBe(1);
    expect(Math.round(l.height)).toBe(355);
  });

  test("frames each gap from the numbers' inner edge to 8 hundredths past the rim, about 34 along the ring", () => {
    const a = clockIn(layout(scene, PANEL), "A");
    const inner = 0.355 * 185;
    const outer = 0.58 * 185;
    const gap = a.gaps[8];
    expect(gap?.from).toBe(9);
    const corners = gap?.corners ?? [];
    const sides = corners.map((p, i) => distance(p, corners[(i + 1) % 4] ?? p));
    expect(sides[0]).toBeCloseTo(2 * inner * Math.sin(Math.PI / 12));
    expect(sides[1]).toBeCloseTo(outer - inner);
    // Its middle on the line from the hub halfway between 9 and 10.
    const centre = corners.reduce((m, p) => ({ x: m.x + p.x / 4, y: m.y + p.y / 4 }), {
      x: 0,
      y: 0,
    });
    expect(distance(centre, a.centre)).toBeCloseTo((inner + outer) / 2);
    expect(Math.atan2(centre.x - a.centre.x, a.centre.y - centre.y)).toBeCloseTo(
      (9.5 * Math.PI) / 6 - 2 * Math.PI,
    );
  });

  test("lays A's two buttons in the corners at its foot, 44 by 36, clear of its round, and reports them", () => {
    const l = layout(scene, PANEL);
    const a = clockIn(l, "A");
    const label = a.label;
    expect(label?.text).toBe("A");
    const { back, on } = a.buttons as NonNullable<LaidClock["buttons"]>;
    expect(back).toMatchObject({ width: 44, height: 36 });
    expect(back.x + back.width - a.centre.x).toBeCloseTo(a.centre.x - on.x);
    // Its foot is the round's with the room of the hops' numbers, over the label and in sight.
    expect(on.y + on.height).toBeCloseTo(a.centre.y + 0.58 * 185);
    expect(on.y + on.height).toBeLessThan(230);
    expect(label?.at.y).toBeGreaterThan(on.y + on.height);
    expect(distance({ x: on.x, y: on.y }, a.centre)).toBeGreaterThanOrEqual(0.58 * 185 + 3 - 1e-9);
    // Beside another clock they stay under their own.
    const two = clockIn(layout(named("clocks-woods-walk-how-long"), PANEL), "A");
    expect(two.buttons?.on.y).toBeGreaterThan(two.label?.at.y ?? 0);
    expect(buttonParts(a, "en").map((p) => [p.id, p.label])).toEqual([
      ["A-back", "Clock A, 1 hour back"],
      ["A-on", "Clock A, 1 hour on"],
    ]);
    expect(l.figures.filter((f) => f.el === "text" && f.look === "button-face")).toHaveLength(2);
  });

  test("is laid on an iPad's sheet and the test host at the brief's iPad sizes: A 220 across, three of 150, 513 high", () => {
    for (const width of [SIZED.wide, 640]) {
      const l = layout(scene, width);
      expect(l.device).toBe("ipad");
      expect(clockIn(l, "A").size).toBe(220);
      expect(["x", "y", "z"].map((id) => clockIn(l, id).size)).toEqual([150, 150, 150]);
      expect(Math.round(l.height)).toBe(513);
    }
  });

  test("steps nowhere as the width grows from a phone's panel past an iPad's: no clock, room or height jumps", () => {
    for (const file of ["cycle-lesson-key", "cycle-lesson-riddle", "cycle-lesson-fork"]) {
      let before = layout(named(file), PANEL);
      for (let width = PANEL + 1; width <= 1200; width++) {
        const l = layout(named(file), width);
        const sizes = l.clocks.map((c, i) => c.size - (before.clocks[i] as LaidClock).size);
        expect(Math.max(...sizes.map(Math.abs)), `${file} at ${width}`).toBeLessThan(0.5);
        expect(Math.abs(l.height - before.height), `${file} at ${width}`).toBeLessThan(0.6);
        for (const [i, c] of l.clocks.entries()) {
          const was = before.clocks[i]?.buttons?.on;
          if (c.buttons === null || was === undefined) continue;
          // The buttons go down from the corners to under the clock, a little a pixel.
          expect(Math.abs(c.buttons.on.y - was.y), `${file} at ${width}`).toBeLessThan(0.6);
          expect(
            Math.abs(
              c.buttons.on.x - c.centre.x - (was.x - (before.clocks[i] as LaidClock).centre.x),
            ),
            `${file} at ${width}`,
          ).toBeLessThan(6);
        }
        before = l;
      }
    }
    expect(sizesAt(PANEL)).toEqual({ ...SIZES.phone, across: [185, 140, 92, 130, 110] });
    expect(sizesAt(2000)).toEqual(SIZES.ipad);
  });

  test("names its parts as the kind does, a clock to choose by its whole face alone", () => {
    const l = layout(scene, PANEL);
    const a = clockIn(l, "A");
    const ids = partsOf(a).map((p) => p.id);
    expect(ids.slice(0, 3)).toEqual(["A", "A-1", "A-2"]);
    expect(ids).toContain("A-12-1");
    expect(ids).toContain("A-9-10");
    expect(ids.slice(-4)).toEqual(["A-short", "A-long", "A-back", "A-on"]);
    expect(ids).toHaveLength(1 + 12 + 12 + 2 + 2);
    const y = clockIn(l, "y");
    expect(partsOf(y).map((p) => [p.id, p.label])).toEqual([["y", "Clock y, 1:30"]]);
    expect(y.box.width).toBeGreaterThanOrEqual(TARGET);
    expect(clockParts(a, "ru")[0]?.label).toBe("Часы A, 9:30");
    expect(clockParts(a, "ru")[9]?.label).toBe("Часы A, 9");
    expect(clockParts(a, "en")[21]?.label).toBe("Clock A, 9–10");
    expect(handParts(a, [9, 30], "ru").map((p) => p.label)).toEqual([
      "Часы A, короткая стрелка",
      "Часы A, длинная стрелка",
    ]);
  });

  test("keeps every hour where it stands whether A turns or only the goal counts from it", () => {
    const json = jsonIn(folder, "cycle-lesson-key");
    const operations = json.operations as Record<string, unknown>;
    const first = dialOf({ ...json, operations: { choose: operations.choose } });
    const taps = layout(scene, PANEL);
    const pen = layout(first, PANEL);
    expect(pen.height).toBe(taps.height);
    expect(pen.clocks.map((c) => c.hours.map((h) => h.box))).toEqual(
      taps.clocks.map((c) => c.hours.map((h) => h.box)),
    );
    expect(clockIn(pen, "A").buttons).toEqual(clockIn(taps, "A").buttons);
    expect(buttonParts(clockIn(pen, "A"), "en")).toEqual([]);
    expect(pen.figures.some((f) => f.look === "button")).toBe(false);
    expect(pen.figures).toEqual(taps.figures.filter((f) => !f.look.startsWith("button")));
  });
});

describe("the riddle", () => {
  test("keeps the room of the buttons under R, whose hours the goal counts, and draws none", () => {
    const l = layout(named("cycle-lesson-riddle"), PANEL);
    const r = clockIn(l, "R");
    expect(r.turns).toBe(false);
    expect(r.buttons).not.toBeNull();
    expect(buttonParts(r, "en")).toEqual([]);
    expect(l.height).toBe(layout(named("cycle-lesson-key"), PANEL).height);
  });

  test("keeps none under a clock a goal reads, nor under one only to look at", () => {
    const l = layout(named("cycle-read-choose"), PANEL);
    expect(l.clocks.every((c) => c.buttons === null)).toBe(true);
    expect(
      layout(named("clocks-lamb-feeds-row"), PANEL).clocks.every((c) => c.buttons === null),
    ).toBe(true);
  });
});

describe("the clocks to choose a lesson's step hides", () => {
  const key = named("cycle-lesson-key");

  test("are not laid nor drawn, and every clock shown lies where it lies with nothing hidden", () => {
    for (const width of [PANEL, 640]) {
      const all = layout(key, width);
      const some = layout(key, width, ["y"]);
      expect(some.clocks.map((c) => c.clock.id)).toEqual(["A", "x", "z"]);
      for (const c of some.clocks) expect(c, c.clock.id).toEqual(clockIn(all, c.clock.id));
      // y's room stays empty between x and z: the line keeps its height.
      expect(some.height).toBe(all.height);
      const y = clockIn(all, "y");
      const inY = (f: Layout["figures"][number]) =>
        "cx" in f
          ? f.cx === y.centre.x && f.cy === y.centre.y
          : "x" in f &&
            Math.abs(f.x - y.centre.x) < y.size / 2 &&
            Math.abs(f.y - y.centre.y) < y.size / 2;
      expect(some.figures.filter(inY)).toEqual([]);
      expect(all.figures.filter(inY).length).toBeGreaterThan(0);
      for (const f of some.figures) expect(all.figures).toContainEqual(f);
    }
  });

  test("hidden whole on the bottom line take no room: the panel ends under the clock above", () => {
    for (const width of [PANEL, 640]) {
      const all = layout(key, width);
      const none = layout(key, width, ["x", "y", "z"]);
      const a = clockIn(all, "A");
      expect(none.clocks).toEqual([a]);
      const buttons = a.buttons as NonNullable<LaidClock["buttons"]>;
      const s = sizesAt(width);
      const written = a.centre.y + 0.58 * a.size + 1.5 * s.label;
      expect(none.height).toBeCloseTo(Math.max(written, buttons.back.y + BUTTON.height) + s.top);
      expect(none.height).toBeLessThan(all.height);
      // A clock that is no clock to choose never hides.
      expect(layout(key, width, ["A", "A-9", "w"])).toEqual(all);
    }
    // Above a clock shown, a line hidden whole keeps its room.
    const json = jsonIn(folder, "cycle-lesson-riddle");
    const turned = dialOf({
      ...json,
      dial: { ...(json.dial as object), rows: [["p", "q", "s"], ["R"]] },
    });
    const over = layout(turned, PANEL, ["p", "q", "s"]);
    expect(over.clocks).toEqual([clockIn(layout(turned, PANEL), "R")]);
    expect(over.height).toBe(layout(turned, PANEL).height);
  });
});

describe("rows on a phone", () => {
  test("go on in a second line past three: four as two and two, five as three and two", () => {
    expect(linesOf(["a", "b", "c", "d"], 3)).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
    expect(linesOf(["a", "b", "c", "d", "e"], 3)).toEqual([
      ["a", "b", "c"],
      ["d", "e"],
    ]);
    expect(linesOf(["a", "b", "c", "d", "e"], 5)).toEqual([["a", "b", "c", "d", "e"]]);
    const row = layout(named("clocks-lamb-feeds-row"), PANEL);
    expect(new Set(row.clocks.map((c) => c.centre.y)).size).toBe(2);
    expect(new Set(row.clocks.map((c) => c.size)).size).toBe(1);
    const five = layout(named("clocks-train-half-past-six"), PANEL);
    expect(five.clocks.map((c) => Math.round(c.centre.y))).toEqual([54, 54, 54, 178, 178]);
    expect(layout(named("clocks-train-half-past-six"), 640).clocks.map((c) => c.size)).toEqual([
      110, 110, 110, 110, 110,
    ]);
  });

  test("lay two clocks with their gaps smaller than the brief's 140, so that the frames fit", () => {
    const l = layout(named("clocks-band-plays-how-long"), PANEL);
    const [a, b] = l.clocks;
    expect(a?.size).toBeLessThan(140);
    expect(overlap(extent(a as LaidClock), extent(b as LaidClock))).toBe(false);
  });
});

describe("the faces", () => {
  const dial = (face: string, time = "3:00", extra: object = {}) =>
    dialOf({ dial: { face, clocks: [{ id: "A", time, ...extra }], rows: [["A"]] } });
  const looks = (l: Layout, look: string) => l.figures.filter((f) => f.look === look);

  test("write every number, only 12, 3, 6 and 9, or none, and mark every hour", () => {
    const counts = ["numbers", "quarters", "ticks"].map((face) => {
      const l = layout(dial(face), PANEL);
      return [looks(l, "number").length, looks(l, "tick").length];
    });
    expect(counts).toEqual([
      [12, 12],
      [4, 12],
      [0, 12],
    ]);
    const quarters = clockIn(layout(dial("quarters"), PANEL), "A");
    expect(quarters.hours.filter((h) => h.written).map((h) => h.hour)).toEqual([3, 6, 9, 12]);
    // An hour with no number is boxed inside the rim, as far as the middle of its mark.
    const one = quarters.hours[0];
    expect(distance(one?.at ?? quarters.centre, quarters.centre)).toBeCloseTo(0.405 * 185);
  });

  test("lay every hour's mark clear of its number, a clock to choose on a phone's too", () => {
    for (const width of WIDTHS) {
      for (const c of layout(named("cycle-lesson-key"), width).clocks) {
        const size = Math.max(12, SHARES.number * c.size);
        for (const hour of SHARES.number * c.size < 12 ? [9, 12] : [9, 10, 11, 12]) {
          const angle = (hour * Math.PI) / 6;
          // How far the number's digits, 0.72 of their size high, reach out toward the mark.
          const reach =
            (Math.abs(Math.sin(angle)) * 0.57 * String(hour).length * size) / 2 +
            (Math.abs(Math.cos(angle)) * 0.72 * size) / 2;
          expect(SHARES.ring * c.size + reach, `${c.clock.id} ${hour} at ${width}`).toBeLessThan(
            SHARES.mark.from * c.size,
          );
        }
      }
    }
  });

  test("write only 12, 3, 6 and 9 on a clock too small for twelve numbers of 12 px, nothing else moved", () => {
    const row = dialOf({
      dial: {
        face: "numbers",
        clocks: [
          { id: "A", time: "3:00" },
          { id: "B", time: "4:00" },
        ],
        rows: [["A", "B"]],
      },
    });
    const at = (width: number) => {
      const l = layout(row, width);
      return { l, a: clockIn(l, "A"), numbers: looks(l, "number") as (Drawn & { text: string })[] };
    };
    // Two in a line grow from 140 to 200 across: twelve numbers stand from the first width that
    // gives each its 12 px.
    const step = Array.from({ length: 333 }, (_, i) => 298 + i).find(
      (width) => SHARES.number * at(width).a.size >= 12,
    ) as number;
    const [under, over] = [at(step - 1), at(step)];
    expect(under.numbers.map((n) => n.text)).toEqual(["3", "6", "9", "12", "3", "6", "9", "12"]);
    expect(over.numbers).toHaveLength(24);
    for (const { l } of [under, over]) expect(looks(l, "tick")).toHaveLength(24);
    for (const [i, hour] of over.a.hours.entries()) {
      const was = under.a.hours[i] as (typeof under.a.hours)[number];
      expect(distance(hour.at, was.at), `hour ${hour.hour}`).toBeLessThan(0.5);
      expect(Math.abs(hour.box.width - was.box.width)).toBeLessThan(0.1);
    }
    for (const [i, gap] of over.a.gaps.entries()) {
      expect(distance(gap.box, under.a.gaps[i]?.box ?? gap.box)).toBeLessThan(0.5);
    }
    expect(partsOf(over.a).map((p) => p.label)).toEqual(partsOf(under.a).map((p) => p.label));
  });

  test("write no number under 12 px on any scene at any width", { timeout: 60_000 }, () => {
    for (const { file, scene } of vectors) {
      for (const width of WIDTHS) {
        for (const n of looks(layout(scene, width), "number") as (Drawn & { size: number })[]) {
          expect(n.size, `${file} at ${width}`).toBeGreaterThanOrEqual(12);
        }
      }
    }
  });

  test('lay a "?" at the hub of a clock with no hands, which reports none', () => {
    const l = layout(dial("numbers", "?"), PANEL);
    expect(looks(l, "asked")).toHaveLength(1);
    expect(handParts(clockIn(l, "A"), null, "en")).toEqual([]);
    expect(clockParts(clockIn(l, "A"), "en")[0]?.label).toBe("Clock A, ?");
  });

  test("point the hands as a child reads them, and swapped where the scene says", () => {
    const a = clockIn(layout(dial("numbers", "9:30"), PANEL), "A");
    const tips = handsAt(a, [9, 30]);
    // The long hand down at 6; the short hand halfway between 9 and 10.
    expect(tips.long.x).toBeCloseTo(a.centre.x);
    expect(tips.long.y).toBeCloseTo(a.centre.y + 0.33 * 185);
    const angle = Math.atan2(tips.short.x - a.centre.x, a.centre.y - tips.short.y);
    expect(angle).toBeCloseTo((9.5 * Math.PI) / 6 - 2 * Math.PI);
    const s = clockIn(layout(dial("numbers", "6:00", { swapped: true }), PANEL), "A");
    const swapped = handsAt(s, [6, 0]);
    expect(swapped.short.x).toBeCloseTo(s.centre.x);
    expect(swapped.short.y).toBeCloseTo(s.centre.y - 0.22 * 185);
    expect(swapped.long.y).toBeCloseTo(s.centre.y + 0.33 * 185);
    expect(clockParts(s, "en")[0]?.label).toBe("Clock A, 6:00, hands swapped");
  });

  test("lay a clock's label under it in the room of its cell, and none where it has none", () => {
    const l = layout(dial("numbers", "3:00", { label: "Tess's clock" }), PANEL);
    const a = clockIn(l, "A");
    expect(a.label?.at.y).toBeGreaterThan(a.box.y + a.box.height);
    expect(a.label?.room).toBeCloseTo(1.16 * 185);
    expect(clockIn(layout(dial("numbers"), PANEL), "A").label).toBeNull();
  });

  test("write a long label smaller, within its cell", () => {
    const label = "Granny's kitchen clock";
    const three = dialOf({
      dial: {
        face: "numbers",
        clocks: ["a", "b", "c"].map((id) => ({ id, time: "3:00", label })),
        rows: [["a", "b", "c"]],
      },
      operations: { choose: { among: ["a", "b", "c"] } },
    });
    for (const c of layout(three, PANEL).clocks) {
      expect(c.label?.size).toBeLessThan(SIZES.phone.label);
      expect(reckon(label) * (c.label?.size ?? 0)).toBeLessThanOrEqual((c.label?.room ?? 0) + 1e-9);
    }
  });
});

describe("a panel too narrow for its clocks", () => {
  test("lays them smaller, never at no size", () => {
    const l = layout(named("cycle-lesson-key"), 120);
    expect(l.clocks.every((c) => c.size > 0 && c.size < 100)).toBe(true);
    const none = layout(named("cycle-lesson-key"), 0);
    expect(none.clocks.every((c) => c.size >= 1)).toBe(true);
    // Its buttons stay a finger's targets.
    for (const button of none.clocks.flatMap((c) => buttonParts(c, "en"))) {
      expect(button.box.width).toBe(TARGET);
    }
  });
});

describe("every scene vector of a dial", () => {
  test("is read and laid", () => {
    expect(vectors.length).toBeGreaterThanOrEqual(40);
  });

  for (const { file, scene } of vectors) {
    for (const width of WIDTHS) {
      test(`${file} at ${width}: every part within the panel, no frames overlapping, targets a finger taps`, () => {
        const l = layout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        const parts = l.clocks.flatMap(partsOf);
        expect(new Set(parts.map((p) => p.id)).size).toBe(parts.length);
        for (const part of parts) expect(within(part.box, panel), `${part.id}`).toBe(true);
        expectOutlines(parts, `${file} at ${width}`);
        for (const c of l.clocks) {
          for (const [i, gap] of c.gaps.entries()) {
            const along = distance(gap.corners[0] ?? c.centre, gap.corners[1] ?? c.centre);
            expect(along, `${c.clock.id}-${gap.from}`).toBeGreaterThanOrEqual(12 - 1e-9);
            const next = c.gaps[(i + 1) % 12];
            expect(polygonsOverlap(gap.corners, next?.corners ?? []), `${gap.from}`).toBe(false);
            expect(hourAfter(gap.from)).toBe(next?.from);
          }
          for (const [i, hour] of c.hours.entries()) {
            const next = c.hours[(i + 1) % 12] as { box: Box };
            expect(overlap(hour.box, next.box), `${c.clock.id}-${hour.hour}`).toBe(false);
          }
          if (c.chooses) expect(c.box.width).toBeGreaterThanOrEqual(TARGET);
          if (c.label !== null) {
            expect(reckon(c.label.text) * c.label.size).toBeLessThanOrEqual(c.label.room + 1e-9);
          }
          // A hop's number is written within the room past the rim.
          for (const gap of c.gaps) {
            const hop = hopFigure(c, gap, 12);
            const past = 2 * (distance(gap.hop, c.centre) - c.size / 2);
            expect(hop.el === "text" && hop.size + 2).toBeLessThanOrEqual(past + 1e-9);
          }
          for (const button of buttonParts(c, "en")) {
            expect(button.box.width).toBeGreaterThanOrEqual(TARGET);
            expect(button.box.height).toBe(BUTTON.height);
            // Clear of the round and of its label's words, though not of the square round it.
            const b = button.box;
            const x = Math.min(Math.max(c.centre.x, b.x), b.x + b.width);
            const y = Math.min(Math.max(c.centre.y, b.y), b.y + b.height);
            expect(distance({ x, y }, c.centre), button.id).toBeGreaterThan(c.size / 2);
            if (c.label !== null) {
              const words = reckon(c.label.text) * c.label.size;
              const said = {
                x: c.label.at.x - words / 2,
                y: c.label.at.y - c.label.size / 2,
                width: words,
                height: c.label.size,
              };
              expect(overlap(b, said), button.id).toBe(false);
            }
          }
          if (c.buttons !== null) expect(overlap(c.buttons.back, c.buttons.on)).toBe(false);
        }
        for (const [i, a] of l.clocks.entries()) {
          for (const b of l.clocks.slice(i + 1)) {
            expect(overlap(extent(a), extent(b)), `${a.clock.id} ${b.clock.id}`).toBe(false);
          }
        }
      });
    }
  }
});

test("lays a bare panel for a scene of a page or a strip, which waits for its own, and lays no wheel", () => {
  expect(onDial(named("cycle-lesson-key"))).toBe(true);
  for (const file of ["cycle-wheel-cases", "cycle-page-cases", "cycle-strip-cases"]) {
    expect(onDial(dialOf(jsonIn(folder, file))), file).toBe(false);
  }
  expect(unlaid(PANEL)).toEqual({
    device: "phone",
    width: PANEL,
    height: 16,
    clocks: [],
    figures: [],
  });
  expect(unlaid(640).height).toBe(24);
});
