// What the tutor's handles and a lesson's step show on the flat panel, worked out in Node: the way
// and the answer of a goal of things read off the scene, and why there is none; the showings of a
// version together; the parts a move acts on; the runs of cells one outline takes; the figures of
// the highlights, a lesson's parts, the solver's marks, the way, the answer and the names, each
// inside its part or on its sides; and the solver's lines, at a state that shows a count too.
import { describe, expect, test } from "vitest";
import { cells } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import { answersAt, sceneGraph } from "../../shell/lesson.ts";
import type { Answers, Lesson } from "../../shell/widget.ts";
import type { Box } from "../frame.ts";
import type { Drawn } from "../line/shapes.ts";
import { layerOf } from "../solver.ts";
import { flat, named, PANEL, read, stateAfter, within, written } from "./flat.fixture.ts";
import { FLAT_SIZES, flatLayout, flatParts } from "./flat.ts";
import { COUNT_INSET } from "./flatCount.ts";
import {
  type FlatAsked,
  type FlatShowing,
  joined,
  moveParts,
  OUTLINE,
  placeShown,
  placesSaid,
  runsOf,
  SHOWN,
  shownFigures,
  shownLines,
} from "./flatShowing.ts";

const riddle = named("positions-riddle");
const key = named("positions-key");
const fork = named("positions-fork");

/** The solver's answers at a state of a scene as its file writes it. */
function solved(input: unknown, state: State): Answers<State, Move> {
  const graph = sceneGraph(cells, input, "0");
  const answers = graph === undefined ? undefined : answersAt(graph, state);
  if (answers === undefined) throw new Error("the scene's graph holds the state");
  return answers;
}

const nothing: FlatAsked = { lesson: undefined, showing: undefined, highlights: [], names: false };

/** The two layers the panel lays for what is asked, at the scene's start on a phone's panel. */
function layers(scene: Scene, asked: Partial<FlatAsked>, width = PANEL) {
  const l = flatLayout(scene, width);
  const parts = flatParts(scene, stateAfter(scene), l, "en");
  return shownFigures(scene, l, parts, { ...nothing, ...asked });
}

/** The figures of both layers, those under what the state lays first. */
function figures(scene: Scene, asked: Partial<FlatAsked>, width = PANEL): readonly Drawn[] {
  const { under, over } = layers(scene, asked, width);
  return [...under, ...over];
}

/** The boxes of the figures of a look, which are rectangles. */
const boxes = (drawn: readonly Drawn[], look: string): readonly Box[] =>
  drawn.flatMap((d) => (d.el === "rect" && d.look === look ? [d] : []));

const labels = (drawn: readonly Drawn[], look: string): readonly string[] =>
  drawn.flatMap((d) => (d.el === "text" && d.look === look ? [d.text] : []));

const lesson = (parts: readonly string[], scene: Scene): Lesson<State, Move> => ({
  step: 0,
  scene: "s",
  position: stateAfter(scene),
  path: [],
  fork: [],
  parts,
});

