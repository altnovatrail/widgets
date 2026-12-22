// The pieces — step, knight and bishop — and their goals, by the kind as the registry assembles it:
// what the scene vectors hold case by case, here rule by rule, with the errors of their reading;
// and the keys of the course's tasks that the vectors' scenes leave to the state graph.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, type StateGraph, stateGraph } from "../../cores/search.ts";
import { bishop } from "./bishop.ts";
import { cells } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { knight } from "./knight.ts";
import { registry } from "./registry.ts";
import type { State } from "./sheet.ts";
import { step } from "./step.ts";

const at = { version: 0, seed: "0" };

function read(input: unknown): Scene {
  const r = cells.read(input);
  if (!r.ok) {
    throw new Error(JSON.stringify(r.errors));
  }
  return r.scene;
}

const play = (scene: Scene, state: State, move: unknown) =>
  cells.play(scene, state, move as Move, at);

const moved = (scene: Scene, state: State, move: unknown): State => {
  const p = play(scene, state, move);
  if (!p.ok) {
    throw new Error(p.reason);
  }
  return p.state;
};

const targets = (scene: Scene, state: State) =>
  cells.moves(scene, state).map((move) => Object.values(move)[0]);

function graph(input: unknown): StateGraph<Json, Json> {
  const g = stateGraph(cells, input, "0");
  if (!g.ok) {
    throw new Error(g.undecided);
  }
  return g.graph;
}

const vector = (file: string): { scene: unknown } =>
  JSON.parse(readFileSync(new URL(`./vectors/${file}.json`, import.meta.url), "utf8"));

describe("the kind", () => {
  test("has the pieces and their goals in its registry", () => {
    expect(registry.operations.map((op) => op.name)).toEqual(
      expect.arrayContaining(["step", "knight", "bishop"]),
    );
    expect(registry.goals.map((goal) => goal.name)).toEqual(
      expect.arrayContaining(["step_on", "knight_on", "bishop_on"]),
    );
  });
});

describe("reading a piece", () => {
  test("starts the piece on its cell, in its own member of the state", () => {
    const scene = read({ sheet: { rows: 2, cols: 3 }, operations: { knight: { cell: "B2" } } });
    expect(cells.start(scene)).toEqual({ marks: {}, knight_at: "B2" });
  });

  test("names a piece or a goal on a hole, off the sheet, or with a member more", () => {
    const r = cells.read({
      sheet: { rows: 2, cols: 2, holes: ["A1"] },
      operations: {
        step: { cell: "A1" },
        knight: { cell: "C1" },
        bishop: { cell: "B2", side: "left" },
      },
      goal: { bishop_on: { cell: "A1" } },
    });
    expect(r.ok ? [] : r.errors).toEqual([
      { path: "/operations/step/cell", message: "a hole: no piece stands on it" },
      { path: "/operations/knight/cell", message: "no cell C1 on a sheet of 2 × 2" },
      { path: "/operations/bishop/side", message: "no member of this name is allowed here" },
      { path: "/goal/bishop_on/cell", message: "a hole: no piece stands on it" },
    ]);
  });

  test("names parameters with no cell", () => {
    const r = cells.read({ sheet: { rows: 1, cols: 2 }, operations: { step: {} } });
    expect(r.ok ? [] : r.errors).toEqual([
      { path: "/operations/step", message: 'the member "cell" is missing' },
    ]);
  });
});

describe("a step", () => {
  const scene = read({
    sheet: { rows: 3, cols: 3, holes: ["B3"], walls: [["B2", "C2"]] },
    operations: { step: { cell: "B2" } },
  });
  const start = cells.start(scene);

  test("goes across a side, never into a hole or through a wall, in reading order", () => {
    expect(targets(scene, start)).toEqual([{ to: "A2" }, { to: "B1" }]);
    expect(moved(scene, start, { step: { to: "A2" } })).toEqual({ marks: {}, step_at: "A2" });
  });

  test("refuses a wall, a hole, its own cell, a cell apart and what is no cell", () => {
    expect(play(scene, start, { step: { to: "C2" } })).toEqual({ ok: false, reason: "wall" });
    expect(play(scene, start, { step: { to: "B3" } })).toEqual({ ok: false, reason: "hole" });
    expect(play(scene, start, { step: { to: "B2" } })).toEqual({
      ok: false,
      reason: "not-its-move",
    });
    expect(play(scene, start, { step: { to: "C3" } })).toEqual({
      ok: false,
      reason: "not-its-move",
    });
    for (const move of [{ to: "D1" }, { to: 1 }, { cell: "A2" }, { to: "A2", by: 1 }, "A2"]) {
      expect(play(scene, start, { step: move })).toEqual({ ok: false, reason: "no-cell" });
    }
  });
});

