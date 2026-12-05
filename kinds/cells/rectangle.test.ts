// The rectangle and its goal, by the kind as the registry assembles it: what the scene vectors hold
// case by case, here rule by rule, with the errors of their reading, the count of its moves before
// they are listed, and the sheets whose graphs keep within the kind's limits.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { cells } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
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
  cells.play(scene, state, { rectangle: move } as Move, at);

const reason = (scene: Scene, state: State, move: unknown) => {
  const p = play(scene, state, move);
  return p.ok ? undefined : p.reason;
};

const drawn = (scene: Scene, state: State, move: unknown): State => {
  const p = play(scene, state, move);
  if (!p.ok) throw new Error(p.reason);
  return p.state;
};

const states = (input: unknown): number | string => {
  const g = stateGraph(cells, input, "0");
  return g.ok ? g.graph.nodes.length : `${g.undecided} ${"passes" in g ? g.passes : ""}`;
};

const key = (input: unknown): Json => {
  const proof = proofJson(prove(cells, input, "0")) as { key?: Json; undecided?: string };
  return proof.key ?? (proof.undecided as string);
};

const sheet = (rows: number, cols: number, holes: readonly string[] = []) => ({
  sheet: { rows, cols, holes },
  operations: { rectangle: {} },
});

const goal = (square?: boolean) => ({
  rectangle_area_perimeter: square === undefined ? {} : { square },
});

describe("reading a rectangle", () => {
  test("starts with no rectangle drawn, null in the member rectangle of the state", () => {
    expect(cells.start(read(sheet(2, 2)))).toEqual({ marks: {}, rectangle: null });
  });

  test("takes no parameter", () => {
    expect(errors({ ...sheet(2, 2), operations: { rectangle: { cells: 2 } } })).toEqual([
      { path: "/operations/rectangle/cells", message: "no member of this name is allowed here" },
    ]);
    expect(errors({ ...sheet(2, 2), operations: { rectangle: [] } })).toEqual([
      { path: "/operations/rectangle", message: "an object" },
    ]);
  });
});

describe("drawing a rectangle", () => {
  const scene = read(sheet(3, 4, ["B2"]));
  const start = cells.start(scene);

  test("keeps its top left cell and its bottom right, by its corners in either order", () => {
    for (const [from, to] of [
      ["A3", "C4"],
      ["C4", "A3"],
      ["A4", "C3"],
      ["C3", "A4"],
    ]) {
      expect(drawn(scene, start, { from, to }).rectangle).toEqual({ from: "A3", to: "C4" });
    }
    expect(drawn(scene, start, { from: "C1", to: "C1" }).rectangle).toEqual({
      from: "C1",
      to: "C1",
    });
  });

  test("draws a rectangle again in place of the one before, and the same one gives the state back", () => {
    const once = drawn(scene, start, { from: "A3", to: "C4" });
    expect(drawn(scene, once, { from: "C1", to: "C4" }).rectangle).toEqual({
      from: "C1",
      to: "C4",
    });
    const p = play(scene, once, { from: "C4", to: "A3" });
    expect(p.ok && p.state).toBe(once);
  });

  test("refuses a corner that is no cell of the sheet, a rectangle over a hole, a state it never draws", () => {
    expect(reason(scene, start, { from: "A1" })).toBe("no-cell");
    expect(reason(scene, start, { from: "A1", to: "D1" })).toBe("no-cell");
    expect(reason(scene, start, { from: "A1", to: "C3", by: 1 })).toBe("no-cell");
    expect(reason(scene, start, "A1")).toBe("no-cell");
    expect(reason(scene, start, { from: "A1", to: "B2" })).toBe("hole");
    expect(reason(scene, start, { from: "C1", to: "A4" })).toBe("hole");
    for (const rectangle of [
      undefined,
      "A1",
      [],
      { from: "A1" },
      { from: "A1", to: "A1", by: 1 },
      { from: "A1", to: "Z9" },
      { from: 1, to: "A1" },
      { from: "C4", to: "A3" },
      { from: "A4", to: "C3" },
      { from: "A1", to: "C3" },
    ]) {
      const state = { ...start, rectangle: rectangle as Json };
      expect(reason(scene, state, { from: "A1", to: "A1" }), JSON.stringify(rectangle)).toBe(
        "no-rectangle",
      );
      expect(cells.moves(scene, state)).toEqual([]);
      expect(cells.leastMoves?.(scene, state)).toBe(0);
    }
  });

  test("tries every rectangle with no hole from the sheet with none drawn, by its top left, then its bottom right", () => {
    const moves = cells.moves(scene, start).map((move) => move.rectangle as Json);
    expect(moves.slice(0, 6)).toEqual([
      { from: "A1", to: "A1" },
      { from: "A1", to: "A2" },
      { from: "A1", to: "A3" },
      { from: "A1", to: "A4" },
      { from: "A1", to: "B1" },
      { from: "A1", to: "C1" },
    ]);
    expect(moves).not.toContainEqual({ from: "A1", to: "B2" });
    expect(moves).toContainEqual({ from: "A3", to: "C4" });
    expect(moves).toContainEqual({ from: "B3", to: "C4" });
    expect(new Set(moves.map((move) => JSON.stringify(move))).size).toBe(moves.length);
    expect(cells.moves(scene, drawn(scene, start, { from: "A1", to: "A1" }))).toEqual([]);
  });

  test("counts as many moves before it lists them as it lists, whatever the holes", () => {
    for (const [rows, cols, holes] of [
      [1, 1, []],
      [3, 4, ["B2"]],
      [4, 4, ["A1", "D4", "B3"]],
      [5, 3, ["C1", "C2", "C3"]],
      [6, 6, ["A6", "F1", "C3", "D4"]],
    ] as const) {
      const s = read(sheet(rows, cols, holes));
      const first = cells.start(s);
      expect(cells.leastMoves?.(s, first), `${rows} × ${cols}`).toBe(cells.moves(s, first).length);
    }
    const whole = read(sheet(26, 26));
    expect(cells.leastMoves?.(whole, cells.start(whole))).toBe(351 * 351);
  });
});

