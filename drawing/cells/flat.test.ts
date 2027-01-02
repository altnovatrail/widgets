// The flat panel of cells: a cell's side by the sheet and the width, at the briefs' sizes on a
// phone's panel and at the test host's width; the sheet at the panel's top, where a strip under it
// moves nothing; a square for each cell but a hole; what a state lays — a count's numbers, the ring
// of the cell chosen, the strip's own, the walkers, the ring of the option chosen —; the rows of a
// task's options under the sheet and the strip; every part with its box and its label in English
// and Russian; no box and no height changed by a state; and every scene vector seen flat laid
// within its panel.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Scene } from "../../kinds/cells/kind.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { flat, flatVectors, PANEL, read, stateAfter, within, written } from "./flat.fixture.ts";
import { cellSide, FLAT_SIZES, flatLayout, flatParts, flatShown, RING, STEP } from "./flat.ts";
import { leastSide, piecesOf } from "./flatPieces.ts";
import { stripOf } from "./flatStrip.ts";
import { arrowLabel, flatThingName, flatWords, framedLabel, itemSaid } from "./text.ts";

/** A bare sheet of a size seen flat. */
const bare = (rows: number, cols: number): Scene =>
  read({ sheet: { rows, cols }, view: "flat", operations: {} });

describe("a cell's side", () => {
  test.each([
    ["the row of six", "positions-riddle", 240, 40],
    ["the cupboard", "positions-key", 160, 120],
    ["the tower", "positions-fork", 40, 200],
    ["the row of seven", "positions-farm-third-right", 280, 40],
    ["the box of 4 by 4", "positions-toy-box-up-right", 160, 160],
    ["a board of 3 by 3", "paths-fork", 120, 120],
  ])("is 40 on a phone's panel: %s", (_, file, width, height) => {
    const l = flatLayout(flat(file), PANEL);
    expect(l.side).toBe(40);
    expect(l.thing).toBe(32);
    expect(l.sheet.width).toBe(width);
    expect(l.sheet.height).toBe(height);
  });

  test("is 64 at the test host's width, things 48", () => {
    for (const file of ["positions-riddle", "positions-key", "positions-farm-third-right"]) {
      const l = flatLayout(flat(file), PAGE_WIDTH);
      expect(l.side).toBe(64);
      expect(l.thing).toBe(48);
    }
  });

  test("is as large as the panel gives on a square to fill: 72 and 64 on a phone, 96 at 640, and 48 and 80 on one of four rows that lays no candidates", () => {
    expect(cellSide(flat("rows-and-columns-key"), PANEL)).toBe(72);
    expect(cellSide(flat("rows-and-columns-fork"), PANEL)).toBe(64);
    expect(cellSide(flat("rows-and-columns-key"), PAGE_WIDTH)).toBe(96);
    expect(cellSide(flat("rows-and-columns-fork"), PAGE_WIDTH)).toBe(96);
    expect(cellSide(flat("rows-and-columns-pond-four"), PANEL)).toBe(48);
    expect(cellSide(flat("rows-and-columns-pond-four"), PAGE_WIDTH)).toBe(80);
    expect(flatLayout(flat("rows-and-columns-key"), PANEL).thing).toBe(48);
  });

  test("is a multiple of the step that keeps the sheet between the panel's edges", () => {
    for (const width of [PANEL, PHONE_WIDTH, PAGE_WIDTH]) {
      for (let cols = 1; cols <= 26; cols += 1) {
        const l = flatLayout(bare(1, cols), width);
        const edge = FLAT_SIZES[l.device].edge;
        expect(l.side % STEP).toBe(0);
        expect(l.sheet.x).toBeGreaterThanOrEqual(edge);
        expect(l.sheet.x + l.sheet.width).toBeLessThanOrEqual(width - edge);
      }
    }
  });

  test("keeps a pointer's target of 24 on a phone's panel up to eleven columns", () => {
    expect(cellSide(bare(1, 8), PANEL)).toBe(32);
    expect(cellSide(bare(1, 11), PANEL)).toBe(24);
    expect(cellSide(bare(1, 12), PANEL)).toBe(16);
  });

  test("is 32 on a phone's panel and 48 at the test host's width on a board of pieces", () => {
    for (const [file, width, height] of [
      ["pieces-key", 4, 3],
      ["pieces-riddle", 3, 3],
    ] as const) {
      const [phone, wide] = [flatLayout(flat(file), PANEL), flatLayout(flat(file), PAGE_WIDTH)];
      expect([phone.side, phone.sheet.width, phone.sheet.height]).toEqual([
        32,
        32 * width,
        32 * height,
      ]);
      expect(wide.side).toBe(48);
      expect(cellSide(flat(file), PANEL)).toBe(32);
    }
  });

  test("is whatever whole pixels are left on a panel too narrow for a step", () => {
    expect(cellSide(bare(1, 26), 200)).toBe(7);
    expect(cellSide(bare(1, 26), 20)).toBe(1);
  });
});