describe("a step's look", () => {
  const sheet = { rows: 2, cols: 2 };
  const errorsOf = (operations: unknown, view?: string) => {
    const r = cells.read({ sheet, operations, ...(view === undefined ? {} : { view }) });
    return r.ok ? [] : r.errors;
  };

  test("is read beside its cell, and changes no state and no move", () => {
    const plain = read({ sheet, operations: { step: { cell: "A1" } } });
    for (const figure of [{ picture: "hedgehog" }, { letter: "R" }, { bead: "red" }]) {
      const drawn = read({ sheet, operations: { step: { cell: "A1", figure } } });
      expect(drawn.operations[0]?.options).toEqual({ cell: 0, parity: false, figure });
      expect(cells.start(drawn)).toEqual(cells.start(plain));
      expect(cells.moves(drawn, cells.start(drawn))).toEqual(
        cells.moves(plain, cells.start(plain)),
      );
    }
    expect(plain.operations[0]?.options).toEqual({ cell: 0, parity: false });
  });

  test("faces no way and is a look of the set", () => {
    const at = "/operations/step/figure";
    expect(errorsOf({ step: { cell: "A1", figure: { picture: "dragon", faces: "us" } } })).toEqual([
      { path: `${at}/faces`, message: "no member of this name is allowed here" },
      { path: `${at}/picture`, message: expect.any(String) },
    ]);
    expect(errorsOf({ step: { cell: "A1", figure: "hedgehog" } })).toEqual([
      { path: at, message: expect.any(String) },
    ]);
    expect(errorsOf({ step: { cell: "A1", figure: { picture: "frog", blocks: true } } })).toEqual([
      { path: `${at}/blocks`, message: "no member of this name is allowed here" },
    ]);
  });

  test("is the step's alone: another piece is its glyph", () => {
    const figure = { picture: "horse" };
    expect(errorsOf({ knight: { cell: "A1", figure }, bishop: { cell: "A1", figure } })).toEqual([
      { path: "/operations/knight/figure", message: "no member of this name is allowed here" },
      { path: "/operations/bishop/figure", message: "no member of this name is allowed here" },
    ]);
  });

  test("stands on the flat panel, which lays no other piece", () => {
    expect(step.flat).toBe(true);
    expect(errorsOf({ step: { cell: "A1", figure: { picture: "frog" } } }, "flat")).toEqual([]);
    const refused = (name: string) => ({
      path: `/operations/${name}`,
      message: `the scene is seen flat, and the flat panel lays no operation ${name}`,
    });
    expect(errorsOf({ knight: { cell: "A1" }, bishop: { cell: "A1" } }, "flat")).toEqual([
      refused("knight"),
      refused("bishop"),
    ]);
  });
});

describe("the fork of the lesson of paths", () => {
  const { scene: input } = vector("paths-fork");
  const g = graph(input);
  // The hedgehog's trail to a cell: the board is one row of cells round the rocks, so one each.
  const ways: Record<string, readonly string[]> = {
    B1: ["B1"],
    C1: ["B1", "C1"],
    A1: ["B1", "A1"],
    A3: ["B1", "A1", "A2", "A3"],
    B3: ["B1", "A1", "A2", "A3", "B3"],
  };
  const left = (cell: string) =>
    g.at({ marks: {}, step_at: cell, step_trail: [...(ways[cell] ?? [])] })?.distance;

  test("has a graph of the trails the hedgehog walks, the fewest steps left from each", () => {
    expect(g.nodes.length).toBe(7);
    expect(left("B1")).toBe(4);
    // The trap goes down: the way on is back up, a step back along the trail, so five are left.
    expect(left("C1")).toBe(5);
    expect(left("A1")).toBe(3);
    expect(left("B3")).toBe(0);
  });

  test("puts the hedgehog on no rock", () => {
    for (const rock of ["B2", "C2"]) {
      expect(g.at({ marks: {}, step_at: rock, step_trail: ["B1", rock] })).toBeUndefined();
    }
  });
});

