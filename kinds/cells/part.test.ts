// The goals of one part — the largest part and the parts beside a part a thing lies in —, by the
// kind as the registry assembles it: what the scene vectors hold case by case, here rule by rule,
// with the errors of their reading and the schema held to it by Ajv.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { partsOf } from "./cut.ts";
import { cells } from "./index.ts";
import { partsBesideCount } from "./part.ts";
import { registry } from "./registry.ts";
import { readSheet } from "./sheet.ts";

const errors = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};

const key = (input: unknown) => (proofJson(prove(cells, input, "0")) as { key?: unknown }).key;

/**
 * A sheet of 3 by 3 in four parts by its walls, a hole on C3: A1–A2, with the letter P; A3 and B3;
 * B1–B2; C1–C2, which meets P's part at no side.
 */
const sheet = {
  rows: 3,
  cols: 3,
  holes: ["C3"],
  walls: [
    ["A2", "A3"],
    ["A1", "B1"],
    ["A2", "B2"],
    ["B2", "B3"],
    ["B1", "C1"],
    ["B2", "C2"],
  ],
  things: { p: { letter: "P" }, q: { letter: "Q" } },
  holds: { A1: "p", C1: "q" },
};

const cutError = (goal: string) => ({
  path: `/goal/${goal}`,
  message:
    "the scene allows the operation cut: the goal reads the parts the sheet's walls and holes make, which no move changes",
});

const look = (goal: unknown, operations: unknown = {}) => ({ sheet, operations, goal });

describe("the kind", () => {
  test("has the goals of one part, at the schema 3.10", () => {
    expect(registry.goals.map((goal) => goal.name)).toEqual(
      expect.arrayContaining(["largest_part", "parts_beside"]),
    );
    expect(registry.version).toBe("3.10");
  });
});

describe("largest_part", () => {
  test("is the cells of the largest part of a sheet only to look at, a hole no cell of one", () => {
    expect(key(look({ largest_part: {} }))).toBe(2);
    expect(
      key({
        sheet: { rows: 2, cols: 3, holes: ["A1"] },
        operations: {},
        goal: { largest_part: {} },
      }),
    ).toBe(5);
  });

  test("is the same in every state beside paint, which parts nothing", () => {
    const scene = { sheet, operations: { paint: { color: "red" } }, goal: { largest_part: {} } };
    expect(key(scene)).toBe(2);
    const r = cells.read(scene);
    if (!r.ok) throw new Error("no scene");
    expect(cells.meets(r.scene, { marks: { A1: { color: "red" } } })).toBe(true);
  });

  test("refuses a scene that cuts", () => {
    expect(errors({ sheet, operations: { cut: {} }, goal: { largest_part: {} } })).toEqual([
      cutError("largest_part"),
    ]);
  });

  test("takes no parameter", () => {
    expect(errors(look({ largest_part: { of: "p" } }))).toEqual([
      { path: "/goal/largest_part/of", message: "no member of this name is allowed here" },
    ]);
  });
});

describe("parts_beside", () => {
  test("counts the other parts across a side of the thing's part, each once, not one at a corner", () => {
    expect(key(look({ parts_beside: { thing: "p" } }))).toBe(2);
    // C1–C2 touches B1–B2 above it alone; A3–B3 meets it at a corner.
    expect(key(look({ parts_beside: { thing: "q" } }))).toBe(1);
  });

  test("counts nothing beside a part that is the whole sheet", () => {
    const one = { rows: 2, cols: 2, things: { p: { letter: "P" } }, holds: { B2: "p" } };
    expect(key({ sheet: one, operations: {}, goal: { parts_beside: { thing: "p" } } })).toBe(0);
  });

  test("counts across walls from either part", () => {
    const one = { rows: 2, cols: 2, things: { p: { letter: "P" } }, holds: { A1: "p" } };
    const found = readSheet(
      {
        ...one,
        walls: [
          ["A1", "A2"],
          ["A1", "B1"],
          ["B1", "B2"],
        ],
      },
      "/sheet",
      [],
    );
    if (found === undefined) throw new Error("no sheet");
    const parts = partsOf(found, new Set());
    expect(partsBesideCount(found, parts, 0)).toBe(2);
    expect(partsBesideCount(found, parts, 3)).toBe(2);
  });

  test("refuses a scene that cuts", () => {
    expect(errors(look({ parts_beside: { thing: "p" } }, { cut: { along: "line" } }))).toEqual([
      cutError("parts_beside"),
    ]);
  });

  test("names a thing the sheet lacks, one on two cells, and a goal with no thing", () => {
    expect(errors(look({ parts_beside: { thing: "r" } }))).toEqual([
      { path: "/goal/parts_beside/thing", message: "the ID of a thing of the sheet's things" },
    ]);
    const twice = { ...sheet, holds: { A1: "p", B2: "p" } };
    expect(
      errors({ sheet: twice, operations: {}, goal: { parts_beside: { thing: "p" } } }),
    ).toEqual([
      {
        path: "/goal/parts_beside/thing",
        message: "a thing that one cell holds, so that where it lies is told",
      },
    ]);
    expect(errors(look({ parts_beside: {} }))).not.toEqual([]);
  });
});

describe("the schema of the kind", () => {
  const schema = JSON.parse(readFileSync(new URL("./cells.schema.json", import.meta.url), "utf8"));
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(schema);
  const sceneValid = ajv.compile({ $ref: schema.$id });

  test("takes the goals of one part and refuses a member more or a thing missing", () => {
    expect(sceneValid(look({ largest_part: {} }))).toBe(true);
    expect(sceneValid(look({ parts_beside: { thing: "p" } }))).toBe(true);
    expect(sceneValid(look({ largest_part: { of: "p" } }))).toBe(false);
    expect(sceneValid(look({ parts_beside: {} }))).toBe(false);
    expect(sceneValid(look({ parts_beside: { thing: "p", side: "left" } }))).toBe(false);
    expect(sceneValid(look({ parts_beside: { thing: "Not An ID" } }))).toBe(false);
  });
});
