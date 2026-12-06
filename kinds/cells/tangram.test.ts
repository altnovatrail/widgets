// The pieces of a tangram on the quarters of cells and the goal of the pieces that fill, by the kind
// as the registry assembles it: what the scene vectors hold case by case, here rule by rule — the
// turns of a piece, the places it lies on, the states the kind reads, the count of the first
// state's moves — with the schema held to the reading by Ajv.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { cells } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { quarterAt, quarterName, quarterNeighbours, quarterOf } from "./quarter.ts";
import { registry } from "./registry.ts";
import { colorMore } from "./share.ts";
import { tangram, tangramFill } from "./tangram.ts";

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

const proof = (input: unknown) => proofJson(prove(cells, input, "0")) as { [m: string]: Json };

const q = (cell: string, ...sides: string[]) => sides.map((side) => `${cell}:${side}`);
const lay = (...quarters: string[]): Move => ({ tangram: { lay: { quarters } } });

const square = { id: "square", quarters: q("A1", "top", "right", "bottom", "left") };
/** A small triangle, the upper left half of a cell, its right angle at the cell's top left. */
const small = { id: "small", quarters: q("A1", "top", "left") };
/** A parallelogram leaning to the right: the lower right half of A1 and the upper left of A2. */
const leaning = {
  id: "lean",
  quarters: [...q("A1", "right", "bottom"), ...q("A2", "top", "left")],
};
/** A large triangle, its right angle at the bottom left of 2 by 2 cells. */
const large = {
  id: "large",
  quarters: [
    ...q("A1", "bottom", "left"),
    ...q("B1", "top", "right", "bottom", "left"),
    ...q("B2", "bottom", "left"),
  ],
};

describe("the kind", () => {
  test("has the pieces of quarters, their goal and the goal of colours, from the schema 3.13", () => {
    expect(registry.operations).toContain(tangram);
    expect(registry.goals).toContain(tangramFill);
    expect(registry.goals).toContain(colorMore);
    const [major, minor] = registry.version.split(".").map(Number);
    expect(major).toBe(3);
    expect(minor).toBeGreaterThanOrEqual(13);
  });
});

describe("a quarter", () => {
  test("is named by its cell and side, and its index keeps the cells' reading order", () => {
    const sheet = read({ sheet: { rows: 2, cols: 3 }, operations: {} }).sheet;
    expect(quarterAt(sheet, "A1:top")).toBe(0);
    expect(quarterAt(sheet, "A1:left")).toBe(3);
    expect(quarterAt(sheet, "B2:right")).toBe(4 * 4 + 1);
    expect(quarterAt(sheet, "C1:top")).toBeUndefined();
    expect(quarterAt(sheet, "A4:top")).toBeUndefined();
    expect(quarterAt(sheet, "A1:middle")).toBeUndefined();
    expect(quarterName(sheet, 17)).toBe("B2:right");
    expect(quarterOf("Z26:left")).toEqual([25, 25, 3]);
  });

  test("lies beside the two quarters of its cell next to it and the one across its side", () => {
    expect(quarterNeighbours([1, 1, 0])).toEqual([
      [1, 1, 1],
      [1, 1, 3],
      [0, 1, 2],
    ]);
    expect(quarterNeighbours([1, 1, 1])[2]).toEqual([1, 2, 3]);
    expect(quarterNeighbours([1, 1, 2])[2]).toEqual([2, 1, 0]);
    expect(quarterNeighbours([1, 1, 3])[2]).toEqual([1, 0, 1]);
  });
});

