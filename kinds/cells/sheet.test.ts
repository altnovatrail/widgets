import { describe, expect, test } from "vitest";
import type { SceneError } from "../../cores/kind.ts";
import {
  cellAt,
  cellName,
  isOpen,
  marksJson,
  marksOf,
  readCell,
  readMark,
  readSheet,
  type Sheet,
} from "./sheet.ts";

function sheet(input: unknown): Sheet {
  const errors: SceneError[] = [];
  const read = readSheet(input, "/sheet", errors);
  if (read === undefined) {
    throw new Error(JSON.stringify(errors));
  }
  return read;
}

function errorsOf(input: unknown): SceneError[] {
  const errors: SceneError[] = [];
  expect(readSheet(input, "/sheet", errors)).toBeUndefined();
  return errors;
}

describe("cell names", () => {
  const s = sheet({ rows: 3, cols: 12 });

  test("name a cell by its row's letter from the top and its column's number from the left", () => {
    expect(cellName(s, 0)).toBe("A1");
    expect(cellName(s, 14)).toBe("B3");
    expect(cellName(s, 35)).toBe("C12");
    expect(cellAt(s, "B3")).toBe(14);
    expect(cellAt(s, "C12")).toBe(35);
  });

  test("give no cell for a name off the sheet or malformed", () => {
    for (const name of ["D1", "A13", "a1", "A0", "A27", "A01", "AA1", ""]) {
      expect(cellAt(s, name)).toBeUndefined();
    }
  });

  test("reach the last row and column a sheet may have", () => {
    const big = sheet({ rows: 26, cols: 26 });
    expect(cellName(big, 26 * 26 - 1)).toBe("Z26");
    expect(cellAt(big, "Z26")).toBe(26 * 26 - 1);
  });

  test("are read with the reason a name is refused", () => {
    const errors: SceneError[] = [];
    expect(readCell(s, "D1", "/c", errors)).toBeUndefined();
    expect(readCell(s, 7, "/d", errors)).toBeUndefined();
    expect(errors).toEqual([
      { path: "/c", message: "no cell D1 on a sheet of 3 × 12" },
      { path: "/d", message: "a cell's name, as A1" },
    ]);
  });
});

describe("readSheet", () => {
  test("reads a sheet with its holes, walls and marks", () => {
    const s = sheet({
      rows: 2,
      cols: 3,
      holes: ["B2"],
      walls: [["A1", "A2"]],
      marks: { A1: { color: "red" }, B3: { number: -4, color: "blue" } },
    });
    expect(s.rows).toBe(2);
    expect([...s.holes]).toEqual([4]);
    expect(s.marks.get(0)).toEqual({ color: "red" });
    expect(s.marks.get(5)).toEqual({ number: -4, color: "blue" });
  });

  test("reads a sheet of one cell", () => {
    expect(sheet({ rows: 1, cols: 1 }).holes.size).toBe(0);
  });

  test("refuses a size out of bounds and a member it does not know", () => {
    expect(errorsOf({ rows: 0, cols: 27, folds: 1 })).toEqual([
      { path: "/sheet/folds", message: "no member of this name is allowed here" },
      { path: "/sheet/rows", message: "a whole number from 1 to 26" },
      { path: "/sheet/cols", message: "a whole number from 1 to 26" },
    ]);
    expect(errorsOf({ rows: 1, cols: 1, folds: 1 })).toEqual([
      { path: "/sheet/folds", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ rows: 0, cols: 27 })).toEqual([
      { path: "/sheet/rows", message: "a whole number from 1 to 26" },
      { path: "/sheet/cols", message: "a whole number from 1 to 26" },
    ]);
  });

  test("refuses a hole off the sheet, named twice, or every cell a hole", () => {
    expect(errorsOf({ rows: 1, cols: 2, holes: ["A3", "A1", "A1", "A2"] })).toEqual([
      { path: "/sheet/holes/0", message: "no cell A3 on a sheet of 1 × 2" },
      { path: "/sheet/holes/2", message: "a hole named twice" },
      { path: "/sheet/holes", message: "every cell a hole: the sheet would have none" },
    ]);
  });

  test("refuses a wall between cells apart, beside a hole, named twice, or not a pair", () => {
    expect(
      errorsOf({
        rows: 2,
        cols: 2,
        holes: ["B2"],
        walls: [["A1", "B2"], ["A2", "B2"], ["A1", "A2"], ["A2", "A1"], ["A1"], ["A1", "C1"]],
      }),
    ).toEqual([
      { path: "/sheet/walls/0", message: "a wall stands between two cells that share a side" },
      { path: "/sheet/walls/1", message: "a wall beside a hole: nothing crosses a hole anyway" },
      { path: "/sheet/walls/3", message: "a wall named twice" },
      { path: "/sheet/walls/4", message: "an array of exactly 2 items" },
      { path: "/sheet/walls/5/1", message: "no cell C1 on a sheet of 2 × 2" },
    ]);
  });

  test("refuses a mark on a hole, off the sheet, empty or malformed", () => {
    expect(
      errorsOf({
        rows: 1,
        cols: 2,
        holes: ["A2"],
        marks: { A2: { color: "red" }, A3: { color: "red" }, A1: {} },
      }),
    ).toEqual([
      { path: "/sheet/marks/A2", message: "a mark on a hole" },
      { path: "/sheet/marks/A3", message: "no cell A3 on a sheet of 1 × 2" },
      { path: "/sheet/marks/A1", message: "a colour, a number, or both" },
    ]);
  });

  test("refuses holes, walls and marks of the wrong form", () => {
    expect(errorsOf({ rows: 1, cols: 2, holes: "A1", walls: {}, marks: [] })).toEqual([
      { path: "/sheet/holes", message: "an array of at least 0 items" },
      { path: "/sheet/walls", message: "an array of at least 0 items" },
      { path: "/sheet/marks", message: "an object" },
    ]);
  });
});

