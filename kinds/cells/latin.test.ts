// A square to fill, by the kind as the registry assembles it: the "?" and the frames of the sheet,
// the row of options with its fills and the candidates of a cell, and the goal of a latin square on the core
// of constraints; the key of each task of the topic of rows and columns, held to its vector; and
// the schema held to the reading by Ajv where the vectors leave it.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { candidates, candidatesOf, fill, filledOf, leftAt } from "./fill.ts";
import { cells } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { latin, latinProblem } from "./latin.ts";
import { registry } from "./registry.ts";
import { cellAt, readSheet, type Sheet, type State } from "./sheet.ts";

const at = { version: 0, seed: "0" };

function read(input: unknown): Scene {
  const r = cells.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
}

const errors = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};

const sheetErrors = (sheet: unknown) => errors({ sheet, operations: {} });

const sheetOf = (value: unknown): Sheet => {
  const found: { path: string; message: string }[] = [];
  const sheet = readSheet(value, "/sheet", found);
  if (sheet === undefined) throw new Error(JSON.stringify(found));
  return sheet;
};

const proof = (input: unknown) => proofJson(prove(cells, input, "0")) as Record<string, Json>;

const play = (scene: Scene, state: State, move: Move) => {
  const played = cells.play(scene, state, move, at);
  return played.ok ? played.state : played.reason;
};

const vector = (name: string) =>
  JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")) as {
    readonly scene: { readonly sheet: Record<string, unknown> };
    readonly proof: { readonly key: Json; readonly witness: Record<string, Json> };
  };

const animals = { owl: { picture: "owl" }, fox: { picture: "fox" }, rabbit: { picture: "rabbit" } };
const box = ["owl", "fox", "rabbit"];

/** The square of the lesson's key: an owl, a fox and a rabbit, the "?" on B2. */
const keySheet = {
  rows: 3,
  cols: 3,
  things: animals,
  holds: { A1: "owl", A2: "fox", B3: "owl", C1: "rabbit" },
  asked: "B2",
};

const square = (sheet: unknown, operations: unknown = { fill: { box } }) => ({
  sheet,
  operations,
  goal: { latin: {} },
});

const digits = { one: { card: 1 }, two: { card: 2 }, three: { card: 3 } };
const numbers = ["one", "two", "three"];

describe("the kind", () => {
  test("has the fills, the candidates and the goal of a latin square in its registry", () => {
    expect(registry.operations.map((op) => op.name)).toEqual(
      expect.arrayContaining(["fill", "candidates"]),
    );
    expect(registry.goals.map((goal) => goal.name)).toContain("latin");
  });

  test("reads the pictures the crossings of the topic draw", () => {
    const names = ["glasses", "shoe", "backpack", "ring", "button", "aeroplane", "kiwi"];
    const things = Object.fromEntries(names.map((picture) => [picture, { picture }]));
    expect(sheetErrors({ rows: 1, cols: 1, things })).toEqual([]);
    expect(sheetErrors({ rows: 1, cols: 1, things: { dragon: { picture: "dragon" } } })).toEqual([
      { path: "/sheet/things/dragon/picture", message: "a picture of the set" },
    ]);
  });
});

describe("the tasks of the topic of rows and columns", () => {
  // Each task's key as the module gives it: an option's thing by its part, a number as it is.
  test.each([
    ["bugs-middle-right", ["thing-ladybird"]],
    ["farm-four", ["thing-goat"]],
    ["four-fruit-gap", ["thing-lemon"]],
    ["fruit-fill-first", ["thing-peach"]],
    ["heart-in-corner", ["thing-heart"]],
    ["moon-square-triangle", ["thing-triangle"]],
    ["pond-four", ["thing-turtle"]],
    ["shapes-four", ["thing-star"]],
    ["sun-cloud-star", ["thing-cloud"]],
    ["toys-bottom-row", ["thing-bell"]],
    ["digits-four-corner", 2],
    ["digits-middle", 1],
    ["digits-two-steps", 1],
    ["frame-five-column", 1],
    ["frame-of-five", 2],
    ["frame-of-six-four", 2],
    ["frame-row-left", 2],
    ["clothes-meet", ["thing-scarf"]],
    ["duck-snail-meet", ["thing-bee"]],
    ["garden-meet", ["thing-pepper"]],
    ["vehicles-meet", ["thing-scooter"]],
    // The scenes of the lesson, by its brief.
    ["riddle", ["thing-star"]],
    ["key", ["thing-rabbit"]],
    ["fork", ["thing-balloon"]],
    // The scenes of the lesson of grade 3, and its tasks solved alone.
    ["3-riddle", ["thing-circle"]],
    ["3-key", 2],
    ["3-fork", 1],
    ["toy-car-park", ["thing-bicycle"]],
    ["pool-lockers", 3],
    ["magnet-board", 1],
    ["number-quilt", 3],
  ] as const)("%s has its key in its vector", (name, key) => {
    expect(vector(`rows-and-columns-${name}`).proof.key).toEqual(key);
  });

  test("a frame of a sum takes a try where the sum alone would take a thing twice", () => {
    const steps = vector("rows-and-columns-frame-row-left").proof.witness.steps as Record<
      string,
      Json
    >[];
    expect(steps.find((step) => step.tried !== undefined)).toEqual({
      cell: "A2",
      lost: [2],
      left: [1],
      tried: [
        { cell: "A1", lost: [2, 3], left: [1], by: ["row-A"] },
        { cell: "A3", lost: [2, 3], left: [], by: ["row-A", "frame-f1"] },
      ],
    });
  });
});

