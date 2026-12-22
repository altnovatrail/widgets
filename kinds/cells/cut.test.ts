// The nodes and sides of the grid, the cut and its goals, by the kind as the registry assembles it:
// what the scene vectors hold case by case, here rule by rule, with the errors of their reading,
// and the size of the state graphs that bound the scenes of cuts within the kind's limit.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { cutsOf, partsOf } from "./cut.ts";
import { cells, limit } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { readSheet, type State } from "./sheet.ts";
import { isSheetNode, isSheetSide, nodeAt, sideAt, sideCells, sideName } from "./side.ts";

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

/** The state after the cuts from the sides named, each taken. */
function cutting(scene: Scene, ...sides: string[]): State {
  let state = cells.start(scene);
  for (const side of sides) {
    const p = cells.play(scene, state, { cut: { side } }, at);
    if (!p.ok) throw new Error(`${side}: ${p.reason}`);
    state = p.state;
  }
  return state;
}

const tried = (scene: Scene, state: State) =>
  cells.moves(scene, state).map((move) => (move.cut as { side: string }).side);

const states = (input: unknown): number | string => {
  const g = stateGraph(cells, input, "0");
  return g.ok ? g.graph.nodes.length : g.undecided;
};

const key = (input: unknown): Json => {
  const proof = proofJson(prove(cells, input, "0")) as { key?: Json; undecided?: string };
  return proof.key ?? (proof.undecided as string);
};

function sheetOf(input: unknown) {
  const found = readSheet(input, "/sheet", []);
  if (found === undefined) throw new Error("no sheet");
  return found;
}

describe("the nodes and sides of the grid", () => {
  const sheet = sheetOf({ rows: 2, cols: 3, holes: ["A1"] });

  test("name a side by its line and the row or column beside it, the edges among the lines", () => {
    expect(sideAt(sheet, "v2:B")).toEqual({ vertical: true, k: 2, at: 1 });
    expect(sideCells(sheet, sideAt(sheet, "v2:B") as never)).toEqual([4, 5]);
    expect(sideCells(sheet, sideAt(sheet, "h1:3") as never)).toEqual([2, 5]);
    expect(sideCells(sheet, sideAt(sheet, "v0:A") as never)).toEqual([undefined, 0]);
    expect(sideCells(sheet, sideAt(sheet, "h2:1") as never)).toEqual([3, undefined]);
    expect(sideName({ vertical: false, k: 2, at: 2 })).toBe("h2:3");
    for (const name of ["v4:A", "v1:C", "h3:1", "h1:4", "v01:A", "h1:A", "B2"]) {
      expect(sideAt(sheet, name), name).toBeUndefined();
    }
  });

  test("name a node by its two lines, and know which touch a cell that is no hole", () => {
    expect(nodeAt(sheet, "v3:h2")).toEqual({ v: 3, h: 2 });
    expect(nodeAt(sheet, "v4:h0")).toBeUndefined();
    expect(nodeAt(sheet, "h0:v0")).toBeUndefined();
    expect(isSheetNode(sheet, { v: 0, h: 0 })).toBe(false);
    expect(isSheetNode(sheet, { v: 1, h: 0 })).toBe(true);
    expect(isSheetSide(sheet, { vertical: true, k: 0, at: 0 })).toBe(false);
    expect(isSheetSide(sheet, { vertical: true, k: 1, at: 0 })).toBe(true);
  });

  test("carry the marks a scene gives them, beside a cell that is no hole", () => {
    const marked = sheetOf({
      rows: 2,
      cols: 2,
      node_marks: { "v0:h0": { color: "red" } },
      side_marks: { "h2:2": { number: 3 } },
    });
    expect(marked.nodeMarks).toEqual(new Map([["v0:h0", { color: "red" }]]));
    expect(marked.sideMarks).toEqual(new Map([["h2:2", { number: 3 }]]));
    expect(sheetOf({ rows: 1, cols: 1 }).nodeMarks).toBeUndefined();
    expect(
      errors({
        sheet: {
          rows: 2,
          cols: 2,
          holes: ["A1"],
          node_marks: { "v0:h0": { color: "red" }, "v9:h0": { color: "red" }, A1: {} },
          side_marks: { "v0:A": { color: "pink" }, "h1:1": { color: "blue" } },
        },
        operations: {},
      }),
    ).toEqual([
      {
        path: "/sheet/node_marks/v0:h0",
        message: "off the sheet, or beside holes alone: a mark on nothing",
      },
      {
        path: "/sheet/node_marks/v9:h0",
        message: "off the sheet, or beside holes alone: a mark on nothing",
      },
      {
        path: "/sheet/node_marks/A1",
        message: "a colour, a number, a sign or a letter, or more than one",
      },
      { path: "/sheet/node_marks/A1", message: "a node's name, as v1:h1" },
      { path: "/sheet/side_marks/v0:A/color", message: "one of red, blue, green, yellow" },
      {
        path: "/sheet/side_marks/v0:A",
        message: "off the sheet, or beside holes alone: a mark on nothing",
      },
    ]);
    expect(errors({ sheet: { rows: 1, cols: 1, side_marks: [] }, operations: {} })).toEqual([
      { path: "/sheet/side_marks", message: "an object" },
    ]);
  });
});

