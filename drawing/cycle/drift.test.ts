// Two clocks that part on the panel of cycle: the clocks, the buttons and the table laid on a
// phone's panel within the sight a statement leaves, and beside each other on an iPad's; every
// target a finger's, every text in its box in both languages; the state's hands and the lines
// written; a wrong clock supposed at a time; the motion of an hour on both; the taps; and what the
// solver's showings lay.
import { describe, expect, test } from "vitest";
import type { Time } from "../../kinds/cycle/dial.ts";
import type { State } from "../../kinds/cycle/kind.ts";
import { HOP_MS } from "../line/layout.ts";
import type { Drawn } from "../line/shapes.ts";
import {
  cellOf,
  type DriftLayout,
  driftButtonParts,
  driftLayout,
  driftWords,
  laidClock,
  laysDrift,
} from "./drift.ts";
import {
  type DriftHeld,
  driftHeldOf,
  driftLaid,
  driftMotionOf,
  driftMovingAt,
  driftShownLaid,
  driftShownParts,
  heldUnder,
} from "./driftShowing.ts";
import { driftTargets, movedParts, reachIn, tapSaid } from "./gesture.ts";
import { handsAt, TARGET } from "./layout.ts";
import { answerShown, wayShown } from "./shown.ts";
import { apartLook } from "./text.ts";
import {
  driftOf,
  drifts,
  expectOutlines,
  namedDrift,
  overlap,
  PANEL,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

/** What a statement leaves of a phone's sheet for the panel, in CSS px. */
const SIGHT = 235;
const LANGUAGES = ["en", "ru"] as const;

const texts = (drawn: readonly Drawn[], look: string): string[] =>
  drawn.flatMap((f) => (f.el === "text" && f.look === look ? [f.text] : []));
const looks = (drawn: readonly Drawn[], look: string) => drawn.filter((f) => f.look === look);
const panelOf = (l: DriftLayout) => ({ x: 0, y: 0, width: l.width, height: l.height });

describe("the panel of two clocks that part", () => {
  const key = namedDrift("cycle-drift-key");

  test("lays the clocks one over the other, the buttons and seven hours in a phone's sight", () => {
    const l = driftLayout(key, PANEL);
    expect(laysDrift(l)).toBe(true);
    expect(l.device).toBe("phone");
    expect(l.height).toBeLessThanOrEqual(SIGHT);
    const [right, wrong] = [laidClock(l, "right"), laidClock(l, "wrong")];
    expect(right.centre.x).toBe(wrong.centre.x);
    expect(right.centre.y).toBeLessThan(wrong.centre.y);
    expect(l.lines.map((line) => line.hours)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(l.table.x).toBeGreaterThan(right.box.x + right.size);
  });

  test("lays the clocks side by side on an iPad, larger, the table at their right", () => {
    const l = driftLayout(key, 640);
    expect(l.device).toBe("ipad");
    const right = laidClock(l, "right");
    expect(right.centre.y).toBe(laidClock(l, "wrong").centre.y);
    expect(right.size).toBeGreaterThan(laidClock(driftLayout(key, PANEL), "right").size);
  });

  test("lays no buttons where the host takes the touches, nor on clocks that only show", () => {
    const hosted = driftLayout(key, PANEL, true);
    expect(hosted.buttons).toBeNull();
    expect(driftTargets(hosted)).toEqual([]);
    expect(driftButtonParts(hosted, "en")).toEqual([]);
    const still = driftOf({ drift: { face: "ticks", start: "10:00", gains: 3, within: 4 } });
    expect(driftLayout(still, PANEL).buttons).toBeNull();
    // A step that asks and hops nothing lays the table where its step of taps does.
    const asks = driftOf({
      drift: { face: "numbers", start: "11:00", gains: 10, within: 7 },
      goal: { "wrong-at": { time: "4:00" } },
    });
    expect(driftLayout(asks, PANEL).table).toEqual(driftLayout(key, PANEL).table);
  });

  test.each(drifts.map(({ file, scene, states }) => [file, scene, states] as const))(
    "keeps every part of %s within the panel and apart, its targets a finger's, its words in their boxes",
    (_, scene, states) => {
      for (const width of [...WIDTHS, 1024]) {
        const l = driftLayout(scene, width);
        const targets = driftTargets(l);
        for (const { box } of targets) {
          expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(TARGET);
          expect(within(box, panelOf(l))).toBe(true);
          expect(overlap(box, l.table)).toBe(false);
        }
        const [one, two] = l.clocks.map((c) => c.box);
        if (one === undefined || two === undefined) throw new Error("two clocks");
        for (const box of [one, two]) expect(overlap(box, l.table)).toBe(false);
        expect(overlap(one, two)).toBe(false);
        for (const line of l.lines) expect(within(line.box, l.table)).toBe(true);
        for (const lang of LANGUAGES) {
          for (const state of states) {
            const parts = driftShownParts(l, driftHeldOf(scene, state), lang);
            expectOutlines(parts, `${width}`);
            for (const part of parts) expect(within(part.box, panelOf(l)), part.id).toBe(true);
          }
        }
      }
    },
  );

  test("writes its words in both languages at a size that is read", () => {
    for (const width of WIDTHS) {
      const l = driftLayout(key, width);
      expect(texts(driftWords(l, "en"), "label")).toEqual(["Right clock", "Wrong clock"]);
      expect(texts(driftWords(l, "ru"), "label")).toEqual(["Верные", "Неверные"]);
      expect(texts(driftWords(l, "ru"), "table-head")).toEqual(["ч", "Верные", "Неверные"]);
      expect(texts(driftWords(l, "ru"), "button-face")).toEqual(["◀ 1 ч", "1 ч ▶"]);
      for (const lang of LANGUAGES) {
        for (const f of driftWords(l, lang)) {
          if (f.el === "text") expect(f.size, `${f.text} ${width}`).toBeGreaterThanOrEqual(11);
        }
      }
      expect(l.text).toBeGreaterThanOrEqual(12);
    }
  });
});

describe("a state of the two", () => {
  const key = namedDrift("cycle-drift-key");
  const l = driftLayout(key, PANEL);
  const at = (hours: number): DriftHeld => ({ hours, supposed: null });

  test("writes a line an hour, from the start's, and turns both clocks' hands", () => {
    expect(texts(driftLaid(l, at(0), "en"), "table-text")).toEqual(["0", "11:00", "11:00"]);
    const five = driftLaid(l, at(5), "en");
    expect(texts(five, "table-text").slice(-3)).toEqual(["5", "4:00", "4:50"]);
    expect(texts(five, "table-text")).toHaveLength(18);
    expect(looks(five, "off-rim")).toHaveLength(0);
    const parts = new Map(driftShownParts(l, at(5), "en").map((part) => [part.id, part]));
    expect(parts.get("wrong")).toMatchObject({ label: "Wrong clock", look: "now 4:50" });
    expect(parts.get("line-5")).toMatchObject({ label: "After 5 h", look: "4:00, 4:50" });
    expect(parts.get("line-6")?.look).toBe("");
    const ru = new Map(driftShownParts(l, at(5), "ru").map((part) => [part.id, part.label]));
    expect(ru.get("wrong")).toBe("Неверные часы");
    expect(ru.get("wrong-long")).toBe("Неверные часы, длинная стрелка");
    expect(ru.get("line-0")).toBe("В начале");
    expect(ru.get("line-3")).toBe("Через 3 ч");
    expect(ru.get("on")).toBe("на час вперёд");
  });

  test("marks a time supposed the hours do not give, on the clock and in its line, and no other", () => {
    const fork = namedDrift("cycle-drift-fork");
    const on = driftLayout(fork, PANEL);
    const heldAt = (supposed: string) => driftHeldOf(fork, { hops: 4, supposed } as State);
    const off = driftLaid(on, heldAt("12:20"), "en");
    expect(looks(off, "off-rim")).toHaveLength(1);
    expect(texts(off, "off-text")).toEqual(["12:20"]);
    expect(looks(off, "off-tag")).toHaveLength(1);
    const said = new Map(
      driftShownParts(on, heldAt("12:20"), "ru").map((part) => [part.id, part.look]),
    );
    expect(said.get("wrong")).toBe("сейчас 12:20, не сходится");
    expect(said.get("line-4")).toBe("12:00, 12:20, не сходится");
    expect(said.get("right")).toBe("сейчас 12:00");
    const fits = driftLaid(on, heldAt("11:40"), "en");
    expect(looks(fits, "off-rim")).toHaveLength(0);
    expect(texts(fits, "table-text").slice(-1)).toEqual(["11:40"]);
  });

  test("runs both clocks an hour at a time, the wrong one past its whole turn, a line as each lands", () => {
    expect(driftMotionOf(at(1), at(4))).toBe(3 * HOP_MS);
    expect(driftMotionOf(at(4), at(1))).toBe(3 * HOP_MS);
    const half = driftMovingAt(l, at(0), at(1), 0.5);
    expect(half.held).toEqual(at(0));
    expect(half.turns.right).toBeCloseTo(0.5);
    expect(half.turns.wrong).toBeCloseTo((0.5 * 70) / 60);
    const back = driftMovingAt(l, at(2), at(0), 0.75);
    expect(back.held).toEqual(at(1));
    expect(back.turns.wrong).toBeCloseTo((-0.5 * 70) / 60);
    expect(driftMovingAt(l, at(0), at(2), 1)).toEqual({
      held: at(2),
      turns: { right: 0, wrong: 0 },
    });
    // The hands of the frame are the hands the turns lay.
    const wrong = laidClock(l, "wrong");
    const tip = handsAt(wrong, key.drift.start, half.turns.wrong).long;
    const drawn = looks(driftLaid(l, half.held, "en", half.turns), "hand-long");
    expect(drawn).toHaveLength(2);
    expect(tip).not.toEqual(handsAt(wrong, key.drift.start).long);
  });

  test("runs the wrong clock in the last hour to the time supposed, never by the true one", () => {
    const fork = namedDrift("cycle-drift-fork");
    const on = driftLayout(fork, PANEL);
    const after = { hours: 4, supposed: { time: [12, 20] as Time, fits: false } };
    // From 10:45, three hours on, to 12:20 is 95 minutes of the face.
    const run = driftMovingAt(on, at(0), after, 3.5 / 4);
    expect(run.held).toEqual(at(3));
    expect(run.turns.wrong).toBeCloseTo((0.5 * 95) / 60);
    expect(run.turns.right).toBeCloseTo(0.5);
    // A time supposed before the hour's is gone to backwards, the shorter way round.
    const earlier = { hours: 1, supposed: { time: [7, 30] as Time, fits: false } };
    expect(driftMovingAt(on, at(0), earlier, 0.5).turns.wrong).toBeCloseTo(-0.25);
  });
});

describe("the taps", () => {
  const key = namedDrift("cycle-drift-key");
  const l = driftLayout(key, PANEL);

  test("hop both an hour on or back, and say the wrong clock's time or why not", () => {
    const [back, on] = driftTargets(l);
    expect(back).toMatchObject({ id: "back", move: { hop: { by: -1 } } });
    expect(on).toMatchObject({ id: "on", acts: "wrong", move: { hop: { by: 1 } } });
    if (on === undefined || back === undefined) throw new Error("the buttons");
    const parts = driftShownParts(l, { hours: 1, supposed: null }, "en");
    expect(tapSaid(on, parts, undefined, "en")).toBe("Wrong clock, now 12:10");
    expect(reachIn(key, on.move)).toEqual({ hours: 7 });
    expect(tapSaid(on, parts, "too-far", "ru", { hours: 7 })).toBe(
      "Дальше семи часов от начала часы не идут.",
    );
    expect(tapSaid(back, parts, "before-start", "ru")).toBe("Раньше начала часы не идут.");
    expect(tapSaid(back, parts, "before-start", "en")).toContain("no further back");
    expect(movedParts({ move: { hop: { by: 1 } } })).toEqual(["on"]);
    expect(movedParts({ move: { suppose: { by: 4, time: "12:20" } } })).toEqual([]);
  });
});

describe("the solver's showings", () => {
  test("write the lines down to the hour asked in green, and ring that hour's", () => {
    const scene = namedDrift("cycle-drift-key");
    const l = driftLayout(scene, PANEL);
    const way = wayShown(scene);
    const answer = answerShown(scene);
    if (typeof way === "string" || typeof answer === "string") throw new Error("a showing");
    const held = { hours: 2, supposed: null };
    const laid = driftShownLaid(l, held, way);
    expect(laid.marks).toEqual([]);
    const written = texts(laid.figures, "way-hop");
    expect(written.slice(0, 3)).toEqual(["1", "12:00", "12:10"]);
    expect(written.slice(-3)).toEqual(["5", "4:00", "4:50"]);
    expect(written).toHaveLength(5 * 3);
    expect(looks(laid.figures, "way-line")).toHaveLength(5);
    const five = driftShownLaid(l, held, answer);
    expect(five.marks).toEqual([{ id: "line-5", kind: "answer" }]);
    expect(texts(five.figures, "way-hop")).toEqual(["5", "4:00", "4:50"]);
    // A fork's wrong time gives way to the answer, and a true one stays.
    const fork = namedDrift("cycle-drift-fork");
    const off = driftHeldOf(fork, { hops: 4, supposed: "12:20" });
    const under = driftLaid(driftLayout(fork, PANEL), heldUnder(off, answer), "en");
    expect(texts(under, "table-text").slice(-1)).toEqual(["11:40"]);
    expect(looks(under, "off-rim")).toEqual([]);
    expect(heldUnder(off, undefined)).toBe(off);
    const fits = driftHeldOf(fork, { hops: 4, supposed: "11:40" });
    expect(heldUnder(fits, answer)).toBe(fits);
    const none = driftOf({ drift: { face: "ticks", start: "10:00", gains: 3 } });
    expect(wayShown(none)).toBe("no-goal");
    expect(answerShown(none)).toBe("no-goal");
  });

  test("write their texts in the columns of the table", () => {
    const l = driftLayout(namedDrift("cycle-drift-key"), PANEL);
    const row = l.heading;
    const cells = (["hours", "right", "wrong"] as const).map((column) =>
      cellOf(row, column, l.columns),
    );
    expect(cells[0]?.x).toBe(row.x);
    expect((cells[2]?.x ?? 0) + (cells[2]?.width ?? 0)).toBeCloseTo(row.x + row.width);
    expect((cells[0]?.width ?? 0) + (cells[1]?.width ?? 0)).toBeCloseTo((cells[2]?.x ?? 0) - row.x);
  });
});

describe("two wrong clocks", () => {
  const key = namedDrift("cycle-pair-key");
  const fork = namedDrift("cycle-pair-fork");
  const l = driftLayout(key, PANEL);
  const at = (hours: number): DriftHeld => ({ hours, supposed: null });

  test("have a column each and one of the minutes apart, and the true time where it is told or asked", {
    timeout: 60_000,
  }, () => {
    expect(l.columns).toEqual(["hours", "right", "first", "second", "apart"]);
    expect(texts(driftWords(l, "ru"), "table-head")).toEqual(["ч", "Верно", "1-е", "2-е", "Между"]);
    expect(texts(driftWords(l, "en"), "label")).toEqual(["1st clock", "2nd clock"]);
    const untold = driftLayout(fork, PANEL);
    expect(untold.columns).toEqual(["hours", "first", "second", "apart"]);
    expect(driftLayout(namedDrift("cycle-pair-apart"), PANEL).asksRight).toBe(false);
    for (const { scene } of drifts) {
      for (const width of WIDTHS) {
        const laid = driftLayout(scene, width);
        expect(laid.text).toBeGreaterThanOrEqual(11);
        for (const lang of LANGUAGES) {
          for (const f of driftWords(laid, lang)) {
            if (f.el === "text") expect(f.size, `${f.text} ${width}`).toBeGreaterThanOrEqual(10);
          }
        }
      }
    }
  });

  test("write both faces and how far apart they are, the true time asked a «?»", () => {
    const seven = driftLaid(l, at(7), "en");
    expect(texts(seven, "table-text").slice(-5)).toEqual(["7", "?", "4:28", "3:46", "42"]);
    // Every time at one size, the widest too.
    const sizes = seven.flatMap((f) =>
      f.el === "text" && f.look === "table-text" ? [f.size] : [],
    );
    expect(new Set(sizes).size).toBe(1);
    const said = new Map(driftShownParts(l, at(7), "ru").map((part) => [part.id, part.look]));
    expect(said.get("line-7")).toBe("?, 4:28, 3:46, между ними 42 минуты");
    const labels = driftShownParts(l, at(7), "ru").map((part) => part.label);
    expect(labels).toContain("2-е часы");
  });

  test("say the minutes apart in the form their count takes", () => {
    expect([1, 2, 5, 11, 21, 42, 112].map((n) => apartLook(n, "ru"))).toEqual([
      "между ними 1 минута",
      "между ними 2 минуты",
      "между ними 5 минут",
      "между ними 11 минут",
      "между ними 21 минута",
      "между ними 42 минуты",
      "между ними 112 минут",
    ]);
    expect(apartLook(1, "en")).toBe("1 minute apart");
    expect(apartLook(42, "en")).toBe("42 minutes apart");
  });

  test("mark the minutes supposed apart that are none of the hours', and rim no clock", () => {
    const on = driftLayout(fork, PANEL);
    const held = (supposed: number) => driftHeldOf(fork, { hops: 4, supposed } as State);
    const off = driftLaid(on, held(44), "en");
    expect(texts(off, "off-text")).toEqual(["44"]);
    expect(looks(off, "off-rim")).toHaveLength(0);
    const said = new Map(driftShownParts(on, held(44), "en").map((part) => [part.id, part.look]));
    expect(said.get("line-4")).toContain("44 minutes apart, doesn’t fit");
    const fits = driftLaid(on, held(20), "en");
    expect(texts(fits, "off-text")).toEqual([]);
    expect(texts(fits, "table-text").slice(-1)).toEqual(["20"]);
  });

  test("turn each at its own pace", () => {
    const half = driftMovingAt(l, at(0), at(1), 0.5);
    expect(half.turns.first).toBeCloseTo((0.5 * 64) / 60);
    expect(half.turns.second).toBeCloseTo((0.5 * 58) / 60);
  });

  test("show the true time in the answer's line alone", () => {
    const answer = answerShown(key);
    const way = wayShown(key);
    if (typeof answer === "string" || typeof way === "string") throw new Error("a showing");
    const told = driftShownLaid(l, at(7), answer);
    expect(told.marks).toEqual([{ id: "line-7", kind: "answer" }]);
    expect(texts(told.figures, "way-hop")).toEqual(["7", "4:00", "4:28", "3:46", "42"]);
    // And the line says what it writes.
    const said = (hours: number, showing: typeof way) =>
      driftShownParts(l, at(hours), "en", showing).find(({ id }) => id === "line-7")?.look;
    expect(said(7, answer)).toBe("4:00, 4:28, 3:46, 42 minutes apart");
    expect(said(0, way)).toBe("?, 4:28, 3:46, 42 minutes apart");
    expect(texts(driftShownLaid(l, at(0), way).figures, "way-hop").slice(-5)).toEqual([
      "7",
      "?",
      "4:28",
      "3:46",
      "42",
    ]);
  });
});
