// The measurement of the canvas's frames, but for the browser it drives: the sheets it opens, how
// a motion's frames are summed up and combined over rounds, and the table printed.
import { describe, expect, test } from "vitest";
import { cells } from "../kinds/cells/index.ts";
import type { Move, Scene } from "../kinds/cells/kind.ts";
import type { State } from "../kinds/cells/sheet.ts";
import {
  combine,
  coveredSheet,
  foldSheet,
  frames,
  leastCell,
  median,
  middleLine,
  quantile,
  type Row,
  SHEETS,
  table,
} from "./frame-stats.ts";

// The state a move leads to, by the kind's rules.
function playOn(scene: Scene, state: State, move: Move): State {
  const played = cells.play(scene, state, move, { version: 0, seed: "0" });
  if (!played.ok) throw new Error(played.reason);
  return played.state;
}

describe("the sheets measured", () => {
  test("run from the prototype's 4 × 4 to the largest sheet, and the largest again with every cell numbered and every cell covered", () => {
    expect(SHEETS.map((s) => s.side)).toEqual([4, 6, 8, 9, 12, 16, 20, 26, 26, 26]);
    expect(SHEETS.at(-2)?.name).toBe("fold, 26 × 26, a number in every cell");
    expect(SHEETS.at(-1)?.name).toBe("fold, 26 × 26, a domino on every two cells");
    expect(SHEETS[0]?.name).toBe("fold, 4 × 4");
  });

  test("are scenes the kind takes, A1 red, the numbered one with a number in each cell, the covered one resumed at a state the rules reach", () => {
    for (const sheet of SHEETS) {
      expect(cells.read(sheet.scene).ok).toBe(true);
    }
    const covered = coveredSheet(4);
    const read = cells.read(covered.scene);
    if (!read.ok) throw new Error(JSON.stringify(read.errors));
    const resumed = covered.resume?.state as { polyomino: string[][] };
    expect(resumed.polyomino).toHaveLength(8);
    let state = cells.start(read.scene);
    for (const figure of resumed.polyomino) {
      state = playOn(read.scene, state, { polyomino: { lay: { cells: figure } } });
    }
    expect(state).toEqual(resumed);
    expect(() => coveredSheet(5)).toThrow(RangeError);
    const marks = (foldSheet(3, true).scene as { sheet: { marks: Record<string, unknown> } }).sheet
      .marks;
    expect(Object.keys(marks)).toHaveLength(9);
    expect(marks.A1).toEqual({ color: "red", number: 1 });
    expect(marks.C3).toEqual({ number: 9 });
  });

  test("fold along the middle line across the columns", () => {
    expect(middleLine(4)).toBe("v2");
    expect(middleLine(9)).toBe("v4");
    expect(middleLine(26)).toBe("v13");
  });
});

test("a cell is laid larger from above than on the table, smaller on a larger sheet, the largest's under a finger's size", () => {
  // The table's far row and the canvas's width: a sheet of 4 × 4 on a canvas of 640 by 400.
  expect(leastCell(4, "table", 640)).toBeCloseTo(39.1, 1);
  for (const side of [4, 9, 26]) {
    expect(leastCell(side, "above", 390)).toBeGreaterThan(leastCell(side, "table", 390));
  }
  expect(leastCell(26, "above", 390)).toBeLessThan(leastCell(9, "above", 390));
  expect(leastCell(26, "above", 390)).toBeLessThan(24);
});

test("from above at a phone's width a cell reaches a finger's 24 CSS px on a sheet whose longer side is 6 or less, and on none of 7", () => {
  // A narrower sheet of the same longer side is laid no smaller than its square.
  const least = (long: number) =>
    Math.min(
      ...Array.from({ length: long }, (_, n) => [
        leastCell(long, "above", 390, n + 1),
        leastCell(n + 1, "above", 390, long),
      ]).flat(),
    );
  for (const long of [5, 6, 7]) expect(least(long)).toBeCloseTo(leastCell(long, "above", 390), 6);
  expect(least(6)).toBeGreaterThanOrEqual(24);
  expect(least(7)).toBeLessThan(24);
  // On the table, where the eye first stands over such a sheet, not even 4 × 4 reaches it.
  expect(leastCell(4, "table", 390)).toBeLessThan(24);
});

describe("a motion's frames", () => {
  test("take the nearest value under a share, and nothing of none", () => {
    expect(quantile([5, 1, 3, 2, 4], 0.5)).toBe(3);
    expect(quantile([5, 1, 3, 2, 4], 0.9)).toBe(5);
    expect(median([2, 1])).toBe(2);
    expect(median([])).toBeNaN();
  });

  test("give the median work, its 90th percentile and the median time between frames", () => {
    expect(
      frames([
        [0, 4],
        [16, 6],
        [32, 5],
        [64, 20],
      ]),
    ).toEqual({ work: 6, work90: 20, interval: 16, count: 4 });
    expect(frames([]).interval).toBeNaN();
  });

  test("are combined over rounds by the median of each figure", () => {
    const row = (k: number): Row => ({
      sheet: "fold, 4 × 4",
      view: "table",
      cell: 10,
      rest: k,
      fold: { work: k, work90: 2 * k, interval: 16 * k, count: 10 * k },
      camera: { work: k + 1, work90: k + 2, interval: k + 3, count: k },
    });
    expect(combine([row(1), row(3), row(2)])).toEqual(row(2));
  });
});

test("the table has a row for each sheet from each place", () => {
  const row: Row = {
    sheet: "fold, 4 × 4",
    view: "above",
    cell: 6.25,
    rest: 1.25,
    fold: { work: 3, work90: 4.5, interval: 20, count: 60 },
    camera: { work: 2, work90: 3, interval: 0, count: 0 },
  };
  const lines = table([row]).split("\n");
  expect(lines).toHaveLength(3);
  expect(lines[0]).toMatch(
    /^\| Sheet \| Place \| The least side of a cell, CSS px \| A frame at rest, ms \|/,
  );
  expect(lines[2]).toBe(
    "| fold, 4 × 4 | above | 6.3 | 1.3 | 3.0 / 4.5 | 20.0 | 50 | 2.0 / 3.0 | 0.0 |",
  );
  expect(lines[2]?.split("|")).toHaveLength(lines[0]?.split("|").length as number);
});
