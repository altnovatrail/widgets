// Parts of one shape and the figure not like the others, by the kind as the registry assembles it:
// what the scene vectors hold case by case, here rule by rule — the sides a cut gives before the
// first move, why parts are not alike, the ways read off the scene and their tries, the options told
// together — with the errors of their reading and the schema held to it by Ajv.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { type Alike, alikeTries, alikeWays, partsAlike } from "./alike.ts";
import { cells } from "./index.ts";
import { registry } from "./registry.ts";
import { readSheet, type Sheet } from "./sheet.ts";

const at = { version: 0, seed: "0" };

const errors = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};

const proof = (input: unknown) =>
  proofJson(prove(cells, input, "0")) as { key?: unknown; witness?: unknown };

const sheetOf = (value: unknown): Sheet => {
  const found = readSheet(value, "/sheet", []);
  if (found === undefined) throw new Error("no sheet");
  return found;
};

const alike = (parts: number, more: Partial<Alike> = {}): Alike => ({
  parts,
  turn: true,
  flip: true,
  things: false,
  cuts: false,
  given: new Set(),
  ...more,
});

/** A scene of options, each a cut of 3 by 4 by the sides it gives. */
const options = (cuts: Readonly<Record<string, readonly string[]>>, goal: unknown) => ({
  sheet: { rows: 3, cols: 4 },
  operations: {},
  options: Object.entries(cuts).map(([id, sides]) => ({ id, operations: { cut: { sides } } })),
  goal,
});

describe("the kind", () => {
  test("has the goals of parts alike and of the odd figure", () => {
    expect(registry.goals.map((goal) => goal.name)).toEqual(
      expect.arrayContaining(["parts_alike", "parts_alike_ways", "parts_alike_cells", "odd_shape"]),
    );
  });
});

describe("the sides a cut gives", () => {
  test("are cut at the start, in the state's order, and a cut goes on from them", () => {
    const scene = { sheet: { rows: 2, cols: 3 }, operations: { cut: { sides: ["h1:2", "v1:A"] } } };
    const r = cells.read(scene);
    if (!r.ok) throw new Error("no scene");
    const start = cells.start(r.scene);
    expect(start.cut).toEqual(["v1:A", "h1:2"]);
    expect(cells.play(r.scene, start, { cut: { side: "v1:A" } }, at)).toEqual({
      ok: false,
      reason: "cut",
    });
    expect(cells.play(r.scene, start, { cut: { side: "v2:B" } }, at)).toEqual({
      ok: true,
      state: { marks: {}, cut: ["v1:A", "v2:B", "h1:2"] },
    });
  });

  test("leave a count of ways by cells where none is given", () => {
    const scene = { sheet: { rows: 2, cols: 3 }, operations: { cut: {} } };
    expect(proof({ ...scene, goal: { cut_ways: { parts: 2 } } }).key).toBe(3);
  });

  test("names a list that is none, and refuses a side on a wall", () => {
    const sheet = { rows: 2, cols: 2, walls: [["A1", "A2"]] };
    expect(errors({ sheet, operations: { cut: { sides: [] } } })).toEqual([
      { path: "/operations/cut/sides", message: "an array of at least 1 items" },
    ]);
    expect(errors({ sheet, operations: { cut: { sides: ["v1:A"] } } })).toEqual([
      {
        path: "/operations/cut/sides/0",
        message: "a side beside a hole or on a wall, which no cut parts",
      },
    ]);
  });
});

