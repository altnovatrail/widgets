import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import { byPieces, copiesPart, copyPart, maxKeptPieces, newCopyPart } from "./copies.ts";
import { figuresOf } from "./count.ts";
import handles from "./dots.handles.json" with { type: "json" };
import { dots, limit, workLimit } from "./index.ts";
import {
  checkedOf,
  checks,
  chosenOf,
  keptOf,
  type Move,
  pickedOf,
  type Scene,
  type State,
} from "./kind.ts";
import { boxPart, piecePart } from "./scene.ts";
import { dotsSchema, schemaId, version } from "./schema.ts";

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

// The key of the lesson on counting figures: a big triangle and two lines from its top to its
// bottom side, the row of options under it.
const key = {
  points: { T: [6, 0], A: [0, 9], P: [4, 9], Q: [8, 9], B: [12, 9] },
  lines: [
    ["T", "A"],
    ["T", "P"],
    ["T", "Q"],
    ["T", "B"],
    ["A", "P", "Q", "B"],
  ],
  box: [3, 5, 6, 7],
  operations: { pick: {}, choose: {} },
  goal: { count: { of: "triangle" } },
};

// Its riddle: Tom's flag, a square with a line from each corner to the corner across.
const flag = {
  points: { A: [0, 0], B: [8, 0], C: [8, 8], D: [0, 8], O: [4, 4] },
  lines: [
    ["A", "B"],
    ["B", "C"],
    ["C", "D"],
    ["D", "A"],
    ["A", "O", "C"],
    ["B", "O", "D"],
  ],
  box: [4, 6, 8],
  operations: { choose: {} },
  goal: { count: { of: "triangle" } },
};

// Step 4 of the key: each triangle kept on a copy of its own.
const notebook = { ...key, operations: { pick: {}, keep: {}, choose: {} } };

// The task green-strip: three cells of squared paper in a row.
const greenStrip = { paper: { across: 3, down: 1 }, goal: { count: { of: "square" } } };

// The fork of the lesson: four rubber bands on pegs, A upright, B long, C on its corner and D
// leaning with no square corner.
const fork = {
  lattice: { across: 10, down: 5, look: "pegs" },
  bands: [
    {
      id: "a",
      color: "red",
      corners: [
        [0, 0],
        [2, 0],
        [2, 2],
        [0, 2],
      ],
    },
    {
      id: "b",
      color: "blue",
      corners: [
        [3, 0],
        [6, 0],
        [6, 1],
        [3, 1],
      ],
    },
    {
      id: "c",
      color: "green",
      corners: [
        [8, 0],
        [9, 1],
        [8, 2],
        [7, 1],
      ],
    },
    {
      id: "d",
      color: "orange",
      corners: [
        [1, 3],
        [3, 3],
        [4, 4],
        [2, 4],
      ],
    },
  ],
  operations: { check: {} },
  goal: { count: { of: "square", in: "bands" } },
};

// The fork with the row of options under it, as a task of bands lays its key and traps.
const boxed = { ...fork, box: [1, 2, 3], operations: { check: {}, choose: {} } };

// The key of the lesson on matchstick shapes: two squares of sticks side by side on a lattice of
// points, the places of two more empty.
const sticks = {
  lattice: { across: 5, down: 2 },
  sticks: ["0.0-1.0", "1.0-2.0", "0.1-1.1", "1.1-2.1", "0.0-0.1", "1.0-1.1", "2.0-2.1"],
  empty: ["2.0-3.0", "3.0-4.0", "2.1-3.1", "3.1-4.1", "3.0-3.1", "4.0-4.1"],
  box: [10, 12, 13, 16],
  operations: { lay: {} },
  goal: { count: { of: "sticks", row: 4 } },
};

// The moves that keep a copy of the pieces, from a state with nothing shaded.
const copy = (...pieces: number[]): Move[] => [...pieces.map((pick) => ({ pick })), { keep: {} }];

// A scene with one member left out.
const without = (scene: object, member: string) =>
  Object.fromEntries(Object.entries(scene).filter(([name]) => name !== member));

// A strip of cells side by side, each a piece.
function strip(cells: number) {
  const along = (row: string) => Array.from({ length: cells + 1 }, (_, i) => `${row}${i}`);
  return {
    points: Object.fromEntries(
      along("A").flatMap((a, i) => [
        [a, [i, 0]],
        [`B${i}`, [i, 1]],
      ]),
    ),
    lines: [along("A"), along("B"), ...along("A").map((a, i) => [a, `B${i}`])],
  };
}

