// Things in cells, the tap that chooses a cell and the goal of a thing by where it lies, by the kind
// as the registry assembles it: what the scene vectors hold case by case, here rule by rule, with
// the errors of their reading and the schema held to it by Ajv.
import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { pictures as linePictures } from "../line/things.ts";
import { cells } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { registry } from "./registry.ts";
import type { State } from "./sheet.ts";
import { morePictures, pictures } from "./things.ts";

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

const key = (input: unknown): Json => {
  const proof = proofJson(prove(cells, input, "0")) as { key?: Json; undecided?: string };
  return proof.key ?? (proof.undecided as string);
};

const tap = (scene: Scene, state: State, cell: unknown) => {
  const played = cells.play(scene, state, { choose: { cell } } as Move, at);
  return played.ok ? played.state : played.reason;
};

/** A row of things, an ID each or null for an empty cell, the ID its picture's name. */
const row = (...ids: (string | null)[]) => ({
  rows: 1,
  cols: ids.length,
  things: Object.fromEntries(ids.flatMap((id) => (id === null ? [] : [[id, { picture: id }]]))),
  holds: Object.fromEntries(ids.flatMap((id, i) => (id === null ? [] : [[`A${i + 1}`, id]]))),
});

/** A sheet of 3 by 3 of the animals in windows, cat to duck in reading order. */
const windows = {
  rows: 3,
  cols: 3,
  things: Object.fromEntries(
    ["cat", "bear", "mouse", "dog", "owl", "frog", "hen", "pig", "duck"].map((id) => [
      id,
      { picture: id },
    ]),
  ),
  holds: {
    A1: "cat",
    A2: "bear",
    A3: "mouse",
    B1: "dog",
    B2: "owl",
    B3: "frog",
    C1: "hen",
    C2: "pig",
    C3: "duck",
  },
};

const asking = (sheet: unknown, goal: unknown, operations: unknown = { choose: {} }) => ({
  sheet,
  operations,
  goal: { thing_at: goal },
});

describe("the kind", () => {
  test("has the tap on a thing and the goal of a thing in its registry", () => {
    expect(registry.operations.map((op) => op.name)).toContain("choose");
    expect(registry.goals.map((goal) => goal.name)).toContain("thing_at");
  });

  test("names each picture once: a line's, then those beyond them, apart", () => {
    expect(new Set(pictures).size).toBe(pictures.length);
    expect(pictures).toEqual([...linePictures, ...morePictures]);
    for (const picture of morePictures) expect(picture).toMatch(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/);
  });

  test("names in the lessons of positions and paths only pictures of line's set, which are drawn", () => {
    // The pictures beyond a line's have no figures yet: the scenes of the two lessons, each by its
    // stage in its file's name, and the four tasks each gives a learner to do alone are held to
    // those one drawing draws.
    const folder = new URL("./vectors/", import.meta.url);
    const stages = readdirSync(folder).filter((file) =>
      /^(positions|paths)-(riddle|key|fork|box)(-[a-z0-9-]+)?\.json$/.test(file),
    );
    expect(stages.length).toBeGreaterThanOrEqual(6);
    const tasks = [
      ...["positions-toy-box-up-right", "positions-veg-bed-row-two"],
      ...["positions-farm-third-right", "positions-birds-between-owl-hen"],
      ...["paths-duck-bread-strip", "paths-bee-flower-strip", "paths-frog-toy-rooms"],
      "paths-penguin-open-board",
    ].map((name) => `${name}.json`);
    const named = new Set(
      [...stages, ...tasks].flatMap((file) =>
        Array.from(
          readFileSync(new URL(file, folder), "utf8").matchAll(/"picture": "([^"]*)"/g),
          (found) => found[1] as string,
        ),
      ),
    );
    expect(named.size).toBeGreaterThan(50);
    expect(
      [...named].filter((name) => !(linePictures as readonly string[]).includes(name)),
    ).toEqual([]);
  });
});

