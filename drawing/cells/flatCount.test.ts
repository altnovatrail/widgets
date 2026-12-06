// The numbers of a count from an end on the flat panel: which cell carries which number, empty
// cells and holes passed over, and each number's pill inside its cell's top right corner.
import { describe, expect, test } from "vitest";
import { flat, PANEL, stateAfter, within } from "./flat.fixture.ts";
import { FLAT_SIZES, flatLayout } from "./flat.ts";
import { COUNT_INSET, countedAt, countFigures, countPill } from "./flatCount.ts";

describe("the count from an end", () => {
  const fork = flat("positions-fork");

  test("numbers no cell before an end is chosen", () => {
    expect(countedAt(fork.sheet, stateAfter(fork)).size).toBe(0);
  });

  test("numbers the tower from the kite down, and from the nesting doll up", () => {
    const top = stateAfter(fork, { count_from: { end: "top" } });
    expect([...countedAt(fork.sheet, top)]).toEqual([
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
    ]);
    const bottom = stateAfter(fork, { count_from: { end: "bottom" } });
    expect(countedAt(fork.sheet, bottom).get(4)).toBe(1);
    expect(countedAt(fork.sheet, bottom).get(3)).toBe(2);
  });

  test("passes over an empty cell and a hole", () => {
    const row = flat("count-from-cases");
    const counted = countedAt(row.sheet, stateAfter(row, { count_from: { end: "right" } }));
    expect([...counted]).toEqual([
      [4, 1],
      [3, 2],
      [0, 3],
    ]);
  });
});

describe("a count's numbers", () => {
  const fork = flat("positions-fork");

  test.each([
    ["a phone's panel", PANEL],
    ["the test host's width", 640],
  ])("lie on pills inside their cells' top right corners at %s", (_, width) => {
    const l = flatLayout(fork, width);
    const size = FLAT_SIZES[l.device].number;
    const counted = countedAt(fork.sheet, stateAfter(fork, { count_from: { end: "bottom" } }));
    const figures = countFigures(counted, l.cells, size);
    expect(figures).toHaveLength(10);
    const [pill, number] = figures;
    const cell = l.cells[4];
    if (pill?.el !== "rect" || number?.el !== "text" || cell === undefined) {
      throw new Error("a pill and its number");
    }
    expect(pill.look).toBe("count-pill");
    expect(within(pill, cell)).toBe(true);
    expect(pill.x + pill.width).toBe(cell.x + cell.width - COUNT_INSET);
    expect(pill.y).toBe(cell.y + COUNT_INSET);
    expect(pill.rx).toBe(pill.height / 2);
    expect(number).toMatchObject({ look: "count-number", text: "1", size });
    expect(number.x).toBe(pill.x + pill.width / 2);
    expect(number.y).toBe(pill.y + pill.height / 2);
  });

  test("take a pill as wide as their digits, never narrower than high", () => {
    const cell = { x: 0, y: 0, width: 40, height: 40 };
    const one = countPill(cell, 7, 11);
    const two = countPill(cell, 26, 11);
    expect(one.width).toBe(one.height);
    expect(two.width).toBeGreaterThan(one.width);
    expect(two.height).toBe(one.height);
  });

  test("keep their pills within a cell narrower than its digits", () => {
    const narrow = { x: 32, y: 0, width: 16, height: 16 };
    expect(countPill(narrow, 12, 11)).toMatchObject({ x: 32, width: 16 });
    expect(countPill(narrow, 7, 11)).toMatchObject({ x: 32, width: 14 });
  });

  test("are none for a cell the panel does not lay", () => {
    expect(countFigures(new Map([[9, 1]]), [], 11)).toEqual([]);
  });
});
