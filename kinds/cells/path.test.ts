// The path and its goals, by the kind as the registry assembles it: what the scene vectors hold
// case by case, here rule by rule, with the errors of their reading, and the size of the state
// graphs that bound the scenes of paths within the kind's limit.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { cells, limit } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { isClosed } from "./path.ts";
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

const play = (scene: Scene, state: State, move: unknown) =>
  cells.play(scene, state, move as Move, at);

const reason = (scene: Scene, state: State, move: unknown) => {
  const p = play(scene, state, move);
  return p.ok ? undefined : p.reason;
};

const targets = (scene: Scene, state: State) =>
  cells.moves(scene, state).map((move) => (move.path as { to: string }).to);

const states = (input: unknown): number | string => {
  const g = stateGraph(cells, input, "0");
  return g.ok ? g.graph.nodes.length : g.undecided;
};

const key = (input: unknown): Json => {
  const proof = proofJson(prove(cells, input, "0")) as { key?: Json; undecided?: string };
  return proof.key ?? (proof.undecided as string);
};

const sheet3 = { rows: 3, cols: 3 };

describe("reading a path", () => {
  test("starts the path on its cell, in the member path of the state", () => {
    const scene = read({ sheet: sheet3, operations: { path: { from: "B2" } } });
    expect(cells.start(scene)).toEqual({ marks: {}, path: ["B2"] });
  });

  test("names a start on a hole or off the sheet, and a direction unknown or named twice", () => {
    expect(
      errors({
        sheet: { ...sheet3, holes: ["A1"] },
        operations: { path: { from: "A1", directions: ["up", "north", "up"] } },
      }),
    ).toEqual([
      { path: "/operations/path/from", message: "a hole: no path starts on it" },
      { path: "/operations/path/directions/1", message: "a direction" },
      { path: "/operations/path/directions/2", message: "a direction named twice" },
    ]);
    expect(errors({ sheet: sheet3, operations: { path: { from: "D1", directions: [] } } })).toEqual(
      [
        { path: "/operations/path/from", message: "no cell D1 on a sheet of 3 × 3" },
        { path: "/operations/path/directions", message: "an array of at least 1 items" },
      ],
    );
    expect(errors({ sheet: sheet3, operations: { path: {} } })).toEqual([
      { path: "/operations/path", message: 'the member "from" is missing' },
    ]);
  });

  test("names a goal's cell on a hole or on the start, a cell passed twice or a hole passed", () => {
    expect(
      errors({
        sheet: { ...sheet3, holes: ["B2"] },
        operations: { path: { from: "A1" } },
        goal: { path_to: { cell: "A1", through: ["C3", "C3", "B2"] } },
      }),
    ).toEqual([
      { path: "/goal/path_to/through/1", message: "a cell named twice" },
      { path: "/goal/path_to/through/2", message: "a hole: no path passes it" },
      {
        path: "/goal/path_to/cell",
        message: "the path starts on it: a path that ends there is no way",
      },
    ]);
    expect(
      errors({
        sheet: { ...sheet3, holes: ["B2"] },
        operations: { path: { from: "A1" } },
        goal: { path_count: { cell: "B2", through: [] } },
      }),
    ).toEqual([
      { path: "/goal/path_count/cell", message: "a hole: no path ends on it" },
      { path: "/goal/path_count/through", message: "an array of at least 1 items" },
    ]);
  });

  test("refuses a goal of a path where the scene allows none, or a count beside another operation", () => {
    expect(
      errors({ sheet: sheet3, operations: { paint: { color: "red" } }, goal: { path_closed: {} } }),
    ).toEqual([
      {
        path: "/goal/path_closed",
        message: "the scene allows no operation path, so no path is drawn",
      },
    ]);
    expect(
      errors({
        sheet: sheet3,
        operations: { step: { cell: "A1" } },
        goal: { path_to: { cell: "C3" } },
      }),
    ).toEqual([
      { path: "/goal/path_to", message: "the scene allows no operation path, so no path is drawn" },
    ]);
    expect(
      errors({
        sheet: sheet3,
        operations: { paint: { color: "red" }, path: { from: "A1" } },
        goal: { path_count: { cell: "C3" } },
      }),
    ).toEqual([
      {
        path: "/goal/path_count",
        message:
          "the scene allows paint beside path: a count of paths counts the path's states alone",
      },
    ]);
    // Where the path's own parameters fail, their error alone is named.
    expect(
      errors({
        sheet: sheet3,
        operations: { path: { from: "Z9" } },
        goal: { path_count: { cell: "C3" } },
      }),
    ).toEqual([{ path: "/operations/path/from", message: "no cell Z9 on a sheet of 3 × 3" }]);
    expect(
      errors({
        sheet: sheet3,
        operations: { path: { from: "A1" } },
        goal: { path_closed: { x: 1 } },
      }),
    ).toEqual([{ path: "/goal/path_closed/x", message: "no member of this name is allowed here" }]);
  });
});

