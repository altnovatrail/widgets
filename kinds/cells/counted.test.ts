// The count shown from an end of a row or a column of things, by the kind as the registry
// assembles it: what the scene vectors hold case by case, here rule by rule, with the errors of
// its reading and the schema held to it by Ajv.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import { countedCells, countedFrom, countFrom } from "./counted.ts";
import { cells } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { ends, thingsFrom } from "./position.ts";
import { registry } from "./registry.ts";
import type { State } from "./sheet.ts";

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

const play = (scene: Scene, state: State, move: unknown) => {
  const played = cells.play(scene, state, { count_from: move } as Move, at);
  return played.ok ? played.state : played.reason;
};

const things = { cat: { picture: "cat" }, owl: { picture: "owl" }, fox: { picture: "fox" } };
/** A row of five cells: a cat, an empty cell, a hole, an owl and a fox. */
const row = { rows: 1, cols: 5, holes: ["A3"], things, holds: { A1: "cat", A4: "owl", A5: "fox" } };
/** A column of four cells: a cat, an owl, an empty cell and a fox. */
const column = { rows: 4, cols: 1, things, holds: { A1: "cat", B1: "owl", D1: "fox" } };

const scene = (sheet: unknown, goal?: unknown) => ({
  sheet,
  operations: { count_from: {} },
  ...(goal === undefined ? {} : { goal }),
});

describe("the kind", () => {
  test("has the count from an end in its registry, an operation the flat panel lays", () => {
    expect(registry.operations).toContain(countFrom);
    expect(countFrom.flat).toBe(true);
  });
});

