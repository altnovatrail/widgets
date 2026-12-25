// Paper folded in layers and punched, by the kind as the registry assembles it: what the scene
// vectors hold case by case, here rule by rule, with the errors of its reading, the size of its
// state graphs against the kind's limit, and the counts of the course's tasks, which the vectors'
// scenes leave to the state graph.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { type StateGraph, stateGraph } from "../../cores/search.ts";
import { cells } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { foldLines, type PaperOptions } from "./paper.ts";
import { registry } from "./registry.ts";
import type { State } from "./sheet.ts";

const at = { version: 0, seed: "0" };

const paperScene = (rows: number, cols: number, holes: string[] = []) => ({
  sheet: { rows, cols, holes },
  operations: { paper: {} },
});

function read(input: unknown): Scene {
  const r = cells.read(input);
  if (!r.ok) {
    throw new Error(JSON.stringify(r.errors));
  }
  return r.scene;
}

const fold = (line: string, lay: string) => ({ paper: { fold: { line, lay } } });
const punch = (cell: string) => ({ paper: { punch: { cell } } });

const play = (scene: Scene, state: State, move: unknown) =>
  cells.play(scene, state, move as Move, at);

const refusal = (scene: Scene, state: State, move: unknown) => {
  const p = play(scene, state, move);
  return p.ok ? "played" : p.reason;
};

/** The state the moves lead to from the scene's own, each of them taken. */
function reached(scene: Scene, moves: readonly unknown[]): State {
  let state = cells.start(scene);
  for (const move of moves) {
    const p = play(scene, state, move);
    if (!p.ok) {
      throw new Error(p.reason);
    }
    state = p.state;
  }
  return state;
}

function graph(input: unknown): StateGraph<Json, Json> {
  const g = stateGraph(cells, input, "0");
  if (!g.ok) {
    throw new Error(g.undecided);
  }
  return g.graph;
}

const vector = (file: string): { scene: unknown } =>
  JSON.parse(readFileSync(new URL(`./vectors/${file}.json`, import.meta.url), "utf8"));

const punched = (state: Json): readonly string[] =>
  ((state as State).paper as { punched?: string[] }).punched ?? [];

describe("the kind", () => {
  test("has paper in its registry", () => {
    expect(registry.operations.map((op) => op.name)).toContain("paper");
  });
});

describe("reading paper", () => {
  test("starts the sheet open and unfolded, in its own member of the state", () => {
    expect(cells.start(read(paperScene(2, 3)))).toEqual({ marks: {}, paper: { folded: {} } });
  });

  test("names a parameter paper does not take, and parameters that are no object", () => {
    const r = cells.read({ sheet: { rows: 2, cols: 2 }, operations: { paper: { line: "v1" } } });
    expect(r.ok ? [] : r.errors).toEqual([
      { path: "/operations/paper/line", message: "no member of this name is allowed here" },
    ]);
    const s = cells.read({ sheet: { rows: 2, cols: 2 }, operations: { paper: [] } });
    expect(s.ok ? [] : s.errors).toEqual([{ path: "/operations/paper", message: "an object" }]);
  });

  test("names lines that are no list, none, no line, a line twice or one off the sheet", () => {
    const errorsOf = (lines: unknown) => {
      const r = cells.read({ sheet: { rows: 2, cols: 3 }, operations: { paper: { lines } } });
      return r.ok ? [] : r.errors;
    };
    expect(errorsOf("v1")).toEqual([
      { path: "/operations/paper/lines", message: "an array of at least 1 items" },
    ]);
    expect(errorsOf([])).toEqual([
      { path: "/operations/paper/lines", message: "an array of at least 1 items" },
    ]);
    expect(errorsOf(["v1", "x1", "v1", "v3", "h1"])).toEqual([
      { path: "/operations/paper/lines/1", message: "a line, v<k> or h<k>, d1 or d2" },
      { path: "/operations/paper/lines/2", message: "a line named twice" },
      { path: "/operations/paper/lines/3", message: "no line of the sheet" },
    ]);
  });
});

