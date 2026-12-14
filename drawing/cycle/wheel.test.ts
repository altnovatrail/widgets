// Where the panel of cycle lays a wheel of days: the key of the lesson at the brief's sizes on a
// phone and at the test host's width, smaller where its sheet would pass a phone's panel, and
// centred as a whole; the room of the buttons and the strip kept on the same wheel with no hop, by
// the riddle's goal, and on a wheel only to look at none; a sheet with no date by its tag, a
// dated one by its date; the sheet asked across the wheel from the other; the parts and
// their words; a panel too narrow; and, on every scene vector of a wheel at every width, every
// part within the panel, the gaps' frames apart and at least 12 CSS px along, no two days, sheets
// or rings' numbers overlapping, and the days a tap chooses and the buttons a finger's targets.
import { describe, expect, test } from "vitest";
import { overlap as polygonsOverlap } from "../../template/outline.ts";
import type { Box, Point } from "../frame.ts";
import { jsonIn } from "../vectors.fixture.ts";
import { BUTTON, TARGET } from "./layout.ts";
import {
  expectOutlines,
  namedWheel,
  overlap,
  PANEL,
  WIDTHS,
  wheelOf,
  wheels,
  within,
} from "./vectors.fixture.ts";
import {
  hopBox,
  keepsRoom,
  type LaidSheet,
  laysWheel,
  pegAround,
  STRIP_CELLS,
  WHEEL,
  WHEEL_SIZES,
  type WheelLayout,
  wheelButtonParts,
  wheelLayout,
  wheelParts,
} from "./wheel.ts";

const folder = new URL("../../kinds/cycle/vectors/", import.meta.url);

const middle = (b: Box): Point => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const dayIn = (l: WheelLayout, id: string) => {
  const day = l.days.find((d) => d.day.id === id);
  if (day === undefined) throw new Error(`no day ${id}`);
  return day;
};
const allParts = (scene: ReturnType<typeof namedWheel>, l: WheelLayout) => [
  ...wheelParts(scene, l, "en"),
  ...wheelButtonParts(l, "en"),
];

