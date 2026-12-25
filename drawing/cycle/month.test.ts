// A month's page whose 1st a learner lays, and one supposed of another length, on the panel of
// cycle: the headings as tiles a finger takes, the cells empty until the 1st is laid, the dates
// after it in the same room; the dates a month supposed leaves out or adds; the taps; and the
// solver's showings of the 1st and of the days that come five times.
import { describe, expect, test } from "vitest";
import type { State } from "../../kinds/cycle/kind.ts";
import { headPart } from "../../kinds/cycle/page.ts";
import type { Drawn } from "../line/shapes.ts";
import { pageShownLaid } from "./daysShown.ts";
import { beginTargets, movedParts, tapSaid } from "./gesture.ts";
import { TARGET } from "./layout.ts";
import { laidDate, type PageLayout, pageAt, pageLayout } from "./page.ts";
import { pageHeldOf, pageShownParts } from "./pageShowing.ts";
import { answerShown, type Showing, wayShown } from "./shown.ts";
import { namedPage, overlap, PANEL, pages, WIDTHS, within } from "./vectors.fixture.ts";

const texts = (l: { readonly figures: readonly Drawn[] }, look: string): string[] =>
  l.figures.flatMap((f) => (f.el === "text" && f.look === look ? [f.text] : []));
const count = (l: PageLayout, look: string) => l.figures.filter((f) => f.look === look).length;
const shown = (showing: Showing | string): Showing => {
  if (typeof showing === "string") throw new Error(showing);
  return showing;
};

describe("the page whose 1st a learner lays", () => {
  const key = namedPage("cycle-month-key");
  const l = pageLayout(key, PANEL);
  const at = (first: string | null) => pageAt(key, l, { first } as State);

  test("starts with its cells empty and its headings to tap, within a phone's sight", () => {
    expect(l.dates).toEqual([]);
    expect(count(l, "date blank")).toBe(6 * 7);
    expect(count(l, "button")).toBe(7);
    expect(l.buttons).toEqual([]);
    expect(l.height).toBeLessThanOrEqual(235);
    expect(pageShownParts(key, l, pageHeldOf(key, {}), "en").map((part) => part.id)).toEqual([
      ...["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map(headPart),
      ...[1, 2, 3, 4, 5, 6].map((week) => `week-${week}`),
    ]);
  });

  test("lays the dates after the 1st and moves them with it, nothing else and no height", () => {
    const mon = at("mon");
    const sun = at("sun");
    expect(mon.dates).toHaveLength(30);
    expect(laidDate(mon, 1).box.x).toBe(l.heads[0]?.box.x);
    expect(laidDate(sun, 1).box.x).toBe(l.heads[6]?.box.x);
    // The 30th stands under Tuesday, the 1st on Monday.
    expect(laidDate(mon, 30).box.x).toBe(l.heads[1]?.box.x);
    for (const laid of [mon, sun]) {
      expect(laid.height).toBe(l.height);
      expect(laid.weeks).toEqual(l.weeks);
      expect(laid.heads.map((h) => h.box)).toEqual(l.heads.map((h) => h.box));
    }
    const look = (lang: "en" | "ru") =>
      pageShownParts(key, mon, { hops: 0 }, lang).find((part) => part.id === "head-mon")?.look;
    expect(look("en")).toBe("the 1st");
    expect(look("ru")).toBe("1-е число");
  });

  test("takes a tap on a heading and on the cell under it, each a finger's and apart", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of pages.filter((v) => v.scene.begins)) {
      for (const width of [...WIDTHS, 1024]) {
        const laid = pageLayout(scene, width);
        const targets = beginTargets(laid);
        expect(targets, file).toHaveLength(7);
        for (const [i, { box }] of targets.entries()) {
          expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(TARGET);
          expect(within(box, { x: 0, y: 0, width, height: laid.height })).toBe(true);
          for (const other of targets.slice(i + 1)) expect(overlap(box, other.box)).toBe(false);
        }
      }
    }
    const [mon] = beginTargets(l);
    if (mon === undefined) throw new Error("a heading");
    expect(mon).toMatchObject({ id: "head-mon", move: { begin: "mon" } });
    const parts = pageShownParts(key, at("mon"), { hops: 0 }, "en");
    expect(tapSaid(mon, parts, undefined, "en")).toBe("Monday, the 1st");
    expect(movedParts({ move: { begin: "mon" } })).toEqual(["head-mon"]);
  });

  test("lays no tile where the host takes the touches, whatever the state", () => {
    const hosted = pageLayout(key, PANEL, true);
    expect(beginTargets(hosted)).toEqual([]);
    expect(count(hosted, "button")).toBe(0);
    expect(beginTargets(pageAt(key, hosted, { first: "mon" }))).toEqual([]);
  });

  test("is shown the way by the headings the dates past four weeks come under, the answer by its own", () => {
    const riddle = namedPage("cycle-month-key-dates");
    const way = shown(wayShown(riddle));
    expect(way.landed).toEqual([
      { part: "head-mon", hop: 1 },
      { part: "head-tue", hop: 2 },
    ]);
    const start = pageLayout(riddle, PANEL);
    expect(pageShownLaid(riddle, start, { hops: 0 }, way)).toEqual({
      figures: [],
      marks: [
        { id: "head-mon", kind: "way" },
        { id: "head-tue", kind: "way" },
      ],
    });
    expect(shown(answerShown(riddle)).framed).toEqual(["head-mon"]);
  });
});