describe("the count from an end", () => {
  test("starts with no count, and keeps the end a move names, another in its place", () => {
    const s = read(scene(row));
    let state = cells.start(s);
    expect(state).toEqual({ marks: {}, counted_from: null });
    expect(countedFrom(s.sheet, state)).toBeUndefined();
    expect(countedCells(s.sheet, state)).toEqual([]);
    state = play(s, state, { end: "left" }) as State;
    expect(state).toEqual({ marks: {}, counted_from: "left" });
    expect(play(s, state, { end: "left" })).toBe(state);
    state = play(s, state, { end: "right" }) as State;
    expect(state).toEqual({ marks: {}, counted_from: "right" });
    expect(countedFrom(s.sheet, state)).toBe("right");
  });

  test("counts the things from the end, empty cells and holes passed over", () => {
    const across = read(scene(row)).sheet;
    expect(countedCells(across, { marks: {}, counted_from: "left" })).toEqual([0, 3, 4]);
    expect(countedCells(across, { marks: {}, counted_from: "right" })).toEqual([4, 3, 0]);
    const down = read(scene(column)).sheet;
    expect(countedCells(down, { marks: {}, counted_from: "top" })).toEqual([0, 1, 3]);
    expect(countedCells(down, { marks: {}, counted_from: "bottom" })).toEqual([3, 1, 0]);
  });

  test("refuses an end the sheet's line has not, and a move that names none", () => {
    const across = read(scene(row));
    const down = read(scene(column));
    for (const end of ["top", "bottom"]) {
      expect(play(across, cells.start(across), { end })).toBe("no-end");
      expect(thingsFrom(across.sheet, end as "top")).toBeUndefined();
    }
    for (const end of ["left", "right"]) {
      expect(play(down, cells.start(down), { end })).toBe("no-end");
    }
    for (const move of [{}, { end: "middle" }, { end: 1 }, { end: "left", nth: 2 }, "left", null]) {
      expect(play(across, cells.start(across), move), JSON.stringify(move)).toBe("no-end");
    }
  });

  test("counts from every end on a sheet of one cell, a row and a column at once", () => {
    const one = read(scene({ rows: 1, cols: 1, things, holds: { A1: "cat" } }));
    for (const end of ends) {
      expect(play(one, cells.start(one), { end })).toEqual({ marks: {}, counted_from: end });
    }
  });

  test("reads a state from outside that names no end of the sheet as no count", () => {
    const s = read(scene(row));
    for (const end of ["top", "middle", 1, null]) {
      expect(countedFrom(s.sheet, { marks: {}, counted_from: end })).toBeUndefined();
      expect(countedCells(s.sheet, { marks: {}, counted_from: end })).toEqual([]);
    }
    expect(countedFrom(s.sheet, { marks: {} })).toBeUndefined();
    expect(play(s, { marks: {}, counted_from: "top" }, { end: "left" })).toEqual({
      marks: {},
      counted_from: "left",
    });
  });

  test("brings no goal closer: the search tries none, and the goal reads the tap alone", () => {
    const goal = { thing_at: { nth: 2, end: "right" } };
    const s = read({ ...scene(row, goal), operations: { choose: {}, count_from: {} } });
    expect(cells.moves(s, cells.start(s)).some((move) => "count_from" in move)).toBe(false);
    expect(cells.meets(s, { marks: {}, chosen: "A4", counted_from: "left" })).toBe(true);
    expect(cells.meets(s, { marks: {}, chosen: null, counted_from: "right" })).toBe(false);
    const graph = stateGraph(cells, scene(row, goal), "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(1);
  });

  test("is a showing made a move: the scene's graph holds a state that counts as the state that does not", () => {
    expect(countFrom.showing).toBe(true);
    const goal = { thing_at: { nth: 2, end: "right" } };
    const input = { ...scene(row, goal), operations: { choose: {}, count_from: {} } };
    const s = read(input);
    const graph = stateGraph(cells, input, "0");
    if (!graph.ok) throw new Error("undecided");
    const counted = { marks: {}, chosen: "A1", counted_from: "left" };
    expect(cells.graphState?.(s, counted)).toEqual({ ...counted, counted_from: null });
    const node = graph.graph.at(counted);
    expect(node?.state).toEqual({ marks: {}, chosen: "A1", counted_from: null });
    expect(node?.distance).toBe(1);
    expect(graph.graph.at({ marks: {}, chosen: "A4", counted_from: "right" })?.goal).toBe(true);
    // A cell no move chooses stays no state of the graph, counted or not.
    expect(graph.graph.at({ marks: {}, chosen: "B9", counted_from: "left" })).toBeUndefined();
  });

  test("names what it cannot read", () => {
    const path = "/operations/count_from";
    expect(errors(scene({ rows: 2, cols: 2, things, holds: { A1: "cat" } }))).toEqual([
      { path, message: "things are counted from an end of one row or one column" },
    ]);
    expect(errors(scene({ rows: 1, cols: 3 }))).toEqual([
      { path, message: "no cell of the sheet holds a thing to count" },
    ]);
    expect(errors({ sheet: row, operations: { count_from: { end: "left" } } })).toEqual([
      { path: `${path}/end`, message: "no member of this name is allowed here" },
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

  test("takes the operation with no parameters, its move and its member of the state", () => {
    expect(sceneValid(scene(row))).toBe(true);
    expect(sceneValid({ sheet: row, operations: { count_from: { end: "left" } } })).toBe(false);
    for (const end of ends) {
      expect(moveValid({ count_from: { end } })).toBe(true);
      expect(stateValid({ marks: {}, counted_from: end })).toBe(true);
    }
    expect(stateValid({ marks: {}, counted_from: null })).toBe(true);
    for (const move of [{}, { end: "middle" }, { end: "left", nth: 2 }]) {
      expect(moveValid({ count_from: move }), JSON.stringify(move)).toBe(false);
    }
    expect(stateValid({ marks: {}, counted_from: "middle" })).toBe(false);
  });

  test("has the schema's parts of the operation as the operation gives them", () => {
    expect(schema.$defs.operations.properties.count_from).toEqual(countFrom.schema.options);
    expect(schema.$defs.move.properties.count_from).toEqual(countFrom.schema.move);
  });
});
