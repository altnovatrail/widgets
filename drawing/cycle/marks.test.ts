// The marks of the panel of a dial: a lesson's parts and its next tap, the tutor's highlights and
// the keys' cursor, in that order; a clock ringed, round its rim or for the cursor within it, and
// kept within the panel; a gap and a hand along their outline; a button and an hour by a
// rectangle; on a wheel a day by a pill round its own or the cursor within it, the peg by a ring,
// a gap along its outline, a button, a sheet and a cell by a rectangle; on a page the peg by a
// ring, a date, a heading, a row of weeks and a button by a rectangle; and nothing on a part the
// panel lacks.
import { describe, expect, test } from "vitest";
import type { Drawn } from "../line/shapes.ts";
import { layout } from "./layout.ts";
import { markFigures, pageMarkFigures, panelMarks, wheelMarkFigures } from "./marks.ts";
import { pageLayout } from "./page.ts";
import { pageHeldOf, pageShownParts } from "./pageShowing.ts";
import { heldOf, shownParts } from "./showing.ts";
import { named, namedPage, namedWheel, PANEL } from "./vectors.fixture.ts";
import { wheelLayout } from "./wheel.ts";
import { wheelHeldOf, wheelShownParts } from "./wheelShowing.ts";

describe("the key of the lesson", () => {
  const scene = named("cycle-lesson-key");
  const l = layout(scene, PANEL);
  const parts = shownParts(l, heldOf(scene, { hops: { A: 0 }, chosen: null }), "en");
  const figures = (ids: readonly [string, string][]) =>
    markFigures(
      ids.map(([id, kind]) => ({ id, kind })),
      parts,
      l,
    );

  test("lays the lesson's parts, its next tap, the highlights and the cursor, in that order", () => {
    const step = { move: { hop: { clock: "A", by: 1 } }, state: {}, outcome: "closer" as const };
    const lesson = {
      step: 3,
      parts: ["A-9"],
      solver: { shows: ["best_path"], best: [step], next: [] },
    } as never;
    expect(panelMarks(lesson, ["x"], "y")).toEqual([
      { id: "A-9", kind: "lesson" },
      { id: "A-on", kind: "hint" },
      { id: "x", kind: "highlight" },
      { id: "y", kind: "cursor" },
    ]);
    expect(panelMarks(undefined, [], undefined)).toEqual([]);
  });

  test("rings a clock round its rim, and the keys' cursor within it", () => {
    const y = l.clocks.find((c) => c.clock.id === "y");
    const [around, cursor] = figures([
      ["y", "highlight"],
      ["y", "cursor"],
    ]) as [Drawn, Drawn];
    expect(around).toMatchObject({ el: "circle", look: "mark highlight", cx: y?.centre.x });
    expect(cursor).toMatchObject({ el: "circle", look: "mark cursor" });
    if (around.el !== "circle" || cursor.el !== "circle" || y === undefined)
      throw new Error("rings");
    expect(around.r).toBeGreaterThan(y.size / 2);
    expect(cursor.r).toBeLessThan(y.size / 2);
  });

  test("keeps a ring round a clock at the panel's edge within it", () => {
    const narrow = layout(scene, 200);
    const a = narrow.clocks[0];
    const [ring] = markFigures(
      [{ id: "A", kind: "lesson" }],
      shownParts(narrow, heldOf(scene, {}), "en"),
      narrow,
    );
    if (ring?.el !== "circle" || a === undefined) throw new Error("a ring");
    expect(ring.cx - ring.r).toBeGreaterThanOrEqual(1.5);
    expect(ring.cx + ring.r).toBeLessThanOrEqual(narrow.width - 1.5);
  });

  test("marks a gap and a hand along their outline, a button and an hour by a rectangle, nothing past the parts", () => {
    const drawn = figures([
      ["A-9-10", "lesson"],
      ["A-short", "highlight"],
      ["A-on", "cursor"],
      ["A-9", "lesson"],
      ["w", "highlight"],
    ]);
    expect(drawn.map((d) => d.el)).toEqual(["path", "path", "rect", "rect"]);
    const on = parts.find((p) => p.id === "A-on")?.box;
    expect(drawn[2]).toMatchObject({ x: on?.x, y: on?.y, width: on?.width });
    const nine = parts.find((p) => p.id === "A-9")?.box;
    expect(drawn[3]).toMatchObject({ x: (nine?.x ?? 0) - 2, width: (nine?.width ?? 0) + 4 });
  });
});

