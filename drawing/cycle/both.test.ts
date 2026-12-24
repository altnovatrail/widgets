// The panel of a clock that turns by an hour and by five minutes at once: its four buttons in the
// corners its round leaves, or in two rows under it beside another clock, each a finger's target
// clear of the round, the label and one another at every width; the whole hours it has gone, a count
// apart from the fives' numbers and clear of them; its motion, the hours first; the hour kept that
// its hours brought it to; the solver's way by both; and what its taps play and are refused by.
import { describe, expect, test } from "vitest";
import type { State } from "../../kinds/cycle/kind.ts";
import { reckon } from "../cards/picture.ts";
import type { Box } from "../frame.ts";
import { HOP_MS } from "../line/layout.ts";
import type { Drawn } from "../line/shapes.ts";
import { movedParts, reachIn, tapSaid, targets } from "./gesture.ts";
import { buttonParts, type LaidClock, layout, SIZED, SIZES, TARGET } from "./layout.ts";
import { heldOf, motionOf, movingAt, shownParts, stateLaid, timeNow } from "./showing.ts";
import { answerShown, joined, type Showing, shownLaid, shownSaid, wayShown } from "./shown.ts";
import { dialOf, named, overlap, PANEL, within } from "./vectors.fixture.ts";

const turned = (hours: number, hops: number, id = "A"): State => ({
  hops: { [id]: { "60": hours, "5": hops } },
});
const looks = (drawn: readonly Drawn[], look: string) => drawn.filter((f) => f.look === look);
const texts = (drawn: readonly Drawn[], look: string) =>
  looks(drawn, look).map((f) => (f.el === "text" ? f.text : ""));
/** The box a line of text is reckoned to fill. */
const written = (f: Drawn): Box => {
  if (f.el !== "text") throw new Error(f.look);
  const width = reckon(f.text) * f.size;
  return { x: f.x - width / 2, y: f.y - f.size / 2, width, height: f.size };
};
/** How far a box stands off a clock's round and the numbers past its rim. */
const clear = (c: LaidClock, b: Box): number => {
  const out = Math.max(
    ...c.gaps.map((g) => Math.hypot(g.hop.x - c.centre.x, g.hop.y - c.centre.y)),
  );
  const x = Math.min(Math.max(c.centre.x, b.x), b.x + b.width);
  const y = Math.min(Math.max(c.centre.y, b.y), b.y + b.height);
  return Math.hypot(x - c.centre.x, y - c.centre.y) - out;
};
const shownOf = (shown: Showing | string): Showing => {
  if (typeof shown === "string") throw new Error(shown);
  return shown;
};

/** Clock A at 1:15 that turns by both hops, in a row before so many more clocks. */
const beside = (more: number) => {
  const ids = ["A", "b", "c", "d"].slice(0, more + 1);
  return dialOf({
    dial: {
      face: "numbers",
      clocks: ids.map((id, i) => ({ id, time: `${i + 1}:15`, label: id })),
      rows: [ids],
    },
    operations: { hop: { clocks: ["A"], minutes: [60, 5], within: 12 } },
  });
};

const key = named("cycle-both-key");
const fork = named("cycle-both-fork");