describe("the sheet", () => {
  test("lies at the panel's top, centred, a square for each cell", () => {
    const l = flatLayout(flat("positions-key"), PANEL);
    expect(l.sheet).toEqual({ x: 69, y: FLAT_SIZES.phone.top, width: 160, height: 120 });
    expect(l.cells).toHaveLength(12);
    expect(l.cells[0]).toEqual({ x: 69, y: 6, width: 40, height: 40 });
    expect(l.cells[5]).toEqual({ x: 109, y: 46, width: 40, height: 40 });
    const ground = l.figures.filter((f) => f.look === "flat-cell");
    expect(ground).toHaveLength(12);
    expect(ground[5]).toMatchObject({ el: "rect", x: 109, y: 46, width: 40, height: 40 });
  });

  test("paints a tile over the square of each cell the scene paints, and none on the hole", () => {
    const l = flatLayout(flat("pieces-key"), PANEL);
    const tiles = l.figures.filter((f) => f.look.startsWith("flat-tile"));
    expect(tiles.map((f) => f.look)).toEqual(Array.from({ length: 8 }, () => "flat-tile yellow"));
    // A1 to A4, B1, B3, B4 and C1: the hole B2, C2, C3 and C4 stays bare.
    expect(tiles.map((f) => (f.el === "rect" ? [f.x, f.y] : []))).toEqual(
      [0, 1, 2, 3, 4, 6, 7, 8].map((i) => [l.cells[i]?.x, l.cells[i]?.y]),
    );
    expect(l.figures.filter((f) => f.look === "flat-cell")).toHaveLength(12);
    const riddle = flatLayout(flat("pieces-riddle"), PANEL);
    expect(riddle.figures.filter((f) => f.look === "flat-tile blue")).toHaveLength(6);
    // A mark that is a number alone paints nothing.
    const numbered = read({
      sheet: { rows: 1, cols: 2, marks: { A1: { number: 3 } } },
      view: "flat",
      operations: {},
    });
    expect(
      flatLayout(numbered, PANEL).figures.filter((f) => f.look.startsWith("flat-tile")),
    ).toEqual([]);
  });

  test("ends the panel under the pieces, whatever the state", () => {
    const key = flat("pieces-key");
    for (const width of [PANEL, PAGE_WIDTH]) {
      const l = flatLayout(key, width);
      expect(l.pieces?.slots).toHaveLength(4);
      expect(l.height).toBe((l.pieces?.bottom ?? 0) + FLAT_SIZES[l.device].bottom);
      expect(l.pieces?.slots[0]?.box.y).toBe(l.sheet.y + l.sheet.height + FLAT_SIZES[l.device].gap);
    }
    expect(flatLayout(flat("positions-key"), PANEL).pieces).toBeNull();
  });

  test("does not move when the strip appears under it", () => {
    const key = flat("positions-key");
    const alone = read({ sheet: written("positions-key").sheet, view: "flat", operations: {} });
    for (const width of [PANEL, PAGE_WIDTH]) {
      const [with_, without] = [flatLayout(key, width), flatLayout(alone, width)];
      expect(with_.cells).toEqual(without.cells);
      expect(with_.stamps.slice(0, 12)).toEqual(without.stamps);
      expect(with_.height).toBeGreaterThan(without.height);
      expect(without.strip).toBeNull();
      expect(without.height).toBe(
        without.sheet.y + without.sheet.height + FLAT_SIZES[with_.device].bottom,
      );
    }
  });

  test("draws no square for a hole, and names it one", () => {
    const scene = flat("things-cells-cases");
    const l = flatLayout(scene, PANEL);
    expect(l.cells).toHaveLength(5);
    expect(l.figures.filter((f) => f.look === "flat-cell")).toHaveLength(4);
    const parts = flatParts(scene, stateAfter(scene), l, "en");
    expect(parts.slice(0, 5).map((p) => [p.id, p.label])).toEqual([
      ["A1", "A"],
      ["B1", "empty"],
      ["C1", "hole"],
      ["D1", "Lena"],
      ["E1", "red"],
    ]);
  });

  test("ends the panel under a strip with no box, and under the row of options", () => {
    const paths = flatLayout(flat("paths-key-strip"), PANEL);
    expect(paths.height).toBe((paths.strip?.bottom ?? 0) + FLAT_SIZES.phone.bottom);
    const key = flatLayout(flat("positions-key"), PANEL);
    expect(key.height).toBe(key.strip?.box?.bottom);
  });

  test("stamps the things, then the arrows the scene gives", () => {
    const l = flatLayout(flat("positions-key"), PANEL);
    expect(l.stamps.map((s) => s.look)).toEqual([
      ...Array.from({ length: 12 }, () => "thing"),
      ...Array.from({ length: 4 }, () => "strip-arrow boxed"),
    ]);
    expect(l.figures.map((f) => f.look).slice(12)).toEqual([
      "strip-cell empty",
      "strip-cell empty",
      ...Array.from({ length: 4 }, () => "flat-hair"),
    ]);
  });
});

