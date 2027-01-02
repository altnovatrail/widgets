import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { integer, object, pointer, string } from "../../cores/json.ts";
import type { Json, SceneError } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import { cellsKind, type Move } from "./kind.ts";
import type { Goal, Operation, Registry } from "./operation.ts";
import { registry } from "./registry.ts";
import { cellsSchema, schemaId } from "./schema.ts";
import {
  type Color,
  cellName,
  colors,
  marksJson,
  marksOf,
  readCell,
  type Sheet,
  type State,
} from "./sheet.ts";

// Operations and a goal for the tests alone, each a module of its own as a real one is: they
// enter the kind by a registry, with no change to the kind, the sheet or the schema's assembly.

// Marks a cell, not a hole, with the scene's colour.
const mark: Operation<Color> = {
  name: "mark",
  schema: {
    options: {
      description: "Mark cells with a colour.",
      type: "object",
      properties: { color: { description: "The colour.", enum: [...colors] } },
      required: ["color"],
      unevaluatedProperties: false,
    },
    move: {
      description: "Mark a cell.",
      type: "object",
      properties: { cell: { description: "The cell.", $ref: "#/$defs/cell" } },
      required: ["cell"],
      unevaluatedProperties: false,
    },
  },
  read(value: unknown, _sheet: Sheet, path: string, errors: SceneError[]) {
    const o = object(value, path, errors, ["color"]);
    return o === undefined
      ? undefined
      : (string(o.color, pointer(path, "color"), errors, colors, "a colour") as Color | undefined);
  },
  play(sheet: Sheet, color: Color, state: State, move: Json) {
    const errors: SceneError[] = [];
    const o = object(move, "", errors, ["cell"]);
    const cell = o === undefined ? undefined : readCell(sheet, o.cell, "/cell", errors);
    if (cell === undefined) {
      return { ok: false, reason: "no-cell" };
    }
    if (sheet.holes.has(cell)) {
      return { ok: false, reason: "hole" };
    }
    const marks = new Map(marksOf(sheet, state));
    if (marks.get(cell)?.color === color) {
      return { ok: false, reason: "marked" };
    }
    marks.set(cell, { ...marks.get(cell), color });
    return { ok: true, state: { ...state, marks: marksJson(sheet, marks) } };
  },
  moves(sheet: Sheet) {
    return Array.from({ length: sheet.rows * sheet.cols }, (_, i) => ({
      cell: cellName(sheet, i),
    }));
  },
};

// Keeps a count of its own in the state, up to the scene's most.
const tally: Operation<number> = {
  name: "tally",
  schema: {
    options: {
      description: "Count up.",
      type: "object",
      properties: { most: { description: "The most.", type: "integer", minimum: 0 } },
      required: ["most"],
      unevaluatedProperties: false,
    },
    move: {
      description: "Count one more.",
      type: "object",
      unevaluatedProperties: false,
    },
    state: { member: "count", schema: { description: "The count.", type: "integer" } },
  },
  read(value: unknown, _sheet: Sheet, path: string, errors: SceneError[]) {
    const o = object(value, path, errors, ["most"]);
    return o === undefined ? undefined : integer(o.most, pointer(path, "most"), errors, 0, 9);
  },
  start: () => 0,
  play(_sheet: Sheet, most: number, state: State) {
    const count = state.count as number;
    return count < most
      ? { ok: true, state: { ...state, count: count + 1 } }
      : { ok: false, reason: "most" };
  },
  moves: () => [{}],
};

// The empty operation: no parameters, no move to list, and every move refused.
const idle: Operation<true> = {
  name: "idle",
  schema: {
    options: { description: "Nothing.", type: "object", unevaluatedProperties: false },
    move: { description: "Nothing.", type: "object", unevaluatedProperties: false },
  },
  read: (value: unknown, _sheet: Sheet, path: string, errors: SceneError[]) =>
    object(value, path, errors, []) === undefined ? undefined : true,
  play: () => ({ ok: false, reason: "idle" }),
  moves: () => [],
};

// Every cell it names carries the colour.
const marked: Goal<{ readonly cells: readonly number[]; readonly color: Color }> = {
  name: "marked",
  schema: {
    description: "These cells carry this colour.",
    type: "object",
    properties: {
      cells: {
        description: "The cells.",
        type: "array",
        items: { description: "A cell.", $ref: "#/$defs/cell" },
      },
      color: { description: "The colour.", enum: [...colors] },
    },
    required: ["cells", "color"],
    unevaluatedProperties: false,
  },
  read(value: unknown, sheet: Sheet, path: string, errors: SceneError[]) {
    const o = object(value, path, errors, ["cells", "color"]);
    if (o === undefined || !Array.isArray(o.cells)) {
      errors.push({ path, message: "cells and a colour" });
      return undefined;
    }
    const before = errors.length;
    const cells = o.cells.map((c, i) =>
      readCell(sheet, c, pointer(pointer(path, "cells"), i), errors),
    );
    const color = string(o.color, pointer(path, "color"), errors, colors, "a colour") as Color;
    return errors.length > before ? undefined : { cells: cells as number[], color };
  },
  meets(sheet: Sheet, goal, state: State) {
    const marks = marksOf(sheet, state);
    return goal.cells.every((cell) => marks.get(cell)?.color === goal.color);
  },
};

const testRegistry: Registry = {
  version: "1.3",
  operations: [mark, tally, idle],
  goals: [marked],
};

const kind = cellsKind(testRegistry, 1000);
const seed = "0";
const at = { version: 0, seed };

