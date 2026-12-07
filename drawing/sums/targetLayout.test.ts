import { describe, expect, test } from "vitest";
import { parts } from "../../kinds/sums/parts.ts";
import { dartTotals } from "../../kinds/sums/showings.ts";
import { outlineProblems } from "../../template/outline.ts";
import { reckon } from "../cards/picture.ts";
import type { Box, Point } from "../frame.ts";
import {
  dartsIn,
  type LaidBoard,
  type LaidRing,
  TARGET_SIZES,
  type TargetLayout,
  targetLayout,
  totalRows,
  totalText,
} from "./targetLayout.ts";
import { targetParts } from "./targetShown.ts";
import {
  named,
  overlap,
  PANEL,
  sceneOf,
  targetVectors,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const TARGET = 24;

const board = (l: TargetLayout, id: string): LaidBoard => {
  const laid = l.boards.find((b) => b.board.id === id);
  if (laid === undefined) throw new Error(`no board ${id}`);
  return laid;
};

const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/** The box a ring's score is written in, at its type, as the drawing lays its text. */
function scoreBox(l: TargetLayout, b: LaidBoard, ring: LaidRing): Box {
  const size = TARGET_SIZES[l.device].score;
  const text = l.figures.find(
    (f) =>
      f.el === "text" &&
      f.look === "ring-score" &&
      f.x === b.centre.x &&
      f.text === String(ring.score) &&
      Math.abs(f.y - b.centre.y) <= ring.outer,
  );
  if (text?.el !== "text") throw new Error(`no score of ${ring.id}`);
  const width = reckon(text.text) * size;
  return { x: text.x - width / 2, y: text.y - size / 2, width, height: size };
}

/** Whether a dart lies within its ring, clear of its edges. */
function inRing(at: Point, ring: LaidRing, centre: Point, dart: number): boolean {
  const d = distance(at, centre);
  return d - dart >= ring.inner - 0.01 && d + dart <= ring.outer + 0.01;
}

describe("the brief's sizes", () => {
  test("four boards on a phone's panel: 130 across, in two lines of two, each line centred, the labels over them", () => {
    const l = targetLayout(named("number-puzzles-most-points"), PANEL);
    expect(l.device).toBe("phone");
    expect(l.boards.map((b) => b.radius * 2)).toEqual([130, 130, 130, 130]);
    const [a, b, c, d] = l.boards as [LaidBoard, LaidBoard, LaidBoard, LaidBoard];
    expect(a.centre.y).toBe(b.centre.y);
    expect(c.centre.y).toBe(d.centre.y);
    expect(c.centre.y).toBeGreaterThan(a.total.y + a.total.height);
    expect(a.centre.x + b.centre.x).toBeCloseTo(PANEL);
    expect(c.centre.x + d.centre.x).toBeCloseTo(PANEL);
    for (const laid of l.boards) {
      expect(laid.label?.text).toBe(laid.board.label);
      expect(laid.label?.at.y).toBeLessThan(laid.centre.y - laid.radius);
      expect(laid.total.y).toBeGreaterThan(laid.centre.y + laid.radius);
      expect(laid.quiver).toEqual([]);
    }
    expect(l.height).toBeLessThan(450);
  });

  test("on an iPad four boards 195 across, still in two lines of two", () => {
    const l = targetLayout(named("number-puzzles-fewest-on-six-rings"), 640);
    expect(l.device).toBe("ipad");
    expect(l.boards.map((b) => b.radius * 2)).toEqual([195, 195, 195, 195]);
    expect(new Set(l.boards.map((b) => b.centre.y)).size).toBe(2);
  });

  test("one board alone is centred; three lie in a line of two and one under it", () => {
    const one = targetLayout(named("number-puzzles-mei-four-darts"), PANEL);
    expect(one.boards[0]?.centre.x).toBe(PANEL / 2);
    const three = targetLayout(
      sceneOf({
        targets: [
          { id: "a", label: "Ann", rings: [3, 1], hits: [1] },
          { id: "b", label: "Bo", rings: [3, 1], hits: [2] },
          { id: "c", label: "Cy", rings: [3, 1], hits: [1, 2] },
        ],
        goal: { most: true },
      }),
      PANEL,
    );
    const [a, b, c] = three.boards as [LaidBoard, LaidBoard, LaidBoard];
    expect(a.centre.y).toBe(b.centre.y);
    expect(c.centre.y).toBeGreaterThan(a.centre.y);
    expect(c.centre.x).toBe(PANEL / 2);
  });

  test("the board the darts are thrown at: 180 on a phone, every ring at least 27 across, the darts to throw in a row under it", () => {
    const l = targetLayout(named("number-puzzles-nadia-two-darts"), PANEL);
    const nadia = board(l, "nadia");
    expect(nadia.radius * 2).toBe(180);
    const [centre, ...rest] = nadia.rings as [LaidRing, ...LaidRing[]];
    expect(centre.outer * 2).toBeGreaterThanOrEqual(TARGET);
    for (const ring of rest) expect(ring.outer - ring.inner).toBeGreaterThanOrEqual(27);
    expect(nadia.darts).toEqual([]);
    expect(nadia.quiver.map((d) => d.id)).toEqual(["board-nadia-dart-1", "board-nadia-dart-2"]);
    for (const slot of nadia.quiver) {
      expect(slot.ring).toBeNull();
      expect(slot.at.y).toBeGreaterThan(nadia.centre.y + nadia.radius);
      expect(slot.at.y).toBeLessThan(nadia.total.y);
    }
    expect(targetLayout(named("number-puzzles-nadia-two-darts"), 640).boards[0]?.radius).toBe(135);
  });

  test("the options lie as pills under the boards, each at least 24 by 24", () => {
    const l = targetLayout(named("number-puzzles-nadia-two-darts"), PANEL);
    expect(l.options.map((o) => o.option.number)).toEqual([2, 5, 8, 9, 12]);
    const nadia = board(l, "nadia");
    for (const o of l.options) {
      expect(o.box.y).toBeGreaterThan(nadia.total.y + nadia.total.height);
      expect(o.box.width).toBeGreaterThanOrEqual(TARGET);
      expect(o.box.height).toBeGreaterThanOrEqual(TARGET);
    }
    expect(new Set(l.options.map((o) => o.box.y)).size).toBe(1);
  });

  test("a label longer than its board is written smaller, within the board's width", () => {
    const l = targetLayout(
      sceneOf({
        targets: [
          { id: "a", label: "Alexandra-Konstantina", rings: [3, 1], hits: [1] },
          { id: "b", label: "Bo", rings: [3, 1], hits: [2] },
        ],
        goal: { most: true },
      }),
      PANEL,
    );
    const [a, b] = l.boards as [LaidBoard, LaidBoard];
    expect(a.label?.size).toBeLessThan(TARGET_SIZES.phone.label.type);
    expect(reckon(a.label?.text ?? "") * (a.label?.size ?? 0)).toBeLessThanOrEqual(130 + 0.01);
    expect(b.label?.size).toBe(TARGET_SIZES.phone.label.type);
  });

  test("a board with no label lays no label and no row for one", () => {
    const l = targetLayout(named("sums-throw-cases"), PANEL);
    const a = board(l, "a");
    expect(a.label).toBeNull();
    expect(a.centre.y - a.radius).toBe(a.box.y);
  });
});

test("a scene of no target lays no board and no option", () => {
  const l = targetLayout(named("sums-key"), PANEL);
  expect([l.boards, l.options, l.figures]).toEqual([[], [], []]);
});

describe("the rings and the darts", () => {
  test("the centre is wider than the rings round it; each score stands at the top of its ring", () => {
    const l = targetLayout(named("number-puzzles-most-points"), PANEL);
    const aiko = board(l, "aiko");
    expect(aiko.rings.map((r) => [r.inner, r.outer])).toEqual([
      [0, 26],
      [26, 45.5],
      [45.5, 65],
    ]);
    for (const ring of aiko.rings) {
      const box = scoreBox(l, aiko, ring);
      expect(box.y + box.height).toBeLessThan(aiko.centre.y);
      const top = { x: aiko.centre.x, y: box.y + box.height / 2 };
      expect(distance(top, aiko.centre)).toBeLessThanOrEqual(ring.outer);
      expect(distance(top, aiko.centre)).toBeGreaterThanOrEqual(ring.inner);
    }
    const two = board(targetLayout(named("sums-targets-look"), PANEL), "a");
    expect(two.rings.map((r) => [r.inner, r.outer])).toEqual([
      [0, 32.5],
      [32.5, 65],
    ]);
  });

  test("the darts given lie in their rings, on the lower half, clear of each other", () => {
    const l = targetLayout(named("number-puzzles-most-points"), PANEL);
    const bram = board(l, "bram");
    expect(bram.darts.map((d) => d.ring)).toEqual([3, 3, 3, 3]);
    for (const dart of bram.darts) {
      expect(inRing(dart.at, bram.rings[2] as LaidRing, bram.centre, l.dart)).toBe(true);
      expect(dart.at.y).toBeGreaterThan(bram.centre.y);
    }
  });

  test("four darts in each ring of any board keep within their rings and clear of the darts beside them and of the scores", () => {
    for (const width of [PANEL, 640]) {
      for (const rings of [
        [4, 2, 1],
        [3, 1],
      ]) {
        const l = targetLayout(sceneOf({ targets: [{ id: "a", rings, hits: [1] }] }), width);
        const a = board(l, "a");
        for (const ring of a.rings) {
          const hits = [ring.ring, ring.ring, ring.ring, ring.ring];
          const at = dartsIn(a.rings, a.centre, l.dart, hits);
          const score = scoreBox(l, a, ring);
          for (const [i, p] of at.entries()) {
            expect(inRing(p, ring, a.centre, l.dart)).toBe(true);
            const dart = {
              x: p.x - l.dart,
              y: p.y - l.dart,
              width: 2 * l.dart,
              height: 2 * l.dart,
            };
            expect(overlap(dart, score)).toBe(false);
            for (const q of at.slice(i + 1)) expect(distance(p, q)).toBeGreaterThan(2 * l.dart);
          }
        }
      }
    }
  });

  test("a ring's outline is the disc of the centre or two halves of a ring, each within its box", () => {
    const l = targetLayout(named("number-puzzles-nadia-two-darts"), PANEL);
    const nadia = board(l, "nadia");
    expect(nadia.rings.map((r) => r.outline.length)).toEqual([1, 2, 2]);
    expect(nadia.rings.map((r) => r.outline.map((p) => p.length))).toEqual([
      [14],
      [30, 30],
      [30, 30],
    ]);
    for (const ring of nadia.rings) {
      expect(outlineProblems(ring.id, ring.box, ring.outline)).toEqual([]);
      for (const polygon of ring.outline) {
        // The protocol holds a polygon to 32 corners at most.
        expect(polygon.length).toBeLessThanOrEqual(32);
        for (const p of polygon) {
          expect(distance(p, nadia.centre)).toBeLessThanOrEqual(ring.outer + 0.01);
          expect(distance(p, nadia.centre)).toBeGreaterThanOrEqual(ring.inner - 0.01);
        }
      }
    }
  });
});

describe("the totals the tutor shows", () => {
  test("Nadia's six totals in two columns of three on a phone, read down each, small first, the panel taller", () => {
    const scene = named("number-puzzles-nadia-two-darts");
    const l = targetLayout(scene, PANEL);
    const rows = dartTotals(scene) ?? [];
    expect(rows.map(totalText)).toEqual([
      "1 + 1 = 2",
      "1 + 4 = 5",
      "1 + 6 = 7",
      "4 + 4 = 8",
      "4 + 6 = 10",
      "6 + 6 = 12",
    ]);
    const { figures, height } = totalRows(l, rows);
    expect(figures.map((f) => (f.el === "text" ? f.text : ""))).toEqual(rows.map(totalText));
    const xs = [...new Set(figures.map((f) => (f.el === "text" ? f.x : 0)))];
    expect(xs).toHaveLength(2);
    const [first, second] = figures.flatMap((f) => (f.el === "text" ? [f] : []));
    expect(second?.x).toBe(first?.x);
    expect(second?.y).toBeGreaterThan(first?.y ?? 0);
    const pills = l.options.map((o) => o.box.y + o.box.height);
    for (const f of figures) {
      if (f.el !== "text") continue;
      expect(f.y - f.size / 2).toBeGreaterThan(Math.max(...pills));
      expect(f.y + f.size / 2).toBeLessThan(height);
      const w = reckon(f.text) * f.size;
      expect(f.x - w / 2).toBeGreaterThanOrEqual(0);
      expect(f.x + w / 2).toBeLessThanOrEqual(PANEL);
    }
    expect(height).toBeGreaterThan(l.height);
  });

  test("four darts' rows fit a phone's panel; no row leaves the panel as it was", () => {
    const scene = sceneOf({
      targets: [{ id: "a", rings: [20, 5, 1] }],
      options: [3, 80],
      goal: { impossible: 4 },
    });
    expect(scene.throws).toBe(4);
    const l = targetLayout(scene, PANEL);
    const rows = dartTotals(scene) ?? [];
    expect(rows.length).toBeGreaterThan(10);
    const { figures } = totalRows(l, rows);
    for (const f of figures) {
      if (f.el !== "text") continue;
      const w = reckon(f.text) * f.size;
      expect(f.x - w / 2).toBeGreaterThanOrEqual(0);
      expect(f.x + w / 2).toBeLessThanOrEqual(PANEL);
    }
    expect(totalRows(l, [])).toEqual({ figures: [], height: l.height });
  });
});

describe("every vector of a target at every width", () => {
  test.each(targetVectors.flatMap((v) => WIDTHS.map((width) => [v.file, width] as const)))(
    "%s at %i: every part within the panel, each once, in the kind's order; the boards, totals and options apart",
    (file, width) => {
      const v = targetVectors.find((t) => t.file === file);
      if (v === undefined) throw new Error(file);
      const l = targetLayout(v.scene, width);
      const panel = { x: 0, y: 0, width, height: l.height };
      for (const state of v.states) {
        const laid = targetParts(l, v.scene, state, "en");
        expect(laid.map((p) => p.id)).toEqual(parts(v.scene).map((p) => p.id));
        for (const p of laid) expect(within(p.box, panel), p.id).toBe(true);
      }
      const apart = [...l.boards.flatMap((b) => [b.box, b.total]), ...l.options.map((o) => o.box)];
      for (const [i, a] of apart.entries()) {
        for (const b of apart.slice(i + 1)) expect(overlap(a, b)).toBe(false);
      }
      for (const b of l.boards) {
        for (const ring of b.rings) expect(within(ring.box, b.box)).toBe(true);
        for (const dart of b.darts) expect(within(dart.box, b.box)).toBe(true);
      }
    },
  );

  test("the fixture lays every target of the topic and of the kind's own vectors", () => {
    expect(targetVectors.length).toBeGreaterThanOrEqual(10);
  });
});
