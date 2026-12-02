// The operations fold and paint and the goals of paint, by the kind as the registry assembles it:
// what the scene vectors hold case by case, here rule by rule, with the errors of their reading.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { stateGraph } from "../../cores/search.ts";
import { cells, limit } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { gridLines } from "./line.ts";
import { registry } from "./registry.ts";
import { readSheet, type Sheet, type State } from "./sheet.ts";

const at = { version: 0, seed: "0" };
const red = { color: "red" };

function read(input: unknown): Scene {
  const r = cells.read(input);
  if (!r.ok) {
    throw new Error(JSON.stringify(r.errors));
  }
  return r.scene;
}

function sheet(input: unknown): Sheet {
  const s = readSheet(input, "", []);
  if (s === undefined) {
    throw new Error("no sheet");
  }
  return s;
}

const play = (scene: Scene, state: State, move: unknown) =>
  cells.play(scene, state, move as Move, at);

describe("the kind", () => {
  test("has fold, paint and their goals in its registry, within its limit", () => {
    expect(registry.operations.map((op) => op.name)).toEqual(
      expect.arrayContaining(["fold", "paint"]),
    );
    expect(registry.goals.map((goal) => goal.name)).toEqual(
      expect.arrayContaining(["all_painted", "cells_painted"]),
    );
    expect(cells.limit).toBe(limit);
  });
});

describe("the lines of a grid", () => {
  test("are the vertical ones from the left, then the horizontal from the top", () => {
    const lines = gridLines(sheet({ rows: 2, cols: 3 }));
    expect(lines.map((line) => line.name)).toEqual(["v1", "v2", "h1"]);
    // v1 lays the columns 1 and 2 on each other; the column 3 lands off the sheet.
    expect(lines[0]?.mirror).toEqual([1, 0, -1, 4, 3, -1]);
    expect(lines[2]?.mirror).toEqual([3, 4, 5, 0, 1, 2]);
  });

  test("pass nothing to or from a hole", () => {
    const lines = gridLines(sheet({ rows: 1, cols: 3, holes: ["A2"] }));
    expect(lines.map((line) => line.mirror)).toEqual([
      [-1, -1, -1],
      [-1, -1, -1],
    ]);
  });

  test("are none on a single cell", () => {
    expect(gridLines(sheet({ rows: 1, cols: 1 }))).toEqual([]);
  });
});

describe("a fold", () => {
  const scene = read({
    sheet: {
      rows: 2,
      cols: 2,
      marks: { A1: { color: "red", number: 3 }, A2: { color: "blue", number: 5 } },
    },
    operations: { fold: red },
  });
  const start = cells.start(scene);

  test("lists every line of the sheet", () => {
    expect(cells.moves(scene, start)).toEqual([{ fold: { line: "v1" } }, { fold: { line: "h1" } }]);
  });

  test("lays its colour over another one, and keeps the numbers", () => {
    expect(play(scene, start, { fold: { line: "v1" } })).toEqual({
      ok: true,
      state: { marks: { A1: { color: "red", number: 3 }, A2: { color: "red", number: 5 } } },
    });
  });

  test("passes paint both ways, whichever part is laid over the other", () => {
    expect(play(scene, start, { fold: { line: "h1" } })).toEqual({
      ok: true,
      state: {
        marks: {
          A1: { color: "red", number: 3 },
          A2: { color: "blue", number: 5 },
          B1: { color: "red" },
        },
      },
    });
  });

  test("gives back the state itself where it lays no paint on a new cell", () => {
    const after = play(scene, start, { fold: { line: "v1" } });
    if (!after.ok) {
      throw new Error(after.reason);
    }
    const again = play(scene, after.state, { fold: { line: "v1" } });
    expect(again.ok && again.state).toBe(after.state);
  });

  test("shares the marks of the cells it leaves, and leaves the state it was given", () => {
    const before = JSON.stringify(start);
    const after = play(scene, start, { fold: { line: "h1" } });
    const marks = (state: State) => state.marks as Record<string, Json>;
    expect(after.ok && marks(after.state).A2).toBe(marks(start).A2);
    expect(marks(start).A1).not.toBe(scene.sheet.marks.get(0));
    expect(marks(start).A1).toEqual(scene.sheet.marks.get(0));
    expect(JSON.stringify(start)).toBe(before);
  });

  test("refuses what is no line of the sheet", () => {
    const proto = Object.assign(Object.create({ line: "v1" }) as object, {});
    for (const move of [
      "v1",
      { line: "v2" },
      { line: 1 },
      { line: "x1" },
      { line: "v1", side: "left" },
      { side: "v1" },
      proto,
      [],
      {},
      null,
    ]) {
      expect(play(scene, start, { fold: move })).toEqual({ ok: false, reason: "no-line" });
    }
  });

  test("reads its colour, or names what is wrong", () => {
    const errors = (fold: unknown) => {
      const r = cells.read({ sheet: { rows: 1, cols: 2 }, operations: { fold } });
      return r.ok ? [] : r.errors;
    };
    expect(errors({ color: "pink" })).toEqual([
      { path: "/operations/fold/color", message: "one of red, blue, green, yellow" },
    ]);
    expect(errors({})).toEqual([
      { path: "/operations/fold", message: 'the member "color" is missing' },
    ]);
    expect(errors({ color: "red", side: "left" })).toEqual([
      { path: "/operations/fold/side", message: "no member of this name is allowed here" },
    ]);
  });
});

