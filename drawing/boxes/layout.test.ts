// Where the panel of boxes lays a scene: the brief's sizes on a phone's panel and at the test
// host's 640, a row of twelve within the phone's bag, six options in one line, the bag and the
// table centred, the button's own width whatever its words; and every vector at every width:
// every part within the panel, none overlapping another, each ball within its row and the bag,
// each slot within its box, and every target at least 24 across and a row's height down; and every
// part the lesson «Sure to get» taps or hints, among the kind's parts of its scene.
import { describe, expect, test } from "vitest";
import { parts } from "../../kinds/boxes/parts.ts";
import type { Box } from "../frame.ts";
import { bounds } from "../line/shapes.ts";
import { layout, SIZES, TARGET } from "./layout.ts";
import { BUTTON } from "./pictures.ts";
import { partsOf, targetsOf } from "./shown.ts";
import { named, overlap, PANEL, sceneOf, vectors, WIDTHS, within } from "./vectors.fixture.ts";

const right = (b: Box): number => b.x + b.width;
const middle = (b: Box): number => b.x + b.width / 2;

describe("the brief's sizes", () => {
  test("the key's bag on a phone: balls 22 at 24 in rows 26 high, slots 22 at 24, the button 36", () => {
    const l = layout(named("boxes-sure-key"), PANEL);
    expect(l.device).toBe("phone");
    expect(l.rows.map((r) => r.balls.length)).toEqual([4, 3, 2]);
    for (const row of l.rows) {
      expect(row.box.height).toBe(26);
      expect(row.box.width).toBe(row.balls.length * 24);
      for (const ball of row.balls) expect([ball.width, ball.height]).toEqual([22, 22]);
      const [first, second] = row.balls as [Box, Box];
      if (second !== undefined) expect(second.x - first.x).toBe(24);
    }
    for (const box of l.boxes) {
      expect(box.box.height).toBe(26);
      for (const slot of box.slots) expect(slot.width).toBe(22);
    }
    expect(l.button?.box.height).toBe(36);
    expect(l.options.map((o) => [o.box.width, o.box.height])).toEqual([
      [44, 36],
      [44, 36],
      [44, 36],
      [44, 36],
    ]);
    // Three rows and three boxes, the button and the options take about 300, as the brief counts.
    expect(l.height).toBeGreaterThan(280);
    expect(l.height).toBeLessThanOrEqual(320);
  });

  test("a row of twelve takes 288 within a bag of the phone's whole 298", () => {
    const l = layout(named("boxes-look"), PANEL);
    const [row] = l.rows as [(typeof l.rows)[number]];
    expect(row.box.width).toBe(288);
    expect(l.bag).toEqual({ x: 0, y: 8, width: 298, height: l.bag.height });
    expect(within(row.box, l.bag)).toBe(true);
  });

  test("on an iPad: balls and slots 36 at 40, rows and trays 42 high, the button and pills 44", () => {
    const l = layout(named("boxes-sure-key"), 640);
    expect(l.device).toBe("ipad");
    for (const row of l.rows) {
      expect(row.box.height).toBe(42);
      expect((row.balls[1] as Box).x - (row.balls[0] as Box).x).toBe(40);
      expect((row.balls[0] as Box).width).toBe(36);
    }
    for (const box of l.boxes) expect(box.box.height).toBe(42);
    expect(l.button?.box.height).toBe(44);
    for (const o of l.options) expect(o.box.height).toBe(44);
  });

  test("six options take one line on a phone, the most a scene lays", () => {
    const l = layout(named("boxes-limit"), PANEL);
    expect(l.options).toHaveLength(6);
    expect(new Set(l.options.map((o) => o.box.y)).size).toBe(1);
    expect(right(l.options.at(-1)?.box as Box)).toBeLessThanOrEqual(PANEL);
  });

  test("narrows the balls' pitch, then the bag's pads, where twelve pass a narrower panel", () => {
    for (const [width, pitch] of [
      [280, 22.5],
      [268, 22],
    ] as const) {
      const l = layout(named("boxes-look"), width);
      const [row] = l.rows as [(typeof l.rows)[number]];
      expect((row.balls[1] as Box).x - (row.balls[0] as Box).x).toBe(pitch);
      expect(l.bag.width).toBe(width);
      expect(within(row.box, l.bag)).toBe(true);
    }
  });
});

