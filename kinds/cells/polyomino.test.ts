// The polyomino and its goals, by the kind as the registry assembles it: what the scene vectors
// hold case by case, here rule by rule, with the errors of their reading, and the size of the state
// graphs that bound the scenes of figures within the kind's limit.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { cells, limit } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { laidOf, type PolyominoOptions } from "./polyomino.ts";
import { registry } from "./registry.ts";
import type { State } from "./sheet.ts";

const at = { version: 0, seed: "0" };

function read(input: unknown): Scene {
  const r = cells.read(input);
  if (!r.ok) {
    throw new Error(JSON.stringify(r.errors));
  }
  return r.scene;
}

const errors = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};

const reason = (scene: Scene, state: State, move: unknown) => {
  const p = cells.play(scene, state, move as Move, at);
  return p.ok ? undefined : p.reason;
};

/** The state after the figures laid on the cells named, each taken. */
function laying(scene: Scene, ...figures: string[][]): State {
  let state = cells.start(scene);
  for (const figure of figures) {
    const p = cells.play(scene, state, { polyomino: { lay: { cells: figure } } }, at);
    if (!p.ok) throw new Error(`${figure.join(" ")}: ${p.reason}`);
    state = p.state;
  }
  return state;
}

const tried = (scene: Scene, state: State) =>
  cells
    .moves(scene, state)
    .filter((move) => move.polyomino !== undefined)
    .map((move) =>
      ((move.polyomino as { lay: { cells: string[] } }).lay.cells as string[]).join(" "),
    );

const states = (input: unknown): number | string => {
  const g = stateGraph(cells, input, "0");
  return g.ok ? g.graph.nodes.length : g.undecided;
};

const key = (input: unknown): Json => {
  const proof = proofJson(prove(cells, input, "0")) as { key?: Json; undecided?: string };
  return proof.key ?? (proof.undecided as string);
};

const domino = { shapes: [["A1", "A2"]] };

