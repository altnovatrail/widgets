import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { SceneError } from "../../cores/kind.ts";
import { line } from "./index.ts";
import type { Scene } from "./kind.ts";
import { linePart, linesOf, omitted, readLines } from "./lines.ts";
import { parts } from "./parts.ts";
import { maxFar, ruleAt } from "./pattern.ts";

const sceneOf = (input: unknown): Scene => {
  const read = line.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const vector = (name: string): unknown =>
  (
    JSON.parse(readFileSync(new URL(`vectors/${name}.json`, import.meta.url), "utf8")) as {
      scene: unknown;
    }
  ).scene;
const errorsOf = (input: unknown): readonly SceneError[] => {
  const read = line.read(input);
  return read.ok ? [] : read.errors;
};
const row = (places: number, more: object = {}, goal?: object) => ({
  line: {
    places,
    first: 1,
    things: { red: { bead: "red" }, blue: { bead: "blue" }, yellow: { bead: "yellow" } },
    holds: Array.from({ length: places }, (_, i) => ["red", "blue", "yellow"][i % 3]),
    ...more,
  },
  operations: {},
  ...(goal === undefined ? {} : { goal: { pattern: goal } }),
});

describe("a row laid in lines", () => {
  test("is read with its places a line and the places it leaves out", () => {
    const scene = sceneOf(vector("lines-copies"));
    expect(scene.line.lines).toEqual({ each: 3, omit: { from: 7, to: 21 } });
    expect(linesOf(scene.line, { each: 3, omit: null })).toHaveLength(9);
    expect(linesOf({ places: 25, first: 1 }, { each: 10, omit: null })).toEqual([
      [1, 10],
      [11, 20],
      [21, 25],
    ]);
    expect(sceneOf(row(9)).line.lines).toBeNull();
    expect(omitted(null, 3)).toBe(false);
    expect(omitted({ each: 3, omit: { from: 4, to: 6 } }, 6)).toBe(true);
    expect(omitted({ each: 3, omit: { from: 4, to: 6 } }, 7)).toBe(false);
    expect(linePart(25, 27)).toBe("line-25-27");
  });

  test("is refused on a ring, upright, with no things, past its places a line, or with its lines left out wrong", () => {
    const frame = { places: 9, first: 1, closed: false, vertical: false, holds: null };
    const read = (value: unknown, more: object = {}) => {
      const errors: SceneError[] = [];
      readLines(value, { ...frame, holds: Array(9).fill("red"), ...more }, "/l", errors);
      return errors.map((error) => error.path);
    };
    expect(read({ each: 3 }, { closed: true })).toEqual(["/l"]);
    expect(read({ each: 3 }, { vertical: true })).toEqual(["/l"]);
    expect(read({ each: 3 }, { holds: null })).toEqual(["/l"]);
    expect(read({ each: 11 })).toEqual(["/l/each"]);
    expect(read({ each: 9 })).toEqual(["/l/each"]);
    expect(read({ each: 3, omit: 4 })).toEqual(["/l/omit"]);
    expect(read({ each: 3, omit: { from: 1, to: 3 } })).toEqual(["/l/omit/from", "/l/omit/to"]);
    expect(read({ each: 3, omit: { from: "4", to: 6 } })).toEqual(["/l/omit/from"]);
    expect(read({ each: 2, omit: { from: 5, to: 4 } })).toEqual(["/l/omit"]);
    expect(
      read(
        { each: 3, omit: { from: 4, to: 6 } },
        { holds: [...Array(5).fill("red"), "?", ...Array(3).fill("red")] },
      ),
    ).toEqual(["/l/omit"]);
    expect(read({ each: 3, omit: { from: 4, to: 6 } })).toEqual([]);
  });

  test("is refused beside posts, gears, a queue's names, letters or room, and with operations other than the box's and suppose", () => {
    const lines = { lines: { each: 3 } };
    expect(errorsOf(row(9, { ...lines, posts: [2] })).map((e) => e.path)).toEqual(["/line/lines"]);
    expect(errorsOf(row(9, { ...lines, room: 12 })).map((e) => e.path)).toEqual(["/line/lines"]);
    expect(errorsOf(row(9, { ...lines, notebook: true })).map((e) => e.path)).toEqual([
      "/line/lines",
    ]);
    const named = row(9, lines);
    named.line.things = { ...named.line.things, red: { picture: "girl", name: "Eva" } } as never;
    expect(errorsOf(named).map((e) => e.path)).toEqual(["/line/lines"]);
    expect(errorsOf({ ...row(9, lines), operations: { cut: {} } })).toEqual([
      {
        path: "/operations/cut",
        message: "an operation a row laid in lines plays: fill, choose or suppose",
      },
    ]);
    const boxed = row(9, { ...lines, box: ["red", "blue"] });
    expect(errorsOf({ ...boxed, operations: { fill: {}, choose: {}, suppose: {} } })).toEqual([]);
  });

  test("has as parts its places and gaps shown, and each line, the places it leaves out none", () => {
    const scene = sceneOf(vector("lines-copies"));
    const ids = parts(scene).map((part) => part.id);
    expect(ids.filter((id) => /^[0-9]+$/.test(id))).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "22",
      "23",
      "24",
      "25",
      "26",
      "27",
    ]);
    expect(ids).toContain("5-6");
    expect(ids).not.toContain("6-7");
    expect(ids).not.toContain("21-22");
    expect(ids).toContain("24-25");
    expect(ids.filter((id) => id.startsWith("line-"))).toEqual([
      "line-1-3",
      "line-4-6",
      "line-22-24",
      "line-25-27",
    ]);
    expect(parts(scene).find((part) => part.id === "line-25-27")).toEqual({
      id: "line-25-27",
      of: "line",
      places: [25, 27],
    });
    // A step that hides the row's end from place 26 keeps the line that starts at 25.
    const hidden = parts(scene, ["26"]).map((part) => part.id);
    expect(hidden).toContain("line-25-27");
    expect(parts(scene, ["25"]).map((part) => part.id)).not.toContain("line-25-27");
    const ten = parts(sceneOf(vector("lines-ten-turns"))).map((part) => part.id);
    expect(ten).toContain("10-11");
    expect(ten.filter((id) => id.startsWith("line-"))).toEqual([
      "line-1-10",
      "line-11-20",
      "line-21-25",
    ]);
  });
});

