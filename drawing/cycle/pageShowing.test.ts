// What a state of a month's page or a strip of dates shows on the panel of cycle: the fish's page
// at its start and a week on, the trail 1 to 7 and the peg on the blot saying "blot"; a strip whose
// peg starts on yesterday, its hop onto today drawn and not numbered; a peg that starts on the 1st
// and counts back to the goal's date and on past it; a hop back; a page with no peg and one whose
// peg stands still; the peg's motion, a day a hop and «+7» a row down in one, held within the
// panel; and, on every state every scene vector of a page or a strip reaches, every part within
// the panel, the peg on its date and a number for each landing off the date counted from.
import { describe, expect, test } from "vitest";
import type { Box } from "../frame.ts";
import { HOP_MS } from "../line/layout.ts";
import type { Drawn } from "../line/shapes.ts";
import { datePegBox, laidDate, pageLayout } from "./page.ts";
import {
  countsFrom,
  pageHeldOf,
  pageLaid,
  pageMotionOf,
  pageMovingAt,
  pageShownParts,
  trailLaid,
} from "./pageShowing.ts";
import { namedPage, PANEL, pages, WIDTHS, within } from "./vectors.fixture.ts";

const looks = (drawn: readonly Drawn[], look: string) => drawn.filter((f) => f.look === look);
const texts = (drawn: readonly Drawn[], look: string) =>
  looks(drawn, look).map((f) => (f.el === "text" ? f.text : ""));

describe("the fish's page", () => {
  const scene = namedPage("calendar-fish-feed-one-row");
  const l = pageLayout(scene, PANEL);
  const at = (hops: number) => pageHeldOf(scene, { hops });

  test("at its start lays the peg on the 11th, at the left of its cell's top, nothing faded and no number", () => {
    const drawn = pageLaid(scene, l, at(0));
    expect(looks(drawn, "peg")).toHaveLength(1);
    expect(looks(drawn, "peg start")).toEqual([]);
    expect(looks(drawn, "hop")).toEqual([]);
    const parts = pageShownParts(scene, l, at(0), "en");
    const peg = parts.find((p) => p.id === "peg");
    expect(peg).toMatchObject({ label: "Pip's peg", look: "11, fish" });
    const eleven = laidDate(l, 11).box;
    expect(within(peg?.box as Box, eleven)).toBe(true);
    expect(peg?.box.x).toBeLessThan(eleven.x + eleven.width / 2);
    expect(parts.every((p) => p.look === "" || p.id === "peg")).toBe(true);
  });

  test("a week on: the trail 1 to 7 from the 12th, the peg on the blot saying no more than the blot", () => {
    const trail = trailLaid(scene, l, at(7));
    expect(trail.map((t) => [t.date, t.count, t.on])).toEqual([
      [12, 1, true],
      [13, 2, true],
      [14, 3, true],
      [15, 4, true],
      [16, 5, true],
      [17, 6, true],
      [18, 7, true],
    ]);
    const drawn = pageLaid(scene, l, at(7));
    expect(looks(drawn, "peg start")).toHaveLength(1);
    expect(texts(drawn, "hop")).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
    const parts = pageShownParts(scene, l, at(7), "en");
    expect(parts.find((p) => p.id === "peg")?.look).toBe("blot");
    expect(parts.find((p) => p.id === "18")).toMatchObject({ label: "blot", look: "Day 7 on" });
    expect(pageShownParts(scene, l, at(7), "ru").find((p) => p.id === "12")?.look).toBe(
      "День 1 вперёд",
    );
    // A trail's number stands at the right of its cell's top, clear of the peg.
    const peg = parts.find((p) => p.id === "peg")?.box as Box;
    const seven = trail.at(-1)?.box as Box;
    expect(seven.x).toBeGreaterThan(peg.x + peg.width);
  });
});