describe("the polyomino", () => {
  test("is in the registry, with its goals", () => {
    expect(registry.operations.map((op) => op.name)).toContain("polyomino");
    expect(registry.goals.map((goal) => goal.name)).toEqual(
      expect.arrayContaining([
        "polyomino_cover",
        "polyomino_tilings",
        "polyomino_most",
        "polyomino_empty",
        "polyomino_placings",
        "polyomino_shapes",
      ]),
    );
  });

  test("starts with no figure, in the member polyomino of the state", () => {
    const scene = read({ sheet: { rows: 2, cols: 2 }, operations: { polyomino: domino } });
    expect(cells.start(scene)).toEqual({ marks: {}, polyomino: [] });
  });

  test("lays a domino every way it fits, the figures in reading order of their cells", () => {
    const scene = read({ sheet: { rows: 2, cols: 3 }, operations: { polyomino: domino } });
    expect(tried(scene, cells.start(scene))).toEqual([
      "A1 A2",
      "A1 B1",
      "A2 A3",
      "A2 B2",
      "A3 B3",
      "B1 B2",
      "B2 B3",
    ]);
    const state = laying(scene, ["B3", "A3"], ["A1", "B1"]);
    expect(state.polyomino).toEqual([
      ["A1", "B1"],
      ["A3", "B3"],
    ]);
    expect(tried(scene, state)).toEqual(["A2 B2"]);
  });

  test("turns and turns over a shape only as the scene allows", () => {
    const shape = (turn: boolean, flip: boolean) =>
      read({
        sheet: { rows: 3, cols: 3 },
        operations: { polyomino: { shapes: [["A1", "B1", "B2", "C2"]], turn, flip } },
      });
    // An S of four cells: as given, turned upright or on its side, or turned over.
    const count = (scene: Scene) => tried(scene, cells.start(scene)).length;
    expect(count(shape(false, false))).toBe(2);
    expect(count(shape(true, false))).toBe(4);
    expect(count(shape(false, true))).toBe(4);
    expect(count(shape(true, true))).toBe(8);
    const fixed = shape(false, false);
    const start = cells.start(fixed);
    expect(reason(fixed, start, { polyomino: { lay: { cells: ["A2", "B2", "B1", "C1"] } } })).toBe(
      "not-a-shape",
    );
    expect(reason(fixed, start, { polyomino: { lay: { cells: ["C2", "B2", "B1", "A1"] } } })).toBe(
      undefined,
    );
  });

  test("lays every shape of a count of cells, each place once", () => {
    const trominoes = read({
      sheet: { rows: 2, cols: 3 },
      operations: { polyomino: { cells: 3 } },
    });
    expect(tried(trominoes, cells.start(trominoes))).toEqual([
      "A1 A2 A3",
      "A1 A2 B1",
      "A1 A2 B2",
      "A1 B1 B2",
      "A2 A3 B2",
      "A2 A3 B3",
      "A2 B1 B2",
      "A2 B2 B3",
      "A3 B2 B3",
      "B1 B2 B3",
    ]);
  });

  test("refuses a cell that is none, a hole, a shape that is none, an overlap and a piece too many", () => {
    const scene = read({
      sheet: {
        rows: 2,
        cols: 3,
        holes: ["B3"],
        walls: [["A1", "A2"]],
        marks: { A1: { color: "red" } },
      },
      operations: { polyomino: { ...domino, pieces: 2 }, paint: { color: "blue" } },
    });
    const start = cells.start(scene);
    const lay = (...named: unknown[]) => ({ polyomino: { lay: { cells: named } } });
    expect(reason(scene, start, lay("A1", "Z9"))).toBe("no-cell");
    expect(reason(scene, start, lay())).toBe("no-cell");
    expect(reason(scene, start, { polyomino: { lay: { cells: ["A1"], more: 1 } } })).toBe(
      "no-cell",
    );
    expect(reason(scene, start, { polyomino: { lay: {}, lift: {} } })).toBe("no-cell");
    expect(reason(scene, start, { polyomino: "A1" })).toBe("no-cell");
    expect(reason(scene, start, lay("A3", "B3"))).toBe("hole");
    expect(reason(scene, start, lay("A1", "A3"))).toBe("not-a-shape");
    expect(reason(scene, start, lay("A1", "A1"))).toBe("not-a-shape");
    expect(reason(scene, start, lay("A1", "A2", "A3"))).toBe("not-a-shape");
    // Over a wall and over paint: a figure knows nothing of either.
    const two = laying(scene, ["A1", "A2"]);
    expect(reason(scene, two, lay("A2", "B2"))).toBe("overlap");
    const full = laying(scene, ["A1", "A2"], ["B1", "B2"]);
    expect(reason(scene, full, lay("A3", "A2"))).toBe("all-laid");
    expect(tried(scene, full)).toEqual([]);
  });

  test("lifts the figure off a cell it covers, and refuses a cell no figure covers", () => {
    const scene = read({ sheet: { rows: 2, cols: 2 }, operations: { polyomino: domino } });
    const two = laying(scene, ["A1", "A2"], ["B1", "B2"]);
    const lift = (cell: string) => cells.play(scene, two, { polyomino: { lift: { cell } } }, at);
    expect(lift("A2")).toEqual({ ok: true, state: { marks: {}, polyomino: [["B1", "B2"]] } });
    expect(reason(scene, cells.start(scene), { polyomino: { lift: { cell: "A1" } } })).toBe(
      "not-laid",
    );
    expect(reason(scene, two, { polyomino: { lift: { cell: "C1" } } })).toBe("no-cell");
  });

  test("refuses a state whose figures the rules never lay, and tries no move from it", () => {
    const scene = read({
      sheet: { rows: 2, cols: 2 },
      operations: { polyomino: { ...domino, pieces: 1 } },
    });
    const options = scene.operations[0]?.options as PolyominoOptions;
    for (const polyomino of [
      "A1",
      [["A2", "A1"]],
      [["A1", "B2"]],
      [
        ["B1", "B2"],
        ["A1", "A2"],
      ],
      [
        ["A1", "A2"],
        ["A2", "B2"],
      ],
      [
        ["A1", "A2"],
        ["B1", "B2"],
      ],
      [[1, 2]],
      ["A1"],
    ] as Json[]) {
      const state = { marks: {}, polyomino };
      const what = JSON.stringify(polyomino);
      expect(laidOf(scene.sheet, options, state), what).toBeUndefined();
      expect(reason(scene, state, { polyomino: { lay: { cells: ["A1", "B1"] } } }), what).toBe(
        "no-figures",
      );
      expect(reason(scene, state, { polyomino: { lift: { cell: "A1" } } }), what).toBe(
        "no-figures",
      );
      expect(cells.moves(scene, state), what).toEqual([]);
    }
  });

  test("names shapes that are none, both a shape and a count, and figures that fit nowhere", () => {
    const op = (polyomino: unknown, sheet: unknown = { rows: 2, cols: 2 }) =>
      errors({ sheet, operations: { polyomino } });
    expect(op({ shapes: [["A1", "B2"], ["A1"], ["A1", "A1", "x"]], turn: 1 })).toEqual([
      {
        path: "/operations/polyomino/shapes/0",
        message: "cells not joined by their sides into one figure",
      },
      { path: "/operations/polyomino/shapes/1", message: "an array of at least 2 items" },
      { path: "/operations/polyomino/shapes/2/1", message: "a cell named twice" },
      { path: "/operations/polyomino/shapes/2/2", message: "a cell's name, as A1" },
      { path: "/operations/polyomino/turn", message: "true or false" },
    ]);
    expect(op({ shapes: [], cells: 7, flip: false, pieces: 0 })).toEqual([
      { path: "/operations/polyomino/shapes", message: "an array of at least 1 items" },
      { path: "/operations/polyomino/cells", message: "a whole number from 2 to 6" },
      {
        path: "/operations/polyomino",
        message: "the shapes, a count of cells or a set, one of them",
      },
      {
        path: "/operations/polyomino/flip",
        message: "every shape of a count of cells lies every way already",
      },
      { path: "/operations/polyomino/pieces", message: "a whole number from 1 to 676" },
    ]);
    expect(op({})).toEqual([
      {
        path: "/operations/polyomino",
        message: "the shapes, a count of cells or a set, one of them",
      },
    ]);
    expect(op({ cells: 5 })).toEqual([
      { path: "/operations/polyomino", message: "no figure fits on the sheet off its holes" },
    ]);
    expect(op({ shapes: [["A1", "A2", "A3"]], turn: false }, { rows: 3, cols: 2 })).toEqual([
      { path: "/operations/polyomino", message: "no figure fits on the sheet off its holes" },
    ]);
    expect(op({ shapes: [["A1", "A2", "A3"]] }, { rows: 3, cols: 2 })).toEqual([]);
  });
});