describe("the goal of a rectangle with as many cells inside as sides round its edge", () => {
  const task = read({ ...sheet(6, 6), goal: goal(false) });
  const start = cells.start(task);
  const meets = (scene: Scene, from: string, to: string) =>
    cells.meets(scene, drawn(scene, start, { from, to }));

  test("meets 3 by 6 either way round and leaves out the square where it asks for no square", () => {
    expect(cells.meets(task, start)).toBe(false);
    expect(meets(task, "A1", "C6")).toBe(true);
    expect(meets(task, "A1", "F3")).toBe(true);
    for (const [from, to] of [
      ["A1", "D4"],
      ["A1", "B5"],
      ["A1", "B2"],
      ["A1", "D5"],
    ] as const) {
      expect(meets(task, from, to), `${from}:${to}`).toBe(false);
    }
    const square = read({ ...sheet(5, 5), goal: goal(true) });
    expect(meets(square, "A1", "D4")).toBe(true);
    const either = read({ ...sheet(5, 5), goal: goal() });
    expect(meets(either, "B2", "E5")).toBe(true);
  });

  test("gives the sides, the shorter first, as the key, or that the goal cannot be met", () => {
    expect(key({ ...sheet(6, 6), goal: goal(false) })).toEqual([3, 6]);
    expect(key({ ...sheet(3, 6), goal: goal() })).toEqual([3, 6]);
    expect(key({ ...sheet(6, 3), goal: goal() })).toEqual([3, 6]);
    expect(key({ ...sheet(4, 4), goal: goal() })).toEqual([4, 4]);
    expect(key({ ...sheet(9, 9), goal: goal(true) })).toEqual([4, 4]);
    expect(key({ ...sheet(4, 4), goal: goal(false) })).toBe("unreachable");
    expect(key({ ...sheet(5, 6), goal: goal(true) })).toEqual([4, 4]);
    expect(key({ ...sheet(3, 3), goal: goal() })).toBe("unreachable");
  });

  test("refuses a scene where rectangles of two pairs of sides with no hole meet it", () => {
    const message =
      "rectangles of sides 3 and 6 and of sides 4 and 4 meet the goal on this sheet, so its key would be no one pair: square says which";
    expect(errors({ ...sheet(6, 6), goal: goal() })).toEqual([
      { path: "/goal/rectangle_area_perimeter", message },
    ]);
    // Every square of 4 by 4 on 6 by 6 covers C3, and a row of D to F holds 3 by 6.
    expect(key({ ...sheet(6, 6, ["C3"]), goal: goal() })).toEqual([3, 6]);
    // Every 3 by 6 on 6 by 6 covers B2 or E5, and the square A3 to D6 neither.
    expect(key({ ...sheet(6, 6, ["B2", "E5"]), goal: goal() })).toEqual([4, 4]);
  });

  test("names a square that is no boolean, and a scene that allows no rectangle", () => {
    expect(errors({ ...sheet(6, 6), goal: { rectangle_area_perimeter: { square: 1 } } })).toEqual([
      { path: "/goal/rectangle_area_perimeter/square", message: "true or false" },
    ]);
    expect(
      errors({
        sheet: { rows: 6, cols: 6 },
        operations: { paint: { color: "red" } },
        goal: goal(false),
      }),
    ).toEqual([
      {
        path: "/goal/rectangle_area_perimeter",
        message: "the scene allows no operation rectangle, so no rectangle is drawn",
      },
    ]);
    // The rectangle's own error stands alone.
    expect(
      errors({ ...sheet(6, 6), operations: { rectangle: { cells: 1 } }, goal: goal(false) }),
    ).toEqual([
      { path: "/operations/rectangle/cells", message: "no member of this name is allowed here" },
    ]);
  });

  test("meets no state whose rectangle the rules never draw", () => {
    expect(cells.meets(task, { ...start, rectangle: { from: "C6", to: "A1" } })).toBe(false);
  });
});

describe("the sheets of a rectangle within the kind's limits", () => {
  test("a star from the sheet with none drawn: 9 by 9 within the limit of states, 10 by 10 past it", () => {
    expect(states({ ...sheet(6, 6), goal: goal(false) })).toBe(1 + 21 * 21);
    expect(states(sheet(9, 9))).toBe(1 + 45 * 45);
    expect(states(sheet(4, 23))).toBe(1 + 10 * 276);
    expect(states(sheet(10, 10))).toBe("limit states");
  });

  test("stops on 26 by 26 on the count of the first state's moves, past the limit of work", () => {
    expect(states(sheet(26, 26))).toBe("limit work");
  });
});