describe("where the count starts", () => {
  test("on the kite fair's strip the peg starts on yesterday: its hop onto today is not numbered", () => {
    const scene = namedPage("calendar-kite-fair-date");
    expect(countsFrom(scene)).toBe(12);
    const l = pageLayout(scene, PANEL);
    const held = pageHeldOf(scene, { hops: 6 });
    expect(trailLaid(scene, l, held).map((t) => [t.date, t.count])).toEqual([
      [13, 1],
      [14, 2],
      [15, 3],
      [16, 4],
      [17, 5],
    ]);
    expect(pageShownParts(scene, l, held, "en").find((p) => p.id === "peg")?.look).toBe("17");
  });

  test("a peg on the 1st counts back to the goal's 11th and on past it", () => {
    const scene = namedPage("cycle-page-other-start");
    const l = pageLayout(scene, PANEL);
    const held = pageHeldOf(scene, { hops: 12 });
    const trail = trailLaid(scene, l, held);
    expect(trail.map((t) => t.count)).toEqual([9, 8, 7, 6, 5, 4, 3, 2, 1, 1, 2]);
    expect(trail.map((t) => t.date)).not.toContain(11);
    const parts = pageShownParts(scene, l, held, "en");
    expect(parts.find((p) => p.id === "2")?.look).toBe("Day 9 back");
    expect(parts.find((p) => p.id === "13")?.look).toBe("Day 2 on");
  });

  test("a peg hopped back counts back from its start where no goal counts from a date", () => {
    const scene = namedPage("cycle-page-cases");
    expect(countsFrom(scene)).toBe(14);
    const l = pageLayout(scene, PANEL);
    const held = pageHeldOf(scene, { hops: -3 });
    expect(trailLaid(scene, l, held).map((t) => [t.date, t.count, t.on])).toEqual([
      [13, 1, false],
      [12, 2, false],
      [11, 3, false],
    ]);
    expect(texts(pageLaid(scene, l, held), "hop")).toEqual(["1", "2", "3"]);
  });
});

describe("a page whose peg does not hop", () => {
  test("with no peg lays nothing and reports none", () => {
    const scene = namedPage("cycle-page-look");
    const l = pageLayout(scene, PANEL);
    const held = pageHeldOf(scene, {});
    expect(pageLaid(scene, l, held)).toEqual([]);
    expect(trailLaid(scene, l, held)).toEqual([]);
    expect(pageShownParts(scene, l, held, "en").some((p) => p.id === "peg")).toBe(false);
  });

  test("with a peg standing still lays it on its date, with no button", () => {
    const scene = namedPage("cycle-page-peg-still");
    const l = pageLayout(scene, PANEL);
    const parts = pageShownParts(scene, l, pageHeldOf(scene, {}), "en");
    expect(parts.find((p) => p.id === "peg")?.look).toBe("9");
    expect(parts.some((p) => p.id === "on")).toBe(false);
  });
});