describe("a cut", () => {
  const sides = read({ sheet: { rows: 2, cols: 3 }, operations: { cut: {} } });

  test("starts with no side cut, in the member cut of the state", () => {
    expect(cells.start(sides)).toEqual({ marks: {}, cut: [] });
  });

  test("along a side parts that side alone, the state listing the sides in the sheet's order", () => {
    expect(cutting(sides, "h1:2", "v1:A").cut).toEqual(["v1:A", "h1:2"]);
    expect(tried(sides, cutting(sides, "v1:A", "h1:2"))).toEqual([
      "v1:B",
      "v2:A",
      "v2:B",
      "h1:1",
      "h1:3",
    ]);
  });

  test("along a line parts the side's whole line, past a hole and a wall", () => {
    const lines = read({
      sheet: { rows: 3, cols: 2, holes: ["B1"], walls: [["C1", "C2"]] },
      operations: { cut: { along: "line" } },
    });
    expect(cutting(lines, "v1:A").cut).toEqual(["v1:A"]);
    expect(cutting(lines, "h2:2").cut).toEqual(["h2:2"]);
    expect(tried(lines, cells.start(lines))).toEqual(["v1:A", "h1:2", "h2:2"]);
    expect(reason(lines, cutting(lines, "v1:A"), { cut: { side: "v1:A" } })).toBe("cut");
  });

  test("along a part parts the side's line through its part alone, as a sheet is torn", () => {
    const tears = read({ sheet: { rows: 2, cols: 3 }, operations: { cut: { along: "part" } } });
    const torn = cutting(tears, "h1:2");
    expect(torn.cut).toEqual(["h1:1", "h1:2", "h1:3"]);
    // The top strip alone: B1 and B2 lie in the other part.
    expect(cutting(tears, "h1:1", "v1:A").cut).toEqual(["v1:A", "h1:1", "h1:2", "h1:3"]);
    expect(tried(tears, torn)).toEqual(["v1:A", "v1:B", "v2:A", "v2:B"]);
    expect(tried(tears, cells.start(tears))).toEqual(["v1:A", "v2:A", "h1:1"]);
  });

  test("refuses a side that is none between two cells, a hole, a wall and a side cut", () => {
    const walled = read({
      sheet: { rows: 2, cols: 2, holes: ["B2"], walls: [["A1", "A2"]] },
      operations: { cut: {} },
    });
    const start = cells.start(walled);
    expect(reason(walled, start, { cut: { side: "v0:A" } })).toBe("not-between");
    expect(reason(walled, start, { cut: { side: "v5:A" } })).toBe("not-between");
    expect(reason(walled, start, { cut: { side: 3 } })).toBe("not-between");
    expect(reason(walled, start, { cut: { side: "h1:1", more: 1 } })).toBe("not-between");
    expect(reason(walled, start, { cut: { side: "v1:B" } })).toBe("beside-hole");
    expect(reason(walled, start, { cut: { side: "v1:A" } })).toBe("wall");
    expect(reason(walled, cutting(walled, "h1:1"), { cut: { side: "h1:1" } })).toBe("cut");
    expect(tried(walled, start)).toEqual(["h1:1"]);
  });

  test("refuses a state whose cuts the rules never make, and tries no move from it", () => {
    for (const cut of ["v1:A", ["v1:A", "v1:A"], ["v1:B", "v1:A"], ["v0:A"], [1]] as Json[]) {
      const state = { marks: {}, cut };
      expect(reason(sides, state, { cut: { side: "h1:1" } }), JSON.stringify(cut)).toBe("no-cut");
      expect(cells.moves(sides, state), JSON.stringify(cut)).toEqual([]);
    }
  });

  test("reads the parts across the sides no cut, wall or hole parts", () => {
    const scene = read({
      sheet: { rows: 2, cols: 3, holes: ["B3"], walls: [["A1", "B1"]] },
      operations: { cut: {} },
    });
    const state = cutting(scene, "v1:A");
    const cuts = cutsOf(scene.sheet, state);
    expect(cuts).toEqual(new Set([0]));
    expect(partsOf(scene.sheet, cuts as never)).toEqual({
      of: [0, 1, 1, 1, 1, -1],
      sizes: [1, 4],
    });
    expect(cutsOf(scene.sheet, { marks: {} })).toBeUndefined();
  });

  test("names a way to run it that is none", () => {
    expect(errors({ sheet: { rows: 1, cols: 2 }, operations: { cut: { along: "edge" } } })).toEqual(
      [{ path: "/operations/cut/along", message: "one of side, part, line" }],
    );
  });
});