describe("the trail of a step", () => {
  const sheet = { rows: 2, cols: 3 };
  const scene = read({
    sheet,
    operations: { step: { cell: "A1", trail: true } },
    goal: { step_on: { cell: "B3" } },
  });
  const start = cells.start(scene);
  const walked = (...cells: readonly string[]) =>
    cells.reduce((state, to) => moved(scene, state, { step: { to } }), start);

  test("keeps the cells the piece stood on, the start first, and the start alone at first", () => {
    expect(start).toEqual({ marks: {}, step_at: "A1", step_trail: ["A1"] });
    expect(walked("A2", "B2")).toEqual({
      marks: {},
      step_at: "B2",
      step_trail: ["A1", "A2", "B2"],
    });
  });

  test("takes the last step back by a move onto the cell before the last", () => {
    expect(walked("A2", "B2", "A2")).toEqual(walked("A2"));
  });

  test("refuses a move onto another cell of the trail, and a state with no trail on the piece", () => {
    expect(play(scene, walked("A2", "B2", "B1"), { step: { to: "A1" } })).toEqual({
      ok: false,
      reason: "on-trail",
    });
    expect(play(scene, { marks: {}, step_at: "A1" }, { step: { to: "A2" } })).toEqual({
      ok: false,
      reason: "no-trail",
    });
    expect(
      play(scene, { marks: {}, step_at: "A2", step_trail: ["A1"] }, { step: { to: "A3" } }),
    ).toEqual({ ok: false, reason: "no-trail" });
  });

  test("lists the moves on and the step back, never another cell of the trail", () => {
    expect(targets(scene, walked("A2", "B2", "B1"))).toEqual([{ to: "B2" }]);
    expect(targets(scene, walked("A2"))).toEqual([{ to: "A1" }, { to: "A3" }, { to: "B2" }]);
  });

  test("ends at the most steps the scene bounds it by, where only the step back is left", () => {
    const step = { cell: "A1", trail: true, most: 2 };
    const goal = { step_on: { cell: "B3" } };
    const bounded = read({ sheet, operations: { step }, goal });
    const full = moved(bounded, moved(bounded, cells.start(bounded), { step: { to: "A2" } }), {
      step: { to: "B2" },
    });
    expect(play(bounded, full, { step: { to: "B3" } })).toEqual({ ok: false, reason: "trail-end" });
    // A cell of the trail is refused as one, and one the piece never reaches as such.
    expect(play(bounded, full, { step: { to: "A1" } })).toMatchObject({ ok: false });
    expect(play(bounded, full, { step: { to: "A3" } })).toMatchObject({ reason: "not-its-move" });
    expect(targets(bounded, full)).toEqual([{ to: "A2" }]);
    expect(moved(bounded, full, { step: { to: "A2" } }).step_trail).toEqual(["A1", "A2"]);
    // The cell three steps off is past a trail of two, and in reach of one of three.
    const proved = (most: number) =>
      proofJson(prove(cells, { sheet, operations: { step: { ...step, most } }, goal }, "0"));
    expect(proved(3)).toMatchObject({ key: 3 });
    expect(proved(2)).toMatchObject({ key: "unreachable" });
  });

  test("takes a bound only beside a trail, a whole number of steps up to 64", () => {
    const refused = (step: Record<string, unknown>) => {
      const r = cells.read({ sheet, operations: { step: { cell: "A1", ...step } } });
      return r.ok ? [] : r.errors.map((error) => error.path);
    };
    expect(refused({ trail: true, most: 64 })).toEqual([]);
    for (const step of [
      { most: 3 },
      { trail: false, most: 3 },
      { trail: true, most: 0 },
      { trail: true, most: 65 },
      { trail: true, most: "3" },
    ]) {
      expect(refused(step), JSON.stringify(step)).toEqual(["/operations/step/most"]);
    }
  });

  test("a goal of things reached takes none farther than the trail goes", () => {
    const things = { pear: { picture: "pear" } };
    const asked = (most: number) =>
      proofJson(
        prove(
          cells,
          {
            sheet: { ...sheet, things, holds: { B3: "pear" } },
            operations: { step: { cell: "A1", trail: true, most } },
            goal: { step_reach_thing: {} },
          },
          "0",
        ),
      );
    expect(asked(3)).toMatchObject({ key: ["thing-pear"] });
    const goal = "/goal/step_reach_thing";
    expect(asked(2)).toMatchObject({ errors: [{ path: goal }] });
    // Of two things the one past the trail's end is no answer beside the other.
    const near = {
      sheet: {
        rows: 1,
        cols: 6,
        things: { ...things, apple: { picture: "apple" } },
        holds: { A3: "pear", A6: "apple" },
      },
      goal: { step_reach_thing: {} },
    };
    const both = (step: Json) => proofJson(prove(cells, { ...near, operations: { step } }, "0"));
    expect(both({ cell: "A1", trail: true, most: 2 })).toMatchObject({ key: ["thing-pear"] });
    expect(both({ cell: "A1", trail: true })).toMatchObject({ errors: [{ path: goal }] });
  });

  test("keeps no trail where the scene asks none, and is refused by a count of the cells reached", () => {
    const plain = read({
      sheet,
      operations: { step: { cell: "A1" } },
      goal: { step_on: { cell: "B3" } },
    });
    expect(cells.start(plain)).toEqual({ marks: {}, step_at: "A1" });
    expect(
      cells.read({
        sheet,
        operations: { step: { cell: "A1", trail: true } },
        goal: { step_reach: {} },
      }),
    ).toEqual({
      ok: false,
      errors: [
        {
          path: "/goal/step_reach",
          message:
            "the operation step keeps the piece's trail: a count of the cells reached counts the piece's cells alone",
        },
      ],
    });
    expect(
      cells.read({
        sheet,
        operations: { step: { cell: "A1", trail: "yes" } },
        goal: { step_on: { cell: "B3" } },
      }),
    ).toEqual({
      ok: false,
      errors: [{ path: "/operations/step/trail", message: "true or false" }],
    });
  });

  test("is the one walker beside a strip only shown from its cell, which gives no figure", () => {
    const strip = { from: "A1", arrows: ["right"], shown: true };
    expect(
      cells.read({
        sheet,
        operations: {
          step: { cell: "A1", trail: true },
          strip: { ...strip, figure: { picture: "snail" } },
        },
        goal: { step_on: { cell: "B3" } },
      }),
    ).toEqual({
      ok: false,
      errors: [
        {
          path: "/operations/step",
          message:
            "the strip is only shown from the cell the piece starts on, so the piece is its one walker there: the strip gives no figure",
        },
      ],
    });
    expect(
      cells.read({
        sheet,
        operations: { step: { cell: "A1" }, strip },
        goal: { step_on: { cell: "B3" } },
      }).ok,
    ).toBe(true);
  });
});

