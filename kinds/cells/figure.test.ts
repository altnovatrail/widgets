// The goals of a figure — its perimeter and its area —, by the kind as the registry assembles it:
// what the scene vectors hold case by case, here rule by rule, with the errors of their reading.
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { cells } from "./index.ts";
import type { Scene } from "./kind.ts";
import { registry } from "./registry.ts";
import type { State } from "./sheet.ts";

function read(input: unknown): Scene {
  const r = cells.read(input);
  if (!r.ok) {
    throw new Error(JSON.stringify(r.errors));
  }
  return r.scene;
}

const errorsOf = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};

const blue = { color: "blue" } as const;
const marks = (...names: string[]): State => ({
  marks: Object.fromEntries(names.map((name) => [name, blue])),
});

/** The measure the scene's goal asks of a state. */
function measure(scene: Scene, state: State): number {
  const asks = cells.asks?.(scene);
  if (asks?.key !== "max") {
    throw new Error("a figure's goal asks a maximum");
  }
  return asks.measure(state);
}

const scene = (goal: unknown, sheet: object = { rows: 3, cols: 3 }) =>
  read({ sheet, operations: {}, goal });

describe("the goals of a figure", () => {
  test("are in the registry", () => {
    expect(registry.goals.map((goal) => goal.name)).toEqual(
      expect.arrayContaining(["perimeter", "area"]),
    );
  });

  test("meet the cells of the colour joined by their sides, a wall between them too", () => {
    const s = scene({ perimeter: { color: "blue" } }, { rows: 2, cols: 2, walls: [["A1", "A2"]] });
    expect(cells.meets(s, marks("A1", "A2"))).toBe(true);
    expect(cells.meets(s, marks("A1", "B2"))).toBe(false);
    expect(cells.meets(s, marks())).toBe(false);
    expect(cells.meets(s, { marks: { A1: { color: "red" } } })).toBe(false);
  });

  test("meet a figure of as many cells as they name", () => {
    const s = scene({ area: { color: "blue", cells: 2 } });
    expect(cells.meets(s, marks("A1"))).toBe(false);
    expect(cells.meets(s, marks("A1", "B1"))).toBe(true);
    expect(cells.meets(s, marks("A1", "B1", "C1"))).toBe(false);
  });

  test("count a side on the sheet's edge, beside a hole or another colour, by the side's length", () => {
    const s = scene({ perimeter: { color: "blue" } }, { rows: 3, cols: 3, holes: ["B2"] });
    expect(measure(s, marks("A1"))).toBe(4);
    expect(measure(s, marks("A1", "A2", "A3"))).toBe(8);
    expect(measure(s, { marks: { A1: blue, A2: { color: "red" } } })).toBe(4);
    const long = scene({ perimeter: { color: "blue", side: 3 } });
    expect(measure(long, marks("A1", "B1"))).toBe(18);
  });

  test("give an area of the cells, each a square of the side", () => {
    expect(measure(scene({ area: { color: "blue" } }), marks("A1", "A2", "B2"))).toBe(3);
    expect(measure(scene({ area: { color: "blue", side: 2 } }), marks("A1", "A2"))).toBe(8);
  });

  test("prove the greatest of a figure the learner paints", () => {
    const painted = {
      sheet: { rows: 2, cols: 2 },
      operations: { paint: { color: "blue" } },
      goal: { area: { color: "blue", cells: 3 } },
    };
    expect(proofJson(prove(cells, painted, "0"))).toMatchObject({ key: 3, asks: "max" });
  });

  test("name a colour, a count of cells or a side they cannot read, and a member more", () => {
    const at = (goal: unknown) => errorsOf({ sheet: { rows: 1, cols: 1 }, operations: {}, goal });
    expect(at({ perimeter: { color: "pink", cells: 0, side: 101, at: 1 } })).toEqual([
      { path: "/goal/perimeter/at", message: "no member of this name is allowed here" },
      { path: "/goal/perimeter/color", message: "one of red, blue, green, yellow" },
      { path: "/goal/perimeter/cells", message: "a whole number from 1 to 676" },
      { path: "/goal/perimeter/side", message: "a whole number from 1 to 100" },
    ]);
    expect(at({ area: {} })).toEqual([
      { path: "/goal/area", message: 'the member "color" is missing' },
    ]);
  });
});

describe("the goal of the cells beside", () => {
  test("is in the registry", () => {
    expect(registry.goals.map((goal) => goal.name)).toContain("cells_beside");
  });

  test("meets one cell of the colour at least, in figures apart too, as many as it names", () => {
    const any = scene({ cells_beside: { color: "blue" } });
    expect(cells.meets(any, marks())).toBe(false);
    expect(cells.meets(any, { marks: { A1: { color: "red" } } })).toBe(false);
    expect(cells.meets(any, marks("A1", "C3"))).toBe(true);
    const two = scene({ cells_beside: { color: "blue", cells: 2 } });
    expect(cells.meets(two, marks("A1"))).toBe(false);
    expect(cells.meets(two, marks("A1", "C3"))).toBe(true);
  });

  test("counts each cell beside once, across a wall, of another colour, never a hole or the colour", () => {
    const s = scene(
      { cells_beside: { color: "blue" } },
      { rows: 3, cols: 3, holes: ["B1"], walls: [["A1", "A2"]] },
    );
    expect(measure(s, marks("A1"))).toBe(1);
    expect(measure(s, marks("B2"))).toBe(3);
    expect(measure(s, marks("A1", "A3"))).toBe(2);
    expect(measure(s, marks("A1", "A2"))).toBe(2);
    expect(measure(s, { marks: { A1: blue, A2: { color: "red", number: 3 } } })).toBe(1);
  });

  test("proves the most cells beside those the learner paints", () => {
    const painted = {
      sheet: { rows: 3, cols: 3 },
      operations: { paint: { color: "blue" } },
      goal: { cells_beside: { color: "blue", cells: 2 } },
    };
    // B1 and B3 apart give 5, B2 shared once; B2 and A2 side by side give 5 too; no two give 6.
    expect(proofJson(prove(cells, painted, "0"))).toMatchObject({ key: 5, asks: "max" });
  });

  test("names a colour or a count of cells it cannot read, and a member more", () => {
    const at = (goal: unknown) => errorsOf({ sheet: { rows: 1, cols: 1 }, operations: {}, goal });
    expect(at({ cells_beside: { color: "pink", cells: 0, side: 2 } })).toEqual([
      { path: "/goal/cells_beside/side", message: "no member of this name is allowed here" },
      { path: "/goal/cells_beside/color", message: "one of red, blue, green, yellow" },
      { path: "/goal/cells_beside/cells", message: "a whole number from 1 to 676" },
    ]);
    expect(at({ cells_beside: [] })).toEqual([
      { path: "/goal/cells_beside", message: "an object" },
    ]);
  });
});
