import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import { figuresOf } from "./count.ts";
import handles from "./dots.handles.json" with { type: "json" };
import { dots, limit, workLimit } from "./index.ts";
import { chosenOf, type Move, pickedOf, type Scene, type State } from "./kind.ts";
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
// bottom side, Pip's box under it.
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

// Its riddle: Pip's flag, a square with a line from each corner to the corner across.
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

  test("refuses what the schema says, at its place", () => {
    expect(errorsOf([])).toEqual([{ path: "", message: "an object" }]);
    expect(errorsOf({})).toEqual([
      { path: "", message: 'the member "points" is missing' },
      { path: "", message: 'the member "lines" is missing' },
    ]);
    expect(errorsOf({ ...key, more: 1 })).toEqual([
      { path: "/more", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ ...key, box: [6, 13] })).toEqual([
      { path: "/box/1", message: "a whole number from 0 to 12" },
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
      { path: "/goal", message: 'the member "count" is missing' },
    ]);
    expect(errorsOf({ ...key, goal: { count: {} } })).toEqual([
      { path: "/goal/count", message: 'the member "of" is missing' },
    ]);
    expect(errorsOf({ ...key, goal: { count: { of: "triangle", in: "bands" } } })).toEqual([
      { path: "/goal/count/in", message: "no member of this name is allowed here" },
    ]);
  });

  test("refuses what the schema cannot say", () => {
    expect(errorsOf({ ...key, box: [3, 5, 7] })).toEqual([
      { path: "/box", message: "a box that holds the count" },
    ]);
    // Three cells by three hold 14 squares, more than a box may: no box is right beside them.
    const nine = {
      points: Object.fromEntries(
        [0, 1, 2, 3].flatMap((j) => [0, 1, 2, 3].map((i) => [`${"ABCD"[j]}${i}`, [i, j]])),
      ),
      lines: [0, 1, 2, 3].flatMap((k) => [
        [0, 1, 2, 3].map((i) => `${"ABCD"[k]}${i}`),
        [0, 1, 2, 3].map((j) => `${"ABCD"[j]}${k}`),
      ]),
      goal: { count: { of: "square" } },
    };
    expect(read(nine).figures).toHaveLength(14);
    expect(errorsOf({ ...nine, box: [9, 12] })).toEqual([
      { path: "/box", message: "no box beside a count past 12, the greatest number a box holds" },
    ]);
    expect(errorsOf({ ...strip(13), goal: { count: { of: "square" } } })).toEqual([
      {
        path: "/goal/count",
        message: "a drawing whose sets of pieces the kind's limits hold, as the count reads each",
      },
    ]);
    // With no goal nothing is counted, and the same drawing is read.
    expect(read(strip(13)).drawing.pieces).toHaveLength(13);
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

  test("are refused with the kind's codes", () => {
    for (const move of [null, 3, "pick", [], {}, { pick: 1, choose: 3 }, { keep: {} }]) {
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

  test("gives the count as the key, read off the scene, with the figures as its witness", () => {
    expect(proofJson(prove(dots, key, "0"))).toEqual({
      key: 6,
      asks: "value",
      witness: { figures: read(key).figures },
    });
    expect(proofJson(prove(dots, flag, "0"))).toMatchObject({ key: 8, asks: "value" });
  });

  test("gives the same key whatever the scene plays, and with no box", () => {
    for (const operations of [{}, { pick: {} }]) {
      const scene = { ...without(key, "box"), operations };
      expect(proofJson(prove(dots, scene, "0"))).toMatchObject({ key: 6, asks: "value" });
      const r = read(scene);
      expect(dots.meets(r, play(r, dots.start(r)))).toBe(false);
    }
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

describe("the limits", () => {
  test("hold the topic's most cut drawing, nine pieces beside a box of five", () => {
    const file = new URL("./vectors/figure-counting-squares-inside-squares.json", import.meta.url);
    const vector = JSON.parse(readFileSync(file, "utf8")) as { scene: unknown };
    const graph = stateGraph(dots, vector.scene, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(2 ** 9 * 6);
    expect(2 ** 9 * 6).toBeLessThanOrEqual(limit);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 2);
  });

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
    ["no points", without(key, "points"), false, false],
    ["no lines", without(key, "lines"), false, false],
    ["no line", { ...key, lines: [] }, false, false],
    ["a member more", { ...key, more: 1 }, false, false],
    ["one point", { points: { A: [0, 0] }, lines: [["A", "A"]] }, false, false],
    ["a point's name of two letters", { ...line, points: { AB: [0, 0], B: [4, 0] } }, false, false],
    ["a coordinate of 25", { ...line, points: { A: [0, 0], B: [25, 0] } }, false, false],
    ["a coordinate of a half", { ...line, points: { A: [0, 0], B: [0.5, 0] } }, false, false],
    ["a place of three numbers", { ...line, points: { A: [0, 0], B: [4, 0, 0] } }, false, false],
    ["a line of one point", { ...line, lines: [["A"]] }, false, false],
    ["a line of a point twice", { ...line, lines: [["A", "B", "A"]] }, false, false],
    ["a box of one number", { ...key, box: [6] }, false, false],
    ["a box of seven", { ...key, box: [0, 1, 2, 3, 4, 5, 6] }, false, false],
    ["a number of 13", { ...key, box: [6, 13] }, false, false],
    ["a number twice", { ...key, box: [6, 6, 3] }, false, false],
    ["an operation of another name", { ...key, operations: { keep: {} } }, false, false],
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
    for (const move of [{ pick: 1 }, { pick: 24 }, { choose: 0 }, { choose: 12 }]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(true);
    }
    for (const move of [
      { pick: 0 },
      { pick: 25 },
      { pick: "1" },
      { choose: 13 },
      { choose: null },
      { pick: 1, choose: 6 },
      { pick: 1, more: 1 },
      { keep: {} },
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
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(true);
    }
    for (const state of [
      { picked: [0] },
      { picked: [1, 1] },
      { picked: 1 },
      { chosen: 13 },
      { chosen: "6" },
      { picked: [], chosen: null, more: 1 },
    ]) {
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
    }
    for (const k of [0, 6, 24, "unreachable"] as Json[]) expect(keyValid(k)).toBe(true);
    for (const k of [-1, 1.5, "untold", ["box-6"]] as Json[]) {
      expect(keyValid(k), JSON.stringify(k)).toBe(false);
    }
  });
});

test("the handles file is the shell's handles, as they are, until the kind's drawing adds its own", () => {
  expect(handles).toEqual(shell);
});