function read(input: unknown) {
  const r = kind.read(input);
  if (!r.ok) {
    throw new Error(JSON.stringify(r.errors));
  }
  return r.scene;
}

function errorsOf(input: unknown): readonly SceneError[] {
  const r = kind.read(input);
  expect(r.ok).toBe(false);
  return r.ok ? [] : r.errors;
}

describe("a registry", () => {
  test("of the kind lists its operations and goals, and its version", () => {
    expect(registry.version).toMatch(/^[1-9][0-9]*\.(0|[1-9][0-9]*)$/);
    expect(() => cellsKind(registry, 1)).not.toThrow();
  });

  test("asks what the scene's goal asks, the fewest moves where it says nothing or there is none", () => {
    const kind = cellsKind(registry, 10);
    const asks = (input: unknown) => {
      const r = kind.read(input);
      return r.ok ? kind.asks?.(r.scene).key : r.errors;
    };
    const sheet = { rows: 1, cols: 2 };
    expect(asks({ sheet, operations: { step: { cell: "A1" } } })).toBe("fewest");
    expect(
      asks({ sheet, operations: { step: { cell: "A1" } }, goal: { step_on: { cell: "A2" } } }),
    ).toBe("fewest");
    expect(asks({ sheet, operations: { step: { cell: "A1" } }, goal: { step_reach: {} } })).toBe(
      "count",
    );
  });

  test("takes an operation of its own without a change to the kind", () => {
    const more = cellsKind({ ...registry, operations: [...registry.operations, idle] }, 10);
    const scene = more.read({ sheet: { rows: 1, cols: 1 }, operations: { idle: {} } });
    expect(scene.ok).toBe(true);
    if (scene.ok) {
      expect(more.moves(scene.scene, more.start(scene.scene))).toEqual([]);
      expect(more.play(scene.scene, more.start(scene.scene), { idle: {} }, at)).toEqual({
        ok: false,
        reason: "idle",
      });
    }
  });

  test("refuses a version that is no major.minor", () => {
    expect(() => cellsKind({ ...testRegistry, version: "1" }, 1)).toThrow(/major.minor/);
    expect(() => cellsKind({ ...testRegistry, version: "01.2" }, 1)).toThrow(/major.minor/);
  });

  test("refuses a name given twice, or not in snake_case", () => {
    const twice = { ...idle, name: "marked" };
    expect(() => cellsKind({ ...testRegistry, operations: [twice] }, 1)).toThrow(/marked/);
    const camel = { ...idle, name: "doNothing" };
    expect(() => cellsKind({ ...testRegistry, operations: [camel] }, 1)).toThrow(/doNothing/);
    const option = { ...idle, name: "option" };
    expect(() => cellsKind({ ...testRegistry, operations: [option] }, 1)).toThrow(/an option/);
    const member = {
      ...tally,
      schema: { ...tally.schema, state: { member: "option", schema: {} } },
    };
    expect(() => cellsKind({ ...testRegistry, operations: [member] }, 1)).toThrow(/option/);
  });

  test("refuses a member of the state that the marks or another operation have", () => {
    const marks = { ...tally, schema: { ...tally.schema, state: { member: "marks", schema: {} } } };
    expect(() => cellsKind({ ...testRegistry, operations: [marks] }, 1)).toThrow(/marks/);
    const again = { ...tally, name: "tally_again" };
    expect(() => cellsKind({ ...testRegistry, operations: [tally, again] }, 1)).toThrow(/count/);
    const beside = (member: string) => ({
      ...tally,
      schema: {
        ...tally.schema,
        state: { member: "count", schema: {}, beside: { member, schema: {} } },
      },
      startBeside: () => undefined,
    });
    expect(() => cellsKind({ ...testRegistry, operations: [beside("count")] }, 1)).toThrow(/count/);
    expect(() => cellsKind({ ...testRegistry, operations: [beside("Odd")] }, 1)).toThrow(/Odd/);
    expect(() => cellsKind({ ...testRegistry, operations: [beside("odd")] }, 1)).not.toThrow();
  });

  test("refuses a second member of the state that is not started, or started and not kept", () => {
    const { startBeside: _, ...unstarted } = {
      ...tally,
      schema: {
        ...tally.schema,
        state: { member: "count", schema: {}, beside: { member: "odd", schema: {} } },
      },
      startBeside: () => undefined,
    };
    expect(() => cellsKind({ ...testRegistry, operations: [unstarted] }, 1)).toThrow(/second/);
    const started = { ...tally, startBeside: () => true };
    expect(() => cellsKind({ ...testRegistry, operations: [started] }, 1)).toThrow(/second/);
  });

  test("refuses more members of the state that are not started, or started and not kept, and starts them", () => {
    const more = {
      ...tally,
      schema: {
        ...tally.schema,
        state: { member: "count", schema: {}, more: [{ member: "seen", schema: {} }] },
      },
    };
    expect(() => cellsKind({ ...testRegistry, operations: [more] }, 1)).toThrow(/more members/);
    const unkept = { ...tally, startMore: () => ({ seen: 0 }) };
    expect(() => cellsKind({ ...testRegistry, operations: [unkept] }, 1)).toThrow(/more members/);
    const kept = { ...more, startMore: () => ({ seen: 0 }) };
    const kind = cellsKind({ ...testRegistry, operations: [kept] }, 1);
    const r = kind.read({ sheet: { rows: 1, cols: 1 }, operations: { tally: { most: 1 } } });
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    expect(kind.start(r.scene)).toMatchObject({ seen: 0 });
    const twice = {
      ...kept,
      schema: {
        ...kept.schema,
        state: { ...kept.schema.state, more: [{ member: "marks", schema: {} }] },
      },
    };
    expect(() => cellsKind({ ...testRegistry, operations: [twice] }, 1)).toThrow(/marks/);
  });

  test("refuses a showing made a move that keeps no member of the state to set back", () => {
    const shown = { ...idle, showing: true as const };
    expect(() => cellsKind({ ...testRegistry, operations: [shown] }, 1)).toThrow(/idle.*showing/);
    const kept = { ...tally, showing: true as const };
    expect(() => cellsKind({ ...testRegistry, operations: [kept] }, 1)).not.toThrow();
    // One that is a showing by its parameters keeps a member too.
    const some = { ...idle, shows: () => false };
    expect(() => cellsKind({ ...testRegistry, operations: [some] }, 1)).toThrow(/idle.*showing/);
  });

  test("sets back the member of an operation that is a showing by the scene's parameters alone", () => {
    const shown: Operation<number> = { ...tally, shows: (most) => most > 4 };
    const showing = cellsKind({ ...testRegistry, operations: [shown] }, 10);
    const states = [5, 4].map((most) => {
      const r = showing.read({ sheet: { rows: 1, cols: 1 }, operations: { tally: { most } } });
      if (!r.ok) throw new Error(JSON.stringify(r.errors));
      const start = showing.start(r.scene);
      const counted = { ...start, count: 3 };
      return { start, counted, graph: showing.graphState?.(r.scene, counted) };
    });
    expect(states[0]?.graph).toEqual(states[0]?.start);
    expect(states[1]?.graph).toBe(states[1]?.counted);
    // The search is given no move of it, though the operation lists one, and the move still plays.
    const moves = [5, 4].map((most) => {
      const r = showing.read({ sheet: { rows: 1, cols: 1 }, operations: { tally: { most } } });
      if (!r.ok) throw new Error(JSON.stringify(r.errors));
      const start = showing.start(r.scene);
      expect(showing.play(r.scene, start, { tally: {} }, { version: 0, seed: "0" }).ok).toBe(true);
      return showing.moves(r.scene, start);
    });
    expect(moves).toEqual([[], [{ tally: {} }]]);
  });

  test("gives the solver a state with a showing's member as the scene starts it, and any other state itself", () => {
    const shown = { ...tally, showing: true as const };
    const showing = cellsKind({ ...testRegistry, operations: [mark, shown] }, 10);
    const r = showing.read({
      sheet: { rows: 1, cols: 1 },
      operations: { mark: { color: "red" }, tally: { most: 5 } },
    });
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    const start = showing.start(r.scene);
    expect(showing.graphState?.(r.scene, start)).toBe(start);
    const counted = { ...start, count: 3 };
    expect(showing.graphState?.(r.scene, counted)).toEqual(start);
    // A state from outside that lacks the member is left as it is, and so is a scene without one.
    const { count: _, ...lacking } = counted;
    expect(showing.graphState?.(r.scene, lacking)).toBe(lacking);
    const plain = read({ sheet: { rows: 1, cols: 1 }, operations: { tally: { most: 5 } } });
    const state = { ...kind.start(plain), count: 3 };
    expect(kind.graphState?.(plain, state)).toBe(state);
  });

  test("refuses an operation that keeps a member and does not start it, or the other way", () => {
    const { start: _, ...unstarted } = tally;
    expect(() => cellsKind({ ...testRegistry, operations: [unstarted] }, 1)).toThrow(/tally/);
    const started = { ...idle, start: () => 0 };
    expect(() => cellsKind({ ...testRegistry, operations: [started] }, 1)).toThrow(/idle/);
  });
});

