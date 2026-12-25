// What a state of a dial shows on the panel of cycle: the key of the lesson at its start and at its
// step of taps, four hops on, the start faded and the hops numbered beside the gaps they crossed;
// the fork's three hops back, round past 1 to 12; a whole turn; the clock chosen ringed; and, on
// every state every scene vector of a dial reaches, every part within the panel with an outline
// the protocol takes, the hands where the kind turns them; a clock that turns by five minutes, its
// hops numbered by the minutes of its first whole turn; a clock supposed to keep its hour, marked
// as one that shows no time; and a hop's motion, an hour or five minutes at a time.
import { describe, expect, test } from "vitest";
import { turned } from "../../kinds/cycle/dial.ts";
import { cycle } from "../../kinds/cycle/index.ts";
import { onDial } from "../../kinds/cycle/kind.ts";
import { HOP_MS } from "../line/layout.ts";
import { bounds, type Drawn } from "../line/shapes.ts";
import { handFigures, handsAt, type Layout, layout } from "./layout.ts";
import { crossed, heldOf, motionOf, movingAt, shownParts, stateLaid, timeNow } from "./showing.ts";
import { expectOutlines, named, PANEL, vectors, WIDTHS, within } from "./vectors.fixture.ts";

const dialOf = (input: unknown) => {
  const r = cycle.read(input);
  if (!r.ok || !onDial(r.scene)) throw new Error("no dial, where these tests read one");
  return r.scene;
};

const looks = (drawn: readonly Drawn[], look: string) => drawn.filter((f) => f.look === look);

/** The numbers of the hops laid, each with the hour the gap it was written beside starts from. */
const hopsWritten = (l: Layout, drawn: readonly Drawn[]) =>
  looks(drawn, "hop").map((f) => {
    if (f.el !== "text") throw new Error("a hop's number is text");
    const gap = l.clocks
      .flatMap((c) => c.gaps)
      .find((g) => Math.abs(g.hop.x - f.x) < 1e-9 && Math.abs(g.hop.y - f.y) < 1e-9);
    return [f.text, gap?.from];
  });

describe("the key of the lesson", () => {
  const scene = named("cycle-lesson-key");
  const l = layout(scene, PANEL);

  test("at its start lays A's hands at half past 9, nothing faded and no hop", () => {
    const held = heldOf(scene, { hops: { A: 0 }, chosen: null });
    const drawn = stateLaid(l, held, "en");
    expect(looks(drawn, "hand-short start")).toEqual([]);
    expect(looks(drawn, "hop")).toEqual([]);
    // A and the three clocks to choose, each with its hands and its hub.
    expect(looks(drawn, "hand-short")).toHaveLength(4);
    expect(looks(drawn, "hub")).toHaveLength(4);
    const parts = shownParts(l, held, "en");
    expect(parts.find((p) => p.id === "A")?.look).toBe("");
  });

  test("four hops on: the start faded, the hops numbered 1 to 4 beside 9-10 to 12-1, the hands at 1:30", () => {
    const held = heldOf(scene, { hops: { A: 4 }, chosen: null });
    const drawn = stateLaid(l, held, "en");
    expect(looks(drawn, "hand-short start")).toHaveLength(1);
    expect(looks(drawn, "hand-long start")).toHaveLength(1);
    expect(hopsWritten(l, drawn)).toEqual([
      ["1", 9],
      ["2", 10],
      ["3", 11],
      ["4", 12],
    ]);
    const a = l.clocks[0];
    expect(a === undefined ? null : timeNow(a, held)).toEqual([1, 30]);
    const parts = shownParts(l, held, "en");
    expect(parts.find((p) => p.id === "A")?.look).toBe("now 1:30");
    expect(shownParts(l, held, "ru").find((p) => p.id === "A")?.look).toBe("сейчас 1:30");
    // The hand's part lies along it as it points now.
    const tip = a === undefined ? null : handsAt(a, [1, 30]).short;
    const short = parts.find((p) => p.id === "A-short");
    expect(
      short?.outline?.[0]?.some(
        (p) => Math.hypot(p.x - (tip?.x ?? 0), p.y - (tip?.y ?? 0)) <= 6.01,
      ),
    ).toBe(true);
  });

  test("rings the clock chosen and says so", () => {
    const held = heldOf(scene, { hops: { A: 0 }, chosen: "y" });
    const drawn = stateLaid(l, held, "en");
    const ring = looks(drawn, "chosen");
    expect(ring).toHaveLength(1);
    const y = l.clocks.find((c) => c.clock.id === "y");
    expect(ring[0]).toMatchObject({ el: "circle", cx: y?.centre.x, cy: y?.centre.y });
    expect(shownParts(l, held, "en").find((p) => p.id === "y")?.look).toBe("chosen");
    expect(shownParts(l, held, "ru").find((p) => p.id === "y")?.look).toBe("выбраны");
  });
});