describe("the lines a scene gives", () => {
  const scene = read({
    sheet: { rows: 4, cols: 4 },
    operations: { paper: { lines: ["h2", "v2"] } },
  });

  test("are the only folds, in the order of every line, whatever order the scene gives", () => {
    const folds = cells
      .moves(scene, cells.start(scene))
      .filter((move) => Object.hasOwn(move.paper as object, "fold"));
    expect(folds).toEqual([
      fold("v2", "left"),
      fold("v2", "right"),
      fold("h2", "top"),
      fold("h2", "bottom"),
    ]);
  });

  test("refuse a line of the sheet they do not name, and no line as before", () => {
    const start = cells.start(scene);
    expect(refusal(scene, start, fold("v1", "left"))).toBe("not-given");
    expect(refusal(scene, start, fold("v9", "left"))).toBe("no-line");
    expect(refusal(scene, start, fold("v2", "left"))).toBe("played");
  });

  test("refuse in the order of the move's parts: the line, then the side, then the part's width", () => {
    const start = cells.start(scene);
    // v1 laid right would lay the wider part over, and top is no side of it: the line is named.
    expect(refusal(scene, start, fold("v1", "right"))).toBe("not-given");
    expect(refusal(scene, start, fold("v1", "top"))).toBe("not-given");
    expect(refusal(scene, start, fold("v9", "top"))).toBe("no-line");
    const edge = read({ sheet: { rows: 4, cols: 4 }, operations: { paper: { lines: ["v1"] } } });
    const open = cells.start(edge);
    expect(refusal(edge, open, fold("v1", "top"))).toBe("no-side");
    expect(refusal(edge, open, fold("v1", "right"))).toBe("overhang");
    expect(refusal(edge, open, fold("v1", "left"))).toBe("played");
  });

  test("are found past a hole beside them, and none where only holes lie along one", () => {
    const holed = read({
      sheet: { rows: 2, cols: 3, holes: ["A1", "B2"] },
      operations: { paper: { lines: ["v1", "v2", "h1"] } },
    });
    const options = holed.operations[0]?.options as PaperOptions;
    expect([...(foldLines(holed.sheet, options, cells.start(holed)) ?? [])]).toEqual(["v2", "h1"]);
    const opened = { marks: {}, paper: { punched: ["A1"] } };
    expect(foldLines(holed.sheet, options, opened)).toBeUndefined();
    const free = read(paperScene(2, 2));
    const all = free.operations[0]?.options as PaperOptions;
    expect(foldLines(free.sheet, all, cells.start(free))).toBeUndefined();
  });
});

describe("the goal of holes", () => {
  const scene = (goal: unknown, operations: unknown = { paper: {} }) => ({
    sheet: { rows: 2, cols: 2, holes: ["B2"] },
    operations,
    goal: { paper_holes: goal },
  });

  test("meets the paper punched, through its cell where it names one, and asks the most holes", () => {
    const any = read(scene({}));
    const at = read(scene({ cell: "A2" }));
    const folded = reached(any, [fold("v1", "left")]);
    const through = (s: Scene) => reached(s, [fold("v1", "left"), punch("A2")]);
    expect(cells.meets(any, folded)).toBe(false);
    expect(cells.meets(any, through(any))).toBe(true);
    expect(cells.meets(at, reached(at, [punch("A1")]))).toBe(false);
    expect(cells.meets(at, through(at))).toBe(true);
    const asks = cells.asks?.(at);
    expect(asks?.key).toBe("max");
    if (asks?.key === "max") {
      expect(asks.measure(through(at))).toBe(2);
      // A state from outside: a name twice, no cell, a hole each counted once or not at all.
      expect(asks.measure({ marks: {}, paper: { punched: ["A1", "A1", "Q9", "B2", 3] } })).toBe(1);
      expect(asks.measure({ marks: {}, paper: { folded: {} } })).toBe(0);
    }
  });

  test("names a cell off the sheet or on a hole, a member more, and a scene without paper", () => {
    const errorsOf = (input: unknown) => {
      const r = cells.read(input);
      return r.ok ? [] : r.errors;
    };
    expect(errorsOf(scene({ cell: "B2", at: 1 }))).toEqual([
      { path: "/goal/paper_holes/at", message: "no member of this name is allowed here" },
      { path: "/goal/paper_holes/cell", message: "a hole: no punch goes through it" },
    ]);
    expect(errorsOf(scene({ cell: "C1" })).map((e) => e.path)).toEqual(["/goal/paper_holes/cell"]);
    expect(errorsOf(scene({}, { paint: { color: "red" } }))).toEqual([
      {
        path: "/goal/paper_holes",
        message: "the scene allows no operation paper, so nothing is punched",
      },
    ]);
  });
});

