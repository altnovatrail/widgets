// The quarters of a sheet's cells — their colours and those cut out — and the goal of the colour that
// covers more, by the kind as the registry assembles it: the reading of the sheet's quarters, a
// colour's share in quarters, the key with its witness, and the schema held to the reading by Ajv.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { cells } from "./index.ts";
import { isQuarterHole, quarterColor } from "./quarter.ts";
import { readSheet } from "./sheet.ts";

const errors = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};

const proof = (input: unknown) => proofJson(prove(cells, input, "0")) as { [m: string]: Json };

/** A card of 1 by 2: A1 green, A2 halved by its diagonal, yellow above and red below. */
const card = {
  rows: 1,
  cols: 2,
  marks: { A1: { color: "green" } },
  quarter_colors: {
    "A2:top": "yellow",
    "A2:right": "yellow",
    "A2:bottom": "red",
    "A2:left": "red",
  },
};

const compare = (colors: unknown, sheet: unknown = card, operations: unknown = {}) => ({
  sheet,
  operations,
  goal: { color_more: { colors } },
});

describe("the quarters of a sheet", () => {
  test("carry their own colour or their cell's, and none where they are cut out", () => {
    const sheet = readSheet(
      { rows: 1, cols: 3, holes: ["A3"], marks: card.marks, quarter_holes: ["A2:top"] },
      "/sheet",
      [],
    );
    if (sheet === undefined) throw new Error("no sheet");
    expect(quarterColor(sheet, 0)).toBe("green");
    expect(quarterColor(sheet, 4)).toBeUndefined();
    expect(isQuarterHole(sheet, 4)).toBe(true);
    expect(isQuarterHole(sheet, 5)).toBe(false);
    expect(isQuarterHole(sheet, 9)).toBe(true);
    const plain = readSheet({ rows: 1, cols: 1 }, "/sheet", []);
    expect(plain?.quarterColors).toBeUndefined();
    expect(plain?.quarterHoles).toBeUndefined();
  });

  test("refuse quarters that are no list or map", () => {
    const found: { path: string; message: string }[] = [];
    readSheet({ rows: 1, cols: 1, quarter_holes: "A1:top", quarter_colors: [] }, "/sheet", found);
    expect(found.map((e) => e.path)).toEqual(["/sheet/quarter_holes", "/sheet/quarter_colors"]);
    expect(errors(compare(["green", "red"], { ...card, quarter_holes: [7] }))).toEqual([
      { path: "/sheet/quarter_holes/0", message: "a quarter's name, as B3:top" },
    ]);
  });
});

describe("the colour that covers more", () => {
  test("counts a cell of a colour four quarters and a quarter one", () => {
    expect(proof(compare(["green", "yellow"]))).toEqual({
      key: ["color-green"],
      asks: "parts",
      witness: { quarters: { green: 4, yellow: 2 } },
    });
    expect(proof(compare(["red", "yellow"])).key).toEqual(["color-same"]);
    expect(proof(compare(["red", "green"])).key).toEqual(["color-green"]);
  });

  test("is met by every state, the sheet only to look at", () => {
    const r = cells.read(compare(["green", "yellow"]));
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    expect(cells.meets(r.scene, cells.start(r.scene))).toBe(true);
  });

  test("refuses one colour twice, a colour of no list, and a goal with no colours", () => {
    expect(errors(compare(["green", "green"]))).toEqual([
      { path: "/goal/color_more/colors", message: "two colours, not one twice" },
    ]);
    expect(errors(compare(["green", "pink"]))).toEqual([
      { path: "/goal/color_more/colors/1", message: "one of red, blue, green, yellow" },
    ]);
    expect(errors(compare(["pink", "orange"])).map((e) => e.path)).toEqual([
      "/goal/color_more/colors/0",
      "/goal/color_more/colors/1",
    ]);
    expect(errors(compare(["green"]))).toEqual([
      { path: "/goal/color_more/colors", message: "an array of exactly 2 items" },
    ]);
    expect(errors({ sheet: card, operations: {}, goal: { color_more: {} } })).not.toEqual([]);
  });
});

describe("the schema of the kind", () => {
  const schema = JSON.parse(readFileSync(new URL("./cells.schema.json", import.meta.url), "utf8"));
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(schema);
  const sceneValid = ajv.compile({ $ref: schema.$id });
  const keyValid = ajv.compile({ $ref: `${schema.$id}#/$defs/key` });

  test("takes the sheet's quarters and the goal, and refuses what it can say", () => {
    expect(sceneValid(compare(["green", "yellow"]))).toBe(true);
    expect(sceneValid(compare(["green", "green"]))).toBe(false);
    expect(sceneValid(compare(["green"]))).toBe(false);
    expect(sceneValid(compare(["green", "pink"]))).toBe(false);
    expect(sceneValid(compare(["green", "red"], { ...card, quarter_holes: ["A2:middle"] }))).toBe(
      false,
    );
    expect(
      sceneValid(compare(["green", "red"], { ...card, quarter_colors: { "A2:top": "pink" } })),
    ).toBe(false);
    expect(
      sceneValid({
        ...compare(["green", "red"]),
        goal: { color_more: { colors: ["red", "green"], of: 1 } },
      }),
    ).toBe(false);
  });

  test("takes the part of a colour or of the same as a key", () => {
    expect(keyValid(["color-green"])).toBe(true);
    expect(keyValid(["color-same"])).toBe(true);
    expect(keyValid(["color-pink"])).toBe(false);
  });
});
