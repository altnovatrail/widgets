// The lesson of rows and columns of grade 3 on the flat panel of cells, worked out in Node: its
// squares of four laid small, so that the square and its row of options stand in sight together at
// the brief's sizes on a phone's sheet and on a wider one, a square whose candidates are laid
// keeping its larger cells; the sum of a frame in sight beside the number put in its first cell;
// three candidates in rows in a small cell; and the key's last step played by taps to the state the
// lesson expects, with the wrong square the lesson names.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { flat, middle, named, PANEL, read, stateAfter, within, written } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import { tap, targets } from "./flatGesture.ts";
import { CANDIDATE_INSET, CANDIDATE_SIZES, candidateBoxes } from "./flatSquare.ts";
import { squareTold } from "./flatSquareShown.ts";

const fill = (at: string, thing: string): Move => ({ fill: { at, thing } });
const key = () => named("rows-and-columns-3-key");

/** What the views of the key's last step lay, and the places the learner fills, one opening the next. */
const LAID = [fill("B4", "three"), fill("C4", "two")];
const FILLS: readonly (readonly [string, string])[] = [
  ["D4", "four"],
  ["C2", "three"],
  ["D1", "two"],
  ["B1", "four"],
  ["B2", "two"],
  ["A1", "three"],
  ["A2", "four"],
];

describe("the squares of four of the lesson", () => {
  test.each([
    ["the riddle", "rows-and-columns-3-riddle"],
    ["the key", "rows-and-columns-3-key"],
    ["the fork", "rows-and-columns-3-fork"],
    ["the car park", "rows-and-columns-toy-car-park"],
    ["the lockers", "rows-and-columns-pool-lockers"],
    ["the magnets", "rows-and-columns-magnet-board"],
    ["the quilt", "rows-and-columns-number-quilt"],
  ])("lie at the brief's sizes, their row of options shown or hidden: %s", (_, file) => {
    const scene = named(file);
    for (const [width, side, thing, height, bare] of [
      [PANEL, 48, 40, 256, 206],
      [PAGE_WIDTH, 80, 48, 398, 346],
    ] as const) {
      const l = flatLayout(scene, width);
      expect([l.side, l.thing, l.height]).toEqual([side, thing, height]);
      const hidden = flatLayout(scene, width, ["box"]);
      expect(hidden.height).toBe(bare);
      expect(hidden.cells).toEqual(l.cells);
      // The row of options lies whole under its hairline, and the hairline under the square.
      const box = l.fillBox;
      if (box === null) throw new Error("a square to fill has its row of options");
      expect(box.rule.y).toBeGreaterThan(l.sheet.y + l.sheet.height);
      for (const cell of box.cells) {
        expect(cell).toMatchObject({ width: 46, height: 40 });
        expect(cell.y).toBeGreaterThan(box.rule.y);
        expect(within(cell, box.box)).toBe(true);
      }
      expect(box.box.y + box.box.height).toBeLessThan(l.height);
      for (const { box: target } of targets(scene, l)) {
        expect(Math.min(target.width, target.height)).toBeGreaterThanOrEqual(24);
      }
    }
  });

  test("keep the larger cells where candidates are laid in them, as squares of three do", () => {
    const given = written("rows-and-columns-3-key") as { operations: object };
    const laying = read({ ...given, operations: { ...given.operations, candidates: {} } });
    expect(flatLayout(laying, PANEL).side).toBe(64);
    expect(flatLayout(laying, PAGE_WIDTH).side).toBe(96);
    expect(flatLayout(named("rows-and-columns-frame-of-five"), PANEL).side).toBe(72);
  });
});

describe("the frame's sum beside a number put in its first cell", () => {
  test("is laid over the things, clear of the number's middle", () => {
    for (const width of [PANEL, PAGE_WIDTH]) {
      const scene = named("rows-and-columns-3-fork");
      const l = flatLayout(scene, width);
      const { figures, stamps } = flatShown(scene, stateAfter(scene, fill("C3", "four")), l);
      expect(l.figures.filter((f) => f.look.startsWith("sum"))).toEqual([]);
      const pill = figures.find((f) => f.look === "sum-pill") as unknown as Box;
      const card = stamps.find((s) => s.look === "thing")?.box as Box;
      expect(within(pill, l.cells[10] as Box)).toBe(true);
      expect(pill.x + pill.width).toBeLessThan(card.x + card.width / 3);
      expect(pill.y + pill.height).toBeLessThan(card.y + card.height / 2);
    }
  });

  test("is laid for each frame, and on a sheet that fills nothing", () => {
    const sums = (scene: ReturnType<typeof key>) =>
      flatShown(scene, kind.start(scene), flatLayout(scene, PANEL)).figures.flatMap((f) =>
        f.look === "sum-number" ? [(f as unknown as { text: string }).text] : [],
      );
    expect(sums(named("rows-and-columns-number-quilt"))).toEqual(["4", "5", "5"]);
    const { sheet } = written("rows-and-columns-magnet-board");
    expect(sums(read({ sheet, view: "flat", operations: {} }))).toEqual(["7"]);
  });
});