describe("a fold in layers", () => {
  const scene = read(paperScene(2, 6));

  test("lays the narrower part over the wider, off the middle too, each cell on its mirror image", () => {
    expect(reached(scene, [fold("v2", "left")]).paper).toEqual({
      folded: { A1: "A4", A2: "A3", B1: "B4", B2: "B3" },
    });
    expect(reached(scene, [fold("v4", "right")]).paper).toEqual({
      folded: { A5: "A4", A6: "A3", B5: "B4", B6: "B3" },
    });
    expect(reached(scene, [fold("h1", "bottom")]).paper).toEqual({
      folded: { B1: "A1", B2: "A2", B3: "A3", B4: "A4", B5: "A5", B6: "A6" },
    });
  });

  test("keeps no order of the layers: two ways to lay the same cells together reach one state", () => {
    const square = read(paperScene(4, 4));
    const one = reached(square, [fold("v2", "left"), fold("h2", "top")]);
    const other = reached(square, [fold("h2", "top"), fold("v2", "left")]);
    expect(one).toEqual(other);
  });

  test("refuses the wider part laid over, a side not the line's, a line off the paper or the sheet", () => {
    const start = cells.start(scene);
    expect(refusal(scene, start, fold("v4", "left"))).toBe("overhang");
    expect(refusal(scene, start, fold("v2", "right"))).toBe("overhang");
    expect(refusal(scene, start, fold("v2", "top"))).toBe("no-side");
    expect(refusal(scene, start, fold("h1", "left"))).toBe("no-side");
    expect(refusal(scene, start, { paper: { fold: { line: "v1", lay: 1 } } })).toBe("no-side");
    expect(refusal(scene, start, fold("v6", "left"))).toBe("no-line");
    expect(refusal(scene, start, fold("h2", "top"))).toBe("no-line");
    expect(refusal(scene, start, fold("x1", "left"))).toBe("no-line");
    const half = reached(scene, [fold("v3", "left")]);
    expect(refusal(scene, half, fold("v1", "left"))).toBe("no-line");
    expect(refusal(scene, half, fold("v3", "left"))).toBe("no-line");
    expect(refusal(scene, half, fold("v4", "left"))).toBe("played");
  });
});

describe("the punch", () => {
  const scene = read(paperScene(2, 3, ["A1"]));

  test("goes through every layer at the place, holes left out, and opens the sheet", () => {
    expect(reached(scene, [fold("v1", "left"), punch("A2")]).paper).toEqual({ punched: ["A2"] });
    expect(reached(scene, [fold("v1", "left"), punch("B2")]).paper).toEqual({
      punched: ["B1", "B2"],
    });
  });

  test("refuses a place with only holes, off the paper, off the sheet, and every move after it", () => {
    const start = cells.start(scene);
    expect(refusal(scene, start, punch("A1"))).toBe("hole");
    expect(refusal(scene, start, punch("C1"))).toBe("no-cell");
    expect(refusal(scene, start, punch("a1"))).toBe("no-cell");
    const folded = reached(scene, [fold("v1", "left")]);
    expect(refusal(scene, folded, punch("B1"))).toBe("off-paper");
    const opened = reached(scene, [punch("B3")]);
    expect(opened.paper).toEqual({ punched: ["B3"] });
    expect(refusal(scene, opened, punch("B2"))).toBe("opened");
    expect(refusal(scene, opened, fold("h1", "top"))).toBe("opened");
    expect(cells.moves(scene, opened)).toEqual([]);
  });
});

