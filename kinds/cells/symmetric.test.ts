// The goals of symmetry over paint, by the kind as the registry assembles it: what the scene
// vectors hold case by case, here rule by rule, with the errors of their reading.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import { cells } from "./index.ts";
import type { Scene } from "./kind.ts";
import { registry } from "./registry.ts";
import type { State } from "./sheet.ts";

const red = { color: "red" };

function read(input: unknown): Scene {
  const r = cells.read(input);
  if (!r.ok) {
    throw new Error(JSON.stringify(r.errors));
  }
  return r.scene;
}

const errors = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};

/** The state with the cells painted: red, or the colour named beside a cell. */
const painted = (...named: string[]): State => ({
  marks: Object.fromEntries(
    named.map((entry) => {
      const [cell, color] = entry.split(":");
      return [cell, { color: color ?? "red" }];
    }),
  ),
});

const turnScene = (rows: number, cols: number, holes: string[] = []) =>
  read({ sheet: { rows, cols, holes }, operations: {}, goal: { quarter_turn_symmetric: red } });

const mirrorScene = (rows: number, cols: number, line: string, holes: string[] = []) =>
  read({
    sheet: { rows, cols, holes },
    operations: {},
    goal: { mirror_symmetric: { line, color: "red" } },
  });

describe("the kind", () => {
  test("has the goals of symmetry in its registry", () => {
    expect(registry.goals.map((goal) => goal.name)).toEqual(
      expect.arrayContaining(["quarter_turn_symmetric", "mirror_symmetric"]),
    );
  });
});

describe("a quarter turn", () => {
  const scene = turnScene(4, 4);

  test("is met where the cells of the colour go round onto themselves", () => {
    expect(cells.meets(scene, painted("A1", "A4", "D4", "D1"))).toBe(true);
    expect(cells.meets(scene, painted("B2", "B3", "C3", "C2", "A2", "B4", "D3", "C1"))).toBe(true);
    expect(cells.meets(scene, painted("A1", "D4"))).toBe(false);
    expect(cells.meets(scene, painted("A1", "A4", "D4"))).toBe(false);
  });

  test("reads only the colour: other colours and no cell of it at all leave it met", () => {
    expect(cells.meets(scene, painted("A1", "B2:blue"))).toBe(false);
    expect(cells.meets(scene, painted("B2:blue"))).toBe(true);
    expect(cells.meets(turnScene(3, 3), painted("B2"))).toBe(true);
  });

  test("is not met where a cell of the colour turns onto a hole", () => {
    expect(cells.meets(turnScene(2, 2, ["B2"]), painted("A1", "A2", "B1"))).toBe(false);
  });

  test("names a sheet that is not square, and a colour not of the list", () => {
    expect(
      errors({
        sheet: { rows: 2, cols: 3 },
        operations: {},
        goal: { quarter_turn_symmetric: red },
      }),
    ).toEqual([
      {
        path: "/goal/quarter_turn_symmetric",
        message: "a quarter turn lays a sheet of 2 × 3 off itself: the sheet is to be square",
      },
    ]);
    expect(
      errors({
        sheet: { rows: 2, cols: 2 },
        operations: {},
        goal: { quarter_turn_symmetric: { color: "pink" } },
      }),
    ).toEqual([
      {
        path: "/goal/quarter_turn_symmetric/color",
        message: "one of red, blue, green, yellow",
      },
    ]);
  });
});

describe("a mirror line", () => {
  test("is met where each cell of the colour has its mirror image of the colour", () => {
    const scene = mirrorScene(4, 4, "v2");
    expect(cells.meets(scene, painted("A1", "A4", "C2", "C3"))).toBe(true);
    expect(cells.meets(scene, painted("A1", "A3"))).toBe(false);
    expect(cells.meets(mirrorScene(2, 3, "h1"), painted("A2", "B2"))).toBe(true);
  });

  test("is not met where the image is off the sheet or a hole", () => {
    expect(cells.meets(mirrorScene(1, 4, "v1"), painted("A1", "A2", "A3"))).toBe(false);
    expect(cells.meets(mirrorScene(1, 4, "v1"), painted("A1", "A2"))).toBe(true);
    expect(cells.meets(mirrorScene(1, 2, "v1", ["A2"]), painted("A1"))).toBe(false);
  });

  test("names a line off the sheet, a malformed line, and a member missing", () => {
    const goal = (mirror: unknown) =>
      errors({ sheet: { rows: 4, cols: 4 }, operations: {}, goal: { mirror_symmetric: mirror } });
    expect(goal({ line: "v4", color: "red" })).toEqual([
      { path: "/goal/mirror_symmetric/line", message: "no line v4 on a sheet of 4 × 4" },
    ]);
    expect(goal({ line: "d1", color: "red" })).toEqual([
      { path: "/goal/mirror_symmetric/line", message: "a line's name, as v2" },
    ]);
    expect(goal({ line: "v1" })).toEqual([
      { path: "/goal/mirror_symmetric", message: 'the member "color" is missing' },
    ]);
    expect(goal({ line: "v1", color: "red", axis: 1 })).toEqual([
      { path: "/goal/mirror_symmetric/axis", message: "no member of this name is allowed here" },
    ]);
  });
});

describe("the course's scenes of symmetry and the kind's limit", () => {
  test("hold their whole state graphs within it", () => {
    for (const [file, states] of [
      ["turn-grid-56-d1-3", 256],
      ["mirror-grid-56-d3-5", 2048],
    ] as const) {
      const v = JSON.parse(
        readFileSync(new URL(`./vectors/${file}.json`, import.meta.url), "utf8"),
      ) as { scene: unknown };
      const g = stateGraph(cells, v.scene, "0");
      expect(g.ok ? g.graph.nodes.length : g.undecided).toBe(states);
    }
  });
});

describe("the schema of the kind", () => {
  const schema = JSON.parse(readFileSync(new URL("./cells.schema.json", import.meta.url), "utf8"));
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(schema);
  const sceneValid = ajv.compile({ $ref: schema.$id });
  const base = { sheet: { rows: 2, cols: 2 }, operations: { paint: red } };

  test("takes the goals of symmetry and refuses them with a member missing or more", () => {
    expect(sceneValid({ ...base, goal: { quarter_turn_symmetric: red } })).toBe(true);
    expect(sceneValid({ ...base, goal: { mirror_symmetric: { line: "h1", color: "red" } } })).toBe(
      true,
    );
    expect(sceneValid({ ...base, goal: { mirror_symmetric: red } })).toBe(false);
    expect(sceneValid({ ...base, goal: { quarter_turn_symmetric: { ...red, turns: 1 } } })).toBe(
      false,
    );
  });
});