describe("the reading", () => {
  test("gives the drawing, the box, the operations and the goal, and counts the goal's figures", () => {
    const scene = read(key);
    expect(scene.drawing.pieces).toHaveLength(3);
    expect(scene.box).toEqual([3, 5, 6, 7]);
    expect([...scene.plays]).toEqual(["pick", "choose"]);
    expect([...read(notebook).plays]).toEqual(["pick", "keep", "choose"]);
    expect(scene.goal).toEqual({ of: "triangle" });
    expect(scene.figures).toHaveLength(6);
    expect(read(without(without(without(key, "box"), "operations"), "goal"))).toMatchObject({
      box: [],
      goal: null,
      figures: null,
    });
  });

  test("names a piece and a number of the box by their parts", () => {
    expect([piecePart(2), boxPart(6), boxPart(0)]).toEqual(["piece-2", "box-6", "box-0"]);
  });

  test("names the line of copies, its empty copy and a copy kept by their parts", () => {
    expect([copiesPart, newCopyPart, copyPart([2]), copyPart([1, 2, 10])]).toEqual([
      "copies",
      "copy-new",
      "copy:2",
      "copy:1.2.10",
    ]);
  });

  test("keeps copies only on a drawing whose every copy is a part by the widget protocol's ID", () => {
    const common = new URL("../../widget-protocol/schemas/common.schema.json", import.meta.url);
    const { $defs } = JSON.parse(readFileSync(common, "utf8")) as {
      $defs: { part_id: { pattern: string } };
    };
    const partId = new RegExp($defs.part_id.pattern);
    const first = (count: number) => Array.from({ length: count }, (_, i) => i + 1);
    // The copy of every piece is the longest ID; of 24 pieces, 23 of them pass it too.
    expect(copyPart(first(maxKeptPieces))).toMatch(partId);
    expect(copyPart(first(maxKeptPieces + 1))).not.toMatch(partId);
    expect(copyPart(first(maxKeptPieces + 1).slice(1))).not.toMatch(partId);
    // A sheet of four cells by six, with one left out and whole.
    const sheet = (out: number[][]) => ({
      paper: { across: 4, down: 6, out },
      operations: { pick: {}, keep: {} },
    });
    const most = read(sheet([[3, 5]]));
    expect(most.drawing.pieces).toHaveLength(maxKeptPieces);
    const all = play(most, dots.start(most), ...copy(...first(maxKeptPieces)));
    expect(all.kept).toEqual([first(maxKeptPieces)]);
    expect(errorsOf(sheet([]))).toEqual([
      {
        path: "/operations/keep",
        message: "a drawing of at most 23 pieces, a copy of which is a part by its ID",
      },
    ]);
    // With no copies kept, the whole sheet is read.
    expect(read({ ...sheet([]), operations: { pick: {} } }).drawing.pieces).toHaveLength(24);
  });

  test("reads a sheet of squared paper in place of the points and the lines", () => {
    const scene = read(greenStrip);
    expect(scene.drawing.pieces).toHaveLength(3);
    expect(scene.figures?.map((figure) => figure.pieces)).toEqual([[1], [2], [3]]);
    expect(errorsOf({ ...greenStrip, paper: { across: 3 } })).toEqual([
      { path: "/paper", message: 'the member "down" is missing' },
    ]);
    expect(errorsOf({ ...greenStrip, points: key.points, lines: key.lines })).toEqual([
      { path: "/points", message: "no member beside a sheet of paper" },
      { path: "/lines", message: "no member beside a sheet of paper" },
    ]);
    // A sheet refused beside them is refused too, each at its place.
    expect(errorsOf({ paper: { across: 0, down: 1 }, lines: key.lines })).toEqual([
      { path: "/lines", message: "no member beside a sheet of paper" },
      { path: "/paper/across", message: "a whole number from 1 to 12" },
    ]);
  });

  test("refuses what the schema says, at its place", () => {
    expect(errorsOf([])).toEqual([{ path: "", message: "an object" }]);
    expect(errorsOf({})).toEqual([
      { path: "", message: 'the member "points" is missing' },
      { path: "", message: 'the member "lines" is missing' },
    ]);
    expect(errorsOf({ points: key.points })).toEqual([
      { path: "", message: 'the member "lines" is missing' },
    ]);
    expect(errorsOf({ ...without(key, "box"), operations: { keep: {} } })).toEqual([
      { path: "/operations/keep", message: "the operation pick, whose pieces shaded a copy keeps" },
    ]);
    // A pick that is refused is named at its own place alone.
    expect(errorsOf({ ...key, operations: { pick: 1, keep: {} } })).toEqual([
      { path: "/operations/pick", message: "an object" },
    ]);
    expect(errorsOf({ ...key, more: 1 })).toEqual([
      { path: "/more", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ ...key, box: [6, 10001] })).toEqual([
      { path: "/box/1", message: "a whole number from 0 to 10000" },
    ]);
    expect(errorsOf({ ...key, box: [1, 2, 3, 4, 5, 6, 7] })).toEqual([
      { path: "/box", message: "an array of 2 to 6 items" },
    ]);
    expect(errorsOf({ ...key, box: [6, 3, 6] })).toEqual([
      { path: "/box/2", message: "a number the box holds once" },
    ]);
    expect(errorsOf({ ...key, operations: ["pick"] })).toEqual([
      { path: "/operations", message: "an object" },
    ]);
    expect(errorsOf({ ...key, operations: { pick: true } })).toEqual([
      { path: "/operations/pick", message: "an object" },
    ]);
    expect(errorsOf({ ...key, goal: "count" })).toEqual([{ path: "/goal", message: "an object" }]);
    expect(errorsOf({ ...key, goal: {} })).toEqual([
      {
        path: "/goal",
        message:
          'one member: "count", "move-one", "move-two", "reach", "perimeter", "side-length", "shorts", "round", "rectangle", "area", "pairs", "one-stroke", "ends", "odd", "strokes", "perimeters", "cut", "whole", "lines", "possible", "wanted", "angle", "side", "equal-sides", "prolong", "carry", "difference", "times", "parallel", "tip", "drawn-line", "compare", "fitted", "way", "pieces", "written"',
      },
    ]);
    expect(errorsOf({ ...key, goal: { count: {} } })).toEqual([
      { path: "/goal/count", message: 'the member "of" is missing' },
    ]);
    expect(errorsOf({ ...key, goal: { count: { of: "triangle", into: "bands" } } })).toEqual([
      { path: "/goal/count/into", message: "no member of this name is allowed here" },
    ]);
    const sized = (sizes: unknown) => ({ ...key, goal: { count: { of: "triangle", sizes } } });
    expect(errorsOf(sized([]))).toEqual([
      { path: "/goal/count/sizes", message: "an array of 1 to 24 items" },
    ]);
    expect(errorsOf(sized(2))).toEqual([
      { path: "/goal/count/sizes", message: "an array of 1 to 24 items" },
    ]);
    expect(errorsOf(sized([1, 0]))).toEqual([
      { path: "/goal/count/sizes/1", message: "a whole number from 1 to 24" },
    ]);
    expect(errorsOf(sized([2, 1, 2]))).toEqual([
      { path: "/goal/count/sizes/2", message: "a size the list holds once" },
    ]);
  });

  test("reads a lattice and its bands in place of every other way to draw", () => {
    const scene = read(fork);
    expect(scene.lattice).toEqual(fork.lattice);
    expect(scene.bands.map((band) => band.id)).toEqual(["a", "b", "c", "d"]);
    expect(scene.drawing).toMatchObject({ points: [], lines: [], stretches: [], pieces: [] });
    expect([...scene.plays]).toEqual(["check"]);
    expect(scene).toMatchObject({ goal: { of: "square" }, figures: null, counted: ["a", "c"] });
    expect(read(without(fork, "goal"))).toMatchObject({ goal: null, figures: null, counted: null });
    // A drawing has no lattice, no band and nothing counted among bands.
    expect(read(key)).toMatchObject({ lattice: null, bands: [], counted: null });
    const beside = "no member beside a lattice and its bands";
    expect(errorsOf({ ...fork, points: key.points, lines: key.lines, paper: {} })).toEqual([
      { path: "/points", message: beside },
      { path: "/lines", message: beside },
      { path: "/paper", message: beside },
    ]);
    // A lattice that says neither bands nor sticks is told that, and nothing of either alone.
    expect(errorsOf(without(fork, "bands"))).toEqual([
      { path: "", message: 'the member "bands" or "sticks" is missing' },
    ]);
    expect(
      errorsOf({
        lattice: fork.lattice,
        paper: greenStrip.paper,
        operations: { pick: {}, check: {}, lay: {} },
        goal: { count: { of: "sticks" } },
      }),
    ).toEqual([
      { path: "/paper", message: "no member beside a lattice and its bands or sticks" },
      { path: "", message: 'the member "bands" or "sticks" is missing' },
      {
        path: "/operations/pick",
        message: "the pieces of a drawing or of a sheet of paper: a scene on a lattice has none",
      },
    ]);
    expect(errorsOf({ ...without(fork, "lattice"), paper: greenStrip.paper })).toEqual([
      { path: "/paper", message: beside },
      { path: "", message: 'the member "lattice" is missing' },
    ]);
  });

  test("holds the operations and the goal of a scene to what it draws", () => {
    const pieces = "the pieces of a drawing or of a sheet of paper: a scene of bands has none";
    expect(errorsOf({ ...fork, operations: { pick: {}, keep: {}, check: {} } })).toEqual([
      { path: "/operations/pick", message: pieces },
      { path: "/operations/keep", message: pieces },
    ]);
    // Copies alone are told the same, not to shade pieces a scene of bands has none of.
    expect(errorsOf({ ...fork, operations: { keep: {} } })).toEqual([
      { path: "/operations/keep", message: pieces },
    ]);
    // A check lays what makes a square, so it stands beside a count of squares or no goal.
    const triangles = { count: { of: "triangle", in: "bands" } };
    expect(errorsOf({ ...fork, goal: triangles })).toEqual([
      {
        path: "/operations/check",
        message: "a goal of squares, or none: a check lays what makes a band a square",
      },
    ]);
    expect(read({ ...without(fork, "operations"), goal: triangles }).counted).toEqual([]);
    expect([...read(without(fork, "goal")).plays]).toEqual(["check"]);
    expect(errorsOf({ ...key, operations: { check: {} } })).toEqual([
      {
        path: "/operations/check",
        message: "the scene's bands, whose sides and corners the operation lays",
      },
    ]);
    expect(errorsOf({ ...fork, goal: { count: { of: "square" } } })).toEqual([
      { path: "/goal/count", message: 'the member "in", "bands": a scene of bands counts them' },
    ]);
    expect(errorsOf({ ...key, goal: { count: { of: "triangle", in: "bands" } } })).toEqual([
      { path: "/goal/count/in", message: "the scene's bands, which a lattice holds" },
    ]);
    for (const scene of [key, fork]) {
      expect(errorsOf({ ...scene, goal: { count: { of: "square", in: "pieces" } } })).toEqual([
        { path: "/goal/count/in", message: '"bands", where the bands are counted' },
      ]);
    }
    // A scene of bands whose bands are refused is still a scene of bands to its goal.
    expect(errorsOf({ ...fork, bands: [], goal: { count: { of: "square" } } })).toEqual([
      { path: "/bands", message: "an array of 1 to 6 items" },
      { path: "/goal/count", message: 'the member "in", "bands": a scene of bands counts them' },
    ]);
    expect(errorsOf({ ...boxed, box: [1, 3] })).toEqual([
      { path: "/box", message: "a box that holds the count" },
    ]);
    // Sizes count the figures of a drawing, which are sets of pieces: bands and sticks have none.
    expect(
      errorsOf({ ...fork, goal: { count: { of: "square", in: "bands", sizes: [1] } } }),
    ).toEqual([
      {
        path: "/goal/count/sizes",
        message: "a drawing of lines or a sheet of paper, whose figures are pieces",
      },
    ]);
    expect(errorsOf({ ...sticks, goal: { count: { of: "sticks", row: 4, sizes: [1] } } })).toEqual([
      { path: "/goal/count/sizes", message: "a count of figures, whose pieces it counts" },
    ]);
    expect(
      errorsOf({ ...sticks, box: [3], goal: { count: { of: "square", sizes: [1] } } }),
    ).toContainEqual({
      path: "/goal/count/sizes",
      message: "a drawing of lines or a sheet of paper, whose figures are pieces",
    });
  });

  test("refuses what the schema cannot say", () => {
    expect(errorsOf({ ...key, box: [3, 5, 7] })).toEqual([
      { path: "/box", message: "a box that holds the count" },
    ]);
    // A triangle cut in six from its top holds 21 triangles, past a first year's numbers: a box
    // of a second year's holds them, and one that lacks them is refused.
    const base = ["A", "B", "C", "D", "E", "F", "G"];
    const fan = {
      points: { T: [6, 0], ...Object.fromEntries(base.map((name, i) => [name, [2 * i, 9]])) },
      lines: [...base.map((name) => ["T", name]), base],
      goal: { count: { of: "triangle" } },
    };
    expect(read(fan).figures).toHaveLength(21);
    expect(errorsOf({ ...fan, box: [9, 21] })).toEqual([]);
    expect(errorsOf({ ...fan, box: [9, 20] })).toEqual([
      { path: "/box", message: "a box that holds the count" },
    ]);
    expect(errorsOf({ ...strip(13), goal: { count: { of: "square" } } })).toEqual([
      {
        path: "/goal/count",
        message: "a drawing whose sets of pieces the kind's limits hold, as the count reads each",
      },
    ]);
    // With no goal nothing is counted, and the same drawing is read.
    expect(read(strip(13)).drawing.pieces).toHaveLength(13);
    // The key's triangles are of one, two and three pieces: a size of four counts none.
    expect(errorsOf({ ...key, goal: { count: { of: "triangle", sizes: [4, 1] } } })).toEqual([
      {
        path: "/goal/count/sizes/0",
        message: "a size of which the drawing holds a figure: none is made of 4 pieces",
      },
    ]);
  });
});