describe("a knight", () => {
  const scene = read({
    sheet: { rows: 3, cols: 3, holes: ["B2", "C2"], walls: [["A1", "A2"]] },
    operations: { knight: { cell: "A1" } },
  });
  const start = cells.start(scene);

  test("jumps over walls and holes, but never lands on a hole", () => {
    expect(targets(scene, start)).toEqual([{ to: "B3" }]);
    expect(play(scene, start, { knight: { to: "C2" } })).toEqual({ ok: false, reason: "hole" });
    expect(play(scene, start, { knight: { to: "A3" } })).toEqual({
      ok: false,
      reason: "not-its-move",
    });
  });
});

describe("the parity of a piece's moves", () => {
  const errorsOf = (input: unknown) => {
    const r = cells.read(input);
    return r.ok ? [] : r.errors;
  };
  const sheet = { rows: 3, cols: 3 };
  const scene = read({
    sheet,
    operations: { bishop: { cell: "A1", parity: true } },
    goal: { bishop_on: { cell: "A1", after: "odd" } },
  });
  const start = cells.start(scene);

  test("is kept only where the scene asks for it, even at the start", () => {
    expect(start).toEqual({ marks: {}, bishop_at: "A1", bishop_parity: "even" });
    for (const parity of [undefined, false]) {
      const plain = read({ sheet, operations: { bishop: { cell: "A1", parity } } });
      expect(cells.start(plain)).toEqual({ marks: {}, bishop_at: "A1" });
      expect(moved(plain, cells.start(plain), { bishop: { to: "B2" } })).toEqual({
        marks: {},
        bishop_at: "B2",
      });
    }
  });

  test("turns with each move, a refusal leaving it as it was", () => {
    const one = moved(scene, start, { bishop: { to: "B2" } });
    expect(one).toEqual({ marks: {}, bishop_at: "B2", bishop_parity: "odd" });
    expect(cells.meets(scene, one)).toBe(false);
    const two = moved(scene, one, { bishop: { to: "C3" } });
    expect(two).toEqual({ marks: {}, bishop_at: "C3", bishop_parity: "even" });
    expect(play(scene, two, { bishop: { to: "C2" } })).toEqual({
      ok: false,
      reason: "not-its-move",
    });
    const three = moved(scene, two, { bishop: { to: "A1" } });
    expect(three).toEqual({ marks: {}, bishop_at: "A1", bishop_parity: "odd" });
    expect(cells.meets(scene, three)).toBe(true);
    expect(cells.meets(scene, start)).toBe(false);
  });

  test("a state that keeps no parity, or another value, plays no move", () => {
    for (const parity of [undefined, "odd ", 1]) {
      const state: State = {
        marks: {},
        bishop_at: "A1",
        ...(parity === undefined ? {} : { bishop_parity: parity }),
      };
      expect(play(scene, state, { bishop: { to: "B2" } })).toEqual({
        ok: false,
        reason: "no-parity",
      });
      expect(targets(scene, state)).toEqual([]);
      expect(cells.meets(scene, state)).toBe(false);
    }
  });

  test("names a parity that is no true or false, and an after that is no parity", () => {
    expect(
      errorsOf({
        sheet,
        operations: { knight: { cell: "A1", parity: "yes" } },
        goal: { knight_on: { cell: "A1", after: 1 } },
      }),
    ).toEqual([
      { path: "/operations/knight/parity", message: "true or false" },
      { path: "/goal/knight_on/after", message: "even or odd" },
    ]);
    expect(
      errorsOf({
        sheet,
        operations: { knight: { cell: "A1" } },
        goal: { knight_on: { cell: "A1", after: 1 } },
      }),
    ).toEqual([{ path: "/goal/knight_on/after", message: "even or odd" }]);
  });

  test("a goal after a parity refuses a piece that keeps none, unless its parameters fail", () => {
    for (const parity of [undefined, false]) {
      expect(
        errorsOf({
          sheet,
          operations: { knight: { cell: "A1", parity } },
          goal: { knight_on: { cell: "A1", after: "even" } },
        }),
      ).toEqual([
        {
          path: "/goal/knight_on/after",
          message:
            'the operation knight keeps no parity of the piece\'s moves: give it "parity": true',
        },
      ]);
    }
    expect(
      errorsOf({
        sheet,
        operations: { knight: { cell: "D1" } },
        goal: { knight_on: { cell: "A1", after: "even" } },
      }),
    ).toEqual([{ path: "/operations/knight/cell", message: "no cell D1 on a sheet of 3 × 3" }]);
  });

  test("a reach refuses a piece that keeps it, whose cells would be counted twice", () => {
    expect(
      errorsOf({
        sheet,
        operations: { bishop: { cell: "A1", parity: true } },
        goal: { bishop_reach: {} },
      }),
    ).toEqual([
      {
        path: "/goal/bishop_reach",
        message:
          "the operation bishop keeps the parity of its moves: a count of the cells reached counts the piece's cells alone",
      },
    ]);
  });
});