describe("read", () => {
  test("reads a sheet only to look at: no operation, no goal", () => {
    const scene = read({ sheet: { rows: 2, cols: 2 }, operations: {} });
    expect(scene.operations).toEqual([]);
    expect(scene.goal).toBeNull();
    expect(kind.hasGoal(scene)).toBe(false);
    expect(kind.start(scene)).toEqual({ marks: {} });
    expect(kind.moves(scene, kind.start(scene))).toEqual([]);
  });

  test("keeps the scene's operations in the registry's order", () => {
    const scene = read({
      sheet: { rows: 1, cols: 1 },
      operations: { tally: { most: 1 }, mark: { color: "red" } },
    });
    expect(scene.operations.map(({ op }) => op.name)).toEqual(["mark", "tally"]);
  });

  test("names an operation or a goal the kind does not have", () => {
    expect(
      errorsOf({ sheet: { rows: 1, cols: 1 }, operations: { fold: {} }, goal: { all: {} } }),
    ).toEqual([
      { path: "/operations/fold", message: "no operation of the kind has this name" },
      { path: "/goal/all", message: "no goal of the kind has this name" },
    ]);
  });

  test("asks for one goal", () => {
    const sheet = { rows: 1, cols: 1 };
    expect(errorsOf({ sheet, operations: {}, goal: {} })).toEqual([
      { path: "/goal", message: "one goal, by its name" },
    ]);
    const two = { marked: { cells: [], color: "red" }, other: {} };
    expect(errorsOf({ sheet, operations: {}, goal: two })).toEqual([
      { path: "/goal", message: "one goal, by its name" },
    ]);
  });

  test("gives the errors of the sheet and of each operation's and goal's parameters", () => {
    expect(
      errorsOf({
        sheet: { rows: 1, cols: 2 },
        operations: { mark: { color: "pink" }, tally: { most: 10 } },
        goal: { marked: { cells: ["A3"], color: "red" } },
      }),
    ).toEqual([
      { path: "/operations/mark/color", message: "a colour" },
      { path: "/operations/tally/most", message: "a whole number from 0 to 9" },
      { path: "/goal/marked/cells/0", message: "no cell A3 on a sheet of 1 × 2" },
    ]);
  });

  test("reads no parameters on a sheet it could not read", () => {
    expect(
      errorsOf({
        sheet: { rows: 0, cols: 1 },
        operations: { mark: { color: "pink" } },
        goal: { marked: {} },
      }),
    ).toEqual([{ path: "/sheet/rows", message: "a whole number from 1 to 26" }]);
  });

  test("names parameters that an operation could not read and gave no reason for", () => {
    const mute: Operation = { ...idle, read: () => undefined };
    const r = cellsKind({ ...testRegistry, operations: [mute] }, 1).read({
      sheet: { rows: 1, cols: 1 },
      operations: { idle: {} },
    });
    expect(r).toEqual({
      ok: false,
      errors: [{ path: "/operations/idle", message: "parameters the kind cannot read" }],
    });
  });

  test("names every error of a scene with a member too many, not that one alone", () => {
    expect(errorsOf({ sheet: { rows: 0, cols: 1 }, operations: { fold: {} }, title: "x" })).toEqual(
      [
        { path: "/title", message: "no member of this name is allowed here" },
        { path: "/sheet/rows", message: "a whole number from 1 to 26" },
        { path: "/operations/fold", message: "no operation of the kind has this name" },
      ],
    );
  });

  test("refuses a scene that is no object, lacks a member or has one more", () => {
    expect(errorsOf([])).toEqual([{ path: "", message: "an object" }]);
    expect(errorsOf({ sheet: { rows: 1, cols: 1 }, extra: 1 })).toEqual([
      { path: "", message: 'the member "operations" is missing' },
      { path: "/extra", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ sheet: { rows: 1, cols: 1 }, operations: [] })).toEqual([
      { path: "/operations", message: "an object" },
    ]);
  });
});

