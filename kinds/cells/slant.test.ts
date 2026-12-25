// Paper folded aslant: which places a slanting fold gives the cells and how much of each a fold
// leaves, on squares with a middle cell and without; the order of straight and slanting folds, and
// what each fold and punch is refused for; the holes copied across, and how a shape's point turns
// with its layer; the open sheet an option of a fork supposes; the scenes refused, by the schema too;
// the states a report from outside may hold; and the size of the graphs against the kind's limit.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { punchedOf } from "./holes.ts";
import { cells, limit } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { parts } from "./parts.ts";
import { cellName, type State } from "./sheet.ts";
import { coveredQuarters, foldedAslant, onSlant, slantEnds } from "./slant.ts";
import { holesNow, keptOf } from "./unfold.ts";

const at = { version: 0, seed: "0" };
const fold = (line: string, lay = "top") => ({ paper: { fold: { line, lay } } });
const punch = (cell: string) => ({ paper: { punch: { cell } } });
const unfold = { paper: { unfold: {} } };
const suppose = (...holes: readonly unknown[]) => ({ paper: { suppose: { holes } } });

const scene = (rows: number, cols: number, paper: unknown, more: object = {}) => ({
  sheet: { rows, cols },
  view: "flat",
  operations: { paper },
  ...more,
});
const both = { lines: ["d1", "d2"], unfold: true };
const one = { lines: ["d1"], unfold: true };
const stated = (folds: readonly unknown[], cell = "E2") => ({
  goal: { paper_as: { folds, punches: [{ cell }] } },
});

function read(input: unknown): Scene {
  const r = cells.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
}
const errors = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};
function played(s: Scene, ...moves: readonly unknown[]): State | string {
  let state = cells.start(s);
  for (const move of moves) {
    const p = cells.play(s, state, move as Move, at);
    if (!p.ok) return p.reason;
    state = p.state;
  }
  return state;
}
function showing(s: Scene, ...moves: readonly unknown[]): readonly string[] {
  const state = played(s, ...moves);
  if (typeof state === "string") throw new Error(state);
  const kept = keptOf(s.sheet, state);
  if (kept === undefined) throw new Error("no paper");
  return [...holesNow(kept).keys()].sort((a, b) => a - b).map((c) => cellName(s.sheet, c));
}

const ajv = new Ajv2020({ strict: false });
const valid = ajv.compile(
  JSON.parse(readFileSync(new URL("./cells.schema.json", import.meta.url), "utf8")),
);
const quiet = (input: unknown) => valid(input) as boolean;

describe("a slanting fold", () => {
  const square = { r0: 0, c0: 0, n: 3 };
  const whole = [0, 1, 2, 3, 4, 5, 6, 7, 8];

  test("changes the row and the column of each cell of the part laid over", () => {
    expect(foldedAslant(square, 3, whole, "d1", "top")).toEqual([0, 3, 6, 3, 4, 7, 6, 7, 8]);
    expect(foldedAslant(square, 3, whole, "d1", "bottom")).toEqual([0, 1, 2, 1, 4, 5, 2, 5, 8]);
    expect(foldedAslant(square, 3, whole, "d2", "top")).toEqual([8, 5, 2, 7, 4, 5, 6, 7, 8]);
    expect(foldedAslant(square, 3, whole, "d2", "bottom")).toEqual([0, 1, 2, 3, 4, 1, 6, 3, 0]);
  });

  test("leaves a place with no paper bare, and is no line of paper on one side of it", () => {
    expect(foldedAslant(square, 3, [-1, 1, 2, 3, 4, 5, 6, 7, 8], "d1", "top")).toEqual([
      -1, 3, 6, 3, 4, 7, 6, 7, 8,
    ]);
    const triangle = foldedAslant(square, 3, whole, "d1", "top") as number[];
    expect(foldedAslant(square, 3, triangle, "d1", "top")).toBe("no-line");
    expect(foldedAslant(square, 3, triangle, "d1", "bottom")).toBe("no-line");
    expect(foldedAslant(square, 3, whole, "d1", "left")).toBe("no-side");
  });

  test("lies in the square the paper covers, wherever that is on the sheet", () => {
    // The right half of a sheet of 2 by 4, a square of 2.
    const right = { r0: 0, c0: 2, n: 2 };
    expect(foldedAslant(right, 4, [3, 2, 2, 3, 7, 6, 6, 7], "d1", "top")).toEqual([
      6, 2, 2, 6, 7, 6, 6, 7,
    ]);
    expect([2, 3, 6, 7].map((place) => onSlant(right, 4, "d2", place))).toEqual([
      false,
      true,
      true,
      false,
    ]);
  });

  test("covers half of a cell on its line, and both lines a quarter of the middle one", () => {
    const top = [{ line: "d1", lay: "top" }] as const;
    expect(coveredQuarters(square, 3, top, 0)).toEqual(["bottom", "left"]);
    expect(coveredQuarters(square, 3, [{ line: "d1", lay: "bottom" }], 0)).toEqual([
      "top",
      "right",
    ]);
    // Off the line a cell is whole or bare, and off the square there is none.
    expect(coveredQuarters(square, 3, top, 1)).toBeUndefined();
    expect(coveredQuarters(square, 3, top, 3)).toBeUndefined();
    expect(coveredQuarters({ r0: 0, c0: 1, n: 2 }, 3, top, 0)).toBeUndefined();
    const two = [...top, { line: "d2", lay: "top" }] as const;
    expect(coveredQuarters(square, 3, two, 4)).toEqual(["bottom"]);
    expect(coveredQuarters(square, 3, two, 8)).toEqual(["bottom", "left"]);
    expect(coveredQuarters(square, 3, two, 7)).toBeUndefined();
  });

  test("runs from corner to corner, or over the half the other fold left", () => {
    const at = { r0: 0, c0: 2, n: 4 };
    expect(slantEnds(at, "d1", undefined)).toEqual([
      [2, 0],
      [6, 4],
    ]);
    expect(slantEnds(at, "d2", undefined)).toEqual([
      [6, 0],
      [2, 4],
    ]);
    expect(slantEnds(at, "d2", { line: "d1", lay: "top" })).toEqual([
      [4, 2],
      [2, 4],
    ]);
    expect(slantEnds(at, "d1", { line: "d2", lay: "bottom" })).toEqual([
      [2, 0],
      [4, 2],
    ]);
  });
});