describe("a bishop", () => {
  const scene = read({
    sheet: {
      rows: 4,
      cols: 4,
      holes: ["C3"],
      walls: [
        ["A1", "A2"],
        ["A1", "B1"],
      ],
    },
    operations: { bishop: { cell: "A1" } },
  });
  const start = cells.start(scene);

  test("goes along a diagonal past walls, up to a hole", () => {
    expect(targets(scene, start)).toEqual([{ to: "B2" }]);
    const b2 = moved(scene, start, { bishop: { to: "B2" } });
    expect(targets(scene, b2)).toEqual([{ to: "A1" }, { to: "A3" }, { to: "C1" }]);
  });

  test("refuses a hole on its way, a hole, and a move off a diagonal", () => {
    expect(play(scene, start, { bishop: { to: "D4" } })).toEqual({
      ok: false,
      reason: "blocked",
    });
    expect(play(scene, start, { bishop: { to: "C3" } })).toEqual({ ok: false, reason: "hole" });
    expect(play(scene, start, { bishop: { to: "B3" } })).toEqual({
      ok: false,
      reason: "not-its-move",
    });
  });
});

describe("two pieces and a state from outside", () => {
  const scene = read({
    sheet: { rows: 3, cols: 3, holes: ["C3"] },
    operations: { step: { cell: "A1" }, knight: { cell: "C2" } },
    goal: { knight_on: { cell: "A1" } },
  });
  const start = cells.start(scene);

  test("stand on one cell, and neither stops the other", () => {
    expect(start).toEqual({ marks: {}, step_at: "A1", knight_at: "C2" });
    const both = moved(scene, start, { knight: { to: "A1" } });
    expect(both).toEqual({ marks: {}, step_at: "A1", knight_at: "A1" });
    expect(cells.meets(scene, both)).toBe(true);
    expect(targets(scene, both)).toEqual([{ to: "A2" }, { to: "B1" }, { to: "B3" }, { to: "C2" }]);
  });

  test("a piece the state puts on no cell of the sheet stands nowhere", () => {
    for (const where of [undefined, 3, "D1", "C3"]) {
      const state: State = {
        marks: {},
        step_at: "A1",
        ...(where === undefined ? {} : { knight_at: where }),
      };
      expect(play(scene, state, { knight: { to: "A1" } })).toEqual({
        ok: false,
        reason: "no-piece",
      });
      expect(targets(scene, state)).toEqual([{ to: "A2" }, { to: "B1" }]);
      expect(cells.meets(scene, state)).toBe(false);
    }
  });

  test("a goal of a piece the scene lacks is an error of the scene, a misspelt piece too", () => {
    const sheet = { rows: 2, cols: 2, holes: ["A1"] };
    const r = cells.read({
      sheet,
      operations: { step: { cell: "B1" }, bishops: { cell: "A2" } },
      goal: { bishop_on: { cell: "A1" } },
    });
    expect(r.ok ? [] : r.errors).toEqual([
      { path: "/operations/bishops", message: "no operation of the kind has this name" },
      { path: "/goal/bishop_on/cell", message: "a hole: no piece stands on it" },
      {
        path: "/goal/bishop_on",
        message: "the scene allows no operation bishop, so no piece stands on any cell",
      },
    ]);
    expect(
      stateGraph(cells, { sheet, operations: {}, goal: { step_on: { cell: "B2" } } }, "0"),
    ).toEqual({
      ok: false,
      undecided: "invalid",
      errors: [
        {
          path: "/goal/step_on",
          message: "the scene allows no operation step, so no piece stands on any cell",
        },
      ],
    });
  });

  test("a goal of a piece whose parameters fail adds no error of its own", () => {
    const r = cells.read({
      sheet: { rows: 2, cols: 2 },
      operations: { knight: { cell: "C3" } },
      goal: { knight_on: { cell: "B2" } },
    });
    expect(r.ok ? [] : r.errors).toEqual([
      { path: "/operations/knight/cell", message: "no cell C3 on a sheet of 2 × 2" },
    ]);
  });

  test("a goal of a piece adds no error where the operations are no map", () => {
    for (const operations of [[], "step"]) {
      const r = cells.read({
        sheet: { rows: 2, cols: 2 },
        operations,
        goal: { step_on: { cell: "A1" } },
      });
      expect(r.ok ? [] : r.errors.map((e) => e.path)).toEqual(["/operations"]);
    }
  });
});