describe("a wheel that hops the peg and chooses a day", () => {
  const scene = namedWheel("cycle-wheel-hop-and-choose");
  const l = wheelLayout(scene, PANEL);
  const parts = wheelShownParts(scene, l, wheelHeldOf(scene, { hops: 3, chosen: "tue" }), "en");
  const figures = (ids: readonly [string, string][]) =>
    wheelMarkFigures(
      ids.map(([id, kind]) => ({ id, kind })),
      parts,
      l,
    );

  test("marks a day by a pill round the ring of the day chosen, and the cursor within the pill", () => {
    const tue = l.days[1]?.box;
    const [around, cursor] = figures([
      ["tue", "lesson"],
      ["tue", "cursor"],
    ]);
    if (around?.el !== "rect" || cursor?.el !== "rect" || tue === undefined)
      throw new Error("pills");
    expect(around.look).toBe("mark lesson");
    expect(around.x).toBeCloseTo(tue.x - 6 * l.scale);
    expect(around.rx).toBeCloseTo(around.height / 2);
    expect(cursor.x).toBeCloseTo(tue.x + 2 * l.scale);
    expect(cursor.width).toBeLessThan(tue.width);
  });

  test("rings the peg, runs along a gap, and boxes a button, a sheet and a cell; nothing past the parts", () => {
    const drawn = figures([
      ["peg", "highlight"],
      ["sat-sun", "hint"],
      ["week", "highlight"],
      ["sheet-sat", "lesson"],
      ["count-2", "highlight"],
      ["count-9", "highlight"],
    ]);
    expect(drawn.map((d) => d.el)).toEqual(["circle", "path", "rect", "rect", "rect"]);
    const peg = parts.find((p) => p.id === "peg")?.box;
    const [ring] = drawn;
    if (ring?.el !== "circle" || peg === undefined) throw new Error("the peg's ring");
    expect(ring.r).toBeGreaterThan(peg.width / 2);
    const week = parts.find((p) => p.id === "week")?.box;
    expect(drawn[2]).toMatchObject({ x: (week?.x ?? 0) - 2, width: (week?.width ?? 0) + 4 });
  });
});

describe("the fish's page", () => {
  const scene = namedPage("calendar-fish-feed-one-row");
  const l = pageLayout(scene, PANEL);
  const parts = pageShownParts(scene, l, pageHeldOf(scene, { hops: 7 }), "en");

  test("rings the peg, boxes a date, a heading, a row of weeks and a button, the cursor on its edge, all within the panel", () => {
    const drawn = pageMarkFigures(
      [
        { id: "peg", kind: "highlight" },
        { id: "18", kind: "lesson" },
        { id: "head-mon", kind: "highlight" },
        { id: "week-3", kind: "highlight" },
        { id: "week", kind: "cursor" },
        { id: "count-1", kind: "highlight" },
      ],
      parts,
      l,
    );
    expect(drawn.map((d) => d.el)).toEqual(["circle", "rect", "rect", "rect", "rect"]);
    const [ring, date, , weekRow, cursor] = drawn;
    const peg = parts.find((p) => p.id === "peg")?.box;
    if (ring?.el !== "circle" || peg === undefined) throw new Error("the peg's ring");
    expect(ring.r).toBeGreaterThan(peg.width / 2);
    const eighteen = parts.find((p) => p.id === "18")?.box;
    expect(date).toMatchObject({ x: (eighteen?.x ?? 0) - 2, width: (eighteen?.width ?? 0) + 4 });
    const button = parts.find((p) => p.id === "week")?.box;
    expect(cursor).toMatchObject({ x: button?.x, width: button?.width });
    if (weekRow?.el !== "rect") throw new Error("the row");
    expect(weekRow.x).toBeGreaterThanOrEqual(0);
    expect(weekRow.x + weekRow.width).toBeLessThanOrEqual(l.width);
  });
});