describe("the bag and the table", () => {
  test("a bag of few balls keeps its least width, its rows centred in it, the bag centred", () => {
    const l = layout(named("sure-to-get-box-two-different-colours"), PANEL);
    expect(l.bag.width).toBe(SIZES.phone.bag.least);
    expect(middle(l.bag)).toBe(PANEL / 2);
    const [longest] = l.rows as [(typeof l.rows)[number]];
    expect(middle(longest.box)).toBeCloseTo(middle(l.bag), 6);
    expect(l.rows.map((r) => r.box.x)).toEqual([longest.box.x, longest.box.x]);
  });

  test("lays its look's holder, the same with every look, and a hairline under it", () => {
    for (const file of ["boxes-sure-key", "boxes-sure-riddle", "boxes-cases"]) {
      const scene = named(file);
      const l = layout(scene, PANEL);
      expect(l.figures[0]?.look.startsWith(`h-${scene.look}`), file).toBe(true);
      const rule = l.figures.find((f) => f.look === "rule");
      const y = rule === undefined ? 0 : bounds(rule).y0;
      expect(y, file).toBeGreaterThan(l.bag.y + l.bag.height);
      expect(y, file).toBeLessThan((l.boxes[0] as (typeof l.boxes)[number]).box.y);
    }
  });

  test("a basket keeps the middle of every ball inside its sides, which lean in to its foot", () => {
    for (const scene of [
      named("boxes-cases"),
      sceneOf({
        bag: {
          look: "basket",
          balls: [
            { color: "red", count: 12 },
            { color: "white", count: 12 },
          ],
        },
      }),
    ]) {
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        const lean = Math.round(Math.min(l.bag.width * 0.06, 10));
        for (const row of l.rows) {
          for (const ball of row.balls) {
            const y = ball.y + ball.height / 2;
            const wall = (lean * (y - l.bag.y)) / l.bag.height;
            expect(ball.x - l.bag.x, `${width}`).toBeGreaterThanOrEqual(wall);
            expect(right(l.bag) - right(ball), `${width}`).toBeGreaterThanOrEqual(wall);
          }
        }
      }
    }
  });

  test("the widest box is centred and the others stand from its left, one under another", () => {
    const l = layout(named("boxes-unlucky-each-named"), PANEL);
    const widest = l.boxes.reduce(
      (a, b) => (b.box.width > a.box.width ? b : a),
      l.boxes[0] as (typeof l.boxes)[number],
    );
    expect(middle(widest.box)).toBeCloseTo(PANEL / 2, 6);
    expect(new Set(l.boxes.map((b) => b.box.x)).size).toBe(1);
    for (const [i, b] of l.boxes.entries()) {
      if (i > 0) expect(b.box.y - (l.boxes[i - 1]?.box.y as number)).toBe(26 + SIZES.phone.trays);
    }
  });

  test("a box of twelve keeps the pitch it keeps alone, 23 on a phone", () => {
    const scene = sceneOf({ bag: { look: "jar", balls: [{ color: "white", count: 12 }] } });
    const l = layout(scene, PANEL);
    const [box] = l.boxes as [(typeof l.boxes)[number]];
    expect((box.slots[1] as Box).x - (box.slots[0] as Box).x).toBe(23);
    expect(right(box.box)).toBeLessThanOrEqual(PANEL);
  });
});

describe("the button", () => {
  const key = (label: string) => ({
    bag: { look: "box", balls: [{ color: "red", count: 4 }] },
    draw: { label },
    moves: ["draw"],
    goal: { sure: { k: 1, of: "red" } },
  });

  test("is as wide whatever its words: the phone's stage, 298, and 400 on an iPad, centred", () => {
    for (const [width, across] of [
      [PANEL, BUTTON.phone.width],
      [390, BUTTON.phone.width],
      [640, BUTTON.ipad.width],
    ] as const) {
      for (const label of ["Draw", "Take one without looking"]) {
        const b = layout(sceneOf(key(label)), width).button;
        expect(b?.box.width, `${width} ${label}`).toBe(across);
        expect(middle(b?.box as Box)).toBe(width / 2);
      }
    }
  });

  test("grows only where long words at their size pass it, within the room", () => {
    const label = "Вытаскивай шарик вслепую";
    const b = layout(sceneOf(key(label)), 640).button;
    expect(b?.box.width).toBeGreaterThan(BUTTON.ipad.width);
    expect(b?.box.width).toBeLessThanOrEqual(640 - 2 * SIZES.ipad.edge);
    const phone = layout(sceneOf(key(label)), PANEL).button;
    expect(phone?.box.width).toBe(PANEL);
  });

  test("is laid only where the scene plays draw", () => {
    expect(layout(named("boxes-unlucky-key"), PANEL).button).toBeNull();
  });
});

