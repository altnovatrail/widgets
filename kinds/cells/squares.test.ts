// The fewest squares a sheet falls into: the way found covers the sheet and none takes fewer, by the
// known counts of small sheets, and a sketch meets the goal by its squares alone.
import { describe, expect, test } from "vitest";
import { cells } from "./index.ts";
import { fewestSquares, maxSquaresSide } from "./squares.ts";

const read = (rows: number, cols: number) => {
  const r = cells.read({
    sheet: { rows, cols },
    view: "flat",
    operations: { cut: { sketch: true } },
    goal: { squares_fewest: {} },
  });
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

describe("the fewest squares", () => {
  test("cover the sheet, each cell once, on every size", () => {
    for (let rows = 1; rows <= maxSquaresSide; rows += 1) {
      for (let cols = 1; cols <= maxSquaresSide; cols += 1) {
        const covered = new Set<number>();
        const way = fewestSquares(rows, cols);
        for (const { row, col, side } of way) {
          expect(Math.max(row + side - rows, col + side - cols)).toBeLessThanOrEqual(0);
          for (let i = 0; i < side * side; i += 1) {
            covered.add((row + Math.floor(i / side)) * cols + col + (i % side));
          }
        }
        expect(covered.size).toBe(rows * cols);
        expect(way.reduce((sum, { side }) => sum + side * side, 0)).toBe(rows * cols);
        expect(fewestSquares(cols, rows)).toHaveLength(way.length);
      }
    }
  });
  test.each([
    [4, 7, 5],
    [3, 8, 5],
    [5, 7, 5],
    [6, 7, 5],
    [5, 6, 5],
    [6, 6, 1],
    [1, 9, 9],
    [9, 10, 6],
  ])("of %i by %i are %i", (rows, cols, count) => {
    expect(fewestSquares(rows, cols)).toHaveLength(count);
  });
});

describe("a sketch", () => {
  const met = (rows: number, cols: number, cut: unknown) =>
    cells.meets(read(rows, cols), { marks: {}, cut } as never);
  test("meets it by squares alone, as few as there can be, none cut within", () => {
    expect(met(2, 3, ["v2:A", "v2:B", "h1:3"])).toBe(true);
    expect(met(2, 3, ["v2:A", "v2:B"])).toBe(false);
    expect(met(2, 3, ["v1:A", "v2:A", "v2:B", "h1:3"])).toBe(false);
    expect(met(2, 2, ["v1:A", "v1:B", "h1:1", "h1:2"])).toBe(false);
    expect(met(2, 2, [])).toBe(true);
    expect(met(2, 2, "none")).toBe(false);
  });
  test("is refused past the size", () => {
    const r = cells.read({
      sheet: { rows: 11, cols: 2 },
      operations: { cut: { sketch: true } },
      goal: { squares_fewest: {} },
    });
    expect(r.ok).toBe(false);
  });
});

describe("a scene of the fewest squares", () => {
  const errors = (cut: object) => {
    const r = cells.read({
      sheet: { rows: 5, cols: 7 },
      view: "flat",
      operations: { cut },
      goal: { squares_fewest: {} },
    });
    return r.ok ? [] : r.errors.map(({ message }) => message);
  };
  test("takes a sketch along one side with none cut at the start alone", () => {
    expect(errors({ sketch: true, along: "side" })).toEqual([]);
    for (const more of [{ along: "line" }, { along: "part" }, { sides: ["v1:A"] }]) {
      expect(errors({ sketch: true, ...more })[0]).toMatch(/out of reach/);
    }
    expect(errors({})[0]).toMatch(/no cut that is a sketch/);
    expect(errors({ along: "across" })).toHaveLength(1);
  });
});
