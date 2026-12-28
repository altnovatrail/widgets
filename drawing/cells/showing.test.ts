// What the tutor's showings lay on the sheet, worked out in Node: the parts a move acts on, the
// outcomes and the best path as marks, the layer a state lies in, and the bar's words.
import { expect, test } from "vitest";
import { cells } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import type { State } from "../../kinds/cells/sheet.ts";
import type { Answers } from "../../shell/widget.ts";
import { picture } from "./picture.ts";
import { barLines, distanceLine, layerOf, moveParts, solverLines, solverMarks } from "./showing.ts";
import { text } from "./text.ts";

const read = cells.read({
  sheet: { rows: 2, cols: 3 },
  operations: { fold: { color: "red" }, paint: { color: "red" }, paper: {} },
});
if (!read.ok) throw new Error("the scene of the tests is the kind's");
const scene: Scene = read.scene;
const blank: State = { marks: {} };
const shown = picture(scene, blank);
const red = (names: readonly string[]): State => ({
  marks: Object.fromEntries(names.map((cell) => [cell, { color: "red" }])),
});

test("a move acts on the line it folds along, the cell it paints, punches or goes to, or the cells a cut parts", () => {
  expect(moveParts(shown, { fold: { line: "v1" } })).toEqual(["v1"]);
  expect(moveParts(shown, { paint: { cell: "B2" } })).toEqual(["B2"]);
  expect(moveParts(shown, { paper: { fold: { line: "h1", lay: "top" } } })).toEqual(["h1"]);
  expect(moveParts(shown, { paper: { punch: { cell: "A3" } } })).toEqual(["A3"]);
  expect(moveParts(shown, { step: { to: "A2" } })).toEqual(["A2"]);
  expect(moveParts(shown, { paint: { cell: "Z9" } })).toEqual([]);
  expect(moveParts(shown, { paper: {} })).toEqual([]);
  expect(moveParts(shown, { polyomino: { lay: { cells: ["A1", "B1", "Z9"] } } })).toEqual([
    "A1",
    "B1",
  ]);
  expect(moveParts(shown, { polyomino: { lift: { cell: "B2" } } })).toEqual(["B2"]);
  // A cut acts on the cells either side of its side, those on the sheet.
  expect(moveParts(shown, { cut: { side: "v1:B" } })).toEqual(["B1", "B2"]);
  expect(moveParts(shown, { cut: { side: "h1:3" } })).toEqual(["A3", "B3"]);
  expect(moveParts(shown, { cut: { side: "h0:2" } })).toEqual(["A2"]);
  expect(moveParts(shown, { cut: { side: "v3:A" } })).toEqual(["A3"]);
});

test("a sieve's move acts on the cell whose number it counts out by, on a table alone", () => {
  const table = cells.read({
    sheet: { rows: 2, cols: 3, numbers: { first: 5 } },
    operations: { sieve: { by: [6, 10] } },
  });
  if (!table.ok) throw new Error("the table of the test is the kind's");
  const numbered = picture(table.scene, blank);
  expect(moveParts(numbered, { sieve: { by: 6 } })).toEqual(["A2"]);
  expect(moveParts(numbered, { sieve: { by: 10 } })).toEqual(["B3"]);
  expect(moveParts(numbered, { sieve: { by: 11 } })).toEqual([]);
  // A width below the table's first number has no cell: it acts on the numbers it goes into.
  expect(moveParts(numbered, { sieve: { by: 3 } })).toEqual(["A2", "B2"]);
  expect(moveParts(shown, { sieve: { by: 6 } })).toEqual([]);
});

const answers: Answers<State, Move> = {
  asks: "fewest",
  distance: 2,
  nearest: 2,
  next: [
    { move: { fold: { line: "v1" } }, state: red(["A1"]), distance: 2, outcome: "same" },
    { move: { paint: { cell: "A1" } }, state: red(["A1"]), distance: 1, outcome: "closer" },
    { move: { paint: { cell: "B3" } }, state: red(["B3"]), distance: 3, outcome: "farther" },
    {
      move: { paper: { punch: { cell: "A1" } } },
      state: blank,
      distance: null,
      outcome: "unreachable",
    },
    {
      move: { paper: { punch: { cell: "B3" } } },
      state: blank,
      distance: null,
      outcome: "unreachable",
    },
  ],
  best: [
    { move: { paint: { cell: "A1" } }, state: red(["A1"]) },
    { move: { fold: { line: "v1" } }, state: red(["A1", "A2"]) },
    { move: { paint: { cell: "A1" } }, state: red(["A1", "A2"]) },
  ],
  layers: [
    [{ state: blank, distance: 2 }],
    [
      { state: red(["A1"]), distance: 1 },
      { state: red(["B3"]), distance: 3 },
    ],
  ],
};

