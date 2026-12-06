// A task's set of figures and the goal of the figures that fill the cells, by the kind as the
// registry assembles it: what the scene vectors hold case by case, here rule by rule, with the
// errors of their reading, the bound of the reading's search and the schema held to it by Ajv.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { cells, fillTries } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { laidOf, type PolyominoOptions } from "./polyomino.ts";
import { registry } from "./registry.ts";
import { polyominoFill } from "./set.ts";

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

const lay = (...named: string[]): Move => ({ polyomino: { lay: { cells: named } } });

const domino = { id: "d", cells: ["A1", "A2"] };
const ell = { id: "l", cells: ["A1", "B1", "B2"] };
const line3 = { id: "t", cells: ["A1", "A2", "A3"] };

const blue = { color: "blue" };

/** A sheet of 2 by 3 whose blue tiles leave a hole of A3 and B3, and a set of three. */
const hole = {
  sheet: { rows: 2, cols: 3, marks: { A1: blue, A2: blue, B1: blue, B2: blue } },
  operations: { polyomino: { set: [domino, ell, { id: "o", cells: ["A1", "A2", "B1", "B2"] }] } },
  goal: { polyomino_fill: {} },
};

describe("the kind", () => {
  test("has the goal of the figures of a set that fill the cells, from the schema 3.11", () => {
    expect(registry.goals).toContain(polyominoFill);
    const [major, minor] = registry.version.split(".").map(Number);
    expect(major).toBe(3);
    expect(minor).toBeGreaterThanOrEqual(11);
  });
});

describe("a set of figures", () => {
  test("lays each figure once, and tries no place of a figure laid", () => {
    const scene = read({
      sheet: { rows: 2, cols: 3 },
      operations: { polyomino: { set: [domino, ell] } },
    });
    const start = cells.start(scene);
    const one = cells.play(scene, start, lay("A1", "B1"), at);
    if (!one.ok) throw new Error(one.reason);
    const again = cells.play(scene, one.state, lay("A3", "B3"), at);
    expect(again).toEqual({ ok: false, reason: "laid" });
    const tried = cells.moves(scene, one.state).map((move) => JSON.stringify(move));
    expect(tried.length).toBeGreaterThan(0);
    // Only the L's places are left, each of three cells.
    for (const move of tried)
      expect(move.split('"').filter((s) => /^[AB]\d$/.test(s))).toHaveLength(3);
    expect(cells.leastMoves?.(scene, one.state)).toBe(tried.length);
  });

  test("reads no state that holds one figure twice", () => {
    const scene = read({
      sheet: { rows: 2, cols: 3 },
      operations: { polyomino: { set: [domino, ell] } },
    });
    const options = scene.operations[0]?.options as PolyominoOptions;
    const twice = {
      marks: {},
      polyomino: [
        ["A1", "B1"],
        ["A3", "B3"],
      ],
    };
    expect(laidOf(scene.sheet, options, twice)).toBeUndefined();
    expect(cells.moves(scene, twice)).toEqual([]);
  });

  test("names two figures of one shape only as the scene lets them turn", () => {
    const turned = [domino, { id: "e", cells: ["A1", "B1"] }];
    expect(
      errors({ sheet: { rows: 2, cols: 2 }, operations: { polyomino: { set: turned } } }),
    ).toEqual([
      {
        path: "/operations/polyomino/set/1/cells",
        message: "the figures d and e are one shape, so a figure laid would not tell which",
      },
    ]);
    expect(
      errors({
        sheet: { rows: 2, cols: 2 },
        operations: { polyomino: { set: turned, turn: false } },
      }),
    ).toEqual([]);
  });

  test("refuses a set beside the shapes, and a figure that is no object", () => {
    expect(
      errors({
        sheet: { rows: 2, cols: 2 },
        operations: { polyomino: { set: [domino, "A1"], cells: 2 } },
      }),
    ).toEqual([
      {
        path: "/operations/polyomino",
        message: "the shapes, a count of cells or a set, one of them",
      },
      { path: "/operations/polyomino/set/1", message: "an object" },
    ]);
  });
});

