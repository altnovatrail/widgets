// The goal of a count of things by where they lie, and the sides of one who faces us, by the kind as
// the registry assembles it: what the scene vectors hold case by case, here rule by rule, with the
// errors of their reading and the schema held to it by Ajv.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { cells } from "./index.ts";
import type { Scene } from "./kind.ts";
import { registry } from "./registry.ts";

function read(input: unknown): Scene {
  const r = cells.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
}

const errors = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};

const proof = (input: unknown) => proofJson(prove(cells, input, "0"));

/** A sheet of 3 by 3, cat to duck in reading order, but an empty B3 and a hole C1. */
const grid = {
  rows: 3,
  cols: 3,
  holes: ["C1"],
  things: Object.fromEntries(
    ["cat", "bear", "mouse", "dog", "owl", "pig", "duck"].map((id) => [id, { picture: id }]),
  ),
  holds: { A1: "cat", A2: "bear", A3: "mouse", B1: "dog", B2: "owl", C2: "pig", C3: "duck" },
};

/** Four children in a row, Eva on A2 facing us. */
const children = {
  rows: 1,
  cols: 4,
  things: {
    ivo: { picture: "boy", name: "Ivo" },
    eva: { picture: "girl", name: "Eva", faces: "us" },
    ada: { picture: "girl", name: "Ada" },
    tom: { picture: "boy", name: "Tom" },
  },
  holds: { A1: "ivo", A2: "eva", A3: "ada", A4: "tom" },
};

const counting = (sheet: unknown, goal: unknown, operations: unknown = { choose: {} }) => ({
  sheet,
  operations,
  goal: { thing_count: goal },
});

const counted = (sheet: unknown, goal: unknown) => {
  const p = proof(counting(sheet, goal)) as unknown as {
    key: number;
    witness: { counted: string[] };
  };
  return [p.key, p.witness.counted];
};

describe("the kind", () => {
  test("has the goal of a count of things in its registry, at the schema 3.7", () => {
    expect(registry.goals.map((goal) => goal.name)).toContain("thing_count");
    expect(registry.version).toBe("3.7");
  });
});

describe("a picture that faces us", () => {
  test("is read with its look, and a goal's steps from it take its own left and right", () => {
    const scene = read({ sheet: children, operations: {} });
    expect(scene.sheet.things?.get("eva")).toEqual({ picture: "girl", name: "Eva", faces: "us" });
    expect(scene.sheet.things?.get("ivo")).toEqual({ picture: "boy", name: "Ivo" });
    const at = (go: string[]) =>
      proof({ sheet: children, operations: {}, goal: { thing_at: { from: "eva", go } } });
    expect(at(["right"])).toMatchObject({ key: ["thing-ivo"], witness: { at: "A1" } });
    expect(at(["left", "left"])).toMatchObject({ key: ["thing-tom"], witness: { at: "A4" } });
    const ivo = proof({
      sheet: children,
      operations: {},
      goal: { thing_at: { from: "ivo", go: ["right"] } },
    });
    expect(ivo).toMatchObject({ key: ["thing-eva"] });
  });

  test("is a picture alone, and faces us alone", () => {
    expect(
      errors({
        sheet: {
          rows: 1,
          cols: 3,
          things: {
            a: { letter: "A", faces: "us" },
            b: { picture: "boy", faces: "away" },
            c: { picture: "boy", faces: "us", hat: 1 },
          },
          holds: { A1: "a", A2: "b", A3: "c" },
        },
        operations: {},
      }),
    ).toEqual([
      { path: "/sheet/things/a", message: "a picture, the one look that faces us" },
      { path: "/sheet/things/b/faces", message: '"us"' },
      { path: "/sheet/things/c/hat", message: "no member of this name is allowed here" },
    ]);
  });
});