describe("the key of the lesson", () => {
  const scene = namedWheel("cycle-wheel-key");

  test("lays the seven days round the ring from Monday at the top, on clockwise", () => {
    const l = wheelLayout(scene, 390);
    expect(l.device).toBe("phone");
    expect(l.scale).toBe(1);
    expect(l.days.map((d) => d.day.id)).toEqual(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]);
    const mon = dayIn(l, "mon");
    expect(middle(mon.box).x).toBeCloseTo(l.centre.x);
    expect(middle(mon.box).y).toBeCloseTo(l.centre.y - WHEEL.ring);
    expect(mon.box.width).toBe(56);
    expect(mon.box.height).toBe(28);
    const tue = middle(dayIn(l, "tue").box);
    expect(tue.x).toBeGreaterThan(l.centre.x);
    expect(distance(tue, l.centre)).toBeCloseTo(85);
    // The wheel is the brief's 220 across, its widest pills' outer edges.
    const xs = l.days.flatMap((d) => [d.box.x, d.box.x + d.box.width]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(221.8, 0);
  });

  test("lays the sheet today outside Saturday's pill, and on a phone's panel lays the wheel smaller so it fits", () => {
    const wide = wheelLayout(scene, 390);
    const sheet = wide.sheets[0];
    expect(sheet?.at).toBe("sat");
    expect(sheet?.box.width).toBe(40);
    expect(sheet?.box.height).toBe(44);
    expect(overlap(sheet?.box as Box, dayIn(wide, "sat").box)).toBe(false);
    expect(middle(sheet?.box as Box).x).toBeLessThan(dayIn(wide, "sat").box.x);
    const narrow = wheelLayout(scene, PANEL);
    expect(narrow.scale).toBeLessThan(1);
    expect(narrow.scale).toBeGreaterThan(0.9);
    expect((narrow.sheets[0]?.box.x ?? 0) >= 4 - 1e-9).toBe(true);
    // The days stay a finger's targets.
    expect(dayIn(narrow, "mon").box.height).toBeGreaterThanOrEqual(TARGET);
  });

  test("frames each gap 20 along the ring, from the pills' inner edge to 16 past their outer edge", () => {
    const l = wheelLayout(scene, 390);
    const gap = l.gaps.find((g) => g.from === "sat");
    const corners = gap?.corners ?? [];
    const sides = corners.map((p, i) => distance(p, corners[(i + 1) % 4] ?? p));
    expect(sides[0]).toBeCloseTo(20);
    expect(sides[1]).toBeCloseTo(14 + 14 + 16);
    const c = corners.reduce((m, p) => ({ x: m.x + p.x / 4, y: m.y + p.y / 4 }), { x: 0, y: 0 });
    expect(distance(c, l.centre)).toBeCloseTo(85 + 8);
    // Its middle halfway between Saturday and Sunday.
    expect(Math.atan2(c.x - l.centre.x, l.centre.y - c.y)).toBeCloseTo(
      (5.5 * 2 * Math.PI) / 7 - 2 * Math.PI,
    );
  });

  test("lays «−1», «+1» and «+7» under the wheel, 44 by 36 and 16 apart, then the strip's room", () => {
    const l = wheelLayout(scene, 390);
    expect(l.buttons.map((b) => b.button)).toEqual(["back", "on", "week"]);
    const [back, on, week] = l.buttons.map((b) => b.box);
    expect(back).toMatchObject({ width: BUTTON.width, height: BUTTON.height });
    expect((on?.x ?? 0) - ((back?.x ?? 0) + (back?.width ?? 0))).toBeCloseTo(BUTTON.gap);
    expect(middle(on as Box).x).toBeCloseTo(195);
    expect(middle(week as Box).x).toBeGreaterThan(195);
    const faces = l.figures.filter((f) => f.look === "button-face");
    expect(faces.map((f) => (f.el === "text" ? f.text : ""))).toEqual(["−1", "+1", "+7"]);
    // The strip keeps twenty cells of 28 by 32, two lines of ten, under the buttons.
    expect(l.cells).toHaveLength(STRIP_CELLS);
    expect(l.cells[0]).toMatchObject({ width: 28, height: 32 });
    expect(l.cells[10]?.y).toBeCloseTo((l.cells[0]?.y ?? 0) + 32);
    expect(l.cells[0]?.y).toBeGreaterThan((back?.y ?? 0) + BUTTON.height);
    expect(l.height).toBeCloseTo((l.cells[19]?.y ?? 0) + 32 + WHEEL_SIZES.phone.top);
    expect(wheelButtonParts(l, "en").map((p) => [p.id, p.label])).toEqual([
      ["back", "1 day back"],
      ["on", "1 day on"],
      ["week", "7 days on"],
    ]);
  });

  test("is laid at the test host's width at the brief's iPad size, 300 across, its strip one line", () => {
    const l = wheelLayout(scene, 640);
    expect(l.device).toBe("ipad");
    expect(l.scale).toBeCloseTo(300 / 220);
    expect(dayIn(l, "mon").box.width).toBeCloseTo(56 * (300 / 220));
    expect(new Set(l.cells.map((c) => c.y)).size).toBe(1);
  });

  test("names its parts as the kind does, in English and Russian", () => {
    const l = wheelLayout(scene, PANEL);
    const parts = wheelParts(scene, l, "en");
    expect(parts.map((p) => p.id)).toEqual([
      "mon",
      "tue",
      "wed",
      "thu",
      "fri",
      "sat",
      "sun",
      "mon-tue",
      "tue-wed",
      "wed-thu",
      "thu-fri",
      "fri-sat",
      "sat-sun",
      "sun-mon",
      "sheet-sat",
    ]);
    const label = (id: string) => parts.find((p) => p.id === id)?.label;
    expect(label("sat")).toBe("Saturday, today");
    expect(label("mon")).toBe("Monday");
    expect(label("sat-sun")).toBe("Saturday–Sunday");
    expect(label("sheet-sat")).toBe("Sheet today");
    expect(wheelParts(scene, l, "ru").find((p) => p.id === "sheet-sat")?.label).toBe(
      "Листок today",
    );
    expect(wheelButtonParts(l, "ru").map((p) => p.label)).toEqual([
      "на день назад",
      "на день вперёд",
      "на 7 дней вперёд",
    ]);
  });

  test("centres what it lays as a whole, its ring off the panel's middle away from its sheet", () => {
    const l = wheelLayout(scene, PANEL);
    const xs = allParts(scene, l).flatMap(({ box }) => [box.x, box.x + box.width]);
    const numbers = l.gaps.map((g) =>
      hopBox(l.centre, l.rings.at(-1) ?? 0, g.angle, "21", l.hopSize),
    );
    const left = Math.min(...xs, ...numbers.map((b) => b.x));
    const right = Math.max(...xs, ...numbers.map((b) => b.x + b.width));
    expect(left).toBeCloseTo(PANEL - right);
    // Saturday's sheet stands at the left, so the ring's middle lies right of the panel's.
    expect(l.centre.x).toBeGreaterThan(PANEL / 2);
  });

  test("keeps every day where it stands on the same wheel with no hop, as the riddle's, which asks a day", () => {
    const json = jsonIn(folder, "cycle-wheel-key");
    const pen = wheelOf({ ...json, operations: {} });
    expect(keepsRoom(pen)).toBe(true);
    const taps = wheelLayout(scene, PANEL);
    const first = wheelLayout(pen, PANEL);
    expect(first.height).toBe(taps.height);
    expect(first.days).toEqual(taps.days);
    expect(first.gaps).toEqual(taps.gaps);
    expect(first.cells).toEqual(taps.cells);
    expect(first.buttons).toEqual([]);
    expect(first.figures).toEqual(taps.figures.filter((f) => !f.look.startsWith("button")));
  });
});

