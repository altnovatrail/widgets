// The walkers of the flat panel of cells: the strip's figure on the cell the state's walk gives,
// the piece that steps where the state puts it, the one figure of a task's options on the cell
// their strips start from; the square each takes — a thing's in the middle of a free cell, the
// corner of a cell that holds a thing, the finger's corner —; what each is drawn as; and their
// parts, in English and Russian.
import { describe, expect, test } from "vitest";
import type { Scene } from "../../kinds/cells/kind.ts";
import type { Box } from "../frame.ts";
import { flat, PANEL, read, stateAfter, within } from "./flat.fixture.ts";
import { flatLayout } from "./flat.ts";
import {
  FIGURE_PART,
  FINGER_SHARE,
  optionFigurePart,
  STEP_PART,
  stepOf,
  type Walker,
  walkerBox,
  walkerParts,
  walkerStamps,
  walkersOf,
} from "./flatFigure.ts";
import { inMiddle } from "./flatThings.ts";

const strip = (from: string, more: Record<string, unknown> = {}) => ({
  strip: { from, arrows: ["right"], ...more },
});

/** A sheet of 2 by 3 with a rock on B2 and a star on A3, seen flat, with the operations given. */
const board = (operations: Record<string, unknown>, more: Record<string, unknown> = {}): Scene =>
  read({
    sheet: {
      rows: 2,
      cols: 3,
      holes: ["B3"],
      things: { rock: { picture: "rock", blocks: true }, star: { shape: "star", color: "yellow" } },
      holds: { B2: "rock", A3: "star" },
    },
    view: "flat",
    operations,
    ...more,
  });

describe("the walkers of a scene", () => {
  test("are the strip's figure on the cell its walk gives, with the look the scene gives it", () => {
    const key = flat("paths-key-strip");
    expect(walkersOf(key, stateAfter(key))).toEqual([
      { part: FIGURE_PART, cell: 0, look: { picture: "snail" }, bare: "finger" },
    ]);
    const walked = stateAfter(key, { strip: {} }, { strip: {} }, { strip: {} });
    expect(walkersOf(key, walked)[0]?.cell).toBe(6);
    // A strip with no figure is walked by Pip's finger.
    expect(walkersOf(flat("positions-key"), stateAfter(flat("positions-key")))).toEqual([
      { part: FIGURE_PART, cell: 2, bare: "finger" },
    ]);
  });

  test("are the piece that steps on the cell the state puts it on", () => {
    const fork = flat("paths-fork");
    expect(stepOf(fork)).toMatchObject({ figure: { picture: "hedgehog" } });
    expect(walkersOf(fork, stateAfter(fork))).toEqual([
      { part: FIGURE_PART, cell: 3, look: { picture: "hedgehog" }, bare: "piece" },
    ]);
    expect(walkersOf(fork, stateAfter(fork, { step: { to: "A1" } }))[0]?.cell).toBe(0);
    const plain = board({ step: { cell: "A1" } });
    expect(walkersOf(plain, stateAfter(plain))).toEqual([
      { part: FIGURE_PART, cell: 0, bare: "piece" },
    ]);
    expect(stepOf(flat("paths-key-strip"))).toBeUndefined();
  });

  test("hold no piece where the state puts it on no cell a piece stands on", () => {
    const plain = board({ step: { cell: "A1" } });
    for (const held of ["B3", "B2", "Z9", 4, null]) {
      expect(walkersOf(plain, { marks: {}, step_at: held }), String(held)).toEqual([]);
    }
  });

  test("name the piece by its operation beside a strip's figure", () => {
    const both = board({ ...strip("A1"), step: { cell: "A2" } });
    expect(walkersOf(both, stateAfter(both)).map((w) => [w.part, w.cell, w.bare])).toEqual([
      [FIGURE_PART, 0, "finger"],
      [STEP_PART, 1, "piece"],
    ]);
  });

  test("are one figure for the options whose strips start from one cell", () => {
    const riddle = flat("paths-riddle");
    expect(walkersOf(riddle, stateAfter(riddle))).toEqual([
      { part: FIGURE_PART, cell: 8, look: { picture: "robot" }, bare: "finger" },
    ]);
    // No state moves it: an option's strip is shown, never played.
    expect(walkersOf(riddle, stateAfter(riddle, { option: "b" }))).toEqual(
      walkersOf(riddle, stateAfter(riddle)),
    );
  });

  test("are a figure for each cell the options start from, by the first option that does", () => {
    const options = [
      { id: "a", operations: strip("A1") },
      { id: "b", operations: strip("A2", { figure: { picture: "duck" } }) },
      { id: "c", operations: strip("A1") },
    ];
    const apart = board({}, { options });
    expect(walkersOf(apart, stateAfter(apart))).toEqual([
      { part: optionFigurePart("a"), cell: 0, bare: "finger" },
      { part: optionFigurePart("b"), cell: 1, look: { picture: "duck" }, bare: "finger" },
    ]);
    // Beside a walker of the scene's own, the options' figure has a part of its own.
    const beside = board({ step: { cell: "A2" } }, { options: [options[0], options[2]] });
    expect(walkersOf(beside, stateAfter(beside)).map((w) => w.part)).toEqual([
      FIGURE_PART,
      optionFigurePart("a"),
    ]);
    // On the cell the scene's own walker stands on, the options' figure would lie under it.
    const under = board({ step: { cell: "A1" } }, { options: [options[0], options[2]] });
    expect(walkersOf(under, stateAfter(under)).map((w) => w.part)).toEqual([FIGURE_PART]);
    const left = stateAfter(under, { step: { to: "A2" } });
    expect(walkersOf(under, left).map((w) => [w.part, w.cell])).toEqual([
      [FIGURE_PART, 1],
      [optionFigurePart("a"), 0],
    ]);
  });

  test("are none where an option sets no strip, or the scene has no walker", () => {
    const mixed = board(
      {},
      {
        options: [
          { id: "a", operations: strip("A1") },
          { id: "b", operations: { step: { cell: "A1" } } },
        ],
      },
    );
    expect(walkersOf(mixed, stateAfter(mixed))).toEqual([]);
    expect(walkersOf(flat("positions-riddle"), stateAfter(flat("positions-riddle")))).toEqual([]);
  });
});