describe("the keys of the course's tasks, off the vectors' state graphs", () => {
  test("enum-34-d3-8: the maze takes 12 steps", () => {
    const g = graph(vector("maze-enum-34-d3-8").scene);
    expect(g.nodes.find((node) => node.goal)?.layer).toBe(12);
  });

  test("enum-56-d3-4: the beetle reaches 6 cells, A1 among them", () => {
    expect(graph(vector("garden-enum-56-d3-4").scene).nodes).toHaveLength(6);
  });

  test("grid-56-d1-1: the bishop moves to 8 cells in one move", () => {
    expect(graph(vector("bishop-grid-56-d1-1").scene).layers[1]).toHaveLength(8);
  });

  test("grid-56-d4-4: 13 squares are within 5 steps", () => {
    const layers = graph(vector("goat-grid-56-d4-4").scene).layers.slice(0, 6);
    expect(layers.map((layer) => layer.length)).toEqual([1, 2, 2, 2, 3, 3]);
  });

  test("par-56-d2-2: the knight is back after an even number of moves only, after 2 already", () => {
    const g = graph(vector("knight-par-56-d2-2").scene);
    const colour = (node: { readonly state: Json }) => {
      const cell = (node.state as State).knight_at as string;
      return (cell.charCodeAt(0) + Number(cell.slice(1))) % 2;
    };
    // Each move changes the colour, so the parity kept is the colour's change from A1, and the
    // knight on A1 after an odd count is a state no move reaches.
    expect(g.nodes).toHaveLength(64);
    for (const node of g.nodes) {
      const odd = (node.state as State).knight_parity === "odd";
      expect(colour(node) !== colour(g.nodes[0] ?? node)).toBe(odd);
      for (const edge of node.next) {
        expect(colour(g.nodes[edge.to] ?? node)).not.toBe(colour(node));
      }
    }
    expect(g.nodes.some((node) => node.goal)).toBe(false);
    const first = g.layers[1] ?? [];
    expect(first.some((i) => g.nodes[i]?.next.some((edge) => edge.to === 0))).toBe(true);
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

  test("takes every move the pieces list and every state their rules lay", () => {
    const input = {
      sheet: { rows: 3, cols: 3, holes: ["B2"], walls: [["A1", "A2"]] },
      operations: { step: { cell: "A1" }, knight: { cell: "C1" }, bishop: { cell: "A3" } },
      goal: { step_on: { cell: "C3" } },
    };
    expect(sceneValid(input)).toBe(true);
    const scene = read(input);
    const g = graph(input);
    expect(g.nodes.length).toBeGreaterThan(1);
    for (const node of g.nodes) {
      expect(stateValid(node.state)).toBe(true);
      for (const move of cells.moves(scene, node.state as State)) {
        expect(moveValid(move)).toBe(true);
      }
    }
  });

  test("refuses a move of a piece with a member more, or a goal with no cell", () => {
    expect(moveValid({ knight: { to: "A1", from: "B3" } })).toBe(false);
    expect(moveValid({ bishop: {} })).toBe(false);
    const base = { sheet: { rows: 1, cols: 1 }, operations: {} };
    expect(sceneValid({ ...base, goal: { step_on: {} } })).toBe(false);
    expect(sceneValid({ ...base, operations: { knight: { cell: "a1" } } })).toBe(false);
  });

  test("takes a step's look and a step seen flat, as the reading does, and no other piece's", () => {
    const sheet = { rows: 2, cols: 2 };
    const figure = { picture: "hedgehog" };
    const valid = (operations: unknown, view?: string) =>
      sceneValid({ sheet, operations, ...(view === undefined ? {} : { view }) });
    expect(valid({ step: { cell: "A1", figure } })).toBe(true);
    expect(valid({ step: { cell: "A1", figure } }, "flat")).toBe(true);
    expect(valid({ step: { cell: "A1", figure: { ...figure, faces: "us" } } })).toBe(false);
    expect(valid({ step: { cell: "A1", figure: { picture: "dragon" } } })).toBe(false);
    expect(valid({ knight: { cell: "A1", figure } })).toBe(false);
    expect(valid({ bishop: { cell: "A1", figure } })).toBe(false);
    expect(valid({ knight: { cell: "A1" } }, "flat")).toBe(false);
    expect(step.schema.options).toEqual(schema.$defs.operations.properties.step);
  });

  test("gives each piece its own operation and goal", () => {
    expect([step, knight, bishop].map((op) => op.schema.state?.member)).toEqual([
      "step_at",
      "knight_at",
      "bishop_at",
    ]);
  });
});

describe("the reach of a piece", () => {
  const errorsOf = (input: unknown) => {
    const r = cells.read(input);
    return r.ok ? [] : r.errors;
  };
  const sheet = { rows: 3, cols: 3 };

  test("is a goal of the step's and of the bishop's, which a count asks", () => {
    expect(registry.goals.map((goal) => goal.name)).toEqual(
      expect.arrayContaining(["step_reach", "bishop_reach"]),
    );
    const scene = read({ sheet, operations: { step: { cell: "A1" } }, goal: { step_reach: {} } });
    expect(cells.asks?.(scene)).toEqual({ key: "count" });
  });

  test("meets a cell within the moves it gives, by the fewest moves, the start's own at 0", () => {
    const scene = read({
      sheet: { rows: 1, cols: 4, walls: [["A3", "A4"]] },
      operations: { step: { cell: "A1" } },
      goal: { step_reach: { least: 1, most: 2 } },
    });
    const on = (cell: string) => cells.meets(scene, { marks: {}, step_at: cell });
    expect(["A1", "A2", "A3", "A4"].map(on)).toEqual([false, true, true, false]);
    expect(cells.meets(scene, { marks: {}, step_at: "Z9" })).toBe(false);
    const all = read({ sheet, operations: { step: { cell: "B2" } }, goal: { step_reach: {} } });
    expect(cells.meets(all, { marks: {}, step_at: "C3" })).toBe(true);
  });

  test("names moves it cannot read, a least past the most, and a member more", () => {
    const scene = (goal: unknown) => ({
      sheet,
      operations: { bishop: { cell: "B2" } },
      goal: { bishop_reach: goal },
    });
    expect(errorsOf(scene({ least: 2, most: 1 }))).toEqual([
      { path: "/goal/bishop_reach/least", message: "no more than the most moves" },
    ]);
    expect(errorsOf(scene({ least: -1, most: 1.5, far: 1 }))).toEqual([
      { path: "/goal/bishop_reach/far", message: "no member of this name is allowed here" },
      { path: "/goal/bishop_reach/least", message: "a whole number from 0 to 676" },
      { path: "/goal/bishop_reach/most", message: "a whole number from 0 to 676" },
    ]);
    expect(errorsOf(scene("all")).map((e) => e.message)).toEqual(["an object"]);
  });

  test("refuses a scene without the piece, or with another operation beside it", () => {
    expect(
      errorsOf({ sheet, operations: { knight: { cell: "A1" } }, goal: { step_reach: {} } }),
    ).toEqual([
      {
        path: "/goal/step_reach",
        message: "the scene allows no operation step, so no piece reaches any cell",
      },
    ]);
    expect(
      errorsOf({
        sheet,
        operations: { step: { cell: "A1" }, paint: { color: "red" } },
        goal: { step_reach: {} },
      }),
    ).toEqual([
      {
        path: "/goal/step_reach",
        message:
          "the scene allows paint beside step: a count of the cells reached counts the piece's states alone",
      },
    ]);
  });

  test("adds no error where the piece's parameters fail or the operations are no map", () => {
    expect(
      errorsOf({
        sheet,
        operations: { step: { cell: "D4" }, paint: { color: "red" } },
        goal: { step_reach: { most: 1 } },
      }),
    ).toEqual([{ path: "/operations/step/cell", message: "no cell D4 on a sheet of 3 × 3" }]);
    expect(
      errorsOf({
        sheet,
        operations: { step: { cell: "A1" }, paint: { color: "pink" } },
        goal: { step_reach: {} },
      }).map((e) => e.path),
    ).toEqual(["/operations/paint/color"]);
    expect(
      errorsOf({ sheet, operations: [], goal: { step_reach: {} } }).map((e) => e.path),
    ).toEqual(["/operations"]);
  });
});