describe("three candidates in a small cell", () => {
  test("lie two and one, as large as four, and in a line where the cell holds them so", () => {
    const at = (side: number) =>
      candidateBoxes({ x: 0, y: 0, width: side, height: side }, 3, 40, "phone");
    const { few, many } = CANDIDATE_SIZES.phone;
    expect(at(48).map((b) => b.width)).toEqual([many, many, many]);
    expect(new Set(at(48).map((b) => b.y)).size).toBe(2);
    const room = { x: CANDIDATE_INSET, y: CANDIDATE_INSET, width: 34, height: 34 };
    expect(at(48).every((b) => within(b, room))).toBe(true);
    expect(new Set(at(64).map((b) => b.y)).size).toBe(1);
    expect(at(72).map((b) => b.width)).toEqual([few, few, few]);
  });
});

describe("the things a cell's lines leave it, shown by the tutor", () => {
  const over = (a: Box, b: Box) =>
    a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

  test.each([
    "rows-and-columns-3-riddle",
    "rows-and-columns-3-key",
    "rows-and-columns-magnet-board",
    "rows-and-columns-number-quilt",
    "rows-and-columns-frame-of-six-four",
  ])('lie inside their cells, in rows clear of a frame\'s sum and of the small "?": %s', (file) => {
    const scene = flat(file);
    const state = kind.start(scene);
    const told = squareTold(scene, state, "candidates");
    if (typeof told === "string") throw new Error(told);
    for (const width of [PANEL, PAGE_WIDTH]) {
      const l = flatLayout(scene, width);
      const { figures, stamps } = flatShown(scene, state, l, undefined, told);
      const marks = [
        ...figures.filter((f) => f.look === "sum-pill").map((f) => f as unknown as Box),
        ...stamps.filter((s) => s.look === "flat-asked").map((s) => s.box),
      ];
      const small = stamps.filter((s) => s.look === "thing flat-candidate").map((s) => s.box);
      expect(small).toHaveLength((told.left ?? []).reduce((n, [, ids]) => n + ids.length, 0));
      for (const [cell, ids] of told.left ?? []) {
        const box = l.cells[cell] as Box;
        const mine = small.filter((s) => within(s, box));
        expect(mine).toHaveLength(ids.length);
        expect(Math.min(...mine.map((s) => s.width))).toBeGreaterThanOrEqual(12);
        // A line of them lies in the cell's middle, whose corner marks it may touch by a pixel.
        if (new Set(mine.map((s) => s.y)).size > 1) {
          expect(marks.filter((m) => mine.some((s) => over(m, s)))).toEqual([]);
        }
      }
    }
  });
});

describe("the last step of the key", () => {
  test("is played by taps, a place and then a number, to the state the lesson expects, no part moved", () => {
    const scene = key();
    const l = flatLayout(scene, PANEL);
    const boxes = (state: State) =>
      new Map(flatParts(scene, state, l, "en").map((p) => [p.id, p.box]));
    let state = stateAfter(scene, ...LAID);
    const start = boxes(state);
    const tapped = (id: string, chosen: string | null) => {
      const at = middle(start.get(id) as Box);
      return tap(scene, l, at, at, null, undefined, chosen);
    };
    for (const [cell, thing] of FILLS) {
      expect(tapped(cell, null)).toMatchObject({ blank: cell });
      const put = tapped(`box-${thing}`, cell) as { move: Move };
      expect(put).toMatchObject({ move: fill(cell, thing) });
      const played = kind.play(scene, state, put.move, { version: 0, seed: "0" });
      if (!played.ok) throw new Error(played.reason);
      state = played.state;
    }
    expect(state).toEqual({
      marks: {},
      filled: {
        ...{ A1: "three", A2: "four", B1: "four", B2: "two", B4: "three" },
        ...{ C2: "three", C4: "two", D1: "two", D4: "four" },
      },
    });
    expect(kind.meets(scene, state)).toBe(true);
    expect(boxes(state)).toEqual(start);
    // The frame turned round makes 6 too, and the first column then has 2 twice.
    for (const move of [fill("B1", "two"), fill("B2", "four")]) {
      const played = kind.play(scene, state, move, { version: 0, seed: "0" });
      if (!played.ok) throw new Error(played.reason);
      state = played.state;
    }
    expect(kind.meets(scene, state)).toBe(false);
  });
});