describe("parts_alike", () => {
  test("tells each option why its parts are not alike, in turn", () => {
    const found = proof(
      options(
        {
          // One part; the top row apart with a cut inside the rest; four and eight; an L of six and a
          // block of six; two blocks of six.
          one: ["v1:A"],
          inside: ["v1:B", "h1:1", "h1:2", "h1:3", "h1:4"],
          cells: ["h1:1", "h1:2", "h1:3", "h1:4"],
          shape: ["v1:B", "v1:C", "h1:2", "h1:3", "h1:4"],
          fits: ["v2:A", "v2:B", "v2:C"],
        },
        { parts_alike: { parts: 2 } },
      ),
    );
    expect(found.key).toEqual(["option-fits"]);
    expect(
      (found.witness as { options: { option: string; unlike?: string }[] }).options.map(
        (o) => o.unlike ?? "fits",
      ),
    ).toEqual(["count", "inside", "cells", "shape", "fits"]);
  });

  test("tells a figure turned over apart only where the goal allows no turning over", () => {
    // An L of four cells down the left of 3 by 4 and its mirror image down the right, cut apart.
    const mirrored = {
      sheet: { rows: 3, cols: 4, holes: ["A2", "A3", "B2", "B3"] },
      operations: { cut: { sides: ["v2:C"] } },
    };
    const meets = (flip: boolean) => {
      const r = cells.read({ ...mirrored, goal: { parts_alike: { parts: 2, flip } } });
      if (!r.ok) throw new Error("no scene");
      return cells.meets(r.scene, cells.start(r.scene));
    };
    expect(meets(true)).toBe(true);
    expect(meets(false)).toBe(false);
  });

  test("reads the parts of a sheet that cuts nothing by its walls", () => {
    const sheet = {
      rows: 2,
      cols: 2,
      walls: [
        ["A1", "A2"],
        ["B1", "B2"],
      ],
    };
    const r = cells.read({ sheet, operations: {}, goal: { parts_alike: { parts: 2 } } });
    if (!r.ok) throw new Error("no scene");
    expect(cells.meets(r.scene, cells.start(r.scene))).toBe(true);
  });

  test("meets no state whose cuts the rules never make", () => {
    const r = cells.read({
      sheet: { rows: 2, cols: 2 },
      operations: { cut: {} },
      goal: { parts_alike: { parts: 2 } },
    });
    if (!r.ok) throw new Error("no scene");
    expect(cells.meets(r.scene, { marks: {}, cut: ["v9:A"] })).toBe(false);
  });

  test("names a member it does not have and a count of parts missing", () => {
    expect(
      errors({ sheet: { rows: 2, cols: 2 }, operations: {}, goal: { parts_alike: { side: 2 } } }),
    ).toEqual([
      { path: "/goal/parts_alike", message: 'the member "parts" is missing' },
      { path: "/goal/parts_alike/side", message: "no member of this name is allowed here" },
    ]);
  });
});

describe("the ways", () => {
  test("of a bare 4 by 4 into two and into four, each once", () => {
    const sheet = sheetOf({ rows: 4, cols: 4 });
    expect(alikeWays(sheet, alike(2)).ways).toHaveLength(22);
    expect(alikeWays(sheet, alike(4)).ways).toHaveLength(15);
  });

  test("of the course's sheets take tens of tries, and stop at the first where asked", () => {
    const zigzag = sheetOf({ rows: 4, cols: 4, holes: ["A3", "A4", "B1", "C4", "D1", "D2"] });
    const found = alikeWays(zigzag, alike(2, { flip: false }));
    expect(found.ways).toHaveLength(2);
    expect(found.tries).toBeLessThan(100);
    const paper = sheetOf({ rows: 4, cols: 4, holes: ["C3", "C4", "D3", "D4"] });
    expect(alikeWays(paper, alike(3), true).ways).toHaveLength(1);
  });

  test("share the things where asked", () => {
    const sheet = sheetOf({
      rows: 2,
      cols: 2,
      things: { berry: { picture: "strawberry" } },
      holds: { A1: "berry", A2: "berry" },
    });
    expect(alikeWays(sheet, alike(2)).ways).toHaveLength(2);
    expect(alikeWays(sheet, alike(2, { things: true })).ways).toHaveLength(1);
  });

  test("stop past the tries, the key of none", () => {
    const found = alikeWays(sheetOf({ rows: 5, cols: 6 }), alike(2));
    expect(found.past).toBe(true);
    expect(found.tries).toBe(alikeTries + 1);
  });

  test("count 0 where no way is, and the cells of a part refuse it", () => {
    const sheet = { rows: 2, cols: 3, holes: ["B1", "B3"] };
    expect(proof({ sheet, operations: {}, goal: { parts_alike_ways: { parts: 2 } } }).key).toBe(0);
    expect(errors({ sheet, operations: {}, goal: { parts_alike_cells: { parts: 2 } } })).toEqual([
      {
        path: "/goal/parts_alike_cells",
        message: "no way parts the cells into 2 parts of one shape, so the goal has no answer",
      },
    ]);
  });

  test("leave out a way that a side cut before the first move lies inside", () => {
    const scene = (operations: unknown) => ({
      sheet: { rows: 2, cols: 2 },
      operations,
      goal: { parts_alike_ways: { parts: 2 } },
    });
    expect(proof(scene({ cut: {} })).key).toBe(2);
    const found = proof(scene({ cut: { sides: ["v1:A"] } }));
    expect(found.key).toBe(1);
    expect(found.witness).toEqual({ ways: [["v1:A", "v1:B"]] });
  });

  test("are met by a state the learner cuts into one of them", () => {
    const r = cells.read({
      sheet: { rows: 2, cols: 2 },
      operations: { cut: {} },
      goal: { parts_alike_ways: { parts: 2 } },
    });
    if (!r.ok) throw new Error("no scene");
    expect(cells.meets(r.scene, { marks: {}, cut: ["v1:A", "v1:B"] })).toBe(true);
    expect(cells.meets(r.scene, { marks: {}, cut: ["v1:A"] })).toBe(false);
  });
});