describe("the goals of parts", () => {
  test("parts: the most parts, a sheet only to look at its own, walls parting it", () => {
    expect(
      key({
        sheet: {
          rows: 2,
          cols: 2,
          walls: [
            ["A1", "A2"],
            ["B1", "B2"],
          ],
        },
        operations: {},
        goal: { parts: {} },
      }),
    ).toBe(2);
    expect(
      key({
        sheet: { rows: 2, cols: 3 },
        operations: { cut: { along: "line" } },
        goal: { parts: {} },
      }),
    ).toBe(6);
  });

  test("cells_apart: the fewest cuts that leave each cell a part of its own", () => {
    const apart = (along: string) =>
      key({
        sheet: { rows: 2, cols: 3 },
        operations: { cut: { along } },
        goal: { cells_apart: {} },
      });
    expect([apart("side"), apart("part"), apart("line")]).toEqual([7, 5, 3]);
    expect(
      errors({ sheet: { rows: 1, cols: 2 }, operations: {}, goal: { cells_apart: {} } }),
    ).toEqual([
      {
        path: "/goal/cells_apart",
        message: "the scene allows no operation cut, so the sheet is never cut",
      },
    ]);
  });

  test("cut_ways: the ways to cut into parts of as many cells, no side cut inside a part", () => {
    const ways = (sheet: unknown, parts: number) =>
      key({ sheet, operations: { cut: {} }, goal: { cut_ways: { parts } } });
    expect(ways({ rows: 2, cols: 3 }, 2)).toBe(3);
    expect(ways({ rows: 3, cols: 3, holes: ["B2"] }, 2)).toBe(4);
    expect(ways({ rows: 1, cols: 3 }, 3)).toBe(1);
    // A slit, a side cut between two cells of one part, is no way.
    const scene = read({
      sheet: { rows: 2, cols: 2 },
      operations: { cut: {} },
      goal: { cut_ways: { parts: 2 } },
    });
    expect(cells.meets(scene, cutting(scene, "v1:A"))).toBe(false);
    expect(cells.meets(scene, cutting(scene, "v1:A", "v1:B"))).toBe(true);
    expect(cells.meets(scene, { marks: {}, cut: ["h1:9"] })).toBe(false);
  });

  test("cut_ways: names parts that do not divide the cells, no cut, and another operation", () => {
    expect(
      errors({
        sheet: { rows: 2, cols: 2 },
        operations: { paint: { color: "red" } },
        goal: { cut_ways: { parts: 3 } },
      }),
    ).toEqual([
      {
        path: "/goal/cut_ways/parts",
        message: "the sheet's 4 cells do not part into 3 parts of as many cells",
      },
      {
        path: "/goal/cut_ways",
        message: "the scene allows no operation cut, so the sheet is never cut",
      },
    ]);
    expect(
      errors({
        sheet: { rows: 2, cols: 2 },
        operations: { cut: {}, paint: { color: "red" } },
        goal: { cut_ways: { parts: 1 } },
      }),
    ).toEqual([
      { path: "/goal/cut_ways/parts", message: "a whole number from 2 to 676" },
      {
        path: "/goal/cut_ways",
        message: "the scene allows paint beside cut: a count of ways counts the cut's states alone",
      },
    ]);
  });

  test("nodes and sides: every one of the cells that are no hole, or those on an edge", () => {
    const count = (goal: unknown, sheet: unknown = { rows: 3, cols: 4 }) =>
      key({ sheet, operations: {}, goal });
    expect(count({ nodes: {} })).toBe(20);
    expect(count({ sides: {} })).toBe(31);
    expect(count({ sides: { edge: true } })).toBe(14);
    expect(count({ nodes: { edge: true } })).toBe(14);
    // A hole in the middle: its sides and corners are edges, its own corners still the cells'.
    const ring = { rows: 3, cols: 3, holes: ["B2"] };
    expect(count({ nodes: {} }, ring)).toBe(16);
    expect(count({ sides: { edge: false } }, ring)).toBe(24);
    expect(count({ sides: { edge: true } }, ring)).toBe(16);
    // With cuts, the most there are: every side cut is an edge.
    expect(
      key({
        sheet: { rows: 2, cols: 2 },
        operations: { cut: {} },
        goal: { sides: { edge: true } },
      }),
    ).toBe(12);
    expect(
      errors({ sheet: { rows: 1, cols: 1 }, operations: {}, goal: { nodes: { edge: "yes" } } }),
    ).toEqual([{ path: "/goal/nodes/edge", message: "true or false" }]);
  });

  test("a state whose cuts the rules never make meets no goal of parts", () => {
    const scene = read({
      sheet: { rows: 1, cols: 2 },
      operations: { cut: {} },
      goal: { parts: {} },
    });
    expect(cells.meets(scene, { marks: {}, cut: ["v9:A"] })).toBe(false);
    for (const goal of [{ nodes: {} }, { sides: {} }, { cells_apart: {} }]) {
      const counted = read({ sheet: { rows: 1, cols: 2 }, operations: { cut: {} }, goal });
      expect(cells.meets(counted, { marks: {}, cut: ["v9:A"] }), JSON.stringify(goal)).toBe(false);
    }
  });
});