describe("start, play and moves", () => {
  const scene = read({
    sheet: { rows: 1, cols: 3, holes: ["A3"], marks: { A2: { number: 7 } } },
    operations: { mark: { color: "red" }, tally: { most: 1 } },
  });
  const start = kind.start(scene);

  test("start with the sheet's marks and the member each operation keeps", () => {
    expect(start).toEqual({ marks: { A2: { number: 7 } }, count: 0 });
  });

  test("list each operation's moves under its name, in the registry's order", () => {
    expect(kind.moves(scene, start)).toEqual([
      { mark: { cell: "A1" } },
      { mark: { cell: "A2" } },
      { mark: { cell: "A3" } },
      { tally: {} },
    ]);
  });

  test("play a move by the operation it names", () => {
    expect(kind.play(scene, start, { mark: { cell: "A2" } }, at)).toEqual({
      ok: true,
      state: { marks: { A2: { number: 7, color: "red" } }, count: 0 },
    });
    expect(kind.play(scene, start, { tally: {} }, at)).toEqual({
      ok: true,
      state: { marks: { A2: { number: 7 } }, count: 1 },
    });
    expect(kind.play(scene, start, { mark: { cell: "A3" } }, at)).toEqual({
      ok: false,
      reason: "hole",
    });
  });

  test("refuse what is no move, an operation the kind lacks, and one the scene does not allow", () => {
    const refusal = (move: unknown) => kind.play(scene, start, move as Move, at);
    for (const move of ["mark", [], {}, { mark: {}, tally: {} }]) {
      expect(refusal(move)).toEqual({ ok: false, reason: "not-a-move" });
    }
    expect(refusal({ fold: {} })).toEqual({ ok: false, reason: "unknown-op" });
    expect(refusal({ idle: {} })).toEqual({ ok: false, reason: "op-not-in-scene" });
  });
});

describe("the goal and the proof", () => {
  const input = {
    sheet: { rows: 2, cols: 2, holes: ["B2"], marks: { A1: { color: "red" } } },
    operations: { mark: { color: "red" } },
    goal: { marked: { cells: ["A1", "A2", "B1"], color: "red" } },
  };

  test("meets the goal where the state does", () => {
    const scene = read(input);
    expect(kind.hasGoal(scene)).toBe(true);
    expect(kind.meets(scene, kind.start(scene))).toBe(false);
    expect(
      kind.meets(scene, {
        marks: { A1: { color: "red" }, A2: { color: "red" }, B1: { color: "red" } },
      }),
    ).toBe(true);
  });

  test("is never met on a scene with no goal", () => {
    const scene = read({ ...input, goal: undefined });
    expect(kind.meets(scene, kind.start(scene))).toBe(false);
  });

  test("is proved by the search core, with the fewest moves as the key", () => {
    expect(proofJson(prove(kind, input, seed))).toEqual({
      key: 2,
      witness: { path: [{ mark: { cell: "A2" } }, { mark: { cell: "B1" } }] },
      ends: [{ marks: { A1: { color: "red" }, A2: { color: "red" }, B1: { color: "red" } } }],
    });
  });

  test("is unreachable where it asks for a hole, and undecided past the limit, invalid or with no goal", () => {
    const hole = { ...input, goal: { marked: { cells: ["B2"], color: "red" } } };
    expect(proofJson(prove(kind, hole, seed))).toEqual({
      key: "unreachable",
      witness: { layers: [1, 2, 1] },
      ends: [],
    });
    expect(prove(cellsKind(testRegistry, 2), input, seed)).toEqual({ undecided: "limit" });
    expect(prove(kind, { ...input, sheet: { rows: 2 } }, seed)).toEqual({
      undecided: "invalid",
      errors: [{ path: "/sheet", message: 'the member "cols" is missing' }],
    });
    expect(prove(kind, { ...input, goal: undefined }, seed)).toEqual({ undecided: "no-goal" });
  });

  test("lays every state the scene reaches, by the core's graph", () => {
    const graph = stateGraph(kind, input, seed);
    expect(graph.ok && graph.graph.layers.map((layer) => layer.length)).toEqual([1, 2, 1]);
  });
});