describe("the members of a square on the sheet", () => {
  const frame = (frameCells: string[], more: object = {}) => ({
    id: "f1",
    cells: frameCells,
    sum: 3,
    ...more,
  });

  test("are the cell asked and the frames, each frame's cells in reading order", () => {
    const sheet = sheetOf({
      rows: 3,
      cols: 3,
      things: digits,
      holds: { A1: "one" },
      asked: "B2",
      frames: [
        { id: "f1", cells: ["B3", "B2"], sum: 5 },
        { id: "down", cells: ["A1", "B1", "C1"], sum: 6 },
      ],
    });
    expect(sheet.asked).toBe(4);
    expect(sheet.frames).toEqual([
      { id: "f1", cells: [4, 5], sum: 5 },
      { id: "down", cells: [0, 3, 6], sum: 6 },
    ]);
    const column = sheetOf({ rows: 2, cols: 1, things: digits, frames: [frame(["A1", "B1"])] });
    expect(column.frames?.[0]?.cells).toEqual([0, 1]);
  });

  test("leave a sheet without them as it was, with no member", () => {
    const sheet = sheetOf({ rows: 1, cols: 1 });
    expect(Object.hasOwn(sheet, "asked")).toBe(false);
    expect(Object.hasOwn(sheet, "frames")).toBe(false);
  });

  test('name a "?" off the sheet, on a hole or on a thing', () => {
    const empty = 'the "?" stands on an empty cell: no hole, and no thing there';
    expect(sheetErrors({ rows: 1, cols: 2, asked: "B1" })).toEqual([
      { path: "/sheet/asked", message: "no cell B1 on a sheet of 1 × 2" },
    ]);
    expect(sheetErrors({ rows: 1, cols: 2, holes: ["A1"], asked: "A1" })).toEqual([
      { path: "/sheet/asked", message: empty },
    ]);
    expect(sheetErrors({ ...keySheet, asked: "A1" })).toEqual([
      { path: "/sheet/asked", message: empty },
    ]);
  });

  test("name a frame that is no run of cells, lies over a hole or has no ID", () => {
    const framed = (frames: unknown, more: object = {}) =>
      sheetErrors({ rows: 2, cols: 3, things: digits, frames, ...more });
    const run = "cells in one row or one column, each beside the next";
    // The last cell of a row and the first of the next are no neighbours.
    for (const frameCells of [
      ["A3", "B1"],
      ["A1", "A3"],
      ["A1", "B2"],
    ]) {
      expect(framed([frame(frameCells)]), frameCells.join()).toEqual([
        { path: "/sheet/frames/0/cells", message: run },
      ]);
    }
    expect(framed([frame(["A1", "A2"])], { holes: ["A2"] })).toEqual([
      { path: "/sheet/frames/0/cells/1", message: "a frame over a hole" },
    ]);
    expect(framed([frame(["A1", "A2"], { id: "F1" })])).toEqual([
      { path: "/sheet/frames/0/id", message: "an ID, kebab-case" },
    ]);
    expect(framed([frame(["A1", "A2"], { id: "a-frame-too-long" })])).toEqual([
      { path: "/sheet/frames/0/id", message: "an ID of at most 12 characters" },
    ]);
    expect(framed([])).toEqual([
      { path: "/sheet/frames", message: "an array of at least 1 items" },
    ]);
    expect(framed(["f1"])).toEqual([{ path: "/sheet/frames/0", message: "an object" }]);
    expect(sheetErrors({ rows: 1, cols: 2, frames: [frame(["A1", "A2"])] })).toEqual([
      { path: "/sheet/frames", message: "frames on a sheet whose things are all cards of numbers" },
    ]);
  });
});