describe("the size of a cut's graph", () => {
  test("holds the sides of 2 by 4, the lines of 6 by 7 and the tears of 2 by 5 within the limit", () => {
    expect(limit).toBe(3_000);
    const graph = (rows: number, cols: number, along: string) =>
      states({ sheet: { rows, cols }, operations: { cut: { along } } });
    expect(graph(2, 4, "side")).toBe(1024);
    expect(graph(3, 3, "side")).toBe("limit");
    expect(graph(6, 7, "line")).toBe(2048);
    expect(graph(6, 8, "line")).toBe("limit");
    expect(graph(2, 5, "part")).toBe(650);
    expect(graph(3, 3, "part")).toBe(320);
    expect(graph(3, 4, "part")).toBe("limit");
  });
});

describe("a sketch", () => {
  const bar = { rows: 3, cols: 4 };
  const sketch = { sheet: bar, operations: { cut: { sketch: true } } };
  // A sheet of 2 by 3 whose walls part its left column from the rest.
  const walled = {
    rows: 2,
    cols: 3,
    walls: [
      ["A1", "A2"],
      ["B1", "B2"],
    ],
  };
  const beside = (goal: unknown, sheet: unknown = walled) => ({
    sheet,
    operations: { cut: { sketch: true } },
    goal,
  });

  test("keeps the sides the learner cuts, in the sheet's order, and gives the search none to try", () => {
    const scene = read(sketch);
    const cut = cutting(scene, "h1:3", "h1:4", "v2:B", "h2:1", "h2:2");
    expect(cut).toEqual({ marks: {}, cut: ["v2:B", "h1:3", "h1:4", "h2:1", "h2:2"] });
    expect(cells.moves(scene, cells.start(scene))).toEqual([]);
    expect(cells.moves(scene, cut)).toEqual([]);
    // The cut's own graph of 3 by 4 passes the limit; a sketch's is the scene's start alone.
    expect(states({ sheet: bar, operations: { cut: {} } })).toBe("limit");
    expect(states(sketch)).toBe(1);
  });

  test("takes a side cut back at a second tap on it, where any other cut refuses it", () => {
    const scene = read(sketch);
    const cut = cutting(scene, "h1:3", "v2:B", "h2:1");
    expect(cells.play(scene, cut, { cut: { side: "v2:B" } }, at)).toEqual({
      ok: true,
      state: { marks: {}, cut: ["h1:3", "h2:1"] },
    });
    expect(cutting(scene, "v2:B", "v2:B")).toEqual(cells.start(scene));
    const whole = read({ sheet: bar, operations: { cut: {} } });
    expect(reason(whole, cutting(whole, "v2:B"), { cut: { side: "v2:B" } })).toBe("cut");
  });

  test("takes back the run a cut there cuts, but never a side the scene starts cut", () => {
    const line = read({ sheet: bar, operations: { cut: { sketch: true, along: "line" } } });
    expect(cutting(line, "v1:A")).toEqual({ marks: {}, cut: ["v1:A", "v1:B", "v1:C"] });
    expect(cutting(line, "v1:A", "v2:B", "v1:B")).toEqual({
      marks: {},
      cut: ["v2:A", "v2:B", "v2:C"],
    });
    const given = read({ sheet: bar, operations: { cut: { sketch: true, sides: ["v1:A"] } } });
    const start = cells.start(given);
    expect(reason(given, start, { cut: { side: "v1:A" } })).toBe("cut");
    expect(cutting(given, "v2:A", "v2:A")).toEqual(start);
  });

  test("is no state of the scene's graph: the solver is given the sheet as the scene starts it", () => {
    const scene = read(sketch);
    expect(cells.graphState?.(scene, cutting(scene, "v1:A"))).toEqual(cells.start(scene));
    const given = read({ sheet: bar, operations: { cut: { sketch: true, sides: ["h1:1"] } } });
    expect(cells.start(given).cut).toEqual(["h1:1"]);
    expect(cells.graphState?.(given, cutting(given, "v1:A")).cut).toEqual(["h1:1"]);
    // A cut a goal reads stays the state's own.
    const plain = read({ sheet: bar, operations: { cut: {} } });
    const state = cutting(plain, "v1:A");
    expect(cells.graphState?.(plain, state)).toBe(state);
  });

  test("is read by no goal: the parts, the nodes and the sides are those of the sheet uncut", () => {
    const alone = (goal: unknown, sheet: unknown = walled) => ({ sheet, operations: {}, goal });
    for (const goal of [
      { parts: {} },
      { largest_part: {} },
      { nodes: { edge: true } },
      { sides: { edge: true } },
    ]) {
      expect(key(beside(goal)), JSON.stringify(goal)).toEqual(key(alone(goal)));
    }
    expect(key(beside({ parts: {} }))).toBe(2);
    expect(key(beside({ largest_part: {} }))).toBe(4);
    expect(states(beside({ parts: {} }))).toBe(1);
    // A sheet whose own cuts pass the limit is still read every way it parts.
    expect(key(beside({ parts_alike_cells: { parts: 2 } }, bar))).toBe(6);
    // A state cut all over still meets the goal, and measures the walls' parts alone.
    const scene = read(beside({ parts: {} }));
    const cut = cutting(scene, "v2:A", "v2:B", "h1:1", "h1:2", "h1:3");
    expect(cells.meets(scene, cut)).toBe(true);
    const asked = cells.asks?.(scene) as { measure: (state: State) => number };
    expect(asked.measure(cut)).toBe(2);
  });

  test("is refused by a goal that asks cuts, named as a sketch", () => {
    const message =
      "the scene's cut is a sketch, which no goal reads, so the goal's sheet is never cut";
    const square = { rows: 2, cols: 2 };
    expect(errors(beside({ cells_apart: {} }, square))).toEqual([
      { path: "/goal/cells_apart", message },
    ]);
    expect(errors(beside({ cut_ways: { parts: 2 } }, square))).toEqual([
      { path: "/goal/cut_ways", message },
    ]);
    // Parts alike ask cuts too, the learner's or an option's: a sketch is neither's.
    expect(errors(beside({ parts_alike: { parts: 2 } }, square))).toEqual([
      { path: "/goal/parts_alike", message },
    ]);
    const options = [
      { id: "a", operations: { cut: { sides: ["v1:A", "v1:B"], sketch: true } } },
      { id: "b", operations: { cut: { sides: ["h1:1", "h1:2"] } } },
    ];
    expect(
      errors({ sheet: square, operations: {}, options, goal: { parts_alike: { parts: 2 } } }),
    ).toEqual([{ path: "/goal/parts_alike", message: `with the option a, ${message}` }]);
  });

  test("stands beside a task's options, whose cuts the goal reads in its place", () => {
    const option = (id: string, ...sides: string[]) => ({ id, operations: { cut: { sides } } });
    const task = {
      sheet: bar,
      operations: { cut: { sketch: true } },
      options: [
        option("a", "v2:A", "v2:B", "v2:C"),
        option("b", "v2:B", "h1:3", "h1:4", "h2:1", "h2:2"),
        option("c", "v3:B", "h1:4", "h2:1", "h2:2", "h2:3"),
      ],
      goal: { parts_alike: { parts: 2, flip: false } },
    };
    expect(errors(task)).toEqual([{ path: "/options", message: expect.stringMatching(/a, b/) }]);
    const things = {
      ...task,
      sheet: { ...bar, things: { nut: { picture: "nut" } }, holds: { A2: "nut", C2: "nut" } },
      goal: { parts_alike: { parts: 2, flip: false, things: true } },
    };
    expect(key(things)).toEqual(["option-b"]);
    expect(states(things)).toBe(4);
    const scene = read(things);
    const cut = cutting(scene, "h1:3", "h1:4", "v2:B", "h2:1", "h2:2");
    expect(cut).toEqual({
      marks: {},
      cut: ["v2:B", "h1:3", "h1:4", "h2:1", "h2:2"],
      option: null,
    });
    expect(cells.meets(scene, cut)).toBe(false);
    expect(cells.moves(scene, cut)).toEqual(["a", "b", "c"].map((id) => ({ option: id })));
  });

  test("is cut as an option by the goal cut_as, the sides exactly, told off the state with no search", () => {
    const option = (id: string, ...sides: string[]) => ({ id, operations: { cut: { sides } } });
    const options = [
      option("a", "v2:A", "v2:B", "v2:C"),
      option("b", "v2:B", "h1:3", "h1:4", "h2:1", "h2:2"),
    ];
    const task = { sheet: bar, operations: { cut: { sketch: true } }, options, options_tap: false };
    const as = { ...task, goal: { cut_as: { option: "b" } } };
    expect(key(as)).toEqual(["option-b"]);
    expect(states(as)).toBe(1);
    const scene = read(as);
    const b = cutting(scene, "h1:3", "h1:4", "v2:B", "h2:1", "h2:2");
    expect(cells.meets(scene, b)).toBe(true);
    // One side short or one past is another cut, as are A's sides.
    expect(cells.meets(scene, cutting(scene, "h1:3", "h1:4", "v2:B", "h2:1"))).toBe(false);
    expect(cells.meets(scene, cutting(scene, "h1:3", "h1:4", "v2:B", "h2:1", "h2:2", "v1:A"))).toBe(
      false,
    );
    expect(cells.meets(scene, cutting(scene, "v2:A", "v2:B", "v2:C"))).toBe(false);
    expect(cells.meets(scene, cells.start(scene))).toBe(false);
    // Whichever option a tap chose, where the options take one, the cut alone meets it.
    const tapped = read({ ...as, options_tap: undefined });
    const chosen = { ...cutting(tapped, "h1:3", "h1:4", "v2:B", "h2:1", "h2:2"), option: "a" };
    expect(cells.meets(tapped, chosen)).toBe(true);
    // It names an option of the scene, of a scene that cuts, beside options alone.
    expect(errors({ ...task, goal: { cut_as: { option: "e" } } })).toEqual([
      { path: "/goal/cut_as/option", message: "no option of the scene has this ID" },
    ]);
    expect(errors({ ...task, goal: { cut_as: { option: "B" } } })).toEqual([
      { path: "/goal/cut_as/option", message: "an option's ID" },
    ]);
    expect(
      errors({
        sheet: bar,
        operations: { cut: { sketch: true } },
        goal: { cut_as: { option: "b" } },
      }),
    ).toEqual([
      { path: "/goal/cut_as", message: "the goal names a task's option, and the scene gives none" },
    ]);
    expect(
      errors({
        sheet: bar,
        operations: {},
        options: [
          { id: "a", operations: {} },
          { id: "b", operations: {} },
        ],
        goal: { cut_as: { option: "b" } },
      }),
    ).toEqual([
      {
        path: "/goal/cut_as",
        message: "the scene allows no operation cut, so the sheet is never cut",
      },
    ]);
    // The state is the scene's own: options that cut beside a scene that does not are no cut.
    expect(errors({ ...task, operations: {}, goal: { cut_as: { option: "b" } } })).toEqual([
      {
        path: "/goal/cut_as",
        message: "the scene allows no operation cut, so the sheet is never cut",
      },
    ]);
  });

  test("is true or left out, and lies on the flat panel", () => {
    expect(errors({ sheet: bar, operations: { cut: { sketch: false } } })).toEqual([
      { path: "/operations/cut/sketch", message: "true, or left out" },
    ]);
    expect(read({ ...sketch, view: "flat" }).view).toBe("flat");
    expect(read({ sheet: bar, view: "flat", operations: { cut: {} } }).operations).toHaveLength(1);
  });
});
