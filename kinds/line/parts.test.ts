import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "./index.ts";
import type { Scene } from "./kind.ts";
import { hiddenFrom, lettersHidden, parts, shownLine } from "./parts.ts";

const sceneOf = (input: unknown): Scene => {
  const read = line.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const vector = (name: string): Scene =>
  sceneOf(
    (
      JSON.parse(readFileSync(new URL(`vectors/${name}.json`, import.meta.url), "utf8")) as {
        scene: unknown;
      }
    ).scene,
  );

const key = vector("patterns-key-notebook");
const ids = (scene: Scene, hidden: readonly string[] = []) =>
  parts(scene, hidden).map((part) => part.id);
const run = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => String(from + i));
const gaps = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, i) => `${from + i}-${from + i + 1}`);
const box = ["box", "box-red", "box-blue", "box-yellow"];

describe("the parts of a scene of line", () => {
  test("are its places, the gaps of a row of things, the row of letters and the row of options with its things", () => {
    expect(ids(key)).toEqual([...run(1, 12), ...gaps(1, 12), "letters", ...box]);
    expect(parts(key)[0]).toEqual({ id: "1", of: "place", place: 1 });
    expect(parts(key).find((part) => part.id === "3-4")).toEqual({
      id: "3-4",
      of: "gap",
      places: [3, 4],
    });
    expect(parts(key).find((part) => part.id === "box-blue")).toEqual({
      id: "box-blue",
      of: "thing",
      thing: "blue",
    });
    // A row whose things have no letters and that keeps no room for them writes none.
    expect(ids(vector("patterns-riddle"))).toEqual([
      ...run(1, 8),
      ...gaps(1, 8),
      "box",
      "box-blue",
      "box-yellow",
      "box-red",
    ]);
    expect(ids(vector("patterns-key"))).toContain("letters");
  });

  test("close a ring of things by the gap from its last place to its first, and write no letters round it", () => {
    expect(ids(vector("patterns-fork"))).toEqual([...run(1, 8), ...gaps(1, 8), "8-1", ...box]);
  });

  test("of a line with no things are its places, the jumper where it jumps, and a line of gears' panel of ways", () => {
    expect(ids(vector("gaps-12-d1-1"))).toEqual(run(1, 6));
    const jumps = sceneOf({
      line: { places: 5, first: 0 },
      operations: { jump: { from: 0, step: 2 } },
    });
    expect(ids(jumps)).toEqual([...run(0, 4), "jumper"]);
    const gears = ids(vector("alternation-six-gears-row"));
    expect(gears).toEqual([
      ...run(1, 6),
      "ways",
      "way-clockwise",
      "way-anticlockwise",
      "way-still",
    ]);
  });
});

describe("the parts of a ring", () => {
  test("not drawn whole are the places it shows alone, with no gap to one it does not", () => {
    expect(ids(vector("round-lake-boats-opposite-22"))).toEqual([
      "1",
      "22",
      "box",
      ...["box-c37", "box-c6", "box-c23", "box-c15", "box-c7"],
    ]);
  });

  test("drawn again after its turn are its places after it too, past the first ring's", () => {
    const plate = vector("round-fruit-plate-turned");
    expect(ids(plate).slice(6, 18)).toEqual([
      ...gaps(1, 6),
      "6-1",
      ...run(1, 6).map((place) => `after-${place}`),
    ]);
    expect(parts(plate).find((part) => part.id === "after-4")).toEqual({
      id: "after-4",
      of: "after",
      place: 4,
    });
  });
});

describe("the parts a lesson's step hides", () => {
  test("are the end of a row of things, from the first place or gap named on, and the row of letters", () => {
    const shown = [...run(1, 9), ...gaps(1, 9), ...box];
    expect(ids(key, ["10", "11", "12", "letters"])).toEqual(shown);
    expect(ids(key, ["10", "letters"])).toEqual(shown);
    expect(ids(key, ["9-10", "letters"])).toEqual(shown);
    expect(ids(key, ["12", "11-12", "10"])).toEqual([...shown.slice(0, -4), "letters", ...box]);
    expect(ids(key, ["letters"])).toEqual([...run(1, 12), ...gaps(1, 12), ...box]);
    // Each part the kind hides, named alone, is none of the parts shown, as modules' gate asks.
    for (const id of [...run(2, 12), ...gaps(1, 12), "letters"]) {
      expect(ids(key, [id]), id).not.toContain(id);
    }
  });

  test("leave every other part, and any ID of no part, where it is", () => {
    const all = ids(key);
    for (const id of ["1", "0", "13", "09", "+9", "9-11", "10-9", "box-green", "ways", "x"]) {
      expect(ids(key, [id]), id).toEqual(all);
    }
    expect(hiddenFrom(key, [])).toBeNull();
    expect(hiddenFrom(key, ["1", "box"])).toBeNull();
    expect(hiddenFrom(key, ["11", "10-11", "12"])).toBe(11);
    expect(hiddenFrom(key, ["11", "9-10"])).toBe(10);
  });

  test("are none on a ring, a row with no things or with posts, or one whose operations play more than fill, choose and suppose", () => {
    const fork = vector("patterns-fork");
    expect(ids(fork, ["5", "4-5"])).toEqual(ids(fork));
    const fence = vector("gaps-12-d1-1");
    expect(ids(fence, ["4"])).toEqual(ids(fence));
    const things = { red: { bead: "red" }, blue: { bead: "blue" } };
    const row = (more: Record<string, unknown>) =>
      sceneOf({
        line: {
          places: 4,
          first: 1,
          things,
          holds: ["red", "blue", "red", null],
          box: ["red", "blue"],
        },
        operations: { fill: {} },
        ...more,
      });
    expect(hiddenFrom(row({}), ["4"])).toBe(4);
    expect(hiddenFrom(row({ operations: { fill: {}, choose: {}, suppose: {} } }), ["4"])).toBe(4);
    expect(hiddenFrom(row({ operations: { fill: {}, post: {} } }), ["4"])).toBeNull();
    const upright = sceneOf({
      line: { places: 4, first: 1, vertical: true, things, holds: ["red", "blue", "red", null] },
      operations: {},
    });
    expect(hiddenFrom(upright, ["4"])).toBeNull();
    // A row with no letters has no row of them to hide.
    expect(lettersHidden(row({}), ["letters"])).toBe(false);
    expect(lettersHidden(key, ["letters"])).toBe(true);
    expect(lettersHidden(key, ["10"])).toBe(false);
  });
});