describe("the showings of a goal of things", () => {
  test("read the way and the answer off a goal that asks a thing by where it lies", () => {
    expect(placeShown(key, "way")).toEqual({ way: [2, 6] });
    expect(placeShown(key, "answer")).toEqual({ answer: [5] });
    expect(placeShown(riddle, "way")).toEqual({ way: [5, 4, 3] });
    expect(placeShown(riddle, "answer")).toEqual({ answer: [2] });
    expect(placeShown(fork, "way")).toEqual({ way: [4] });
    expect(placeShown(fork, "answer")).toEqual({ answer: [3] });
  });

  test("read both off the things a goal counts", () => {
    const birds = flat("positions-birds-between-owl-hen");
    const way = placeShown(birds, "way") as FlatShowing;
    expect(way.way?.length).toBeGreaterThan(0);
    expect(placeShown(birds, "answer")).toEqual({ answer: way.way });
  });

  test("say why there is none to show", () => {
    expect(placeShown(named("positions-birds-between-owl-hen"), "way")).toBe("not-seen-flat");
    const { goal: _, ...open } = written("positions-riddle");
    expect(placeShown(read(open), "answer")).toBe("no-goal");
    expect(placeShown(named("paths-key"), "way")).toBe("no-position");
    const first = read({ ...open, goal: { thing_at: { nth: 1, end: "left" } } });
    expect(placeShown(first, "way")).toBe("nothing-to-show");
    expect(placeShown(first, "answer")).toEqual({ answer: [0] });
    expect(placeShown(flat("thing-count-none"), "answer")).toBe("nothing-to-show");
  });

  test("ring every cell that holds the thing asked, a tap on any of which chooses it", () => {
    const row = read({
      sheet: {
        rows: 1,
        cols: 3,
        things: { apple: { picture: "apple" }, pear: { picture: "pear" } },
        holds: { A1: "apple", A2: "pear", A3: "apple" },
      },
      view: "flat",
      operations: { choose: {} },
      goal: { thing_at: { nth: 3, end: "left" } },
    });
    expect(placeShown(row, "answer")).toEqual({ answer: [2, 0] });
    expect(placeShown(row, "way")).toEqual({ way: [0, 1] });
  });

  test("stand together at a version, the later of a kind in the earlier's place", () => {
    const answers = solved(written("positions-key"), stateAfter(key));
    const way = joined({ way: [1] }, { answer: [2] });
    expect(way).toEqual({ way: [1], answer: [2] });
    expect(joined(way, { way: [3] })).toEqual({ way: [3], answer: [2] });
    const path = joined(way, { solver: { answers, shows: new Set(["best_path"]) } });
    expect(path).toMatchObject({ way: [1], answer: [2] });
    expect(path.solver?.shows).toEqual(new Set(["best_path"]));
    const both = joined(path, { solver: { answers, shows: new Set(["distance"]) } });
    expect(both.solver?.shows).toEqual(new Set(["best_path", "distance"]));
    expect(joined(both, { answer: [4] }).solver).toBe(both.solver);
  });
});

describe("a move's parts on the flat panel", () => {
  test("are the cell chosen, the strip's next arrow, and an arrow's place with the box's arrow", () => {
    expect(moveParts(riddle, { choose: { cell: "A3" } })).toEqual(["A3"]);
    expect(moveParts(riddle, { choose: { cell: "Z9" } })).toEqual([]);
    expect(moveParts(key, { strip: {} })).toEqual(["strip-play"]);
    expect(moveParts(key, { strip: { fill: { at: 2, arrow: "left" } } })).toEqual([
      "arrow-2",
      "box-left",
    ]);
    expect(moveParts(key, { strip: { fill: { at: "2", arrow: "left" } } })).toEqual([]);
    expect(moveParts(key, { strip: { fill: { at: 2, arrow: "north" } } })).toEqual([]);
    expect(moveParts(key, { step: { to: "B2" } })).toEqual(["B2"]);
    expect(moveParts(fork, { count_from: { end: "top" } })).toEqual([]);
  });

  test("are the row of the option tapped", () => {
    const strips = named("paths-riddle");
    expect(moveParts(strips, { option: "b" })).toEqual(["option-b"]);
    expect(moveParts(strips, { option: 2 } as unknown as Move)).toEqual([]);
  });
});

describe("the places of a part's moves along the path", () => {
  test("are written each, a run of three or more in turn by its ends", () => {
    expect(placesSaid("1")).toBe("1");
    expect(placesSaid("3 4")).toBe("3 4");
    expect(placesSaid("1 2 3 4 5")).toBe("1–5");
    expect(placesSaid("1 3 4 5 8 9")).toBe("1 3–5 8 9");
  });
});

describe("the runs of cells an outline takes", () => {
  test("are the neighbours along a row, then down a column, and a cell alone", () => {
    expect(runsOf(new Set([0, 1, 2, 3]), 6)).toEqual([[0, 3]]);
    expect(runsOf(new Set([2]), 6)).toEqual([[2, 2]]);
    // A row's last cell and the next row's first are no neighbours.
    expect(runsOf(new Set([3, 4]), 4)).toEqual([
      [3, 3],
      [4, 4],
    ]);
    expect(runsOf(new Set([1, 5, 9]), 4)).toEqual([[1, 9]]);
    // The row takes its cells first; what is left runs down its column.
    expect(runsOf(new Set([0, 1, 5, 9, 11]), 4)).toEqual([
      [0, 1],
      [5, 9],
      [11, 11],
    ]);
    expect(runsOf(new Set(), 4)).toEqual([]);
  });
});