describe("the fork of the lesson", () => {
  const scene = named("cycle-lesson-fork");
  const l = layout(scene, PANEL);

  test("three hops back from 2 o'clock are numbered beside 1-2, 12-1 and 11-12", () => {
    const drawn = stateLaid(l, heldOf(scene, { hops: { T: -3 } }), "en");
    expect(hopsWritten(l, drawn)).toEqual([
      ["1", 1],
      ["2", 12],
      ["3", 11],
    ]);
  });

  test("a whole turn on numbers every gap once, its last beside the gap into the start's hour", () => {
    const t = l.clocks[0];
    if (t === undefined || t.clock.time === null) throw new Error("clock T");
    const gaps = crossed(t, t.clock.time, 12).map((g) => g.from);
    expect(new Set(gaps).size).toBe(12);
    expect(gaps.at(-1)).toBe(1);
    expect(crossed(t, t.clock.time, -12).map((g) => g.from)[0]).toBe(1);
  });
});

describe("the key of the lesson on minutes", () => {
  const scene = named("cycle-minutes-key");
  const l = layout(scene, PANEL);

  test("five hops on: the minutes 5 to 25 beside 9-10 to 1-2, the hands at 3:10", () => {
    const held = heldOf(scene, { hops: { A: 5 }, chosen: null });
    const drawn = stateLaid(l, held, "en");
    expect(hopsWritten(l, drawn)).toEqual([
      ["5", 9],
      ["10", 10],
      ["15", 11],
      ["20", 12],
      ["25", 1],
    ]);
    expect(shownParts(l, held, "en").find((p) => p.id === "A")?.look).toBe("now 3:10");
    const a = l.clocks[0];
    if (a === undefined) throw new Error("clock A");
    // The short hand has moved on past 3 with the long one.
    const { short, long } = handsAt(a, [3, 10]);
    const now = handFigures(a, [3, 10], null);
    expect(looks(drawn, "hand-short")[0]).toEqual(now[0]);
    expect(long.x).toBeGreaterThan(a.centre.x);
    expect(short.y).toBeGreaterThan(a.centre.y);
    const parts = shownParts(l, held, "ru");
    expect(parts.find((p) => p.id === "A-on")?.label).toBe("Часы A, на 5 минут вперёд");
    expect(parts.find((p) => p.id === "A-back")?.label).toBe("Часы A, на 5 минут назад");
    expect(
      l.figures.flatMap((f) => (f.look === "button-face" && f.el === "text" ? [f.text] : [])),
    ).toEqual(["◀ 5", "5 ▶"]);
  });

  test("past a whole turn writes the first twelve alone, on and back", () => {
    for (const [by, first] of [
      [21, 9],
      [-21, 8],
    ] as const) {
      const written = hopsWritten(
        l,
        stateLaid(l, heldOf(scene, { hops: { A: by }, chosen: null }), "en"),
      );
      expect(written).toHaveLength(12);
      expect(written[0]).toEqual(["5", first]);
      expect(written.at(-1)?.[0]).toBe("60");
      expect(new Set(written.map(([, gap]) => gap)).size).toBe(12);
    }
  });
});

