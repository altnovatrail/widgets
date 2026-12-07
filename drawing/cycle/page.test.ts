// Where the panel of cycle lays a month's page and a strip of dates: the fish's page at the brief's
// sizes on a phone and at the test host's width; the headings, a "?" over each name hidden; a
// date's mark, its colour, its blot and the "?"; the buttons' room kept by the hop or the goal, and
// on a page only to look at none; a strip in rows of seven on a phone and in one row on an iPad; a
// panel too narrow; and, on every scene vector of a page or a strip at every width, every part
// within the panel, the dates apart and a finger's targets, and the peg, a hop's number, the
// date's number and its picture apart within each cell.
import { describe, expect, test } from "vitest";
import { placeOf } from "../../kinds/cycle/page.ts";
import { reckon } from "../cards/picture.ts";
import type { Box } from "../frame.ts";
import { jsonIn } from "../vectors.fixture.ts";
import { BUTTON, TARGET } from "./layout.ts";
import {
  CELL,
  dateHopBox,
  datePegBox,
  laidDate,
  laysPage,
  PAGE_SIZES,
  type PageLayout,
  pageKeepsRoom,
  pageLayout,
  pageParts,
} from "./page.ts";
import { namedPage, overlap, PANEL, pageOf, pages, WIDTHS, within } from "./vectors.fixture.ts";
import { wheelButtonParts } from "./wheel.ts";

const folder = new URL("../../kinds/cycle/vectors/", import.meta.url);

const texts = (l: PageLayout, look: string) =>
  l.figures.filter((f) => f.look === look).map((f) => (f.el === "text" ? f.text : ""));
const labelIn = (l: PageLayout, id: string, lang: "en" | "ru" = "en") =>
  pageParts(l, lang).find((p) => p.id === id)?.label;

/** The box of a date's number, as wide as its characters are reckoned. */
const numberBox = (l: PageLayout, date: number): Box => {
  const d = laidDate(l, date);
  const wide = reckon(String(date)) * d.size;
  return { x: d.number.x - wide / 2, y: d.number.y - d.size / 2, width: wide, height: d.size };
};

describe("the fish's page", () => {
  const scene = namedPage("calendar-fish-feed-one-row");

  test("lays seven columns of 40 by 32 under headings 24 high, 280 wide in the middle of a phone's panel", () => {
    const l = pageLayout(scene, PANEL);
    expect(l.device).toBe("phone");
    expect(l.mode).toBe("page");
    expect(l.cell).toEqual({ width: 40, height: 32 });
    expect(l.heads.map((h) => h.day.short)).toEqual([
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
    ]);
    const [mon, sun] = [l.heads[0]?.box as Box, l.heads[6]?.box as Box];
    expect(mon).toEqual({ x: 9, y: PAGE_SIZES.phone.top, width: 40, height: 24 });
    expect(sun.x + sun.width - mon.x).toBe(280);
    expect(texts(l, "head")).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  });

  test("lays the 1st under Thursday and each date a column on, a row of weeks down after Sunday", () => {
    const l = pageLayout(scene, PANEL);
    const first = laidDate(l, 1).box;
    expect(first.x).toBe(9 + 3 * 40);
    expect(first.y).toBe(PAGE_SIZES.phone.top + 24);
    for (const d of l.dates) {
      const { column, week } = placeOf(scene.page, d.date);
      expect(d.box.x, `${d.date}`).toBe(9 + column * 40);
      expect(d.box.y, `${d.date}`).toBe(PAGE_SIZES.phone.top + 24 + (week - 1) * 32);
    }
    expect(l.weeks.map((w) => w.week)).toEqual([1, 2, 3, 4, 5]);
    expect(l.weeks[1]?.box).toEqual({ x: 9, y: 8 + 24 + 32, width: 280, height: 32 });
    expect(labelIn(l, "week-2")).toBe("Week 2");
    expect(labelIn(l, "week-2", "ru")).toBe("Неделя 2");
  });

  test("lays the fish beside the 11's number, and blots over the 17th to the 19th in place of theirs", () => {
    const l = pageLayout(scene, PANEL);
    const eleven = laidDate(l, 11);
    expect(eleven.number.x).toBeCloseTo(eleven.box.x + 40 * CELL.beside.x);
    expect(eleven.size).toBeLessThan(laidDate(l, 12).size);
    const fish = l.stamps.find((s) => s.look === "thing");
    expect(fish?.box.width).toBeCloseTo(32 * CELL.picture.side);
    expect(within(fish?.box as Box, eleven.box)).toBe(true);
    expect(overlap(fish?.box as Box, numberBox(l, 11))).toBe(false);
    const blots = l.stamps.filter((s) => s.look === "blot");
    expect(blots).toHaveLength(3);
    expect(blots.every((b, i) => within(b.box, laidDate(l, 17 + i).box))).toBe(true);
    const numbers = texts(l, "date-number");
    expect(numbers).toHaveLength(28);
    expect(numbers).not.toContain("18");
    expect(labelIn(l, "11")).toBe("11, fish");
    expect(labelIn(l, "11", "ru")).toBe("11, рыбка");
    expect(labelIn(l, "18")).toBe("blot");
    expect(labelIn(l, "18", "ru")).toBe("клякса");
    expect(labelIn(l, "12")).toBe("12");
    expect(labelIn(l, "head-thu")).toBe("Thursday");
  });

  test("lays «−1», «+1» and «+7» under the page, 44 by 36", () => {
    const l = pageLayout(scene, PANEL);
    const last = laidDate(l, 31).box;
    expect(l.buttons.map((b) => b.button)).toEqual(["back", "on", "week"]);
    const back = l.buttons[0]?.box as Box;
    expect(back).toMatchObject({ width: BUTTON.width, height: BUTTON.height });
    expect(back.y).toBe(last.y + last.height + PAGE_SIZES.phone.under);
    expect(l.height).toBe(back.y + BUTTON.height + PAGE_SIZES.phone.top);
    expect(wheelButtonParts(l, "en").map((p) => p.id)).toEqual(["back", "on", "week"]);
  });

  test("is laid at the test host's width with columns 64 wide, all of it as much larger", () => {
    const l = pageLayout(scene, 640);
    expect(l.device).toBe("ipad");
    expect(l.cell.width).toBe(64);
    expect(l.cell.height).toBeCloseTo(51.2);
    expect(l.heads[0]?.box.height).toBeCloseTo(38.4);
    expect(l.heads[0]?.box.x).toBe((640 - 7 * 64) / 2);
  });

  test("keeps every date where it stands on its scene with no hop, the buttons gone", () => {
    const json = jsonIn(folder, "calendar-fish-feed-one-row");
    const pen = pageOf({ page: json.page, goal: json.goal });
    expect(pageKeepsRoom(pen)).toBe(true);
    const taps = pageLayout(scene, PANEL);
    const first = pageLayout(pen, PANEL);
    expect(first.height).toBe(taps.height);
    expect(first.dates).toEqual(taps.dates);
    expect(first.buttons).toEqual([]);
    expect(first.figures).toEqual(taps.figures.filter((f) => !f.look.startsWith("button")));
  });
});