describe("what a state lays over the panel", () => {
  test("is nothing on a sheet at its start", () => {
    const riddle = flat("positions-riddle");
    expect(flatShown(riddle, stateAfter(riddle), flatLayout(riddle, PANEL))).toEqual({
      card: { figures: [], stamps: [] },
      things: [],
      stamps: [],
      way: [],
      laid: { figures: [], stamps: [] },
      figures: [],
      holes: [],
    });
  });

  test("is the ring of the cell chosen, inside the cell", () => {
    const riddle = flat("positions-riddle");
    const l = flatLayout(riddle, PANEL);
    const shown = flatShown(riddle, stateAfter(riddle, { choose: { cell: "A3" } }), l);
    const owl = l.cells[2];
    expect(shown.figures).toEqual([
      {
        el: "rect",
        look: "flat-chosen",
        x: (owl?.x ?? 0) + RING.inset,
        y: (owl?.y ?? 0) + RING.inset,
        width: 40 - 2 * RING.inset,
        height: 40 - 2 * RING.inset,
        rx: RING.r,
      },
    ]);
    const again = stateAfter(riddle, { choose: { cell: "A3" } }, { choose: { cell: "A3" } });
    expect(flatShown(riddle, again, l).figures).toEqual([]);
  });

  test("is a count's numbers, a pill and a number for each thing", () => {
    const fork = flat("positions-fork");
    const l = flatLayout(fork, PANEL);
    const shown = flatShown(fork, stateAfter(fork, { count_from: { end: "bottom" } }), l);
    expect(shown.figures.map((f) => f.look)).toEqual(
      Array.from({ length: 5 }, () => ["count-pill", "count-number"]).flat(),
    );
    expect(shown.figures[1]).toMatchObject({ text: "1", size: FLAT_SIZES.phone.number });
    expect(shown.stamps).toEqual([]);
  });

  test("is the strip's: the arrows put, ▶ and the figure", () => {
    const key = flat("positions-key");
    const l = flatLayout(key, PANEL);
    const state = stateAfter(key, { strip: { fill: { at: 1, arrow: "down" } } });
    expect(flatShown(key, state, l).stamps.map((s) => s.look)).toEqual([
      "strip-arrow put",
      "strip-play off",
      "flat-figure",
    ]);
  });
});

