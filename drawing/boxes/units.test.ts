// The panels of things shared out and of heaps with no DOM: a grid whose cells fit their room; and
// on every vector of the two modes, at every width and every state it reaches, each part the kind
// names within the panel, no two boxes, buttons or options over one another, every thing within its
// box, every target 24 by 24, the heights a lesson's step and a phone leave them, the buttons gone
// where the host takes the touches of a task, and an option a step hides.
import { describe, expect, test } from "vitest";
import { boxes } from "../../kinds/boxes/index.ts";
import type { AnyState } from "../../kinds/boxes/modes.ts";
import { parts } from "../../kinds/boxes/parts.ts";

import type { Box } from "../frame.ts";
import { bounds } from "../line/shapes.ts";
import { buttonsOf, isUnits, laidFor, partsAt, reachOf } from "./modes.ts";
import { cellsOf, gridIn, inLine, type UnitsLayout } from "./units.ts";
import { type UnitsScene, unitFigures } from "./unitsShown.ts";
import { overlap, PANEL, unitsNamed, unitsVectors, WIDTHS, within } from "./vectors.fixture.ts";

const laid = (
  scene: UnitsScene,
  width: number,
  hidden: readonly string[] = [],
  hosted = false,
): UnitsLayout => {
  const l = laidFor(scene, width, hidden, hosted, "en");
  if (!isUnits(l)) throw new Error("a bag's layout");
  return l;
};

describe("a grid of cells", () => {
  test("takes the largest pitch that fits its room, up to the most", () => {
    expect(gridIn(4, { width: 100, height: 100 }, 20)).toEqual({ across: 5, rows: 1, pitch: 20 });
    expect(gridIn(12, { width: 40, height: 40 }, 20)).toEqual({ across: 4, rows: 3, pitch: 10 });
    expect(gridIn(12, { width: 40, height: 60 }, 20, 5)).toEqual({ across: 5, rows: 3, pitch: 8 });
  });

  test("keeps the least pitch where nothing fits, in as many rows as it takes", () => {
    expect(gridIn(20, { width: 12, height: 6 }, 10)).toEqual({ across: 4, rows: 5, pitch: 3 });
    expect(gridIn(20, { width: 12, height: 6 }, 10, 5)).toEqual({ across: 5, rows: 4, pitch: 3 });
    expect(gridIn(2, { width: 1, height: 6 }, 10).across).toBe(1);
  });

  test("lays its cells from the left, down from a top or up from a foot", () => {
    const grid = { across: 2, rows: 2, pitch: 10 };
    const at = (cells: readonly Box[]) => cells.map(({ x, y }) => [x, y]);
    expect(at(cellsOf(3, grid, { x: 5, top: 1 }))).toEqual([
      [5, 1],
      [15, 1],
      [5, 11],
    ]);
    expect(at(cellsOf(3, grid, { x: 5, foot: 40 }))).toEqual([
      [5, 30],
      [15, 30],
      [5, 20],
    ]);
    expect(inLine(3, 100, { width: 20, gap: 5 })).toEqual([15, 40, 65]);
  });
});