describe("paper folded aslant", () => {
  test("opens fold by fold on the holes straight across each fold", () => {
    const s = read(scene(6, 6, both));
    const packet = [fold("d1"), fold("d2"), punch("F3")];
    expect(showing(s, ...packet)).toEqual(["F3"]);
    expect(showing(s, ...packet, unfold)).toEqual(["D1", "F3"]);
    expect(showing(s, ...packet, unfold, unfold)).toEqual(["A4", "C6", "D1", "F3"]);
    // The other order opens over the other line first, on the same four holes.
    const turned = [fold("d2"), fold("d1"), punch("F3")];
    expect(showing(s, ...turned, unfold)).toEqual(["C6", "F3"]);
    expect(showing(s, ...turned, unfold, unfold)).toEqual(["A4", "C6", "D1", "F3"]);
  });

  test("holds a straight fold's square, after every straight line drawn is folded along", () => {
    const s = read(scene(8, 4, { lines: ["h4", "d2"], unfold: true }));
    expect(played(s, fold("d2"))).toBe("no-line");
    const packet = [fold("h4"), fold("d2"), punch("H2")];
    // Across d2 of rows E to H, H2 meets G1; across h4 the two meet A2 and B1.
    expect(showing(s, ...packet, unfold)).toEqual(["G1", "H2"]);
    expect(showing(s, ...packet, unfold, unfold)).toEqual(["A2", "B1", "G1", "H2"]);
    // A sheet that is square already waits for its straight line all the same.
    const four = read(scene(4, 4, { lines: ["v2", "h2", "d1"], unfold: true }));
    expect(played(four, fold("d1"))).toBe("not-given");
    expect(played(four, fold("v2"), fold("d1"))).toBe("no-side");
    expect(played(four, fold("v2", "left"), fold("d1"))).toBe("no-line");
    expect(typeof played(four, fold("v2", "left"), fold("h2"), fold("d1"))).toBe("object");
  });

  test("refuses the fold a scene does not give, and any out of order", () => {
    const s = read(scene(6, 6, both));
    expect(played(s, fold("d1"), fold("d1"))).toBe("no-line");
    expect(played(s, fold("d1", "left"))).toBe("no-side");
    expect(played(s, fold("v3", "left"))).toBe("not-given");
    expect(played(read(scene(6, 6, one)), fold("d2"))).toBe("no-line");
    // With no line drawn no slanting one is given: the learner folds along the grid's own.
    expect(played(read(scene(6, 6, { unfold: true })), fold("d1"))).toBe("no-line");
    expect(played(s, fold("d3"))).toBe("no-line");
  });

  test("takes no punch through half a square", () => {
    const s = read(scene(5, 5, both));
    const folded = [fold("d1"), fold("d2")];
    expect(played(s, fold("d1"), punch("C3"))).toBe("fold-first");
    for (const cell of ["C3", "D2", "E1", "E5"]) {
      expect(played(s, ...folded, punch(cell)), cell).toBe("half-square");
    }
    expect(played(s, ...folded, punch("A3"))).toBe("off-paper");
    expect(showing(s, ...folded, punch("D3"), unfold, unfold)).toEqual(["B3", "C2", "C4", "D3"]);
  });

  test("turns a shape with its layer: across a slanting fold its point goes to the side", () => {
    const star = (turned?: number) => ({
      sign: "star",
      ...(turned === undefined ? {} : { turned }),
    });
    const option = (id: string, punches: object) => ({ id, sheet: { rows: 6, cols: 6, punches } });
    const goal = {
      paper_as: { folds: [{ line: "d1", lay: "top" }], punches: [{ cell: "E2", ...star() }] },
    };
    const proof = (...options: readonly object[]) =>
      proofJson(prove(cells, scene(6, 6, one, { goal, options }), "0"));
    const beside = option("a", { B5: star(), E2: star() });
    // A point up lies along the columns; across d1 it lies along the rows, to the left.
    expect(proof(beside, option("b", { B5: star(3), E2: star() }))).toMatchObject({
      key: ["option-b"],
    });
    expect(proof(beside, option("b", { B5: star(1), E2: star() }))).toHaveProperty("undecided");
  });
});