describe("the square a walker takes", () => {
  const scene = board({ step: { cell: "A1" } });
  const cell: Box = { x: 100, y: 20, width: 40, height: 40 };
  const corner: Box = { x: 117, y: 37, width: 22, height: 22 };
  const walker = (more: Partial<Walker>): Walker => ({
    part: FIGURE_PART,
    cell: 0,
    bare: "finger",
    ...more,
  });

  test("is a thing's, in the middle of a cell that holds none, for a look and for a piece", () => {
    expect(walkerBox(scene.sheet, walker({ look: { picture: "snail" } }), cell, 32)).toEqual(
      inMiddle(cell, 32),
    );
    expect(walkerBox(scene.sheet, walker({ bare: "piece" }), cell, 32)).toEqual(inMiddle(cell, 32));
  });

  test("is the cell's corner for Pip's finger, and over a thing for every walker", () => {
    expect(Math.round(40 * FINGER_SHARE)).toBe(22);
    expect(walkerBox(scene.sheet, walker({}), cell, 32)).toEqual(corner);
    // A3 holds the star.
    for (const more of [{ look: { picture: "snail" } }, { bare: "piece" }] as const) {
      expect(walkerBox(scene.sheet, walker({ cell: 2, ...more }), cell, 32)).toEqual(corner);
    }
  });
});

describe("what a walker is drawn as", () => {
  test("is its look as a thing's, Pip's finger on a strip with none, a disc with its glyph for a piece", () => {
    const scene = board({ ...strip("A1"), step: { cell: "A2", figure: { picture: "frog" } } });
    const l = flatLayout(scene, PANEL);
    const walkers = walkersOf(scene, stateAfter(scene));
    const stamps = walkerStamps(scene.sheet, walkers, l.cells, l.thing);
    expect(stamps.map((s) => s.look)).toEqual(["flat-figure", "thing flat-figure"]);
    expect(stamps[0]?.figures.map((f) => f.look)).toEqual(["finger", "finger-line"]);
    expect(stamps[1]?.box).toEqual(inMiddle(l.cells[1] as Box, l.thing));
    const plain = board({ step: { cell: "A2" } });
    const disc = walkerStamps(plain.sheet, walkersOf(plain, stateAfter(plain)), l.cells, l.thing);
    expect(disc).toHaveLength(1);
    expect(disc[0]?.look).toBe("flat-figure");
    expect(disc[0]?.figures).toMatchObject([
      { el: "circle", look: "piece", cx: 50, cy: 50, r: 40 },
      { el: "circle", look: "piece-glyph", r: 16 },
    ]);
  });

  test("is nothing for a walker on a cell the layout has no square for", () => {
    const scene = board({ step: { cell: "A1" } });
    const l = flatLayout(scene, PANEL);
    const lost: Walker = { part: FIGURE_PART, cell: 99, bare: "piece" };
    expect(walkerStamps(scene.sheet, [lost], l.cells, l.thing)).toEqual([]);
    expect(walkerParts(scene.sheet, [lost], l.cells, l.thing, "en")).toEqual([]);
  });
});

describe("the walkers' parts", () => {
  test("name each by its look, or by what it is with none, on the cell it stands on", () => {
    const scene = board({ ...strip("A1"), step: { cell: "A3" } });
    const l = flatLayout(scene, PANEL);
    const walkers = walkersOf(scene, stateAfter(scene));
    const parts = (lang: "en" | "ru") => walkerParts(scene.sheet, walkers, l.cells, l.thing, lang);
    expect(parts("en").map((p) => [p.id, p.label, p.look])).toEqual([
      ["figure", "Pip's finger", "A1"],
      ["step", "Piece", "A3"],
    ]);
    expect(parts("ru").map((p) => p.label)).toEqual(["Палец Пипа", "Фишка"]);
    for (const [i, part] of parts("en").entries()) {
      expect(within(part.box, l.cells[i === 0 ? 0 : 2] as Box), part.id).toBe(true);
    }
    const fork = flat("paths-fork");
    const laid = flatLayout(fork, PANEL);
    const state = stateAfter(fork, { step: { to: "C1" } });
    const [hedgehog] = walkerParts(
      fork.sheet,
      walkersOf(fork, state),
      laid.cells,
      laid.thing,
      "ru",
    );
    expect(hedgehog).toMatchObject({ id: "figure", label: "ёж", look: "C1" });
    expect(hedgehog?.box).toEqual(inMiddle(laid.cells[6] as Box, 32));
  });
});