describe("what the flat panel lays for the tutor and a lesson's step", () => {
  const l = flatLayout(key, PANEL);
  const cell = (at: number): Box => l.cells[at] as Box;

  test("is nothing where nothing is asked", () => {
    expect(figures(key, {})).toEqual([]);
  });

  test("outlines a run of cells highlighted as one, a cell alone on its sides", () => {
    const run = boxes(figures(key, { highlights: ["A1", "A2", "A3", "A4"] }), "mark highlight");
    expect(run).toHaveLength(1);
    expect(run[0]).toMatchObject({
      x: cell(0).x,
      y: cell(0).y,
      width: cell(3).x + cell(3).width - cell(0).x,
      height: cell(0).height,
      rx: OUTLINE.r,
    });
    const one = boxes(figures(key, { highlights: ["B3"] }), "mark highlight");
    expect(one).toEqual([expect.objectContaining({ ...cell(6) })]);
    const column = boxes(figures(key, { highlights: ["A3", "B3", "C1"] }), "mark highlight");
    expect(column).toHaveLength(2);
    expect(column[0]).toMatchObject({
      x: cell(2).x,
      height: cell(6).y + cell(6).height - cell(2).y,
    });
  });

  test("takes a thing highlighted for its cell, and outlines an arrow, ▶ and Pip's box a little out", () => {
    expect(boxes(figures(key, { highlights: ["thing-boat"] }), "mark highlight")).toEqual([
      expect.objectContaining({ ...cell(6) }),
    ]);
    const parts = flatParts(key, stateAfter(key), l, "en");
    const part = (id: string): Box => parts.find((p) => p.id === id)?.box as Box;
    const drawn = figures(key, { highlights: ["arrow-1", "box", "nowhere"] });
    const [arrow, box] = boxes(drawn, "mark highlight");
    expect(boxes(drawn, "mark highlight")).toHaveLength(2);
    expect(arrow).toMatchObject({ ...part("arrow-1") });
    expect(box?.x).toBe(Math.max(1, part("box").x - OUTLINE.box));
    expect(box?.width).toBeGreaterThan(part("box").width);
    expect(within(box as Box, { x: 0, y: 0, width: l.width, height: l.height })).toBe(true);
  });

  test("outlines a lesson's parts as the tutor's, under their own look", () => {
    const drawn = figures(key, { lesson: lesson(["A3", "arrow-2"], key), highlights: ["A3"] });
    expect(boxes(drawn, "mark lesson")).toHaveLength(2);
    expect(boxes(drawn, "mark lesson")[0]).toMatchObject({ ...cell(2) });
    expect(boxes(drawn, "mark highlight")).toHaveLength(1);
    // The tutor's outline lies over the lesson's.
    expect(drawn.findIndex((d) => d.look === "mark highlight")).toBeGreaterThan(
      drawn.findIndex((d) => d.look === "mark lesson"),
    );
  });

  test("rings a lesson's next move and the solver's path inside their parts, the path numbered", () => {
    // A strip written whole, the goal its end: the path is ▶, once for each arrow.
    const strip = named("paths-key");
    const answers = solved(written("paths-key"), stateAfter(strip));
    const laid = flatLayout(strip, PANEL);
    const parts = flatParts(strip, stateAfter(strip), laid, "en");
    const part = (id: string): Box => parts.find((p) => p.id === id)?.box as Box;
    const inside = {
      x: part("strip-play").x + SHOWN.solver,
      y: part("strip-play").y + SHOWN.solver,
      rx: SHOWN.r,
    };
    const hinted = figures(strip, {
      lesson: { ...lesson([], strip), solver: { ...answers, shows: ["best_path"] } },
    });
    expect(boxes(hinted, "mark hint")).toEqual([expect.objectContaining(inside)]);
    const path = figures(strip, {
      showing: { solver: { answers, shows: new Set(["best_path", "outcomes"]) } },
    });
    expect(boxes(path, "mark path")).toEqual([expect.objectContaining(inside)]);
    expect(labels(path, "step-number")).toEqual(["1–5"]);
    expect(within(boxes(path, "step-pill")[0] as Box, part("strip-play"))).toBe(true);
    expect(boxes(path, "step-pill")[0]?.x).toBe(part("strip-play").x + COUNT_INSET);
    expect(boxes(path, "mark outcome closer")).toEqual([expect.objectContaining(inside)]);
    // ▶ is laid by the state, and would hide a mark under it: the marks on the strip lie over.
    const asked = { showing: { solver: { answers, shows: new Set(["best_path"] as const) } } };
    expect(layers(strip, asked).under).toEqual([]);
    expect(layers(strip, asked).over).toHaveLength(3);
    expect(layers(strip, { highlights: ["arrow-1", "A1"] })).toMatchObject({
      under: [{ look: "mark highlight" }],
      over: [{ look: "mark highlight" }],
    });
    // A tap that gives the answer is the path of a scene that asks a thing by a tap.
    const tapped = { ...written("positions-riddle"), operations: { choose: {} } };
    const row = read(tapped);
    const tap = solved(tapped, stateAfter(row));
    const shown = figures(row, {
      showing: { solver: { answers: tap, shows: new Set(["best_path", "outcomes"]) } },
    });
    expect(boxes(shown, "mark path")).toHaveLength(1);
    expect(labels(shown, "step-number")).toEqual(["1"]);
    expect(boxes(shown, "mark outcome closer")).toHaveLength(1);
    expect(boxes(shown, "mark outcome same")).toHaveLength(5);
    // A mark on a cell lies under what the state lays, the solver's ring further in than a goal's.
    const both = layers(row, {
      showing: {
        way: [2],
        answer: [2],
        solver: { answers: tap, shows: new Set(["best_path"]) },
      },
    });
    expect(both.over).toEqual([]);
    const cell = flatLayout(row, PANEL).cells[2] as Box;
    const [solver] = boxes(both.under, "mark path");
    const [answer] = boxes(both.under, "mark answer");
    expect(solver?.x).toBe(cell.x + SHOWN.solver);
    expect(answer?.x).toBe(cell.x + SHOWN.inset);
    // The path's place lies under the way's number where a cell carries both.
    const [place] = boxes(both.under, "step-pill");
    const [number] = boxes(both.under, "way-pill");
    expect(place?.x).toBe(number?.x);
    expect(place?.y).toBe((number?.y ?? 0) + (number?.height ?? 0) + 1);
  });

  test.each([
    ["a phone's panel", PANEL],
    ["the test host's width", 640],
  ])("rings the cells of the way with their numbers, and the answer, at %s", (_, width) => {
    const laid = flatLayout(riddle, width);
    const size = FLAT_SIZES[laid.device].number;
    const drawn = figures(riddle, { showing: { way: [5, 4, 3], answer: [2] } }, width);
    const way = boxes(drawn, "mark way");
    expect(way).toHaveLength(3);
    [5, 4, 3].forEach((at, i) => {
      const box = laid.cells[at] as Box;
      expect(way[i]).toMatchObject({
        x: box.x + SHOWN.inset,
        y: box.y + SHOWN.inset,
        width: box.width - 2 * SHOWN.inset,
        height: box.height - 2 * SHOWN.inset,
      });
      const pill = boxes(drawn, "way-pill")[i] as Box;
      expect(within(pill, box)).toBe(true);
      expect(pill.x).toBe(box.x + COUNT_INSET);
    });
    expect(labels(drawn, "way-number")).toEqual(["1", "2", "3"]);
    expect(drawn.find((d) => d.look === "way-number")).toMatchObject({ size });
    const answer = boxes(drawn, "mark answer");
    expect(answer).toEqual([
      expect.objectContaining({ x: (laid.cells[2] as Box).x + SHOWN.inset }),
    ]);
  });

  test("keeps a ring's size in the small cells of a wide row", () => {
    const things = Object.fromEntries(
      Array.from({ length: 20 }, (_, i) => [`t${i}`, { letter: "A" }]),
    );
    const holds = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`A${i + 1}`, `t${i}`]));
    const wide = read({
      sheet: { rows: 1, cols: 20, things, holds },
      view: "flat",
      operations: {},
    });
    const side = (flatLayout(wide, PANEL).cells[0] as Box).width;
    expect(side).toBeLessThan(2 * SHOWN.inset);
    const drawn = figures(wide, { showing: { way: [0], answer: [1] } });
    for (const look of ["mark way", "mark answer"]) {
      const [ring] = boxes(drawn, look);
      expect(ring?.width, look).toBe(side / 2);
      expect(ring?.height, look).toBe(side / 2);
    }
  });

  test("lays no ring on a hole or a cell the sheet lacks", () => {
    const holed = flat("count-from-cases");
    const hole = [...holed.sheet.holes][0] as number;
    const drawn = figures(holed, { showing: { way: [hole, 99], answer: [hole, 99] } });
    expect(drawn).toEqual([]);
  });

  test("writes each cell's name in its bottom left corner, a hole's never", () => {
    const drawn = figures(key, { names: true });
    expect(labels(drawn, "flat-name")).toEqual([
      ...["A1", "A2", "A3", "A4"],
      ...["B1", "B2", "B3", "B4"],
      ...["C1", "C2", "C3", "C4"],
    ]);
    const name = drawn.find((d) => d.look === "flat-name");
    if (name?.el !== "text") throw new Error("a name is a text");
    expect(name.x).toBeGreaterThan(cell(0).x);
    expect(name.x).toBeLessThan(cell(0).x + cell(0).width / 2);
    expect(name.y).toBeGreaterThan(cell(0).y + cell(0).height / 2);
    expect(name.y).toBeLessThan(cell(0).y + cell(0).height);
    const holed = flat("count-from-cases");
    expect(labels(figures(holed, { names: true }), "flat-name")).toHaveLength(
      holed.sheet.rows * holed.sheet.cols - holed.sheet.holes.size,
    );
    // The names lie under every mark.
    const both = figures(key, { names: true, highlights: ["A1"] });
    expect(both.at(-1)?.look).toBe("mark highlight");
  });
});