describe("the pieces", () => {
  test("lie by quarter turns as the scene lets them, never turned over where it does not", () => {
    const places = (turn: boolean, flip: boolean) => {
      const scene = read({
        sheet: { rows: 1, cols: 2 },
        operations: { tangram: { set: [leaning, square], turn, flip } },
      });
      return cells.moves(scene, cells.start(scene)).map((move) => JSON.stringify(move));
    };
    // On a row of two cells the parallelogram lies as given, or turned by a half into itself; the
    // square lies on each cell; turned over it leans the other way too.
    expect(places(true, false)).toHaveLength(3);
    expect(places(false, false)).toHaveLength(3);
    expect(places(true, true)).toHaveLength(4);
    expect(places(true, true)).toContain(
      JSON.stringify(lay(...q("A1", "top", "right"), ...q("A2", "bottom", "left"))),
    );
  });

  test("turn a small triangle round every corner of a cell, the square into itself", () => {
    const scene = read({
      sheet: { rows: 1, cols: 1 },
      operations: { tangram: { set: [small, square] } },
    });
    const tried = cells.moves(scene, cells.start(scene));
    expect(tried).toHaveLength(5);
    expect(cells.leastMoves?.(scene, cells.start(scene))).toBe(5);
  });

  test("count the first state's places off the holes and the quarters cut out", () => {
    const scene = read({
      sheet: { rows: 2, cols: 2, holes: ["A1"], quarter_holes: ["B2:top"] },
      operations: { tangram: { set: [small, square] } },
    });
    const start = cells.start(scene);
    const tried = cells.moves(scene, start);
    // A2 and B1 take the square; the small triangle's four turns lie on A2 and B1, and on B2 the
    // two halves off its top quarter.
    expect(tried).toHaveLength(2 + 4 + 4 + 2);
    expect(cells.leastMoves?.(scene, start)).toBe(tried.length);
    const one = cells.play(scene, start, lay(...q("A2", "top", "right", "bottom", "left")), at);
    if (!one.ok) throw new Error(one.reason);
    expect(cells.leastMoves?.(scene, one.state)).toBe(cells.moves(scene, one.state).length);
  });

  test("refuse a piece that fits nowhere, and a scene of two kinds of figures or a rectangle", () => {
    expect(
      errors({ sheet: { rows: 1, cols: 1 }, operations: { tangram: { set: [leaning, large] } } }),
    ).toEqual([
      { path: "/operations/tangram", message: "no piece fits on the sheet's quarters of paper" },
    ]);
    expect(
      errors({
        sheet: { rows: 2, cols: 2 },
        operations: { tangram: { set: [small, square] }, rectangle: {} },
      }).map((e) => e.path),
    ).toEqual(["/operations/tangram"]);
  });

  test("read no state of a piece twice, of a piece of no place, or of too many pieces", () => {
    const scene = read({
      sheet: { rows: 1, cols: 3 },
      operations: { tangram: { set: [small, square], pieces: 1 } },
    });
    const state = (tangram: Json) => ({ marks: {}, tangram });
    const ok = (s: Json) => cells.play(scene, s as never, lay(...q("A3", "top", "left")), at);
    expect(ok(state([])).ok).toBe(true);
    for (const bad of [
      "A1:top",
      [q("A1", "top", "left"), q("A2", "top", "left")],
      [q("A1", "top", "right")].map((p) => p.reverse()),
      [["A9:top"]],
      [q("A2", "top", "left"), q("A1", "top", "left")],
      ["A1:top"],
    ]) {
      expect(ok(state(bad as Json))).toEqual({ ok: false, reason: "no-figures" });
    }
    const lift = (quarter: Json) => ({ tangram: { lift: { quarter } } });
    expect(cells.play(scene, state("x") as never, lift("A1:top"), at)).toEqual({
      ok: false,
      reason: "no-figures",
    });
    expect(cells.play(scene, state([]) as never, lift("Z1:top"), at)).toEqual({
      ok: false,
      reason: "no-cell",
    });
    expect(cells.play(scene, state([]) as never, { tangram: { turn: {} } }, at)).toEqual({
      ok: false,
      reason: "no-cell",
    });
    expect(cells.play(scene, state([]) as never, lay(), at)).toEqual({
      ok: false,
      reason: "no-cell",
    });
    expect(cells.moves(scene, state("x") as never)).toEqual([]);
    expect(cells.leastMoves?.(scene, state("x") as never)).toBe(0);
  });
});