describe("paint", () => {
  const scene = read({
    sheet: { rows: 1, cols: 3, holes: ["A3"], marks: { A1: red, A2: { number: 4 } } },
    operations: { paint: red },
  });
  const start = cells.start(scene);

  test("lists the cells, but the holes and those that carry the colour", () => {
    expect(cells.moves(scene, start)).toEqual([{ paint: { cell: "A2" } }]);
  });

  test("paints a cell and keeps its number", () => {
    expect(play(scene, start, { paint: { cell: "A2" } })).toEqual({
      ok: true,
      state: { marks: { A1: red, A2: { color: "red", number: 4 } } },
    });
  });

  test("refuses a hole, a cell painted already, and what is no cell of the sheet", () => {
    expect(play(scene, start, { paint: { cell: "A3" } })).toEqual({ ok: false, reason: "hole" });
    expect(play(scene, start, { paint: { cell: "A1" } })).toEqual({
      ok: false,
      reason: "painted",
    });
    for (const move of [{ cell: "B1" }, { cell: "A2", color: "blue" }, {}, "A2"]) {
      expect(play(scene, start, { paint: move })).toEqual({ ok: false, reason: "no-cell" });
    }
  });
});

describe("the goals of paint", () => {
  const input = (goal: unknown) => ({
    sheet: { rows: 2, cols: 2, holes: ["B2"] },
    operations: { paint: red },
    goal,
  });
  const marks = (...names: string[]): State => ({
    marks: Object.fromEntries(names.map((name) => [name, { ...red }])),
  });

  test("all_painted is met when every cell but the holes carries the colour", () => {
    const scene = read(input({ all_painted: red }));
    expect(cells.meets(scene, marks("A1", "A2"))).toBe(false);
    expect(cells.meets(scene, marks("A1", "A2", "B1"))).toBe(true);
    expect(cells.meets(scene, { marks: { A1: red, A2: red, B1: { color: "blue" } } as Json })).toBe(
      false,
    );
  });

  test("cells_painted is met when every cell it names carries the colour", () => {
    const scene = read(input({ cells_painted: { cells: ["A2"], color: "red" } }));
    expect(cells.meets(scene, marks("A1"))).toBe(false);
    expect(cells.meets(scene, marks("A2"))).toBe(true);
  });

  test("cells_painted names an empty list, a list that is none, and a colour wrong", () => {
    const errors = (goal: unknown) => {
      const r = cells.read(input({ cells_painted: goal }));
      return r.ok ? [] : r.errors;
    };
    expect(errors({ cells: [], color: "red" })).toEqual([
      { path: "/goal/cells_painted/cells", message: "an array of at least 1 items" },
    ]);
    expect(errors({ cells: "A1", color: "pink" })).toEqual([
      { path: "/goal/cells_painted/cells", message: "an array of at least 1 items" },
      { path: "/goal/cells_painted/color", message: "one of red, blue, green, yellow" },
    ]);
    expect(errors({ cells: ["B2", "B2", "A1"], color: "red" })).toEqual([
      { path: "/goal/cells_painted/cells/0", message: "a hole: it never carries a colour" },
      { path: "/goal/cells_painted/cells/1", message: "a cell named twice" },
    ]);
    expect(errors({ cells: ["A1"] })).toEqual([
      { path: "/goal/cells_painted", message: 'the member "color" is missing' },
    ]);
  });
});

describe("the schema of the kind", () => {
  const schema = JSON.parse(readFileSync(new URL("./cells.schema.json", import.meta.url), "utf8"));
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(schema);
  const moveValid = ajv.compile({
    $ref: `${schema.$id}#/$defs/move`,
    unevaluatedProperties: false,
  });
  const stateValid = ajv.compile({
    $ref: `${schema.$id}#/$defs/state`,
    unevaluatedProperties: false,
  });
  const sceneValid = ajv.compile({ $ref: schema.$id });

  test("takes every move the operations list and every state their rules lay", () => {
    const input = {
      sheet: { rows: 3, cols: 2, holes: ["C2"], marks: { A1: red, B2: { number: 1 } } },
      operations: { fold: red, paint: { color: "blue" } },
      goal: { cells_painted: { cells: ["A2", "C1"], color: "red" } },
    };
    expect(sceneValid(input)).toBe(true);
    const scene = read(input);
    const graph = stateGraph(cells, input, "0");
    expect(graph.ok).toBe(true);
    for (const node of graph.ok ? graph.graph.nodes : []) {
      expect(stateValid(node.state)).toBe(true);
      for (const move of cells.moves(scene, node.state)) {
        expect(moveValid(move)).toBe(true);
      }
    }
  });

  test("refuses a fold or a paint with a member more, or a line off its form", () => {
    for (const move of [
      { fold: { line: "v1", side: "left" } },
      { fold: { line: "v26" } },
      { paint: { cell: "A1", color: "red" } },
    ]) {
      expect(moveValid(move)).toBe(false);
    }
  });

  test("refuses a goal of no cells or a colour off the list", () => {
    const base = { sheet: { rows: 1, cols: 1 }, operations: {} };
    expect(sceneValid({ ...base, goal: { cells_painted: { cells: [], color: "red" } } })).toBe(
      false,
    );
    expect(sceneValid({ ...base, goal: { all_painted: { color: "pink" } } })).toBe(false);
  });
});