describe("operations apart", () => {
  const apart = { ...tally, apart: [{ name: "mark", why: "both count the cells" }] };
  const registryApart = { ...testRegistry, operations: [mark, apart, idle] };
  const both = { sheet: { rows: 1, cols: 1 }, operations: { mark: { color: "red" }, tally: {} } };

  test("refuse a scene that allows both, at the operation apart, its parameters read or not", () => {
    expect(cellsKind(registryApart, 10).read(both)).toEqual({
      ok: false,
      errors: [
        {
          path: "/operations/tally",
          message: "the scene allows mark beside tally: both count the cells",
        },
        { path: "/operations/tally", message: 'the member "most" is missing' },
      ],
    });
    const one = cellsKind(registryApart, 10).read({ ...both, operations: { tally: { most: 1 } } });
    expect(one.ok).toBe(true);
  });

  test("refuse an option's operation beside the scene's, from either side, at the option's", () => {
    const withOption = (own: object, option: object) =>
      cellsKind(registryApart, 10).read({
        sheet: { rows: 1, cols: 1 },
        operations: own,
        options: [
          { id: "a", operations: option },
          { id: "b", operations: {} },
        ],
      });
    const why = "both count the cells";
    expect(withOption({ mark: { color: "red" } }, { tally: { most: 1 } })).toEqual({
      ok: false,
      errors: [
        {
          path: "/options/0/operations/tally",
          message: `the scene allows mark beside tally: ${why}`,
        },
      ],
    });
    expect(withOption({ tally: { most: 1 } }, { mark: { color: "red" } })).toEqual({
      ok: false,
      errors: [
        {
          path: "/options/0/operations/mark",
          message: `the scene allows tally beside mark: ${why}`,
        },
      ],
    });
    // The option's mark takes the place of the scene's, and the pair is named once.
    expect(
      withOption({ mark: { color: "red" } }, { mark: { color: "red" }, tally: { most: 1 } }),
    ).toEqual({
      ok: false,
      errors: [
        {
          path: "/options/0/operations/tally",
          message: `the scene allows mark beside tally: ${why}`,
        },
      ],
    });
    // An option's tally takes the place of the scene's: no pair is apart.
    expect(withOption({ tally: { most: 1 } }, { tally: { most: 2 } }).ok).toBe(true);
  });

  test("are said by the schema too", () => {
    const schema = cellsSchema(registryApart);
    expect(conventions(schema)).toEqual([]);
    const valid = new Ajv2020({ strict: true, strictTypes: false })
      .addSchema(schema)
      .compile({ $ref: schemaId("1.3") });
    expect(valid({ ...both, operations: { mark: { color: "red" }, tally: { most: 1 } } })).toBe(
      false,
    );
    expect(valid({ ...both, operations: { tally: { most: 1 } } })).toBe(true);
    expect(cellsSchema(testRegistry).$defs).not.toHaveProperty("operations.allOf");
  });

  test("name another operation of the registry, with why, each pair once", () => {
    const named = (...apart: { name: string; why: string }[]) => ({ ...tally, apart });
    const kindOf =
      (...operations: Operation[]) =>
      () =>
        cellsKind({ ...testRegistry, operations }, 1);
    expect(kindOf(mark, named({ name: "tally", why: "x" }))).toThrow(
      "the operation tally names itself apart",
    );
    expect(kindOf(mark, named({ name: "fold", why: "x" }))).toThrow(
      "the operation tally is apart from fold, which the kind lacks",
    );
    expect(kindOf(mark, named({ name: "mark", why: "" }))).toThrow(
      "the operation tally says no why it is apart from mark",
    );
    const twice = named({ name: "mark", why: "x" }, { name: "mark", why: "y" });
    expect(kindOf(mark, twice)).toThrow("the operations mark and tally are named apart twice");
    const back = { ...mark, apart: [{ name: "tally", why: "x" }] };
    expect(kindOf(back, named({ name: "mark", why: "x" }))).toThrow(
      "the operations mark and tally are named apart twice",
    );
  });
});

