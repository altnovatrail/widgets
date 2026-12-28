// The lesson of cutting of grade 5 on the flat panel of cells: one sticker laid again and again. The
// key's third and fourth steps laid by taps to the one state each compares, and each state they have
// words for, the mirror of the four among them; the fork's sticker lifted and two laid in its place,
// and every single lay its three leave room for; the box's fourth; the postcards' five and the table
// top's five squares; and every scene in sight whole, with the sticker under the lid.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import { laidByTaps, named, PANEL, stateAfter, within } from "./flat.fixture.ts";
import { flatLayout, flatParts } from "./flat.ts";
import { targets } from "./flatGesture.ts";

type Figure = readonly string[];
type Laid = { readonly polyomino: readonly Figure[] };
const WIDTHS = [PANEL, 630];
const [lid, two] = [named("cutting-5-key"), named("cutting-5-key-two")];
const corners = named("cutting-5-fork-corner");
const small = named("cutting-5-box");

/** The figures laid as a state names them, each written by its cells apart by spaces. */
const figures = (...written: readonly string[]): readonly Figure[] =>
  written.map((figure) => figure.split(" "));
const state = (laid: readonly Figure[]) => ({ marks: {}, polyomino: laid });
const lay = (cells: Figure): Move => ({ polyomino: { lay: { cells: [...cells] } } });

/** Every state one figure more leads to from those laid. */
function oneMore(scene: Scene, laid: readonly Figure[]): readonly (readonly Figure[])[] {
  const from = stateAfter(scene, ...laid.map(lay));
  return kind.moves(scene, from).flatMap((move) => {
    const next = (stateAfter(scene, ...laid.map(lay), move) as unknown as Laid).polyomino;
    return next.length > laid.length ? [next] : [];
  });
}

describe("the key", () => {
  const MAYA = "A1 A2 A3 B1 B2 B3";
  const TOP = figures(MAYA, "A4 A5 B4 B5 C4 C5");
  const FOUR = figures(
    ...[MAYA, "A4 A5 B4 B5 C4 C5"],
    ...["C1 C2 D1 D2 E1 E2", "D3 D4 D5 E3 E4 E5"],
  );

  test("lays the second sticker and the last two by taps, in either order, to the states compared", () => {
    for (const width of WIDTHS) {
      expect(laidByTaps(two, width, TOP)).toEqual(state(TOP));
      expect(laidByTaps(lid, width, FOUR)).toEqual(state(FOUR));
      expect(laidByTaps(lid, width, [...FOUR].reverse())).toEqual(state(FOUR));
    }
  });

  test("covers the top right corner beside the first in one way alone", () => {
    const [maya] = TOP as [Figure, Figure];
    const over = oneMore(two, [maya]).filter((laid) => laid.flat().includes("A5"));
    expect(over).toEqual([TOP]);
  });

  test("goes on from the two to the four in one way alone", () => {
    const four = oneMore(lid, TOP).flatMap((three) => oneMore(lid, three));
    expect(new Set(four.map((laid) => JSON.stringify(laid)))).toEqual(
      new Set([JSON.stringify(FOUR)]),
    );
  });

  test("reaches by taps each state it has words for, the four as in a mirror among them", () => {
    const wrong = [
      figures(MAYA, "C1 C2 C3 D1 D2 D3"),
      figures(MAYA, "D3 D4 D5 E3 E4 E5"),
      figures(MAYA, "C1 C2 D1 D2 E1 E2"),
    ];
    for (const laid of wrong) expect(laidByTaps(two, PANEL, laid)).toEqual(state(laid));
    const lower = [
      figures(MAYA, "A4 A5 B4 B5 C4 C5", "C1 C2 C3 D1 D2 D3"),
      figures(MAYA, "A4 A5 B4 B5 C4 C5", "D1 D2 D3 E1 E2 E3"),
      figures("A1 A2 B1 B2 C1 C2", "A3 A4 A5 B3 B4 B5", "C4 C5 D4 D5 E4 E5", "D1 D2 D3 E1 E2 E3"),
    ];
    for (const laid of lower) expect(laidByTaps(lid, PANEL, laid)).toEqual(state(laid));
    // The two trap states leave no room for a fourth.
    for (const laid of lower.slice(0, 2)) expect(oneMore(lid, laid)).toEqual([]);
  });
});

