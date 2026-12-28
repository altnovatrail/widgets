// A road whose log tells the time of day and draws the gap, with no DOM: the times of the lines and
// of when each sets out, the bar of the gap behind its number, and under the road what the last
// minute did to the gap, which a step may ask; and the letters a task names its two ends by.
import { describe, expect, test } from "vitest";
import type { Move } from "../../kinds/moves/kind.ts";
import { ASKED, type Item, type Over } from "./items.ts";
import { layout } from "./layout.ts";
import type { Seen } from "./rows.ts";
import { minuteShown, type Showing } from "./showings.ts";
import { partsOf, shownItems } from "./shown.ts";
import { changeSaid, paceSaid, timeSaid } from "./text.ts";
import {
  overlap,
  PLAIN,
  plain,
  plainOf,
  seenOf,
  textsOf,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const lorry = plain("moves-motion-clock");
const towards = plain("moves-motion-towards-late");
const PHONE = 298;
const hours = (n: number): Move => ({ minute: n });
const items = (seen: Seen, over: Partial<Over> = {}): Item[] =>
  shownItems(seen, layout(seen.scene, PHONE), { ...PLAIN, ...over });
const part = (seen: Seen, id: string, over: Partial<Over> = {}) =>
  partsOf(seen, layout(seen.scene, PHONE), { ...PLAIN, ...over }).find((p) => p.id === id);
const bars = (all: readonly Item[]): number[] =>
  all.flatMap((item) =>
    "look" in item && item.look === "gap-bar" && "el" in item && item.el === "rect"
      ? [item.width]
      : [],
  );

describe("the time of day", () => {
  test("goes by the hour on a road of kilometres and by the minute on one of metres", () => {
    const at = (clock: number | null, unit: "km" | "m", n: number) => timeSaid({ clock, unit }, n);
    expect([at(6, "km", 0), at(6, "km", 3), at(22, "km", 3)]).toEqual(["6:00", "9:00", "1:00"]);
    expect([at(6, "m", 5), at(6, "m", 65)]).toEqual(["6:05", "7:05"]);
    expect(at(null, "km", 3)).toBe("3");
  });

  test("numbers the lines of the log, under its own head", () => {
    const seen = seenOf(lorry, [hours(2)]);
    expect(textsOf(items(seen), "log-n")).toEqual(["6:00", "7:00", "8:00"]);
    expect(textsOf(items(seen), "log-head")).toEqual(["time"]);
    expect(textsOf(items(seen, { lang: "ru" }), "log-head")).toEqual(["время"]);
    expect(part(seen, "log.2.gap")?.label).toMatch(/^line 8:00, /);
    expect(textsOf(items(seenOf(towards)), "log-head")).toEqual(["h"]);
  });

  test("says when each sets out in place of how long one waits", () => {
    expect(textsOf(items(seenOf(lorry)), "pace")).toEqual([
      "Lorry: 60 km each hour, from 6:00 →",
      "Car: 90 km each hour, from 8:00 →",
    ]);
    const [, car] = (lorry.mode === "road" ? lorry.road.movers : []) as never[];
    expect(paceSaid(car as never, { clock: 6, unit: "km" }, "ru")).toMatch(/, с 8:00 →$/);
    expect(textsOf(items(seenOf(towards)), "pace")[1]).toMatch(/waits 3 h/);
  });
});

describe("the gap drawn", () => {
  test("has a bar in each line, as long as the gap to the widest, none once they meet", () => {
    const all = bars(items(seenOf(lorry, [hours(6)])));
    expect(all).toHaveLength(5);
    const widest = Math.max(...all);
    expect(all.map((width) => Math.round((120 * width) / widest))).toEqual([60, 120, 90, 60, 30]);
    expect(bars(items(seenOf(plain("moves-motion-late"), [hours(4)])))).toEqual([]);
    const hidden = new Set(["log.2.gap"]);
    expect(bars(items(seenOf(lorry, [hours(6)]), { hidden }))).toHaveLength(4);
  });

  test("is said under the road by what the last hour did, nothing at the start", () => {
    const said = (n: number, over: Partial<Over> = {}) =>
      textsOf(items(seenOf(lorry, n === 0 ? [] : [hours(n)]), over), "change");
    expect(said(0)).toEqual([]);
    expect(said(1)).toEqual(["60 km more in an hour"]);
    expect(said(3)).toEqual(["30 km less in an hour"]);
    expect(said(3, { lang: "ru" })).toEqual(["на 30 км меньше за час"]);
    expect(said(3, { hidden: new Set(["change"]) })).toEqual([ASKED]);
    expect(part(seenOf(lorry, [hours(3)]), "change")).toMatchObject({
      look: "30 km less in an hour",
    });
    expect(part(seenOf(lorry), "change")?.look).toBe("");
    expect(part(seenOf(plain("moves-motion-late")), "change")).toBeUndefined();
  });

  test("gives its line to the tutor's words on the next hour", () => {
    const seen = seenOf(lorry, [hours(3)]);
    const showing = minuteShown(lorry, seen.state) as Showing;
    const all = items(seen, { showing });
    expect(textsOf(all, "change")).toEqual([]);
    expect(textsOf(all, "minute-said")).toHaveLength(1);
  });

  test("is told as far where the hour changed nothing", () => {
    expect(changeSaid(0, "m", "en")).toBe("as far as before in a minute");
    expect(changeSaid(0, "km", "ru")).toBe("столько же за час");
    expect(changeSaid(7, "m", "ru")).toBe("на 7 м больше за минуту");
  });
});

describe("the letters of the road's ends", () => {
  const roomOf = (seen: Seen, width: number, look: string) =>
    shownItems(seen, layout(seen.scene, width), PLAIN).flatMap((item) => {
      if (!("roomed" in item) || !("el" in item.roomed) || item.roomed.el !== "text") return [];
      const { look: drawn, text, x, y, size } = item.roomed;
      const box = { x: x - item.room / 2, y: y - size / 2, width: item.room, height: size };
      return drawn === look ? [{ text, box }] : [];
    });

  test.each(WIDTHS)("stand at them at a width of %i, the gap's number clear of them", (width) => {
    const bus = plain("motion-5-old-bus");
    const near = plainOf({
      road: {
        length: 100,
        unit: "km",
        letters: ["A", "B"],
        movers: [
          { id: "bus", picture: "bus", at: 0, speed: 10, goes: "right" },
          { id: "car", picture: "car", at: 0, speed: 20, goes: "right", waits: 5 },
        ],
      },
      moves: ["minute"],
    });
    for (const seen of [
      seenOf(bus),
      seenOf(bus, [hours(7)]),
      seenOf(near),
      seenOf(near, [hours(10)]),
    ]) {
      const letters = roomOf(seen, width, "letter");
      expect(letters.map(({ text }) => text)).toEqual(["A", "B"]);
      const [gap] = roomOf(seen, width, "gap");
      for (const { box } of letters) {
        expect(within(box, { x: 0, y: 0, width, height: 1000 })).toBe(true);
        expect(overlap(box, gap?.box as never)).toBe(false);
      }
      expect(letters[0]?.box.x).toBeLessThan(letters[1]?.box.x as number);
    }
  });

  test("are said of who starts at them", () => {
    const bus = seenOf(plain("motion-5-old-bus"), [hours(7)]);
    const label = (id: string, lang: "en" | "ru") => part(bus, id, { lang })?.label;
    expect([label("mover-bus", "en"), label("mover-car", "en")]).toEqual([
      "Bus, from A",
      "Car, from B",
    ]);
    expect(label("mover-bus", "ru")).toBe("Автобус, из A");
  });

  test("are none where the scene names none", () => {
    expect(textsOf(items(seenOf(lorry)), "letter")).toEqual([]);
    expect(part(seenOf(lorry), "mover-lorry")?.label).toBe("Lorry");
  });
});