describe("the four buttons", () => {
  test("stand in the corners of a clock alone, the hour's over the five minutes', and take no height", () => {
    for (const [width, across, side] of [
      [SIZED.narrow, 185, SIZES.phone.corner],
      [SIZED.wide, 220, SIZES.ipad.corner],
    ] as const) {
      const l = layout(key, width);
      const [a] = l.clocks;
      if (a?.hourButtons == null || a.buttons === null) throw new Error("the buttons");
      expect(a.size).toBe(across);
      const { hourButtons: hour, buttons: five } = a;
      for (const b of [hour.back, hour.on, five.back, five.on]) {
        expect([b.width, b.height]).toEqual([side, 36]);
      }
      expect(hour.back.x).toBe(five.back.x);
      expect(hour.on.x).toBe(five.on.x);
      expect(hour.back.x + side).toBeLessThan(a.centre.x);
      expect(hour.on.x).toBeGreaterThan(a.centre.x);
      expect(hour.back.y + 36).toBeLessThan(a.centre.y);
      expect(five.back.y).toBeGreaterThan(a.centre.y);
      // The panel is as high as the clock with its gaps' room, and no more.
      const { top } = width === SIZED.narrow ? SIZES.phone : SIZES.ipad;
      expect(l.height).toBeCloseTo(2 * top + 1.16 * across);
      expect(buttonParts(a, "ru").map((part) => [part.id, part.label])).toEqual([
        ["A-back-hour", "Часы A, на час назад"],
        ["A-on-hour", "Часы A, на час вперёд"],
        ["A-back", "Часы A, на 5 минут назад"],
        ["A-on", "Часы A, на 5 минут вперёд"],
      ]);
    }
  });

  test("are a finger's targets clear of the round, the words and one another, at every width, alone and in a row", () => {
    for (const scene of [key, fork, beside(1), beside(2), beside(3)]) {
      for (let width = 160; width <= 900; width += 7) {
        const l = layout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        const a = l.clocks.find((c) => c.hourButtons !== null);
        if (a?.hourButtons == null || a.buttons === null) throw new Error("the buttons");
        const at = `${l.clocks.length} at ${width}`;
        const boxes = [a.hourButtons.back, a.hourButtons.on, a.buttons.back, a.buttons.on];
        for (const [i, b] of boxes.entries()) {
          expect(Math.min(b.width, b.height), at).toBeGreaterThanOrEqual(TARGET);
          expect(clear(a, b), at).toBeGreaterThan(0);
          for (const other of boxes.slice(i + 1)) expect(overlap(b, other), at).toBe(false);
          for (const label of looks(l.figures, "label")) {
            expect(overlap(b, written(label)), at).toBe(false);
          }
          if (width >= SIZED.narrow) expect(within(b, panel), at).toBe(true);
        }
      }
    }
  });

  test("step nowhere as the panel grows", () => {
    let before = layout(key, PANEL);
    for (let width = PANEL + 1; width <= 900; width++) {
      const now = layout(key, width);
      const [a, b] = [before.clocks[0], now.clocks[0]];
      expect(Math.abs(now.height - before.height)).toBeLessThan(1);
      for (const which of ["hourButtons", "buttons"] as const) {
        const [was, is] = [a?.[which]?.back, b?.[which]?.back];
        expect(Math.abs((is?.x ?? 0) - (was?.x ?? 0)), `${width}`).toBeLessThan(2);
        expect(Math.abs((is?.width ?? 0) - (was?.width ?? 0))).toBeLessThan(1);
      }
      before = now;
    }
  });

  test("write the hour in the panel's language and the five minutes as a digit, and none on a hosted panel", () => {
    const l = layout(key, PANEL);
    const held = heldOf(key, turned(0, 0));
    expect(texts(stateLaid(l, held, "en"), "button-face")).toEqual(["◀ 1 h", "1 h ▶"]);
    expect(texts(stateLaid(l, held, "ru"), "button-face")).toEqual(["◀ 1 ч", "1 ч ▶"]);
    expect(texts(l.figures, "button-face")).toEqual(["◀ 5", "5 ▶"]);
    const hosted = layout(key, PANEL, [], true);
    expect(targets(hosted)).toEqual([]);
    const away = stateLaid(hosted, heldOf(key, turned(-2, 0)), "en");
    expect(texts(away, "button-face")).toEqual([]);
    expect(texts(away, "hours")).toEqual(["2 h"]);
  });
});

describe("the whole hours it has gone", () => {
  test("are a count by the button of their way, clear of the round, the buttons and the fives' numbers", () => {
    for (const scene of [key, fork, beside(1), beside(2), beside(3)]) {
      const [clock] = scene.turning as string[];
      for (const width of [PANEL, 390, 500, 640]) {
        const l = layout(scene, width);
        const a = l.clocks.find((c) => c.clock.id === clock) as LaidClock;
        for (const hours of [-5, -1, 2, 5]) {
          for (const hops of [-12, 12]) {
            const state = turned(hours, hops, clock);
            const drawn = stateLaid(l, heldOf(scene, state), "ru");
            const [count] = looks(drawn, "hours");
            if (count?.el !== "text") throw new Error("the count");
            const at = `${l.clocks.length} at ${width}: ${hours}`;
            expect(count.text, at).toBe(`${Math.abs(hours)} ч`);
            expect(count.size, at).toBeGreaterThanOrEqual(8);
            expect(count.x < a.centre.x, at).toBe(hours < 0);
            const box = written(count);
            expect(within(box, { x: 0, y: 0, width, height: l.height }), at).toBe(true);
            const numbers = looks(drawn, "hop").map(written);
            expect(numbers).toHaveLength(12);
            const buttons = buttonParts(a, "ru").map((part) => part.box);
            for (const other of [...numbers, ...buttons]) {
              expect(overlap(box, other), at).toBe(false);
            }
          }
        }
      }
    }
  });

  test("stand beside the fives' numbers, which go on from the time they brought it to", () => {
    const l = layout(key, PANEL);
    const held = heldOf(key, turned(-2, -3));
    const drawn = stateLaid(l, held, "en");
    expect(texts(drawn, "hours")).toEqual(["2 h"]);
    expect(texts(drawn, "hop")).toEqual(["5", "10", "15"]);
    expect(looks(drawn, "hand-short start")).toHaveLength(1);
    expect(timeNow(l.clocks[0] as LaidClock, held)).toEqual([11, 0]);
    const look = (state: State, lang: "en" | "ru") =>
      shownParts(l, heldOf(key, state), lang).find((part) => part.id === "A")?.look;
    expect(look(turned(-2, -3), "en")).toBe("now 11:00, 2 h back");
    expect(look(turned(-2, -3), "ru")).toBe("сейчас 11:00, 2 ч назад");
    expect(look(turned(3, 0), "en")).toBe("now 4:15, 3 h on");
    expect(look(turned(3, 0), "ru")).toBe("сейчас 4:15, 3 ч вперёд");
    expect(look(turned(0, -3), "en")).toBe("now 1:00");
    expect(look(turned(0, 0), "en")).toBe("");
  });
});