describe("a hole", () => {
  test("is no paper: it lies nowhere, and the paper's width counts its cells alone", () => {
    const scene = read(paperScene(2, 3, ["A3", "B3"]));
    const start = cells.start(scene);
    expect(refusal(scene, start, fold("v2", "left"))).toBe("no-line");
    expect(reached(scene, [fold("v1", "right")]).paper).toEqual({
      folded: { A2: "A1", B2: "B1" },
    });
    const state = { marks: {}, paper: { folded: { A3: "A1", B1: "B2" } } };
    expect(play(scene, state, punch("B2"))).toEqual({
      ok: true,
      state: { marks: {}, paper: { punched: ["B1", "B2"] } },
    });
  });
});

describe("what is no move of paper, and a state from outside", () => {
  const scene = read(paperScene(2, 2));
  const start = cells.start(scene);

  test("refuses what is neither one fold nor one punch", () => {
    for (const move of [
      { paper: 1 },
      { paper: {} },
      { paper: { fold: { line: "v1", lay: "left" }, punch: { cell: "A1" } } },
      { paper: { fold: { line: "v1" } } },
      { paper: { fold: { line: "v1", lay: "left", twice: true } } },
      { paper: { punch: "A1" } },
      { paper: { cut: { cell: "A1" } } },
    ]) {
      expect(refusal(scene, start, move)).toBe("not-a-move");
    }
  });

  test("refuses a state whose paper is neither folded nor punched, and lists no move from it", () => {
    for (const paper of [undefined, 3, { folded: [] }, {}]) {
      const state = { marks: {}, ...(paper === undefined ? {} : { paper }) } as State;
      expect(refusal(scene, state, punch("A1"))).toBe("no-paper");
      expect(cells.moves(scene, state)).toEqual([]);
    }
  });

  test("leaves out a member of folded that names no cell or no place of the sheet", () => {
    const state = { marks: {}, paper: { folded: { Z9: "A1", A1: 5, A2: "Q1", B1: "B2" } } };
    const p = play(scene, state, punch("B2"));
    expect(p.ok && p.state.paper).toEqual({ punched: ["B1", "B2"] });
  });
});

describe("the moves of paper", () => {
  test("are each fold that fits, by the lines' order, then each place with paper, in reading order", () => {
    const scene = read(paperScene(2, 3, ["B3"]));
    const fl = (line: string, lay: string) => ({ paper: { fold: { line, lay } } });
    expect(cells.moves(scene, cells.start(scene))).toEqual([
      fl("v1", "left"),
      fl("v2", "right"),
      fl("h1", "top"),
      fl("h1", "bottom"),
      ...["A1", "A2", "A3", "B1", "B2"].map(punch),
    ]);
  });
});

describe("the state graphs of paper and the kind's limits", () => {
  test("hold the sheets of the course and up to 5 by 6, and pass the limit of work at 6 by 6", () => {
    expect(graph(paperScene(2, 6)).nodes).toHaveLength(210);
    expect(graph(paperScene(3, 3)).nodes).toHaveLength(72);
    expect(graph(paperScene(4, 4)).nodes).toHaveLength(265);
    expect(graph(paperScene(5, 6)).nodes).toHaveLength(1380);
    for (const [rows, cols] of [
      [6, 6],
      [8, 8],
    ] as const) {
      const g = stateGraph(cells, paperScene(rows, cols), "0");
      expect(g).toMatchObject({ ok: false, undecided: "limit", passes: "work" });
    }
  }, 30_000);

  test("count the cells a folded state leaves on their own places as the key would write them", () => {
    const scene = read(paperScene(2, 3, ["A1"]));
    // Five cells but the hole; B3 off its place is in the key, the four others two names each.
    const state = { marks: {}, paper: { folded: { B3: "B1" } } };
    expect(cells.implied?.(scene, state)).toBe(4 * (2 * 2 + 6));
    expect(cells.implied?.(scene, { marks: {}, paper: { punched: ["B1"] } })).toBe(0);
    expect(cells.implied?.(scene, { marks: {} })).toBe(0);
  });
});