describe("every vector of the two modes", () => {
  test("lays every part within the panel, none over another, every target 24 by 24", () => {
    expect(unitsVectors.length).toBeGreaterThan(20);
    for (const { file, scene, states } of unitsVectors) {
      for (const width of WIDTHS) {
        const l = laid(scene, width);
        const at = `${file} at ${width}`;
        const panel = { x: 0, y: 0, width, height: l.height };
        const big = [
          ...(l.hand === null ? [] : [l.hand.box]),
          ...(l.line === null ? [] : [l.line.box]),
          ...l.heaps.map(({ box }) => box),
          ...l.buttons.map(({ box }) => box),
          ...l.options.map(({ box }) => box),
        ];
        for (const [i, a] of big.entries()) {
          expect(within(a, panel), at).toBe(true);
          for (const b of big.slice(i + 1)) expect(overlap(a, b), at).toBe(false);
        }
        for (const cell of l.hand?.cells ?? []) {
          expect(within(cell, l.hand?.box as Box, 0.01), at).toBe(true);
        }
        for (const { box, cells } of l.heaps) {
          for (const cell of cells) expect(within(cell, box, 0.01), at).toBe(true);
        }
        for (const state of states) {
          expect(
            partsAt(l, scene, state, "en").map((p) => p.id),
            at,
          ).toEqual(parts(scene).map((p) => p.id));
          for (const lang of ["en", "ru"] as const) {
            for (const p of partsAt(l, scene, state, lang)) expect(p.label, at).not.toBe("");
          }
          for (const f of [...l.figures, ...unitFigures(l, scene, state, "en")]) {
            const b = bounds(f);
            const box = { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
            expect(within(box, panel, 1), `${at} ${f.look}`).toBe(true);
          }
        }
        for (const t of reachOf(l, scene, states[0] as AnyState)) {
          expect(t.box.width, `${at} ${t.id}`).toBeGreaterThanOrEqual(24);
          expect(t.box.height, `${at} ${t.id}`).toBeGreaterThanOrEqual(24);
        }
      }
    }
  }, 60_000);

  test("keeps room for every state the learner reaches: a cell for each thing of a box", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene, states } of unitsVectors) {
      const l = laid(scene, PANEL);
      for (const state of states) {
        const figures = unitFigures(l, scene, state, "en").filter((f) => f.look === "unit");
        const start = boxes.start(scene) as { heaps?: number[] };
        const {
          rounds = 0,
          more = 0,
          heaps = start.heaps ?? [],
        } = state as {
          rounds?: number;
          more?: number;
          heaps?: number[];
        };
        const inBoxes = rounds * scene.boxes + more + heaps.reduce((sum, n) => sum + n, 0);
        const left = l.hand === null ? 0 : l.hand.cells.length - inBoxes;
        expect(figures, file).toHaveLength(inBoxes + left);
      }
    }
  });
});

describe("the heights on a phone's panel of 298, the undo's bar and the line of refusals beside", () => {
  // The bar over the panel is 44 high and the line under it 26.
  test.each([
    ["sure-to-get-5-riddle", 370],
    ["sure-to-get-5-key", 350 - 70],
    ["sure-to-get-5-key-enough", 350 - 70],
    ["sure-to-get-5-fork", 250],
    ["sure-to-get-5-box", 350 - 70],
    ["largest-smallest-5-riddle", 370],
    ["largest-smallest-5-key", 350 - 70],
    ["largest-smallest-5-key-example", 350 - 70],
    ["largest-smallest-5-fork", 250],
    ["largest-smallest-5-box", 350 - 70],
  ])("%s stands within %i", (name, most) => {
    expect(laid(unitsNamed(name), PANEL).height).toBeLessThanOrEqual(most);
  });
});

describe("on a child's task whose touches the host takes", () => {
  test.each(["sure-to-get-5-key-enough", "largest-smallest-5-key-seven"])(
    "%s lays no button and gives back its room",
    (name) => {
      const scene = unitsNamed(name);
      for (const width of WIDTHS) {
        const l = laid(scene, width, [], true);
        expect(l.buttons).toEqual([]);
        expect(l.height).toBeLessThan(laid(scene, width).height - 24);
        const ids = partsAt(l, scene, boxes.start(scene), "en").map((p) => p.id);
        const buttons = buttonsOf(scene);
        expect(ids).toEqual(
          parts(scene)
            .map((p) => p.id)
            .filter((id) => !buttons.includes(id)),
        );
      }
    },
  );
});

describe("an option a step hides", () => {
  test.each(["sure-to-get-5-riddle", "largest-smallest-5-riddle"])(
    "of %s is not laid, and every part shown stands where it stood",
    (name) => {
      const scene = unitsNamed(name);
      const [first, ...rest] = (scene.options ?? []).map((o) => `option-${o.id}`) as [string];
      const full = laid(scene, PANEL);
      const one = laid(scene, PANEL, [first]);
      expect(one.options.map((o) => o.box)).toEqual(full.options.slice(1).map((o) => o.box));
      expect(one.height).toBe(full.height);
      const none = laid(scene, PANEL, [first, ...rest]);
      expect(none.options).toEqual([]);
      expect(none.height).toBeLessThan(full.height);
      expect(none.heaps).toEqual(full.heaps);
    },
  );
});
