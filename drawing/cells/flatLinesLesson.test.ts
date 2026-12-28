// The lesson of counting figures of grade 5 on the flat panel of cells: two upright lines and two
// level ones make a rectangle. The key's first step reached by taps on the ends in any order, each
// state it has words for, and the way on from each that the words tell; the grid of the key in one
// place through its scenes; the ways to 144 of the fork; and every scene in sight whole.
import { describe, expect, test } from "vitest";
import type { Scene } from "../../kinds/cells/kind.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import { middle, named, PANEL, stateAfter, within } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import { hit, tapOn, targets } from "./flatGesture.ts";

const WIDTHS = [PANEL, 630];
const KEY = ["yellow", "upright", "level"].map((name) => named(`figure-counting-5-key-${name}`));
const [yellow] = KEY as [Scene];
const table = named("figure-counting-5-key");
const fork = named("figure-counting-5-fork");

/** The lines a state holds once the ends are tapped in turn, each hit where it is drawn. */
function linesAfter(scene: Scene, width: number, ...ends: readonly string[]): unknown {
  const l = flatLayout(scene, width);
  const moves = ends.map((end) => {
    const target = targets(scene, l).find(({ id }) => id === end);
    if (target === undefined) throw new Error(`no end of ${end}`);
    const on = hit(scene, l, middle(target.box));
    return tapOn(on as never, null).move as never;
  });
  return stateAfter(scene, ...moves).lines;
}

const ROUND = ["v1", "v4", "h1", "h2"];

describe("the first step of the key", () => {
  test("is reached by a tap on each of the four ends, in any order", () => {
    for (const width of WIDTHS) {
      expect(linesAfter(yellow, width, ...ROUND)).toEqual(ROUND);
      expect(linesAfter(yellow, width, ...[...ROUND].reverse())).toEqual(ROUND);
      expect(linesAfter(yellow, width, "h1", "v4", "h2", "v1")).toEqual(ROUND);
    }
  });

  // Each state the lesson has words for, and the taps its words ask for from there.
  test.each([
    [
      ["v1", "v4"],
      ["h1", "h2"],
    ],
    [
      ["h1", "h2"],
      ["v1", "v4"],
    ],
    [["v1", "v4", "h1"], ["h2"]],
    [["v1", "v4", "h2"], ["h1"]],
    [["v1", "h1", "h2"], ["v4"]],
    [["v4", "h1", "h2"], ["v1"]],
    [["v1", "v3", "h1", "h2"], ["v4"]],
    [["v0", "v4", "h1", "h2"], ["v1"]],
    // The line between the rows stands midway of the two edges and takes the later one's place, so
    // the edge at the top is let go first.
    [
      ["v1", "v4", "h0", "h2"],
      ["h0", "h1"],
    ],
    [
      ["v1", "v4", "h0", "h1"],
      ["h0", "h2"],
    ],
  ])("goes on from %j by %j", (from, on) => {
    expect(linesAfter(yellow, PANEL, ...from)).toEqual(from);
    expect(linesAfter(yellow, PANEL, ...from, ...on)).toEqual(ROUND);
  });

  test("from the two edges alone, a tap on the line between the rows lets the bottom one go", () => {
    expect(linesAfter(yellow, PANEL, "v1", "v4", "h0", "h2", "h1")).toEqual([
      ...["v1", "v4", "h0", "h1"],
    ]);
  });
});

test("the key keeps its grid and its ends in one place, the tables coming under them", () => {
  for (const width of WIDTHS) {
    const last = flatLayout(table, width);
    for (const scene of KEY) {
      const l = flatLayout(scene, width);
      expect(l.cells).toEqual(last.cells);
      expect(l.lines?.ends).toEqual(last.lines?.ends);
      expect(l.height).toBeLessThan(last.height);
    }
    for (const { box } of last.lines?.tables ?? []) {
      expect(box.y).toBeGreaterThanOrEqual(last.lines?.sheet.y ?? Number.POSITIVE_INFINITY);
    }
  }
});

test("the last step of the key marks a pair in each table and tints their rectangle", () => {
  const state = stateAfter(table, { lines: { suppose: ["v1", "v3", "h0", "h2"] } });
  const l = flatLayout(table, PANEL);
  const { figures } = flatShown(table, state, l).laid;
  expect(figures.filter((d) => d.look === "flat-between")).toHaveLength(1);
  const pairs = figures.flatMap((d) =>
    d.el === "text" && d.look === "flat-pair-lines chosen" ? [d.text] : [],
  );
  expect(pairs).toEqual(["2–4", "1–3"]);
});

test("the fork counts one rectangle four times where both orders of each pair are taken", () => {
  const same = [
    ["v0", "v2", "h0", "h1"],
    ["v2", "v0", "h0", "h1"],
    ["v0", "v2", "h1", "h0"],
    ["v2", "v0", "h1", "h0"],
  ].map((suppose) => stateAfter(fork, { lines: { suppose } }).lines);
  expect(new Set(same.map((lines) => JSON.stringify(lines))).size).toBe(1);
  // Every order of two lines of four each way, each taken for a rectangle of its own.
  const orders = 4 * 3;
  expect(orders * orders).toBe(144);
  expect((orders * orders) / same.length).toBe(36);
});

/** The greatest height of the panel on a phone and on an iPad, by what its stage leaves it. */
const TALL: Readonly<Record<string, readonly [number, number]>> = {
  "figure-counting-5-key-yellow": [150, 230],
  "figure-counting-5-key-upright": [150, 230],
  "figure-counting-5-key-level": [150, 230],
  "figure-counting-5-key": [250, 350],
  "figure-counting-5-fork": [250, 350],
  "figure-counting-5-box": [250, 350],
  "figure-counting-5-box-why": [250, 350],
  "figure-counting-cells-sheet-of-stamps": [310, 510],
  "figure-counting-cells-misty-window": [310, 510],
  "figure-counting-cells-trellis-ribbon": [310, 510],
  "figure-counting-cells-wall-lamp": [310, 510],
};

test("every scene lies within its panel, each end 24 by 24 or more, no taller than its stage takes", () => {
  for (const [file, [phone, wide]] of Object.entries(TALL)) {
    const scene = named(file);
    for (const width of [275, 290, PANEL, PHONE_WIDTH, 630, PAGE_WIDTH]) {
      const l = flatLayout(scene, width);
      const panel = { x: 0, y: 0, width, height: l.height };
      for (const { id, box } of flatParts(scene, stateAfter(scene), l, "ru")) {
        expect(within(box, panel), `${file} ${id} at ${width}`).toBe(true);
      }
      for (const { id, box } of targets(scene, l)) {
        const least = Math.min(box.width, box.height);
        expect(least, `${file} ${id} at ${width}`).toBeGreaterThanOrEqual(24);
      }
      const most = l.device === "phone" ? phone : wide;
      expect(l.height, `${file} at ${width}`).toBeLessThanOrEqual(most);
    }
  }
});