describe("the dates and the headings", () => {
  test("a hidden name is a «?» over its column, labelled by its column", () => {
    const l = pageLayout(namedPage("calendar-hidden-names-twentieth"), PANEL);
    expect(texts(l, "head")).toEqual(["Mon", "Tue", "Wed", "Thu"]);
    expect(texts(l, "head head-asked")).toEqual(["?", "?", "?"]);
    expect(l.heads.filter((h) => h.hidden).map((h) => h.day.id)).toEqual(["fri", "sat", "sun"]);
    expect(labelIn(l, "head-fri")).toBe("Column 5, ?");
    expect(labelIn(l, "head-sun", "ru")).toBe("Столбец 7, ?");
    expect(l.weeks).toHaveLength(6);
  });

  test("a colour fills its date's cell, and the date asked is a «?» in place of its number", () => {
    const l = pageLayout(namedPage("cycle-page-asked"), PANEL);
    const fill = l.figures.find((f) => f.look === "date-fill green");
    const ten = laidDate(l, 10).box;
    expect(fill).toMatchObject({ el: "rect", x: ten.x + 1, y: ten.y + 1 });
    expect(labelIn(l, "10")).toBe("10, green");
    expect(labelIn(l, "10", "ru")).toBe("10, зелёный");
    expect(texts(l, "date-asked")).toEqual(["?"]);
    expect(texts(l, "date-number")).not.toContain("24");
    expect(labelIn(l, "24")).toBe("?");
    expect(labelIn(l, "3")).toBe("3, kite");
  });
});

describe("the buttons' room", () => {
  test("is kept by a goal with no hop, with no button", () => {
    const l = pageLayout(namedPage("calendar-cousin-red-day"), PANEL);
    expect(l.buttons).toEqual([]);
    const last = l.weeks.at(-1)?.box as Box;
    expect(l.height).toBe(last.y + last.height + PAGE_SIZES.phone.under + BUTTON.height + 8);
  });

  test("is not kept on a page with no hop and no goal", () => {
    const scene = namedPage("cycle-page-look");
    expect(pageKeepsRoom(scene)).toBe(false);
    const l = pageLayout(scene, PANEL);
    const last = l.weeks.at(-1)?.box as Box;
    expect(l.height).toBe(last.y + last.height + PAGE_SIZES.phone.top);
  });

  test("lays two buttons where no week is hopped at once", () => {
    const l = pageLayout(namedPage("calendar-kite-fair-date"), PANEL);
    expect(l.buttons.map((b) => b.button)).toEqual(["back", "on"]);
  });
});