describe("a hop's motion", () => {
  const l = layout(key, PANEL);
  const a = l.clocks[0] as LaidClock;
  const at = (hours: number, hops: number) => heldOf(key, turned(hours, hops));

  test("runs a hop's time for each, the hours first, and never longer than twelve", () => {
    expect(motionOf(at(0, 0), at(-1, 0))).toBe(HOP_MS);
    expect(motionOf(at(0, 0), at(-2, -7))).toBe(9 * HOP_MS);
    expect(motionOf(at(5, 12), at(-5, -12))).toBe(12 * HOP_MS);
    const share = (k: number) => movingAt(at(0, 0), at(-2, -2), k);
    expect(share(0.25)).toMatchObject({ held: at(-1, 0) });
    expect(share(0.75)).toMatchObject({ held: at(-2, -1) });
    expect(share(1)).toMatchObject({ held: at(-2, -2), turn: new Map([["A", 0]]) });
    // Half an hour's hop is six of its fives; half a five's is half of one.
    expect(share(0.125).turn.get("A")).toBeCloseTo(-6);
    expect(share(0.625).turn.get("A")).toBeCloseTo(-0.5);
  });

  test("turns the long hand once round for an hour, and keeps the fives gone", () => {
    const half = movingAt(at(0, -3), at(-1, -3), 0.5);
    expect(half.held).toEqual(at(0, -3));
    const drawn = stateLaid(l, half.held, "en", half.turn);
    // 1:00 less half an hour: the long hand down at 6.
    const [long] = looks(drawn, "hand-long");
    const [down] = looks(stateLaid(l, at(0, -9), "en"), "hand-long");
    expect(long).toEqual(down);
    expect(a.clock.id).toBe("A");
  });
});

describe("the hour kept from a position turned", () => {
  const kept = heldOf(fork, {
    ...turned(-1, 0, "T"),
    supposed: { clock: "T", by: -8, hour: "kept" },
  } as State);

  test("is the hour its hours brought it to: 7:30 from 7:10, under the tag over the clock", () => {
    for (const width of [PANEL, 390, 640]) {
      const l = layout(fork, width);
      const t = l.clocks[0] as LaidClock;
      expect(timeNow(t, kept)).toEqual([7, 30]);
      const drawn = stateLaid(l, kept, "ru");
      const [tag] = looks(drawn, "off-tag");
      if (tag?.el !== "rect") throw new Error("the tag");
      expect(tag.x + tag.width / 2).toBeCloseTo(t.centre.x);
      expect(clear(t, tag)).toBeGreaterThan(0);
      for (const { box } of buttonParts(t, "ru")) expect(overlap(tag, box)).toBe(false);
      expect(texts(drawn, "hours")).toEqual(["1 ч"]);
      const parts = shownParts(l, kept, "ru");
      expect(parts.find((part) => part.id === "T")?.look).toBe(
        "сейчас 7:30, 1 ч назад, не сходится",
      );
      // The short hand stays where the hours alone left it.
      const before = shownParts(l, heldOf(fork, turned(-1, 0, "T")), "ru");
      const short = (list: typeof parts) => list.find((part) => part.id === "T-short")?.box;
      expect(short(parts)).toEqual(short(before));
    }
  });

  test("comes and goes with its fives alone, the hours where they are", () => {
    const before = heldOf(fork, turned(-1, -2, "T"));
    expect(motionOf(before, kept)).toBe(8 * HOP_MS);
    expect(movingAt(before, kept, 0).held.hours).toEqual(new Map([["T", -1]]));
  });
});