describe("the goals of figures", () => {
  test("polyomino_cover: the fewest figures that cover the sheet, an L of three on 3 by 4", () => {
    const cover = (sheet: unknown, polyomino: unknown) =>
      key({ sheet, operations: { polyomino }, goal: { polyomino_cover: {} } });
    expect(cover({ rows: 3, cols: 4 }, { shapes: [["A1", "B1", "B2"]], flip: false })).toBe(4);
    expect(cover({ rows: 2, cols: 2, holes: ["A1"] }, domino)).toBe("unreachable");
    expect(cover({ rows: 3, cols: 3, holes: ["B2"] }, { ...domino, pieces: 3 })).toBe(
      "unreachable",
    );
  });

  test("polyomino_tilings: the ways to cover the sheet, two pieces of three on 2 by 3", () => {
    const tilings = (sheet: unknown, polyomino: unknown) =>
      key({ sheet, operations: { polyomino }, goal: { polyomino_tilings: {} } });
    expect(tilings({ rows: 2, cols: 3 }, { cells: 3 })).toBe(3);
    expect(tilings({ rows: 2, cols: 4 }, domino)).toBe(5);
    expect(tilings({ rows: 3, cols: 4 }, domino)).toBe(11);
  });

  test("polyomino_most and polyomino_empty: the most dominoes, the fewest empty cells", () => {
    const corners = { rows: 4, cols: 4, holes: ["A1", "D4"] };
    expect(
      key({ sheet: corners, operations: { polyomino: domino }, goal: { polyomino_most: {} } }),
    ).toBe(6);
    expect(
      key({ sheet: corners, operations: { polyomino: domino }, goal: { polyomino_empty: {} } }),
    ).toBe(2);
    expect(
      key({
        sheet: { rows: 3, cols: 3 },
        operations: { polyomino: domino },
        goal: { polyomino_empty: {} },
      }),
    ).toBe(1);
    expect(
      key({
        sheet: { rows: 2, cols: 2 },
        operations: { polyomino: domino },
        goal: { polyomino_empty: {} },
      }),
    ).toBe(0);
  });

  test("polyomino_placings: the places of one domino on 3 by 3", () => {
    const placings = (polyomino: unknown) =>
      key({
        sheet: { rows: 3, cols: 3 },
        operations: { polyomino },
        goal: { polyomino_placings: {} },
      });
    expect(placings({ ...domino, pieces: 1 })).toBe(12);
  });

  test("a count of one figure names a scene that lets more lie at once", () => {
    const message =
      "a count of one figure takes pieces 1 of the operation polyomino, so that no second figure lies at once";
    for (const goal of ["polyomino_placings", "polyomino_shapes"]) {
      for (const polyomino of [domino, { ...domino, pieces: 2 }, { cells: 4 }]) {
        expect(
          errors({ sheet: { rows: 4, cols: 4 }, operations: { polyomino }, goal: { [goal]: {} } }),
        ).toEqual([{ path: `/goal/${goal}`, message }]);
      }
    }
    // A count of the figures' states takes as many as the scene lets lie.
    expect(
      errors({
        sheet: { rows: 2, cols: 3 },
        operations: { polyomino: domino },
        goal: { polyomino_tilings: {} },
      }),
    ).toEqual([]);
  });

  test("polyomino_shapes: the shapes of a figure up to a move, a turn and a turn over", () => {
    const shapes = (rows: number, cols: number, n: number) =>
      key({
        sheet: { rows, cols },
        operations: { polyomino: { cells: n, pieces: 1 } },
        goal: { polyomino_shapes: {} },
      });
    expect(shapes(3, 3, 3)).toBe(2);
    expect(shapes(4, 4, 4)).toBe(5);
    expect(shapes(5, 5, 5)).toBe(12);
    // A sheet too small for the line of four: four shapes alone lie on it.
    expect(shapes(3, 3, 4)).toBe(4);
  });

  test("names a scene with no polyomino, and a count beside another operation", () => {
    expect(
      errors({ sheet: { rows: 2, cols: 2 }, operations: {}, goal: { polyomino_most: {} } }),
    ).toEqual([
      {
        path: "/goal/polyomino_most",
        message: "the scene allows no operation polyomino, so no figure is laid",
      },
    ]);
    expect(
      errors({
        sheet: { rows: 2, cols: 2 },
        operations: { polyomino: { ...domino, pieces: 1 }, paint: { color: "red" } },
        goal: { polyomino_shapes: { more: 1 } },
      }),
    ).toEqual([
      { path: "/goal/polyomino_shapes/more", message: "no member of this name is allowed here" },
      {
        path: "/goal/polyomino_shapes",
        message:
          "the scene allows paint beside polyomino: a count of figures counts the figures' states alone",
      },
    ]);
    // Beside paint, a goal that counts nothing takes it.
    expect(
      errors({
        sheet: { rows: 2, cols: 2 },
        operations: { polyomino: domino, paint: { color: "red" } },
        goal: { polyomino_cover: {} },
      }),
    ).toEqual([]);
  });

  test("a state whose figures the rules never lay meets no goal of figures of shapes", () => {
    const ofShapes = registry.goals.filter(
      (g) => g.name.startsWith("polyomino_") && g.name !== "polyomino_fill",
    );
    for (const goal of ofShapes) {
      const scene = read({
        sheet: { rows: 1, cols: 2 },
        operations: { polyomino: { ...domino, pieces: 1 } },
        goal: { [goal.name]: {} },
      });
      expect(cells.meets(scene, { marks: {}, polyomino: [["A2", "A1"]] }), goal.name).toBe(false);
      expect(cells.meets(scene, { marks: {}, polyomino: [["A1", "A2"]] }), goal.name).toBe(true);
    }
  });
});