describe("every vector", () => {
  test("lays every part within the panel, none overlapping, every target at least 24 by a row", () => {
    expect(vectors.length).toBeGreaterThan(20);
    for (const v of vectors) {
      const scene = v.scene;
      for (const width of WIDTHS) {
        const at = `${v.file} at ${width}`;
        const l = layout(scene, width);
        const s = SIZES[l.device];
        const panel = { x: 0, y: 0, width, height: l.height };
        const table = l.boxes.map((b) => b.box);
        const big = [
          l.bag,
          ...table,
          ...(l.button === null ? [] : [l.button.box]),
          ...l.options.map((o) => o.box),
        ];
        for (const [i, a] of big.entries()) {
          expect(within(a, panel), at).toBe(true);
          for (const b of big.slice(i + 1)) expect(overlap(a, b), at).toBe(false);
        }
        for (const [i, row] of l.rows.entries()) {
          expect(within(row.box, l.bag), at).toBe(true);
          for (const ball of row.balls) expect(within(ball, row.box), at).toBe(true);
          for (const other of l.rows.slice(i + 1))
            expect(overlap(row.box, other.box), at).toBe(false);
        }
        for (const box of l.boxes) {
          for (const slot of box.slots) expect(within(slot, box.box), at).toBe(true);
          expect(within(box.chip.box, box.box), at).toBe(true);
        }
        for (const f of l.figures) {
          const b = bounds(f);
          const box = { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
          expect(within(box, panel, 1), `${at} ${f.look}`).toBe(true);
        }
        for (const state of v.states) {
          // Every part the kind names, each with a box within the panel.
          const laid = partsOf(l, scene, state, "en");
          expect(
            laid.map((p) => p.id),
            at,
          ).toEqual(parts(scene).map((p) => p.id));
          for (const p of laid) expect(within(p.box, panel), `${at} ${p.id}`).toBe(true);
          const targets = targetsOf(l, scene, state);
          for (const [i, t] of targets.entries()) {
            expect(t.box.width, `${at} ${t.id}`).toBeGreaterThanOrEqual(TARGET);
            expect(t.box.height, `${at} ${t.id}`).toBeGreaterThanOrEqual(s.bag.row);
            expect(within(t.box, panel), `${at} ${t.id}`).toBe(true);
            for (const u of targets.slice(i + 1)) expect(overlap(t.box, u.box), at).toBe(false);
          }
        }
      }
    }
  }, 30_000);
});

describe("the parts of the lesson «Sure to get»", () => {
  const ids = (file: string) => parts(named(file)).map((p) => p.id);

  test("are the kind's parts of each scene its steps tap and its hints show", () => {
    // The riddle's hint; Ключ's rows crossed, boxes ringed, numbers and hints; Развилка's hint and
    // the box of the two alike after it, with its hint; Шкатулка's hint.
    for (const [file, tapped] of [
      ["boxes-sure-riddle", ["in-green", "option-1", "option-2", "option-5", "option-6"]],
      [
        "boxes-sure-lucky",
        ["bag", "in-red", "in-blue", "in-yellow", "box-red", "box-blue", "box-yellow"],
      ],
      ["boxes-sure-lucky", ["option-1", "option-6", "option-7", "option-9"]],
      ["boxes-lesson-sure-to-get-fork", ["bag", "draw", "box-red", "box-green", "box-white"]],
      ["boxes-lesson-sure-to-get-box", ["in-green"]],
    ] as const) {
      expect(ids(file), file).toEqual(expect.arrayContaining([...tapped]));
    }
    // A box on the table holds its slots, parts of their own, which step 3 does not name.
    expect(ids("boxes-sure-lucky")).toEqual(expect.arrayContaining(["box-blue.1", "box-blue.3"]));
    // Step 2 lays the key's own panel: its goal is the step's, the parts the same.
    expect(ids("boxes-unlucky-key")).toEqual(ids("boxes-sure-lucky"));
    // Развилка's options are the fork's, Шкатулка's step a state: neither scene lays a number.
    for (const file of ["boxes-lesson-sure-to-get-fork", "boxes-lesson-sure-to-get-box"]) {
      expect(
        ids(file).filter((id) => id.startsWith("option-")),
        file,
      ).toEqual([]);
    }
    expect(ids("boxes-lesson-sure-to-get-box")).not.toContain("draw");
  });
});