describe("the count", () => {
  test("lists the figures in order: by size, then by their pieces", () => {
    const scene = read(key);
    expect(scene.figures).toEqual([
      { pieces: [1], corners: ["T", "P", "A"] },
      { pieces: [2], corners: ["T", "Q", "P"] },
      { pieces: [3], corners: ["T", "B", "Q"] },
      { pieces: [1, 2], corners: ["T", "Q", "A"] },
      { pieces: [2, 3], corners: ["T", "B", "P"] },
      { pieces: [1, 2, 3], corners: ["T", "B", "A"] },
    ]);
    expect(read(flag).figures?.map((figure) => figure.pieces.join("+"))).toEqual([
      "1",
      "2",
      "3",
      "4",
      "1+2",
      "1+3",
      "2+4",
      "3+4",
    ]);
  });

  test("is of the shape asked alone, and none where the drawing holds none", () => {
    const squares = read({ ...flag, box: [0, 1, 2], goal: { count: { of: "square" } } });
    expect(squares.figures).toEqual([{ pieces: [1, 2, 3, 4], corners: ["A", "B", "C", "D"] }]);
    const line = read({
      points: { A: [0, 0], B: [4, 0] },
      lines: [["A", "B"]],
      goal: { count: { of: "triangle" } },
    });
    expect(line.figures).toEqual([]);
  });

  test("stops at the limit of states or of work it is given", () => {
    const { drawing } = read(strip(4));
    expect(figuresOf(drawing, "square", 16, workLimit)).toHaveLength(4);
    expect(figuresOf(drawing, "square", 15, workLimit)).toBeUndefined();
    expect(figuresOf(drawing, "square", limit, 1_000)).toBeUndefined();
  });

  // The topic's tasks of lines, each with its own key (tasks at 0e6a341 of modules).
  test.each([
    ["square-corner-line", 2],
    ["house-wall-line", 3],
    ["line-across", 2],
    ["long-shape-middle-line", 2],
    ["middles-joined", 5],
    ["triangle-cut-two-ways", 6],
    ["two-lines-cross", 8],
    ["v-and-middle-line", 5],
    ["four-cells-long-line", 6],
    ["turned-square", 6],
    ["squares-inside-squares", 3],
  ])("of the task figure-counting-%s is the task's key, %i", (name, taskKey) => {
    const file = new URL(`./vectors/figure-counting-${name}.json`, import.meta.url);
    const vector = JSON.parse(readFileSync(file, "utf8")) as { scene: unknown };
    expect(proofJson(prove(dots, vector.scene, "0"))).toMatchObject({
      key: taskKey,
      asks: "value",
    });
  });
});