describe("the size of a polyomino's graph", () => {
  test("holds dominoes on 3 by 4 and on 4 by 4 less two cells, and one figure of four on 4 by 4", () => {
    expect(limit).toBe(3_000);
    const graph = (sheet: unknown, polyomino: unknown) =>
      states({ sheet, operations: { polyomino } });
    expect(graph({ rows: 3, cols: 3 }, domino)).toBe(131);
    expect(graph({ rows: 3, cols: 4 }, domino)).toBe(823);
    expect(graph({ rows: 4, cols: 4, holes: ["A1", "D4"] }, domino)).toBe(2328);
    expect(graph({ rows: 4, cols: 4 }, domino)).toBe("limit");
    expect(graph({ rows: 8, cols: 8 }, domino)).toBe("limit");
    expect(graph({ rows: 4, cols: 4 }, { cells: 4, pieces: 1 })).toBe(114);
    expect(graph({ rows: 4, cols: 4 }, { cells: 4 })).toBe("limit");
    expect(graph({ rows: 3, cols: 4 }, { shapes: [["A1", "B1", "B2"]], flip: false })).toBe(195);
  });

  test("counts every state's moves before it lists them, as many as it lists", () => {
    for (const input of [
      { sheet: { rows: 3, cols: 3 }, operations: { polyomino: domino } },
      { sheet: { rows: 4, cols: 4, holes: ["A1", "D4"] }, operations: { polyomino: domino } },
      // An L given twice and turned into itself: each form is counted once.
      {
        sheet: { rows: 3, cols: 4, holes: ["B2"] },
        operations: {
          polyomino: {
            shapes: [
              ["A1", "B1", "B2"],
              ["A2", "B1", "B2"],
            ],
            pieces: 2,
          },
        },
      },
    ]) {
      const scene = read(input);
      const g = stateGraph(cells, input, "0");
      if (!g.ok) throw new Error(g.undecided);
      for (const node of g.graph.nodes) {
        expect(cells.leastMoves?.(scene, node.state)).toBe(tried(scene, node.state).length);
      }
    }
    // Paint counts none of its moves first: the kind counts the figures' alone.
    const painted = read({
      sheet: { rows: 2, cols: 2 },
      operations: { polyomino: domino, paint: { color: "red" } },
    });
    expect(cells.leastMoves?.(painted, cells.start(painted))).toBe(4);
    expect(cells.moves(painted, cells.start(painted))).toHaveLength(8);
    const scene = read({ sheet: { rows: 2, cols: 2 }, operations: { polyomino: domino } });
    expect(cells.leastMoves?.(scene, { marks: {}, polyomino: "A1" })).toBe(0);
    expect(cells.leastMoves?.(scene, laying(scene, ["A1", "A2"], ["B1", "B2"]))).toBe(0);
  });

  test("stops figures of six cells on 26 by 26 past the limit of work before it lists a move", () => {
    const input = { sheet: { rows: 26, cols: 26 }, operations: { polyomino: { cells: 6 } } };
    const scene = read(input);
    expect(cells.leastMoves?.(scene, cells.start(scene))).toBe(121_136);
    let listed = 0;
    const counted = {
      ...cells,
      moves: (s: Scene, state: State) => {
        listed++;
        return cells.moves(s, state);
      },
    };
    expect(stateGraph(counted, input, "0")).toEqual({
      ok: false,
      undecided: "limit",
      passes: "work",
    });
    expect(listed).toBe(0);
  });
});