describe("the fork", () => {
  const LEO = figures("A1 A2 B1", "A3 B3 B4", "C1 C2 D2", "C4 D3 D4");
  const THREE = LEO.filter((_, at) => at !== 2);
  const FIVE = figures("A1 A2 B1", "A3 B3 B4", "B2 C2 C3", "C1 D1 D2", "C4 D3 D4");

  test("has no room for a fifth beside the four, and one way to lay two in the lifted one's place", () => {
    expect(oneMore(corners, LEO)).toEqual([]);
    const lifted = stateAfter(corners, ...LEO.map(lay), { polyomino: { lift: { cell: "C1" } } });
    expect(lifted).toEqual(state(THREE));
    const five = oneMore(corners, THREE).flatMap((four) => oneMore(corners, four));
    expect(new Set(five.map((laid) => JSON.stringify(laid)))).toEqual(
      new Set([JSON.stringify(FIVE)]),
    );
    for (const width of WIDTHS) expect(laidByTaps(corners, width, FIVE)).toEqual(state(FIVE));
  });

  test("leaves room for seven single lays, the two of the five and the lifted one among them", () => {
    const added = oneMore(corners, THREE).map(
      (laid) => laid.find((figure) => !THREE.some((old) => old[0] === figure[0]))?.join(" ") ?? "",
    );
    expect(added.sort()).toEqual([
      ...["B2 C1 C2", "B2 C2 C3", "C1 C2 D1", "C1 C2 D2", "C1 D1 D2", "C2 C3 D2", "C2 D1 D2"],
    ]);
  });
});

test("the box's fourth sticker goes upright in the column left, in two ways, and no fifth", () => {
  const rows = figures("A1 A2", "B1 B2", "C1 C2");
  expect(oneMore(small, rows)).toEqual([
    figures("A1 A2", "A3 B3", "B1 B2", "C1 C2"),
    figures("A1 A2", "B1 B2", "B3 C3", "C1 C2"),
  ]);
});

describe("every scene of the lesson", () => {
  /** The greatest height of the panel, on a phone and on an iPad, less the line of refusals. */
  const TALL: Readonly<Record<string, readonly [number, number]>> = {
    "cutting-5-key": [288, 474],
    "cutting-5-key-two": [288, 474],
    "cutting-5-fork-corner": [250, 434],
    "cutting-5-box": [340, 400],
    "cutting-cells-five-boat-flags": [350, 510],
    "cutting-cells-six-plots-round-pond": [418, 510],
    "cutting-cells-table-top-square-tiles": [350, 510],
    "cutting-cells-postcards-from-sheet": [350, 510],
  };

  test("lies within its panel, each target 24 by 24 or more, no taller than its stage takes", () => {
    for (const [file, [phone, wide]] of Object.entries(TALL)) {
      const scene = named(file);
      for (const width of [275, 290, PANEL, PHONE_WIDTH, 630, PAGE_WIDTH]) {
        const l = flatLayout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        for (const { id, box } of flatParts(scene, kind.start(scene), l, "en")) {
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

  test("lays the plots' five cuts beside a garden of smaller squares on a phone, and under it on an iPad", () => {
    const garden = named("cutting-cells-six-plots-round-pond");
    for (const width of [290, PANEL]) {
      const l = flatLayout(garden, width);
      expect([l.side, l.copies?.cell, l.height], String(width)).toEqual([32, 10, 250]);
      const right = l.sheet.x + l.sheet.width;
      for (const { box } of l.copies?.copies ?? []) expect(box.x).toBeGreaterThanOrEqual(right);
    }
    const wide = flatLayout(garden, 630);
    expect(wide.side).toBe(64);
    expect(wide.copies?.copies[0]?.box.y).toBeGreaterThan(wide.sheet.y + wide.sheet.height);
    // Too narrow for any beside it, or low enough with its cuts under it: the sheet keeps its cells.
    expect(flatLayout(garden, 275).side).toBe(40);
    expect(flatLayout(named("cutting-cells-ice-four-penguins"), 290).side).toBe(38);
    expect(flatLayout(named("cutting-cells-ice-four-penguins"), 275).side).toBe(36);
  });

  test("lays the lid of both key's scenes in one place, so that no step moves it", () => {
    for (const width of WIDTHS) {
      expect(flatLayout(two, width).cells).toEqual(flatLayout(lid, width).cells);
      expect(flatLayout(two, width).height).toBe(flatLayout(lid, width).height);
    }
  });
});
