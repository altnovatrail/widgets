// Figures of squares: how a scene writes them, their count of squares, the one scale of a line's
// figures, and the squares that are parts of their own.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { maxSide, mostSquares, squarePart, squaresOf, whitesOf } from "./figure.ts";
import { line } from "./index.ts";
import { registry } from "./registry.ts";
import { lineSchema, schemaId } from "./schema.ts";

const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
ajv.addSchema(lineSchema(registry));
const valid = ajv.compile({ $ref: schemaId(registry.version) });

type Members = Record<string, Json>;
const errors = (input: unknown) => {
  const read = line.read(input);
  return read.ok ? [] : read.errors.map(({ path, message }) => [path, message]);
};
/** A row of figures, each named by its place in the list. */
const row = (figures: readonly Json[], more: Members = {}) => ({
  line: {
    places: Math.max(2, figures.length),
    first: 1,
    things: Object.fromEntries(figures.map((figure, i) => [`s${i + 1}`, { figure }])),
    holds: [...figures.map((_, i) => `s${i + 1}`), ...(figures.length < 2 ? [null] : [])],
    ...more,
  },
  operations: {},
});

describe("a figure of squares", () => {
  test("counts the squares there before and the squares added, by row and column", () => {
    const figure = { figure: ["#.", "#+"] };
    expect(squaresOf(figure)).toEqual([
      { row: 1, column: 1, added: false },
      { row: 2, column: 1, added: false },
      { row: 2, column: 2, added: true },
    ]);
    expect(squaresOf(figure).map((square) => squarePart(4, square))).toEqual([
      "square-4-1-1",
      "square-4-2-1",
      "square-4-2-2",
    ]);
  });

  test("leaves its white squares, drawn alone, out of the count, and is refused with no other", () => {
    const floor = { figure: ["###", "#o#", "+++"] };
    expect(squaresOf(floor)).toHaveLength(8);
    expect(whitesOf(floor)).toEqual([{ row: 2, column: 2, added: false }]);
    const bare = row([["oo"]]);
    expect(errors(bare)).toEqual([
      ["/line/things/s1/figure", expect.stringContaining("a square at least")],
    ]);
    expect(valid(bare)).toBe(false);
    expect(valid(row([["###", "#o#", "+++"]]))).toBe(true);
  });

  test("is read with the side of the line's largest, so that every square is one size", () => {
    const read = line.read(row([["#"], ["#.", "#+"], ["###+"]]));
    if (!read.ok) throw new Error(JSON.stringify(read.errors));
    expect([...read.scene.line.things.values()].map((t) => "figure" in t && t.side)).toEqual([
      4, 4, 4,
    ]);
  });

  // The schema cannot hold the rows to one length; everything else it refuses as the reading does.
  test.each([
    [["#", "##"], "rows of one length", true],
    [["..", ".."], 'a square at least, "#" or "+"', false],
    [["#x"], `rows of 1 to ${maxSide} cells, each ".", "#", "+" or "o"`, false],
    [[7], `rows of 1 to ${maxSide} cells, each ".", "#", "+" or "o"`, false],
    [["#".repeat(maxSide + 1)], `rows of 1 to ${maxSide} cells, each ".", "#", "+" or "o"`, false],
    [[], "an array of 1 to 10 items", false],
    ["#", "an array of 1 to 10 items", false],
  ])("refuses %j", (figure, message, schema) => {
    const scene = row([figure as Json]);
    expect(errors(scene)).toEqual([["/line/things/s1/figure", expect.stringContaining(message)]]);
    expect(valid(scene)).toBe(schema);
  });

  test("takes no member beside its cells but a letter", () => {
    const scene = (thing: Json) => ({
      line: { places: 2, things: { a: thing }, holds: ["a", null] },
      operations: {},
    });
    expect(errors(scene({ figure: ["#"], letter: "A" }))).toEqual([]);
    expect(valid(scene({ figure: ["#"], letter: "A" }))).toBe(true);
    const coloured = scene({ figure: ["#"], color: "red" });
    expect(errors(coloured)).toEqual([
      ["/line/things/a/color", "no member of this name is allowed here"],
    ]);
    expect(valid(coloured)).toBe(false);
  });
});

describe("squares that are parts", () => {
  const of = (side: number) => ["#".repeat(side)];

  test("are of figures small enough for a finger, by the row's places", () => {
    for (const places of [2, 3, 4, 5]) {
      const most = mostSquares(places);
      const figures = Array.from({ length: places }, () => of(most));
      expect(errors(row(figures, { squares: true })), String(places)).toEqual([]);
      expect(valid(row(figures, { squares: true }))).toBe(true);
      const larger = row([...figures.slice(1), of(most + 1)], { squares: true });
      expect(errors(larger)).toEqual([
        ["/line/squares", expect.stringContaining("squares as parts only of figures")],
      ]);
    }
    expect(errors(row(Array(6).fill(of(1)), { squares: true }))).toHaveLength(1);
    expect(errors(row([of(1), of(1)], { squares: 1 }))).toEqual([
      ["/line/squares", "true or false"],
    ]);
  });

  test("are refused where the goal asks past the row, whose figures are smaller for its sign", () => {
    const grows = (goal: Json) => ({
      ...row([of(1), of(2), of(3)], { squares: true }),
      goal: { pattern: goal },
    });
    expect(errors(grows({ ask: "number", at: 9 }))).toEqual([
      ["/line/squares", "squares as parts only where the goal asks nothing past the row"],
    ]);
    expect(errors(grows({ stage: 8 }))).toHaveLength(1);
  });

  test("are refused off an open row lying flat, beside letters or posts, or with no figure on a place", () => {
    const refused = (more: Members) =>
      errors(row([of(1), of(2)], { squares: true, ...more })).map(([path]) => path);
    expect(refused({ squares: false, vertical: true })).toEqual([]);
    expect(refused({ vertical: true })).toContain("/line/squares");
    expect(refused({ room: 4 })).toContain("/line/squares");
    expect(refused({ holds: [null, null] })).toEqual(["/line/squares"]);
    const lettered = { s1: { figure: ["#"], letter: "A" }, s2: { figure: ["#"] } };
    expect(refused({ things: lettered })).toContain("/line/squares");
    const ring = row([of(1), of(1), of(1)], { squares: true, closed: true });
    expect(errors(ring).map(([path]) => path)).toEqual(["/line/squares"]);
  });
});