describe("the row of options and the panel of ways a lesson's step hides", () => {
  const without = (all: readonly string[], ...gone: string[]) =>
    all.filter((id) => !gone.includes(id));

  test("are the box with its things, a thing alone, and the box with every thing hidden", () => {
    const all = ids(key);
    expect(ids(key, ["box"])).toEqual(without(all, ...box));
    expect(ids(key, ["box-blue"])).toEqual(without(all, "box-blue"));
    expect(ids(key, ["box-red", "box-yellow"])).toEqual(without(all, "box-red", "box-yellow"));
    expect(ids(key, ["box-red", "box-blue", "box-yellow"])).toEqual(without(all, ...box));
    // Beside the end of the row and its letters.
    expect(ids(key, ["10", "letters", "box-blue"])).toEqual(
      without([...run(1, 9), ...gaps(1, 9), ...box], "box-blue"),
    );
    for (const id of box) expect(ids(key, [id]), id).not.toContain(id);
  });

  test("are the panel of ways with its ways, a way alone, and the panel with every way hidden", () => {
    const gears = vector("alternation-six-gears-row");
    const all = ids(gears);
    const panel = ["ways", "way-clockwise", "way-anticlockwise", "way-still"];
    expect(ids(gears, ["ways"])).toEqual(run(1, 6));
    expect(ids(gears, ["way-still"])).toEqual(without(all, "way-still"));
    expect(ids(gears, panel.slice(1))).toEqual(run(1, 6));
    for (const id of panel) expect(ids(gears, [id]), id).not.toContain(id);
    expect(ids(gears, ["box", "box-red", "way-left", "1"])).toEqual(all);
  });
});

describe("the squares of figures and the braces", () => {
  const stages = vector("patterns-3-key-squares");
  const road = vector("posts-and-gaps-3-key");

  test("are parts after the places and after the gaps", () => {
    expect(ids(stages).slice(0, 6)).toEqual([
      "1",
      "2",
      "square-1-1-1",
      "square-1-2-1",
      "square-1-3-1",
      "square-1-4-1",
    ]);
    expect(parts(stages).filter((part) => part.of === "square")).toHaveLength(11);
    expect(parts(stages).find((part) => part.id === "square-2-4-2")).toEqual({
      id: "square-2-4-2",
      of: "square",
      place: 2,
    });
    const of = parts(road).map((part) => part.of);
    expect(of.indexOf("brace")).toBe(of.lastIndexOf("gap") + 1);
    expect(ids(road).filter((id) => id.startsWith("brace"))).toEqual(["brace-1-5", "brace-1-12"]);
    // A figure on a row that makes no parts of its squares has none.
    expect(ids(vector("patterns-3-key")).filter((id) => id.startsWith("square"))).toEqual([]);
  });

  test("hide by the brace's own name, or with a place its run goes to", () => {
    const braces = (hidden: string[]) => shownLine(road, hidden).braces?.runs.map((run) => run.to);
    expect(braces(["brace-1-12"])).toEqual([5]);
    expect(braces(["9"])).toEqual([5]);
    expect(braces(["3"])).toEqual([]);
    expect(braces(["box"])).toEqual([5, 12]);
    expect(ids(road, ["brace-1-12"])).not.toContain("brace-1-12");
  });
});

describe("the line a step shows", () => {
  test("is the row up to the first place hidden, laid for the room of the whole", () => {
    const shown = shownLine(key, ["10", "letters"]);
    expect(shown.places).toBe(9);
    expect(shown.holds).toEqual(["red", "red", "blue", "red", "red", "blue", "red", "red", "?"]);
    expect(shown.room).toBe(12);
    expect({ ...shown, places: 12, holds: key.line.holds }).toEqual(key.line);
  });

  test("is the scene's own where the step hides no place", () => {
    expect(shownLine(key, [])).toBe(key.line);
    expect(shownLine(key, ["letters", "box"])).toBe(key.line);
  });
});