describe("the panel of a way", () => {
  test("lays the options' rows under the sheet, and ends under them", () => {
    const riddle = flat("paths-riddle");
    for (const width of [PANEL, PAGE_WIDTH]) {
      const l = flatLayout(riddle, width);
      const s = FLAT_SIZES[l.device];
      expect(l.strip).toBeNull();
      expect(l.options?.rows).toHaveLength(3);
      expect(l.options?.rows[0]?.box.y).toBe(l.sheet.y + l.sheet.height + s.gap);
      expect(l.options?.rows[0]?.mark.width).toBe(s.option);
      expect(l.height).toBe((l.options?.bottom ?? 0) + s.bottom);
    }
    expect(flatLayout(flat("paths-key-strip"), PANEL).options).toBeNull();
  });

  test("lays the options' rows under the scene's own strip", () => {
    const strip = { from: "A1", arrows: ["right"] };
    const both = read({
      sheet: { rows: 2, cols: 2 },
      view: "flat",
      operations: { strip },
      options: ["a", "b"].map((id) => ({ id, operations: { strip } })),
    });
    const l = flatLayout(both, PANEL);
    expect(l.options?.rows[0]?.box.y).toBe((l.strip?.bottom ?? 0) + FLAT_SIZES.phone.gap);
    expect(l.height).toBe((l.options?.bottom ?? 0) + FLAT_SIZES.phone.bottom);
    const parts = flatParts(both, stateAfter(both), l, "en").map((p) => p.id);
    expect(parts.slice(4)).toEqual(["arrow-1", "strip-play", "option-a", "option-b", "figure"]);
    expect(new Set(parts).size).toBe(parts.length);
  });

  test("draws the walls, then the options' cells, and stamps their letters and arrows", () => {
    const horse = flat("paths-horse-walls-program");
    const l = flatLayout(horse, PANEL);
    expect([...new Set(l.figures.map((f) => f.look))]).toEqual([
      "flat-cell",
      "flat-wall",
      "strip-cell",
    ]);
    expect([...new Set(l.stamps.map((s) => s.look))]).toEqual([
      "thing",
      "option-letter",
      "strip-arrow",
    ]);
  });

  test("lays the walker on its cell and the ring of the option chosen", () => {
    const riddle = flat("paths-riddle");
    const l = flatLayout(riddle, PANEL);
    const start = flatShown(riddle, stateAfter(riddle), l);
    expect(start.figures).toEqual([]);
    expect(start.stamps.map((s) => s.look)).toEqual(["thing flat-figure"]);
    expect(within(start.stamps[0]?.box ?? l.sheet, l.cells[8] ?? l.sheet)).toBe(true);
    const chosen = flatShown(riddle, stateAfter(riddle, { option: "b" }), l);
    expect(chosen.figures.map((f) => f.look)).toEqual(["flat-chosen"]);
    expect(within(chosen.figures[0] as Box, l.options?.rows[1]?.box ?? l.sheet)).toBe(true);
    const fork = flat("paths-fork");
    const laid = flatLayout(fork, PANEL);
    const stepped = flatShown(fork, stateAfter(fork, { step: { to: "A1" } }), laid);
    expect(stepped.stamps.map((s) => s.look)).toEqual(["thing flat-figure"]);
    expect(within(stepped.stamps[0]?.box ?? laid.sheet, laid.cells[0] ?? laid.sheet)).toBe(true);
  });

  test("names the options' rows and the walker among its parts", () => {
    const riddle = flat("paths-riddle");
    const l = flatLayout(riddle, PANEL);
    const parts = flatParts(riddle, stateAfter(riddle, { option: "c" }), l, "en");
    expect(parts.slice(12).map((p) => [p.id, p.look])).toEqual([
      ["thing-gift", ""],
      ["thing-rock", ""],
      ["option-a", ""],
      ["option-b", ""],
      ["option-c", "chosen"],
      ["figure", "C1"],
    ]);
    expect(parts.find((p) => p.id === "figure")?.label).toBe("robot");
    const fork = flat("paths-fork");
    const stepped = flatParts(
      fork,
      stateAfter(fork, { step: { to: "C1" } }),
      flatLayout(fork, PANEL),
      "en",
    );
    expect(stepped.at(-1)).toMatchObject({ id: "figure", label: "hedgehog", look: "C1" });
  });
});

