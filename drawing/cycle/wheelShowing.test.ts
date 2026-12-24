// What a state of a wheel shows on the panel of cycle: the key of the lesson at its start and at
// its step of taps, ten hops on, the first lap's numbers on the first ring and the second's on the
// next, the strip Sun 1 to Tue 10; a week at once; the fork's three ways from the sheet of
// yesterday, a hop onto today drawn and not numbered, and back counted back; the furthest a peg
// hops, its 21st day on the third ring and past the strip; dates on the peg and in the strip; the
// day chosen ringed; and, on every state every scene vector of a wheel reaches, every part within
// the panel, the peg inside the ring by its day, and a number for each hop that leaves today; a
// count past twenty days folded, a cell for each whole week and the days left alone numbered; and
// the peg's motion — a day a hop, a week once round in one motion, bent towards the middle.
import { describe, expect, test } from "vitest";
import { dayAfter, toToday } from "../../kinds/cycle/wheel.ts";
import type { Box } from "../frame.ts";
import { HOP_MS } from "../line/layout.ts";
import type { Drawn } from "../line/shapes.ts";
import { jsonIn } from "../vectors.fixture.ts";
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
import { far, folds, pegAround, weeksIn, wheelLayout } from "./wheel.ts";
import {
  cellsLaid,
  hopsLaid,
  legsOf,
  wheelHeldOf,
  wheelLaid,
  wheelMotionOf,
  wheelMovingAt,
  wheelShownParts,
} from "./wheelShowing.ts";

const folder = new URL("../../kinds/cycle/vectors/", import.meta.url);

const looks = (drawn: readonly Drawn[], look: string) => drawn.filter((f) => f.look === look);
const texts = (drawn: readonly Drawn[], look: string) =>
  looks(drawn, look).map((f) => (f.el === "text" ? f.text : ""));