describe("a month supposed of another length", () => {
  const leap = namedPage("cycle-month-fork");
  const l = pageLayout(leap, PANEL);
  const at = (supposed: number | null) => pageAt(leap, l, { supposed } as State);

  test("leaves out the dates past it, and adds those past the month's own, in the same room", () => {
    const own = at(29);
    expect(own.dates.every((d) => d.off === null)).toBe(true);
    expect(own.figures).toEqual(l.figures);
    const short = at(28);
    expect(short.dates).toHaveLength(29);
    expect(laidDate(short, 29).off).toBe("missing");
    expect(texts(short, "date-number missing")).toEqual(["29"]);
    const long = at(31);
    expect(long.dates).toHaveLength(29);
    expect(long.extra.map((d) => d.date)).toEqual([30, 31]);
    expect(texts(long, "date-number extra")).toEqual(["30", "31"]);
    for (const laid of [short, long]) {
      expect(laid.height).toBe(l.height);
      for (const d of [...laid.dates, ...laid.extra]) {
        expect(within(d.box, { x: 0, y: 0, width: PANEL, height: laid.height })).toBe(true);
      }
    }
    const look = (laid: PageLayout, id: string) =>
      pageShownParts(leap, laid, { hops: 0 }, "ru").find((part) => part.id === id)?.look;
    expect(look(short, "29")).toBe("не сходится");
    expect(look(short, "28")).toBe("");
    expect(look(long, "30")).toBeUndefined();
  });

  test("moves nothing else: a page that lays no dates by its state is the layout given", () => {
    const fish = namedPage("calendar-fish-feed-one-row");
    const laid = pageLayout(fish, PANEL);
    expect(pageAt(fish, laid, { hops: 7 })).toBe(laid);
  });
});

describe("the days that come five times", () => {
  test("are shown by the dates past four weeks, and by their headings", () => {
    const three = namedPage("cycle-month-three-days");
    const way = shown(wayShown(three));
    expect(way.landed.map((landed) => landed.part)).toEqual(["29", "30", "31"]);
    const laid = pageShownLaid(three, pageLayout(three, PANEL), { hops: 0 }, way);
    expect(texts(laid, "way-hop")).toEqual(["1", "2", "3"]);
    expect(shown(answerShown(three)).framed).toEqual(["head-sat", "head-sun", "head-mon"]);
  });
});
