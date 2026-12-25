import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { SceneError } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { maxPegs } from "./bands.ts";
import { dots, limit, workLimit } from "./index.ts";
import { laidPlaces, lyingAt, type Move, type Scene, type State, tallyAt } from "./kind.ts";
import {
  byCodeUnits,
  cellPart,
  grownRow,
  growsTo,
  inOrder,
  maxPlaces,
  maxRow,
  placeName,
  placeOf,
  placePattern,
  pointName,
  readSticks,
  rowOf,
  squaresOf,
  sticksDrawing,
  tallyOf,
  tallyUnder,
} from "./sticks.ts";

const across = (from: number, to: number, y: number): string[] =>
  Array.from({ length: to - from }, (_, i) => `${from + i}.${y}-${from + i + 1}.${y}`);
const upright = (x: number, from: number, to: number): string[] =>
  Array.from({ length: to - from }, (_, i) => `${x}.${from + i}-${x}.${from + i + 1}`);

/** The sticks of a row of squares side by side from the top left point. */
const row = (squares: number): string[] => [
  ...across(0, squares, 0),
  ...across(0, squares, 1),
  ...Array.from({ length: squares + 1 }, (_, x) => upright(x, 0, 1)).flat(),
];

/** The twelve sticks of a big square of four small ones. */
const block = [
  ...across(0, 2, 0),
  ...across(0, 2, 1),
  ...across(0, 2, 2),
  ...upright(0, 0, 2),
  ...upright(1, 0, 2),
  ...upright(2, 0, 2),
];

const without = (list: readonly string[], ...names: string[]): string[] =>
  list.filter((name) => !names.includes(name));

// The key of the lesson on matchstick shapes, as its brief gives the scene.
const key = {
  lattice: { across: 5, down: 2 },
  sticks: ["0.0-1.0", "1.0-2.0", "0.1-1.1", "1.1-2.1", "0.0-0.1", "1.0-1.1", "2.0-2.1"],
  empty: ["2.0-3.0", "3.0-4.0", "2.1-3.1", "3.1-4.1", "3.0-3.1", "4.0-4.1"],
  box: [10, 12, 13, 16],
  operations: { lay: {} },
  goal: { count: { of: "sticks", row: 4 } },
};

// Its riddle: a big square of four small ones, the stick between the two top squares blown away.
const riddle = {
  lattice: { across: 3, down: 3 },
  sticks: without(block, "1.0-1.1"),
  empty: ["1.0-1.1"],
  box: [2, 3, 4, 5],
  operations: { choose: {} },
  goal: { count: { of: "square" } },
};

const squares = { count: { of: "square" } };