describe("a fill", () => {
  const scene = read(square(keySheet));
  const start = cells.start(scene);
  const put = (state: State, cell: unknown, thing: unknown) =>
    play(scene, state, { fill: { at: cell, thing } } as Move);

  test("starts with nothing put, and puts a thing of the box on an empty cell or the ?", () => {
    expect(start).toEqual({ marks: {}, filled: {} });
    expect(put(start, "A3", "rabbit")).toEqual({ marks: {}, filled: { A3: "rabbit" } });
    expect(put(start, "B2", "fox")).toEqual({ marks: {}, filled: { B2: "fox" } });
  });

  test("puts a thing in place of the one before, and the same thing again changes nothing", () => {
    const once = put(start, "B2", "fox") as State;
    expect(put(once, "B2", "rabbit")).toEqual({ marks: {}, filled: { B2: "rabbit" } });
    expect(put(once, "B2", "fox")).toBe(once);
  });

  test("keeps the cells in reading order whatever the order of the moves", () => {
    const later = put(put(start, "C3", "fox") as State, "A3", "rabbit") as State;
    expect(Object.keys(later.filled as object)).toEqual(["A3", "C3"]);
    expect(later).toEqual(put(put(start, "A3", "rabbit") as State, "C3", "fox"));
  });

  test("refuses a cell the sheet gives, no cell of the sheet and a thing out of the box", () => {
    expect(put(start, "A1", "fox")).toBe("given");
    expect(put(start, "D1", "fox")).toBe("no-cell");
    expect(put(start, 5, "fox")).toBe("no-cell");
    expect(put(start, "B2", "bell")).toBe("not-in-box");
    expect(put(start, "B2", undefined)).toBe("not-in-box");
    expect(play(scene, start, { fill: "B2" } as Move)).toBe("no-cell");
    expect(play(scene, start, { fill: { at: "B2", thing: "fox", more: 1 } } as Move)).toBe(
      "no-cell",
    );
    const holed = read({
      sheet: { rows: 1, cols: 3, things: animals, holes: ["A2"] },
      operations: { fill: { box } },
    });
    expect(play(holed, cells.start(holed), { fill: { at: "A2", thing: "owl" } } as Move)).toBe(
      "no-cell",
    );
  });

  test("takes a thing twice in a line: the kind gives no verdict", () => {
    expect(put(start, "B1", "owl")).toEqual({ marks: {}, filled: { B1: "owl" } });
  });

  test("counts what a state from outside puts on no cell to fill, or of no thing of the box, as none", () => {
    const sheet = scene.sheet;
    const filled = (value: Json) => [...filledOf(sheet, box, { marks: {}, filled: value })];
    expect(filled({ A3: "rabbit", A1: "fox", Z9: "fox", B1: "bell", B2: 3, C2: "owl" })).toEqual([
      [cellAt(sheet, "A3"), "rabbit"],
      [cellAt(sheet, "C2"), "owl"],
    ]);
    expect(filled(["A3"])).toEqual([]);
    expect(filledOf(sheet, box, { marks: {} }).size).toBe(0);
  });

  test("writes anew a state from outside that the same thing again would leave as it came", () => {
    const outside = { marks: {}, filled: { B2: "rabbit", A1: "fox", ZZ: 3 } };
    expect(put(outside, "B2", "rabbit")).toEqual({ marks: {}, filled: { B2: "rabbit" } });
    const own = put(start, "B2", "rabbit") as State;
    expect(put(own, "B2", "rabbit")).toBe(own);
  });

  test("lists to the search the fills of the ? alone, so a square's graph is a star", () => {
    expect(cells.moves(scene, start)).toEqual(box.map((thing) => ({ fill: { at: "B2", thing } })));
    const noted = put(put(start, "A3", "rabbit") as State, "B2", "fox") as State;
    expect(cells.moves(scene, noted)).toEqual([
      { fill: { at: "B2", thing: "owl" } },
      { fill: { at: "B2", thing: "rabbit" } },
    ]);
    const graph = stateGraph(cells, square(keySheet), "0");
    expect(graph.ok && graph.graph.layers.map((layer) => layer.length)).toEqual([1, 3]);
    const { asked: _asked, ...unasked } = keySheet;
    const free = read({ sheet: unasked, operations: { fill: { box } } });
    expect(cells.moves(free, cells.start(free))).toEqual([]);
  });

  test("needs a box of the sheet's things, each once, and a cell to fill", () => {
    const filling = (operation: unknown, sheet: unknown = keySheet) =>
      errors({ sheet, operations: { fill: operation } });
    expect(filling({})).toEqual([
      { path: "/operations/fill", message: 'the member "box" is missing' },
    ]);
    expect(filling("box")).toEqual([{ path: "/operations/fill", message: "an object" }]);
    expect(filling({ box: [] })).toEqual([
      { path: "/operations/fill/box", message: "an array of 1 to 10 items" },
    ]);
    expect(filling({ box: ["owl", 3, "owl"] })).toEqual([
      { path: "/operations/fill/box/1", message: "the ID of a thing of the sheet's things" },
      { path: "/operations/fill/box/2", message: "a thing twice in the box" },
    ]);
    expect(filling({ box: ["owl"] }, { rows: 1, cols: 1 })).toEqual([
      { path: "/operations/fill/box/0", message: "the ID of a thing of the sheet's things" },
    ]);
  });
});