test("marks each part with the best outcome of the moves on it, and the path's places", () => {
  expect(solverMarks(shown, answers, new Set(["outcomes"]))).toEqual([
    { id: "v1", kind: "outcome same" },
    { id: "A1", kind: "outcome closer" },
    { id: "B3", kind: "outcome farther" },
  ]);
  expect(solverMarks(shown, answers, new Set(["best_path"]))).toEqual([
    { id: "A1", kind: "path", label: "1 3" },
    { id: "v1", kind: "path", label: "2" },
  ]);
  expect(solverMarks(shown, answers, new Set(["distance", "graph"]))).toEqual([]);
});

test("finds the layer a state lies in, by its key, and none for a state the graph lacks", () => {
  expect(layerOf(answers.layers, { marks: { B3: { color: "red" } } })).toBe(1);
  expect(layerOf(answers.layers, blank)).toBe(0);
  expect(layerOf(answers.layers, red(["C1"]))).toBe(-1);
});

test("says the distance and the layers' counts, the state's layer bracketed", () => {
  const said = text("en");
  expect(solverLines(said, answers, { distance: true, graph: true }, 1)).toEqual([
    "Moves to the goal: 2",
    "States by moves from the start: 1 · [2]",
  ]);
  expect(
    solverLines(said, { ...answers, distance: null }, { distance: true, graph: false }, -1),
  ).toEqual([said.unreachable]);
  expect(solverLines(said, undefined, { distance: true, graph: true }, 0)).toEqual([]);
  expect(solverLines(said, answers, { distance: false, graph: false }, 0)).toEqual([]);
});

test("says the distance in the words of what the key asks, a best lost apart from a goal lost", () => {
  for (const lang of ["en", "ru"] as const) {
    const said = text(lang);
    const at = (
      asks: Answers<State, Move>["asks"],
      distance: number | null,
      nearest: number | null,
    ) => distanceLine(said, { ...answers, asks, distance, nearest });
    expect(at("fewest", 0, 0)).toBe(said.distance(0));
    expect(at("paths", 3, 3)).toBe(said.distance(3));
    expect(at("fewest", null, null)).toBe(said.unreachable);
    expect(at("count", 0, 0)).toBe(said.counted(0));
    expect(at("count", 2, 2)).toBe(said.counted(2));
    expect(at("count", null, null)).toBe(said.noneCounted);
    // A key read off the scene stands where no move reaches it.
    expect(at("parts", null, null)).toBe(said.readOff);
    expect(at("value", null, null)).toBe(said.readOff);
    expect(at("untold", null, null)).toBe(said.readOff);
    expect(at("parts", 1, 1)).toBe(said.distance(1));
    for (const asks of ["max", "min"] as const) {
      expect(at(asks, 0, 0)).toBe(said.best(0));
      expect(at(asks, 2, 0)).toBe(said.best(2));
      expect(at(asks, null, 0)).toBe(said.metShort);
      expect(at(asks, null, 3)).toBe(said.short);
      expect(at(asks, null, null)).toBe(said.unreachable);
    }
    // Each says something of its own, so the learner tells them apart.
    const all = [
      said.distance(0),
      said.distance(2),
      said.unreachable,
      said.counted(0),
      said.counted(2),
      said.noneCounted,
      said.readOff,
      said.best(0),
      said.best(2),
      said.metShort,
      said.short,
    ];
    expect(new Set(all).size).toBe(all.length);
  }
  expect(text("en").metShort).toBe("The goal is met, but its best can no longer be reached.");
  expect(text("ru").counted(0)).toBe("Это состояние — одно из тех, что считают.");
});

test("says the tutor's answers where it showed any, else the step's, the layer looked up for the graph alone", () => {
  const said = text("en");
  const looked: unknown[] = [];
  const here = (layers: unknown) => {
    looked.push(layers);
    return 0;
  };
  const step = { ...answers, distance: 5, shows: ["graph" as const] };
  expect(barLines(said, step, undefined, here)).toEqual([
    "States by moves from the start: [1] · 2",
  ]);
  expect(barLines(said, step, { answers, shows: new Set(["distance"] as const) }, here)).toEqual([
    "Moves to the goal: 2",
    "States by moves from the start: [1] · 2",
  ]);
  expect(looked).toEqual([answers.layers, answers.layers]);
  expect(
    barLines(said, undefined, { answers, shows: new Set(["best_path"] as const) }, here),
  ).toEqual([]);
  expect(barLines(said, undefined, undefined, here)).toEqual([]);
  expect(looked).toHaveLength(2);
});