describe("the room under the wheel", () => {
  test("is kept by the riddle's goal, with no button", () => {
    const riddle = wheelLayout(namedWheel("cycle-wheel-riddle"), PANEL);
    expect(riddle.buttons).toEqual([]);
    expect(riddle.cells).toHaveLength(STRIP_CELLS);
  });

  test("is not kept on a wheel with no hop and no goal, nor are its buttons laid", () => {
    const json = jsonIn(folder, "cycle-wheel-look");
    const plain = wheelOf({ wheel: json.wheel });
    expect(keepsRoom(plain)).toBe(false);
    const l = wheelLayout(plain, PANEL);
    expect(l.cells).toEqual([]);
    expect(l.height).toBeLessThan(wheelLayout(namedWheel("cycle-wheel-look"), PANEL).height);
  });

  test("lays two buttons where no week is hopped at once", () => {
    const l = wheelLayout(namedWheel("cycle-wheel-fork"), PANEL);
    expect(l.buttons.map((b) => b.button)).toEqual(["back", "on"]);
    expect((middle(l.buttons[0]?.box as Box).x + middle(l.buttons[1]?.box as Box).x) / 2).toBe(
      PANEL / 2,
    );
  });
});

describe("a sheet with no date", () => {
  const tagOf = (l: WheelLayout) => {
    const tag = l.figures.find((f) => f.look === "sheet-tag");
    if (tag?.el !== "text") throw new Error("no tag");
    return tag;
  };

  test("writes its tag in its middle at 10 on a phone's panel, the sheet as wide as the tag needs", () => {
    // The fork's "yesterday": the sheet 64 wide, the wheel still at the brief's 0.93.
    const fork = wheelLayout(namedWheel("cycle-wheel-fork"), PANEL);
    const sheet = fork.sheets[0] as LaidSheet;
    expect(sheet.tagSize).toBe(10);
    expect(sheet.box.width).toBeCloseTo(64, 0);
    expect(sheet.box.height).toBeCloseTo(44 * fork.scale);
    expect(fork.scale).toBeCloseTo(0.93, 2);
    expect(tagOf(fork).y).toBeCloseTo(middle(sheet.box).y);
    expect(fork.figures.some((f) => f.look === "sheet-date")).toBe(false);
    // The key's "today": its sheet about 38 wide, the wheel at about the brief's 0.9.
    const key = wheelLayout(namedWheel("cycle-wheel-key"), PANEL);
    expect(key.sheets[0]?.tagSize).toBe(10);
    expect(key.sheets[0]?.box.width).toBeCloseTo(38, 0);
    expect(key.scale).toBeCloseTo(0.9, 1);
    expect(key.height).toBeCloseTo(403, 0);
  });

  test("writes it at the kind's 9 times the scale on an iPad, the key's panel 520 high and the fork's 529", () => {
    const fork = wheelLayout(namedWheel("cycle-wheel-fork"), 630);
    expect(fork.sheets[0]?.tagSize).toBeCloseTo(9 * (300 / 220));
    expect(fork.height).toBeCloseTo(528.5, 0);
    expect(wheelLayout(namedWheel("cycle-wheel-key"), 630).height).toBeCloseTo(520, 0);
  });

  test("keeps a dated sheet 40 wide, its tag shrunk to it along its top over its date", () => {
    const l = wheelLayout(namedWheel("calendar-trip-second-sheet"), PANEL);
    const sheet = l.sheets[0] as LaidSheet;
    expect(sheet.box.width).toBeCloseTo(40 * l.scale);
    expect(sheet.tagSize).toBeLessThanOrEqual(9 * l.scale);
    expect(tagOf(l).y).toBeLessThan(middle(sheet.box).y);
  });

  test("of the longest tag at a day's side stays within a phone's panel, the wheel smaller", () => {
    const json = jsonIn(folder, "cycle-wheel-fork");
    const wide = wheelOf({
      ...json,
      wheel: { ...(json.wheel as object), sheets: [{ at: "wed", tag: "WWWWWWWWWWWW" }] },
    });
    const l = wheelLayout(wide, PANEL);
    expect(l.sheets[0]?.tagSize).toBe(10);
    expect(within(l.sheets[0]?.box as Box, { x: 0, y: 0, width: PANEL, height: l.height })).toBe(
      true,
    );
    expect(l.scale).toBeGreaterThan(0.5);
    // "yesterday" by Wednesday, at the wheel's side: the wheel at 0.81 on a phone's panel.
    const dad = wheelLayout(namedWheel("calendar-dad-home-sixteen-days"), PANEL);
    expect(dad.sheets[0]?.tagSize).toBe(10);
    expect(dad.scale).toBeCloseTo(0.81, 2);
  });
});

