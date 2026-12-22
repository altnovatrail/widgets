// Where the panel of balance lays rows of shapes and numbers: which scenes are rows, the rows as the
// task writes them with the "?" last, the brief's sizes on a phone's sheet and an iPad, the signs
// as bars, the beam with its pivot under the "=" level or tipped, a row too wide shrunk to the
// sheet, the row of options as pills under a hairline, the parts' IDs and labels, the look of every figure,
// and on every scene vector of rows every item apart within its row and clear of its beam.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import type { Scene } from "../../kinds/balance/kind.ts";
import { isRows, rowItemsOf, writtenRows } from "../../kinds/balance/parts.ts";
import { overlap } from "../boxes.fixture.ts";
import type { Box } from "../frame.ts";
import { layout } from "./layout.ts";
import { beamEnds, beamFigure, type LaidRows, layRows, ROW_SIZES, rowParts } from "./rows.ts";

/** The sheet of the brief's phone of 390 CSS px, beside the tool bar. */
const SHEET = 306;

const folder = new URL("../../kinds/balance/vectors/", import.meta.url);
const vector = (name: string) =>
  JSON.parse(readFileSync(new URL(`${name}.json`, folder), "utf8")) as { scene: unknown };
const read = (input: unknown): Scene => {
  const r = balance.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const key = read(vector("shape-sums-lesson-key").scene);
const fork = read(vector("shape-sums-lesson-fork").scene);

// The topic's longest row, ten items, six of them shapes and numbers: three triangles and 2 against
// a triangle and 12.
const longest = read({
  things: { t: { shape: "triangle", color: "blue" } },
  balances: [
    {
      left: [{ thing: "t", count: 3 }, { number: 2 }],
      right: [{ thing: "t" }, { number: 12 }],
      tilt: "level",
    },
  ],
  moves: ["off", "swap", "share"],
  goal: { weight: [{ thing: "t" }] },
});

const rowsOf = (scene: Scene, width: number): LaidRows => {
  const rows = layout(scene, width, "en").rows;
  if (rows === null) throw new Error("no rows");
  return rows;
};
const right = (b: Box) => b.x + b.width;

describe("which scenes are rows", () => {
  test("those that lay a number on a pan or the row of options; balances of things alone stay balances", () => {
    expect(isRows(key)).toBe(true);
    expect(isRows(longest)).toBe(true);
    const things = read({
      things: { a: { bead: "red" }, b: { bead: "blue" } },
      balances: [{ left: [{ thing: "a" }], right: [{ thing: "b", count: 2 }], tilt: "level" }],
      moves: ["off"],
    });
    expect(isRows(things)).toBe(false);
  });
});

describe("the rows as the task writes them", () => {
  test('are each balance\'s items, each copy one, then the "?" of the goal', () => {
    const rows = writtenRows(key);
    expect(rows.map((r) => [r.n, r.asked])).toEqual([
      [1, false],
      [2, false],
      [3, true],
    ]);
    expect(rowItemsOf(key).map((it) => [it.id, it.token])).toEqual([
      ["row-1-left-1", { thing: "circle" }],
      ["row-1-left-2", { thing: "star" }],
      ["row-1-right-1", { number: 11 }],
      ["row-2-left-1", { thing: "circle" }],
      ["row-2-left-2", { thing: "circle" }],
      ["row-2-right-1", { number: 8 }],
      ["row-3-left-1", { thing: "star" }],
      ["row-3-right-1", { asked: true }],
    ]);
  });

  test('lay a number beside the things asked on the "?", and no "?" with no goal', () => {
    const plus = read(vector("shape-sums-star-plus-five").scene);
    const asked = writtenRows(plus).at(-1);
    expect(asked?.left.map((it) => it.token)).toEqual([{ thing: "star" }, { number: 5 }]);
    const cases = read(vector("balance-box-cases").scene);
    expect(writtenRows(cases).every((r) => !r.asked)).toBe(true);
  });
});

describe("the rows on a phone's sheet", () => {
  test("lay a shape and a number 28, a sign 14, a row 44 high, numbered at the left", () => {
    const l = layout(key, SHEET, "en");
    expect(l.device).toBe("phone");
    const rows = rowsOf(key, SHEET);
    const [one, two, three] = rows.rows;
    const items = one?.items ?? [];
    expect(items.map((it) => it.box.width)).toEqual([28, 28, 28]);
    expect(items.map((it) => it.box.height)).toEqual([28, 28, 28]);
    // circle + star = 11: a sign's room of 14 between each two items.
    expect((items[1]?.box.x ?? 0) - right(items[0]?.box as Box)).toBe(14);
    expect(one?.eq.box).toEqual({
      x: right(items[1]?.box as Box),
      y: one?.box.y,
      width: 14,
      height: 28,
    });
    expect(one?.box.height).toBe(44);
    expect((two?.box.y ?? 0) - (one?.box.y ?? 0)).toBe(44 + 8);
    // The rows start at one line, after the column of their numbers.
    expect(new Set(rows.rows.map((r) => r.items[0]?.box.x)).size).toBe(1);
    expect((one?.items[0]?.box.x ?? 0) - (one?.box.x ?? 0)).toBe(18);
    expect(three?.asked).toBe(true);
    const labels = l.figures.filter((f) => f.look === "row-label");
    expect(labels.map((f) => (f.el === "text" ? f.text : ""))).toEqual(["1", "2", "3"]);
  });

  test("hold the topic's longest row, six shapes and numbers and five signs, in 238 within the sheet", () => {
    const row = rowsOf(longest, SHEET).rows[0];
    const items = row?.items ?? [];
    expect(items).toHaveLength(6);
    expect(right(items.at(-1)?.box as Box) - (items[0]?.box.x ?? 0)).toBe(6 * 28 + 5 * 14);
    expect(right(row?.box as Box)).toBeLessThanOrEqual(SHEET);
    expect(rowsOf(longest, SHEET).scale).toBe(1);
  });

  test('draw a "+" between two items of a side and an "=" between the sides, as bars', () => {
    const signs = rowsOf(longest, SHEET).figures.filter((f) => f.look === "row-sign");
    // Three "+" on the left of row 1, one on its right, each two bars, and an "=" of two bars on
    // row 1 and on the "?".
    expect(signs).toHaveLength(2 * 4 + 2 + 2);
    expect(signs.every((f) => f.el === "path")).toBe(true);
  });

  test("lay the row of options of six as pills of 40 by 36 with gaps of 6, 270 wide, centred under a hairline", () => {
    const rows = rowsOf(key, SHEET);
    expect(rows.numbers.map((n) => n.id)).toEqual([
      "number-3",
      "number-4",
      "number-7",
      "number-8",
      "number-11",
      "number-15",
    ]);
    const boxes = rows.numbers.map((n) => n.box);
    expect(boxes.every((b) => b.width === 40 && b.height === 36)).toBe(true);
    expect((boxes[1]?.x ?? 0) - right(boxes[0] as Box)).toBe(6);
    const [first, last] = [boxes[0] as Box, boxes.at(-1) as Box];
    expect(right(last) - first.x).toBe(270);
    expect(first.x).toBeCloseTo(SHEET - right(last));
    const hair = rows.figures.find((f) => f.look === "hair");
    const bottom = Math.max(...rows.rows.map((r) => r.box.y + r.box.height));
    expect(hair?.el === "rect" && hair.y).toBeGreaterThan(bottom);
    expect(hair?.el === "rect" && hair.y).toBeLessThan(first.y);
    expect(rows.height).toBe(first.y + first.height + 8);
  });

  test("wrap a box wider than the sheet into lines", () => {
    const narrow = layRows(key, 120, "phone");
    const ys = [...new Set(narrow.numbers.map((n) => n.box.y))];
    expect(ys.length).toBeGreaterThan(1);
    expect(ys[1] ?? 0).toBe((ys[0] ?? 0) + 36 + 6);
  });

  test("lay no box and no hairline for rows of moves", () => {
    const rows = rowsOf(longest, SHEET);
    expect(rows.numbers).toEqual([]);
    expect(rows.figures.some((f) => f.look === "hair")).toBe(false);
  });

  test("shrink a row too wide for the sheet, items and signs alike", () => {
    const wide = read({
      things: { s: { shape: "square", color: "green" }, c: { shape: "circle", color: "red" } },
      balances: [
        {
          left: [{ thing: "s", count: 4 }, { thing: "c", count: 4 }, { number: 3 }],
          right: [{ thing: "s", count: 3 }, { thing: "c", count: 3 }, { number: 9 }, { number: 4 }],
          tilt: "level",
        },
        { left: [{ thing: "s" }], right: [{ number: 5 }], tilt: "level" },
      ],
      moves: ["off", "swap", "share"],
      goal: { weight: [{ thing: "c" }] },
    });
    const rows = rowsOf(wide, SHEET);
    expect(rows.scale).toBeLessThan(1);
    const row = rows.rows[0];
    expect(right(row?.items.at(-1)?.box as Box)).toBeLessThanOrEqual(SHEET + 0.01);
    expect(row?.items[0]?.box.width).toBeCloseTo(28 * rows.scale);
  });

  test("keep an item a target's 24 and lay a row still too wide in lines, its beam under the last", () => {
    const wide = read({
      things: { c: { shape: "circle", color: "red" } },
      balances: [
        { left: [{ thing: "c", count: 9 }, { number: 3 }], right: [{ number: 30 }], tilt: "level" },
        { left: [{ thing: "c" }], right: [{ number: 3 }], tilt: "level" },
      ],
      box: [3, 4, 5],
      goal: { values: [{ thing: "c" }] },
    });
    const rows = rowsOf(wide, SHEET);
    const [row, next] = rows.rows;
    if (row === undefined || next === undefined) throw new Error("no rows");
    expect(rows.scale).toBeCloseTo(24 / 28);
    expect(row.items.every((it) => it.box.width >= 24 - 0.01)).toBe(true);
    expect(row.items.every((it) => it.box.x >= 0 && right(it.box) <= SHEET + 0.01)).toBe(true);
    const lines = [...new Set(row.items.map((it) => it.box.y))];
    expect(lines.length).toBeGreaterThan(1);
    for (const [i, a] of row.items.entries())
      for (const b of row.items.slice(i + 1)) expect(overlap(a.box, b.box)).toBe(false);
    const last = Math.max(...lines) + 24;
    expect(row.beam.y).toBeGreaterThan(last);
    expect(row.beam.pivot).toBeCloseTo((row.beam.x0 + row.beam.x1) / 2);
    expect(row.box.y + row.box.height).toBeGreaterThan(row.beam.y + rows.sizes.tip);
    expect(overlap(row.box, next.box)).toBe(false);
    expect(next.box.y).toBeGreaterThanOrEqual(row.box.y + row.box.height);
    const signs = rows.figures.filter((f) => f.look === "row-sign");
    expect(signs).toHaveLength(rows.rows.reduce((n, r) => n + 2 * (r.items.length - 1), 0));
    expect(Math.min(...rows.numbers.map((n) => n.box.y))).toBeGreaterThan(next.box.y);
  });
});

describe("the word beside a row that does not fit", () => {
  const guess = read(vector("shape-sums-2-fork").scene);

  test("has its room at the rows' right within the panel, on every width, where a number is supposed", () => {
    for (const width of [298, SHEET, 630, 640]) {
      const { rows, sizes } = rowsOf(guess, width);
      const word = 7 * sizes.note.size;
      for (const row of rows) {
        expect(row.note.x).toBe(right(row.items.at(-1)?.box as Box) + sizes.note.gap);
        expect(row.note.x + word, `${width} ${row.id}`).toBeLessThanOrEqual(width);
        expect(row.box.x).toBeGreaterThanOrEqual(0);
      }
    }
  });

  test("moves no rows off the middle where the room is there, nor any where no number is supposed", () => {
    const middle = (scene: Scene, width: number) => {
      const boxes = rowsOf(scene, width).rows.map((r) => r.box);
      const x0 = Math.min(...boxes.map((b) => b.x));
      return (x0 + Math.max(...boxes.map(right))) / 2;
    };
    expect(middle(guess, 640)).toBeCloseTo(320);
    expect(middle(read(vector("shape-sums-2-key").scene), 298)).toBeCloseTo(149);
  });

  test("keeps its room beside a row too wide for the panel, which shrinks and wraps", () => {
    const wide = read({
      things: { c: { shape: "circle", color: "red" } },
      balances: [
        { left: [{ thing: "c", count: 9 }, { number: 3 }], right: [{ number: 30 }], tilt: "level" },
        { left: [{ thing: "c" }], right: [{ number: 3 }], tilt: "level" },
      ],
      box: [3, 4, 5],
      suppose: "number",
    });
    const { rows, sizes } = rowsOf(wide, SHEET);
    for (const row of rows) {
      expect(row.note.x + 7 * sizes.note.size).toBeLessThanOrEqual(SHEET + 0.01);
      expect(row.items.every((it) => right(it.box) < row.note.x)).toBe(true);
    }
  });
});

describe("the rows on an iPad", () => {
  test("grow a shape to 44, a sign to 22, the box's pills to 56 by 48", () => {
    const rows = rowsOf(key, 640);
    expect(rows.sizes).toBe(ROW_SIZES.ipad);
    const items = rows.rows[0]?.items ?? [];
    expect(items[0]?.box.width).toBe(44);
    expect((items[1]?.box.x ?? 0) - right(items[0]?.box as Box)).toBe(22);
    expect(rows.numbers[0]?.box).toMatchObject({ width: 56, height: 48 });
    expect(rows.rows[0]?.box.height).toBe(68);
  });
});

describe("a row's beam", () => {
  const row = rowsOf(key, SHEET).rows[0];
  if (row === undefined) throw new Error("no row");
  const s = ROW_SIZES.phone;

  test('runs under the row\'s items, its pivot under the "="', () => {
    expect(row.beam.x0).toBe(row.items[0]?.box.x);
    expect(row.beam.x1).toBe(right(row.items.at(-1)?.box as Box));
    expect(row.beam.pivot).toBe(row.eq.box.x + row.eq.box.width / 2);
    const pivot = rowsOf(key, SHEET).figures.filter((f) => f.look === "row-pivot");
    expect(pivot).toHaveLength(3);
  });

  test("lies level, or tips down on a side about its pivot, its longer arm's end by the tip", () => {
    expect(beamEnds(row, null, s)).toEqual({ left: row.beam.y, right: row.beam.y });
    const down = beamEnds(row, "right", s);
    expect(down.right).toBeGreaterThan(row.beam.y);
    expect(down.left).toBeLessThan(row.beam.y);
    // The left arm, two items long, is the longer: its end rises by the whole tip.
    expect(down.left).toBeCloseTo(row.beam.y - s.tip);
    const left = beamEnds(row, "left", s);
    expect(left.left).toBeCloseTo(row.beam.y + s.tip);
    const bar = beamFigure(row, "left", s);
    expect(bar).toMatchObject({ el: "path", look: "row-beam" });
  });

  test("clears the items when tipped, and ends above the row's foot", () => {
    for (const side of ["left", "right"] as const) {
      const ends = beamEnds(row, side, s);
      const top = Math.min(ends.left, ends.right) - s.beam / 2;
      const low = Math.max(ends.left, ends.right) + s.beam / 2;
      expect(top).toBeGreaterThan(row.box.y + 28);
      expect(low).toBeLessThanOrEqual(row.box.y + row.box.height);
    }
  });
});

describe("the parts of rows", () => {
  test("are named in the brief's style, in order, and labelled in the text language", () => {
    const rows = rowsOf(fork, SHEET);
    const en = rowParts(fork, rows, "en");
    expect(en.map((p) => p.id)).toEqual([
      "row-1",
      "row-1-left",
      "row-1-left-1",
      "row-1-left-2",
      "row-1-left-3",
      "row-1-eq",
      "row-1-right",
      "row-1-right-1",
      "row-1-right-2",
      "row-2",
      "row-2-left",
      "row-2-left-1",
      "row-2-eq",
      "row-2-right",
      "row-2-right-1",
      "number-3",
      "number-7",
      "number-10",
      "number-13",
    ]);
    const labels = (lang: "en" | "ru") =>
      Object.fromEntries(rowParts(fork, rows, lang).map((p) => [p.id, p.label]));
    expect(labels("en")).toMatchObject({
      "row-1": "Row 1",
      "row-1-left": "Row 1, left side",
      "row-1-left-1": "green square",
      "row-1-left-3": "3",
      "row-1-eq": "Row 1, equals sign",
      "row-2-right-1": "question mark",
      "number-13": "13",
    });
    expect(labels("ru")).toMatchObject({
      "row-1": "Ряд 1",
      "row-1-right": "Ряд 1, правая сторона",
      "row-1-eq": "Ряд 1, знак равенства",
      "row-2-right-1": "знак вопроса",
      "row-1-left-1": "зелёный квадрат",
    });
  });

  test("hold a side round its items and a row round its number, items and beam", () => {
    const rows = rowsOf(fork, SHEET);
    const row = rows.rows[0];
    if (row === undefined) throw new Error("no row");
    const [left, rightSide] = row.sides;
    expect(left.box.x).toBe(row.items[0]?.box.x);
    expect(right(left.box)).toBe(right(row.items[2]?.box as Box));
    expect(rightSide.box.x).toBe(right(row.eq.box));
    expect(row.box.x).toBeLessThan(row.items[0]?.box.x ?? 0);
    expect(row.box.y + row.box.height).toBeGreaterThan(row.beam.y);
  });
});

describe("every scene vector of rows", () => {
  const files = readdirSync(folder)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .flatMap((file) => {
      const r = balance.read(JSON.parse(readFileSync(new URL(file, folder), "utf8")).scene);
      return r.ok && isRows(r.scene) ? [{ file, scene: r.scene }] : [];
    });

  for (const width of [SHEET, 640]) {
    test(`lays its items apart within their rows, clear of the beam tipped either way, at ${width} CSS px`, {
      timeout: 60_000,
    }, () => {
      expect(files.length).toBeGreaterThan(20);
      for (const { file, scene } of files) {
        const rows = rowsOf(scene, width);
        expect(rows.scale, file).toBe(1);
        const s = rows.sizes;
        for (const [i, row] of rows.rows.entries()) {
          for (const other of rows.rows.slice(i + 1)) {
            expect(overlap(row.box, other.box), `${file} ${row.id}`).toBe(false);
          }
          const boxes = [...row.items.map((it) => it.box), row.eq.box];
          for (const [j, a] of boxes.entries()) {
            expect(a.x >= row.box.x && right(a) <= right(row.box) + 0.01, `${file} ${row.id}`).toBe(
              true,
            );
            for (const b of boxes.slice(j + 1))
              expect(overlap(a, b), `${file} ${row.id}`).toBe(false);
          }
          for (const side of ["left", "right"] as const) {
            const ends = beamEnds(row, side, s);
            const top = Math.min(ends.left, ends.right) - s.beam / 2;
            expect(top, `${file} ${row.id}`).toBeGreaterThan(row.box.y + s.item);
          }
        }
        for (const n of rows.numbers) {
          for (const row of rows.rows)
            expect(overlap(n.box, row.box), `${file} ${n.id}`).toBe(false);
        }
      }
    });
  }
});

describe("the look of rows", () => {
  const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");

  test("paints every figure the rows lay, the items' and the beam's", () => {
    const rows = rowsOf(fork, SHEET);
    const looks = new Set([
      ...rows.figures.map((f) => f.look),
      beamFigure(rows.rows[0] as LaidRows["rows"][number], null, rows.sizes).look,
      "row-figure",
      "row-asked",
      "written",
      "strike",
      "row-note",
    ]);
    for (const look of looks) expect(css, look).toMatch(new RegExp(`\\.${look}[\\s,{]`));
    expect(css).toMatch(/\.thing\.struck,\s*\.thing\.off \{/);
  });
});