describe("the fork of the lesson on minutes", () => {
  const scene = named("cycle-minutes-fork");
  const kept = heldOf(scene, {
    hops: { T: 0 },
    supposed: { clock: "T", by: -6, hour: "kept" },
  });

  test("lays the hour kept: the long hand on 7, the short one where it stood, and the tag", () => {
    for (const width of WIDTHS) {
      const l = layout(scene, width);
      const t = l.clocks[0];
      if (t === undefined) throw new Error("clock T");
      expect(kept).toEqual({
        hops: new Map([["T", -6]]),
        hours: new Map([["T", 0]]),
        kept: "T",
        chosen: null,
      });
      expect(timeNow(t, kept)).toEqual([9, 35]);
      for (const [lang, text] of [
        ["en", "doesn’t fit"],
        ["ru", "не сходится"],
      ] as const) {
        const drawn = stateLaid(l, kept, lang);
        const parts = shownParts(l, kept, lang);
        expect(parts.find((p) => p.id === "T")?.look).toContain(`9:35, ${text}`);
        // The short hand's part lies where the hour was kept, the long one's where it turned.
        const start = shownParts(l, heldOf(scene, { hops: { T: 0 }, supposed: null }), lang);
        const box = (list: typeof parts, id: string) => list.find((p) => p.id === id)?.box;
        expect(box(parts, "T-short")).toEqual(box(start, "T-short"));
        expect(box(parts, "T-long")).not.toEqual(box(start, "T-long"));
        expect(looks(drawn, "off-rim")).toHaveLength(1);
        expect(looks(drawn, "off-text")).toMatchObject([{ text }]);
        const short = looks(drawn, "hand-short")[0];
        expect(short).toEqual({ ...looks(drawn, "hand-short start")[0], look: "hand-short" });
        // The tag lies clear of every number past the rim and of the rim itself.
        const tag = bounds(looks(drawn, "off-tag")[0] as Drawn);
        const reach = Math.hypot(tag.x1 - t.centre.x, tag.y1 - t.centre.y);
        for (const hop of looks(drawn, "hop")) {
          const b = bounds(hop);
          expect(b.x0 >= tag.x1 || b.y0 >= tag.y1 || b.x1 <= tag.x0).toBe(true);
        }
        expect(reach).toBeGreaterThan(t.size / 2);
        expect(tag.x0).toBeGreaterThanOrEqual(4);
        const [words] = looks(drawn, "off-text") as (Drawn & { size: number })[];
        expect(words?.size, `${lang} at ${width}`).toBeGreaterThanOrEqual(9);
      }
    }
  });

  test("beside other clocks of its line, the tag has a room over the clock, clear of each and read on a phone", () => {
    const times = ["9:05", "9:35", "8:35"];
    for (const count of [2, 3]) {
      const ids = ["A", "B", "C"].slice(0, count);
      for (const id of ids) {
        const beside = dialOf({
          dial: {
            face: "numbers",
            clocks: ids.map((each, i) => ({ id: each, time: times[i], label: each })),
            rows: [ids],
          },
          operations: { hop: { clocks: [id], minutes: 5 }, suppose: { hour: "kept" } },
        });
        const by = id === "B" ? 6 : -8;
        const supposed = heldOf(beside, {
          hops: { [id]: 0 },
          supposed: { clock: id, by, hour: "kept" },
        });
        expect(supposed.kept).toBe(id);
        for (const width of WIDTHS) {
          const l = layout(beside, width);
          for (const lang of ["en", "ru"] as const) {
            const at = `${id} of ${count} at ${width} in ${lang}`;
            const drawn = stateLaid(l, supposed, lang);
            const tag = bounds(looks(drawn, "off-tag")[0] as Drawn);
            expect(tag.x0, at).toBeGreaterThanOrEqual(4);
            expect(tag.x1, at).toBeLessThanOrEqual(width - 4);
            const [text] = looks(drawn, "off-text") as (Drawn & { size: number })[];
            expect(text?.size, at).toBeGreaterThanOrEqual(9);
            for (const c of l.clocks) expect(tag.y1, at).toBeLessThanOrEqual(c.box.y);
            for (const hop of looks(drawn, "hop")) {
              expect(tag.y1, at).toBeLessThanOrEqual(bounds(hop).y0);
            }
          }
        }
      }
    }
  });

  test("a hop runs from the start again, and the tag waits for the hands to land", () => {
    const l = layout(scene, PANEL);
    const start = heldOf(scene, { hops: { T: 0 }, supposed: null });
    const seven = heldOf(scene, { hops: { T: -7 }, supposed: null });
    expect(motionOf(start, kept)).toBe(6 * HOP_MS);
    expect(motionOf(kept, seven)).toBe(7 * HOP_MS);
    expect(movingAt(kept, seven, 0).held.hops.get("T")).toBe(0);
    const half = movingAt(start, kept, 0.5);
    expect(half.held).toMatchObject({ kept: "T" });
    const drawn = stateLaid(l, half.held, "en", half.turn);
    expect(looks(drawn, "off-rim")).toEqual([]);
    expect(looks(drawn, "off-tag")).toEqual([]);
    const t = l.clocks[0];
    if (t === undefined) throw new Error("clock T");
    expect(looks(drawn, "hand-short")[0]).toEqual(handFigures(t, [9, 5], null)[0]);
  });

  test("a long turn runs no longer than twelve hops", () => {
    const at = (by: number) => heldOf(scene, { hops: { T: by }, supposed: null });
    expect(motionOf(at(-24), at(24))).toBe(12 * HOP_MS);
    expect(movingAt(at(-24), at(24), 0.5).held.hops.get("T")).toBe(0);
  });
});