describe("the moves", () => {
  const scene = read(key);
  const start = dots.start(scene);

  test("start with nothing shaded and nothing chosen, a member for each operation played", () => {
    expect(start).toEqual({ picked: [], chosen: null });
    expect(dots.start(read(flag))).toEqual({ chosen: null });
    expect(dots.start(read(without(key, "operations")))).toEqual({});
    expect(dots.start(read(notebook))).toEqual({ picked: [], kept: [], chosen: null });
  });

  test("shade a piece and let it go, the pieces shaded ascending whatever the order of taps", () => {
    const two = play(scene, start, { pick: 3 }, { pick: 1 });
    expect(two).toEqual({ picked: [1, 3], chosen: null });
    expect(play(scene, two, { pick: 3 })).toEqual({ picked: [1], chosen: null });
    expect(play(scene, start, { pick: 1 }, { pick: 3 })).toEqual(two);
  });

  test("choose a number, another in its place, and let the one chosen go", () => {
    const five = play(scene, start, { pick: 2 }, { choose: 5 });
    expect(five).toEqual({ picked: [2], chosen: 5 });
    expect(play(scene, five, { choose: 6 })).toEqual({ picked: [2], chosen: 6 });
    expect(play(scene, five, { choose: 5 })).toEqual({ picked: [2], chosen: null });
  });

  test("keep the pieces shaded as a copy and let them go, the copies in one order whatever order they were kept in", () => {
    const book = read(notebook);
    const one = play(book, dots.start(book), { pick: 2 }, { pick: 1 }, { keep: {} });
    expect(one).toEqual({ picked: [], kept: [[1, 2]], chosen: null });
    const three = play(book, one, ...copy(2), ...copy(1));
    expect(three).toEqual({ picked: [], kept: [[1], [1, 2], [2]], chosen: null });
    expect(play(book, dots.start(book), ...copy(1), ...copy(2), ...copy(1, 2))).toEqual(three);
    // A set of pieces that makes no figure is kept all the same.
    expect(play(book, three, ...copy(3, 1)).kept).toEqual([[1], [1, 2], [1, 3], [2]]);
  });

  test("let a copy go, by its pieces as the state holds them, and nothing else", () => {
    const book = read(notebook);
    const kept = play(
      book,
      dots.start(book),
      ...copy(1),
      ...copy(1, 3),
      { pick: 2 },
      { choose: 5 },
    );
    expect(kept).toEqual({ picked: [2], kept: [[1], [1, 3]], chosen: 5 });
    expect(play(book, kept, { drop: [1, 3] })).toEqual({ picked: [2], kept: [[1]], chosen: 5 });
    expect(play(book, kept, { drop: [1] }, { drop: [1, 3] })).toEqual({
      picked: [2],
      kept: [],
      chosen: 5,
    });
  });

  test("order the copies by their pieces, the shorter of two that begin alike first", () => {
    const copies = [[2, 3], [10], [1, 2, 3], [2], [1], [1, 2], [3]];
    expect(copies.sort(byPieces)).toEqual([[1], [1, 2], [1, 2, 3], [2], [2, 3], [3], [10]]);
  });

  test("refuse a copy with the kind's codes", () => {
    const book = read(notebook);
    const empty = dots.start(book);
    expect(refusal(book, empty, { keep: {} })).toBe("none-picked");
    const kept = play(book, empty, ...copy(1, 2), { pick: 1 }, { pick: 2 });
    expect(refusal(book, kept, { keep: {} })).toBe("kept");
    for (const parameter of [null, 1, [], [1], { pieces: [1] }]) {
      expect(refusal(book, kept, { keep: parameter }), JSON.stringify(parameter)).toBe(
        "not-a-move",
      );
    }
    for (const one of [[1], [2, 1], [1, 2, 3], [], [1, "2"], 1, "1.2", null, { 0: 1, 1: 2 }]) {
      expect(refusal(book, kept, { drop: one }), JSON.stringify(one)).toBe("no-copy");
    }
    expect(refusal(book, kept, { keep: {}, drop: [1, 2] })).toBe("not-a-move");
    // A scene that keeps no copies plays neither move of the operation.
    expect(refusal(scene, start, { keep: {} })).toBe("op-not-in-scene");
    expect(refusal(scene, start, { drop: [1] })).toBe("op-not-in-scene");
  });

  test("are refused with the kind's codes", () => {
    for (const move of [null, 3, "pick", [], {}, { pick: 1, choose: 3 }, { shade: 1 }]) {
      expect(refusal(scene, start, move), JSON.stringify(move)).toBe("not-a-move");
    }
    for (const piece of [0, 4, -1, 1.5, "1", null, [1]]) {
      expect(refusal(scene, start, { pick: piece }), JSON.stringify(piece)).toBe("no-piece");
    }
    for (const number of [4, 0, "6", null]) {
      expect(refusal(scene, start, { choose: number }), JSON.stringify(number)).toBe("not-in-box");
    }
    const riddle = read(flag);
    expect(refusal(riddle, dots.start(riddle), { pick: 1 })).toBe("op-not-in-scene");
    const picks = read({ ...without(key, "box"), operations: { pick: {} } });
    expect(refusal(picks, dots.start(picks), { choose: 6 })).toBe("op-not-in-scene");
  });

  test("read a state from outside the kind: what is no piece or no number of the box counts as none", () => {
    const outside = { picked: [3, "2", 1, 9, 3, 1.5], chosen: 4 } as unknown as State;
    expect(pickedOf(scene, outside)).toEqual([1, 3]);
    expect(chosenOf(scene, outside)).toBeNull();
    expect(play(scene, outside, { pick: 2 })).toEqual({ picked: [1, 2, 3], chosen: null });
    for (const state of [null, 3, [], { picked: "1", chosen: "6" }] as unknown as State[]) {
      expect(pickedOf(scene, state)).toEqual([]);
      expect(chosenOf(scene, state)).toBeNull();
    }
    // A member of an operation the scene does not play is not read.
    const riddle = read(flag);
    expect(pickedOf(riddle, { picked: [1], chosen: 8 })).toEqual([]);
    expect(chosenOf(riddle, { picked: [1], chosen: 8 })).toBe(8);
    const picks = read({ ...without(key, "box"), operations: { pick: {} } });
    expect(chosenOf(picks, { picked: [1], chosen: 6 })).toBeNull();
  });

  test("read the copies of a state from outside the kind: one of no piece counts as none, a copy twice once", () => {
    const book = read(notebook);
    const outside = {
      picked: [],
      kept: [[3, 1], [2], [1, 3, 3], [9, "1"], [], "2", [2, 4], null],
      chosen: null,
    } as unknown as State;
    expect(keptOf(book, outside)).toEqual([[1, 3], [2]]);
    expect(play(book, outside, { drop: [2] })).toEqual({
      picked: [],
      kept: [[1, 3]],
      chosen: null,
    });
    for (const state of [null, [], { kept: "1" }, { kept: { 0: [1] } }] as unknown as State[]) {
      expect(keptOf(book, state)).toEqual([]);
    }
    // A scene that keeps no copies reads none.
    expect(keptOf(scene, { picked: [], kept: [[1]], chosen: null })).toEqual([]);
  });

  test("are listed for the solver: each piece, then each number of the box", () => {
    expect(dots.moves(scene, start)).toEqual([
      { pick: 1 },
      { pick: 2 },
      { pick: 3 },
      { choose: 3 },
      { choose: 5 },
      { choose: 6 },
      { choose: 7 },
    ]);
    expect(dots.moves(read(without(key, "operations")), {})).toEqual([]);
  });

  test("are listed for the solver with the copy of the next figure of the count in order, and no other", () => {
    const book = read({ ...without(key, "box"), operations: { pick: {}, keep: {} } });
    const picks = [{ pick: 1 }, { pick: 2 }, { pick: 3 }];
    const empty = dots.start(book);
    expect(dots.moves(book, empty)).toEqual(picks);
    // The first figure of the count is piece 1: shaded, it is kept; piece 2 first is not.
    expect(dots.moves(book, play(book, empty, { pick: 1 }))).toEqual([...picks, { keep: {} }]);
    expect(dots.moves(book, play(book, empty, { pick: 2 }))).toEqual(picks);
    const first = play(book, empty, ...copy(1));
    expect(dots.moves(book, play(book, first, { pick: 2 }))).toEqual([...picks, { keep: {} }]);
    // After a copy out of the count's order, or one that is no figure, the solver keeps none.
    const second = play(book, empty, ...copy(2));
    expect(dots.moves(book, play(book, second, { pick: 1 }))).toEqual(picks);
    const wrong = play(book, empty, ...copy(1, 3));
    expect(dots.moves(book, play(book, wrong, { pick: 1 }))).toEqual(picks);
    // With every figure kept there is none next; with no goal there is none to keep.
    const all = play(
      book,
      empty,
      ...copy(1),
      ...copy(2),
      ...copy(3),
      ...copy(1, 2),
      ...copy(2, 3),
      ...copy(1, 2, 3),
    );
    expect(dots.moves(book, play(book, all, { pick: 1 }, { pick: 3 }))).toEqual(picks);
    const open = read({ ...without(notebook, "goal") });
    expect(dots.moves(open, play(open, dots.start(open), { pick: 1 }))).not.toContainEqual({
      keep: {},
    });
  });
});