describe("the open sheet an option supposes", () => {
  const shown = { ...one, shown: true };
  const s = read(scene(6, 6, shown));
  const punched = [fold("d1"), punch("E2")];

  test("lies open with its own holes, in the sheet's order, until another or the paper itself", () => {
    expect(played(s, ...punched, suppose("E5", "E2"))).toMatchObject({
      paper: { punches: ["E2"], opened: 1, supposed: ["E2", "E5"] },
    });
    expect(played(s, ...punched, suppose("E2", "E5"), suppose("B5"))).toMatchObject({
      paper: { supposed: ["B5"] },
    });
  });

  test("is no sheet the learner punched, and is no move of the search", () => {
    const state = played(s, ...punched, suppose("B5", "E2")) as State;
    expect(punchedOf(s.sheet, state)).toBeUndefined();
    expect(cells.moves(s, played(s, ...punched) as State)).not.toContainEqual(
      expect.objectContaining({ paper: { suppose: expect.anything() } }),
    );
  });

  test("is refused before the punch, on no cell, with none, and on paper in hand", () => {
    expect(played(s, fold("d1"), suppose("B5"))).toBe("not-punched");
    expect(played(s, ...punched, suppose("G1"))).toBe("no-cell");
    expect(played(s, ...punched, suppose(5))).toBe("no-cell");
    for (const move of [
      suppose(),
      { paper: { suppose: { holes: "B5" } } },
      { paper: { suppose: { holes: ["B5"], folds: 1 } } },
    ]) {
      expect(played(s, ...punched, move), JSON.stringify(move)).toBe("not-a-move");
    }
    const hands = read(scene(6, 6, one));
    expect(played(hands, ...punched, suppose("B5"))).toBe("not-a-move");
  });
});

describe("the lesson of mirrors and turns of grade 4", () => {
  const vector = (name: string) =>
    JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8"));
  const sceneOf = (name: string): Scene => read(vector(name).scene);
  const packet = [fold("d1"), fold("d2"), punch("F3")];

  test("asks the key's sheet with one fold opened and then with both, and no state beside", () => {
    const [half, open] = ["mirror-and-turn-4-key-half", "mirror-and-turn-4-key-open"].map(sceneOf);
    if (half === undefined || open === undefined) throw new Error("no scenes");
    const key = sceneOf("mirror-and-turn-4-key");
    const met = [packet, [...packet, unfold], [...packet, unfold, unfold]].map((moves) => {
      const state = played(key, ...moves) as State;
      return [half, open].map((step) => cells.meets(step, state));
    });
    expect(met).toEqual([
      [false, false],
      [true, false],
      [false, true],
    ]);
  });

  test("lays each option of the fork on the sheet, the true pair where the paper opens", () => {
    const fork = sceneOf("mirror-and-turn-4-fork");
    const single = [fold("d2"), punch("E6")];
    expect(showing(fork, ...single, unfold)).toEqual(["A2", "E6"]);
    for (const holes of [
      ["E1", "E6"],
      ["A2", "E6"],
      ["B1", "E6"],
    ]) {
      expect(played(fork, ...single, suppose(...holes))).toMatchObject({
        paper: { opened: 1, supposed: holes },
      });
    }
  });

  test("gives its riddle and its last stage one key, B", () => {
    for (const name of ["mirror-and-turn-4-riddle", "mirror-and-turn-4-box"]) {
      expect(proofJson(prove(cells, vector(name).scene, "0"))).toMatchObject({
        key: ["option-b"],
      });
    }
  });
});