describe("an operation that needs another", () => {
  const needy = { ...tally, needs: [{ name: "mark", why: "it counts the cells marked" }] };
  const registryNeeds = { ...testRegistry, operations: [mark, needy, idle] };
  const sheet = { rows: 1, cols: 1 };

  test("is refused in a scene without the other, at the operation, and taken beside it", () => {
    const needing = cellsKind(registryNeeds, 10);
    expect(needing.read({ sheet, operations: { tally: { most: 1 } } })).toEqual({
      ok: false,
      errors: [
        {
          path: "/operations/tally",
          message: "the scene allows tally without mark: it counts the cells marked",
        },
      ],
    });
    const both = { tally: { most: 1 }, mark: { color: "red" } };
    expect(needing.read({ sheet, operations: both }).ok).toBe(true);
  });

  test("is said by the schema of the scene's own operations, and of no option's", () => {
    const schema = cellsSchema(registryNeeds);
    expect(conventions(schema)).toEqual([]);
    const valid = new Ajv2020({ strict: true, strictTypes: false })
      .addSchema(schema)
      .compile({ $ref: schemaId("1.3") });
    expect(valid({ sheet, operations: { tally: { most: 1 } } })).toBe(false);
    expect(valid({ sheet, operations: { tally: { most: 1 }, mark: { color: "red" } } })).toBe(true);
    const option = {
      sheet,
      operations: { mark: { color: "red" } },
      options: [
        { id: "a", operations: { tally: { most: 1 } } },
        { id: "b", operations: {} },
      ],
    };
    expect(valid(option)).toBe(true);
    expect(cellsKind(registryNeeds, 10).read(option).ok).toBe(true);
    expect(cellsSchema(testRegistry).properties).not.toHaveProperty("operations.dependentRequired");
  });

  test("names another operation of the registry, with why", () => {
    const named = (needs: { name: string; why: string }) => () =>
      cellsKind({ ...testRegistry, operations: [mark, { ...tally, needs: [needs] }] }, 1);
    expect(named({ name: "tally", why: "x" })).toThrow(
      "the operation tally needs tally, no other of the kind",
    );
    expect(named({ name: "fold", why: "x" })).toThrow(
      "the operation tally needs fold, no other of the kind",
    );
    expect(named({ name: "mark", why: "" })).toThrow(
      "the operation tally says no why it needs mark",
    );
  });
});

describe("a scene seen flat", () => {
  const laid: Operation<Color> = { ...mark, flat: true };
  const registryFlat = { ...testRegistry, operations: [laid, tally, idle] };
  const flat = cellsKind(registryFlat, 10);
  const sheet = { rows: 1, cols: 1 };
  const no = (name: string) =>
    `the scene is seen flat, and the flat panel lays no operation ${name}`;

  test("keeps its view, and a scene that names none has none", () => {
    const seen = flat.read({ sheet, view: "flat", operations: { mark: { color: "red" } } });
    expect(seen.ok && seen.scene.view).toBe("flat");
    const on = flat.read({ sheet, operations: { mark: { color: "red" }, tally: { most: 1 } } });
    expect(on.ok && "view" in on.scene).toBe(false);
  });

  test("allows the operations the flat panel lays alone, each other refused at it", () => {
    const operations = { mark: { color: "red" }, tally: {}, idle: {} };
    expect(flat.read({ sheet, view: "flat", operations })).toEqual({
      ok: false,
      errors: [
        { path: "/operations/tally", message: no("tally") },
        { path: "/operations/tally", message: 'the member "most" is missing' },
        { path: "/operations/idle", message: no("idle") },
      ],
    });
    // The states and the moves are those of the scene on the table: no rule reads the view.
    const seen = flat.read({ sheet, view: "flat", operations: { mark: { color: "red" } } });
    const on = flat.read({ sheet, operations: { mark: { color: "red" } } });
    expect(seen.ok && on.ok && flat.start(seen.scene)).toEqual(on.ok && flat.start(on.scene));
    expect(seen.ok && on.ok && flat.moves(seen.scene, flat.start(seen.scene))).toEqual(
      on.ok && flat.moves(on.scene, flat.start(on.scene)),
    );
  });

  test("refuses an option's operation the flat panel does not lay, at the option's", () => {
    const options = [
      { id: "a", operations: { tally: { most: 1 } } },
      { id: "b", operations: { mark: { color: "blue" } } },
    ];
    expect(flat.read({ sheet, view: "flat", operations: {}, options })).toEqual({
      ok: false,
      errors: [{ path: "/options/0/operations/tally", message: no("tally") }],
    });
    expect(flat.read({ sheet, operations: {}, options }).ok).toBe(true);
  });

  test("names a view that is none, alone, and refuses no operation for it", () => {
    const message = '"flat", the one view a scene names';
    for (const view of ["table", "", 1, null, ["flat"]]) {
      expect(flat.read({ sheet, view, operations: { tally: { most: 1 } } })).toEqual({
        ok: false,
        errors: [{ path: "/view", message }],
      });
    }
  });

  test("is said by the schema too, of the scene's operations and of an option's", () => {
    const schema = cellsSchema(registryFlat);
    expect(conventions(schema)).toEqual([]);
    const valid = new Ajv2020({ strict: true, strictTypes: false })
      .addSchema(schema)
      .compile({ $ref: schemaId("1.3") });
    const operations = { mark: { color: "red" } };
    expect(valid({ sheet, view: "flat", operations })).toBe(true);
    expect(valid({ sheet, view: "flat", operations: {} })).toBe(true);
    expect(valid({ sheet, view: "table", operations })).toBe(false);
    expect(valid({ sheet, view: "flat", operations: { ...operations, tally: { most: 1 } } })).toBe(
      false,
    );
    expect(valid({ sheet, operations: { ...operations, tally: { most: 1 } } })).toBe(true);
    const options = [
      { id: "a", operations: { tally: { most: 1 } } },
      { id: "b", operations },
    ];
    expect(valid({ sheet, view: "flat", operations: {}, options })).toBe(false);
    expect(valid({ sheet, operations: {}, options })).toBe(true);
    const laidOptions = [
      { id: "a", operations },
      { id: "b", sheet },
    ];
    expect(valid({ sheet, view: "flat", operations: {}, options: laidOptions })).toBe(true);
  });

  test("allows no operation where the registry's flat panel lays none", () => {
    const schema = cellsSchema(testRegistry);
    expect(conventions(schema)).toEqual([]);
    const valid = new Ajv2020({ strict: true, strictTypes: false })
      .addSchema(schema)
      .compile({ $ref: schemaId("1.3") });
    expect(valid({ sheet, view: "flat", operations: {} })).toBe(true);
    expect(valid({ sheet, view: "flat", operations: { mark: { color: "red" } } })).toBe(false);
    expect(kind.read({ sheet, view: "flat", operations: { mark: { color: "red" } } })).toEqual({
      ok: false,
      errors: [{ path: "/operations/mark", message: no("mark") }],
    });
  });

  test("lays the step, the paper, the path, the cut, the figures, the tap, the strip, the card, the fill, the candidates, the count from an end, a piece laid over, an option walked, clear cards, a pile, a tree of factors, the lines of a grid and the pictures of their own of the kind", () => {
    expect(registry.operations.filter((op) => op.flat === true).map((op) => op.name)).toEqual([
      "step",
      "paper",
      "path",
      "cut",
      "polyomino",
      "choose",
      "strip",
      "card",
      "overlay",
      "pile",
      "fill",
      "candidates",
      "count_from",
      "lay_on",
      "walk_option",
      "factors",
      "lines",
      "strips",
      "pinwheel",
      "pull",
      "triangles",
      "bounce",
      "shots",
    ]);
    const valid = new Ajv2020({ strict: true, strictTypes: false })
      .addSchema(cellsSchema(registry))
      .compile({ $ref: schemaId(registry.version) });
    const row = { rows: 1, cols: 2, things: { cat: { picture: "cat" } }, holds: { A1: "cat" } };
    const lesson = { sheet: row, view: "flat", operations: { choose: {}, count_from: {} } };
    expect(valid(lesson)).toBe(true);
    expect(cellsKind(registry, 10).read(lesson).ok).toBe(true);
    const painted = { ...lesson, operations: { choose: {}, paint: { color: "red" } } };
    expect(valid(painted)).toBe(false);
    expect(cellsKind(registry, 10).read(painted)).toEqual({
      ok: false,
      errors: [{ path: "/operations/paint", message: no("paint") }],
    });
    expect(valid({ ...painted, view: undefined })).toBe(true);
  });

  test("lays the finger's way beside no choice and no step, whose taps on a cell would be its step too", () => {
    const valid = new Ajv2020({ strict: true, strictTypes: false })
      .addSchema(cellsSchema(registry))
      .compile({ $ref: schemaId(registry.version) });
    const row = { rows: 1, cols: 3, things: { cat: { picture: "cat" } }, holds: { A3: "cat" } };
    const way = { sheet: row, view: "flat", operations: { path: { from: "A1" } } };
    expect(valid(way)).toBe(true);
    expect(cellsKind(registry, 10).read(way).ok).toBe(true);
    for (const [other, why] of [
      ["choose", "a tap on a cell would choose its thing and step the path there"],
      ["step", "a tap on a cell would step both the piece and the path there"],
      ["strip", "the finger would stand for both the strip's walk and the path"],
      ["fill", "a tap on a cell would fill it and step the path there"],
    ] as const) {
      const params = {
        choose: {},
        step: { cell: "A2" },
        strip: { from: "A1", arrows: ["right"] },
        fill: { box: ["cat"] },
      }[other];
      const both = { ...way, operations: { path: { from: "A1" }, [other]: params } };
      expect(valid(both), other).toBe(false);
      expect(cellsKind(registry, 10).read(both)).toEqual({
        ok: false,
        errors: [
          {
            path: "/operations/path",
            message: `the scene is seen flat and allows ${other} beside path: ${why}`,
          },
        ],
      });
      expect(valid({ ...both, view: undefined }), other).toBe(true);
      expect(cellsKind(registry, 10).read({ ...both, view: undefined }).ok, other).toBe(true);
    }
    // An option's operations are never played, so none of them is a cell's tap beside the scene's.
    const options = ["a", "b"].map((id, i) => ({
      id,
      operations: { path: { from: i === 0 ? "A1" : "A2" } },
    }));
    const beside = { ...way, operations: { step: { cell: "A2" } }, options };
    const read = cellsKind(registry, 10).read(beside);
    expect(read.ok ? [] : read.errors).not.toContainEqual(
      expect.objectContaining({ message: expect.stringMatching(/seen flat and allows/) }),
    );
  });
});