describe("every state of every scene vector of a dial", () => {
  for (const { file, scene, states } of vectors) {
    test(`${file}: every part within the panel, the hands where the kind turns them`, () => {
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        for (const state of states) {
          const held = heldOf(scene, state);
          const at = `${file} at ${width}, ${JSON.stringify(state)}`;
          const parts = shownParts(l, held, "en");
          for (const part of parts) expect(within(part.box, panel), `${at} ${part.id}`).toBe(true);
          expectOutlines(parts, at);
          const drawn = stateLaid(l, held, "ru");
          for (const figure of drawn) {
            const b = bounds(figure);
            const box = { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
            expect(within(box, panel), `${at} ${figure.look}`).toBe(true);
          }
          for (const c of l.clocks) {
            const by = held.hops.get(c.clock.id) ?? 0;
            const start = c.clock.time;
            const hours = held.hours.get(c.clock.id) ?? 0;
            const from = start === null ? null : turned(start, hours);
            const now = from === null ? null : turned(from, by, c.hop);
            expect(timeNow(c, held)).toEqual(
              now !== null && from !== null && held.kept === c.clock.id ? [from[0], now[1]] : now,
            );
          }
          // The whole hours beside the fives are one count, by the clock they turned.
          const both = [...held.hours.values()].filter((hours) => hours !== 0);
          expect(looks(drawn, "hours"), at).toMatchObject(
            both.map((hours) => ({ text: `${Math.abs(hours)} ч` })),
          );
          // The first whole turn's hops alone are numbered.
          const hops = [...held.hops.values()].reduce(
            (sum, by) => sum + Math.min(12, Math.abs(by)),
            0,
          );
          expect(looks(drawn, "hop"), at).toHaveLength(hops);
        }
      }
    });
  }
});

describe("a hop's motion", () => {
  const scene = named("cycle-lesson-key");
  const l = layout(scene, PANEL);
  const at = (hops: number, chosen: string | null = null) =>
    heldOf(scene, { hops: { A: hops }, chosen });
  const a = l.clocks[0];
  if (a === undefined) throw new Error("clock A");
  /** The tip of a hand as a frame lays it: the far end of its band from the hub. */
  const tipOf = (drawn: readonly Drawn[], look: string) => {
    const hand = looks(drawn, look)[0];
    if (hand?.el !== "path") throw new Error(look);
    const points = [...hand.d.matchAll(/(-?[0-9.]+) (-?[0-9.]+)/g)].map((m) => ({
      x: Number(m[1]),
      y: Number(m[2]),
    }));
    const far = points.reduce((best, p) =>
      Math.hypot(p.x - a.centre.x, p.y - a.centre.y) >
      Math.hypot(best.x - a.centre.x, best.y - a.centre.y)
        ? p
        : best,
    );
    return far;
  };

  test("lasts a hop's time for each hour a clock turned, and none at a choice", () => {
    expect(motionOf(at(0), at(1))).toBe(HOP_MS);
    expect(motionOf(at(4), at(1))).toBe(3 * HOP_MS);
    expect(motionOf(at(0), at(0, "y"))).toBe(0);
  });

  test("runs the long hand a whole turn and the short one to the next number, eased, the number written as it lands", () => {
    const start = movingAt(at(0), at(1), 0);
    expect(start.held.hops.get("A")).toBe(0);
    expect(start.turn.get("A")).toBe(0);
    const half = movingAt(at(0), at(1), 0.5);
    expect(half.held.hops.get("A")).toBe(0);
    expect(half.turn.get("A")).toBeCloseTo(0.5);
    const drawn = stateLaid(l, half.held, "en", half.turn);
    expect(looks(drawn, "hop")).toEqual([]);
    // Half an hour on from half past 9: the long hand points at 12, the short one between 9 and 10.
    const long = tipOf(drawn, "hand-long");
    expect(Math.abs(long.x - a.centre.x)).toBeLessThan(3);
    expect(long.y).toBeLessThan(a.centre.y);
    const short = handsAt(a, [9, 30], 0.5).short;
    expect(
      Math.hypot(tipOf(drawn, "hand-short").x - short.x, tipOf(drawn, "hand-short").y - short.y),
    ).toBeLessThan(5);
    const end = movingAt(at(0), at(1), 1);
    expect(end.held.hops.get("A")).toBe(1);
    expect(end.turn.get("A")).toBe(0);
    expect(hopsWritten(l, stateLaid(l, end.held, "en", end.turn))).toEqual([["1", 9]]);
  });

  test("hops several hours one after another, back below 0, each eased at both ends", () => {
    const back = movingAt(at(4), at(1), 0.5);
    expect(back.held.hops.get("A")).toBe(3);
    expect(back.turn.get("A")).toBeCloseTo(-0.5);
    const early = movingAt(at(4), at(1), 0.1);
    expect(early.held.hops.get("A")).toBe(4);
    expect(early.turn.get("A")).toBeCloseTo(-(0.3 * 0.3 * (3 - 0.6)));
    expect(movingAt(at(4), at(1), 2).held.hops.get("A")).toBe(1);
    expect(movingAt(at(0), at(0, "y"), 0.5).held.chosen).toBe("y");
  });
});