describe("paper laid folded and punched from the start", () => {
  const folds = [{ line: "d1", lay: "top" }];
  const laid = (more: object = {}) => ({
    ...one,
    shown: true,
    laid: { folds, punches: ["E2"], ...more },
  });
  const pictures = {
    options: ["B5", "E5"].map((cell) => ({
      id: cell === "B5" ? "a" : "b",
      sheet: { rows: 6, cols: 6, punches: { E2: {}, [cell]: {} } },
    })),
  };

  test("starts as its moves would leave it, and goes on from there", () => {
    const s = read(scene(6, 6, laid()));
    const moved = read(scene(6, 6, { ...one, shown: true }));
    expect(cells.start(s)).toEqual(played(moved, fold("d1"), punch("E2")));
    expect(showing(s, unfold)).toEqual(["B5", "E2"]);
    expect(parts(s).map(({ id }) => id)).toContain("d1");
    expect(played(s, punch("F2"))).toBe("no-more-punches");
    expect(quiet(scene(6, 6, laid()))).toBe(true);
    // Straight folds as well, on paper that draws no line.
    const strip = { unfold: true, shown: true };
    const half = { folds: [{ line: "v2", lay: "left" }], punches: ["A4"] };
    expect(showing(read(scene(1, 4, { ...strip, laid: half })), unfold)).toEqual(["A1", "A4"]);
  });

  test("is proved by the pictures as paper a step folds is", () => {
    const proof = (paper: object) =>
      proofJson(prove(cells, scene(6, 6, paper, { ...pictures, ...stated(folds) }), "0"));
    expect(proof(laid())).toMatchObject({ key: ["option-a"] });
    expect(proof(laid())).toEqual(proof({ ...one, shown: true }));
    // The search plays none of its moves: a state for each picture chosen, and one for none.
    const g = stateGraph(cells, scene(6, 6, laid(), { ...pictures, ...stated(folds) }), "0");
    expect(g.ok && g.graph.nodes.length).toBe(3);
  });

  test("is refused in the learner's hands, by the schema too", () => {
    const { shown: _shown, ...hands } = laid();
    expect(errors(scene(6, 6, hands)).map((e) => e.path)).toEqual(["/operations/paper/laid"]);
    expect(quiet(scene(6, 6, hands))).toBe(false);
  });

  test.each([
    ["no fold", { folds: [] }, "/folds"],
    ["no punch", { punches: [] }, "/punches"],
    ["a fold the paper refuses", { folds: [...folds, ...folds] }, "/folds/1"],
    ["a punch on the fold", { punches: ["C3"] }, "/punches/0"],
    ["a punch on no cell", { punches: ["G1"] }, "/punches/0"],
    ["a punch more than the paper takes", { punches: ["E2", "F2"] }, "/punches/1"],
    ["a member it has not", { opened: 1 }, "/opened"],
  ])("is refused with %s", (_what, more, at) => {
    expect(errors(scene(6, 6, laid(more))).map((e) => e.path)).toEqual([
      `/operations/paper/laid${at}`,
    ]);
  });

  test.each([
    ["other folds", stated([{ line: "d1", lay: "bottom" }], "B5")],
    ["another punch", stated(folds, "F2")],
  ])("is refused beside a statement with %s, which its picture would not show", (_what, goal) => {
    expect(errors(scene(6, 6, laid(), { ...pictures, ...goal })).map((e) => e.path)).toEqual([
      "/goal/paper_as",
    ]);
  });
});