describe("a step of the path", () => {
  const scene = read({
    sheet: { ...sheet3, holes: ["C1"], walls: [["A2", "B2"]] },
    operations: { path: { from: "A1" } },
  });
  const start = cells.start(scene);

  test("goes onto a cell beside its last one, in reading order of the cells it may go to", () => {
    expect(targets(scene, start)).toEqual(["A2", "B1"]);
    expect(play(scene, start, { path: { to: "B1" } })).toEqual({
      ok: true,
      state: { marks: {}, path: ["A1", "B1"] },
    });
    // A wall below A2 and a hole below B1 are no steps; the cell just left is the step back.
    expect(targets(scene, { marks: {}, path: ["A1", "A2"] })).toEqual(["A1", "A3"]);
    expect(targets(scene, { marks: {}, path: ["A1", "B1"] })).toEqual(["A1", "B2"]);
  });

  test("refuses what is no cell, no path, a closed route, a hole, a wall, a cell apart or visited", () => {
    expect(reason(scene, start, { path: { to: "D1" } })).toBe("no-cell");
    expect(reason(scene, start, { path: { to: "B1", x: 1 } })).toBe("no-cell");
    expect(reason(scene, start, { path: "B1" })).toBe("no-cell");
    expect(reason(scene, { marks: {} }, { path: { to: "B1" } })).toBe("no-path");
    expect(reason(scene, { marks: {}, path: [] }, { path: { to: "B1" } })).toBe("no-path");
    expect(reason(scene, { marks: {}, path: [1] }, { path: { to: "B1" } })).toBe("no-path");
    // A path the rules never draw: off its start, with a jump, through a wall, on past its close.
    for (const drawn of [
      ["B1"],
      ["A1", "B2"],
      ["A1", "A2", "B2"],
      ["A1", "A2", "A3", "B3", "B2", "B1", "A1", "A2"],
    ]) {
      expect(reason(scene, { marks: {}, path: drawn }, { path: { to: "B3" } })).toBe("no-path");
    }
    expect(reason(scene, { marks: {}, path: ["A1", "B1"] }, { path: { to: "C1" } })).toBe("hole");
    expect(reason(scene, { marks: {}, path: ["A1", "A2"] }, { path: { to: "B2" } })).toBe("wall");
    expect(reason(scene, start, { path: { to: "C1" } })).toBe("not-a-step");
    expect(reason(scene, start, { path: { to: "B2" } })).toBe("not-a-step");
    expect(reason(scene, start, { path: { to: "A3" } })).toBe("not-a-step");
    expect(reason(scene, start, { path: { to: "A1" } })).toBe("not-a-step");
    const turned = { marks: {}, path: ["A1", "B1", "B2", "C2", "C3", "B3"] };
    expect(reason(scene, turned, { path: { to: "B2" } })).toBe("visited");
    const route = { marks: {}, path: ["A1", "A2", "A3", "B3", "B2", "B1", "A1"] };
    expect(reason(scene, route, { path: { to: "A2" } })).toBe("closed");
    expect(targets(scene, route)).toEqual(["B1"]);
    expect(targets(scene, { marks: {}, path: "A1" })).toEqual([]);
  });

  test("closes a route back on its first cell, from the third cell drawn on", () => {
    const open = { marks: {}, path: ["A1", "A2", "A3", "B3", "B2", "B1"] };
    // The first cell closes it; B2, the cell before the last, takes the last step back.
    expect(targets(scene, open)).toEqual(["A1", "B2"]);
    const played = play(scene, open, { path: { to: "A1" } });
    expect(played.ok && played.state.path).toEqual([...open.path, "A1"]);
    expect(isClosed([0, 1, 4, 3, 0])).toBe(true);
    expect(isClosed([0, 1, 0])).toBe(false);
  });

  test("takes the last step back by a step onto the cell before its last, down to its first", () => {
    const walked = { marks: {}, path: ["A1", "B1", "B2"] };
    expect(play(scene, walked, { path: { to: "B1" } })).toEqual({
      ok: true,
      state: { marks: {}, path: ["A1", "B1"] },
    });
    expect(play(scene, { marks: {}, path: ["A1", "B1"] }, { path: { to: "A1" } })).toEqual({
      ok: true,
      state: { marks: {}, path: ["A1"] },
    });
    // A closed route takes its close back, and nothing below the first cell is taken.
    const route = { marks: {}, path: ["A1", "A2", "A3", "B3", "B2", "B1", "A1"] };
    expect(play(scene, route, { path: { to: "B1" } })).toEqual({
      ok: true,
      state: { marks: {}, path: route.path.slice(0, -1) },
    });
    expect(targets(scene, start)).not.toContain("A1");
    // Back in a direction the scene does not allow a step in, as left of a path going right.
    const right = read({
      sheet: sheet3,
      operations: { path: { from: "B1", directions: ["right", "down"] } },
    });
    const on = { marks: {}, path: ["B1", "B2"] };
    expect(targets(right, on)).toEqual(["B1", "B3", "C2"]);
    expect(play(right, on, { path: { to: "B1" } })).toEqual({
      ok: true,
      state: { marks: {}, path: ["B1"] },
    });
  });

  test("goes only in the directions the scene allows", () => {
    const right = read({
      sheet: sheet3,
      operations: { path: { from: "B2", directions: ["right", "down"] } },
    });
    expect(targets(right, cells.start(right))).toEqual(["B3", "C2"]);
    expect(reason(right, cells.start(right), { path: { to: "A2" } })).toBe("not-a-step");
    expect(reason(right, cells.start(right), { path: { to: "B1" } })).toBe("not-a-step");
    const up = read({
      sheet: sheet3,
      operations: { path: { from: "B2", directions: ["up", "left"] } },
    });
    expect(targets(up, cells.start(up))).toEqual(["A2", "B1"]);
  });
});