describe("the solver's way by both hops", () => {
  test("counts the whole hours in the corner and rings the fives past them", () => {
    const way = shownOf(wayShown(key));
    expect(way.hours).toEqual({ clock: "A", by: -2 });
    expect(way.way.map((ring) => [ring.hour, ring.hop])).toEqual([
      [2, 5],
      [1, 10],
      [12, 15],
      [11, 20],
      [10, 25],
      [9, 30],
      [8, 35],
    ]);
    for (const width of [PANEL, 640]) {
      const l = layout(key, width);
      const { figures, marks } = shownLaid(l, way, "ru");
      expect(marks).toHaveLength(7);
      expect(texts(figures, "way-hop")).toEqual(["2 ч", "5", "10", "15", "20", "25", "30", "35"]);
      // The learner's own count stands over it, and neither covers the other.
      const own = looks(stateLaid(l, heldOf(key, turned(-2, 0)), "ru"), "hours").map(written);
      const [count] = looks(figures, "way-hop").map(written);
      expect(overlap(own[0] as Box, count as Box)).toBe(false);
    }
    const parts = shownParts(layout(key, PANEL), heldOf(key, turned(0, 0)), "en");
    const said = (lang: "en" | "ru") =>
      shownSaid(parts, way, lang).find((part) => part.id === "A")?.look;
    expect(said("en")).toBe("hop shown 2 h back");
    expect(said("ru")).toBe("показан прыжок 2 ч назад");
  });

  test("is the count alone where the goal asks whole hours, and stays beside the answer's hands", () => {
    const hours = shownOf(wayShown(named("cycle-both-key-hours")));
    expect(hours).toMatchObject({ way: [], hours: { by: -2 } });
    const both = joined(shownOf(wayShown(key)), shownOf(answerShown(key)));
    expect(both).toMatchObject({ hours: { by: -2 }, hands: { clock: "A", time: [10, 40] } });
    const fives = shownOf(wayShown(named("clocks-cycle-hut-clock-slow")));
    expect(fives.hours).toBeNull();
    expect(fives.way).toHaveLength(7);
  });

  test("of how long counts on to the other clock, the answer its hands alone", () => {
    const museum = named("clocks-cycle-museum-rainy-day");
    expect(shownOf(wayShown(museum))).toMatchObject({ hours: { clock: "A", by: 3 } });
    expect(shownOf(wayShown(museum)).way).toHaveLength(9);
    expect(answerShown(museum)).toMatchObject({
      way: [],
      hours: null,
      hands: { clock: "A", time: [2, 25] },
    });
  });
});

describe("what its taps play", () => {
  test("an hour or five minutes, each named by its minutes, in the order of the parts", () => {
    const hop = (by: number, minutes: number) => ({ hop: { clock: "A", by, minutes } });
    expect(targets(layout(key, PANEL)).map((t) => [t.id, t.move])).toEqual([
      ["A-back-hour", hop(-1, 60)],
      ["A-on-hour", hop(1, 60)],
      ["A-back", hop(-1, 5)],
      ["A-on", hop(1, 5)],
    ]);
    expect(movedParts({ move: { hop: { clock: "A", by: -2, minutes: 60 } } })).toEqual([
      "A-back-hour",
    ]);
    expect(movedParts({ move: { hop: { clock: "A", by: 4, minutes: 5 } } })).toEqual(["A-on"]);
  });

  test("says of an hour too many how far the clock goes, and of a thirteenth five that it is an hour", () => {
    const [hour, , five] = targets(layout(key, PANEL));
    if (hour === undefined || five === undefined) throw new Error("the targets");
    const said = (target: typeof hour, lang: "en" | "ru") =>
      tapSaid(target, [], "too-far", lang, reachIn(key, target.move));
    expect(said(hour, "en")).toBe("The clock goes no further than 5 hours from its start.");
    expect(said(hour, "ru")).toBe("Дальше пяти часов от начала часы не идут.");
    expect(said(five, "en")).toBe("That is a whole hour in fives: for an hour there is «1 h».");
    expect(said(five, "ru")).toBe("Это целый час по пять минут: для часа есть «1 ч».");
  });
});