describe("the parts of the panel", () => {
  const key = flat("positions-key");
  const l = flatLayout(key, PANEL);

  test("are the cells by their names, the things by their keys' parts, then the strip's", () => {
    const parts = flatParts(key, stateAfter(key), l, "en");
    expect(parts.map((p) => p.id)).toEqual([
      ...["A1", "A2", "A3", "A4", "B1", "B2", "B3", "B4", "C1", "C2", "C3", "C4"],
      ...["thing-football", "thing-kite", "thing-drum", "thing-robot", "thing-car"],
      ...["thing-teddy-bear", "thing-boat", "thing-bell", "thing-yo-yo", "thing-nesting-doll"],
      ...["thing-rocket", "thing-trumpet"],
      ...["arrow-1", "arrow-2", "strip-play", "box", "box-up", "box-down", "box-left"],
      ...["box-right", "figure"],
    ]);
    expect(new Set(parts.map((p) => p.id)).size).toBe(parts.length);
  });

  test("give a cell and the thing in it one box and one label", () => {
    const parts = flatParts(key, stateAfter(key), l, "en");
    const cell = parts.find((p) => p.id === "B2");
    const thing = parts.find((p) => p.id === "thing-teddy-bear");
    expect(cell?.box).toEqual(l.cells[5]);
    expect(thing?.box).toEqual(cell?.box);
    expect(cell?.label).toBe("teddy bear");
    expect(thing?.label).toBe("teddy bear");
    expect(flatParts(key, stateAfter(key), l, "ru").find((p) => p.id === "A3")?.label).toBe(
      "барабан",
    );
  });

  test("say that a cell is chosen and its number in a count", () => {
    const riddle = flat("positions-riddle");
    const laid = flatLayout(riddle, PANEL);
    const chosen = flatParts(riddle, stateAfter(riddle, { choose: { cell: "A3" } }), laid, "en");
    expect(chosen.find((p) => p.id === "A3")?.look).toBe("chosen");
    expect(chosen.find((p) => p.id === "A4")?.look).toBe("");
    expect(
      flatParts(riddle, stateAfter(riddle, { choose: { cell: "A3" } }), laid, "ru")[2]?.look,
    ).toBe("выбрано");
    const fork = flat("positions-fork");
    const counted = flatParts(
      fork,
      stateAfter(fork, { count_from: { end: "bottom" } }),
      flatLayout(fork, PANEL),
      "en",
    );
    expect(counted.slice(0, 5).map((p) => p.look)).toEqual(["5", "4", "3", "2", "1"]);
  });

  test("give a thing on several cells its outline", () => {
    const twice = read({
      sheet: {
        rows: 1,
        cols: 3,
        things: { star: { shape: "star", color: "yellow" } },
        holds: { A1: "star", A3: "star" },
      },
      view: "flat",
      operations: { choose: {} },
    });
    const laid = flatLayout(twice, PANEL);
    const parts = flatParts(twice, stateAfter(twice, { choose: { cell: "A1" } }), laid, "en");
    expect(parts.map((p) => p.id)).toEqual(["A1", "A2", "A3", "thing-star"]);
    expect(parts[0]?.look).toBe("chosen");
    expect(parts[3]?.box).toEqual(laid.sheet);
    expect(parts[3]?.outline).toHaveLength(2);
    expect(parts[0]).not.toHaveProperty("outline");
  });

  test("keep their boxes and the panel its height whatever the state", { timeout: 60_000 }, () => {
    for (const { file, scene } of flatVectors) {
      for (const width of [PANEL, PAGE_WIDTH]) {
        const laid = flatLayout(scene, width);
        const start = flatParts(scene, kind.start(scene), laid, "en");
        let state = kind.start(scene);
        for (const move of kind.moves(scene, state).slice(0, 3)) {
          const played = kind.play(scene, state, move, { version: 0, seed: "0" });
          if (!played.ok) continue;
          state = played.state;
          const now = flatParts(scene, state, laid, "en");
          // A card's squares and signs lie where it lies now, and a line of paper is a part while
          // the paper folds along it, a slanting one half as long once the other is folded.
          const card = scene.operations.some(({ op }) => op.name === "card");
          // A leaf lifted into the row of the order has the box of its place there.
          const pile = scene.operations.some(({ op }) => op.name === "pile");
          const still = (id: string) =>
            !id.startsWith("figure") &&
            id !== "step" &&
            !(card && (id.startsWith("sign-") || /^[A-Z]\d+$/.test(id))) &&
            !(pile && id.startsWith("leaf-")) &&
            // The leaves of a tree come with its splits.
            !id.startsWith("factor-") &&
            // The triangles of a pinwheel come with the state, and so do its squares and a pulled side.
            !/^(triangle-\d|square-(short|long)|leg-(short|long)|rectangle|across|up)$/.test(id) &&
            // A ball runs, and the corners of its table move in as the table is mirrored.
            !/^(ball|way|(upper|lower)-(left|right))$/.test(id) &&
            !/^([vh]\d+|d[12])$/.test(id);
          expect(
            now.filter((p) => still(p.id)).map((p) => [p.id, p.box]),
            file,
          ).toEqual(start.filter((p) => still(p.id)).map((p) => [p.id, p.box]));
        }
      }
    }
  });
});