describe("the goal of a count of things", () => {
  test("counts the things between two in a row or a column, empty cells and holes not", () => {
    expect(counted(grid, { between: ["cat", "mouse"] })).toEqual([1, ["A2"]]);
    expect(counted(grid, { between: ["duck", "mouse"] })).toEqual([0, []]);
    const column = {
      rows: 5,
      cols: 1,
      holes: ["B1"],
      things: { a: { letter: "A" }, b: { letter: "B" }, c: { letter: "C" } },
      holds: { A1: "a", C1: "b", E1: "c" },
    };
    expect(counted(column, { between: ["c", "a"] })).toEqual([1, ["C1"]]);
  });

  test("counts the things on a side of a thing to the sheet's edge, its own side where it faces us", () => {
    expect(counted(grid, { of: "owl", side: "up" })).toEqual([1, ["A2"]]);
    expect(counted(grid, { of: "owl", side: "right" })).toEqual([0, []]);
    expect(counted(grid, { of: "mouse", side: "left" })).toEqual([2, ["A2", "A1"]]);
    expect(counted(grid, { of: "cat", side: "down" })).toEqual([1, ["B1"]]);
    expect(counted(children, { of: "eva", side: "left" })).toEqual([2, ["A3", "A4"]]);
    expect(counted(children, { of: "eva", side: "up" })).toEqual([0, []]);
  });

  test("counts a thing's place from an end of its row or its column, the thing too", () => {
    expect(counted(grid, { place: "pig", end: "left" })).toEqual([1, ["C2"]]);
    expect(counted(grid, { place: "pig", end: "right" })).toEqual([2, ["C3", "C2"]]);
    expect(counted(grid, { place: "pig", end: "top" })).toEqual([3, ["A2", "B2", "C2"]]);
    expect(counted(grid, { place: "mouse", end: "bottom" })).toEqual([2, ["C3", "A3"]]);
    // As we look, whichever way the thing faces.
    expect(counted(children, { place: "eva", end: "left" })).toEqual([2, ["A1", "A2"]]);
  });

  test("is met where the cell chosen holds a thing counted, its key read on a sheet to look at", () => {
    const between = read(counting(grid, { between: ["cat", "mouse"] }));
    expect(cells.meets(between, { marks: {}, chosen: "A2" })).toBe(true);
    expect(cells.meets(between, { marks: {}, chosen: "A1" })).toBe(false);
    const left = read(counting(grid, { of: "mouse", side: "left" }));
    expect(cells.meets(left, { marks: {}, chosen: "A1" })).toBe(true);
    expect(cells.meets(left, { marks: {}, chosen: "A3" })).toBe(false);
    expect(cells.meets(left, { marks: {}, chosen: null })).toBe(false);
    const look = counting(grid, { place: "duck", end: "left" }, {});
    expect(proof(look)).toEqual({ key: 2, asks: "value", witness: { counted: ["C2", "C3"] } });
  });

  test("names a goal of no form or of two, and one with a member more", () => {
    const message = "one of between, of and side, place and end";
    expect(errors(counting(grid, {}))).toEqual([{ path: "/goal/thing_count", message }]);
    expect(errors(counting(grid, 3))).toEqual([{ path: "/goal/thing_count", message }]);
    expect(errors(counting(grid, { between: ["cat", "dog"], place: "cat" }))).toEqual([
      { path: "/goal/thing_count", message },
    ]);
    expect(errors(counting(grid, { place: "cat", end: "left", side: "up" }))).toEqual([
      { path: "/goal/thing_count/side", message: "no member of this name is allowed here" },
    ]);
  });

  test("names two things in no one line or in one cell, and a thing that lies in no cell or two", () => {
    const message = "two things in one row or one column, each in a cell of its own";
    expect(errors(counting(grid, { between: ["cat", "owl"] }))).toEqual([
      { path: "/goal/thing_count/between", message },
    ]);
    const twice = { ...grid, holds: { ...grid.holds, B3: "cat" } };
    expect(errors(counting(twice, { between: ["owl", "cat"] }))).toEqual([
      {
        path: "/goal/thing_count/between/1",
        message: "a thing that one cell holds, so that where it lies is told",
      },
    ]);
    expect(errors(counting(grid, { between: ["cat"] }))).toEqual([
      { path: "/goal/thing_count/between", message: "an array of exactly 2 items" },
    ]);
    expect(errors(counting(grid, { of: "fox", side: "north" }))).toEqual([
      { path: "/goal/thing_count/of", message: "the ID of a thing of the sheet's things" },
      { path: "/goal/thing_count/side", message: "one of up, left, right, down" },
    ]);
    expect(errors(counting(grid, { place: "cat", end: "middle" }))).toEqual([
      { path: "/goal/thing_count/end", message: "one of left, right, top, bottom" },
    ]);
  });
});

describe("the schema of the kind", () => {
  const schema = JSON.parse(readFileSync(new URL("./cells.schema.json", import.meta.url), "utf8"));
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(schema);
  const sceneValid = ajv.compile({ $ref: schema.$id });

  test("takes the goal in each of its forms and refuses one of none, of two or with more", () => {
    for (const goal of [
      { between: ["cat", "dog"] },
      { of: "owl", side: "left" },
      { place: "pig", end: "bottom" },
    ]) {
      expect(sceneValid(counting(grid, goal)), JSON.stringify(goal)).toBe(true);
    }
    for (const goal of [
      {},
      { between: ["cat"] },
      { between: ["cat", "cat"] },
      { of: "owl" },
      { of: "owl", side: "north" },
      { place: "pig", end: "left", side: "up" },
      { between: ["cat", "dog"], place: "pig", end: "left" },
    ]) {
      expect(sceneValid(counting(grid, goal)), JSON.stringify(goal)).toBe(false);
    }
  });

  test("takes a picture that faces us and refuses another look or another way of facing", () => {
    const one = (thing: unknown) => ({
      sheet: { rows: 1, cols: 1, things: { a: thing }, holds: { A1: "a" } },
      operations: {},
    });
    expect(sceneValid(one({ picture: "girl", name: "Lena", faces: "us" }))).toBe(true);
    expect(sceneValid(one({ letter: "A", faces: "us" }))).toBe(false);
    expect(sceneValid(one({ card: 3, faces: "us" }))).toBe(false);
    expect(sceneValid(one({ picture: "girl", faces: "away" }))).toBe(false);
    expect(sceneValid(one({ picture: "girl", faces: "us", hat: 1 }))).toBe(false);
  });
});
