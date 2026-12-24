// The panel of a wheel whose peg goes past a month: all the whole weeks of its count in one cell of
// the strip, the days left alone numbered round it, a year's motion as long as a dozen hops, the
// solver's way once back at today; and the marks of dates reached, each by its day clear of all else
// at every width, a hidden one's room kept.
import { describe, expect, test } from "vitest";
import { reckon } from "../cards/picture.ts";
import { HOP_MS } from "../line/layout.ts";
import type { Drawn } from "../line/shapes.ts";
import { wheelShownLaid, wheelWay } from "./daysShown.ts";
import { reachIn, tapSaid, wheelTargets } from "./gesture.ts";
import { BUTTON, SIZED, TARGET } from "./layout.ts";
import { named as dial, namedWheel, overlap, PANEL, wheelOf, within } from "./vectors.fixture.ts";
import { FAR_CELLS, far, folds, overFrame, wheelLayout, wheelParts } from "./wheel.ts";
import {
  cellsLaid,
  hopsLaid,
  wheelHeldOf,
  wheelLaid,
  wheelMotionOf,
  wheelMovingAt,
  wheelShownParts,
} from "./wheelShowing.ts";

const key = namedWheel("cycle-far-key");
const fork = namedWheel("cycle-far-fork");
const year = namedWheel("cycle-far-year");
const at = (hops: number) => ({ hops, chosen: null });
const texts = (drawn: readonly Drawn[], look: string) =>
  drawn.flatMap((f) => (f.el === "text" && f.look === look ? [f.text] : []));

describe("the strip past a month", () => {
  test("holds all the whole weeks in one cell and a cell for each day left, at places of their own", () => {
    const l = wheelLayout(fork, PANEL);
    expect([far(fork), folds(fork)]).toEqual([true, true]);
    expect(l.cells).toHaveLength(1 + FAR_CELLS.days);
    expect(new Set(l.cells.map((cell) => cell.y)).size).toBe(1);
    const counts = (hops: number) =>
      cellsLaid(fork, l, at(hops)).map((cell) => [cell.count, l.cells.indexOf(cell.box)]);
    expect(counts(62)).toEqual([
      [56, 0],
      [57, 1],
      [58, 2],
      [59, 3],
      [60, 4],
      [61, 5],
      [62, 6],
    ]);
    expect(counts(56)).toEqual([[56, 0]]);
    // With no whole week its place stays empty, so no day moves as the first comes.
    expect(counts(3)).toEqual([
      [1, 1],
      [2, 2],
      [3, 3],
    ]);
    expect(counts(0)).toEqual([]);
    expect(counts(-9)).toEqual([
      [7, 0],
      [8, 1],
      [9, 2],
    ]);
  });

  test("writes how many sevens the weeks are, and numbers the days left alone round the wheel", () => {
    const l = wheelLayout(fork, PANEL);
    const drawn = wheelLaid(fork, l, at(62));
    expect(texts(drawn, "count-weeks")).toEqual(["8 × 7"]);
    expect(texts(drawn, "count-day")[0]).toBe("Fri 56");
    expect(texts(drawn, "hop")).toEqual(["57", "58", "59", "60", "61", "62"]);
    const label = (lang: "en" | "ru") =>
      wheelShownParts(fork, l, at(62), lang).find((part) => part.id === "count-56")?.label;
    expect(label("en")).toBe("Weeks: 8, day 56 on, Friday");
    expect(label("ru")).toBe("Недель: 8, день 56 вперёд, Friday");
  });

  test("holds a year at every width: 52 weeks and a number of three digits, within the panel", () => {
    for (const width of [160, PANEL, 390, 640]) {
      const l = wheelLayout(year, width);
      const panel = { x: 0, y: 0, width, height: l.height };
      const held = at(365);
      for (const cell of cellsLaid(year, l, held)) expect(within(cell.box, panel)).toBe(true);
      for (const f of wheelLaid(year, l, held)) {
        if (f.el !== "text") continue;
        const wide = reckon(f.text) * f.size;
        expect(f.x - wide / 2, `${f.text} at ${width}`).toBeGreaterThanOrEqual(0);
        expect(f.x + wide / 2, `${f.text} at ${width}`).toBeLessThanOrEqual(width);
      }
      expect(hopsLaid(year, l, held).map((hop) => hop.count)).toEqual([365]);
    }
  });
});