describe("the sheet asked", () => {
  test("stands in the corner across the wheel from the sheet beside a day, past the last ring", () => {
    const scene = namedWheel("calendar-trip-second-sheet");
    const l = wheelLayout(scene, PANEL);
    const [beside, asked] = l.sheets;
    expect(beside?.at).toBe("fri");
    expect(asked?.at).toBeNull();
    expect(asked?.date).toBe(18);
    const b = middle(beside?.box as Box);
    const a = middle(asked?.box as Box);
    expect(Math.sign(a.x - l.centre.x)).toBe(-Math.sign(b.x - l.centre.x));
    expect(Math.sign(a.y - l.centre.y)).toBe(-Math.sign(b.y - l.centre.y));
    const box = asked?.box as Box;
    const near = { x: box.x, y: box.y + box.height };
    expect(distance(near, l.centre)).toBeGreaterThan(l.rings.at(-1) ?? 0);
    const parts = wheelParts(scene, l, "en");
    expect(parts.find((p) => p.id === "sheet-asked")?.label).toBe("Sheet trip, 18");
    expect(parts.find((p) => p.id === "fri")?.label).toBe("Friday, today, 6");
  });

  test("is laid in a corner where it is listed first and a sheet beside a day after it", () => {
    const l = wheelLayout(namedWheel("cycle-wheel-asked-before"), PANEL);
    expect(l.sheets.map((s) => s.at)).toEqual(["fri", null]);
  });
});