describe("polyomino_fill", () => {
  test("the figure that fills the hole, its witness the figure on its cells", () => {
    expect(proof(hole)).toEqual({
      key: ["figure-d"],
      asks: "parts",
      witness: { laid: [{ figure: "d", cells: ["A3", "B3"] }] },
    });
  });

  test("is met where the figures laid cover the cells to fill and no other", () => {
    const scene = read(hole);
    const play = (...moves: Move[]) =>
      moves.reduce((state, move) => {
        const p = cells.play(scene, state, move, at);
        if (!p.ok) throw new Error(p.reason);
        return p.state;
      }, cells.start(scene));
    expect(cells.meets(scene, play(lay("A3", "B3")))).toBe(true);
    // Over a tile, or short of the hole, it is not.
    expect(cells.meets(scene, play(lay("A2", "A3")))).toBe(false);
    expect(cells.meets(scene, play(lay("A2", "B2", "B3")))).toBe(false);
    expect(cells.meets(scene, play(lay("A3", "B3"), lay("A1", "B1", "B2")))).toBe(false);
    expect(cells.meets(scene, { marks: {}, polyomino: "A3" })).toBe(false);
  });

  test("counts no more figures than the scene lets lie", () => {
    // A row of five is covered by the line of five alone, or by the lines of two and three.
    const five = { id: "f", cells: ["A1", "A2", "A3", "A4", "A5"] };
    const board = (pieces: number) => ({
      sheet: { rows: 1, cols: 5 },
      operations: { polyomino: { set: [domino, line3, five], pieces } },
      goal: { polyomino_fill: {} },
    });
    expect(proof(board(1)).key).toEqual(["figure-f"]);
    expect(errors(board(2))).toEqual([
      {
        path: "/goal/polyomino_fill",
        message:
          "two choices of the set's figures cover the cells to fill, d and t, then f: the answer is one choice",
      },
    ]);
  });

  test("fills no cell a quarter of which is coloured or cut out", () => {
    const halves = {
      sheet: {
        rows: 1,
        cols: 3,
        quarter_holes: ["A1:top", "A1:left"],
        quarter_colors: { "A2:top": "red" },
      },
      operations: { polyomino: { set: [domino, line3] } },
      goal: { polyomino_fill: {} },
    };
    expect(errors(halves)).toEqual([
      {
        path: "/goal/polyomino_fill",
        message:
          "no choice of the set's figures, each once, covers the cells to fill, so the goal has no answer",
      },
    ]);
  });
  test("names a scene with no polyomino", () => {
    expect(
      errors({ sheet: { rows: 1, cols: 2 }, operations: {}, goal: { polyomino_fill: {} } }),
    ).toEqual([
      {
        path: "/goal/polyomino_fill",
        message: "the scene allows no operation polyomino, so no figure is laid",
      },
    ]);
  });

  test("names only the figures' own errors where their parameters do not read", () => {
    expect(
      errors({
        sheet: { rows: 1, cols: 2 },
        operations: { polyomino: { set: [domino] } },
        goal: { polyomino_fill: {} },
      }),
    ).toEqual([{ path: "/operations/polyomino/set", message: "an array of 2 to 10 items" }]);
  });

  test("gives up on a set whose places pass the tries, as a scene too large to read", () => {
    // Ten figures of three to seven cells, in a line and in an L, 50 cells for a board of 7 by 7:
    // every way to begin fits, and only the last figures find that none ends.
    const set = [3, 4, 5, 6, 7].flatMap((n) => [
      { id: `i${n}`, cells: Array.from({ length: n }, (_, i) => `A${i + 1}`) },
      {
        id: `l${n}`,
        cells: [...Array.from({ length: n - 1 }, (_, i) => `A${i + 1}`), `B${n - 1}`],
      },
    ]);
    expect(
      errors({
        sheet: { rows: 7, cols: 7 },
        operations: { polyomino: { set, pieces: 10 } },
        goal: { polyomino_fill: {} },
      }),
    ).toEqual([
      {
        path: "/goal/polyomino_fill",
        message: `the figures of the set are tried in more than ${fillTries} places, past what a scene is read in`,
      },
    ]);
  });
});

describe("the schema of the kind", () => {
  const schema = JSON.parse(readFileSync(new URL("./cells.schema.json", import.meta.url), "utf8"));
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(schema);
  const sceneValid = ajv.compile({ $ref: schema.$id });
  const keyValid = ajv.compile({ $ref: `${schema.$id}#/$defs/key` });
  const with_ = (polyomino: unknown, goal: unknown = { polyomino_fill: {} }) => ({
    ...hole,
    operations: { polyomino },
    goal,
  });

  test("takes a set and the goal, and refuses a figure with no ID, a bad ID or a member more", () => {
    expect(sceneValid(hole)).toBe(true);
    expect(sceneValid(with_({ set: [domino, ell], turn: false, flip: false, pieces: 2 }))).toBe(
      true,
    );
    expect(sceneValid(with_({ set: [domino] }))).toBe(false);
    expect(sceneValid(with_({ set: [domino, ell], cells: 3 }))).toBe(false);
    expect(sceneValid(with_({ turn: false }))).toBe(false);
    expect(sceneValid(with_({ set: [domino, { cells: ell.cells }] }))).toBe(false);
    expect(sceneValid(with_({ set: [domino, { ...ell, id: "L" }] }))).toBe(false);
    expect(sceneValid(with_({ set: [domino, { ...ell, color: "red" }] }))).toBe(false);
    expect(sceneValid(with_({ set: [domino, ell] }, { polyomino_fill: { pieces: 2 } }))).toBe(
      false,
    );
  });

  test("takes the parts of the figures as a key", () => {
    expect(keyValid(["figure-c", "figure-e"])).toBe(true);
    expect(keyValid(["figure-C"])).toBe(false);
    expect(keyValid(["figure-c", "figure-c"])).toBe(false);
  });
});