describe("the counts of the course's tasks, off the vectors' state graphs", () => {
  /** The node the moves lead to through the graph from the scene's own state. */
  function follow(g: StateGraph<Json, Json>, moves: readonly unknown[]) {
    let node = g.nodes[0];
    for (const move of moves) {
      const edge = node?.next.find((e) => JSON.stringify(e.move) === JSON.stringify(move));
      node = edge === undefined ? undefined : g.nodes[edge.to];
    }
    if (node === undefined) {
      throw new Error("no such path");
    }
    return node;
  }

  test("grid-56-d1-2: a punch after two folds in half at right angles goes through 4 layers", () => {
    const g = graph(vector("paper-grid-56-d1-2").scene);
    const halves = [
      [fold("v2", "left"), fold("v2", "right")],
      [fold("h2", "top"), fold("h2", "bottom")],
    ];
    let punches = 0;
    for (const [first, second] of [halves, [halves[1], halves[0]]] as unknown[][][]) {
      for (const a of first ?? []) {
        for (const b of second ?? []) {
          for (const edge of follow(g, [a, b]).next) {
            const state = g.nodes[edge.to]?.state as Json;
            if (punched(state).length > 0) {
              expect(punched(state)).toHaveLength(4);
              punches++;
            }
          }
        }
      }
    }
    expect(punches).toBe(8 * 4);
  });

  test("cube-12-d2-1: 2 holes", () => {
    const g = graph(vector("paper-cube-12-d2-1").scene);
    expect(punched(follow(g, [fold("v2", "left"), punch("A3")]).state)).toHaveLength(2);
  });

  test("cube-12-d5-1: 4 holes", () => {
    const g = graph(vector("paper-cube-12-d5-1").scene);
    const end = follow(g, [fold("v2", "left"), fold("h2", "top"), punch("D4")]);
    expect(punched(end.state)).toEqual(["A1", "A4", "D1", "D4"]);
  });

  test("cube-56-d4-1: 8 holes", () => {
    const g = graph(vector("paper-cube-56-d4-1").scene);
    const end = follow(g, [fold("v2", "left"), fold("h2", "top"), fold("v3", "left"), punch("D4")]);
    expect(punched(end.state)).toHaveLength(8);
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

  test("takes every move paper lists and every state its rules lay", () => {
    const input = paperScene(3, 3, ["B2"]);
    expect(sceneValid(input)).toBe(true);
    const scene = read(input);
    const g = graph(input);
    for (const node of g.nodes) {
      expect(stateValid(node.state)).toBe(true);
      for (const move of cells.moves(scene, node.state as State)) {
        expect(moveValid(move)).toBe(true);
      }
    }
  });

  test("refuses a fold and a punch at once, a side of no line, a state both folded and punched", () => {
    expect(moveValid({ paper: { fold: { line: "v1", lay: "left" }, punch: { cell: "A1" } } })).toBe(
      false,
    );
    expect(moveValid({ paper: { fold: { line: "v1", lay: "up" } } })).toBe(false);
    expect(moveValid({ paper: {} })).toBe(false);
    expect(stateValid({ marks: {}, paper: { folded: {}, punched: ["A1"] } })).toBe(false);
    expect(stateValid({ marks: {}, paper: { punched: [] } })).toBe(false);
    expect(sceneValid({ sheet: { rows: 1, cols: 2 }, operations: { paper: { x: 1 } } })).toBe(
      false,
    );
  });
});