describe("the peg's motion past a month", () => {
  const l = wheelLayout(year, PANEL);

  test("takes a hop's time a week and a day left, and never more than twelve", () => {
    expect(wheelMotionOf(at(0), at(62))).toBe(12 * HOP_MS);
    expect(wheelMotionOf(at(0), at(30))).toBe(6 * HOP_MS);
    expect(wheelMotionOf(at(0), at(365))).toBe(12 * HOP_MS);
    expect(wheelMovingAt(year, l, at(0), at(365), 0.5).held.hops).toBe(26 * 7);
    expect(wheelMovingAt(year, l, at(0), at(365), 1)).toEqual({ held: at(365) });
  });
});

describe("the solver's way past a month", () => {
  test("rings today once, at the last whole week, and the days left after it", () => {
    const way = wheelWay(fork);
    if (typeof way === "string") throw new Error(way);
    expect(way.landed.map((landed) => [landed.part, landed.hop])).toEqual([
      ["fri", 56],
      ["sat", 57],
      ["sun", 58],
      ["mon", 59],
      ["tue", 60],
      ["wed", 61],
      ["thu", 62],
    ]);
    const { figures } = wheelShownLaid(fork, wheelLayout(fork, PANEL), at(0), way);
    expect(texts(figures, "way-hop")).toEqual(["56", "57", "58", "59", "60", "61", "62"]);
  });

  test("rings no whole week of a count that has none, though its peg goes a year", () => {
    const few = { ...fork, goal: { asks: "after", days: 3 } } as typeof fork;
    const way = wheelWay(few);
    if (typeof way === "string") throw new Error(way);
    expect(way.landed.map((landed) => landed.hop)).toEqual([1, 2, 3]);
  });
});

describe("a sheet at the foot of a wheel that folds its weeks", () => {
  const from = (today: string, days: number) =>
    wheelOf({
      wheel: {
        days: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((id) => ({
          id,
          label: id,
          short: id,
        })),
        today,
        sheets: [{ at: today, tag: "30 сентября" }],
      },
      operations: { hop: { week: true } },
      goal: { after: { days } },
    });

  test("stands right under its day, clear of the lowest gap and every number, and leaves the buttons in sight", () => {
    for (const today of ["thu", "fri"]) {
      for (const days of [31, 62]) {
        for (const width of [PANEL, 390, 480, 640]) {
          const scene = from(today, days);
          const l = wheelLayout(scene, width);
          const name = `${today}, ${days} days at ${width}`;
          const box = l.sheets[0]?.box as (typeof l.days)[number]["box"];
          const day = l.days.find((d) => d.day.id === today)?.box as typeof box;
          expect(box.y - day.y - day.height, name).toBeCloseTo(4 * l.scale, 6);
          expect(box.x < day.x + day.width && day.x < box.x + box.width, name).toBe(true);
          const lowest = l.gaps.find((g) => g.from === "thu")?.box as typeof box;
          for (const other of [lowest, ...l.days.map((d) => d.box), ...l.buttons.map((b) => b.box)])
            expect(overlap(box, other), name).toBe(false);
          // A week and a day each way, so every gap has its number.
          for (const hops of [days, -days])
            for (const { box: number } of hopsLaid(scene, l, at(hops)))
              expect(overlap(box, number), name).toBe(false);
          if (width === PANEL)
            for (const { box: b } of l.buttons) expect(b.y + b.height, name).toBeLessThan(230);
        }
      }
    }
  });

  test("stays along the wheel's radius where no week is folded", () => {
    const l = wheelLayout(from("thu", 10), PANEL);
    const [box, day] = [l.sheets[0]?.box, l.days.find((d) => d.day.id === "thu")?.box];
    if (box === undefined || day === undefined) throw new Error("thu");
    expect(box.y - day.y - day.height).toBeGreaterThan(4 * l.scale + 1);
  });
});