describe("readMark", () => {
  test("refuses a mark that is no object", () => {
    const errors: SceneError[] = [];
    expect(readMark("red", "/m", errors)).toBeUndefined();
    expect(errors).toEqual([{ path: "/m", message: "an object" }]);
  });

  test("refuses a mark with a member too many, though its colour is right", () => {
    const errors: SceneError[] = [];
    expect(readMark({ color: "red", size: 1 }, "/m", errors)).toBeUndefined();
    expect(errors).toEqual([
      { path: "/m/size", message: "no member of this name is allowed here" },
    ]);
  });

  test("refuses a colour not in the list and a number that is not a safe integer", () => {
    const errors: SceneError[] = [];
    expect(readMark({ color: "pink", number: 2 ** 53 }, "/m", errors)).toBeUndefined();
    expect(errors).toEqual([
      { path: "/m/color", message: "one of red, blue, green, yellow" },
      {
        path: "/m/number",
        message: `a whole number from ${Number.MIN_SAFE_INTEGER} to ${Number.MAX_SAFE_INTEGER}`,
      },
    ]);
  });
});

describe("isOpen", () => {
  const s = sheet({ rows: 2, cols: 3, holes: ["B3"], walls: [["A1", "A2"]] });

  test("opens a step between cells side by side", () => {
    expect(isOpen(s, cellAt(s, "A2") as number, cellAt(s, "A3") as number)).toBe(true);
    expect(isOpen(s, cellAt(s, "A1") as number, cellAt(s, "B1") as number)).toBe(true);
  });

  test("closes it across a wall, into a hole, diagonally, and across a row's end", () => {
    const at = (name: string) => cellAt(s, name) as number;
    expect(isOpen(s, at("A1"), at("A2"))).toBe(false);
    expect(isOpen(s, at("A3"), at("B3"))).toBe(false);
    expect(isOpen(s, at("A1"), at("B2"))).toBe(false);
    expect(isOpen(s, at("A3"), at("B1"))).toBe(false);
  });
});

describe("marks in a state", () => {
  const s = sheet({ rows: 2, cols: 2, marks: { B2: { number: 5 }, A1: { color: "green" } } });

  test("are a member for each marked cell, by its name", () => {
    expect(marksJson(s, s.marks)).toEqual({ A1: { color: "green" }, B2: { number: 5 } });
  });

  test("are read back without a mark on a hole, which no rule may count", () => {
    const holed = sheet({ rows: 1, cols: 2, holes: ["A2"] });
    expect([...marksOf(holed, { marks: { A1: { number: 1 }, A2: { color: "red" } } })]).toEqual([
      [0, { number: 1 }],
    ]);
  });

  test("are read back from a state, leaving out what is no cell or no mark", () => {
    const marks = marksOf(s, {
      marks: { A1: { color: "green" }, C1: { color: "red" }, A2: { size: 1 }, B2: { number: 5 } },
    });
    expect([...marks.entries()]).toEqual([
      [0, { color: "green" }],
      [3, { number: 5 }],
    ]);
    expect(marksOf(s, { marks: [] }).size).toBe(0);
    expect(marksOf(s, {}).size).toBe(0);
  });

  test("are read once for the marks of a state and its sheet, and shared", () => {
    const json = { A1: { color: "green" }, B2: { number: 5, color: "red" } };
    const first = marksOf(s, { marks: json });
    expect(marksOf(s, { marks: json, other: 1 })).toBe(first);
    expect(first.get(0)).toBe(json.A1);
    const other = sheet({ rows: 2, cols: 2, holes: ["A1"] });
    expect([...marksOf(other, { marks: json }).keys()]).toEqual([3]);
  });

  test("leave out a mark with a member too many, none, or a value off its form", () => {
    const marks = marksOf(s, {
      marks: {
        A1: { color: "green", size: 1 },
        A2: {},
        B1: { number: 0.5 },
        B2: { color: "pink" },
      },
    });
    expect(marks.size).toBe(0);
  });
});