describe("the solver's lines under the flat panel", () => {
  const layer = (state: State, layers: Answers<State, Move>["layers"]): number =>
    layerOf(layers, state);

  test("are none until a lesson's step or the tutor asks", () => {
    expect(shownLines(key, stateAfter(key), nothing, layer, "en")).toEqual([]);
  });

  test("say the distance and the graph, the tutor's answers before the step's", () => {
    const answers = solved(written("positions-key"), stateAfter(key));
    const step = { ...lesson([], key), solver: { ...answers, shows: ["distance" as const] } };
    const said = shownLines(
      key,
      stateAfter(key),
      { lesson: step, showing: undefined },
      layer,
      "en",
    );
    // The key of a goal of things is read off the sheet: no move of the strip gives it.
    expect(said).toEqual(["No move here gives the answer: it is read off the sheet."]);
    const showing = { solver: { answers, shows: new Set(["distance", "graph"] as const) } };
    const both = shownLines(key, stateAfter(key), { lesson: undefined, showing }, layer, "ru");
    expect(both).toHaveLength(2);
  });

  test("find the layer of a state that shows a count as that of the state without it", () => {
    const row = { ...written("positions-riddle"), operations: { choose: {}, count_from: {} } };
    const scene = read(row);
    const counted = stateAfter(scene, { count_from: { end: "right" } });
    const answers = solved(row, counted);
    expect(answers.distance).toBe(1);
    const showing = { solver: { answers, shows: new Set(["graph"] as const) } };
    const asked = { lesson: undefined, showing };
    const seen: number[] = [];
    const kept = (state: State, layers: Answers<State, Move>["layers"]): number => {
      seen.push(layerOf(layers, state));
      return seen.at(-1) as number;
    };
    expect(shownLines(scene, counted, asked, kept, "en")).toEqual(
      shownLines(scene, stateAfter(scene), asked, kept, "en"),
    );
    expect(seen).toEqual([0, 0]);
  });
});