describe("a scene of slanting lines", () => {
  test("is read with one or both, and gives each a part", () => {
    const ids = (input: unknown) => parts(read(input)).map(({ id }) => id);
    expect(ids(scene(6, 6, both))).toEqual(expect.arrayContaining(["d1", "d2", "unfold", "undo"]));
    expect(ids(scene(6, 6, one))).not.toContain("d2");
    // Behind a straight fold the line is not there yet: a lesson never waits for a part not shown.
    expect(ids(scene(3, 6, { lines: ["v3", "d1"], unfold: true }))).not.toContain("d1");
    expect(quiet(scene(6, 6, both))).toBe(true);
    expect(quiet(scene(3, 6, { lines: ["v3", "d1"], unfold: true }))).toBe(true);
  });

  test.each([
    ["on paper that opens whole", scene(6, 6, { lines: ["d1"] }), "/operations/paper/lines/0"],
    [
      "on the table",
      { sheet: { rows: 6, cols: 6 }, operations: { paper: one } },
      "/operations/paper/lines",
    ],
  ])("is refused %s, by the schema too", (_where, input, path) => {
    expect(errors(input).map((e) => e.path)).toEqual([path]);
    expect(quiet(input)).toBe(false);
  });

  test.each([
    ["alone on a sheet that is no square", scene(3, 6, one), "/operations/paper/lines"],
    ["on a sheet of one cell", scene(1, 1, one), "/operations/paper/lines"],
    [
      "on a sheet with a hole",
      { ...scene(6, 6, one), sheet: { rows: 6, cols: 6, holes: ["C3"] } },
      "/operations/paper/lines/0",
    ],
  ])("is refused %s", (_where, input, path) => {
    expect(errors(input).map((e) => e.path)).toEqual([path]);
  });

  test("states folds its own paper takes: none through half a square", () => {
    const folds = [{ line: "d1", lay: "top" }];
    expect(errors(scene(6, 6, one, stated(folds)))).toEqual([]);
    expect(errors(scene(6, 6, one, stated(folds, "D4")))).toEqual([
      {
        path: "/goal/paper_as/punches/0",
        message: "a move of paper that opens fold by fold, which refuses half-square",
      },
    ]);
  });
});

test("a fold whose line or side is no string is refused, by a move and by a statement", () => {
  const whole = { sheet: { rows: 2, cols: 2 }, operations: { paper: {} } };
  const kept = scene(2, 2, { unfold: true });
  for (const input of [whole, kept]) {
    expect(played(read(input), fold(["v1"] as never, "left"))).toBe("no-line");
    expect(played(read(input), fold("v1", ["left"] as never))).toBe("no-side");
    const goal = {
      paper_as: { folds: [{ line: ["v1"], lay: "left" }], punches: [{ cell: "A2" }] },
    };
    expect(errors({ ...input, goal }).map((e) => e.path)).toEqual(["/goal/paper_as/folds/0"]);
  }
});

describe("a state from outside", () => {
  const s = read(scene(6, 6, { ...one, shown: true }));
  const paper = (value: object) => keptOf(s.sheet, { marks: {}, paper: value } as never);
  const folds = [{ line: "d1", lay: "top" }];

  test("holds a slanting fold and a supposed sheet as the moves leave them", () => {
    for (const value of [
      { folds, punches: ["E2"], opened: 0 },
      { folds, punches: ["E2"], opened: 1, supposed: ["B5", "E2"] },
    ]) {
      expect(paper(value)).toBeDefined();
    }
  });

  test.each([
    ["a line folded twice", { folds: [...folds, ...folds], punches: [], opened: 0 }],
    ["a hole through half a square", { folds, punches: ["C3"], opened: 0 }],
    ["a supposed sheet half open", { folds, punches: ["E2"], opened: 0, supposed: ["B5"] }],
    [
      "a supposed sheet out of order",
      { folds, punches: ["E2"], opened: 1, supposed: ["E2", "B5"] },
    ],
    ["a supposed sheet of none", { folds, punches: ["E2"], opened: 1, supposed: [] }],
    ["a supposed sheet with no punch", { folds, punches: [], opened: 0, supposed: ["B5"] }],
  ])("is refused with %s", (_what, value) => {
    expect(paper(value)).toBeUndefined();
  });
});

test("the graphs of paper folded aslant stand within the kind's limit", { timeout: 60_000 }, () => {
  const states = (rows: number, cols: number, paper: object) => {
    const g = stateGraph(cells, scene(rows, cols, paper), "0");
    return g.ok ? g.graph.nodes.length : g.undecided;
  };
  expect(limit).toBe(3_000);
  // A triangle takes fewer punches than a packet of straight folds: the key's sheet of 6 by 6 with
  // one line and with both, then with two punches, a sheet of 8 by 8, and straight folds first.
  const sizes = [
    states(6, 6, one),
    states(6, 6, both),
    states(6, 6, { ...both, punches: 2 }),
    states(8, 8, both),
    states(3, 6, { lines: ["v3", "d1", "d2"], unfold: true }),
    states(4, 4, { lines: ["v2", "h2", "d1"], unfold: true }),
  ];
  expect(sizes).toEqual([63, 157, 517, 301, 91, 93]);
});