describe("the pieces that fill", () => {
  /** A cell whose lower right half is red, its upper left half to fill. */
  const corner = (set: unknown[], pieces?: number) => ({
    sheet: {
      rows: 1,
      cols: 2,
      holes: ["A2"],
      quarter_colors: { "A1:right": "red", "A1:bottom": "red" },
    },
    operations: { tangram: { set, ...(pieces === undefined ? {} : { pieces }) } },
    goal: { tangram_fill: {} },
  });

  test("names the one piece that fills the quarters no colour holds, and meets where it lies", () => {
    const scene = read(corner([square, small]));
    expect(proof(corner([square, small]))).toEqual({
      key: ["figure-small"],
      asks: "parts",
      witness: { laid: [{ figure: "small", quarters: ["A1:top", "A1:left"] }] },
    });
    const played = cells.play(scene, cells.start(scene), lay("A1:left", "A1:top"), at);
    if (!played.ok) throw new Error(played.reason);
    expect(cells.meets(scene, played.state)).toBe(true);
    const over = cells.play(scene, cells.start(scene), lay(...q("A1", "top", "right")), at);
    if (!over.ok) throw new Error(over.reason);
    expect(cells.meets(scene, over.state)).toBe(false);
    expect(cells.meets(scene, { marks: {}, tangram: "A1:top" })).toBe(false);
  });

  test("refuses two choices, a scene with no pieces and a sheet with nothing to fill", () => {
    // Never turned, the two halves of a cell are two pieces, and together they fill it as the square does.
    const other = { id: "other", quarters: q("A1", "right", "bottom") };
    expect(
      errors({
        sheet: { rows: 1, cols: 1 },
        operations: { tangram: { set: [square, small, other], turn: false, pieces: 2 } },
        goal: { tangram_fill: {} },
      }),
    ).toEqual([
      {
        path: "/goal/tangram_fill",
        message:
          "two choices of the set's figures cover the quarters to fill, square, then other and small: the answer is one choice",
      },
    ]);
    expect(
      errors({ sheet: { rows: 1, cols: 1 }, operations: {}, goal: { tangram_fill: {} } }),
    ).toEqual([
      {
        path: "/goal/tangram_fill",
        message: "the scene allows no operation tangram, so no figure is laid",
      },
    ]);
    expect(
      errors({
        sheet: { rows: 1, cols: 1, marks: { A1: { color: "red" } } },
        operations: { tangram: { set: [small, square] } },
        goal: { tangram_fill: {} },
      }),
    ).toEqual([
      {
        path: "/goal/tangram_fill",
        message: "every quarter is cut out or carries a colour, so there is no quarter to fill",
      },
    ]);
  });

  test("proves the state graph of a silhouette within the kind's limits", () => {
    const vector = JSON.parse(
      readFileSync(new URL("./vectors/pieces-rocket-nose.json", import.meta.url), "utf8"),
    ) as { scene: unknown };
    const result = stateGraph(cells, vector.scene, "0");
    expect(result.ok).toBe(true);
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
  const with_ = (tangramOptions: unknown, more: object = {}) => ({
    sheet: { rows: 2, cols: 2, quarter_holes: ["A1:top"], quarter_colors: { "B2:left": "red" } },
    operations: { tangram: tangramOptions, ...more },
    goal: { tangram_fill: {} },
  });

  test("takes the pieces and their goal, and refuses what the reading refuses that it can say", () => {
    expect(sceneValid(with_({ set: [small, square], turn: true, flip: false, pieces: 1 }))).toBe(
      true,
    );
    expect(sceneValid(with_({ set: [small] }))).toBe(false);
    expect(sceneValid(with_({ set: [small, { ...square, id: "Sq" }] }))).toBe(false);
    expect(sceneValid(with_({ set: [small, { id: "x", quarters: ["A1:middle"] }] }))).toBe(false);
    expect(sceneValid(with_({ set: [small, square], pieces: 0 }))).toBe(false);
    expect(sceneValid(with_({ set: [small, square], cells: 2 }))).toBe(false);
    expect(sceneValid(with_({ set: [small, square] }, { polyomino: { cells: 2 } }))).toBe(false);
    expect(sceneValid(with_({ set: [small, square] }, { rectangle: {} }))).toBe(false);
    expect(
      sceneValid({
        ...with_({ set: [small, square] }),
        sheet: { rows: 1, cols: 1, quarter_holes: ["A1"] },
      }),
    ).toBe(false);
    expect(
      sceneValid({
        ...with_({ set: [small, square] }),
        sheet: { rows: 1, cols: 1, quarter_colors: { "A1:top": "pink" } },
      }),
    ).toBe(false);
  });

  test("takes a move, a state and the key of the pieces", () => {
    expect(moveValid(lay(...q("A1", "top", "left")))).toBe(true);
    expect(moveValid({ tangram: { lift: { quarter: "A1:top" } } })).toBe(true);
    expect(moveValid({ tangram: { lay: { cells: ["A1"] } } })).toBe(false);
    expect(stateValid({ marks: {}, tangram: [q("A1", "top", "left")] })).toBe(true);
    expect(stateValid({ marks: {}, tangram: [["A1"]] })).toBe(false);
    expect(keyValid(["figure-small"])).toBe(true);
  });
});