describe("every scene vector seen flat", () => {
  test("is laid within its panel at a phone's panel and the test host's width", {
    timeout: 60_000,
  }, () => {
    expect(flatVectors.length).toBeGreaterThanOrEqual(13);
    /** Whether copies of the sheet lie beside it, at its right. */
    const beside = ({ copies, sheet }: ReturnType<typeof flatLayout>): boolean =>
      copies?.copies.some(({ box }) => box.x >= sheet.x + sheet.width) === true;
    for (const { file, scene } of flatVectors) {
      for (const width of [PANEL, PHONE_WIDTH, PAGE_WIDTH]) {
        const l = flatLayout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        const state = kind.start(scene);
        const shown = flatShown(scene, state, l);
        for (const part of flatParts(scene, state, l, "en")) {
          expect(within(part.box, panel), `${file} ${part.id} at ${width}`).toBe(true);
          expect(part.label, `${file} ${part.id}`).not.toBe("");
        }
        for (const stamp of [...l.stamps, ...shown.stamps]) {
          expect(within(stamp.box, panel), `${file} at ${width}`).toBe(true);
          expect(stamp.figures.length).toBeGreaterThan(0);
        }
        // A board of pieces has the smaller cells its brief measures, a target's 24 at the least,
        // or 20 where only pieces two cells wide are tapped; one beside a strip's runs, 32. No cell of
        // a pile's table is tapped, only the leaves over them, whose own tests hold their least; nor
        // one of the sheet clear cards are laid on, where the cards take the taps.
        // A sheet made smaller for its copies to lie beside it keeps 32, whose sides are targets of 24.
        // The cells of a grid of lines are no closer than its ends; a tree and a picture of its own have no cell on the panel.
        if (l.factors !== null || l.picture !== null) continue;
        const pieces = piecesOf(scene);
        const least =
          l.pile !== null
            ? 1
            : l.cards !== null
              ? 24
              : l.lines !== null
                ? 26
                : stripOf(scene)?.runs === true || beside(l)
                  ? 32
                  : 40;
        expect(l.side, file).toBeGreaterThanOrEqual(
          pieces === undefined ? least : leastSide(scene, pieces),
        );
      }
    }
  });
});

describe("the words of the flat panel", () => {
  test("name a thing as a line does, a letter as it is, a named picture by its name", () => {
    expect(flatThingName({ picture: "drum" }, "en")).toBe("drum");
    expect(flatThingName({ picture: "drum" }, "ru")).toBe("барабан");
    expect(flatThingName({ letter: "C" }, "ru")).toBe("C");
    expect(flatThingName({ picture: "girl", name: "Lena" }, "ru")).toBe("Lena");
    expect(flatThingName({ shape: "star", color: "yellow" }, "en")).toBe("yellow star");
  });

  test("name a picture in the language, and by the scene's name where it has one", () => {
    expect(flatThingName({ picture: "palm-tree" }, "en")).toBe("palm tree");
    expect(flatThingName({ picture: "palm-tree" }, "ru")).toBe("пальма");
    expect(flatThingName({ picture: "penguin", name: "Pingu" }, "en")).toBe("Pingu");
  });

  test("label an arrow of the strip by its place and what it holds", () => {
    expect(arrowLabel(1, "up", "en")).toBe("arrow 1, up");
    expect(arrowLabel(2, null, "en")).toBe("arrow 2");
    expect(arrowLabel(3, { repeat: 3, arrows: ["up", "right"] }, "en")).toBe(
      "arrow 3, 3 times: up, right",
    );
    expect(arrowLabel(3, { repeat: 3, arrows: ["up", "right"] }, "ru")).toBe(
      "стрелка 3, 3 раза: вверх, вправо",
    );
    expect(arrowLabel(4, { repeat: 5, arrows: ["down"] }, "ru")).toBe("стрелка 4, 5 раз: вниз");
    expect(flatWords("ru").box).toBe("Варианты");
  });

  test("say an item of a strip, and label an arrow of a frame by both places", () => {
    expect(itemSaid("left", "en")).toBe("left");
    expect(itemSaid(null, "en")).toBe(flatWords("en").empty);
    expect(itemSaid({ repeat: 2, arrows: ["down", "left"] }, "ru")).toBe("2 раза: вниз, влево");
    expect(framedLabel(2, 1, "up", "en")).toBe("arrow 1 of frame 2, up");
    expect(framedLabel(2, 3, "right", "ru")).toBe("стрелка 3 рамки 2, вправо");
    expect(flatWords("en").option("B", "up, left")).toBe("option B: up, left");
  });
});
