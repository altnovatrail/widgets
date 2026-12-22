// Clear cards on the flat panel of cells: the cards to lay beside the sheet or under it, each drawn as given with
// its number and how it is laid; what is seen through the cards laid on the sheet's squares, a
// quarter in a colour a triangle and a shape in its colour; a tap on the next card lays it; the
// parts, the cells' labels what is seen; and a sheet's quarters and shapes drawn and said.
import { describe, expect, test } from "vitest";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { named, PANEL, read, stateAfter, within } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import { refusesTap, targets } from "./flatGesture.ts";
import { cardsFigures, lieSigns, overlayOf, seenSaid } from "./flatOverlay.ts";
import {
  colouredSquare,
  quarterFigure,
  quartersSaid,
  sheetFigures,
  sheetSaid,
} from "./flatPictures.ts";

const SQUARE: Box = { x: 0, y: 0, width: 10, height: 10 };

describe("a square's colours", () => {
  test("are a tile where its four quarters are one colour, else a triangle for each quarter", () => {
    expect(colouredSquare(["red", "red", "red", "red"], SQUARE)).toEqual([
      { el: "rect", look: "flat-tile red", x: 0, y: 0, width: 10, height: 10, rx: 0 },
    ]);
    expect(
      colouredSquare(["blue", undefined, "red", undefined], SQUARE).map((d) => d.look),
    ).toEqual(["flat-quarter blue", "flat-quarter red"]);
    expect(colouredSquare([undefined, undefined, undefined, undefined], SQUARE)).toEqual([]);
    expect(quarterFigure("blue", 0, SQUARE)).toMatchObject({ d: "M0 0 L10 0 L5 5 Z" });
    expect(quarterFigure("blue", 1, SQUARE)).toMatchObject({ d: "M10 0 L10 10 L5 5 Z" });
    expect(quarterFigure("blue", 2, SQUARE)).toMatchObject({ d: "M10 10 L0 10 L5 5 Z" });
    expect(quarterFigure("blue", 3, SQUARE)).toMatchObject({ d: "M0 10 L0 0 L5 5 Z" });
  });

  test("are said by the colour, by each half of one colour, or by each quarter's side", () => {
    expect(quartersSaid(["red", "red", "red", "red"], "en")).toEqual(["red"]);
    expect(quartersSaid(["blue", undefined, undefined, "green"], "en")).toEqual([
      "blue at the top",
      "green at the left",
    ]);
    expect(quartersSaid(["blue", undefined, undefined, undefined], "ru")).toEqual([
      "синяя четверть сверху",
    ]);
  });
});

describe("a sheet with quarters and shapes", () => {
  const { sheet } = read({
    sheet: {
      rows: 1,
      cols: 2,
      quarter_colors: { "A1:top": "blue", "A1:right": "blue" },
      signs: { A2: { sign: "heart", color: "green" } },
    },
    operations: { overlay: { cards: [{ marks: { A1: { color: "red" } } }] } },
  });
  const cells = [SQUARE, { ...SQUARE, x: 10 }];

  test("draws each quarter's triangle and each shape in its colour, turned with the card", () => {
    const drawn = sheetFigures(sheet, cells);
    expect(drawn.figures.map((d) => d.look)).toEqual([
      "flat-cell",
      "flat-cell",
      "flat-quarter blue",
      "flat-quarter blue",
    ]);
    expect(drawn.stamps.map((s) => s.look)).toEqual(["flat-sign heart green"]);
    // Turned over, the top stays at the top and the right goes to the left.
    const { signs: _shapes, ...bare } = sheet;
    const over = sheetFigures({ ...bare, rows: 1, cols: 1 }, [SQUARE], {
      turn: 0,
      mirrored: true,
    });
    expect(over.figures.slice(1).map((d) => (d as { d: string }).d)).toEqual([
      "M0.5 0.5 L9.5 0.5 L5 5 Z",
      "M0.5 9.5 L0.5 0.5 L5 5 Z",
    ]);
  });

  test("says each quarter and each shape, where it is", () => {
    expect(sheetSaid(sheet, "en")).toEqual(["blue at the top and right A1", "green heart A2"]);
    expect(sheetSaid(sheet, "ru")).toEqual([
      "синяя четверть сверху и справа A1",
      "зелёное сердце A2",
    ]);
  });

  test("says how a shape is turned", () => {
    const { sheet: turned } = read({
      sheet: {
        rows: 1,
        cols: 2,
        signs: { A1: { sign: "heart", color: "green", turned: 1, mirrored: true } },
      },
      operations: { overlay: { cards: [{ marks: { A2: { color: "red" } } }] } },
    });
    expect(sheetSaid(turned, "en")).toEqual(["green heart, mirrored, a quarter turn A1"]);
    expect(sheetSaid(turned, "ru")).toEqual(["зелёное сердце, зеркально, поворот на четверть A1"]);
  });
});