describe("the schema", () => {
  test("of the registry is the file kinds/cells/cells.schema.json", async () => {
    const text = `${JSON.stringify(cellsSchema(registry), null, 2)}\n`;
    await expect(text).toMatchFileSnapshot("./cells.schema.json");
  });

  test("names its version in its $id", () => {
    expect(cellsSchema(testRegistry).$id).toBe(schemaId("1.3"));
    expect(schemaId("1.3")).toMatch(/\/1\.3\/cells\.schema\.json$/);
  });

  test("keeps the conventions of the format's schemas, with the parts of every operation and goal", () => {
    expect(conventions(cellsSchema(registry))).toEqual([]);
    expect(conventions(cellsSchema(testRegistry))).toEqual([]);
  });

  test("names a part that breaks the conventions", () => {
    const open = { ...idle, schema: { options: { type: "object" }, move: { nullable: true } } };
    expect(conventions(cellsSchema({ ...testRegistry, operations: [open] }))).toEqual([
      "/$defs/operations/properties/idle: no description",
      "/$defs/operations/properties/idle: an object not closed at its place",
      "/$defs/move/properties/idle: the keyword nullable",
      "/$defs/move/properties/idle: no description",
    ]);
  });

  test("takes a key that the forms of two goals of measures both fit", () => {
    const pair = {
      description: "Two whole numbers.",
      type: "array",
      items: { description: "A number.", type: "integer" },
      minItems: 2,
      maxItems: 2,
    };
    const goals = [
      marked,
      { ...marked, name: "one", key: pair },
      { ...marked, name: "two", key: pair },
    ];
    const schema = cellsSchema({ ...testRegistry, goals });
    expect(conventions(schema)).toEqual([]);
    const keyValid = new Ajv2020({ strict: true, strictTypes: false })
      .addSchema(schema)
      .compile({ $ref: `${schemaId("1.3")}#/$defs/key` });
    expect([[3, 6], 4, "unreachable"].map((key) => keyValid(key))).toEqual([true, true, true]);
    expect([[3], "3 and 6"].map((key) => keyValid(key))).toEqual([false, false]);
  });

  // Strict but for the types: the conventions close an object at its place by
  // unevaluatedProperties beside a $ref, with no type there, as the format's own check of its
  // schemas has it.
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(cellsSchema(testRegistry));
  const id = schemaId("1.3");
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });

  const sheet = { rows: 2, cols: 2 };
  const ops = { mark: { color: "red" } };
  // A scene, whether the schema takes it, and whether the kind reads it. The kind refuses some
  // that the schema takes — a cell off the sheet, a wall between cells apart —, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["a sheet only to look at", { sheet, operations: {} }, true, true],
    [
      "a whole scene",
      {
        sheet: {
          rows: 2,
          cols: 3,
          holes: ["B3"],
          walls: [["A1", "A2"]],
          marks: { A1: { color: "red", number: 2 } },
        },
        operations: { mark: { color: "blue" }, tally: { most: 3 } },
        goal: { marked: { cells: ["A1", "B1"], color: "blue" } },
      },
      true,
      true,
    ],
    ["no operations", { sheet }, false, false],
    ["a member more", { sheet, operations: {}, title: "x" }, false, false],
    ["27 rows", { sheet: { rows: 27, cols: 1 }, operations: {} }, false, false],
    ["a member of the sheet more", { sheet: { ...sheet, size: 4 }, operations: {} }, false, false],
    [
      "a cell's name malformed",
      { sheet: { ...sheet, holes: ["a1"] }, operations: {} },
      false,
      false,
    ],
    [
      "a hole named twice",
      { sheet: { ...sheet, holes: ["A1", "A1"] }, operations: {} },
      false,
      false,
    ],
    [
      "a wall of three cells",
      { sheet: { ...sheet, walls: [["A1", "A2", "B2"]] }, operations: {} },
      false,
      false,
    ],
    ["an empty mark", { sheet: { ...sheet, marks: { A1: {} } }, operations: {} }, false, false],
    [
      "a colour not in the list",
      { sheet: { ...sheet, marks: { A1: { color: "pink" } } }, operations: {} },
      false,
      false,
    ],
    [
      "a fraction in a cell",
      { sheet: { ...sheet, marks: { A1: { number: 1.5 } } }, operations: {} },
      false,
      false,
    ],
    ["an operation the kind lacks", { sheet, operations: { fold: {} } }, false, false],
    [
      "an operation's parameter wrong",
      { sheet, operations: { mark: { color: "pink" } } },
      false,
      false,
    ],
    ["no goal named", { sheet, operations: ops, goal: {} }, false, false],
    [
      "two goals",
      { sheet, operations: ops, goal: { marked: { cells: [], color: "red" }, x: {} } },
      false,
      false,
    ],
    ["a hole off the sheet", { sheet: { ...sheet, holes: ["C1"] }, operations: {} }, true, false],
    [
      "every cell a hole",
      { sheet: { rows: 1, cols: 1, holes: ["A1"] }, operations: {} },
      true,
      false,
    ],
    [
      "a wall between cells apart",
      { sheet: { ...sheet, walls: [["A1", "B2"]] }, operations: {} },
      true,
      false,
    ],
    [
      "a wall named twice",
      {
        sheet: {
          ...sheet,
          walls: [
            ["A1", "A2"],
            ["A2", "A1"],
          ],
        },
        operations: {},
      },
      true,
      false,
    ],
    [
      "a mark on a hole",
      { sheet: { ...sheet, holes: ["A1"], marks: { A1: { number: 1 } } }, operations: {} },
      true,
      false,
    ],
    [
      "a parameter past the operation's bound",
      { sheet, operations: { tally: { most: 10 } } },
      true,
      false,
    ],
  ];

  test.each(samples)(
    "takes or refuses a scene as the kind reads it: %s",
    (_, scene, schema, kindReads) => {
      expect(sceneValid(scene)).toBe(schema);
      expect(kind.read(scene).ok).toBe(kindReads);
    },
  );

  test("takes every move the kind lists and every state its rules lay", () => {
    const scene = read(samples[1]?.[1]);
    const graph = stateGraph(kind, samples[1]?.[1], seed);
    expect(graph.ok).toBe(true);
    for (const node of graph.ok ? graph.graph.nodes : []) {
      expect(stateValid(node.state)).toBe(true);
      for (const move of kind.moves(scene, node.state)) {
        expect(moveValid(move)).toBe(true);
      }
    }
  });

  test("refuses a move with no operation, two, one the kind lacks, or a member more", () => {
    for (const move of [
      {},
      { mark: { cell: "A1" }, tally: {} },
      { fold: {} },
      { mark: {} },
      { tally: { n: 1 } },
    ]) {
      expect(moveValid(move)).toBe(false);
    }
  });

  test("refuses a state with no marks, an empty mark, or a member no operation keeps", () => {
    for (const state of [
      {},
      { marks: { A1: {} } },
      { marks: {}, folds: 1 },
      { marks: { a1: { number: 1 } } },
    ]) {
      expect(stateValid(state)).toBe(false);
    }
  });
});