describe("the goal", () => {
  test("is met where the number chosen is the count, whatever is shaded", () => {
    const scene = read(key);
    const start = dots.start(scene);
    expect(dots.hasGoal(scene)).toBe(true);
    expect(dots.meets(scene, start)).toBe(false);
    expect(dots.meets(scene, play(scene, start, { choose: 3 }))).toBe(false);
    expect(dots.meets(scene, play(scene, start, { pick: 1 }, { pick: 3 }, { choose: 6 }))).toBe(
      true,
    );
    // Every figure shaded in turn meets nothing: the answer is the number.
    expect(dots.meets(scene, play(scene, start, { pick: 1 }, { pick: 2 }, { pick: 3 }))).toBe(
      false,
    );
  });

  test("is met where the copies kept are every figure of the shape asked and nothing else", () => {
    const book = read(notebook);
    const five = play(
      book,
      dots.start(book),
      ...copy(2),
      ...copy(1, 2, 3),
      ...copy(1),
      ...copy(3),
      ...copy(2, 3),
    );
    expect(dots.meets(book, five)).toBe(false);
    // Step 4 of the key: the six triangles, kept in an order a child may take, are the state the
    // lesson's brief gives, and meet the goal with no number chosen.
    const six = play(book, five, ...copy(1, 2));
    expect(six.kept).toEqual([[1], [1, 2], [1, 2, 3], [2], [2, 3], [3]]);
    expect(dots.meets(book, six)).toBe(true);
    // Pieces 1 and 3 only touch at the top: their copy is one too many, and in place of a
    // triangle one too few.
    const seven = play(book, six, ...copy(1, 3));
    expect(dots.meets(book, seven)).toBe(false);
    expect(dots.meets(book, play(book, seven, { drop: [2, 3] }))).toBe(false);
    expect(dots.meets(book, play(book, seven, { drop: [1, 3] }))).toBe(true);
    // The number chosen meets it whatever is kept.
    expect(dots.meets(book, play(book, seven, { choose: 6 }))).toBe(true);
    expect(dots.meets(book, play(book, six, { choose: 3 }))).toBe(true);
  });

  test("is met by the copies alone on a scene with no box, along the count in order", () => {
    const scene = { ...without(key, "box"), operations: { pick: {}, keep: {} } };
    const graph = stateGraph(dots, scene, "0");
    if (!graph.ok) throw new Error("the key's graph is within the limits");
    // A state for every set of pieces shaded beside each count of figures kept so far.
    expect(graph.graph.nodes).toHaveLength(2 ** 3 * 7);
    // One, two, three; one and two, two and three; the whole: 16 taps.
    expect(graph.graph.nodes[0]?.distance).toBe(16);
    expect(proofJson(prove(dots, scene, "0"))).toMatchObject({ key: 6, asks: "value" });
  });

  test("is not met by no copies where the drawing holds no figure", () => {
    const none = read({
      points: { A: [0, 0], B: [6, 0], C: [6, 3], D: [0, 3] },
      lines: [
        ["A", "B"],
        ["B", "C"],
        ["C", "D"],
        ["D", "A"],
      ],
      box: [0, 1],
      operations: { pick: {}, keep: {}, choose: {} },
      goal: { count: { of: "square" } },
    });
    const start = dots.start(none);
    expect(dots.meets(none, start)).toBe(false);
    expect(dots.meets(none, play(none, start, ...copy(1)))).toBe(false);
    expect(dots.meets(none, play(none, start, { choose: 0 }))).toBe(true);
  });

  // The topic's tasks of squared paper, each with its own key (tasks at 0e6a341 of modules).
  test.each([
    ["cells-tall-shape", 6],
    ["green-strip", 3],
    ["paper-boot", 4],
    ["paper-cross", 5],
    ["tiles-wide-top", 7],
  ])("of the task figure-counting-%s is the task's key, %i", (name, taskKey) => {
    const file = new URL(`./vectors/figure-counting-${name}.json`, import.meta.url);
    const vector = JSON.parse(readFileSync(file, "utf8")) as { scene: { paper?: unknown } };
    expect(vector.scene.paper).toBeDefined();
    expect(proofJson(prove(dots, vector.scene, "0"))).toMatchObject({
      key: taskKey,
      asks: "value",
    });
  });

  test("gives the count as the key, read off the scene, with the figures as its witness", () => {
    expect(proofJson(prove(dots, key, "0"))).toEqual({
      key: 6,
      asks: "value",
      witness: { figures: read(key).figures },
    });
    expect(proofJson(prove(dots, flag, "0"))).toMatchObject({ key: 8, asks: "value" });
  });

  test("gives the same key whatever the scene plays, and with no box", () => {
    for (const operations of [{}, { pick: {} }, { pick: {}, keep: {} }]) {
      const scene = { ...without(key, "box"), operations };
      expect(proofJson(prove(dots, scene, "0"))).toMatchObject({ key: 6, asks: "value" });
      const r = read(scene);
      expect(dots.meets(r, play(r, dots.start(r)))).toBe(false);
    }
  });

  test("with sizes counts only the figures made of so many pieces, and is met by their copies alone", () => {
    const of = (scene: object, sizes: number[]) => ({
      ...scene,
      goal: { count: { of: "triangle", sizes } },
    });
    // Step 1 of the key: the small pieces alone.
    const small = read(of(notebook, [1]));
    expect(small.figures?.map((figure) => figure.pieces)).toEqual([[1], [2], [3]]);
    expect(proofJson(prove(dots, of(notebook, [1]), "0"))).toEqual({
      key: 3,
      asks: "value",
      witness: { figures: small.figures },
    });
    const three = play(small, dots.start(small), ...copy(3), ...copy(1), ...copy(2));
    expect(three.kept).toEqual([[1], [2], [3]]);
    expect(dots.meets(small, three)).toBe(true);
    expect(dots.meets(small, play(small, three, ...copy(1, 2)))).toBe(false);
    expect(dots.meets(small, play(small, three, { drop: [2] }))).toBe(false);
    expect(dots.meets(small, play(small, dots.start(small), { choose: 3 }))).toBe(true);
    // Step 2: the small ones and the two of two pieces side by side, the sizes in any order.
    const pairs = read(of(notebook, [2, 1]));
    expect(proofJson(prove(dots, of(notebook, [2, 1]), "0"))).toMatchObject({ key: 5 });
    const five = play(pairs, three, ...copy(2, 3), ...copy(1, 2));
    expect(five.kept).toEqual([[1], [1, 2], [2], [2, 3], [3]]);
    expect(dots.meets(pairs, five)).toBe(true);
    expect(dots.meets(pairs, play(pairs, five, ...copy(1, 2, 3)))).toBe(false);
    expect(dots.meets(pairs, play(pairs, five, ...copy(1, 3)))).toBe(false);
    // Шкатулка: the four halves of the flag, with no small piece.
    const flagCopies = { ...flag, operations: { pick: {}, keep: {} } };
    const halves = read(of(flagCopies, [2]));
    expect(proofJson(prove(dots, of(flagCopies, [2]), "0"))).toMatchObject({ key: 4 });
    const four = play(halves, dots.start(halves), ...copy(3, 4), ...copy(1, 2), ...copy(2, 4));
    expect(dots.meets(halves, four)).toBe(false);
    const all = play(halves, four, ...copy(1, 3));
    expect(all.kept).toEqual([
      [1, 2],
      [1, 3],
      [2, 4],
      [3, 4],
    ]);
    expect(dots.meets(halves, all)).toBe(true);
    expect(dots.meets(halves, play(halves, all, ...copy(1)))).toBe(false);
  });

  test("with sizes is reached by the solver along the count in order of those figures alone", () => {
    const scene = {
      ...flag,
      operations: { pick: {}, keep: {} },
      goal: { count: { of: "triangle", sizes: [2] } },
    };
    const graph = stateGraph(dots, scene, "0");
    if (!graph.ok) throw new Error("the flag's graph is within the limits");
    // A state for every set of pieces shaded beside each count of halves kept so far.
    expect(graph.graph.nodes).toHaveLength(2 ** 4 * 5);
    // Two picks and a keep for each half.
    expect(graph.graph.nodes[0]?.distance).toBe(12);
    // Every state that meets it keeps the four halves, whatever is shaded beside them.
    const met = graph.graph.nodes.filter((node) => node.goal).map((node) => node.state as State);
    expect(met).toHaveLength(2 ** 4);
    for (const state of met)
      expect(state.kept).toEqual([
        [1, 2],
        [1, 3],
        [2, 4],
        [3, 4],
      ]);
  });

  test("none: nothing to prove, and no state meets it", () => {
    const open = without(key, "goal");
    const scene = read(open);
    expect(dots.hasGoal(scene)).toBe(false);
    expect(dots.meets(scene, play(scene, dots.start(scene), { choose: 6 }))).toBe(false);
    expect(dots.asks?.(scene)).toEqual({ key: "fewest" });
    expect(proofJson(prove(dots, open, "0"))).toEqual({ undecided: "no-goal" });
  });
});

