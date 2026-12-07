// What a state of a dial shows on the panel of cycle: the key of the lesson at its start and at its
// step of taps, four hops on, the start faded and the hops numbered beside the gaps they crossed;
// the fork's three hops back, round past 1 to 12; a whole turn; the clock chosen ringed; and, on
// every state every scene vector of a dial reaches, every part within the panel with an outline
// the protocol takes, the hands where the kind turns them; and a hop's motion, an hour at a time.
import { describe, expect, test } from "vitest";
import { turned } from "../../kinds/cycle/dial.ts";
import { HOP_MS } from "../line/layout.ts";
import type { Drawn } from "../line/shapes.ts";
import { handsAt, type Layout, layout } from "./layout.ts";
import { crossed, heldOf, motionOf, movingAt, shownParts, stateLaid, timeNow } from "./showing.ts";
import { expectOutlines, named, PANEL, vectors, WIDTHS, within } from "./vectors.fixture.ts";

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
    const drawn = stateLaid(l, held);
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
    const drawn = stateLaid(l, held);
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
    const drawn = stateLaid(l, held);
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
    const drawn = stateLaid(l, heldOf(scene, { hops: { T: -3 } }));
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
          const drawn = stateLaid(l, held);
          for (const c of l.clocks) {
            const by = held.hops.get(c.clock.id) ?? 0;
            const start = c.clock.time;
            expect(timeNow(c, held)).toEqual(start === null ? null : turned(start, by));
          }
          const hops = [...held.hops.values()].reduce((sum, by) => sum + Math.abs(by), 0);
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
    const drawn = stateLaid(l, half.held, half.turn);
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
    expect(hopsWritten(l, stateLaid(l, end.held, end.turn))).toEqual([["1", 9]]);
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