describe("a panel too narrow for the wheel", () => {
  test("lays it smaller, never at no size, its buttons a finger's targets", () => {
    const scene = namedWheel("cycle-wheel-key");
    const l = wheelLayout(scene, 160);
    expect(l.scale).toBeGreaterThan(0);
    expect(l.scale).toBeLessThan(0.6);
    // A gap's frame keeps its least length along the ring.
    const corners = l.gaps[0]?.corners ?? [];
    expect(distance(corners[0] as Point, corners[1] as Point)).toBeCloseTo(12);
    const none = wheelLayout(scene, 0);
    expect(none.scale).toBeGreaterThan(0);
    for (const b of none.buttons) expect(b.box.width).toBe(TARGET);
  });
});

describe("every scene vector of a wheel", () => {
  test("is read and laid", () => {
    expect(wheels.length).toBeGreaterThanOrEqual(19);
  });

  for (const { file, scene } of wheels) {
    for (const width of WIDTHS) {
      test(`${file} at ${width}: every part within the panel, nothing overlapping, targets a finger taps`, () => {
        const l = wheelLayout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        const parts = allParts(scene, l);
        expect(new Set(parts.map((p) => p.id)).size).toBe(parts.length);
        for (const part of parts) expect(within(part.box, panel), part.id).toBe(true);
        for (const cell of l.cells) expect(within(cell, panel)).toBe(true);
        expectOutlines(parts, `${file} at ${width}`);
        for (const [i, gap] of l.gaps.entries()) {
          const along = distance(gap.corners[0] as Point, gap.corners[1] as Point);
          expect(along, gap.from).toBeGreaterThanOrEqual(12 - 1e-9);
          const next = l.gaps[(i + 1) % l.gaps.length];
          expect(polygonsOverlap(gap.corners, next?.corners ?? [])).toBe(false);
        }
        // The days, the sheets and the numbers of every ring at every gap lie apart.
        const numbers = l.rings.flatMap((ring) =>
          l.gaps.map((g) => hopBox(l.centre, ring, g.angle, "21", l.hopSize)),
        );
        const boxes = [...l.days.map((d) => d.box), ...l.sheets.map((s) => s.box), ...numbers];
        for (const [i, a] of boxes.entries()) {
          for (const b of boxes.slice(i + 1)) expect(overlap(a, b), `${i}`).toBe(false);
        }
        for (const b of numbers) expect(within(b, panel)).toBe(true);
        if (scene.choose) {
          for (const d of l.days) expect(d.box.height).toBeGreaterThanOrEqual(TARGET);
        }
        for (const b of l.buttons) {
          expect(b.box.width).toBeGreaterThanOrEqual(TARGET);
          expect(overlap(b.box, l.cells[0] as Box)).toBe(false);
        }
        expect(l.cells.length).toBe(keepsRoom(scene) ? STRIP_CELLS : 0);
        // A day's name is written within its pill.
        for (const d of l.days) {
          expect(d.name).toBeLessThanOrEqual(WHEEL.name * l.scale + 1e-9);
        }
      });
    }
  }
});

test("lays the peg's way round through each day's peg, inside every pill, and tells a wheel's panel from a dial's", () => {
  for (const file of ["cycle-wheel-key", "calendar-trip-second-sheet"]) {
    const l = wheelLayout(namedWheel(file), PANEL);
    expect(laysWheel(l)).toBe(true);
    for (const d of l.days) {
      const at = pegAround(l, d.angle);
      expect(at.x, `${file} ${d.day.id}`).toBeCloseTo(d.peg.x);
      expect(at.y, `${file} ${d.day.id}`).toBeCloseTo(d.peg.y);
    }
    // The peg is a disc: no point of a pill lies within its radius.
    for (let k = 0; k < 56; k++) {
      const at = pegAround(l, (k * Math.PI) / 28);
      for (const { box: b, day } of l.days) {
        const x = Math.min(Math.max(at.x, b.x), b.x + b.width);
        const y = Math.min(Math.max(at.y, b.y), b.y + b.height);
        expect(Math.hypot(at.x - x, at.y - y), `${file} ${k} ${day.id}`).toBeGreaterThan(
          l.peg.across / 2,
        );
      }
    }
  }
  expect(laysWheel({ device: "phone", width: 298, height: 16, clocks: [], figures: [] })).toBe(
    false,
  );
});