describe("the bands", () => {
  const scene = read(boxed);
  const start = dots.start(scene);

  test("start with none checked, a member for each operation played", () => {
    expect(start).toEqual({ checked: [], chosen: null });
    expect(dots.start(read(fork))).toEqual({ checked: [] });
    expect(dots.start(read(without(fork, "operations")))).toEqual({});
  });

  test("are checked in the scene's order, in place of any checked before, and change nothing else", () => {
    const two = play(scene, start, { choose: 3 }, { check: ["c", "a"] });
    expect(two).toEqual({ checked: ["a", "c"], chosen: 3 });
    expect(play(scene, two, { check: ["b"] })).toEqual({ checked: ["b"], chosen: 3 });
    expect(play(scene, two, { choose: 3 })).toEqual({ checked: ["a", "c"], chosen: null });
  });

  test("are let go where the very bands checked are checked again, in any order", () => {
    const two = play(scene, start, { check: ["a", "c"] });
    expect(play(scene, two, { check: ["c", "a"] })).toEqual({ checked: [], chosen: null });
    expect(play(scene, two, { check: ["a"] })).toEqual({ checked: ["a"], chosen: null });
    expect(play(scene, two, { check: ["a", "b", "c"] }).checked).toEqual(["a", "b", "c"]);
  });

  test("are refused with the kind's codes", () => {
    for (const value of ["a", null, {}, [], ["a", "a"], [1, 1]]) {
      expect(refusal(scene, start, { check: value }), JSON.stringify(value)).toBe("not-a-move");
    }
    for (const value of [["e"], ["a", "e"], [1], [null], [["a"]]]) {
      expect(refusal(scene, start, { check: value }), JSON.stringify(value)).toBe("no-band");
    }
    expect(refusal(scene, start, { pick: 1 })).toBe("op-not-in-scene");
    const drawing = read(key);
    expect(refusal(drawing, dots.start(drawing), { check: ["a"] })).toBe("op-not-in-scene");
    const unplayed = read(without(fork, "operations"));
    expect(refusal(unplayed, {}, { check: ["a"] })).toBe("op-not-in-scene");
  });

  test("read a state from outside the kind: what is no band counts as none, a band twice once", () => {
    const loose = { checked: ["c", "e", 1, "a", "c", null] } as unknown as State;
    expect(checkedOf(scene, loose)).toEqual(["a", "c"]);
    expect(checkedOf(scene, { checked: "a" } as unknown as State)).toEqual([]);
    expect(checkedOf(scene, null as unknown as State)).toEqual([]);
    expect(checkedOf(read(key), { checked: ["a"] })).toEqual([]);
    expect(play(scene, loose, { choose: 2 })).toEqual({ checked: ["a", "c"], chosen: 2 });
  });

  test("lay what the panel draws of each band checked, in the scene's order", () => {
    expect(checks(scene, start)).toEqual([]);
    // The fork's first two options: A and C, squares both.
    expect(checks(scene, play(scene, start, { check: ["c", "a"] }))).toEqual([
      {
        band: "a",
        sides: [
          { across: 2, down: 0 },
          { across: 0, down: 2 },
          { across: 2, down: 0 },
          { across: 0, down: 2 },
        ],
        square: [1, 2, 3, 4],
        breaks: null,
      },
      {
        band: "c",
        sides: Array(4).fill({ across: 1, down: 1 }),
        square: [1, 2, 3, 4],
        breaks: null,
      },
    ]);
    // Its third: B, whose sides are 3 and 1, the short one the first that breaks a square.
    expect(checks(scene, play(scene, start, { check: ["b"] }))).toMatchObject([
      { band: "b", square: [1, 2, 3, 4], breaks: { side: 2 } },
    ]);
    expect(checks(read(key), dots.start(read(key)))).toEqual([]);
  });

  test("are not checked by the solver: the graph holds the choice alone", () => {
    expect(dots.moves(scene, start)).toEqual([{ choose: 1 }, { choose: 2 }, { choose: 3 }]);
    expect(dots.moves(read(fork), dots.start(read(fork)))).toEqual([]);
    const graph = stateGraph(dots, boxed, "0");
    // Nothing chosen, and each number of the box.
    expect(graph.ok && graph.graph.nodes.length).toBe(4);
  });

  test("meet the goal where the number chosen is how many are the shape, whatever is checked", () => {
    expect(dots.meets(scene, start)).toBe(false);
    expect(dots.meets(scene, play(scene, start, { check: ["a", "c"] }))).toBe(false);
    expect(dots.meets(scene, play(scene, start, { choose: 3 }))).toBe(false);
    expect(dots.meets(scene, play(scene, start, { check: ["b"] }, { choose: 2 }))).toBe(true);
    const none = read(without(boxed, "goal"));
    expect(dots.meets(none, play(none, dots.start(none), { choose: 2 }))).toBe(false);
  });

  test("give the count as the key, read off the corners, with the bands counted as its witness", () => {
    expect(proofJson(prove(dots, boxed, "0"))).toEqual({
      key: 2,
      asks: "value",
      witness: { bands: ["a", "c"] },
    });
    // The same key whatever the scene plays; with no choice no state meets it.
    expect(proofJson(prove(dots, fork, "0"))).toMatchObject({ key: 2, asks: "value" });
    const triangles = {
      ...boxed,
      box: [0, 1],
      operations: { choose: {} },
      goal: { count: { of: "triangle", in: "bands" } },
    };
    expect(proofJson(prove(dots, triangles, "0"))).toEqual({
      key: 0,
      asks: "value",
      witness: { bands: [] },
    });
    expect(proofJson(prove(dots, without(fork, "goal"), "0"))).toEqual({ undecided: "no-goal" });
  });
});

describe("the limits", () => {
  test("hold the topic's most cut drawing, nine pieces beside a box of five", () => {
    const file = new URL("./vectors/figure-counting-squares-inside-squares.json", import.meta.url);
    const vector = JSON.parse(readFileSync(file, "utf8")) as { scene: unknown };
    const graph = stateGraph(dots, vector.scene, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(2 ** 9 * 6);
    expect(2 ** 9 * 6).toBeLessThanOrEqual(limit);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 2);
  });

  test("hold a scene that keeps copies by a state for each count of figures kept in order", () => {
    // The task tiles-wide-top: six cells and seven squares beside a box of five.
    const file = new URL("./vectors/figure-counting-tiles-wide-top.json", import.meta.url);
    const vector = JSON.parse(readFileSync(file, "utf8")) as { scene: unknown };
    const graph = stateGraph(dots, vector.scene, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(2 ** 6 * 8 * 6);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 2);
    // The topic's most cut drawing, nine pieces and three squares: with copies and no box it
    // decides, and beside its box of five it passes the limit of states.
    const nine = new URL("./vectors/figure-counting-squares-inside-squares.json", import.meta.url);
    const most = JSON.parse(readFileSync(nine, "utf8")) as { scene: object };
    const kept = { ...without(most.scene, "box"), operations: { pick: {}, keep: {} } };
    const sheet = stateGraph(dots, kept, "0");
    expect(sheet.ok && sheet.graph.nodes.length).toBe(2 ** 9 * 4);
    expect(sheet.ok && sheet.graph.work).toBeLessThan(workLimit);
    const beside = { ...most.scene, operations: { pick: {}, keep: {}, choose: {} } };
    expect(proofJson(prove(dots, beside, "0"))).toEqual({ undecided: "limit" });
    // Three whole graphs: seconds on a host that runs other suites beside this one.
  }, 30_000);

  test("hold the count of twelve pieces, and not the scene that shades them beside a box", () => {
    const twelve = { ...strip(12), goal: { count: { of: "square" } } };
    expect(proofJson(prove(dots, twelve, "0"))).toMatchObject({ key: 12, asks: "value" });
    const played = { ...twelve, box: [10, 11, 12], operations: { pick: {}, choose: {} } };
    expect(proofJson(prove(dots, played, "0"))).toEqual({ undecided: "limit" });
  });
});