describe("the goal of patterns past the drawn row", () => {
  test("reads the rule on any place past the row: the part's thing, the step's number", () => {
    expect(line.asks?.(sceneOf(vector("pattern-far-step")))).toMatchObject({ value: 78 });
    expect(ruleAt({ rule: { step: 9, grows: 0, form: "card" }, row: [15, 24, 33, 42] }, 7)).toBe(
      78,
    );
    expect(
      ruleAt({ rule: { part: ["a", "b", "c"], copies: [1, 4] }, row: ["a", "b", "c", "a"] }, 24),
    ).toBe("a");
  });

  test("asks the thing or the number at a place past the row, the length a count goes to, the place of the nth", () => {
    const key = (input: unknown) => line.asks?.(sceneOf(input));
    expect(key(row(6, { box: ["red", "blue", "yellow"] }, { ask: "thing", at: 25 }))).toMatchObject(
      {
        key: "parts",
        parts: ["box-red"],
      },
    );
    expect(key(row(6, {}, { count: "blue", length: 20 }))).toMatchObject({ value: 7 });
    expect(key(row(6, {}, { nth: { yellow: 4 } }))).toMatchObject({ value: 12 });
    expect(key(row(6, {}, { nth: { red: 1 } }))).toMatchObject({ value: 1 });
  });

  test("is refused past the module's numbers, with a member of the wrong question, or with nth of a step", () => {
    const paths = (input: unknown) => errorsOf(input).map((e) => e.path);
    expect(paths(row(6, {}, { ask: "number", at: maxFar + 1 }))).toEqual(["/goal/pattern/at"]);
    expect(paths(row(6, {}, { ask: "row", at: 9 }))).toEqual(["/goal/pattern/at"]);
    expect(paths(row(6, {}, { count: "red", length: 6 }))).toEqual(["/goal/pattern/length"]);
    expect(paths(row(6, {}, { count: "red", length: maxFar + 1 }))).toEqual([
      "/goal/pattern/length",
    ]);
    expect(paths(row(6, {}, { nth: { red: 1, blue: 1 } }))).toEqual(["/goal/pattern/nth"]);
    expect(paths(row(6, {}, { nth: { green: 1 } }))).toEqual(["/goal/pattern/nth/green"]);
    expect(paths(row(6, {}, { nth: { red: 0 } }))).toEqual(["/goal/pattern/nth/red"]);
    expect(paths(row(6, {}, { nth: [] }))).toEqual(["/goal/pattern/nth"]);
    expect(paths(row(6, { box: ["blue"] }, { ask: "thing", at: 25 }))).toEqual(["/goal/pattern"]);
    const cards = {
      line: {
        places: 4,
        first: 1,
        things: { a: { card: 2 }, b: { card: 4 }, c: { card: 6 }, d: { card: 8 } },
        holds: ["a", "b", "c", "d"],
      },
      operations: {},
    };
    expect(errorsOf({ ...cards, goal: { pattern: { nth: { a: 2 } } } })).toEqual([
      { path: "/goal/pattern", message: "a place of a thing, in a row whose part repeats" },
    ]);
    expect(errorsOf({ ...cards, goal: { pattern: { ask: "thing", at: 7 } } })).toEqual([
      {
        path: "/goal/pattern",
        message: "the row of options, holding the one thing the rule puts on place 7",
      },
    ]);
    const beads = row(6, {}, { ask: "number", at: 9 });
    expect(errorsOf(beads)).toEqual([
      {
        path: "/goal/pattern",
        message: "a card or a figure on place 9, whose number the goal asks",
      },
    ]);
    // A row that reaches the farthest place leaves none past it.
    const last = row(100, { first: maxFar - 99 }, { ask: "number", at: maxFar });
    expect(paths(last)).toEqual(["/goal/pattern/at"]);
  });

  test("is met by the thing chosen, as nothing stands on a place past the row", () => {
    const scene = sceneOf({
      ...row(6, { box: ["red", "blue"] }, { ask: "thing", at: 25 }),
      operations: { choose: {} },
    });
    expect(line.meets(scene, { posts: [], chosen: "blue" })).toBe(false);
    expect(line.meets(scene, { posts: [], chosen: "red" })).toBe(true);
  });

  test("is refused where the scene plays and the box's choice is not among what it plays", () => {
    const far = row(6, { box: ["red", "blue"] }, { ask: "thing", at: 25 });
    expect(errorsOf({ ...far, operations: { fill: {} } })).toEqual([
      {
        path: "/goal/pattern/at",
        message: "a place past the row only where the scene plays choose, or plays nothing",
      },
    ]);
    expect(errorsOf({ ...far, operations: { fill: {}, choose: {} } })).toEqual([]);
  });
});
