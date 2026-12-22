// The pictures of the flat panel of cells: a sheet drawn on its squares as given and as a card
// lies, an option's picture where every option shows a sheet and sets nothing, the pictures laid at
// the brief's sizes, their letters, what each says, and its part chosen and named the answer.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { named, PANEL, read, stateAfter, tapped } from "./flat.fixture.ts";
import { flatLayout } from "./flat.ts";
import {
  cellAt,
  isNode,
  optionPictures,
  PICTURE_SIZES,
  pictureCell,
  picturesDrawn,
  picturesParts,
  sheetFigures,
  sheetSaid,
} from "./flatPictures.ts";

/** Four cells of 10 from the stage's corner, by rows. */
const CELLS = [0, 1, 2, 3].map((i) => ({
  x: (i % 2) * 10,
  y: Math.floor(i / 2) * 10,
  width: 10,
  height: 10,
}));

describe("a sheet drawn", () => {
  test("lays each square but a hole's, its tile, its dot, its band and its holes", () => {
    const { sheet } = read({
      sheet: {
        rows: 2,
        cols: 2,
        holes: ["B2"],
        marks: { A1: { color: "blue" } },
        node_marks: { "v1:h1": { color: "red", sign: "star" } },
        side_marks: { "h1:1": { color: "green" } },
      },
      operations: {},
    });
    const drawn = sheetFigures(sheet, CELLS);
    expect(drawn.figures.map((f) => f.look)).toEqual([
      "flat-cell",
      "flat-cell",
      "flat-cell",
      "flat-tile blue",
      "flat-band green",
      "flat-dot red",
    ]);
    expect(drawn.stamps.map((s) => s.look)).toEqual(["flat-sign star"]);
    expect(isNode("v1:h1")).toBe(true);
    expect(isNode("h1:1")).toBe(false);
  });

  test("lays each cell where it lies as the card lies, and upright where it is no card", () => {
    const { sheet } = named("mirror-and-turn-key");
    expect(cellAt(sheet, { turn: 1, mirrored: false }, 0)).toBe(1);
    expect(cellAt(sheet, { turn: 0, mirrored: true }, 0)).toBe(1);
    expect(cellAt(sheet, { turn: 0, mirrored: false }, 2)).toBe(2);
  });
});

describe("an option's picture", () => {
  test("is each option's sheet with its letter, where every option shows one and sets nothing", () => {
    const pictures = optionPictures(named("mirror-and-turn-key"));
    expect(pictures?.map((p) => [p.id, p.letter])).toEqual([
      ["a", "A"],
      ["b", "B"],
      ["c", "C"],
      ["d", "D"],
    ]);
    expect(pictures?.[0]?.sheet.marks.get(0)).toEqual({ color: "blue" });
    expect(optionPictures(read({ sheet: { rows: 1, cols: 1 }, operations: {} }))).toBeUndefined();
  });

  test("lies four in one line 260 across under the card on a phone, in cells of 28", () => {
    const l = flatLayout(named("mirror-and-turn-key"), PANEL);
    const laid = l.pictures;
    expect(laid?.cell).toBe(PICTURE_SIZES.phone.cell);
    const boxes = laid?.copies.map((c) => c.box) ?? [];
    expect(new Set(boxes.map((b) => b.y)).size).toBe(1);
    const left = Math.min(...boxes.map((b) => b.x));
    const right = Math.max(...boxes.map((b) => b.x + b.width));
    expect(right - left).toBe(260);
    expect(boxes[0]?.y).toBeGreaterThan(l.sheet.y + l.sheet.height);
    expect(flatLayout(named("mirror-and-turn-key"), PAGE_WIDTH).pictures?.cell).toBe(
      PICTURE_SIZES.ipad.cell,
    );
  });

  test("shrinks its cell where that lays the pictures in fewer lines, to no less than the least", () => {
    // Five cards of 2 by 2 in one line, five tall sheets three and two; four as they are.
    expect(pictureCell(4, 2, 280, "phone")).toBe(28);
    expect(pictureCell(5, 2, 280, "phone")).toBe(23);
    expect(pictureCell(5, 4, 280, "phone")).toBe(21);
    // One line of four of 3 by 3 would want a cell of 20, five of 3 by 3 one of 15.
    expect(pictureCell(4, 3, 280, "phone")).toBe(28);
    expect(pictureCell(5, 3, 280, "phone")).toBe(28);
    expect(pictureCell(5, 4, 608, "ipad")).toBe(27);
    // A picture one cell wide is no narrower than a target.
    expect(pictureCell(8, 1, 280, "phone")).toBe(24);
    expect(pictureCell(9, 1, 280, "phone")).toBe(28);
  });

  test("draws each sheet and its letter under it", () => {
    const laid = flatLayout(named("mirror-and-turn-key"), PANEL).pictures;
    if (laid === null) throw new Error("no pictures");
    const drawn = picturesDrawn(laid);
    expect(drawn.figures.filter((f) => f.look === "flat-cell")).toHaveLength(16);
    expect(drawn.figures.filter((f) => f.look === "flat-dot red")).toHaveLength(4);
    expect(drawn.figures.filter((f) => f.look === "flat-piece-name")).toHaveLength(4);
  });
});

describe("what a picture says", () => {
  test("names each square's colour, each mark and each hole, and where each is", () => {
    const [a] = optionPictures(named("mirror-and-turn-key")) ?? [];
    if (a === undefined) throw new Error("no picture");
    expect(sheetSaid(a.sheet, "en")).toEqual([
      "blue top left",
      "yellow top right",
      "red dot bottom right",
    ]);
    expect(sheetSaid(a.sheet, "ru")).toEqual([
      "синяя вверху слева",
      "жёлтая вверху справа",
      "красная точка внизу справа",
    ]);
    const star = optionPictures(named("paper-flat-star"))?.[2];
    expect(sheetSaid(star?.sheet ?? a.sheet, "en")).toEqual(["star hole at B1", "star hole at B4"]);
    const { sheet } = read({
      sheet: {
        rows: 3,
        cols: 3,
        side_marks: { "v1:B": { sign: "heart" } },
        node_marks: { "v3:h3": { color: "red" } },
      },
      operations: {},
    });
    expect(sheetSaid(sheet, "en")).toEqual(["red dot bottom right", "heart v1:B"]);
  });

  test("is its part's label, its part chosen and named the answer", () => {
    // The key's pictures take no tap; where they take one, a tap chooses.
    const key = tapped("mirror-and-turn-key");
    const laid = flatLayout(key, PANEL).pictures;
    if (laid === null) throw new Error("no pictures");
    const played = stateAfter(key, { option: "c" });
    const parts = picturesParts(key, played, laid, "en", "c");
    expect(parts.map((p) => p.id)).toEqual(["option-a", "option-b", "option-c", "option-d"]);
    expect(parts[1]?.label).toBe("B, yellow bottom left, blue bottom right, red dot top left");
    expect(parts[2]?.look).toBe("chosen, the answer");
    expect(picturesParts(key, kind.start(key), laid, "en")[2]?.look).toBe("");
  });
});