describe("things in cells", () => {
  test("are read with the sheet, a letter and a named picture among the looks", () => {
    const scene = read({
      sheet: {
        rows: 1,
        cols: 3,
        things: { a: { letter: "A" }, eva: { picture: "girl", name: "Eva" }, n: { card: 3 } },
        holds: { A1: "a", A2: "eva", A3: "n" },
      },
      operations: {},
    });
    expect(scene.sheet.things?.get("a")).toEqual({ letter: "A" });
    expect(scene.sheet.things?.get("eva")).toEqual({ picture: "girl", name: "Eva" });
    expect([...(scene.sheet.holds ?? [])]).toEqual([
      [0, "a"],
      [1, "eva"],
      [2, "n"],
    ]);
  });

  test("leave a sheet without them as it was, with no member", () => {
    const scene = read({ sheet: { rows: 2, cols: 2 }, operations: {} });
    expect(scene.sheet.things).toBeUndefined();
    expect(scene.sheet.holds).toBeUndefined();
  });

  test("name each error of a thing, of its ID and of a cell that holds one", () => {
    expect(
      errors({
        sheet: {
          rows: 1,
          cols: 2,
          things: { x: { letter: "A", color: "red" }, y: { tree: "oak" }, z: 3 },
          holds: { A9: "x", A1: 4 },
        },
        operations: {},
      }),
    ).toEqual([
      { path: "/sheet/things/x/color", message: "no member of this name is allowed here" },
      {
        path: "/sheet/things/y",
        message: "a thing: a bead, a shape, a card, a picture or a letter",
      },
      {
        path: "/sheet/things/z",
        message: "a thing: a bead, a shape, a card, a picture or a letter",
      },
      { path: "/sheet/holds/A9", message: "no cell A9 on a sheet of 1 × 2" },
      { path: "/sheet/holds/A1", message: "the ID of a thing of the sheet's things" },
    ]);
    expect(errors({ sheet: { rows: 1, cols: 1, things: {}, holds: [] }, operations: {} })).toEqual([
      { path: "/sheet/things", message: "1 to 24 things" },
      { path: "/sheet/holds", message: "an object" },
    ]);
    expect(errors({ sheet: { rows: 1, cols: 1, things: "x" }, operations: {} })).toEqual([
      { path: "/sheet/things", message: "an object" },
    ]);
  });
});

describe("a tap on a cell", () => {
  const scene = read({ sheet: row("lemon", null, "pear"), operations: { choose: {} } });
  const start = cells.start(scene);

  test("starts with no cell chosen, and chooses a cell that holds a thing, again to let it go", () => {
    expect(start).toEqual({ marks: {}, chosen: null });
    const chosen = tap(scene, start, "A3") as State;
    expect(chosen).toEqual({ marks: {}, chosen: "A3" });
    expect(tap(scene, chosen, "A1")).toEqual({ marks: {}, chosen: "A1" });
    expect(tap(scene, chosen, "A3")).toEqual({ marks: {}, chosen: null });
  });

  test("refuses a cell with no thing and what is no cell of the sheet", () => {
    expect(tap(scene, start, "A2")).toBe("no-thing");
    expect(tap(scene, start, "B1")).toBe("no-cell");
    expect(tap(scene, start, 7)).toBe("no-cell");
    const played = cells.play(scene, start, { choose: "A1" } as unknown as Move, at);
    expect(played).toEqual({ ok: false, reason: "no-cell" });
  });

  test("counts a state's choice of no cell with a thing as none", () => {
    expect(tap(scene, { marks: {}, chosen: "A2" }, "A1")).toEqual({ marks: {}, chosen: "A1" });
    expect(tap(scene, { marks: {}, chosen: "Z9" }, "A1")).toEqual({ marks: {}, chosen: "A1" });
  });

  test("tries every cell with a thing, in reading order, so a graph is a star and back", () => {
    expect(cells.moves(scene, start)).toEqual([
      { choose: { cell: "A1" } },
      { choose: { cell: "A3" } },
    ]);
    const graph = stateGraph(
      cells,
      { sheet: row("lemon", null, "pear"), operations: { choose: {} } },
      "0",
    );
    expect(graph.ok && graph.graph.nodes.length).toBe(3);
  });

  test("needs a sheet that holds things, and takes no parameter", () => {
    expect(errors({ sheet: { rows: 1, cols: 2 }, operations: { choose: {} } })).toEqual([
      { path: "/operations/choose", message: "no cell of the sheet holds a thing to choose" },
    ]);
    expect(errors({ sheet: row("lemon"), operations: { choose: { cell: "A1" } } })).toEqual([
      { path: "/operations/choose/cell", message: "no member of this name is allowed here" },
    ]);
  });
});

