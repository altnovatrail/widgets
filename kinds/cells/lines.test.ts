// The lines of a grid, by the kind as the registry assembles it: which line a third of a kind takes
// the place of, the counts against every rectangle counted one by one, a state from outside the
// kind, the parts, and the scenes the lines refuse. The lesson's scenes are in the vectors.
import { describe, expect, test } from "vitest";
import { cells } from "./index.ts";
import { linesChosen, rectangleOf } from "./lines.ts";
import { parts } from "./parts.ts";
import type { State } from "./sheet.ts";

const scene = (rows: number, cols: number, goal: object, more = {}, lines = {}) => ({
  sheet: { rows, cols, ...more },
  view: "flat",
  operations: { lines },
  goal: { lines_count: goal },
});

const read = (input: unknown) => {
  const r = cells.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errors = (input: unknown): readonly string[] => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors.map(({ path, message }) => `${path}: ${message}`);
};

const tapped = (...names: string[]): unknown => {
  const s = read(scene(3, 6, { of: "rectangles" }));
  let state = cells.start(s);
  for (const line of names) {
    const played = cells.play(s, state, { lines: { line } }, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  }
  return state.lines;
};

describe("a tap on a line", () => {
  test("chooses it in the grid's order and lets it go", () => {
    expect(tapped("h2", "v4", "v1")).toEqual(["v1", "v4", "h2"]);
    expect(tapped("h2", "v4", "v1", "v4")).toEqual(["v1", "h2"]);
  });
  test("of a third of a kind takes the place of the nearer, midway of the second", () => {
    expect(tapped("v0", "v1", "v2")).toEqual(["v0", "v2"]);
    expect(tapped("v2", "v6", "v1")).toEqual(["v1", "v6"]);
    expect(tapped("v0", "v6", "v3")).toEqual(["v0", "v3"]);
    expect(tapped("v0", "v1", "v2", "v3", "v4", "v5", "v6")).toEqual(["v0", "v6"]);
  });
});

describe("the counts of a grid", () => {
  /** Every rectangle of a grid, one by one. */
  const all = (rows: number, cols: number) => {
    const found: { left: number; right: number; top: number; bottom: number }[] = [];
    for (let left = 0; left < cols; left += 1)
      for (let right = left + 1; right <= cols; right += 1)
        for (let top = 0; top < rows; top += 1)
          for (let bottom = top + 1; bottom <= rows; bottom += 1)
            found.push({ left, right, top, bottom });
    return found;
  };
  const key = (rows: number, cols: number, goal: object, more = {}) => {
    const s = read(scene(rows, cols, goal, more));
    const asks = s.goal?.goal.asks?.(s.sheet, s.goal.options);
    return asks?.key === "value" ? asks.value : undefined;
  };
  test("are those of its rectangles counted one by one, of every size of grid", () => {
    for (let rows = 1; rows <= 6; rows += 1) {
      for (let cols = 2; cols <= 6; cols += 1) {
        const each = all(rows, cols);
        const squares = each.filter((r) => r.right - r.left === r.bottom - r.top);
        expect(key(rows, cols, { of: "rectangles" })).toBe(each.length);
        expect(key(rows, cols, { of: "squares" })).toBe(squares.length);
        for (let side = 1; side <= Math.min(rows, cols); side += 1) {
          const own = squares.filter((r) => r.right - r.left === side).length;
          expect(key(rows, cols, { of: "squares", side })).toBe(own);
        }
        const [row, col] = [rows - 1, Math.floor(cols / 2)];
        const holding = `${"ABCDEF"[row]}${col + 1}`;
        const marks = { marks: { [holding]: { color: "red" } } };
        const holds = ({ left, right, top, bottom }: (typeof each)[number]) =>
          left <= col && col < right && top <= row && row < bottom;
        expect(key(rows, cols, { of: "rectangles", holding }, marks)).toBe(
          each.filter(holds).length,
        );
        expect(key(rows, cols, { of: "squares", holding }, marks)).toBe(
          squares.filter(holds).length,
        );
        const without = { holding, without: true };
        expect(key(rows, cols, { of: "rectangles", ...without }, marks)).toBe(
          each.filter((found) => !holds(found)).length,
        );
        expect(key(rows, cols, { of: "squares", ...without }, marks)).toBe(
          squares.filter((found) => !holds(found)).length,
        );
      }
    }
  });
});

describe("a state from outside the kind", () => {
  const s = read(scene(2, 3, { of: "level" }));
  test.each([
    ["no list", { marks: {} }],
    ["a line the grid lacks", { marks: {}, lines: ["v4"] }],
    ["three of a kind", { marks: {}, lines: ["v0", "v1", "v2"] }],
    ["one twice", { marks: {}, lines: ["v0", "v0"] }],
  ])("chooses none with %s", (_name, state) => {
    expect(linesChosen(s.sheet, state as State)).toBeUndefined();
    expect(cells.meets(s, state as State)).toBe(false);
    expect(
      cells.play(s, state as State, { lines: { line: "v0" } }, { version: 0, seed: "0" }),
    ).toEqual({
      ok: false,
      reason: "not-lines",
    });
  });
  test("has no rectangle without four lines", () => {
    expect(rectangleOf(undefined)).toBeUndefined();
    expect(rectangleOf({ upright: [0, 1], level: [1] })).toBeUndefined();
    expect(cells.meets(s, { marks: {}, lines: ["h0", "h2"] })).toBe(true);
    expect(cells.meets(read(scene(2, 3, { of: "rectangles" })), { marks: {}, lines: ["h0"] })).toBe(
      false,
    );
  });
});

test("a rectangle that leaves the cell out meets a goal without it, and one round it does not", () => {
  const marks = { marks: { B3: { color: "yellow" } } };
  const goal = { of: "rectangles", holding: "B3", without: true };
  const s = read(scene(5, 4, goal, marks));
  const meets = (...lines: string[]) => cells.meets(s, { marks: {}, lines });
  expect(meets("v1", "v3", "h2", "h4")).toBe(true);
  expect(meets("v0", "v2", "h0", "h5")).toBe(true);
  expect(meets("v1", "v3", "h1", "h4")).toBe(false);
  expect(meets("v2", "v3", "h1", "h2")).toBe(false);
  expect(meets("v1", "v3", "h2")).toBe(false);
  const squares = read(scene(5, 4, { ...goal, of: "squares" }, marks));
  expect(cells.meets(squares, { marks: {}, lines: ["v0", "v2", "h0", "h5"] })).toBe(false);
  expect(cells.meets(squares, { marks: {}, lines: ["v0", "v2", "h0", "h2"] })).toBe(true);
});

describe("a scene of lines", () => {
  test("names its lines after its cells, and its tables", () => {
    const ids = parts(read(scene(1, 2, { of: "upright" }, {}, { table: true }))).map(
      ({ id }) => id,
    );
    expect(ids).toEqual([
      ...["A1", "A2", "v0", "v1", "v2", "h0", "h1"],
      ...["pairs-upright", "pairs-level"],
    ]);
  });
  test("is refused beside a task's options, which the panel would not lay", () => {
    const options = ["a", "b"].map((id) => ({ id, operations: { cut: { sides: ["v1:A"] } } }));
    for (const operations of [{ lines: {} }, { factors: { number: 12 } }]) {
      const said = errors({ sheet: { rows: 1, cols: 2 }, view: "flat", operations, options });
      expect(said).toHaveLength(1);
      expect(said[0]).toMatch(/beside a task's options/);
    }
  });
  test("is refused off its size, with a wall, and with a goal that counts what it cannot", () => {
    expect(errors(scene(2, 7, { of: "squares" }))[0]).toMatch(/2 to 6 columns/);
    expect(errors(scene(2, 2, { of: "squares" }, { walls: [["A1", "A2"]] }))).toHaveLength(1);
    expect(errors(scene(2, 2, { of: "squares", side: 3 }))[0]).toMatch(/side/);
    expect(errors(scene(2, 2, { of: "rectangles", side: 1 }))[0]).toMatch(/only squares/);
    expect(errors(scene(2, 2, { of: "rectangles", holding: "A1" }))[0]).toMatch(/paints/);
    expect(errors(scene(2, 2, { of: "lines" }))[0]).toMatch(/one of upright/);
    const marks = { marks: { B2: { color: "red" } } };
    const left = (more: object) => scene(3, 3, { of: "squares", without: true, ...more }, marks);
    expect(errors(left({ holding: "B2", without: false }))[0]).toMatch(/true, or left out/);
    expect(errors(left({ holding: "B2", side: 2 }))[0]).toMatch(/always holds the cell/);
    expect(errors(left({}))).toEqual([
      "/goal/lines_count/without: a cell left out, which holding names",
    ]);
    expect(errors(left({ holding: "A1" }))).toHaveLength(1);
    const none = { sheet: { rows: 1, cols: 2 }, operations: { paint: { color: "red" } } };
    expect(errors({ ...none, goal: { lines_count: { of: "upright" } } })[0]).toMatch(
      /no operation/,
    );
  });
});
