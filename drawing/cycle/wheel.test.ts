// Where the panel of cycle lays a wheel of days: the key of the lesson on a phone, its pills a
// finger's targets, and at the brief's size at the test host's width, smaller where its sheet would
// pass a phone's panel, and centred as a whole; the buttons on a phone in the wheel's corners, in
// sight; the room of the buttons and the strip kept on the same wheel with no hop, by
// the riddle's goal, and on a wheel only to look at none; a sheet with no date by its tag, a
// dated one by its date; the sheet asked across the wheel from the other; the parts and their words;
// a wheel of the months, its twelve pills and the frames past them; a panel too narrow; and, on
// every scene vector of a wheel at every width, every part within the panel, the gaps' frames apart
// and at least 12 CSS px along, no two days, sheets, buttons or rings' numbers overlapping, and the
// days a tap chooses and the buttons a finger's targets.
import { describe, expect, test } from "vitest";
import { overlap as polygonsOverlap } from "../../template/outline.ts";
import type { Box, Point } from "../frame.ts";
import { jsonIn } from "../vectors.fixture.ts";
import { BUTTON, TARGET } from "./layout.ts";
import { wheelPanel } from "./text.ts";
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
  FAR_CELLS,
  FOLDED_CELLS,
  far,
  folds,
  hopBox,
  keepsRoom,
  type LaidSheet,
  laysWheel,
  MONTHS,
  pegAround,
  ringOf,
  STRIP_CELLS,
  sheetSize,
  WHEEL,
  WHEEL_SIZES,
  type WheelLayout,
  weeksIn,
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
    const s = WHEEL_SIZES.phone.scale;
    expect(l.scale).toBe(s);
    expect(l.days.map((d) => d.day.id)).toEqual(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]);
    const mon = dayIn(l, "mon");
    expect(middle(mon.box).x).toBeCloseTo(l.centre.x);
    expect(middle(mon.box).y).toBeCloseTo(l.centre.y - WHEEL.ring * s);
    // Its pills are as low as a finger's target may be.
    expect(mon.box.width).toBeCloseTo(56 * s);
    expect(mon.box.height).toBeCloseTo(28 * s);
    expect(mon.box.height).toBeGreaterThanOrEqual(TARGET);
    const tue = middle(dayIn(l, "tue").box);
    expect(tue.x).toBeGreaterThan(l.centre.x);
    expect(distance(tue, l.centre)).toBeCloseTo(85 * s);
    // The wheel is the brief's 220 across times its scale, its widest pills' outer edges.
    const xs = l.days.flatMap((d) => [d.box.x, d.box.x + d.box.width]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(221.8 * s, 0);
  });

  test("lays the sheet today outside Saturday's pill, on a phone's panel as on a phone's whole width", () => {
    const wide = wheelLayout(scene, 390);
    const sheet = wide.sheets[0];
    expect(sheet?.at).toBe("sat");
    // Its tag kept at 10 has it a little wider than 40 times the scale.
    expect(sheet?.box.width).toBeCloseTo(37.6, 1);
    expect(sheet?.box.height).toBeCloseTo(44 * wide.scale);
    expect(overlap(sheet?.box as Box, dayIn(wide, "sat").box)).toBe(false);
    expect(middle(sheet?.box as Box).x).toBeLessThan(dayIn(wide, "sat").box.x);
    const narrow = wheelLayout(scene, PANEL);
    expect(narrow.scale).toBe(wide.scale);
    expect((narrow.sheets[0]?.box.x ?? 0) >= 4 - 1e-9).toBe(true);
    // The days stay a finger's targets.
    expect(dayIn(narrow, "mon").box.height).toBeGreaterThanOrEqual(TARGET);
  });

  test("frames each gap 20 along the ring times the scale, from the pills' inner edge to 16 past their outer edge", () => {
    const l = wheelLayout(scene, 390);
    const gap = l.gaps.find((g) => g.from === "sat");
    const corners = gap?.corners ?? [];
    const sides = corners.map((p, i) => distance(p, corners[(i + 1) % 4] ?? p));
    expect(sides[0]).toBeCloseTo(20 * l.scale);
    expect(sides[1]).toBeCloseTo((14 + 14 + 16) * l.scale);
    const c = corners.reduce((m, p) => ({ x: m.x + p.x / 4, y: m.y + p.y / 4 }), { x: 0, y: 0 });
    expect(distance(c, l.centre)).toBeCloseTo((85 + 8) * l.scale);
    // Its middle halfway between Saturday and Sunday.
    expect(Math.atan2(c.x - l.centre.x, l.centre.y - c.y)).toBeCloseTo(
      (5.5 * 2 * Math.PI) / 7 - 2 * Math.PI,
    );
  });

  test("lays «−1», «+1» and «+7» at the wheel's foot, 44 by 36, between and beside its last numbers, then the strip's room", () => {
    const l = wheelLayout(scene, 390);
    expect(l.buttons.map((b) => b.button)).toEqual(["back", "on", "week"]);
    const [back, on, week] = l.buttons.map((b) => b.box);
    expect(back).toMatchObject({ width: BUTTON.width, height: BUTTON.height });
    for (const button of [on, week]) expect(button).toMatchObject({ width: 44, height: 36 });
    expect(back?.y).toBe(on?.y);
    expect(week?.y).toBe(on?.y);
    expect((back?.x ?? 0) + 44).toBeLessThan(l.centre.x);
    expect(on?.x).toBeGreaterThan(l.centre.x);
    expect((week?.x ?? 0) - ((on?.x ?? 0) + 44)).toBeCloseTo(8);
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

describe("a wheel whose peg goes past twenty days", () => {
  const scene = namedWheel("cycle-wheel-weeks-key");

  test("folds the weeks: one ring of numbers, and one line of ten cells", () => {
    expect(folds(scene)).toBe(true);
    expect(folds(namedWheel("cycle-wheel-key"))).toBe(false);
    for (const width of WIDTHS) {
      const l = wheelLayout(scene, width);
      expect(l.rings).toHaveLength(1);
      expect(l.cells).toHaveLength(FOLDED_CELLS);
      expect(new Set(l.cells.map((c) => c.y)).size).toBe(1);
      expect(l.cells.every((c) => c.x >= 0 && c.x + c.width <= width)).toBe(true);
      const left = l.cells[0]?.x ?? 0;
      const last = l.cells.at(-1);
      expect(left).toBeCloseTo(width - (last?.x ?? 0) - (last?.width ?? 0));
    }
    expect([6, 7, 20, 21, 31].map(weeksIn)).toEqual([0, 1, 2, 3, 4]);
    // The room its two rings and second line leave is the wheel's and the sheet's.
    const near = wheelLayout(namedWheel("cycle-wheel-key"), PANEL);
    expect(wheelLayout(scene, PANEL).scale).toBeGreaterThanOrEqual(near.scale);
  });
});

describe("a wheel of the months", () => {
  const scene = namedWheel("calendar-boat-seventeen-months");

  test("lays the twelve months from January at the top, on clockwise, each a finger's target on a phone", () => {
    const l = wheelLayout(scene, 390);
    expect(l.days).toHaveLength(12);
    const s = WHEEL_SIZES.phone.scale;
    expect(l.scale).toBe(s);
    const jan = middle(dayIn(l, "jan").box);
    expect(jan.x).toBeCloseTo(l.centre.x);
    expect(jan.y).toBeCloseTo(l.centre.y - MONTHS.ring * s);
    const apr = middle(dayIn(l, "apr").box);
    expect(apr.x).toBeCloseTo(l.centre.x + MONTHS.ring * s);
    expect(apr.y).toBeCloseTo(l.centre.y);
    for (const d of wheelLayout(scene, PANEL).days) {
      expect(d.box.width).toBeGreaterThanOrEqual(TARGET);
      expect(d.box.height).toBeGreaterThanOrEqual(TARGET);
      // A short name keeps its size: no narrower pill shrinks it.
      expect(d.name).toBeCloseTo(WHEEL.name * wheelLayout(scene, PANEL).scale);
    }
  });

  test("frames each gap past the pills, over none of them, with two rings of numbers of a year each", () => {
    for (const width of WIDTHS) {
      const l = wheelLayout(scene, width);
      expect(l.rings).toHaveLength(2);
      expect([1, 12, 13, 20].map((n) => ringOf(l, n))).toEqual([0, 0, 1, 1]);
      for (const gap of l.gaps)
        for (const d of l.days) {
          const { x, y, width: w, height: h } = d.box;
          const pill = [
            { x, y },
            { x: x + w, y },
            { x: x + w, y: y + h },
            { x, y: y + h },
          ];
          expect(polygonsOverlap(gap.corners, pill), `${gap.from} ${d.day.id}`).toBe(false);
        }
    }
  });

  test("writes the sheet's month and date, and names its parts and buttons by the month", () => {
    const l = wheelLayout(scene, PANEL);
    const parts = wheelParts(scene, l, "en");
    const label = (id: string) => parts.find((p) => p.id === id)?.label;
    expect(label("apr")).toBe("April, 20");
    expect(label("dec-jan")).toBe("December–January");
    expect(label("sheet-apr")).toBe("Sheet April, 20");
    expect(l.sheets[0]?.date).toBe(20);
    expect(wheelButtonParts(l, "en", "month").map((p) => [p.id, p.label])).toEqual([
      ["back", "1 month back"],
      ["on", "1 month on"],
    ]);
    expect(wheelButtonParts(l, "ru", "month").map((p) => p.label)).toEqual([
      "на месяц назад",
      "на месяц вперёд",
    ]);
    expect(wheelPanel("en", "month")).toBe("Months of the year.");
    expect(wheelPanel("ru", "month")).toBe("Месяцы года.");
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

describe("the buttons on a phone", () => {
  test("of a wheel that folds its weeks stand with it in the panel's first 230", () => {
    // The lesson's key, its sheet "yesterday" under Thursday; its fork; and a sheet at the side.
    for (const file of [
      "cycle-wheel-weeks-key",
      "cycle-wheel-weeks-fork",
      "calendar-kite-show-tomorrow-sheet",
    ]) {
      const l = wheelLayout(namedWheel(file), PANEL);
      expect(l.buttons, file).toHaveLength(3);
      for (const { box } of l.buttons) expect(box.y + box.height, file).toBeLessThanOrEqual(230);
      for (const { box } of l.days) expect(box.y + box.height, file).toBeLessThan(230);
      expect(l.cells[0]?.y, file).toBeLessThan(250);
    }
    // Where a row is too narrow for the three, a week on stands over a day on.
    const [, on, week] = wheelLayout(namedWheel("cycle-far-marks"), PANEL).buttons;
    expect((week?.box.y ?? 0) + 36).toBeLessThan(on?.box.y ?? 0);
  });

  test("of a wheel of the months stand in sight too, beside its last numbers", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of wheels.filter((w) => w.scene.wheel.unit === "month")) {
      for (const { box } of wheelLayout(scene, PANEL).buttons) {
        expect(box.y + box.height, file).toBeLessThanOrEqual(230);
      }
    }
  });

  test("go under a wheel whose panel is too narrow for them beside it", () => {
    const l = wheelLayout(namedWheel("cycle-wheel-key"), 200);
    const foot = Math.max(...l.days.map((d) => d.box.y + d.box.height));
    for (const { box } of l.buttons) expect(box.y).toBeGreaterThan(foot);
  });
});

describe("a sheet with no date", () => {
  const tagOf = (l: WheelLayout) => {
    const tag = l.figures.find((f) => f.look === "sheet-tag");
    if (tag?.el !== "text") throw new Error("no tag");
    return tag;
  };

  test("writes its tag in its middle at 10 on a phone's panel, the sheet as wide as the tag needs", () => {
    // The fork's "yesterday": the sheet 63 wide, the wheel at its phone's scale.
    const fork = wheelLayout(namedWheel("cycle-wheel-fork"), PANEL);
    const sheet = fork.sheets[0] as LaidSheet;
    expect(sheet.tagSize).toBe(10);
    expect(sheet.box.width).toBeCloseTo(63, 0);
    expect(sheet.box.height).toBeCloseTo(44 * fork.scale);
    expect(fork.scale).toBe(WHEEL_SIZES.phone.scale);
    expect(tagOf(fork).y).toBeCloseTo(middle(sheet.box).y);
    expect(fork.figures.some((f) => f.look === "sheet-date")).toBe(false);
    // The key's "today": its sheet about 38 wide, the wheel at the same scale.
    const key = wheelLayout(namedWheel("cycle-wheel-key"), PANEL);
    expect(key.sheets[0]?.tagSize).toBe(10);
    expect(key.sheets[0]?.box.width).toBeCloseTo(38, 0);
    expect(key.scale).toBe(fork.scale);
    expect(key.height).toBeCloseTo(347, 0);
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
    expect(l.scale).toBeGreaterThan(0.45);
    // The days stay a finger's targets on the smaller wheel, clear of each other.
    for (const [i, { box }] of l.days.entries()) {
      expect(box.height).toBeCloseTo(TARGET);
      expect(overlap(box, l.days[(i + 1) % 7]?.box as Box)).toBe(false);
    }
    // "yesterday" by Wednesday, at the wheel's side: the wheel at 0.81 on a phone's panel.
    const dad = wheelLayout(namedWheel("calendar-dad-home-sixteen-days"), PANEL);
    expect(dad.sheets[0]?.tagSize).toBe(10);
    expect(dad.scale).toBeCloseTo(0.81, 2);
  });
});

describe("a sheet with a Russian tag", () => {
  const RUSSIAN: Readonly<Record<string, string>> = {
    today: "сегодня",
    yesterday: "вчера",
    tomorrow: "завтра",
    October: "октябрь",
  };
  const inRussian = (file: string) => {
    const json = jsonIn(folder, file) as { wheel: { sheets: { tag: string }[] } };
    const sheets = json.wheel.sheets.map((s) => ({ ...s, tag: RUSSIAN[s.tag] }));
    return wheelOf({ ...json, wheel: { ...json.wheel, sheets } });
  };

  test("takes the width its word needs, so that the lessons' wheels keep a phone's full size", () => {
    for (const file of [
      "cycle-wheel-key",
      "cycle-wheel-fork",
      "cycle-wheel-riddle",
      "cycle-wheel-weeks-key",
      "cycle-wheel-weeks-fork",
      "cycle-wheel-weeks-riddle",
      "calendar-kite-show-tomorrow-sheet",
      "calendar-bike-ride-nine-days-before",
      "calendar-dad-home-sixteen-days",
    ]) {
      const l = wheelLayout(inRussian(file), PANEL);
      expect(l.scale, file).toBe(WHEEL_SIZES.phone.scale);
      expect(l.sheets[0]?.tagSize, file).toBe(10);
      expect(l.sheets[0]?.box.width, file).toBeLessThan(52);
    }
  });

  test("keeps a letter wider than the plain ones at its own class", () => {
    const wide = (tag: string) => sheetSize(tag, null, 1).width;
    expect(wide("октябрь")).toBeCloseTo(7 * 0.65 * 10 + 6);
    expect(wide("июнь")).toBe(wide("июль"));
    expect(wide("экзамен") - wide("экзанен")).toBeCloseTo(10 * (0.95 - 0.65));
  });

  test("writes a month's name over its date at 6 or more on a phone's panel", () => {
    const sheet = wheelLayout(inRussian("calendar-swim-badge-five-months"), PANEL).sheets[0];
    expect(sheet?.tagSize).toBeGreaterThan(6);
    expect((sheet?.tagSize ?? 0) * 7 * 0.65).toBeLessThan(sheet?.box.width ?? 0);
  });
});

test("keeps the days and the months apart on a panel narrower than a phone's, each a finger high where they can be", {
  timeout: 60_000,
}, () => {
  for (const { file, scene } of wheels) {
    for (const width of [160, 228, 270]) {
      const { days, scale } = wheelLayout(scene, width);
      for (const [i, { box }] of days.entries()) {
        const next = days[(i + 1) % days.length]?.box as Box;
        expect(overlap(box, next), `${file} at ${width}: ${i}`).toBe(false);
      }
      const high = days[0]?.box.height ?? 0;
      const least = scene.wheel.unit === "month" ? 0.8 : 0.46;
      if (scale >= least) expect(high, `${file} at ${width}`).toBeGreaterThanOrEqual(TARGET);
    }
  }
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
          l.gaps.map((g) => hopBox(l.centre, ring, g.angle, far(scene) ? "366" : "21", l.hopSize)),
        );
        const boxes = [
          ...l.days.map((d) => d.box),
          ...l.sheets.map((s) => s.box),
          ...l.marks.map((m) => m.box),
          ...numbers,
        ];
        for (const [i, a] of boxes.entries()) {
          for (const b of boxes.slice(i + 1)) expect(overlap(a, b), `${i}`).toBe(false);
        }
        for (const b of numbers) expect(within(b, panel)).toBe(true);
        // The buttons lie clear of them all, and of the gaps' frames and each other.
        const buttons = l.buttons.map((b) => b.box);
        for (const [i, b] of buttons.entries()) {
          for (const other of [...boxes, ...l.gaps.map((g) => g.box), ...buttons.slice(i + 1)]) {
            expect(overlap(b, other), `button ${i}`).toBe(false);
          }
        }
        if (scene.choose) {
          for (const d of l.days) expect(d.box.height).toBeGreaterThanOrEqual(TARGET);
        }
        for (const b of l.buttons) {
          expect(b.box.width).toBeGreaterThanOrEqual(TARGET);
          expect(overlap(b.box, l.cells[0] as Box)).toBe(false);
        }
        const folded = far(scene) ? 1 + FAR_CELLS.days : FOLDED_CELLS;
        expect(l.cells.length).toBe(keepsRoom(scene) ? (folds(scene) ? folded : STRIP_CELLS) : 0);
        // A day's name is written within its pill.
        for (const d of l.days) {
          expect(d.name).toBeLessThanOrEqual(WHEEL.name * l.scale + 1e-9);
        }
      });
    }
  }
});

test("lays the peg's way round through each day's peg, inside every pill, and tells a wheel's panel from a dial's", () => {
  for (const file of [
    "cycle-wheel-key",
    "calendar-trip-second-sheet",
    "calendar-boat-seventeen-months",
  ]) {
    const l = wheelLayout(namedWheel(file), PANEL);
    expect(laysWheel(l)).toBe(true);
    for (const d of l.days) {
      const at = pegAround(l, d.angle);
      expect(at.x, `${file} ${d.day.id}`).toBeCloseTo(d.peg.x);
      expect(at.y, `${file} ${d.day.id}`).toBeCloseTo(d.peg.y);
    }
    // The peg is a disc: no point of a pill lies within its radius.
    for (let k = 0; k < 168; k++) {
      const at = pegAround(l, (k * Math.PI) / 84);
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