describe("the key of the lesson", () => {
  const scene = namedWheel("cycle-wheel-key");
  const l = wheelLayout(scene, PANEL);

  test("at its start lays the peg by Saturday, nothing faded, no number and no cell", () => {
    const held = wheelHeldOf(scene, { hops: 0, chosen: null });
    const drawn = wheelLaid(scene, l, held);
    expect(looks(drawn, "peg")).toHaveLength(1);
    expect(looks(drawn, "peg start")).toEqual([]);
    expect(looks(drawn, "hop")).toEqual([]);
    expect(looks(drawn, "count")).toEqual([]);
    const parts = wheelShownParts(scene, l, held, "en");
    expect(parts.find((p) => p.id === "peg")).toMatchObject({
      label: "Peg",
      look: "Saturday",
    });
    expect(parts.some((p) => p.id.startsWith("count-"))).toBe(false);
  });

  test("ten hops on: 1 to 7 on the first ring, 8 to 10 on the second, the strip Sun 1 to Tue 10", () => {
    const held = wheelHeldOf(scene, { hops: 10, chosen: null });
    const hops = hopsLaid(scene, l, held);
    expect(hops.map((h) => [h.count, h.gap, h.ring])).toEqual([
      [1, "sat", 0],
      [2, "sun", 0],
      [3, "mon", 0],
      [4, "tue", 0],
      [5, "wed", 0],
      [6, "thu", 0],
      [7, "fri", 0],
      [8, "sat", 1],
      [9, "sun", 1],
      [10, "mon", 1],
    ]);
    const drawn = wheelLaid(scene, l, held);
    expect(looks(drawn, "peg start")).toHaveLength(1);
    expect(texts(drawn, "count-day")).toEqual([
      "Sun",
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
      "Mon",
      "Tue",
    ]);
    expect(texts(drawn, "count-number")).toEqual(
      Array.from({ length: 10 }, (_, i) => String(i + 1)),
    );
    const parts = wheelShownParts(scene, l, held, "en");
    expect(parts.find((p) => p.id === "peg")?.look).toBe("Tuesday");
    expect(parts.find((p) => p.id === "count-10")?.label).toBe("Day 10 on, Tuesday");
    expect(wheelShownParts(scene, l, held, "ru").find((p) => p.id === "count-3")?.label).toBe(
      "День 3 вперёд, Tuesday",
    );
    // The peg stands inside the ring by Tuesday's pill.
    const peg = parts.find((p) => p.id === "peg")?.box as Box;
    const tue = parts.find((p) => p.id === "tue")?.box as Box;
    expect(overlap(peg, tue)).toBe(false);
    expect(
      Math.hypot(peg.x + peg.width / 2 - l.centre.x, peg.y + peg.height / 2 - l.centre.y),
    ).toBeLessThan(
      Math.hypot(tue.x + tue.width / 2 - l.centre.x, tue.y + tue.height / 2 - l.centre.y),
    );
  });

  test("a week at once lays a whole lap, seven numbers and seven cells together", () => {
    const held = wheelHeldOf(scene, { hops: 7, chosen: null });
    expect(hopsLaid(scene, l, held).map((h) => h.count)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(cellsLaid(scene, l, held)).toHaveLength(7);
  });

  test("rings the day chosen and says so, where the scene plays the tap on a day beside the hop", () => {
    const scene = namedWheel("cycle-wheel-hop-and-choose");
    const held = wheelHeldOf(scene, { hops: 0, chosen: "tue" });
    const ring = looks(wheelLaid(scene, l, held), "chosen");
    expect(ring).toHaveLength(1);
    const tue = l.days.find((d) => d.day.id === "tue")?.box as Box;
    expect(ring[0]).toMatchObject({ el: "rect", x: tue.x - 3 * l.scale, y: tue.y - 3 * l.scale });
    expect(wheelShownParts(scene, l, held, "en").find((p) => p.id === "tue")?.look).toBe("chosen");
    expect(wheelShownParts(scene, l, held, "ru").find((p) => p.id === "tue")?.look).toBe("выбран");
  });
});

describe("a wheel of the months", () => {
  const scene = namedWheel("calendar-boat-seventeen-months");
  const l = wheelLayout(scene, PANEL);

  test("numbers a year on the first ring and what is past it on the second, a cell a month", () => {
    const held = wheelHeldOf(scene, { hops: 17, chosen: null });
    const hops = hopsLaid(scene, l, held);
    expect(hops.map((h) => h.ring)).toEqual([...Array(12).fill(0), ...Array(5).fill(1)]);
    // The thirteenth stands over the first, in the gap from April to May.
    expect(hops[12]?.gap).toBe(hops[0]?.gap);
    const drawn = wheelLaid(scene, l, held);
    expect(texts(drawn, "count-day").at(-1)).toBe("Sep");
    expect(texts(drawn, "count-number")).toHaveLength(17);
    const said = (lang: "en" | "ru") => {
      const parts = wheelShownParts(scene, l, held, lang);
      return parts.find((p) => p.id === "count-13")?.label;
    };
    expect(said("en")).toBe("Month 13 on, May");
    expect(said("ru")).toBe("Месяц 13 вперёд, May");
    expect(wheelShownParts(scene, l, held, "en").find((p) => p.id === "peg")?.look).toBe(
      "September",
    );
  });

  test("runs a year once round in one motion, then a hop for each month left", () => {
    const from = { hops: 0, chosen: null };
    expect(legsOf(0, 17, 12)).toEqual([12, 1, 1, 1, 1, 1]);
    expect(wheelMotionOf(from, { hops: 12, chosen: null }, 12)).toBe(HOP_MS);
    expect(wheelMotionOf(from, { hops: 17, chosen: null }, 12)).toBe(6 * HOP_MS);
    const landed = wheelMovingAt(scene, l, from, { hops: 17, chosen: null }, 0.25);
    expect(landed.held.hops).toBe(12);
  });
});

describe("the fork of the lesson, the peg on yesterday's sheet", () => {
  const scene = namedWheel("cycle-wheel-fork");
  const l = wheelLayout(scene, PANEL);
  const at = (hops: number) => wheelHeldOf(scene, { hops });

  test("at its start counts nothing: no number and no cell, though the peg stands a day from today", () => {
    expect(hopsLaid(scene, l, at(0))).toEqual([]);
    expect(cellsLaid(scene, l, at(0))).toEqual([]);
  });

  test("from Monday 2 days on: the hop onto today is not numbered, Wednesday is 1", () => {
    expect(hopsLaid(scene, l, at(2)).map((h) => [h.count, h.gap])).toEqual([[1, "tue"]]);
    expect(cellsLaid(scene, l, at(2)).map((c) => [c.count, c.day, c.on])).toEqual([
      [1, "wed", true],
    ]);
  });

  test("back 2 days from Monday: counted back from today, beside the gaps it crossed", () => {
    expect(hopsLaid(scene, l, at(-2)).map((h) => [h.count, h.gap])).toEqual([
      [2, "sun"],
      [3, "sat"],
    ]);
    const cells = cellsLaid(scene, l, at(-2));
    expect(cells.map((c) => [c.count, c.day, c.on])).toEqual([
      [1, "mon", false],
      [2, "sun", false],
      [3, "sat", false],
    ]);
    const parts = wheelShownParts(scene, l, at(-2), "en");
    expect(parts.find((p) => p.id === "count-2")?.label).toBe("Day 2 back, Sunday");
    expect(wheelShownParts(scene, l, at(-2), "ru").find((p) => p.id === "count-2")?.label).toBe(
      "День 2 назад, Sunday",
    );
  });

  test("one hop to today and two on reach Thursday, numbered 1 and 2", () => {
    expect(hopsLaid(scene, l, at(3)).map((h) => h.count)).toEqual([1, 2]);
    expect(wheelShownParts(scene, l, at(3), "en").find((p) => p.id === "peg")?.look).toBe(
      "Thursday",
    );
  });
});

describe("the furthest a peg hops", () => {
  test("from tomorrow twenty days on: 21 on the third ring, the strip's twenty cells full", () => {
    const scene = namedWheel("cycle-wheel-reach");
    const l = wheelLayout(scene, PANEL);
    const held = wheelHeldOf(scene, { hops: 20 });
    const hops = hopsLaid(scene, l, held);
    expect(hops[0]?.count).toBe(2);
    expect(hops.at(-1)).toMatchObject({ count: 21, ring: 2 });
    expect(hops.filter((h) => h.ring === 2).map((h) => h.count)).toEqual([
      15, 16, 17, 18, 19, 20, 21,
    ]);
    const cells = cellsLaid(scene, l, held);
    expect(cells).toHaveLength(20);
    expect(cells[0]?.day).toBe("tue");
  });
});

describe("a count past twenty days", () => {
  const scene = namedWheel("cycle-wheel-weeks-key");
  const l = wheelLayout(scene, PANEL);
  const at = (hops: number) => wheelHeldOf(scene, { hops });

  test("folds each whole week into a tinted cell, and numbers the days left alone", () => {
    const held = at(26);
    const drawn = wheelLaid(scene, l, held);
    expect(texts(drawn, "hop")).toEqual(["22", "23", "24", "25"]);
    expect(texts(drawn, "count-number")).toEqual(["7", "14", "21", "22", "23", "24", "25"]);
    expect(texts(drawn, "count-day")).toEqual(["Fri", "Fri", "Fri", "Sat", "Sun", "Mon", "Tue"]);
    expect(looks(drawn, "count week")).toHaveLength(3);
    expect(looks(drawn, "count")).toHaveLength(4);
    const parts = wheelShownParts(scene, l, held, "en");
    const label = (id: string) => parts.find((p) => p.id === id)?.label;
    expect(label("count-14")).toBe("Week 2, day 14 on, Friday");
    expect(label("count-22")).toBe("Day 22 on, Saturday");
    expect(wheelShownParts(scene, l, held, "ru").find((p) => p.id === "count-21")?.label).toBe(
      "Неделя 3, день 21 вперёд, Friday",
    );
  });

  test("on today writes nothing, and at a whole week its cell alone", () => {
    expect(hopsLaid(scene, l, at(1))).toEqual([]);
    expect(cellsLaid(scene, l, at(1))).toEqual([]);
    expect(hopsLaid(scene, l, at(8))).toEqual([]);
    expect(cellsLaid(scene, l, at(8)).map((c) => c.count)).toEqual([7]);
    // Six days are no week: each has its number and its cell, back too, from today.
    expect(hopsLaid(scene, l, at(7)).map((h) => h.count)).toEqual([1, 2, 3, 4, 5, 6]);
    const back = cellsLaid(scene, l, at(-8));
    expect(back.map((c) => [c.count, c.on, c.day, c.week])).toEqual([
      [7, false, "fri", true],
      [8, false, "thu", false],
      [9, false, "wed", false],
    ]);
  });

  test("holds the furthest the peg goes, back past today, within the strip", () => {
    for (const hops of [-31, 28, 31]) {
      const cells = cellsLaid(scene, l, at(hops));
      expect(cells.every((c) => c.box !== undefined)).toBe(true);
    }
    expect(cellsLaid(scene, l, at(28)).map((c) => c.count)).toEqual([
      7, 14, 21, 22, 23, 24, 25, 26, 27,
    ]);
  });
});

describe("dates", () => {
  test("on the trip's wheel the peg and the strip write the date each hop reaches", () => {
    const scene = namedWheel("calendar-trip-second-sheet");
    const l = wheelLayout(scene, PANEL);
    const held = wheelHeldOf(scene, { hops: 12 });
    const drawn = wheelLaid(scene, l, held);
    expect(texts(drawn, "peg-date")).toEqual(["18"]);
    expect(texts(drawn, "count-number")).toEqual(
      Array.from({ length: 12 }, (_, i) => String(7 + i)),
    );
    const parts = wheelShownParts(scene, l, held, "en");
    expect(parts.find((p) => p.id === "peg")?.look).toBe("Wednesday, 18");
    expect(parts.find((p) => p.id === "count-12")?.label).toBe("Day 12 on, Wednesday, 18");
    expect(l.peg.across).toBeGreaterThan(16 * l.scale);
  });

  test("a date past the 31st is written nowhere: the cell keeps the day's name alone", () => {
    const json = jsonIn(folder, "cycle-wheel-key");
    const scene = wheelOf({
      wheel: {
        ...(json.wheel as object),
        sheets: [{ at: "sat", tag: "today", day: 30 }],
        dates: true,
      },
      operations: { hop: {} },
    });
    const l = wheelLayout(scene, PANEL);
    const held = wheelHeldOf(scene, { hops: 3 });
    const drawn = wheelLaid(scene, l, held);
    expect(texts(drawn, "count-number")).toEqual(["31"]);
    expect(texts(drawn, "count-day")).toEqual(["Sun", "Mon", "Tue"]);
    expect(texts(drawn, "peg-date")).toEqual([]);
    expect(wheelShownParts(scene, l, held, "en").find((p) => p.id === "peg")?.look).toBe("Tuesday");
  });
});

describe("every state of every scene vector of a wheel", () => {
  for (const { file, scene, states } of wheels) {
    test(`${file}: every part within the panel, a number for each hop off today`, () => {
      for (const width of WIDTHS) {
        const l = wheelLayout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        for (const state of states) {
          const held = wheelHeldOf(scene, state);
          const at = `${file} at ${width}, ${JSON.stringify(state)}`;
          const parts = wheelShownParts(scene, l, held, "en");
          expect(new Set(parts.map((p) => p.id)).size, at).toBe(parts.length);
          for (const part of parts) expect(within(part.box, panel), `${at} ${part.id}`).toBe(true);
          expectOutlines(parts, at);
          const peg = parts.find((p) => p.id === "peg")?.box as Box;
          for (const d of l.days) expect(overlap(peg, d.box), `${at} ${d.day.id}`).toBe(false);
          const on = dayAfter(scene.wheel, scene.wheel.start, held.hops);
          expect(
            parts
              .find((p) => p.id === "peg")
              ?.look.startsWith(scene.wheel.days.find((d) => d.id === on)?.label ?? "?"),
          ).toBe(true);
          const to = toToday(scene.wheel);
          const step = held.hops < 0 ? -1 : 1;
          const leaving = Array.from(
            { length: Math.abs(held.hops) },
            (_, i) => step * (i + 1) - to,
          ).filter((d) => d !== 0).length;
          const drawn = wheelLaid(scene, l, held);
          // Where the weeks are folded, the days left after them, from today on, are numbered.
          const away = held.hops === 0 ? 0 : Math.abs(held.hops - to);
          const left = away - 7 * weeksIn(away);
          expect(looks(drawn, "hop"), at).toHaveLength(folds(scene) ? left : leaving);
          const hops = hopsLaid(scene, l, held);
          for (const [i, a] of hops.entries()) {
            for (const b of hops.slice(i + 1)) expect(overlap(a.box, b.box), at).toBe(false);
          }
          const cells = cellsLaid(scene, l, held);
          expect(cells.length).toBe(
            scene.hop === null
              ? 0
              : far(scene)
                ? Math.min(1, weeksIn(away)) + left
                : folds(scene)
                  ? weeksIn(away) + left
                  : Math.min(20, away),
          );
        }
      }
    });
  }
});

describe("the peg's motion", () => {
  const scene = namedWheel("cycle-wheel-key");
  const l = wheelLayout(scene, PANEL);
  const at = (hops: number, chosen: string | null = null) => ({ hops, chosen });
  const from = (a: { x: number; y: number }) => Math.hypot(a.x - l.centre.x, a.y - l.centre.y);
  const sat = l.days[5];
  const sun = l.days[6];
  if (sat === undefined || sun === undefined) throw new Error("the days");

  test("runs a lap for each whole week, then a hop for each day, each a hop's time; none at a choice", () => {
    expect(legsOf(0, 10)).toEqual([7, 1, 1, 1]);
    expect(legsOf(10, 2)).toEqual([-7, -1]);
    expect(legsOf(3, 3)).toEqual([]);
    expect(wheelMotionOf(at(0), at(7))).toBe(HOP_MS);
    expect(wheelMotionOf(at(0), at(10))).toBe(4 * HOP_MS);
    expect(wheelMotionOf(at(0), at(0, "tue"))).toBe(0);
  });

  test("hops a day along its way inside the pills, bent towards the middle, the number written as it lands", () => {
    const start = wheelMovingAt(scene, l, at(0), at(1), 0);
    expect(start.held.hops).toBe(0);
    expect(start.peg?.x).toBeCloseTo(sat.peg.x);
    expect(start.peg?.y).toBeCloseTo(sat.peg.y);
    const half = wheelMovingAt(scene, l, at(0), at(1), 0.5);
    expect(half.held.hops).toBe(0);
    const middle = pegAround(l, (sat.angle + sun.angle) / 2);
    expect(from(half.peg ?? middle)).toBeCloseTo(from(middle) - l.peg.across);
    const drawn = wheelLaid(scene, l, half.held, half.peg);
    expect(looks(drawn, "peg start")).toHaveLength(1);
    expect(looks(drawn, "hop")).toEqual([]);
    expect(looks(drawn, "peg")[0]).toMatchObject({ cx: half.peg?.x, cy: half.peg?.y });
    const end = wheelMovingAt(scene, l, at(0), at(1), 1);
    expect(end).toEqual({ held: at(1) });
    expect(texts(wheelLaid(scene, l, end.held), "hop")).toEqual(["1"]);
  });

  test("runs a week once round in one motion, its seven numbers written together as it lands", () => {
    const half = wheelMovingAt(scene, l, at(0), at(7), 0.5);
    expect(half.held.hops).toBe(0);
    // Half way round from Saturday, on the wheel's other side.
    expect(half.peg?.x ?? 0).toBeGreaterThan(l.centre.x);
    expect(looks(wheelLaid(scene, l, half.held, half.peg), "hop")).toEqual([]);
    const end = wheelMovingAt(scene, l, at(0), at(7), 1);
    expect(texts(wheelLaid(scene, l, end.held), "hop")).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
    ]);
  });

  test("lands a lap before the days left, back below 0, and keeps the choice it moves to", () => {
    expect(wheelMovingAt(scene, l, at(0), at(10), 0.3).held.hops).toBe(7);
    expect(wheelMovingAt(scene, l, at(0), at(10), 0.6).held.hops).toBe(8);
    const back = wheelMovingAt(scene, l, at(0), at(-2), 0.75);
    expect(back.held.hops).toBe(-1);
    expect(back.peg).toBeDefined();
    expect(wheelMovingAt(scene, l, at(0), at(10), 2).held.hops).toBe(10);
    expect(wheelMovingAt(scene, l, at(0), at(0, "tue"), 0.5)).toEqual({ held: at(0, "tue") });
  });
});
