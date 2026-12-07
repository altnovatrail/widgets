// What a state of a wheel shows on the panel of cycle: the key of the lesson at its start and at
// its step of taps, ten hops on, the first lap's numbers on the first ring and the second's on the
// next, the strip Sun 1 to Tue 10; a week at once; the fork's three ways from the sheet of
// yesterday, a hop onto today drawn and not numbered, and back counted back; the furthest a peg
// hops, its 21st day on the third ring and past the strip; dates on the peg and in the strip; the
// day chosen ringed; and, on every state every scene vector of a wheel reaches, every part within
// the panel, the peg inside the ring by its day, and a number for each hop that leaves today.
import { describe, expect, test } from "vitest";
import { dayAfter, toToday } from "../../kinds/cycle/wheel.ts";
import type { Box } from "../frame.ts";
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
import { wheelLayout } from "./wheel.ts";
import { cellsLaid, hopsLaid, wheelHeldOf, wheelLaid, wheelShownParts } from "./wheelShowing.ts";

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
      label: "Pip's peg",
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

  test("rings the day chosen and says so", () => {
    const held = wheelHeldOf(scene, { hops: 0, chosen: "tue" });
    const ring = looks(wheelLaid(scene, l, held), "chosen");
    expect(ring).toHaveLength(1);
    const tue = l.days.find((d) => d.day.id === "tue")?.box as Box;
    expect(ring[0]).toMatchObject({ el: "rect", x: tue.x - 3 * l.scale, y: tue.y - 3 * l.scale });
    expect(wheelShownParts(scene, l, held, "en").find((p) => p.id === "tue")?.look).toBe("chosen");
    expect(wheelShownParts(scene, l, held, "ru").find((p) => p.id === "tue")?.look).toBe("выбран");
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
          expect(looks(drawn, "hop"), at).toHaveLength(leaving);
          const hops = hopsLaid(scene, l, held);
          for (const [i, a] of hops.entries()) {
            for (const b of hops.slice(i + 1)) expect(overlap(a.box, b.box), at).toBe(false);
          }
          const cells = cellsLaid(scene, l, held);
          expect(cells.length).toBe(
            scene.hop === null || held.hops === 0 ? 0 : Math.min(20, Math.abs(held.hops - to)),
          );
        }
      }
    });
  }
});