describe("the goal of a thing by where it lies", () => {
  test("finds the thing in a cell, after steps from a thing, between two and from an end", () => {
    expect(key(asking(windows, { cell: "C3" }))).toEqual(["thing-duck"]);
    expect(key(asking(windows, { from: "cat", go: ["down", "right", "right"] }))).toEqual([
      "thing-frog",
    ]);
    expect(key(asking(windows, { between: ["dog", "frog"] }))).toEqual(["thing-owl"]);
    expect(key(asking(windows, { between: ["duck", "mouse"] }))).toEqual(["thing-frog"]);
    expect(key(asking(row("hat", null, "cap", "dress"), { nth: 2, end: "left" }))).toEqual([
      "thing-cap",
    ]);
    const column = { rows: 3, cols: 1, things: { a: { letter: "A" }, b: { letter: "B" } } };
    expect(key(asking({ ...column, holds: { A1: "a", C1: "b" } }, { nth: 1, end: "top" }))).toEqual(
      ["thing-a"],
    );
  });

  test("finds the thing where the row of one thing meets the column of another", () => {
    expect(key(asking(windows, { row_of: "dog", column_of: "mouse" }))).toEqual(["thing-frog"]);
    expect(key(asking(windows, { row_of: "mouse", column_of: "dog" }))).toEqual(["thing-cat"]);
    expect(
      proofJson(prove(cells, asking(windows, { row_of: "duck", column_of: "bear" }), "0")),
    ).toEqual({ key: ["thing-pig"], asks: "parts", witness: { at: "C2", way: ["C3", "A2"] } });
  });

  test("names two things that meet on one of them, a thing in no one cell and a cell with none", () => {
    const one = "two things in one row or one column: where they meet lies one of the two";
    for (const goal of [
      { row_of: "dog", column_of: "frog" },
      { row_of: "cat", column_of: "hen" },
      { row_of: "owl", column_of: "owl" },
    ]) {
      expect(errors(asking(windows, goal)), JSON.stringify(goal)).toEqual([
        { path: "/goal/thing_at", message: one },
      ]);
    }
    expect(errors(asking(windows, { row_of: "dog", column_of: "bat" }))).toEqual([
      { path: "/goal/thing_at/column_of", message: "the ID of a thing of the sheet's things" },
    ]);
    expect(errors(asking(windows, { row_of: "dog" }))).toEqual([
      { path: "/goal/thing_at", message: 'the member "column_of" is missing' },
    ]);
    const gap = { ...windows, holds: { A1: "cat", B2: "owl" } };
    expect(errors(asking(gap, { row_of: "owl", column_of: "cat" }))).toEqual([
      { path: "/goal/thing_at", message: "B1 holds no thing, so the goal has no answer" },
    ]);
  });

  test("gives the way the statement passes as its witness, with no ends", () => {
    expect(
      proofJson(prove(cells, asking(windows, { from: "owl", go: ["up", "left"] }), "0")),
    ).toEqual({
      key: ["thing-cat"],
      asks: "parts",
      witness: { at: "A1", way: ["B2", "A2"] },
    });
  });

  test("is met where the cell chosen holds the thing, any cell of it", () => {
    const sheet = { ...windows, holds: { ...windows.holds, A1: "pig" } };
    const scene = read(asking(sheet, { from: "owl", go: ["down"] }));
    expect(cells.meets(scene, { marks: {}, chosen: "C2" })).toBe(true);
    expect(cells.meets(scene, { marks: {}, chosen: "A1" })).toBe(true);
    expect(cells.meets(scene, { marks: {}, chosen: "B2" })).toBe(false);
    expect(cells.meets(scene, { marks: {}, chosen: null })).toBe(false);
    expect(cells.meets(scene, { marks: {} })).toBe(false);
  });

  test("names a goal of no form or of two, and one with a member more", () => {
    expect(errors(asking(windows, {}))).toEqual([
      {
        path: "/goal/thing_at",
        message: "one of cell, from and go, between, nth and end, row_of and column_of",
      },
    ]);
    expect(errors(asking(windows, { cell: "A1", nth: 1, end: "left" }))).toEqual([
      {
        path: "/goal/thing_at",
        message: "one of cell, from and go, between, nth and end, row_of and column_of",
      },
    ]);
    expect(errors(asking(windows, { cell: "A1", end: "left" }))).toEqual([
      { path: "/goal/thing_at/end", message: "no member of this name is allowed here" },
    ]);
    expect(errors(asking(windows, "A1"))).toEqual([
      {
        path: "/goal/thing_at",
        message: "one of cell, from and go, between, nth and end, row_of and column_of",
      },
    ]);
  });

  test("names a thing it starts from that is not one, or lies in no cell or two", () => {
    expect(errors(asking(windows, { from: "fox", go: ["up"] }))).toEqual([
      { path: "/goal/thing_at/from", message: "the ID of a thing of the sheet's things" },
    ]);
    const twice = { ...windows, holds: { ...windows.holds, A1: "owl" } };
    expect(errors(asking(twice, { from: "owl", go: ["up"] }))).toEqual([
      {
        path: "/goal/thing_at/from",
        message: "a thing that one cell holds, so that where it lies is told",
      },
    ]);
    const nowhere = { ...windows, things: { ...windows.things, fox: { picture: "fox" } } };
    expect(errors(asking(nowhere, { between: ["fox", "owl"] }))).toEqual([
      {
        path: "/goal/thing_at/between/0",
        message: "a thing that one cell holds, so that where it lies is told",
      },
    ]);
  });

  test("names a step off the sheet or onto a hole, and a step of no direction", () => {
    expect(errors(asking(windows, { from: "cat", go: ["up"] }))).toEqual([
      { path: "/goal/thing_at/go/0", message: "a step off the sheet or onto a hole" },
    ]);
    const { C2: _pig, ...holds } = windows.holds;
    const holed = { ...windows, holes: ["C2"], holds };
    expect(errors(asking(holed, { from: "owl", go: ["down"] }))).toEqual([
      { path: "/goal/thing_at/go/0", message: "a step off the sheet or onto a hole" },
    ]);
    expect(errors(asking(windows, { from: "owl", go: ["north"] }))).toEqual([
      { path: "/goal/thing_at/go/0", message: "one of up, left, right, down" },
    ]);
    expect(errors(asking(windows, { from: "owl", go: [] }))).toEqual([
      { path: "/goal/thing_at/go", message: "an array of 1 to 4 items" },
    ]);
    expect(errors(asking(windows, { from: "owl", go: ["up", "down"] }))).toEqual([
      { path: "/goal/thing_at/go", message: "a way that ends on the thing it starts from" },
    ]);
  });

  test("names two things not one cell apart in a row or a column, or a hole between", () => {
    const message = "two things in one row or one column with one cell between them, not a hole";
    for (const pair of [
      ["cat", "owl"],
      ["cat", "bear"],
      ["cat", "duck"],
    ]) {
      expect(errors(asking(windows, { between: pair }))).toEqual([
        { path: "/goal/thing_at/between", message },
      ]);
    }
    const { B2: _owl, ...holds } = windows.holds;
    const holed = { ...windows, holes: ["B2"], holds };
    expect(errors(asking(holed, { between: ["dog", "frog"] }))).toEqual([
      { path: "/goal/thing_at/between", message },
    ]);
  });

  test("counts from an end only along a sheet of one row or one column, and only its things", () => {
    expect(errors(asking(windows, { nth: 1, end: "left" }))).toEqual([
      {
        path: "/goal/thing_at/end",
        message: "counted from the left or the right on a sheet of one row",
      },
    ]);
    expect(errors(asking(row("hat", "cap"), { nth: 1, end: "bottom" }))).toEqual([
      {
        path: "/goal/thing_at/end",
        message: "counted from the top or the bottom on a sheet of one column",
      },
    ]);
    expect(errors(asking(row("hat", null, "cap"), { nth: 3, end: "right" }))).toEqual([
      { path: "/goal/thing_at/nth", message: "only 2 things to count" },
    ]);
    expect(errors(asking(row("hat", "cap"), { nth: 0, end: "middle" }))).toEqual([
      { path: "/goal/thing_at/nth", message: "a whole number from 1 to 26" },
      { path: "/goal/thing_at/end", message: "one of left, right, top, bottom" },
    ]);
  });

  test("names a cell found that holds no thing, and a cell off the sheet", () => {
    expect(errors(asking(row("hat", null, "cap"), { cell: "A2" }))).toEqual([
      { path: "/goal/thing_at", message: "A2 holds no thing, so the goal has no answer" },
    ]);
    expect(errors(asking(row("hat", "cap"), { cell: "B1" }))).toEqual([
      { path: "/goal/thing_at/cell", message: "no cell B1 on a sheet of 1 × 2" },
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

  test("takes the goal in each of its forms and refuses one of none, of two or with more", () => {
    for (const goal of [
      { cell: "A1" },
      { from: "owl", go: ["up", "left"] },
      { between: ["dog", "frog"] },
      { nth: 2, end: "top" },
      { row_of: "dog", column_of: "duck" },
    ]) {
      expect(sceneValid(asking(windows, goal)), JSON.stringify(goal)).toBe(true);
    }
    for (const goal of [
      {},
      { cell: "A1", nth: 1, end: "left" },
      { cell: "A1", end: "left" },
      { from: "owl" },
      { from: "owl", go: [] },
      { between: ["dog"] },
      { between: ["dog", "dog"] },
      { nth: 0, end: "left" },
      { row_of: "dog" },
      { row_of: "dog", column_of: "duck", end: "left" },
    ]) {
      expect(sceneValid(asking(windows, goal)), JSON.stringify(goal)).toBe(false);
    }
  });

  test("takes the things the kind reads and refuses those it refuses for a reason it can say", () => {
    expect(sceneValid({ sheet: windows, operations: { choose: {} } })).toBe(true);
    const things = (more: unknown) => ({
      sheet: { rows: 1, cols: 1, things: { a: more }, holds: { A1: "a" } },
      operations: {},
    });
    expect(sceneValid(things({ letter: "A" }))).toBe(true);
    expect(sceneValid(things({ picture: "strawberry" }))).toBe(true);
    expect(sceneValid(things({ letter: "ab" }))).toBe(false);
    expect(sceneValid(things({ letter: "A", color: "red" }))).toBe(false);
    expect(sceneValid(things({ picture: "unicorn" }))).toBe(false);
    expect(sceneValid({ sheet: { rows: 1, cols: 1, holds: { A1: "Bad" } }, operations: {} })).toBe(
      false,
    );
  });

  test("takes the tap's move, its member of the state and the key of a thing's part", () => {
    expect(moveValid({ choose: { cell: "B2" } })).toBe(true);
    expect(moveValid({ choose: { cell: "B2", more: 1 } })).toBe(false);
    expect(stateValid({ marks: {}, chosen: "B2" })).toBe(true);
    expect(stateValid({ marks: {}, chosen: null })).toBe(true);
    expect(stateValid({ marks: {}, chosen: 2 })).toBe(false);
    expect(keyValid(["thing-teddy-bear"])).toBe(true);
    expect(keyValid(["box-teddy-bear"])).toBe(false);
    expect(keyValid(["thing-a", "thing-b"])).toBe(false);
  });
});
