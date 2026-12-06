import { describe, expect, test } from "vitest";
import type { SceneError } from "../../cores/kind.ts";
import { cornerName, maxOut, maxSide, readPaper } from "./paper.ts";
import { type Drawing, figureOf, maxPieces, namePattern, outlineOf } from "./pieces.ts";

const read = (paper: unknown): Drawing => {
  const errors: SceneError[] = [];
  const drawing = readPaper(paper, errors);
  if (drawing === undefined) throw new Error(JSON.stringify(errors));
  return drawing;
};

const errorsOf = (paper: unknown): SceneError[] => {
  const errors: SceneError[] = [];
  expect(readPaper(paper, errors)).toBeUndefined();
  return errors;
};

const outlines = (drawing: Drawing) => drawing.pieces.map((piece) => piece.outline.join(" "));

// The task paper-boot: three cells across and two down, the two at the top right left out.
const boot = {
  across: 3,
  down: 2,
  out: [
    [1, 0],
    [2, 0],
  ],
};

// Three cells by three with the middle left out: a ring of eight.
const ring = { across: 3, down: 3, out: [[1, 1]] };

describe("a sheet of squared paper", () => {
  test("names a point by the letter of its row and its place along it, a name the scene's points take", () => {
    expect([cornerName(0, 0), cornerName(3, 1), cornerName(12, 12)]).toEqual(["A0", "B3", "M12"]);
    for (let y = 0; y <= maxSide; y++) {
      expect(cornerName(maxSide, y).search(new RegExp(namePattern))).toBe(0);
    }
  });

  test("is the points at the corners of its cells and the lines of their sides", () => {
    const drawing = read({ across: 2, down: 1 });
    expect(drawing.points).toEqual([
      { name: "A0", x: 0, y: 0 },
      { name: "A1", x: 1, y: 0 },
      { name: "A2", x: 2, y: 0 },
      { name: "B0", x: 0, y: 1 },
      { name: "B1", x: 1, y: 1 },
      { name: "B2", x: 2, y: 1 },
    ]);
    // The rows of sides from the top, then the columns from the left.
    expect(drawing.lines).toEqual([
      ["A0", "A1", "A2"],
      ["B0", "B1", "B2"],
      ["A0", "B0"],
      ["A1", "B1"],
      ["A2", "B2"],
    ]);
    expect(outlines(drawing)).toEqual(["A0 A1 B1 B0", "A1 A2 B2 B1"]);
  });

  test("numbers its cells from the left and then from the top, as the pieces of any drawing", () => {
    const drawing = read(boot);
    expect(outlines(drawing)).toEqual(["A0 A1 B1 B0", "B0 B1 C1 C0", "B1 B2 C2 C1", "B2 B3 C3 C2"]);
    // No point and no side where no cell is: the top right of the sheet is bare.
    expect(drawing.byName.has("A2")).toBe(false);
    expect(drawing.lines).toEqual([
      ["A0", "A1"],
      ["B0", "B1", "B2", "B3"],
      ["C0", "C1", "C2", "C3"],
      ["A0", "B0", "C0"],
      ["A1", "B1", "C1"],
      ["B2", "C2"],
      ["B3", "C3"],
    ]);
  });

  test("breaks a line where no cell lies on either side of it", () => {
    // Two cells with a place left out between them: two parts side by side.
    const apart = read({ across: 3, down: 1, out: [[1, 0]] });
    expect(apart.lines).toEqual([
      ["A0", "A1"],
      ["A2", "A3"],
      ["B0", "B1"],
      ["B2", "B3"],
      ["A0", "B0"],
      ["A1", "B1"],
      ["A2", "B2"],
      ["A3", "B3"],
    ]);
    expect(apart.pieces).toHaveLength(2);
  });

  test("takes a place left out among cells for no piece, though the sides bound it", () => {
    const drawing = read(ring);
    expect(drawing.pieces).toHaveLength(8);
    expect(outlines(drawing)).not.toContain("B1 B2 C2 C1");
    // The stretch between a cell and the place left out has a piece on one side alone.
    const inner = drawing.stretches.find((s) => s.from === "B1" && s.to === "B2");
    expect(inner?.sides).toEqual([0, 4]);
    // The whole ring is no figure, and three cells round a corner are none.
    expect(outlineOf(drawing, [1, 2, 3, 4, 5, 6, 7, 8])).toBeUndefined();
    expect(figureOf(drawing, [1, 2, 4], "square")).toBeUndefined();
    expect(figureOf(drawing, [1], "square")).toEqual(["A0", "A1", "B1", "B0"]);
  });

  test("takes places left out together among cells for no piece", () => {
    // Four cells by three, the two in the middle left out: a ring of ten.
    const drawing = read({
      across: 4,
      down: 3,
      out: [
        [1, 1],
        [2, 1],
      ],
    });
    expect(drawing.pieces).toHaveLength(10);
  });

  test("joins cells that touch at a corner alone by the lines through it", () => {
    const drawing = read({
      across: 2,
      down: 2,
      out: [
        [1, 0],
        [0, 1],
      ],
    });
    expect(outlines(drawing)).toEqual(["A0 A1 B1 B0", "B1 B2 C2 C1"]);
    expect(drawing.lines).toContainEqual(["B0", "B1", "B2"]);
    expect(outlineOf(drawing, [1, 2])).toBeUndefined();
  });

  test("finds the big square of four cells, and none where a cell is missing", () => {
    // The task cells-tall-shape: two cells across and three down, the bottom right left out.
    const tall = read({ across: 2, down: 3, out: [[1, 2]] });
    expect(figureOf(tall, [1, 2, 4, 5], "square")).toEqual(["A0", "A2", "C2", "C0"]);
    expect(figureOf(tall, [2, 3, 5], "square")).toBeUndefined();
    expect(figureOf(tall, [1, 2], "square")).toBeUndefined();
  });

  test("refuses what the schema says, at its place", () => {
    expect(errorsOf([])).toEqual([{ path: "/paper", message: "an object" }]);
    expect(errorsOf({ across: 2 })).toEqual([
      { path: "/paper", message: 'the member "down" is missing' },
    ]);
    expect(errorsOf({ across: 0, down: maxSide + 1, cell: 1 })).toEqual([
      { path: "/paper/cell", message: "no member of this name is allowed here" },
      { path: "/paper/across", message: "a whole number from 1 to 12" },
      { path: "/paper/down", message: "a whole number from 1 to 12" },
    ]);
    expect(errorsOf({ across: 2, down: 2, out: "none" })).toEqual([
      { path: "/paper/out", message: `an array of 0 to ${maxOut} items` },
    ]);
    expect(
      errorsOf({
        across: 2,
        down: 2,
        out: [[0], [0, 0, 0], "a1", [0.5, 0], [0, -1], [1, 1], [1, 1]],
      }),
    ).toEqual([
      { path: "/paper/out/0", message: "an array of exactly 2 items" },
      { path: "/paper/out/1", message: "an array of exactly 2 items" },
      { path: "/paper/out/2", message: "an array of exactly 2 items" },
      { path: "/paper/out/3/0", message: "a whole number from 0 to 1" },
      { path: "/paper/out/4/1", message: "a whole number from 0 to 1" },
      { path: "/paper/out/6", message: "a place left out once" },
    ]);
  });

  test("refuses what the schema cannot say", () => {
    expect(
      errorsOf({
        across: 2,
        down: 1,
        out: [
          [2, 0],
          [0, 1],
        ],
      }),
    ).toEqual([
      { path: "/paper/out/0/0", message: "a whole number from 0 to 1" },
      { path: "/paper/out/1/1", message: "a whole number from 0 to 0" },
    ]);
    expect(
      errorsOf({
        across: 2,
        down: 1,
        out: [
          [0, 0],
          [1, 0],
        ],
      }),
    ).toEqual([{ path: "/paper/out", message: "a sheet with a cell: not every place left out" }]);
    expect(errorsOf({ across: 5, down: 5 })).toEqual([
      { path: "/paper", message: `a drawing of at most ${maxPieces} pieces` },
    ]);
    // The largest sheet with all but one row left out is a strip the drawing holds.
    const out = Array.from({ length: maxSide * (maxSide - 1) }, (_, i) => [
      i % maxSide,
      1 + Math.floor(i / maxSide),
    ]);
    expect(read({ across: maxSide, down: maxSide, out }).pieces).toHaveLength(maxSide);
  });
});