describe("the candidates of a cell", () => {
  const fork = vector("rows-and-columns-fork").scene;
  const toys = ["bell", "drum", "kite", "balloon"];
  const scene = read(fork);
  const start = cells.start(scene);
  const lay = (state: State, cell: unknown) => play(scene, state, { candidates: { cell } } as Move);

  test("start with none laid, keep one cell at a time and change nothing else", () => {
    expect(start).toEqual({ marks: {}, filled: {}, candidates_at: null });
    const first = lay(start, "B3") as State;
    expect(first).toEqual({ marks: {}, filled: {}, candidates_at: "B3" });
    expect(lay(first, "C3")).toEqual({ marks: {}, filled: {}, candidates_at: "C3" });
    expect(lay(first, "B3")).toBe(first);
  });

  test("refuse a cell the sheet gives, no cell of the sheet and a move of another form", () => {
    expect(lay(start, "C1")).toBe("given");
    expect(lay(start, "E1")).toBe("no-cell");
    expect(play(scene, start, { candidates: {} } as Move)).toBe("no-cell");
    expect(play(scene, start, { candidates: { cell: "B3", thing: "bell" } } as Move)).toBe(
      "no-cell",
    );
  });

  test("count a state's cell that is none to fill as none", () => {
    const of = (value: Json) => candidatesOf(scene.sheet, { marks: {}, candidates_at: value });
    expect(of("B3")).toBe(cellAt(scene.sheet, "B3"));
    expect([of("C1"), of("E1"), of(null), of(7)]).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  test("are what the cell's row and column leave it of the box, in the box's order", () => {
    const left = (state: State, cell: string) =>
      leftAt(scene.sheet, toys, state, cellAt(scene.sheet, cell) as number);
    // The three options of the lesson's fork.
    expect(left(start, "B3")).toEqual(["bell", "balloon"]);
    expect(left(start, "B2")).toEqual(["bell", "kite"]);
    expect(left(start, "C3")).toEqual(["bell"]);
    // A thing put on a cell counts for the others of its lines, never for the cell itself.
    const noted = play(scene, start, { fill: { at: "C3", thing: "bell" } }) as State;
    expect(left(noted, "B3")).toEqual(["balloon"]);
    expect(left(noted, "C3")).toEqual(["bell"]);
  });

  test("are listed to no search: they bring no goal closer", () => {
    expect(candidates.moves(scene.sheet, true, start)).toEqual([]);
    expect(cells.moves(scene, lay(start, "B2") as State)).toEqual(
      toys.map((thing) => ({ fill: { at: "B3", thing } })),
    );
  });

  test("stand beside fill, whose box they are things of, an option's beside the scene's too", () => {
    const why =
      "the scene allows candidates without fill: the candidates of a cell are things of fill's box";
    expect(errors({ sheet: keySheet, operations: { candidates: {} } })).toEqual([
      { path: "/operations/candidates", message: why },
    ]);
    expect(
      errors({ sheet: keySheet, operations: { fill: { box }, candidates: { cell: 1 } } }),
    ).toEqual([
      { path: "/operations/candidates/cell", message: "no member of this name is allowed here" },
    ]);
    const withOptions = (own: object) =>
      errors({
        sheet: keySheet,
        operations: own,
        options: [
          { id: "a", operations: { candidates: {} } },
          { id: "b", operations: {} },
        ],
      });
    expect(withOptions({ fill: { box } })).toEqual([]);
    expect(withOptions({})).toEqual([{ path: "/options/0/operations/candidates", message: why }]);
  });
});

describe("the goal of a latin square", () => {
  test("is a problem of the core: a variable a cell to fill, a line's given things kept out, no two of a line alike", () => {
    const sheet = sheetOf(keySheet);
    const made = latinProblem(sheet, { box, values: [1, 2, 3], digits: false, asked: 4 });
    // A3, B1, the "?" on B2, C2 and C3.
    expect(made.cells).toEqual([2, 3, 4, 7, 8]);
    expect(made.problem.domains).toEqual(made.cells.map(() => [1, 2, 3]));
    expect(made.problem.constraints).toEqual([
      { kind: "out", variable: 0, values: [1, 2] },
      { kind: "out", variable: 1, values: [1] },
      { kind: "out", variable: 2, values: [1] },
      { kind: "distinct", variables: [1, 2] },
      { kind: "out", variable: 3, values: [3] },
      { kind: "out", variable: 4, values: [3] },
      { kind: "distinct", variables: [3, 4] },
      { kind: "out", variable: 1, values: [1, 3] },
      { kind: "out", variable: 2, values: [2] },
      { kind: "out", variable: 3, values: [2] },
      { kind: "distinct", variables: [2, 3] },
      { kind: "out", variable: 0, values: [1] },
      { kind: "out", variable: 4, values: [1] },
      { kind: "distinct", variables: [0, 4] },
    ]);
    expect(made.clues).toEqual([
      ...["row-A", "row-B", "row-B", "row-B", "row-C", "row-C", "row-C"],
      ...["column-1", "column-2", "column-2", "column-2", "column-3", "column-3", "column-3"],
    ]);
  });

  test("gives a frame the sum its cells to fill add up to, the numbers given taken off", () => {
    const sheet = sheetOf({
      rows: 3,
      cols: 3,
      things: digits,
      holds: { A1: "three", B1: "one", B2: "two" },
      asked: "C3",
      frames: [
        { id: "f1", cells: ["A1", "A2"], sum: 5 },
        { id: "f2", cells: ["B1", "B2"], sum: 3 },
      ],
    });
    const made = latinProblem(sheet, { box: numbers, values: [1, 2, 3], digits: true, asked: 8 });
    // A2 is the first cell to fill; the frame the sheet fills whole is no clue.
    expect(made.problem.constraints.filter((c) => c.kind === "sum")).toEqual([
      { kind: "sum", variables: [0], total: 2 },
    ]);
    expect(made.clues.at(-1)).toBe("frame-f1");
  });

  test("answers the thing on the ? by its part, with the derivation, a cell and its lines", () => {
    expect(proof(square(keySheet))).toEqual({
      key: ["thing-rabbit"],
      asks: "parts",
      witness: {
        at: "B2",
        steps: [
          { cell: "A3", lost: ["owl", "fox"], left: ["rabbit"], by: ["row-A"] },
          { cell: "B1", lost: ["owl", "rabbit"], left: ["fox"], by: ["row-B", "column-1"] },
          { cell: "B2", lost: ["owl", "fox"], left: ["rabbit"], by: ["row-B"] },
          { cell: "C2", lost: ["fox", "rabbit"], left: ["owl"], by: ["row-C", "column-2"] },
          { cell: "C3", lost: ["owl", "rabbit"], left: ["fox"], by: ["row-C"] },
        ],
      },
    });
  });

  test("answers a number where the things of the box are cards of numbers, whatever their order", () => {
    const sheet = {
      rows: 3,
      cols: 3,
      things: digits,
      holds: { A1: "one", A2: "two" },
      asked: "A3",
    };
    const told = proof(square(sheet, { fill: { box: ["three", "one", "two"] } }));
    expect(told).toMatchObject({ key: 3, asks: "value", witness: { at: "A3" } });
    expect((told.witness as { steps: Json[] }).steps[0]).toEqual({
      cell: "A3",
      lost: [1, 2],
      left: [3],
      by: ["row-A"],
    });
    // A box of a card and a picture is a box of things: the key is a part.
    const mixed = {
      rows: 2,
      cols: 2,
      things: { one: { card: 1 }, owl: { picture: "owl" } },
      holds: { A1: "one" },
      asked: "B2",
    };
    expect(proof(square(mixed, { fill: { box: ["owl", "one"] } })).key).toEqual(["thing-one"]);
  });

  test("is met where the ? holds the thing and no row or column holds a thing twice", () => {
    const scene = read(square(keySheet));
    const meets = (filled: Json) => cells.meets(scene, { marks: {}, filled });
    expect(meets({ B2: "rabbit" })).toBe(true);
    expect(meets({ A3: "rabbit", B1: "fox", B2: "rabbit", C2: "owl", C3: "fox" })).toBe(true);
    expect(meets({})).toBe(false);
    expect(meets({ B2: "fox" })).toBe(false);
    // The rabbit on the "?", and an owl beside the owl of row B; a rabbit under the "?".
    expect(meets({ B2: "rabbit", B1: "owl" })).toBe(false);
    expect(meets({ B2: "rabbit", C2: "rabbit" })).toBe(false);
    expect(cells.meets(scene, { marks: {} })).toBe(false);
    expect(latin.meets(scene.sheet, scene.goal?.options as never, { marks: {}, filled: 3 })).toBe(
      false,
    );
  });

  test("holds a frame filled whole to its sum, as a line to its things", () => {
    const scene = read(vector("rows-and-columns-frame-of-five").scene);
    const meets = (filled: Json) => cells.meets(scene, { marks: {}, filled });
    expect(meets({ B2: "two" })).toBe(true);
    expect(meets({ B2: "two", A2: "three" })).toBe(true);
    // A 1 over the "?": no line holds a number twice, and the frame adds up to 3, not 5.
    expect(meets({ B2: "two", A2: "one" })).toBe(false);
  });

  test("refuses a parameter, a scene with no fill and a sheet that asks no cell", () => {
    expect(errors({ ...square(keySheet), goal: { latin: { at: "B2" } } })).toEqual([
      { path: "/goal/latin/at", message: "no member of this name is allowed here" },
    ]);
    expect(errors(square(keySheet, {}))).toEqual([
      {
        path: "/goal/latin",
        message: "the scene allows no operation fill, whose box fills the square",
      },
    ]);
    // A fill that does not read has its own error, and the goal names no fault of the square.
    expect(errors(square(keySheet, { fill: {} }))).toEqual([
      { path: "/operations/fill", message: 'the member "box" is missing' },
      { path: "/goal/latin", message: "parameters the kind cannot read" },
    ]);
    const { asked: _asked, ...unasked } = keySheet;
    expect(errors(square(unasked))).toEqual([
      { path: "/goal/latin", message: 'the sheet asks no cell: the goal answers what goes on "?"' },
    ]);
  });

  test("refuses a sheet that is no square of the box, with a hole or with a thing out of the box", () => {
    const fault = (sheet: object, boxed: string[] = box) =>
      errors(square(sheet, { fill: { box: boxed } })).map((error) => error.message);
    expect(fault({ ...keySheet, rows: 4 })).toEqual([
      "a square of as many rows and columns as the box has things: a sheet of 4 × 3 and a box of 3",
    ]);
    expect(fault(keySheet, ["owl", "fox"])).toEqual([
      "a square of as many rows and columns as the box has things: a sheet of 3 × 3 and a box of 2",
    ]);
    expect(fault({ ...keySheet, holes: ["C3"] })).toEqual([
      "a hole in the square: every row and column holds each thing",
    ]);
    const more = { ...animals, bee: { picture: "bee" } };
    expect(fault({ ...keySheet, things: more, holds: { A1: "bee" } })).toEqual([
      "A1 holds bee, no thing of the box: a line holds each thing of the box once",
    ]);
    expect(fault({ ...keySheet, holds: { A1: "owl", C1: "owl" } })).toEqual([
      "column-1 gives owl twice",
    ]);
    const twins = { one: { card: 1 }, uno: { card: 1, dots: true } };
    expect(
      fault({ rows: 2, cols: 2, things: twins, holds: { A1: "one" }, asked: "B2" }, ["one", "uno"]),
    ).toEqual(["one and uno of the box look alike: a line would show one look twice"]);
    // Two cards of one number beside a picture, and two things of one picture, are alike too.
    const three = { rows: 3, cols: 3, asked: "C3" };
    expect(
      fault({ ...three, things: { ...twins, owl: { picture: "owl" } } }, ["owl", "one", "uno"]),
    ).toEqual(["one and uno of the box look alike: a line would show one look twice"]);
    const owls = { ...animals, bird: { picture: "owl" } };
    expect(fault({ ...three, things: owls }, ["owl", "fox", "bird"])).toEqual([
      "owl and bird of the box look alike: a line would show one look twice",
    ]);
    // A picture that faces us is another look.
    const faced = { ...animals, bird: { picture: "owl", faces: "us" } };
    expect(
      fault({ ...three, things: faced, holds: { A1: "owl", B2: "owl" } }, ["owl", "fox", "bird"]),
    ).toEqual([]);
  });

  test("refuses a square no filling fits, one that leaves the ? open, and one past the core's limit", () => {
    const fault = (sheet: object, boxed: string[] = box) =>
      errors(square(sheet, { fill: { box: boxed } })).map((error) => error.message);
    expect(fault({ ...keySheet, holds: { A1: "owl", A2: "fox", B3: "rabbit" } })).toEqual([
      "a square some filling fits: no filling holds each thing once in every line",
    ]);
    expect(fault({ ...keySheet, holds: { A1: "owl" } })).toEqual([
      'a square that tells the thing on "?": two fillings that fit differ there',
    ]);
    // The lines alone admit a filling; the frame, 3 given of a sum of 2, admits none.
    const digits = { one: { card: 1 }, two: { card: 2 }, three: { card: 3 } };
    const framed = {
      rows: 3,
      cols: 3,
      things: digits,
      holds: { A1: "three" },
      asked: "B2",
      frames: [{ id: "f1", cells: ["A1", "A2"], sum: 2 }],
    };
    expect(fault(framed, ["one", "two", "three"])).toEqual([
      "a square some filling fits: no filling holds each thing once in every line and each frame's sum",
    ]);
    // Row F leaves its last cell the sixth thing, which column 6 gives: the search fills the five
    // rows above every way before it finds that none fits.
    const six = ["a", "b", "c", "d", "e", "f"];
    const sheet = {
      rows: 6,
      cols: 6,
      things: Object.fromEntries(six.map((id, i) => [id, { card: i + 1 }])),
      holds: { F1: "a", F2: "b", F3: "c", F4: "d", F5: "e", A6: "f" },
      asked: "B2",
    };
    expect(fault(sheet, six)).toEqual([
      "a square the core of constraints decides within its limit of work",
    ]);
  });
});

describe("the schema of the kind", () => {
  const schema = JSON.parse(readFileSync(new URL("./cells.schema.json", import.meta.url), "utf8"));
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(schema);
  const sceneValid = ajv.compile({ $ref: schema.$id });
  const moveValid = ajv.compile({ $ref: `${schema.$id}#/$defs/move` });
  const stateValid = ajv.compile({ $ref: `${schema.$id}#/$defs/state` });
  const keyValid = ajv.compile({ $ref: `${schema.$id}#/$defs/key` });

  test("takes a square with its frames and refuses the members the reading refuses", () => {
    const framed = (more: object) => ({
      sheet: { rows: 3, cols: 3, things: digits, asked: "B2", ...more },
      operations: { fill: { box: numbers }, candidates: {} },
      goal: { latin: {} },
    });
    expect(sceneValid(framed({ frames: [{ id: "f1", cells: ["A2", "B2"], sum: 5 }] }))).toBe(true);
    for (const more of [
      { asked: "b2" },
      { frames: [] },
      { frames: [{ id: "f1", cells: ["A2"], sum: 5 }] },
      { frames: [{ id: "f1", cells: ["A2", "A2"], sum: 5 }] },
      { frames: [{ id: "f1", cells: ["A2", "B2"], sum: 0 }] },
      { frames: [{ id: "F1", cells: ["A2", "B2"], sum: 5 }] },
      { frames: [{ id: "f1", cells: ["A2", "B2"] }] },
      { frames: [{ id: "f1", cells: ["A2", "B2"], sum: 5, more: 1 }] },
    ]) {
      expect(sceneValid(framed(more)), JSON.stringify(more)).toBe(false);
    }
  });

  test("takes the box of fill and refuses one empty, with a thing twice, or parameters more", () => {
    const allowing = (operations: unknown, goal: unknown = {}) => ({
      sheet: keySheet,
      operations,
      goal: { latin: goal },
    });
    expect(sceneValid(allowing({ fill: { box } }))).toBe(true);
    for (const operations of [
      { fill: {} },
      { fill: { box: [] } },
      { fill: { box: ["owl", "owl"] } },
      { fill: { box, more: 1 } },
      { fill: { box }, candidates: { cell: "B2" } },
    ]) {
      expect(sceneValid(allowing(operations)), JSON.stringify(operations)).toBe(false);
    }
    expect(sceneValid(allowing({ fill: { box } }, { at: "B2" }))).toBe(false);
  });

  test("refuses the candidates without fill among the scene's own operations alone", () => {
    expect(sceneValid({ sheet: keySheet, operations: { candidates: {} } })).toBe(false);
    expect(
      sceneValid({
        sheet: keySheet,
        operations: { fill: { box } },
        options: [
          { id: "a", operations: { candidates: {} } },
          { id: "b", operations: {} },
        ],
      }),
    ).toBe(true);
  });

  test("takes the moves, the members of the state and the key, a part or a number", () => {
    expect(moveValid({ fill: { at: "B2", thing: "rabbit" } })).toBe(true);
    expect(moveValid({ fill: { at: "B2" } })).toBe(false);
    expect(moveValid({ fill: { at: "B2", thing: "rabbit", more: 1 } })).toBe(false);
    expect(moveValid({ candidates: { cell: "C3" } })).toBe(true);
    expect(moveValid({ candidates: {} })).toBe(false);
    expect(stateValid({ marks: {}, filled: { B2: "rabbit" }, candidates_at: "C3" })).toBe(true);
    expect(stateValid({ marks: {}, filled: {}, candidates_at: null })).toBe(true);
    expect(stateValid({ marks: {}, filled: { b2: "rabbit" } })).toBe(false);
    expect(stateValid({ marks: {}, filled: { B2: 3 } })).toBe(false);
    expect(stateValid({ marks: {}, candidates_at: 3 })).toBe(false);
    expect(keyValid(["thing-rabbit"])).toBe(true);
    expect(keyValid(2)).toBe(true);
  });

  test("stands on no card: the ? would not turn with it", () => {
    expect(errors({ sheet: { rows: 2, cols: 2, asked: "A1" }, operations: { card: {} } })).toEqual([
      {
        path: "/operations/card",
        message: "a cell asked on the sheet: a card shows colours, numbers, signs and holes",
      },
    ]);
  });

  test("names the operations of a square that no card stands beside", () => {
    expect(fill.name).toBe("fill");
    for (const name of ["fill", "candidates"]) {
      expect(
        errors({ sheet: { rows: 1, cols: 1 }, operations: { card: {}, [name]: {} } }).map(
          (error) => error.message,
        )[0],
      ).toContain(`the scene allows ${name} beside card`);
    }
  });
});

describe("the key of the lesson of rows and columns of grade 3", () => {
  const given = vector("rows-and-columns-3-key").scene;

  test("has one filling, and only by the sum of its frame", () => {
    const { frames: _, ...open } = given.sheet;
    expect(errors({ ...given, sheet: open })).toEqual([
      {
        path: "/goal/latin",
        message: 'a square that tells the thing on "?": two fillings that fit differ there',
      },
    ]);
    const steps = vector("rows-and-columns-3-key").proof.witness.steps as Record<string, Json>[];
    // Every cell to fill ends with one thing left: the square has no other filling.
    const last = new Map(steps.map((step) => [step.cell, step.left]));
    expect([...last.values()].every((left) => (left as Json[]).length === 1)).toBe(true);
    expect(last.size).toBe(9);
  });

  test("is met by the whole square, and by no square with the frame turned round", () => {
    const scene = read(given);
    const filled = {
      ...{ A1: "three", A2: "four", B1: "four", B2: "two", B4: "three" },
      ...{ C2: "three", C4: "two", D1: "two", D4: "four" },
    };
    expect(cells.meets(scene, { marks: {}, filled } as State)).toBe(true);
    const turned = { ...filled, B1: "two", B2: "four" };
    expect(cells.meets(scene, { marks: {}, filled: turned } as State)).toBe(false);
  });
});