describe("a mark of a date reached", () => {
  const marked = namedWheel("cycle-far-marks");

  test("lies by its day, clear of the days, the gaps, the numbers, the sheet, the buttons and another mark, at every width", () => {
    const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
    // A mark by each day but the sheet's in turn, in the longest words of a tag.
    const each = [1, 2, 3, 4, 5, 6].map((count) =>
      wheelOf({
        wheel: {
          days: days.map((id) => ({ id, label: id, short: id })),
          today: "tue",
          sheets: [{ at: "tue", tag: "30 September" }],
          marks: [{ days: 28 + count, tag: "30 сентября" }],
        },
        operations: { hop: { week: true } },
        goal: { after: { days: 61 } },
      }),
    );
    for (const scene of [key, marked, year, ...each]) {
      for (const width of [PANEL, 390, 480, 640]) {
        const l = wheelLayout(scene, width);
        const name = `${scene.wheel.marks.map((m) => m.at)} at ${width}`;
        const panel = { x: 0, y: 0, width, height: l.height };
        expect(l.marks.map((m) => m.at)).toEqual(scene.wheel.marks.map((m) => m.at));
        for (const [i, mark] of l.marks.entries()) {
          expect(within(mark.box, panel), name).toBe(true);
          expect(mark.tagSize, name).toBeGreaterThanOrEqual(12);
          const others = [
            ...l.days.map((d) => d.box),
            ...l.sheets.map((s) => s.box),
            ...l.buttons.map((b) => b.box),
            ...l.cells,
            ...l.marks.slice(i + 1).map((m) => m.box),
          ];
          for (const other of others) expect(overlap(mark.box, other), name).toBe(false);
          for (const gap of l.gaps)
            expect(overFrame(mark.box, gap.corners), `${name}: ${gap.from}`).toBeLessThan(1e-6);
          // Nearer its own day than any other.
          const off = (id: string) => {
            const day = l.days.find((d) => d.day.id === id)?.box ?? mark.box;
            return Math.hypot(
              day.x + day.width / 2 - mark.box.x - mark.box.width / 2,
              day.y + day.height / 2 - mark.box.y - mark.box.height / 2,
            );
          };
          for (const id of days)
            expect(off(mark.at), `${name}: ${id}`).toBeLessThanOrEqual(off(id));
        }
      }
    }
  });

  test("is a part with its tag, said with its day, and hidden by a step keeps its room", () => {
    for (const width of [PANEL, 640]) {
      const l = wheelLayout(key, width);
      const hidden = wheelLayout(key, width, false, ["date-fri"]);
      const parts = (layout: typeof l, lang: "en" | "ru") => wheelParts(key, layout, lang);
      expect(parts(l, "en").find((p) => p.id === "date-fri")?.label).toBe("Mark 5 April");
      expect(parts(l, "ru").find((p) => p.id === "date-fri")?.label).toBe("Метка 5 April");
      expect(parts(l, "en").find((p) => p.id === "fri")?.label).toBe("Friday, 5 April");
      expect(parts(hidden, "en").find((p) => p.id === "fri")?.label).toBe("Friday");
      expect(hidden.marks).toEqual([]);
      expect(texts(hidden.figures, "reached-tag")).toEqual([]);
      expect(texts(l.figures, "reached-tag")).toEqual(["5 April"]);
      expect({ ...hidden, marks: l.marks, figures: l.figures }).toEqual(l);
    }
  });
});

describe("the targets past a month", () => {
  test("are a finger's: the buttons, and each gap's frame along the ring, on a phone too", () => {
    for (const width of [SIZED.narrow, SIZED.wide]) {
      const l = wheelLayout(key, width);
      for (const { box } of l.buttons) expect(box.width).toBe(BUTTON.width);
      for (const { corners, from } of l.gaps) {
        const [a, b] = corners;
        if (a === undefined || b === undefined) throw new Error(from);
        expect(Math.hypot(a.x - b.x, a.y - b.y), from).toBeGreaterThanOrEqual(TARGET - 1e-9);
      }
    }
  });

  test("say a hop past a year is refused by the days the peg goes", () => {
    const [back] = wheelTargets(key, wheelLayout(key, PANEL));
    if (back === undefined) throw new Error("back");
    const said = (lang: "en" | "ru") => tapSaid(back, [], "too-far", lang, reachIn(key, back.move));
    expect(said("en")).toBe("No further than 365 days from the start.");
    expect(said("ru")).toBe("Дальше 365 дней от начала нельзя.");
    expect(wheelHeldOf(key, { hops: 365 })).toEqual({ hops: 365, chosen: null });
    // A dial goes on in hours.
    expect(reachIn(dial("cycle-lesson-key"), back.move)).toEqual({ hours: 12 });
  });
});