describe("the peg's motion", () => {
  const scene = namedPage("calendar-fish-feed-one-row");
  const l = pageLayout(scene, PANEL);
  const at = (hops: number) => pageHeldOf(scene, { hops });
  const middle = (b: Box) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });

  test("runs a hop's time for each leg: a week at once, then a day a hop", () => {
    expect(pageMotionOf(at(0), at(1))).toBe(HOP_MS);
    expect(pageMotionOf(at(0), at(7))).toBe(HOP_MS);
    expect(pageMotionOf(at(0), at(10))).toBe(4 * HOP_MS);
    expect(pageMotionOf(at(3), at(3))).toBe(0);
  });

  test("a day on: from the 12th to the 13th, bent up at its half, numbered as it lands", () => {
    const from = middle(datePegBox(l, 12));
    const to = middle(datePegBox(l, 13));
    const start = pageMovingAt(scene, l, at(1), at(2), 0);
    expect(start.held.hops).toBe(1);
    expect(start.peg?.x).toBeCloseTo(from.x);
    const half = pageMovingAt(scene, l, at(1), at(2), 0.5);
    expect(half.peg?.x).toBeCloseTo((from.x + to.x) / 2);
    expect(half.peg?.y).toBeCloseTo(from.y - l.peg);
    const end = pageMovingAt(scene, l, at(1), at(2), 1);
    expect(end).toEqual({ held: { hops: 2 } });
  });

  test("off the fish's Sunday, its start faded as it leaves and no number until it lands", () => {
    const half = pageMovingAt(scene, l, at(0), at(1), 0.5);
    const drawn = pageLaid(scene, l, half.held, half.peg);
    expect(looks(drawn, "peg start")).toHaveLength(1);
    expect(looks(drawn, "hop")).toEqual([]);
  });

  test("«+7»: one row down in one hop, bent to the right, the seven numbers written as it lands", () => {
    const from = middle(datePegBox(l, 11));
    const to = middle(datePegBox(l, 18));
    expect(to.x).toBeCloseTo(from.x);
    const half = pageMovingAt(scene, l, at(0), at(7), 0.5);
    expect(half.held.hops).toBe(0);
    expect(half.peg?.x).toBeCloseTo(from.x + l.peg);
    expect(half.peg?.y).toBeCloseTo((from.y + to.y) / 2);
    const end = pageMovingAt(scene, l, at(0), at(7), 1);
    expect(texts(pageLaid(scene, l, end.held), "hop")).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
  });

  test("a hop back, from the 1st of a row to the last of the row above, bends up too; ten back is a week up and three days", () => {
    // The 1st is a Thursday: the 5th a Monday, the 4th the Sunday over it at the row's end.
    const half = pageMovingAt(scene, l, at(-6), at(-7), 0.5);
    const from = middle(datePegBox(l, 5));
    const to = middle(datePegBox(l, 4));
    expect(to.x).toBeGreaterThan(from.x);
    expect(half.peg?.y).toBeLessThan((from.y + to.y) / 2 - l.peg / 2);
    expect(pageMotionOf(at(0), at(-10))).toBe(4 * HOP_MS);
    const past = pageMovingAt(scene, l, at(0), at(-10), 0.3);
    expect(past.held.hops).toBe(-7);
  });

  test("keeps the flying peg within the panel on a strip with no heading over it", () => {
    const strip = namedPage("calendar-kite-fair-date");
    const ls = pageLayout(strip, PANEL);
    const held = (hops: number) => pageHeldOf(strip, { hops });
    for (const share of [0.1, 0.5, 0.9]) {
      const { peg } = pageMovingAt(strip, ls, held(0), held(1), share);
      expect(peg?.y).toBeGreaterThanOrEqual(ls.peg / 2);
    }
  });

  test("on a page with no peg moves nothing", () => {
    const look = namedPage("cycle-page-look");
    const ll = pageLayout(look, PANEL);
    expect(pageMovingAt(look, ll, { hops: 0 }, { hops: 1 }, 0.5)).toEqual({ held: { hops: 0 } });
  });
});

describe("every state of every scene vector of a page or a strip", () => {
  for (const { file, scene, states } of pages) {
    test(`${file}: every part within the panel, the peg on its date, a number for each landing`, () => {
      for (const width of WIDTHS) {
        const l = pageLayout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        for (const state of states) {
          const held = pageHeldOf(scene, state);
          const at = `${file} at ${width}, ${JSON.stringify(state)}`;
          const parts = pageShownParts(scene, l, held, "en");
          expect(new Set(parts.map((p) => p.id)).size, at).toBe(parts.length);
          for (const part of parts) expect(within(part.box, panel), `${at} ${part.id}`).toBe(true);
          const start = scene.page.start;
          const peg = parts.find((p) => p.id === "peg");
          expect(peg === undefined, at).toBe(start === null);
          if (start === null) continue;
          expect(within(peg?.box as Box, laidDate(l, start + held.hops).box), at).toBe(true);
          const from = countsFrom(scene) as number;
          const passed = Array.from(
            { length: Math.abs(held.hops) },
            (_, i) => start + Math.sign(held.hops) * (i + 1),
          ).filter((date) => date !== from);
          const trail = trailLaid(scene, l, held);
          expect(
            trail.map((t) => t.date),
            at,
          ).toEqual(passed);
          for (const t of trail) expect(within(t.box, laidDate(l, t.date).box), at).toBe(true);
          expect(looks(pageLaid(scene, l, held), "hop"), at).toHaveLength(passed.length);
        }
      }
    });
  }
});