describe("clear cards on the flat panel", () => {
  test("lie beside the sheet at its size where they fit, each with its number and how it is laid", () => {
    expect(lieSigns({ turn: 0, mirrored: false })).toBe("");
    expect(lieSigns({ turn: 1, mirrored: false })).toBe("↻");
    expect(lieSigns({ turn: 2, mirrored: true })).toBe("⇆ ↻↻");
    for (const width of [PANEL, PAGE_WIDTH]) {
      const scene = named("overlay-flat-key");
      const l = flatLayout(scene, width);
      const cards = l.cards;
      if (cards === null) throw new Error("no cards");
      expect(cards.copies.map(({ of }) => of.n)).toEqual([2, 3]);
      for (const { box, cells } of cards.copies) {
        expect(box).toMatchObject({ y: l.sheet.y, width: l.sheet.width });
        expect(cells[0]).toMatchObject({ y: l.sheet.y, width: l.cells[0]?.width });
        expect(box.x).toBeGreaterThan(l.sheet.x + l.sheet.width);
        expect(within(box, { x: 0, y: 0, width, height: l.height })).toBe(true);
      }
      // The options' pictures lie under the cards.
      const first = l.pictures?.copies[0]?.box.y ?? 0;
      expect(first).toBeGreaterThan(Math.max(...cards.copies.map((c) => c.box.y + c.box.height)));
      expect(cardsFigures(cards).map((d) => (d as { text: string }).text)).toEqual([
        "1",
        "2",
        "3 ↻",
      ]);
      // What is seen the state lays: no tile of the sheet lies in the layout.
      const bottom = l.sheet.y + l.sheet.height;
      expect(
        l.figures.filter((d) => d.look.startsWith("flat-tile") && "y" in d && d.y < bottom),
      ).toEqual([]);
      expect(refusesTap(scene, l)).toBe(true);
    }
  });

  test("lie under a sheet too wide for one line, in their own smaller cells", () => {
    const wide = (rows: number, cols: number) =>
      read({
        sheet: { rows, cols, marks: { A1: { color: "red" } } },
        view: "flat",
        operations: { overlay: { cards: [{ marks: { A2: { color: "blue" } } }] } },
      });
    const scene = wide(2, 7);
    const line = flatLayout(scene, PAGE_WIDTH);
    expect(line.cards?.copies[0]?.box.y).toBe(line.sheet.y);
    const l = flatLayout(scene, PANEL);
    const card = l.cards?.copies[0]?.box as Box;
    expect(card.y).toBeGreaterThan(l.sheet.y + l.sheet.height);
    expect(within(card, { x: 0, y: 0, width: PANEL, height: l.height })).toBe(true);
  });

  test("show what is seen through the cards laid, and each card laid as an empty place", () => {
    const scene = named("overlay-flat-key");
    const l = flatLayout(scene, PANEL);
    const start = flatShown(scene, stateAfter(scene), l).laid;
    const tiles = (figures: readonly { look: string }[]) =>
      figures.filter((d) => d.look.startsWith("flat-tile")).map((d) => d.look);
    // The sheet's three reds, then each card as given.
    expect(tiles(start.figures).slice(0, 3)).toEqual([
      "flat-tile red",
      "flat-tile red",
      "flat-tile red",
    ]);
    expect(start.figures.filter((d) => d.look === "flat-card-gone")).toEqual([]);
    const laid = flatShown(
      scene,
      stateAfter(scene, { overlay: { card: 2 } }, { overlay: { card: 3 } }),
      l,
    ).laid;
    expect(laid.figures.filter((d) => d.look === "flat-card-gone")).toHaveLength(2);
    expect(tiles(laid.figures)).toEqual([
      "flat-tile yellow",
      "flat-tile red",
      "flat-tile yellow",
      "flat-tile red",
    ]);
    expect(laid.stamps.map((s) => s.look)).toEqual([
      "flat-sign star blue",
      "flat-sign heart green",
    ]);
  });

  test("take a tap on each card still to lay, which lays it", () => {
    const scene = named("overlay-flat-key");
    const l = flatLayout(scene, PANEL);
    const cards = (state = stateAfter(scene)) =>
      targets(scene, l, state).filter((t) => t.id.startsWith("card-"));
    expect(cards().map((t) => [t.id, "plays" in t ? t.plays : undefined])).toEqual([
      ["card-2", { overlay: { card: 2 } }],
      ["card-3", { overlay: { card: 3 } }],
    ]);
    expect(cards(stateAfter(scene, { overlay: { card: 2 } })).map((t) => t.id)).toEqual(["card-3"]);
    // With no state the sheet lies alone.
    expect(targets(scene, l).filter((t) => t.id.startsWith("card-"))).toHaveLength(2);
  });

  test("name each card and each cell by what it shows", () => {
    const scene = named("overlay-flat-key");
    const l = flatLayout(scene, PANEL);
    const state = stateAfter(scene, { overlay: { card: 2 } });
    const parts = flatParts(scene, state, l, "en");
    expect(parts.find((p) => p.id === "card-2")).toMatchObject({
      label: "card 2, blue top left, blue middle right, green heart middle left",
      look: "laid",
    });
    expect(parts.find((p) => p.id === "card-3")).toMatchObject({
      label: "card 3, turned a quarter, yellow top middle, yellow bottom left",
      look: "",
    });
    expect(parts.find((p) => p.id === "A1")?.label).toBe("blue tile");
    expect(parts.find((p) => p.id === "A3")?.label).toBe("blue star");
    expect(parts.find((p) => p.id === "B1")?.label).toBe("green heart");
    expect(parts.find((p) => p.id === "C1")?.label).toBe("empty");
    const ru = flatParts(scene, state, l, "ru");
    expect(ru.find((p) => p.id === "card-3")?.label).toMatch(/^карточка 3, повёрнута на четверть/);
    const turned = named("overlay-flat-turned-over");
    const options = overlayOf(turned);
    if (options === undefined) throw new Error("no cards");
    const over = stateAfter(turned, { overlay: { card: 2 } });
    expect(seenSaid(turned.sheet, options, over, 0, "en")).toBe(
      "blue at the top and left, green at the right and bottom",
    );
    expect(
      flatParts(turned, stateAfter(turned), flatLayout(turned, PANEL), "ru").find(
        (p) => p.id === "card-2",
      )?.label,
    ).toMatch(/^карточка 2, перевёрнута, /);
  });
});