describe("odd_shape", () => {
  const shape = (cs: string) => ({ polyomino: { shapes: [cs.split(" ")], flip: false } });

  test("tells how many others share each figure's shape", () => {
    const found = proof({
      sheet: { rows: 3, cols: 3 },
      operations: {},
      options: [
        { id: "a", operations: shape("A1 A2 A3 B2") },
        { id: "b", operations: shape("A2 B1 B2 C2") },
        { id: "c", operations: shape("A1 A2 B2 B3") },
      ],
      goal: { odd_shape: {} },
    });
    expect(found.key).toEqual(["option-c"]);
    expect(found.witness).toEqual({
      options: [
        { option: "a", fits: false, alike: 1 },
        { option: "b", fits: false, alike: 1 },
        { option: "c", fits: true, alike: 0 },
      ],
    });
  });

  test("takes a figure turned over as another where its polyomino turns it over", () => {
    const both = (flip: boolean) =>
      proof({
        sheet: { rows: 3, cols: 3 },
        operations: {},
        options: [
          { id: "a", operations: { polyomino: { shapes: [["A1", "A2", "B2", "B3"]], flip } } },
          { id: "b", operations: { polyomino: { shapes: [["A2", "A3", "B1", "B2"]], flip } } },
          { id: "c", operations: { polyomino: { shapes: [["A1", "A2", "A3", "B2"]], flip } } },
        ],
        goal: { odd_shape: {} },
      });
    expect(both(true).key).toEqual(["option-c"]);
    expect(both(false)).toMatchObject({ undecided: "invalid" });
  });

  test("takes one shape given in two ways, and no odd one of two options", () => {
    const scene = (more: readonly unknown[]) => ({
      sheet: { rows: 3, cols: 3 },
      operations: {},
      options: [
        {
          id: "a",
          operations: {
            polyomino: {
              shapes: [
                ["A1", "A2"],
                ["A1", "B1"],
              ],
            },
          },
        },
        { id: "b", operations: { polyomino: { shapes: [["A1", "A2", "A3"]] } } },
        ...more,
      ],
      goal: { odd_shape: {} },
    });
    expect(errors(scene([]))).toEqual([
      { path: "/options", message: "no option leads to the goal, so the key would be none" },
    ]);
    const more = { id: "c", operations: { polyomino: { shapes: [["A1", "B1", "C1"]] } } };
    expect(proof(scene([more])).key).toEqual(["option-a"]);
  });

  test("is never met by the goal's own test, which the kind reads beside options alone", () => {
    expect(partsAlike.fits).toBeDefined();
    const odd = registry.goals.find((goal) => goal.name === "odd_shape");
    expect(odd?.meets(sheetOf({ rows: 1, cols: 1 }), {}, { marks: {} })).toBe(false);
  });
});

describe("the schema of the kind", () => {
  const schema = JSON.parse(readFileSync(new URL("./cells.schema.json", import.meta.url), "utf8"));
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(schema);
  const sceneValid = ajv.compile({ $ref: schema.$id });
  const sheet = { rows: 2, cols: 4 };

  test("takes the goals of parts alike and the given sides, and refuses what the reading refuses", () => {
    const goals = ["parts_alike", "parts_alike_ways", "parts_alike_cells"];
    for (const goal of goals) {
      const scene = { sheet, operations: {}, goal: { [goal]: { parts: 2, flip: false } } };
      expect(sceneValid(scene)).toBe(true);
      expect(errors(scene)).toEqual([]);
      const wrong = { sheet, operations: {}, goal: { [goal]: { parts: 1, things: "yes" } } };
      expect(sceneValid(wrong)).toBe(false);
      expect(errors(wrong)).not.toEqual([]);
    }
    expect(
      sceneValid(options({ a: ["v1:A"], b: ["v2:A", "v2:B"] }, { parts_alike: { parts: 2 } })),
    ).toBe(true);
    expect(sceneValid({ sheet, operations: { cut: { sides: [] } } })).toBe(false);
    expect(sceneValid({ sheet, operations: { cut: { sides: ["v1:A", "v1:A"] } } })).toBe(false);
  });

  test("takes the odd figure and refuses a parameter", () => {
    const scene = (goal: unknown) => ({
      sheet: { rows: 3, cols: 3 },
      operations: {},
      options: [
        { id: "a", operations: { polyomino: { shapes: [["A1", "A2"]] } } },
        { id: "b", operations: { polyomino: { shapes: [["A1", "A2", "A3"]] } } },
      ],
      goal,
    });
    expect(sceneValid(scene({ odd_shape: {} }))).toBe(true);
    expect(sceneValid(scene({ odd_shape: { flip: false } }))).toBe(false);
  });
});
