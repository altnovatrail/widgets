// The piece left over and the pieces in one line, by the kind as the registry assembles it: what
// the scene vectors hold case by case, here rule by rule, with the errors of their reading, the
// bound of the reading's search and the schema held to it by Ajv.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { cells, fillTries } from "./index.ts";
import type { Sheet } from "./sheet.ts";
import { shapeLeft } from "./spare.ts";

const errors = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};
const proof = (input: unknown) => proofJson(prove(cells, input, "0")) as { [m: string]: Json };

/** An option that gives the polyomino one shape, its cells written in a line. */
const piece = (id: string, named: string, more = {}) => ({
  id,
  operations: { polyomino: { shapes: [named.split(" ")], ...more } },
});
const left = (sheet: unknown, options: readonly unknown[]) => ({
  sheet,
  operations: {},
  options,
  goal: { shape_left: {} },
});

const line = piece("a", "A1 A2 A3");
const corner = piece("b", "A1 B1 B2");
const domino = piece("c", "A1 A2");

describe("shape_left", () => {
  test("tells the option whose others cover the cells to fill, how many squares those have together and where each lies", () => {
    const four = piece("d", "A1 A2 A3 A4");
    const square = piece("s", "A1 A2 B1 B2");
    const one = proof(left({ rows: 2, cols: 4, holes: ["A4"] }, [line, four, square]));
    expect(one.key).toEqual(["option-s"]);
    expect(one.witness).toEqual({
      options: [
        { option: "a", fits: false, together: 8 },
        // A line of three and a square have the squares, and leave one bare.
        { option: "d", fits: false, together: 7 },
        {
          option: "s",
          fits: true,
          together: 7,
          laid: [
            { figure: "a", cells: ["A1", "A2", "A3"] },
            { figure: "d", cells: ["B1", "B2", "B3", "B4"] },
          ],
        },
      ],
    });
  });

  test("takes a figure turned over where its polyomino turns it over", () => {
    // An L of four and its mirror image cover 2 by 4 only where one of them is turned over.
    const scene = (flip: boolean) =>
      left({ rows: 2, cols: 4 }, [
        piece("a", "A1 A2 A3 B1", { flip }),
        piece("b", "A1 A2 A3 B3", { flip }),
        piece("c", "A1 A2 B1 B2", { flip }),
      ]);
    expect(proof(scene(true)).key).toEqual(["option-c"]);
    expect(errors(scene(false))).toEqual([
      { path: "/options", message: "no option leads to the goal, so the key would be none" },
    ]);
  });

  test("refuses two pieces that may each be left over, by naming both", () => {
    expect(errors(left({ rows: 1, cols: 5 }, [line, domino, piece("d", "A1 B1")]))).toEqual([
      {
        path: "/options",
        message: "the options c, d lead to the goal: the key is one option",
      },
    ]);
  });

  test("gives up at the option whose others are tried in too many places", () => {
    // Ten figures of three to seven cells, in a line and in an L, one of them left over a board of
    // forty-five: every way to begin fits, and only the last figures find that none ends.
    const options = [3, 4, 5, 6, 7].flatMap((n) => [
      piece(`i${n}`, Array.from({ length: n }, (_, i) => `A${i + 1}`).join(" ")),
      piece(
        `l${n}`,
        [...Array.from({ length: n - 1 }, (_, i) => `A${i + 1}`), `B${n - 1}`].join(" "),
      ),
    ]);
    const found = errors(left({ rows: 7, cols: 7, holes: ["A1", "A7", "G1", "G7"] }, options));
    expect(found).toContainEqual({
      path: "/options/4",
      message: `the figures of the other options are tried in more than ${fillTries} places, past what a scene is read in`,
    });
  });

  test("stands beside options alone, and is never met by its own test", () => {
    expect(
      errors({
        sheet: { rows: 1, cols: 5 },
        operations: { polyomino: { shapes: [["A1", "A2"]] } },
        goal: { shape_left: {} },
      }),
    ).toEqual([
      {
        path: "/goal/shape_left",
        message:
          "the goal tells a task's options apart, one against the others, and the scene gives none",
      },
    ]);
    expect(shapeLeft.meets({} as Sheet, { forms: [] }, { marks: {} })).toBe(false);
  });
});

describe("the pieces in one line", () => {
  const flat = { sheet: { rows: 2, cols: 3 }, view: "flat" };
  const set = [
    { id: "a", cells: ["A1", "A2"] },
    { id: "b", cells: ["A1", "B1", "B2"] },
  ];
  const laid = { ...flat, operations: { polyomino: { set, pieces: 1 } } };

  test("are read of a set and of options that each give a shape, and change no proof", () => {
    const scene = { ...laid, sheet: { rows: 1, cols: 2 }, goal: { polyomino_fill: {} } };
    expect(cells.read({ ...scene, pieces_line: true })).toMatchObject({
      ok: true,
      scene: { piecesLine: true },
    });
    expect(proof({ ...scene, pieces_line: true })).toEqual(proof(scene));
    expect(cells.read(scene)).not.toHaveProperty("scene.piecesLine");
    expect(errors({ ...flat, pieces_line: true, operations: {}, options: [line, domino] })).toEqual(
      [],
    );
  });

  test("are refused as anything but true, on the table, and where nothing gives a piece", () => {
    const path = "/pieces_line";
    expect(errors({ ...laid, pieces_line: false })).toEqual([
      { path, message: "true, its one value: the pieces lie in one line" },
    ]);
    const none = {
      path,
      message:
        "pieces in one line, and neither the scene nor each of its options allows a polyomino",
    };
    expect(errors({ ...flat, pieces_line: true, operations: {} })).toEqual([none]);
    const strip = { id: "s", operations: { strip: { from: "A1", arrows: ["right"] } } };
    expect(
      errors({ ...flat, pieces_line: true, operations: {}, options: [line, strip] }),
    ).toContainEqual(none);
    // Options that are no list have an error of their own alone.
    expect(errors({ ...flat, pieces_line: true, operations: {}, options: 1 })).not.toContainEqual(
      none,
    );
  });
});

describe("the schema of the kind", () => {
  const schema = JSON.parse(readFileSync(new URL("./cells.schema.json", import.meta.url), "utf8"));
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(schema);
  const valid = ajv.compile({ $ref: schema.$id });

  test("takes the goal with no parameter, and the line of a scene seen flat alone, true", () => {
    const scene = left({ rows: 2, cols: 4, holes: ["A4"] }, [line, corner, domino]);
    expect(valid(scene)).toBe(true);
    expect(valid({ ...scene, goal: { shape_left: { pieces: 2 } } })).toBe(false);
    expect(valid({ ...scene, view: "flat", pieces_line: true })).toBe(true);
    expect(valid({ ...scene, view: "flat", pieces_line: false })).toBe(false);
    expect(valid({ ...scene, pieces_line: true })).toBe(false);
  });
});