describe("the schema", () => {
  test("is the file kinds/dots/dots.schema.json", async () => {
    const text = `${JSON.stringify(dotsSchema(), null, 2)}\n`;
    await expect(text).toMatchFileSnapshot("./dots.schema.json");
  });

  test("names its version in its $id and keeps the conventions of the format's schemas", () => {
    expect(dotsSchema().$id).toBe(schemaId(version));
    expect(conventions(dotsSchema())).toEqual([]);
  });

  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(dotsSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  const line = { points: { A: [0, 0], B: [4, 0] }, lines: [["A", "B"]] };

  // A scene, whether the schema takes it, and whether the kind reads it. The kind refuses some
  // that the schema takes — lines that cross where no point is, a box that lacks the count —,
  // never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the key of the lesson", key, true, true],
    ["its riddle", flag, true, true],
    ["a drawing alone", without(without(without(key, "box"), "operations"), "goal"), true, true],
    ["a line alone", line, true, true],
    ["a box with no choice", without(key, "operations"), true, true],
    ["no operation", { ...key, operations: {} }, true, true],
    ["a goal with no box", { ...without(key, "box"), operations: { pick: {} } }, true, true],
    ["the key with copies", notebook, true, true],
    [
      "the key's small ones",
      { ...notebook, goal: { count: { of: "triangle", sizes: [1] } } },
      true,
      true,
    ],
    [
      "sizes of none",
      { ...notebook, goal: { count: { of: "triangle", sizes: [] } } },
      false,
      false,
    ],
    [
      "a size twice",
      { ...notebook, goal: { count: { of: "triangle", sizes: [1, 1] } } },
      false,
      false,
    ],
    [
      "a size of no piece",
      { ...notebook, goal: { count: { of: "triangle", sizes: [0] } } },
      false,
      false,
    ],
    [
      "a size no figure has",
      { ...notebook, goal: { count: { of: "triangle", sizes: [4] } } },
      true,
      false,
    ],
    [
      "sizes of bands",
      { ...fork, goal: { count: { of: "square", in: "bands", sizes: [1] } } },
      false,
      false,
    ],
    [
      "sizes of sticks",
      { ...sticks, goal: { count: { of: "sticks", row: 4, sizes: [1] } } },
      false,
      false,
    ],
    [
      "sizes of the squares of sticks",
      { ...sticks, operations: {}, box: [2, 3], goal: { count: { of: "square", sizes: [1] } } },
      false,
      false,
    ],
    [
      "copies with no box",
      { ...without(key, "box"), operations: { pick: {}, keep: {} } },
      true,
      true,
    ],
    ["a sheet of squared paper", greenStrip, true, true],
    ["a sheet with a place left out", { paper: { across: 2, down: 2, out: [[1, 1]] } }, true, true],
    ["a sheet with none left out", { paper: { across: 2, down: 2, out: [] } }, true, true],
    ["the fork of the lesson", fork, true, true],
    ["bands beside a box", boxed, true, true],
    ["bands alone", without(without(fork, "operations"), "goal"), true, true],
    ["bands on dot paper", { ...fork, lattice: { ...fork.lattice, look: "dots" } }, true, true],
    ["bands with no lattice", without(fork, "lattice"), false, false],
    ["a lattice with no bands", without(fork, "bands"), false, false],
    ["a lattice of no band", { ...fork, bands: [] }, false, false],
    ["bands beside points and lines", { ...key, ...fork }, false, false],
    ["bands beside a sheet", { ...greenStrip, ...fork }, false, false],
    ["a lattice of one peg", { ...fork, lattice: { ...fork.lattice, down: 1 } }, false, false],
    ["a lattice of 14 pegs", { ...fork, lattice: { ...fork.lattice, across: 14 } }, false, false],
    [
      "a lattice of another look",
      { ...fork, lattice: { ...fork.lattice, look: "x" } },
      false,
      false,
    ],
    ["a lattice with no look", { ...fork, lattice: { across: 10, down: 5 } }, false, false],
    ["a band's member more", { ...fork, bands: [{ ...fork.bands[0], more: 1 }] }, false, false],
    ["a band's ID in capitals", { ...fork, bands: [{ ...fork.bands[0], id: "A" }] }, false, false],
    ["a white band", { ...fork, bands: [{ ...fork.bands[0], color: "white" }] }, false, false],
    [
      "a band of two corners",
      {
        ...fork,
        bands: [
          {
            ...fork.bands[0],
            corners: [
              [0, 0],
              [2, 0],
            ],
          },
        ],
      },
      false,
      false,
    ],
    [
      "a corner twice",
      {
        ...fork,
        bands: [
          {
            ...fork.bands[0],
            corners: [
              [0, 0],
              [2, 0],
              [0, 0],
              [0, 2],
            ],
          },
        ],
      },
      false,
      false,
    ],
    ["pieces shaded on bands", { ...fork, operations: { pick: {} } }, false, false],
    ["copies alone on bands", { ...fork, operations: { keep: {} } }, false, false],
    [
      "a check beside a count of triangles",
      { ...fork, goal: { count: { of: "triangle", in: "bands" } } },
      false,
      false,
    ],
    [
      "a choice beside a count of triangles",
      {
        ...boxed,
        box: [0, 1],
        operations: { choose: {} },
        goal: { count: { of: "triangle", in: "bands" } },
      },
      true,
      true,
    ],
    ["bands checked on a drawing", { ...key, operations: { check: {} } }, false, false],
    ["bands checked on a sheet", { ...greenStrip, operations: { check: {} } }, false, false],
    ["bands counted with no word of it", { ...fork, goal: key.goal }, false, false],
    ["a drawing counted in bands", { ...key, goal: fork.goal }, false, false],
    ["a sheet counted in bands", { ...greenStrip, goal: fork.goal }, false, false],
    [
      "a count in pieces",
      { ...fork, goal: { count: { of: "square", in: "pieces" } } },
      false,
      false,
    ],
    [
      "a corner the lattice lacks",
      { ...fork, lattice: { ...fork.lattice, across: 9 } },
      true,
      false,
    ],
    [
      "a peg on a straight side as a corner",
      {
        ...fork,
        bands: [
          {
            ...fork.bands[0],
            corners: [
              [0, 0],
              [1, 0],
              [2, 0],
              [2, 2],
              [0, 2],
            ],
          },
        ],
      },
      true,
      false,
    ],
    [
      "a band inside another",
      {
        ...fork,
        bands: [
          {
            ...fork.bands[0],
            corners: [
              [0, 0],
              [9, 0],
              [9, 4],
              [0, 4],
            ],
          },
          fork.bands[3],
        ],
      },
      true,
      false,
    ],
    [
      "two bands of one ID",
      { ...fork, bands: [fork.bands[0], { ...fork.bands[1], id: "a" }] },
      true,
      false,
    ],
    ["a box that lacks the bands' count", { ...boxed, box: [1, 3] }, true, false],
    ["the key of the lesson on sticks", sticks, true, true],
    ["sticks alone", { lattice: sticks.lattice, sticks: sticks.sticks }, true, true],
    ["sticks laid beside a choice", { ...sticks, operations: { lay: {}, choose: {} } }, true, true],
    [
      "squares of sticks",
      { ...sticks, box: [2, 3], goal: { count: { of: "square" } } },
      true,
      true,
    ],
    ["sticks counted", { ...sticks, box: [7, 8], goal: { count: { of: "sticks" } } }, true, true],
    ["sticks with no lattice", without(sticks, "lattice"), false, false],
    ["empty places with no sticks", without(sticks, "sticks"), false, false],
    ["no stick", { ...sticks, sticks: [] }, false, false],
    ["no empty place", { ...sticks, empty: [] }, false, false],
    [
      "sticks on a lattice that says a look",
      { ...sticks, lattice: { ...sticks.lattice, look: "dots" } },
      false,
      false,
    ],
    ["sticks beside bands", { ...fork, sticks: ["0.0-1.0"] }, false, false],
    ["empty places beside bands", { ...fork, empty: ["0.0-1.0"] }, false, false],
    [
      "sticks beside points and lines",
      { ...line, lattice: sticks.lattice, sticks: sticks.sticks },
      false,
      false,
    ],
    [
      "sticks beside a sheet",
      { ...greenStrip, lattice: sticks.lattice, sticks: sticks.sticks },
      false,
      false,
    ],
    ["a place of another form", { ...sticks, sticks: ["0.0-1.0", "a.0-b.0"] }, false, false],
    ["a place of a number", { ...sticks, sticks: ["0.0-1.0", 1] }, false, false],
    ["a stick twice", { ...sticks, sticks: [...sticks.sticks, "0.0-1.0"] }, false, false],
    ["a stick laid with no empty place", without(sticks, "empty"), false, false],
    ["a stick laid on a drawing", { ...key, operations: { lay: {} } }, false, false],
    ["a stick laid on bands", { ...fork, operations: { lay: {} } }, false, false],
    ["pieces shaded on sticks", { ...sticks, operations: { pick: {} } }, false, false],
    ["bands checked on sticks", { ...sticks, operations: { check: {} } }, false, false],
    ["triangles of sticks", { ...sticks, goal: { count: { of: "triangle" } } }, false, false],
    [
      "sticks counted in bands",
      { ...sticks, goal: { count: { of: "sticks", in: "bands" } } },
      false,
      false,
    ],
    [
      "a row of squares counted",
      { ...sticks, goal: { count: { of: "square", row: 4 } } },
      false,
      false,
    ],
    ["the tally under a row", { ...sticks, tally: true }, true, true],
    ["the tally false", { ...sticks, tally: false }, false, false],
    ["the tally with no goal", { ...without(sticks, "goal"), tally: true }, false, false],
    [
      "the tally beside a count of sticks with no row",
      { ...sticks, box: [7, 8], goal: { count: { of: "sticks" } }, tally: true },
      false,
      false,
    ],
    ["the tally on a drawing", { ...key, tally: true }, false, false],
    ["a row of no square", { ...sticks, goal: { count: { of: "sticks", row: 0 } } }, false, false],
    ["a row of 34", { ...sticks, goal: { count: { of: "sticks", row: 34 } } }, false, false],
    ["sticks counted on a drawing", { ...key, goal: { count: { of: "sticks" } } }, false, false],
    [
      "sticks counted on bands",
      { ...fork, goal: { count: { of: "sticks", in: "bands" } } },
      false,
      false,
    ],
    [
      "a stick past the lattice",
      { lattice: sticks.lattice, sticks: ["3.0-4.0", "4.0-5.0"] },
      true,
      false,
    ],
    [
      "a stick between points that are no neighbours",
      { ...sticks, sticks: [...sticks.sticks, "2.0-4.0"] },
      true,
      false,
    ],
    [
      "an empty place where a stick lies",
      { ...sticks, empty: [...sticks.empty, "0.0-1.0"] },
      true,
      false,
    ],
    [
      "a row asked of a longer row",
      { ...sticks, box: [4, 7], goal: { count: { of: "sticks", row: 1 } } },
      true,
      false,
    ],
    ["a box that lacks the sticks' count", { ...sticks, box: [10, 12] }, true, false],
    ["copies with no pick", { ...key, operations: { keep: {}, choose: {} } }, false, false],
    ["a sheet beside points and lines", { ...key, paper: greenStrip.paper }, false, false],
    ["a sheet beside points", { points: key.points, ...greenStrip }, false, false],
    ["a sheet beside lines", { lines: key.lines, ...greenStrip }, false, false],
    ["a sheet with no cells down", { paper: { across: 2 } }, false, false],
    ["a sheet of no cell across", { paper: { across: 0, down: 2 } }, false, false],
    ["a sheet of 13 cells down", { paper: { across: 2, down: 13 } }, false, false],
    ["a sheet's member more", { paper: { across: 2, down: 2, cell: 1 } }, false, false],
    ["a place of three numbers", { paper: { across: 2, down: 2, out: [[0, 0, 0]] } }, false, false],
    [
      "a place left out twice",
      {
        paper: {
          across: 2,
          down: 2,
          out: [
            [0, 0],
            [0, 0],
          ],
        },
      },
      false,
      false,
    ],
    ["a place the sheet lacks", { paper: { across: 2, down: 2, out: [[2, 0]] } }, true, false],
    ["every place left out", { paper: { across: 1, down: 1, out: [[0, 0]] } }, true, false],
    ["a sheet of 25 cells", { paper: { across: 5, down: 5 } }, true, false],
    ["no points", without(key, "points"), false, false],
    ["no lines", without(key, "lines"), false, false],
    ["no line", { ...key, lines: [] }, false, false],
    ["a member more", { ...key, more: 1 }, false, false],
    ["one point", { points: { A: [0, 0] }, lines: [["A", "A"]] }, false, false],
    ["a point's name of two letters", { ...line, points: { AB: [0, 0], B: [4, 0] } }, false, false],
    ["a coordinate of 25", { ...line, points: { A: [0, 0], B: [25, 0] } }, false, false],
    ["a coordinate of a half", { ...line, points: { A: [0, 0], B: [0.5, 0] } }, false, false],
    ["a point of three numbers", { ...line, points: { A: [0, 0], B: [4, 0, 0] } }, false, false],
    ["a line of one point", { ...line, lines: [["A"]] }, false, false],
    ["a line of a point twice", { ...line, lines: [["A", "B", "A"]] }, false, false],
    ["a box of one number", { ...key, box: [6] }, false, false],
    ["a box of seven", { ...key, box: [0, 1, 2, 3, 4, 5, 6] }, false, false],
    ["a number of 10001", { ...key, box: [6, 10001] }, false, false],
    ["a number twice", { ...key, box: [6, 6, 3] }, false, false],
    ["an operation of another name", { ...key, operations: { shade: {} } }, false, false],
    ["an operation's parameter", { ...key, operations: { pick: { size: 2 } } }, false, false],
    ["the choice with no box", without(key, "box"), false, false],
    ["a goal of circles", { ...key, goal: { count: { of: "circle" } } }, false, false],
    ["a goal of nothing", { ...key, goal: {} }, false, false],
    ["a goal's member more", { ...key, goal: { count: { of: "square" }, more: 1 } }, false, false],
    ["a box that lacks the count", { ...key, box: [3, 5, 7] }, true, false],
    ["two points at one place", { ...line, points: { A: [0, 0], B: [0, 0] } }, true, false],
    ["a line of a point the scene lacks", { ...line, lines: [["A", "C"]] }, true, false],
    [
      "lines that cross where no point is",
      {
        points: { A: [0, 0], B: [4, 4], C: [4, 0], D: [0, 4] },
        lines: [
          ["A", "B"],
          ["C", "D"],
        ],
      },
      true,
      false,
    ],
  ];

  test.each(samples)("%s", (_, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(dots.read(scene).ok).toBe(kind);
  });

  test("takes the moves, states and keys of the kind, and no other", () => {
    for (const move of [
      { pick: 1 },
      { pick: 24 },
      { choose: 0 },
      { choose: 20 },
      { keep: {} },
      { drop: [1] },
      { drop: [1, 2, 24] },
      { check: ["a"] },
      { check: ["a", "top-left", "b2"] },
      { lay: "2.0-3.0" },
      { lay: "11.12-12.12" },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(true);
    }
    for (const move of [
      { pick: 0 },
      { pick: 25 },
      { pick: "1" },
      { choose: 10001 },
      { choose: null },
      { pick: 1, choose: 6 },
      { pick: 1, more: 1 },
      { keep: { pieces: [1] } },
      { keep: null },
      { keep: {}, drop: [1] },
      { drop: [] },
      { drop: [0] },
      { drop: [1, 1] },
      { drop: 1 },
      { check: [] },
      { check: "a" },
      { check: ["a", "a"] },
      { check: ["A"] },
      { check: [1] },
      { check: ["a", "b", "c", "d", "e", "f", "g"] },
      { check: ["a"], choose: 2 },
      { lay: 3 },
      { lay: "2.0" },
      { lay: "13.0-14.0" },
      { lay: { at: "2.0-3.0" } },
      { lay: ["2.0-3.0"] },
      { lay: "2.0-3.0", choose: 13 },
      { shade: 1 },
      {},
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    for (const state of [
      {},
      { picked: [] },
      { chosen: null },
      { picked: [1, 3], chosen: 6 },
      { picked: [], chosen: 0 },
      { picked: [], kept: [] },
      { picked: [2], kept: [[1], [1, 2], [1, 2, 3], [2], [2, 3], [3]], chosen: null },
      { checked: [] },
      { checked: ["a", "c"], chosen: 2 },
      { laid: [] },
      { laid: ["2.0-3.0", "3.0-3.1"], chosen: 13 },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(true);
    }
    for (const state of [
      { picked: [0] },
      { picked: [1, 1] },
      { picked: 1 },
      { chosen: 10001 },
      { chosen: "6" },
      { kept: [1] },
      { kept: [[]] },
      { kept: [[0]] },
      { kept: [[1], [1]] },
      { checked: "a" },
      { checked: ["a", "a"] },
      { checked: [1] },
      { checked: ["A"] },
      { laid: "2.0-3.0" },
      { laid: ["2.0-3.0", "2.0-3.0"] },
      { laid: [1] },
      { laid: ["2.0"] },
      { picked: [], chosen: null, more: 1 },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
    for (const k of [0, 6, 24, "unreachable", ["box-6"]] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(true);
    }
    for (const k of [-1, 1.5, "untold", ["piece-6"], ["box-6", "box-7"]] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(false);
    }
  });
});

test("the handles file opens with the shell's handles, as they are", () => {
  expect(handles.handles.slice(0, shell.handles.length)).toEqual(shell.handles);
});