const read = (input: unknown): Scene => {
  const r = dots.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = dots.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = dots.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const refusal = (scene: Scene, state: State, move: unknown) => {
  const played = dots.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};

/** The squares the sticks make, by their cells; the errors of sticks the count does not read. */
const squaresIn = (sticks: readonly string[]) => {
  const errors: SceneError[] = [];
  const drawing = sticksDrawing(sticks, "/sticks", errors);
  return drawing === undefined ? errors : squaresOf(drawing, limit, workLimit);
};

describe("a place", () => {
  test("is named by its two neighbouring points, the one nearer the top left first", () => {
    expect(placeOf("2.0-3.0")).toEqual({ x: 2, y: 0, across: true });
    expect(placeOf("2.0-2.1")).toEqual({ x: 2, y: 0, across: false });
    expect(placeOf("11.12-12.12")).toEqual({ x: 11, y: 12, across: true });
    expect(placeName({ x: 2, y: 0, across: false })).toBe("2.0-2.1");
    expect(placeName({ x: 11, y: 12, across: true })).toBe("11.12-12.12");
    expect(pointName(2, 1)).toBe("2.1");
    expect(cellPart(1, 0)).toBe("cell-1.0");
  });

  test("is none where the name is no string, no two points, no neighbours or the farther first", () => {
    for (const name of [
      3,
      null,
      ["2.0-2.1"],
      "",
      "2.0",
      "2.0-2.1-2.2",
      "a.0-a.1",
      "2.0-2.0",
      "2.0-4.0",
      "2.0-3.1",
      "3.0-2.0",
      "2.1-2.0",
      "02.0-03.0",
      "2.0-3.0 ",
      "12.0-13.0",
      "2,0-3,0",
    ]) {
      expect(placeOf(name), JSON.stringify(name)).toBeUndefined();
    }
  });

  test("has a name the schema's pattern takes, up to the largest lattice's last point", () => {
    const pattern = new RegExp(placePattern);
    expect(pattern.test(`${maxPegs - 2}.0-${maxPegs - 1}.0`)).toBe(true);
    expect(pattern.test(`${maxPegs - 1}.0-${maxPegs}.0`)).toBe(false);
    expect(maxPlaces).toBe(312);
    expect(maxRow).toBe(33);
  });

  test("stands in a state by the code units of its name", () => {
    expect(["2.0-3.0", "10.0-11.0", "2.0-2.1", "2.0-3.0"].sort(byCodeUnits)).toEqual([
      "10.0-11.0",
      "2.0-2.1",
      "2.0-3.0",
      "2.0-3.0",
    ]);
  });
});

describe("the reading of sticks", () => {
  const sticksOf = (lattice: unknown, sticks: unknown, empty?: unknown) => {
    const errors: SceneError[] = [];
    return readSticks(lattice, sticks, empty, errors) ?? errors;
  };
  const place =
    'a place of the lattice: two neighbouring points, the one nearer the top left first, as "2.0-2.1"';

  test("gives the lattice, the sticks and the empty places, each in the scene's order", () => {
    expect(sticksOf(key.lattice, key.sticks, key.empty)).toEqual({
      across: 5,
      down: 2,
      lying: key.sticks,
      empty: key.empty,
    });
    expect(sticksOf({ across: 2, down: 2 }, ["0.0-1.0"])).toMatchObject({ empty: [] });
  });

  test("refuses a lattice of another form, at its place", () => {
    expect(sticksOf([], ["0.0-1.0"])).toEqual([{ path: "/lattice", message: "an object" }]);
    expect(sticksOf({ across: 1, down: 14 }, ["0.0-0.1"])).toEqual([
      { path: "/lattice/across", message: "a whole number from 2 to 13" },
      { path: "/lattice/down", message: "a whole number from 2 to 13" },
    ]);
    expect(sticksOf({ across: 3, down: 2, look: "pegs" }, ["0.0-1.0"])).toEqual([
      { path: "/lattice/look", message: "no member of this name is allowed here" },
    ]);
  });

  test("refuses a list of no place or of too many, and a place of another form", () => {
    expect(sticksOf(key.lattice, [])).toEqual([
      { path: "/sticks", message: "an array of 1 to 312 items" },
    ]);
    expect(sticksOf(key.lattice, "0.0-1.0")).toEqual([
      { path: "/sticks", message: "an array of 1 to 312 items" },
    ]);
    expect(sticksOf(key.lattice, ["0.0-1.0"], [])).toEqual([
      { path: "/empty", message: "an array of 1 to 312 items" },
    ]);
    expect(sticksOf(key.lattice, ["0.0-1.0", 1, "0.0-2.0", "1.0-0.0"])).toEqual([
      { path: "/sticks/1", message: place },
      { path: "/sticks/2", message: place },
      { path: "/sticks/3", message: place },
    ]);
  });

  test("refuses a place the lattice lacks, across and down", () => {
    expect(sticksOf({ across: 3, down: 2 }, ["1.0-2.0", "2.0-3.0", "0.1-0.2", "2.0-2.1"])).toEqual([
      { path: "/sticks/1", message: place },
      { path: "/sticks/2", message: place },
    ]);
    // A lattice that is not read holds any place of the largest.
    expect(sticksOf({ across: 3 }, ["11.11-12.11", "12.11-12.12"])).toEqual([
      { path: "/lattice", message: 'the member "down" is missing' },
    ]);
  });

  test("refuses a place named twice, and an empty place where a stick lies", () => {
    expect(sticksOf(key.lattice, ["0.0-1.0", "0.0-1.0"], ["0.0-0.1", "0.0-0.1"])).toEqual([
      { path: "/sticks/1", message: "a place named once" },
      { path: "/empty/1", message: "a place named once" },
    ]);
    expect(sticksOf(key.lattice, ["0.0-1.0", "0.0-0.1"], ["1.0-2.0", "0.0-0.1"])).toEqual([
      { path: "/empty/1", message: "a place with no stick: one lies there" },
    ]);
  });
});

describe("the count of sticks", () => {
  test("lists them as a child counts them: those across, then those upright, in rows from the top", () => {
    expect(inOrder(["2.0-2.1", "1.1-2.1", "0.0-0.1", "1.0-2.0", "0.1-0.2", "0.0-1.0"])).toEqual({
      across: ["0.0-1.0", "1.0-2.0", "1.1-2.1"],
      upright: ["0.0-0.1", "2.0-2.1", "0.1-0.2"],
    });
  });

  test("of a row is 4 for its first square and 3 for each one after it", () => {
    expect(tallyOf(1)).toEqual([4]);
    expect(tallyOf(4)).toEqual([4, 7, 10, 13]);
    expect(tallyOf(maxRow)[maxRow - 1]).toBe(3 * maxRow + 1);
    for (const squares of [1, 2, 5, maxRow]) expect(row(squares)).toHaveLength(3 * squares + 1);
  });

  test("tells the row the sticks make, wherever on the lattice and in whatever order", () => {
    expect(rowOf(row(1))).toBe(1);
    expect(rowOf(row(4))).toBe(4);
    expect(rowOf([...row(3)].reverse())).toBe(3);
    expect(rowOf(["3.2-4.2", "3.3-4.3", "3.2-3.3", "4.2-4.3"])).toBe(1);
  });

  test("tells no row of sticks that are not one, a stick more or fewer, or none", () => {
    expect(rowOf([])).toBeNull();
    expect(rowOf(["0.0-1.0"])).toBeNull();
    expect(rowOf(without(row(2), "1.0-1.1"))).toBeNull();
    expect(rowOf([...row(2), "2.0-3.0"])).toBeNull();
    // Seven sticks that are no two squares side by side: one square on another, and a square
    // with three sticks apart.
    expect(
      rowOf([
        ...across(0, 1, 0),
        ...across(0, 1, 1),
        ...across(0, 1, 2),
        ...upright(0, 0, 2),
        ...upright(1, 0, 2),
      ]),
    ).toBeNull();
    expect(rowOf([...row(1), "2.0-3.0", "2.1-3.1", "3.0-3.1"])).toBeNull();
  });

  test("gives the places a row still lacks, of the first row from the left the empty places hold", () => {
    const given = { across: 5, down: 2, lying: row(2), empty: without(row(4), ...row(2)) };
    const four = ["2.0-3.0", "2.1-3.1", "3.0-3.1", "3.0-4.0", "3.1-4.1", "4.0-4.1"];
    expect(grownRow(given, 4)).toEqual(four);
    expect(grownRow(given, 3)).toEqual(["2.0-3.0", "2.1-3.1", "3.0-3.1"]);
    expect(growsTo(given, 4)).toBe(true);
    // A square at 1.0 with room on both sides: the row reaching farthest left comes first.
    const middle = ["1.0-2.0", "1.1-2.1", "1.0-1.1", "2.0-2.1"];
    const both = { across: 5, down: 2, lying: middle, empty: without(row(4), ...middle) };
    expect(grownRow(both, 2)).toEqual(["0.0-0.1", "0.0-1.0", "0.1-1.1"]);
    for (const squares of [2, 5]) {
      expect(grownRow(given, squares), String(squares)).toBeNull();
      expect(growsTo(given, squares), String(squares)).toBe(false);
    }
    expect(grownRow({ ...given, lying: [] }, 4)).toBeNull();
  });
});

describe("the tally", () => {
  /** The places of square n of the key's row, from 1. */
  const square = (n: number): string[] => without(row(n), ...row(n - 1));
  const numbers = (given: readonly string[], lying: readonly string[]) =>
    tallyUnder(given, lying).map((tallied) => tallied.sticks);

  test("stands under each whole square of the row, from its left end", () => {
    expect(tallyUnder(row(2), row(2))).toEqual([
      { cell: "cell-0.0", sticks: 4 },
      { cell: "cell-1.0", sticks: 7 },
    ]);
    expect(numbers(row(2), row(3))).toEqual([4, 7, 10]);
    expect(numbers(row(2), row(4))).toEqual([4, 7, 10, 13]);
    expect(numbers(row(1), row(maxRow))).toEqual(tallyOf(maxRow));
    // A stick of a square not yet whole adds no number.
    expect(numbers(row(2), [...row(2), "2.0-3.0", "2.1-3.1"])).toEqual([4, 7]);
  });

  test("stands under no square past a gap, every square left of it to be whole", () => {
    expect(numbers(row(2), [...row(2), ...square(4)])).toEqual([4, 7]);
    expect(numbers(row(2), [...row(2), ...square(4), ...square(3)])).toEqual([4, 7, 10, 13]);
  });

  test("counts from the row's left end where squares are laid to its left", () => {
    const shifted = (names: readonly string[]) =>
      names.map((name) =>
        name.replace(
          /(\d+)\.(\d+)-(\d+)\.(\d+)/,
          (_, a, b, c, d) => `${+a + 2}.${b}-${+c + 2}.${d}`,
        ),
      );
    const given = shifted(row(1));
    expect(tallyUnder(given, given)).toEqual([{ cell: "cell-2.0", sticks: 4 }]);
    expect(tallyUnder(given, [...given, ...row(1)])).toEqual([{ cell: "cell-2.0", sticks: 4 }]);
    expect(tallyUnder(given, row(3))).toEqual([
      { cell: "cell-0.0", sticks: 4 },
      { cell: "cell-1.0", sticks: 7 },
      { cell: "cell-2.0", sticks: 10 },
    ]);
  });

  test("keeps to the row's own line of cells", () => {
    const below = [...across(0, 1, 2), "0.1-0.2", "1.1-1.2"];
    expect(numbers(row(1), [...row(1), ...below])).toEqual([4]);
  });

  test("is none where the sticks given are no row", () => {
    expect(tallyUnder(block, block)).toEqual([]);
  });

  test("is laid at each state of the key's notebook as the squares are laid", () => {
    const vector = JSON.parse(
      readFileSync(
        new URL("./vectors/matchsticks-lesson-key-notebook.json", import.meta.url),
        "utf8",
      ),
    ) as { scene: unknown; sequences: { move: Move }[][] };
    const scene = read(vector.scene);
    expect(scene.tally).toBe(true);
    const tallies = vector.sequences.map((sequence) => {
      let state = dots.start(scene);
      const laid = [tallyAt(scene, state).map((tallied) => tallied.sticks)];
      for (const { move } of sequence) {
        state = play(scene, state, move);
        laid.push(tallyAt(scene, state).map((tallied) => tallied.sticks));
      }
      return laid;
    });
    const two = [4, 7];
    const three = [4, 7, 10];
    const four = [4, 7, 10, 13];
    expect(tallies).toEqual([
      [two, two, two, three, three, three, four],
      [two, two, two, two, two, two, four],
    ]);
    expect(tallyAt(scene, dots.start(scene)).map((tallied) => tallied.cell)).toEqual([
      "cell-0.0",
      "cell-1.0",
    ]);
  });

  test("is laid where the scene asks it alone, and on a row given whole", () => {
    const plain = read(key);
    expect(plain.tally).toBe(false);
    expect(
      tallyAt(plain, play(plain, dots.start(plain), ...square(3).map((lay) => ({ lay })))),
    ).toEqual([]);
    const { empty: _, ...given } = key;
    const whole = read({ ...given, sticks: row(4), operations: { choose: {} }, tally: true });
    expect(tallyAt(whole, dots.start(whole)).map((tallied) => tallied.sticks)).toEqual([
      4, 7, 10, 13,
    ]);
  });

  test("is refused where it is not true, or beside no row of sticks asked", () => {
    const tally = (scene: object) => errorsOf(scene).filter((error) => error.path === "/tally");
    expect(tally({ ...key, tally: false })).toEqual([
      { path: "/tally", message: "true, or left out" },
    ]);
    const noRow = [
      {
        path: "/tally",
        message: "a goal that asks a row of sticks, under whose squares the tally stands",
      },
    ];
    expect(tally({ ...riddle, tally: true })).toEqual(noRow);
    const { goal: _, ...bare } = key;
    expect(tally({ ...bare, tally: true })).toEqual(noRow);
    expect(tally({ ...key, box: [7, 8], goal: { count: { of: "sticks" } }, tally: true })).toEqual(
      noRow,
    );
    // A goal not read is told its own errors, and the tally nothing.
    const unread = errorsOf({ ...key, goal: { count: { of: "sticks", row: 0 } }, tally: true });
    expect(unread.map((error) => error.path)).toEqual(["/goal/count/row"]);
  });
});

describe("the squares", () => {
  test("are the cells whose every side lies, and the big squares of several", () => {
    expect(squaresIn(block)).toEqual([
      ["cell-0.0"],
      ["cell-0.1"],
      ["cell-1.0"],
      ["cell-1.1"],
      ["cell-0.0", "cell-1.0", "cell-0.1", "cell-1.1"],
    ]);
  });

  test("lose every square a stick taken away was a side of", () => {
    // The stick between the two top squares: both are gone, and the big one stands.
    expect(squaresIn(without(block, "1.0-1.1"))).toEqual([
      ["cell-0.1"],
      ["cell-1.1"],
      ["cell-0.0", "cell-1.0", "cell-0.1", "cell-1.1"],
    ]);
    // An outer stick: its small square is open, and the big one has lost a side.
    expect(squaresIn(without(block, "0.0-1.0"))).toEqual([
      ["cell-0.1"],
      ["cell-1.0"],
      ["cell-1.1"],
    ]);
  });

  test("come small before big, whatever pieces the sticks cut", () => {
    // A big square that is one piece, at the left of two small ones.
    const sticks = [
      ...without(block, "0.1-1.1", "1.1-2.1", "1.0-1.1", "1.1-1.2"),
      ...across(2, 3, 0),
      ...across(2, 3, 1),
      ...across(2, 3, 2),
      ...upright(3, 0, 2),
    ];
    expect(squaresIn(sticks)).toEqual([
      ["cell-2.0"],
      ["cell-2.1"],
      ["cell-0.0", "cell-1.0", "cell-0.1", "cell-1.1"],
    ]);
  });

  test("are none of sticks that close nothing, and a stick that bounds nothing is left out", () => {
    expect(squaresIn(["0.0-1.0", "1.0-1.1"])).toEqual([]);
    expect(squaresIn([...row(1), "1.0-2.0"])).toEqual([["cell-0.0"]]);
    // Squares that touch at a corner alone are each a square, and no big one.
    expect(squaresIn([...row(1), "1.1-2.1", "1.2-2.2", "1.1-1.2", "2.1-2.2"])).toEqual([
      ["cell-0.0"],
      ["cell-1.1"],
    ]);
  });

  test("are not read of sticks one part of which lies inside a piece of another", () => {
    const ring = [...across(0, 3, 0), ...across(0, 3, 3), ...upright(0, 0, 3), ...upright(3, 0, 3)];
    const inner = ["1.1-2.1", "1.2-2.2", "1.1-1.2", "2.1-2.2"];
    expect(squaresIn(ring)).toEqual([
      [
        "cell-0.0",
        "cell-1.0",
        "cell-2.0",
        "cell-0.1",
        "cell-1.1",
        "cell-2.1",
        "cell-0.2",
        "cell-1.2",
        "cell-2.2",
      ],
    ]);
    expect(squaresIn([...ring, ...inner])).toEqual([
      {
        path: "/sticks",
        message: "a drawing no part of which lies inside a piece of another part",
      },
    ]);
    // Joined to the ring by one stick, the small square is a hole whose outline the piece round
    // it passes twice.
    expect(squaresIn([...ring, ...inner, "0.1-1.1"])).toEqual([
      {
        path: "/sticks",
        message: "a drawing each piece of which has an outline that passes no point twice",
      },
    ]);
  });

  test("stop at the limit of states they are counted within", () => {
    const errors: SceneError[] = [];
    const drawing = sticksDrawing(row(4), "/sticks", errors);
    if (drawing === undefined) throw new Error(JSON.stringify(errors));
    expect(squaresOf(drawing, 16, workLimit)).toHaveLength(4);
    expect(squaresOf(drawing, 15, workLimit)).toBeUndefined();
  });
});

describe("a scene of sticks", () => {
  test("is read in place of every other way to draw, with what its goal counts", () => {
    const scene = read(key);
    expect(scene.sticks).toEqual({ across: 5, down: 2, lying: key.sticks, empty: key.empty });
    expect(scene).toMatchObject({ lattice: null, bands: [], figures: null, counted: null });
    expect(scene.drawing.pieces).toEqual([]);
    expect([...scene.plays]).toEqual(["lay"]);
    expect(scene.goal).toEqual({ of: "sticks", row: 4 });
    expect(scene.stickCount).toEqual({ value: 13, witness: { tally: [4, 7, 10, 13] } });
    expect(read(riddle).goal).toEqual({ of: "square" });
    expect(read({ ...riddle, goal: { count: { of: "sticks" } }, box: [11, 12] }).goal).toEqual({
      of: "sticks",
      row: null,
    });
    // With no goal nothing is counted; a drawing has no sticks.
    const bare = { lattice: riddle.lattice, sticks: riddle.sticks };
    expect(read(bare)).toMatchObject({ goal: null, stickCount: null });
    expect(read({ points: { A: [0, 0], B: [4, 0] }, lines: [["A", "B"]] }).sticks).toBeNull();
  });

  test("stands beside no other way to draw", () => {
    const beside = "no member beside a lattice and its sticks";
    const line = { points: { A: [0, 0], B: [4, 0] }, lines: [["A", "B"]] };
    expect(errorsOf({ ...key, ...line, paper: { across: 1, down: 1 } })).toEqual([
      { path: "/points", message: beside },
      { path: "/lines", message: beside },
      { path: "/paper", message: beside },
    ]);
    expect(errorsOf({ sticks: key.sticks })).toEqual([
      { path: "", message: 'the member "lattice" is missing' },
    ]);
    expect(errorsOf({ lattice: key.lattice, empty: key.empty })).toEqual([
      { path: "", message: 'the member "sticks" is missing' },
    ]);
    // Beside bands the scene is one of bands, and the sticks are refused.
    const band = {
      id: "a",
      color: "red",
      corners: [
        [0, 0],
        [1, 0],
        [0, 1],
      ],
    };
    const banded = "no member beside a lattice and its bands";
    expect(
      errorsOf({
        lattice: { ...key.lattice, look: "pegs" },
        bands: [band],
        sticks: key.sticks,
        empty: key.empty,
      }),
    ).toEqual([
      { path: "/sticks", message: banded },
      { path: "/empty", message: banded },
    ]);
  });

  test("holds its operations to what it draws", () => {
    const pieces = "the pieces of a drawing or of a sheet of paper: a scene of sticks has none";
    const lay = "the scene's empty places or its text, on a place of which the operation lays";
    expect(errorsOf({ ...riddle, operations: { pick: {}, keep: {}, check: {} } })).toEqual([
      { path: "/operations/pick", message: pieces },
      { path: "/operations/keep", message: pieces },
      {
        path: "/operations/check",
        message: "the scene's bands, whose sides and corners the operation lays",
      },
    ]);
    const { empty: _, ...whole } = { ...riddle, sticks: block, operations: { lay: {} } };
    expect(errorsOf(whole)).toEqual([{ path: "/operations/lay", message: lay }]);
    expect(
      errorsOf({ points: { A: [0, 0], B: [4, 0] }, lines: [["A", "B"]], operations: { lay: {} } }),
    ).toEqual([{ path: "/operations/lay", message: lay }]);
    const { box: __, ...boxless } = riddle;
    expect(errorsOf(boxless)).toEqual([
      { path: "/operations/choose", message: "the scene's box, whose things the operation takes" },
    ]);
  });

  test("holds its goal to what it draws", () => {
    const goal = (count: object) => errorsOf({ ...riddle, goal: { count } });
    expect(goal({ of: "triangle" })).toEqual([
      {
        path: "/goal/count/of",
        message: "sticks or square: the count of sticks reads their squares alone",
      },
    ]);
    expect(goal({ of: "rectangle" })).toEqual([
      {
        path: "/goal/count/of",
        message: "sticks or square: the count of sticks reads their squares alone",
      },
    ]);
    expect(goal({ of: "square", in: "bands" })).toEqual([
      { path: "/goal/count/in", message: "the scene's bands, which a lattice holds" },
    ]);
    expect(goal({ of: "square", row: 2 })).toEqual([
      { path: "/goal/count/row", message: "a count of sticks, whose row it is" },
    ]);
    // No number makes a row of a count of squares, so one that is no number is told that alone.
    expect(goal({ of: "square", row: "x" })).toEqual([
      { path: "/goal/count/row", message: "a count of sticks, whose row it is" },
    ]);
    expect(goal({ of: "sticks", row: 0 })).toEqual([
      { path: "/goal/count/row", message: "a whole number from 1 to 33" },
    ]);
    expect(goal({ of: "sticks", row: 34 })).toEqual([
      { path: "/goal/count/row", message: "a whole number from 1 to 33" },
    ]);
    expect(goal({ of: "sticks", rows: 2 })).toEqual([
      { path: "/goal/count/rows", message: "no member of this name is allowed here" },
    ]);
    // Sticks are counted on a scene of sticks alone.
    const sticks = {
      path: "/goal/count/of",
      message: "the scene's sticks, which a lattice or a text holds",
    };
    expect(errorsOf({ paper: { across: 2, down: 1 }, goal: { count: { of: "sticks" } } })).toEqual([
      sticks,
    ]);
    const band = {
      id: "a",
      color: "red",
      corners: [
        [0, 0],
        [1, 0],
        [0, 1],
      ],
    };
    const fork = { lattice: { across: 3, down: 3, look: "pegs" }, bands: [band] };
    expect(errorsOf({ ...fork, goal: { count: { of: "sticks", in: "bands" } } })).toEqual([sticks]);
    expect(errorsOf({ ...fork, goal: { count: { of: "triangle", in: "bands", row: 2 } } })).toEqual(
      [{ path: "/goal/count/row", message: "a count of sticks, whose row it is" }],
    );
  });

  test("asks a row that grows from its sticks: a row of squares, of no more than asked", () => {
    const asked = (sticks: readonly string[], squares: number) =>
      errorsOf({
        lattice: { across: 6, down: 3 },
        sticks,
        goal: { count: { of: "sticks", row: squares } },
      });
    const refused = (squares: number) => [
      {
        path: "/goal/count/row",
        message: `the scene's sticks as a row of 1 to ${squares} squares side by side, which the row asked grows from`,
      },
    ];
    expect(asked(row(1), 5)).toEqual([]);
    expect(asked(row(4), 4)).toEqual([]);
    expect(asked(row(4), 3)).toEqual(refused(3));
    expect(asked(without(row(2), "1.0-1.1"), 4)).toEqual(refused(4));
    expect(asked(block, 4)).toEqual(refused(4));
    // A row refused for another reason is told that reason alone.
    expect(asked(["0.0-9.0"], 2)).toHaveLength(1);
    expect(asked(row(2), "x" as unknown as number)).toEqual([
      { path: "/goal/count/row", message: "a whole number from 1 to 33" },
    ]);
  });

  test("lays sticks under a row asked only where they can grow the row to it", () => {
    const laying = (sticks: readonly string[], empty: readonly string[], squares: number) =>
      errorsOf({
        lattice: { across: 6, down: 3 },
        sticks,
        empty,
        operations: { lay: {}, choose: {} },
        box: [0, 3 * squares + 1],
        goal: { count: { of: "sticks", row: squares } },
      });
    const refused = (squares: number) => [
      {
        path: "/operations/lay",
        message: `a row shorter than the ${squares} squares asked, and empty places that hold every place it still lacks: sticks laid grow the row`,
      },
    ];
    // The row of two in the middle of the lattice, and the places of a square on each side of it.
    const middle = [
      ...across(2, 4, 0),
      ...across(2, 4, 1),
      ...[2, 3, 4].flatMap((x) => upright(x, 0, 1)),
    ];
    const right = ["4.0-5.0", "4.1-5.1", "5.0-5.1"];
    const left = ["1.0-2.0", "1.1-2.1", "1.0-1.1"];
    expect(rowOf(middle)).toBe(2);
    expect(laying(middle, right, 3)).toEqual([]);
    expect(laying(middle, left, 3)).toEqual([]);
    expect(laying(middle, [...left, ...right], 4)).toEqual([]);
    // Places beyond those of the row are room to try, and take nothing from it.
    expect(laying(middle, [...right, "0.1-0.2"], 3)).toEqual([]);
    // A place of the row asked that is no empty place, on either side; a row that would run off the
    // lattice; and a row given whole, which no stick laid leaves a row.
    expect(laying(middle, right.slice(1), 3)).toEqual(refused(3));
    expect(laying(middle, [...left.slice(1), ...right.slice(1)], 3)).toEqual(refused(3));
    expect(laying(middle, [...left, ...right], 5)).toEqual(refused(5));
    expect(laying(middle, right, 2)).toEqual(refused(2));
    // A scene that lays no stick asks any row its sticks grow to.
    expect(
      errorsOf({
        lattice: { across: 6, down: 3 },
        sticks: middle,
        empty: right.slice(1),
        goal: { count: { of: "sticks", row: 3 } },
      }),
    ).toEqual([]);
  });

  test("refuses what the count does not hold, and a box that cannot hold the count", () => {
    const two = { lattice: { across: 8, down: 3 }, goal: squares };
    const rows = (n: number) => [
      ...across(0, n, 0),
      ...across(0, n, 1),
      ...across(0, n, 2),
      ...Array.from({ length: n + 1 }, (_, x) => upright(x, 0, 2)).flat(),
    ];
    expect(read({ ...two, sticks: rows(6) }).stickCount?.value).toBe(17);
    expect(errorsOf({ ...two, sticks: rows(7) })).toEqual([
      {
        path: "/goal/count",
        message: "a drawing whose sets of pieces the kind's limits hold, as the count reads each",
      },
    ]);
    // With no goal of squares nothing is cut, and the same sticks are read.
    expect(read({ lattice: two.lattice, sticks: rows(7) }).sticks?.lying).toHaveLength(37);
    expect(read({ ...two, sticks: rows(7), goal: { count: { of: "sticks" } } }).stickCount).toEqual(
      {
        value: 37,
        witness: inOrder(rows(7)),
      },
    );
    expect(
      errorsOf({ ...two, sticks: rows(7), goal: { count: { of: "sticks" } }, box: [19, 20] }),
    ).toEqual([{ path: "/box", message: "a box that holds the count" }]);
    expect(
      errorsOf({ ...two, sticks: rows(7), goal: { count: { of: "sticks" } }, box: [19, 37] }),
    ).toEqual([]);
    expect(errorsOf({ ...riddle, box: [2, 4] })).toEqual([
      { path: "/box", message: "a box that holds the count" },
    ]);
  });
});

describe("the moves of sticks", () => {
  const scene = read({ ...key, operations: { lay: {}, choose: {} } });
  const start = dots.start(scene);

  test("start with no stick laid and nothing chosen, a member for each operation played", () => {
    expect(start).toEqual({ laid: [], chosen: null });
    expect(dots.start(read(key))).toEqual({ laid: [] });
    expect(dots.start(read(riddle))).toEqual({ chosen: null });
  });

  test("lay a stick on an empty place, the places laid in one order whatever order they were laid in", () => {
    const one = play(scene, start, { lay: "3.0-3.1" });
    expect(one).toEqual({ laid: ["3.0-3.1"], chosen: null });
    expect(play(scene, one, { lay: "2.0-3.0" }, { choose: 13 }, { lay: "4.0-4.1" })).toEqual({
      laid: ["2.0-3.0", "3.0-3.1", "4.0-4.1"],
      chosen: 13,
    });
    expect(lyingAt(scene, one)).toEqual([...key.sticks, "3.0-3.1"]);
    expect(lyingAt(read(riddle), {})).toEqual(riddle.sticks);
  });

  test("are refused with the kind's codes", () => {
    const one = play(scene, start, { lay: "3.0-3.1" });
    expect(refusal(scene, one, { lay: "0.0-1.0" })).toBe("taken");
    expect(refusal(scene, one, { lay: "3.0-3.1" })).toBe("taken");
    for (const value of ["4.0-5.0", "0.1-0.2", "2.0-3.0-4.0", "", 3, null, ["2.0-3.0"], {}]) {
      expect(refusal(scene, one, { lay: value }), JSON.stringify(value)).toBe("no-place");
    }
    expect(refusal(scene, one, { lay: "2.0-3.0", choose: 13 })).toBe("not-a-move");
    expect(refusal(scene, one, { lays: "2.0-3.0" })).toBe("not-a-move");
    expect(refusal(scene, one, { pick: 1 })).toBe("op-not-in-scene");
    expect(refusal(read(riddle), {}, { lay: "1.0-1.1" })).toBe("op-not-in-scene");
    expect(refusal(scene, one, { choose: 11 })).toBe("not-in-box");
  });

  test("read a state from outside the kind: what is no empty place counts as none, a place twice once", () => {
    const outside = { laid: ["4.0-4.1", "0.0-1.0", "2.0-3.0", 7, "4.0-4.1", "x"], chosen: 11 };
    expect(laidPlaces(scene, outside as State)).toEqual(["2.0-3.0", "4.0-4.1"]);
    expect(laidPlaces(scene, { laid: "2.0-3.0" } as unknown as State)).toEqual([]);
    expect(laidPlaces(scene, null as unknown as State)).toEqual([]);
    expect(laidPlaces(read(riddle), { laid: ["1.0-1.1"] })).toEqual([]);
    expect(play(scene, outside as State, { lay: "3.0-3.1" })).toEqual({
      laid: ["2.0-3.0", "3.0-3.1", "4.0-4.1"],
      chosen: null,
    });
    // A drawing has no place and no stick.
    const line = read({ points: { A: [0, 0], B: [4, 0] }, lines: [["A", "B"]] });
    expect(laidPlaces(line, { laid: ["2.0-3.0"] })).toEqual([]);
    expect(lyingAt(line, {})).toEqual([]);
  });

  test("are listed for the solver: each empty place with no stick laid, by its name, then each number", () => {
    expect(dots.moves(scene, start)).toEqual([
      { lay: "2.0-3.0" },
      { lay: "2.1-3.1" },
      { lay: "3.0-3.1" },
      { lay: "3.0-4.0" },
      { lay: "3.1-4.1" },
      { lay: "4.0-4.1" },
      { choose: 10 },
      { choose: 12 },
      { choose: 13 },
      { choose: 16 },
    ]);
    const some = play(scene, start, { lay: "3.0-3.1" }, { lay: "2.0-3.0" });
    expect(dots.moves(scene, some).filter((move) => "lay" in move)).toEqual([
      { lay: "2.1-3.1" },
      { lay: "3.0-4.0" },
      { lay: "3.1-4.1" },
      { lay: "4.0-4.1" },
    ]);
    expect(dots.moves(read(riddle), {})).toEqual([2, 3, 4, 5].map((choose) => ({ choose })));
  });
});

describe("the goal of sticks", () => {
  const lays = ["2.0-3.0", "2.1-3.1", "3.0-3.1", "3.0-4.0", "3.1-4.1", "4.0-4.1"];

  test("of a row is met where the sticks laid have grown the row asked, and no sooner", () => {
    const scene = read(key);
    let state = dots.start(scene);
    for (const place of lays) {
      expect(dots.meets(scene, state)).toBe(false);
      state = play(scene, state, { lay: place });
    }
    expect(state).toEqual({ laid: lays });
    expect(dots.meets(scene, state)).toBe(true);
    // Three squares are no row of four, and no row of two is met by the sticks it is given.
    const three = { ...key, goal: { count: { of: "sticks", row: 3 } }, box: [10, 13] };
    expect(dots.meets(read(three), state)).toBe(false);
    expect(dots.meets(read(three), { laid: lays.slice(0, 3) })).toBe(true);
    const whole = { ...key, goal: { count: { of: "sticks", row: 2 } }, box: [7, 13] };
    const two = read({ ...whole, operations: { choose: {} } });
    expect(dots.meets(two, dots.start(two))).toBe(false);
    expect(dots.meets(two, { laid: lays.slice(0, 1) })).toBe(false);
    expect(dots.meets(two, { chosen: 7 })).toBe(true);
  });

  test("is met where the number chosen is the count, whatever is laid", () => {
    const scene = read({ ...key, operations: { lay: {}, choose: {} } });
    const start = dots.start(scene);
    expect(dots.meets(scene, play(scene, start, { choose: 13 }))).toBe(true);
    expect(dots.meets(scene, play(scene, start, { choose: 16 }))).toBe(false);
    expect(dots.meets(scene, play(scene, start, { lay: "3.0-3.1" }, { choose: 13 }))).toBe(true);
    const whole = play(scene, start, ...lays.map((lay) => ({ lay })), { choose: 16 });
    expect(dots.meets(scene, whole)).toBe(true);
    const guess = read(riddle);
    expect(dots.meets(guess, { chosen: 3 })).toBe(true);
    expect(dots.meets(guess, { chosen: 4 })).toBe(false);
  });

  test("gives its key read off the sticks the scene gives, with the kind's witness", () => {
    expect(proofJson(prove(dots, key, "0"))).toEqual({
      key: 13,
      asks: "value",
      witness: { tally: [4, 7, 10, 13] },
    });
    expect(proofJson(prove(dots, riddle, "0"))).toEqual({
      key: 3,
      asks: "value",
      witness: {
        squares: [["cell-0.1"], ["cell-1.1"], ["cell-0.0", "cell-1.0", "cell-0.1", "cell-1.1"]],
      },
    });
    const counted = { ...riddle, box: [10, 11, 12], goal: { count: { of: "sticks" } } };
    expect(proofJson(prove(dots, counted, "0"))).toEqual({
      key: 11,
      asks: "value",
      witness: inOrder(riddle.sticks),
    });
  });

  test("gives the same key whatever the scene plays, and whatever is laid", () => {
    const { box: _, operations: __, ...bare } = riddle;
    for (const scene of [bare, { ...riddle, operations: { lay: {}, choose: {} } }]) {
      expect(proofJson(prove(dots, scene, "0"))).toMatchObject({ key: 3 });
    }
    // The stick laid back makes five squares lie, and the goal is still met by 3.
    const scene = read({ ...riddle, operations: { lay: {}, choose: {} } });
    const laid = play(scene, dots.start(scene), { lay: "1.0-1.1" });
    expect(dots.meets(scene, play(scene, laid, { choose: 3 }))).toBe(true);
    expect(dots.meets(scene, play(scene, laid, { choose: 5 }))).toBe(false);
  });
});

describe("the limits of sticks", () => {
  /** A square with room for a row of so many more, a stick laid and no box. */
  const room = (more: number) => ({
    lattice: { across: more + 2, down: 2 },
    sticks: row(1),
    empty: without(row(more + 1), ...row(1)),
    operations: { lay: {} },
    goal: { count: { of: "sticks", row: more + 1 } },
  });

  test("hold the lesson's key, a state for every set of its six empty places", () => {
    const graph = stateGraph(dots, key, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(64);
    expect(graph.ok && graph.graph.nodes.filter((node) => node.goal)).toHaveLength(1);
    // The fewest taps from the scene as given are its six empty places.
    expect(graph.ok && graph.graph.nodes[0]?.distance).toBe(6);
  });

  test("hold a row that grows by four squares, twelve empty places, and not by five", {
    timeout: 60_000,
  }, () => {
    const four = stateGraph(dots, room(4), "0");
    expect(four.ok && four.graph.nodes.length).toBe(2 ** 12);
    expect(four.ok && four.graph.work).toBeLessThan(workLimit);
    expect(proofJson(prove(dots, room(4), "0"))).toMatchObject({ key: 16, asks: "value" });
    expect(stateGraph(dots, room(5), "0")).toMatchObject({ ok: false, passes: "states" });
    // The count is read off the scene all the same; the scene's own graph gives no proof.
    expect(read(room(5)).stickCount?.value).toBe(19);
    expect(proofJson(prove(dots, room(5), "0"))).toEqual({ undecided: "limit" });
  });

  test("hold nine empty places beside a box of four with the choice, and not ten", () => {
    const boxed = (more: number) => ({
      lattice: { across: 5, down: 2 },
      sticks: row(1),
      empty: without(row(4), ...row(1)).slice(0, more),
      box: [10, 12, 13, 16],
      operations: { lay: {}, choose: {} },
      goal: { count: { of: "sticks", row: 4 } },
    });
    const nine = stateGraph(dots, boxed(9), "0");
    expect(nine.ok && nine.graph.nodes.length).toBe(2 ** 9 * 5);
    expect(nine.ok && nine.graph.work).toBeLessThan(workLimit);
    expect(2 ** 10 * 5).toBeGreaterThan(limit);
  });
});