describe("the goals of a path", () => {
  const scene = read({
    sheet: sheet3,
    operations: { path: { from: "A1" } },
    goal: { path_to: { cell: "C3", through: ["B2"] } },
  });

  test("meet a path that ends on the cell past every cell named", () => {
    expect(cells.meets(scene, { marks: {}, path: ["A1", "A2", "B2", "B3", "C3"] })).toBe(true);
    expect(cells.meets(scene, { marks: {}, path: ["A1", "A2", "A3", "B3", "C3"] })).toBe(false);
    expect(cells.meets(scene, { marks: {}, path: ["A1", "A2", "B2", "B3"] })).toBe(false);
    expect(cells.meets(scene, { marks: {} })).toBe(false);
    expect(cells.meets(scene, { marks: {}, path: ["A1", "B2", "C3"] })).toBe(false);
  });

  test("a closed route, whose measure is the cells it visits", () => {
    const route = read({
      sheet: sheet3,
      operations: { path: { from: "A1" } },
      goal: { path_closed: {} },
    });
    expect(cells.meets(route, { marks: {}, path: ["A1", "A2", "B2", "B1", "A1"] })).toBe(true);
    expect(cells.meets(route, { marks: {}, path: ["A1", "A2", "B2", "B1"] })).toBe(false);
    expect(cells.meets(route, { marks: {} })).toBe(false);
    expect(cells.meets(route, { marks: {}, path: ["A1", "A1", "A1", "A1"] })).toBe(false);
    const asks = cells.asks?.(route);
    expect(asks?.key).toBe("max");
    if (asks?.key === "max") {
      expect(asks.measure({ marks: {}, path: ["A1", "A2", "B2", "B1", "A1"] })).toBe(4);
      expect(asks.measure({ marks: {} })).toBe(0);
    }
  });

  test("give the course's keys: the fewest steps, the count of paths, the longest route", () => {
    const rightDown = { from: "A1", directions: ["right", "down"] };
    expect(
      key({ sheet: sheet3, operations: { path: rightDown }, goal: { path_to: { cell: "C3" } } }),
    ).toBe(4);
    expect(
      key({ sheet: sheet3, operations: { path: rightDown }, goal: { path_count: { cell: "C3" } } }),
    ).toBe(6);
    expect(
      key({
        sheet: sheet3,
        operations: { path: rightDown },
        goal: { path_count: { cell: "C3", through: ["B2"] } },
      }),
    ).toBe(4);
    expect(
      key({ sheet: sheet3, operations: { path: { from: "B2" } }, goal: { path_closed: {} } }),
    ).toBe(8);
    expect(
      key({ sheet: sheet3, operations: { path: rightDown }, goal: { path_count: { cell: "A1" } } }),
    ).toBe("invalid");
    expect(
      key({
        sheet: sheet3,
        operations: { path: { from: "C3", directions: ["right", "down"] } },
        goal: { path_count: { cell: "A1" } },
      }),
    ).toBe("unreachable");
  });
});

describe("the state graphs of paths", () => {
  // The scenes of paths the kind's limit takes: right and down on a sheet up to 6 by 6, every
  // direction up to 4 by 4; one more row or column passes it.
  test("lie within the limit up to 6 by 6 in two directions and 4 by 4 in all four", () => {
    const square = (n: number, directions?: string[]) => ({
      sheet: { rows: n, cols: n },
      operations: { path: directions === undefined ? { from: "A1" } : { from: "A1", directions } },
    });
    expect(states(square(6, ["right", "down"]))).toBe(923);
    expect(states(square(7, ["right", "down"]))).toBe("limit");
    expect(states(square(4))).toBe(2305);
    expect(states(square(5))).toBe("limit");
    expect(states(square(4, ["left", "right", "down"]))).toBeLessThanOrEqual(limit);
    expect(states(square(5, ["left", "right", "down"]))).toBe("limit");
  });
});