describe("a strip", () => {
  test("of fourteen dates lies in two rows of seven on a phone, with no heading and no row of weeks", () => {
    const scene = namedPage("calendar-letter-nine-days");
    const l = pageLayout(scene, PANEL);
    expect(l.mode).toBe("strip");
    expect(l.heads).toEqual([]);
    expect(l.weeks).toEqual([]);
    const six = laidDate(l, 6).box;
    const thirteen = laidDate(l, 13).box;
    expect(six).toEqual({ x: 9, y: PAGE_SIZES.phone.top, width: 40, height: 32 });
    expect(thirteen).toEqual({ x: 9, y: PAGE_SIZES.phone.top + 32, width: 40, height: 32 });
    expect(laidDate(l, 12).box.x).toBe(9 + 6 * 40);
    expect(labelIn(l, "8")).toBe("8, envelope");
    expect(pageParts(l, "en").map((p) => p.id)).toEqual(
      Array.from({ length: 14 }, (_, i) => String(6 + i)),
    );
  });

  test("of eleven dates lays seven over four, each line from the left", () => {
    const l = pageLayout(namedPage("calendar-chicks-hatch-four-days"), PANEL);
    expect(laidDate(l, 15).box.x).toBe(laidDate(l, 8).box.x);
    expect(laidDate(l, 18).box.y).toBe(laidDate(l, 8).box.y + 32);
  });

  test("lies in one row on an iPad, its cells as wide as the panel holds", () => {
    const l = pageLayout(namedPage("calendar-letter-nine-days"), 640);
    expect(new Set(l.dates.map((d) => d.box.y)).size).toBe(1);
    expect(l.cell.width).toBeCloseTo((640 - 8) / 14);
    expect(l.cell.height / l.cell.width).toBeCloseTo(0.8);
    const short = pageLayout(namedPage("cycle-strip-look"), 640);
    expect(short.cell.width).toBe(64);
    expect(short.dates[0]?.box.x).toBe(320 - 64);
  });
});

describe("a panel too narrow for the page", () => {
  test("lays all of it smaller by one share, never at no size", () => {
    const scene = namedPage("calendar-fish-feed-one-row");
    const l = pageLayout(scene, 160);
    expect(l.cell.width).toBeCloseTo(152 / 7);
    expect(l.cell.height).toBeCloseTo((152 / 7) * 0.8);
    expect(l.heads[0]?.box.x).toBeCloseTo(4);
    expect(pageLayout(scene, 0).cell.width).toBeGreaterThan(0);
  });
});

describe("every scene vector of a page or a strip", () => {
  test("is read and laid", () => {
    expect(pages.length).toBeGreaterThanOrEqual(19);
  });

  for (const { file, scene } of pages) {
    for (const width of WIDTHS) {
      test(`${file} at ${width}: every part within the panel, the dates apart, each cell's figures apart`, () => {
        const l = pageLayout(scene, width);
        expect(laysPage(l)).toBe(true);
        const panel = { x: 0, y: 0, width, height: l.height };
        const parts = [...pageParts(l, "en"), ...wheelButtonParts(l, "en")];
        expect(new Set(parts.map((p) => p.id)).size).toBe(parts.length);
        for (const part of parts) expect(within(part.box, panel), part.id).toBe(true);
        const boxes = [...l.dates.map((d) => d.box), ...l.heads.map((h) => h.box)];
        for (const [i, a] of boxes.entries()) {
          for (const b of boxes.slice(i + 1)) expect(overlap(a, b), `${i}`).toBe(false);
        }
        for (const d of l.dates) {
          expect(d.box.height, `${d.date}`).toBeGreaterThanOrEqual(TARGET);
          const peg = datePegBox(l, d.date);
          const hop = dateHopBox(l, d.date, "30");
          const inCell = [peg, hop, numberBox(l, d.date)];
          // A picture stands beside the number; a blot in its place, under the peg and the hop.
          const picture = l.stamps.find((s) => s.look === "thing" && within(s.box, d.box));
          if (picture !== undefined) inCell.push(picture.box);
          const blot = l.stamps.find((s) => s.look === "blot" && within(s.box, d.box));
          if (blot !== undefined) inCell.splice(2, 1, blot.box);
          for (const [i, a] of inCell.entries()) {
            expect(within(a, d.box), `${d.date} ${i}`).toBe(true);
            for (const b of inCell.slice(i + 1))
              expect(overlap(a, b), `${d.date} ${i}`).toBe(false);
          }
        }
        for (const h of l.heads)
          expect(h.size * reckon(h.hidden ? "?" : h.day.short)).toBeLessThanOrEqual(h.box.width);
        for (const b of l.buttons) {
          expect(b.box.width).toBeGreaterThanOrEqual(TARGET);
          for (const d of l.dates) expect(overlap(b.box, d.box)).toBe(false);
        }
        expect(l.buttons.length > 0).toBe(scene.hop !== null);
      });
    }
  }
});

test("tells a page's panel from a wheel's or a dial's", () => {
  expect(laysPage({ device: "phone", width: 298, height: 16, clocks: [], figures: [] })).toBe(
    false,
  );
});
