// How the bar of bars fills over the time of a move: the cells the things fill at a state, what each
// filled cell shows, the cells a move fills with a look they did not have — at the bar's end, and
// within it where a thing joins a group before another —, how long that runs, a cell at a time,
// and the cells still to fill as it runs; a move that fills fewer is laid at once.
import { describe, expect, test } from "vitest";
import { countsOf } from "../../kinds/bars/counts.ts";
import type { Scene } from "../../kinds/bars/kind.ts";
import { jsonIn } from "../vectors.fixture.ts";
import { type Layout, layout } from "./layout.ts";
import { CELL_MS, cellLooks, filledCount, fillMs, fillOf, unfilledAt } from "./motion.ts";
import { folder, named, PANEL, sceneOf } from "./vectors.fixture.ts";

const ducks = (count: number) => ({ counts: { yard: { dog: 1 }, fence: { duck: count } } });
const laid = (scene: Scene, state: unknown): Layout => layout(scene, PANEL, countsOf(scene, state));

const notebook = named("bars-lesson-notebook");

describe("the cells filled", () => {
  test("are the first ones, as many as the things' parts, past the end where they make more", () => {
    expect(filledCount(notebook, countsOf(notebook, ducks(0)))).toBe(4);
    expect(filledCount(notebook, countsOf(notebook, ducks(5)))).toBe(14);
    expect(filledCount(notebook, countsOf(notebook, ducks(6)))).toBe(16);
    const fork = named("bars-lesson-fork");
    expect(filledCount(fork, countsOf(fork, { counts: { fence: { cat: 3, hen: 3 } } }))).toBe(18);
  });

  test("are none where the bar is kept plain or the scene lays none", () => {
    const key = named("bars-lesson-key");
    expect(filledCount(key, countsOf(key, {}))).toBe(0);
    const field = named("legs-and-ears-cows-in-field");
    expect(filledCount(field, countsOf(field, {}))).toBe(0);
  });

  test("each show their group's place and the count in steps written under them", () => {
    const looks = cellLooks(laid(notebook, ducks(2)), notebook);
    expect([...looks]).toEqual([
      [1, "1 "],
      [2, "1 "],
      [3, "1 "],
      [4, "1 "],
      [5, "2 "],
      [6, "2 2"],
      [7, "2 "],
      [8, "2 4"],
    ]);
  });
});

describe("a move", () => {
  test("fills the cells a duck added at the end takes, and none where an undo takes it back", () => {
    expect(fillOf(laid(notebook, ducks(2)), laid(notebook, ducks(3)), notebook)).toEqual({
      cells: [9, 10],
    });
    expect(fillOf(laid(notebook, ducks(3)), laid(notebook, ducks(2)), notebook)).toEqual({
      cells: [],
    });
  });

  test("fills within the bar the cells a thing joining a group before another changes", () => {
    const json = jsonIn(folder, "bars-lesson-notebook") as { operations: unknown };
    const both = sceneOf({
      ...json,
      operations: {
        add: [
          { to: "yard", thing: "duck" },
          { to: "fence", thing: "duck" },
        ],
      },
    });
    const before = laid(both, { counts: { yard: { dog: 1, duck: 0 }, fence: { duck: 2 } } });
    const after = laid(both, { counts: { yard: { dog: 1, duck: 1 }, fence: { duck: 2 } } });
    // The yard's duck takes 5 and 6 from the fence's, whose two run on to 7–10: cell 7 shows the
    // fence's tint as it did, every other from 5 on shows another look.
    expect(fillOf(before, after, both)).toEqual({ cells: [5, 6, 8, 9, 10] });
  });

  test("runs a cell at a time and lays the cells still to fill as empty", () => {
    const fill = { cells: [5, 6, 8, 9] };
    expect(fillMs(fill)).toBe(4 * CELL_MS);
    expect(fillMs({ cells: [] })).toBe(0);
    expect([...unfilledAt(fill, 0)]).toEqual([5, 6, 8, 9]);
    expect([...unfilledAt(fill, -1)]).toEqual([5, 6, 8, 9]);
    expect([...unfilledAt(fill, 0.3)]).toEqual([6, 8, 9]);
    expect([...unfilledAt(fill, 0.99)]).toEqual([9]);
    expect([...unfilledAt(fill, 1)]).toEqual([]);
  });
});
