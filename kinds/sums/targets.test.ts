import { readdirSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { dartsOf } from "./darts.ts";
import { limit, sums, workLimit } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";
import { schemaId, sumsSchema, version } from "./schema.ts";
import { madeBy, maxDarts } from "./targets.ts";

const read = (input: unknown): Scene => {
  const r = sums.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = sums.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = sums.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const refusal = (scene: Scene, state: State, move: unknown) => {
  const played = sums.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};

const toss = (board: string, ring: number): Move => ({ throw: { board, ring } });

// The task of Nadia: two darts at rings of 6, 4 and 1, and the total they cannot make.
const nadia = {
  targets: [{ id: "nadia", label: "Nadia", rings: [6, 4, 1] }],
  options: [2, 5, 8, 9, 12],
  goal: { impossible: 2 },
};
const { options: _, ...withoutOptions } = nadia;

// The task of the most points: four boards, Chidi's darts scoring the most.
const ring = [4, 2, 1];
const most = {
  targets: [
    { id: "aiko", label: "Aiko", rings: ring, hits: [1] },
    { id: "bram", label: "Bram", rings: ring, hits: [3, 3, 3, 3] },
    { id: "chidi", label: "Chidi", rings: ring, hits: [2, 2, 3] },
    { id: "dana", label: "Dana", rings: ring, hits: [2, 3] },
  ],
  goal: { most: true },
};

const kai = {
  targets: [{ id: "kai", rings: ring, hits: [1, 3] }],
  options: [2, 4, 5],
  goal: { score: "kai" },
};

describe("the target", () => {
  test("reads its boards, their rings and darts, and the options, with no place and no box", () => {
    const scene = read(nadia);
    expect(scene.targets).toEqual([{ id: "nadia", label: "Nadia", rings: [6, 4, 1], hits: [] }]);
    expect(scene.options).toEqual([2, 5, 8, 9, 12]);
    expect(scene.throws).toBe(2);
    expect([scene.places, scene.box, scene.magic]).toEqual([[], null, null]);
    expect(read(most).throws).toBe(0);
  });

  test("gives each board's parts, its rings, its darts and its total, then the options", () => {
    expect(parts(read(kai)).map((part) => part.id)).toEqual([
      ...["board-kai", "board-kai-ring-1", "board-kai-ring-2", "board-kai-ring-3"],
      ...["board-kai-dart-1", "board-kai-dart-2", "board-kai-total"],
      ...["option-2", "option-4", "option-5"],
    ]);
    const thrown = parts(read(nadia)).filter((part) => part.of === "dart");
    expect(thrown).toEqual([
      { id: "board-nadia-dart-1", of: "dart", board: "nadia", dart: 1 },
      { id: "board-nadia-dart-2", of: "dart", board: "nadia", dart: 2 },
    ]);
    expect(parts(read(most)).filter((part) => part.of === "board")).toHaveLength(4);
  });

  test("refuses with a path for each error", () => {
    expect(errorsOf({ targets: [] })).toEqual([
      { path: "/targets", message: "an array of 1 to 4 items" },
    ]);
    expect(errorsOf({ targets: [{ id: "a" }] })).toEqual([
      { path: "/targets/0", message: 'the member "rings" is missing' },
    ]);
    expect(
      errorsOf({
        targets: [
          { id: "a", rings: [2, 1] },
          { id: "a", rings: [2, 1] },
        ],
      }),
    ).toEqual([{ path: "/targets/1/id", message: "an ID no board has" }]);
    expect(errorsOf({ targets: [{ id: "a", rings: [2, 1] }], options: [3, 3] })).toEqual([
      { path: "/options/1", message: "a number no option has" },
    ]);
    expect(errorsOf({ targets: [{ id: "a", rings: [26, 1] }], options: [3, 101] })).toEqual([
      { path: "/targets/0/rings/0", message: "a whole number from 1 to 25" },
      { path: "/options/1", message: "a whole number from 0 to 100" },
    ]);
    expect(errorsOf({ wall: [[3], [1, 2]], options: [3, 4] })).toEqual([
      { path: "/options", message: "options only beside a target" },
    ]);
    expect(errorsOf({ targets: [{ id: "a", rings: [2, 1] }], box: [3] })).toEqual([
      {
        path: "/box",
        message:
          "the row of options only beside a wall, a magic figure, a column, a product or a number",
      },
    ]);
    expect(errorsOf({ wall: [[3], [1, 2]], targets: most.targets, box: [1] })).toEqual([
      {
        path: "",
        message:
          'one figure, "wall", "magic", "column", "product", "number", "targets", "weights", "window" or "tally"',
      },
    ]);
    expect(errorsOf({ targets: [{ id: "a", rings: 5, hits: [1, 4] }] })).toEqual([
      { path: "/targets/0/rings", message: "an array of 2 to 3 items" },
      { path: "/targets/0/hits/1", message: "a whole number from 1 to 3" },
    ]);
  });
});

describe("the goals of a target", () => {
  test("score: what a board's darts score, read off them, met where its option is chosen", () => {
    const scene = read(kai);
    expect(sums.asks?.(scene)).toEqual({
      key: "value",
      value: 5,
      witness: {
        board: "board-kai",
        darts: ["board-kai-dart-1", "board-kai-dart-2"],
        each: [4, 1],
      },
    });
    const start = sums.start(scene);
    expect(start).toEqual({ chosen: null });
    expect(sums.meets(scene, play(scene, start, { choose: 5 }))).toBe(true);
    expect(sums.meets(scene, play(scene, start, { choose: 4 }))).toBe(false);
    expect(sums.meets(scene, { chosen: 7 })).toBe(false);
    expect(read({ targets: kai.targets, goal: kai.goal }).goal).toMatchObject({ answer: 5 });
  });

  test("impossible: the one option no throw makes, each answered on the core", () => {
    const scene = read(nadia);
    const asks = sums.asks?.(scene);
    expect(asks).toMatchObject({ key: "value", value: 9 });
    expect(asks && "witness" in asks && asks.witness.made).toEqual([
      [1, 1],
      [1, 4],
      [4, 4],
      null,
      [6, 6],
    ]);
    const tariq = { targets: [{ id: "t", rings: [5, 3, 1] }], options: [3, 7, 10, 11, 15] };
    expect(read({ ...tariq, goal: { impossible: 3 } }).goal).toMatchObject({ answer: 10 });
    expect(errorsOf({ ...tariq, goal: { impossible: 2 } })).toEqual([
      { path: "/options", message: "exactly one option the darts cannot make: 3, 7, 11, 15 are" },
    ]);
    expect(errorsOf({ ...tariq, options: [3, 5], goal: { impossible: 3 } })).toEqual([
      { path: "/options", message: "exactly one option the darts cannot make: none is" },
    ]);
    const board = { id: "t", label: null, rings: [5, 3, 1], hits: [] };
    expect(madeBy(board, 3, [10, 3])).toEqual({ made: [null, [1, 1, 1]], none: [10] });
    expect(madeBy(board, 3, [10, 3], 1)).toBeUndefined();
  });

  test("most and fewest: the board by its part, its witness every board's score", () => {
    expect(sums.asks?.(read(most))).toEqual({
      key: "parts",
      parts: ["board-chidi"],
      witness: {
        boards: ["board-aiko", "board-bram", "board-chidi", "board-dana"],
        scores: [4, 4, 5, 3],
      },
    });
    expect(sums.asks?.(read({ ...most, goal: { fewest: true } }))).toMatchObject({
      parts: ["board-dana"],
    });
    const scene = read(most);
    expect(sums.start(scene)).toEqual({});
    expect(sums.meets(scene, {})).toBe(false);
    expect(sums.moves(scene, {})).toEqual([]);
  });

  test("refuse a goal the target does not answer, each with its path", () => {
    const one = { targets: [{ id: "a", label: "Ana", rings: [3, 1], hits: [1] }] };
    expect(errorsOf({ ...one, goal: { score: "b" } })).toEqual([
      { path: "/goal/score", message: "the ID of a board with darts" },
    ]);
    expect(errorsOf({ targets: [{ id: "a", rings: [3, 1] }], goal: { score: "a" } })).toEqual([
      { path: "/goal/score", message: "the ID of a board with darts" },
    ]);
    expect(errorsOf({ ...one, goal: { most: true } })).toEqual([
      { path: "/targets", message: "two boards at least, which the goal compares" },
    ]);
    expect(errorsOf({ ...most, goal: { most: false } })).toEqual([
      { path: "/goal/most", message: "true" },
    ]);
    const unnamed = { targets: [most.targets[0], { id: "b", rings: ring, hits: [2] }] };
    expect(errorsOf({ ...unnamed, goal: { fewest: true } })).toEqual([
      {
        path: "/targets/1",
        message: 'the member "label" is missing, which names a board compared',
      },
    ]);
    expect(errorsOf({ ...most, options: [4, 5] })).toEqual([
      { path: "/options", message: "no options beside a goal that names a board" },
    ]);
    expect(errorsOf({ ...most, goal: { fewest: true, most: true } })).toEqual([
      { path: "/goal", message: "one goal, score, impossible, most, fewest" },
    ]);
    expect(errorsOf({ ...most, goal: { value: "slot-1" } })).toEqual([
      { path: "/goal/value", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ ...nadia, targets: [...nadia.targets, most.targets[0]] })).toEqual([
      { path: "/targets", message: "one board, with no darts, which the darts hit" },
    ]);
    expect(errorsOf(withoutOptions)).toEqual([
      { path: "/goal", message: "options beside the goal, which it reads" },
    ]);
    expect(errorsOf({ ...nadia, goal: { impossible: 5 } })).toEqual([
      { path: "/goal/impossible", message: "a whole number from 1 to 4" },
    ]);
    expect(errorsOf({ ...kai, options: [2, 4] })).toEqual([
      { path: "/options", message: "options that hold the answer, 5" },
    ]);
    expect(errorsOf({ wall: [[3], [1, 2]], box: [3], goal: { score: "a" } })).toEqual([
      { path: "/goal/score", message: "no member of this name is allowed here" },
    ]);
  });
});

describe("the throws", () => {
  test("land in a ring each, the rings ascending, two orders one state, up to the darts named", () => {
    const scene = read(nadia);
    const start = sums.start(scene);
    expect(start).toEqual({ darts: {}, chosen: null });
    const one = play(scene, start, toss("nadia", 3), toss("nadia", 1));
    expect(one).toEqual(play(scene, start, toss("nadia", 1), toss("nadia", 3)));
    expect(one).toEqual({ darts: { nadia: [1, 3] }, chosen: null });
    expect(refusal(scene, one, toss("nadia", 2))).toBe("no-dart");
    expect(play(scene, one, { choose: 9 })).toEqual({ darts: { nadia: [1, 3] }, chosen: 9 });
  });

  test("refuse what no throw is, each with its reason", () => {
    const scene = read(nadia);
    const start = sums.start(scene);
    expect(refusal(scene, start, toss("dana", 1))).toBe("no-board");
    expect(refusal(scene, start, toss("nadia", 4))).toBe("no-ring");
    expect(refusal(scene, start, toss("nadia", 0))).toBe("no-ring");
    expect(refusal(scene, start, { throw: { board: "nadia" } })).toBe("not-a-move");
    expect(refusal(scene, start, { throw: 1 })).toBe("not-a-move");
    expect(refusal(scene, start, { choose: 3 })).toBe("no-option");
    expect(refusal(scene, start, { choose: "9" })).toBe("not-a-move");
    expect(refusal(scene, start, { fill: { at: "slot-1", number: 2 } })).toBe("op-not-in-scene");
    const given = read({
      ...nadia,
      targets: [{ ...nadia.targets[0], hits: [1] }],
      goal: undefined,
    });
    expect(refusal(given, sums.start(given), toss("nadia", 1))).toBe("op-not-in-scene");
    const two = read({
      targets: [
        { id: "a", rings: [5, 1] },
        { id: "b", rings: [5, 1], hits: [1] },
      ],
      options: [2, 4],
    });
    expect(refusal(two, sums.start(two), toss("b", 1))).toBe("op-not-in-scene");
    const wall = read({ wall: [[3], [1, 2]], box: [3] });
    expect(refusal(wall, {}, toss("a", 1))).toBe("op-not-in-scene");
    // A throw names a move of the kind, so a wall refuses even one of no form as no move of its own.
    expect(refusal(wall, {}, { throw: 1 })).toBe("op-not-in-scene");
  });

  test("read a state from outside: a ring the board lacks and a dart past those named as none", () => {
    const scene = read(nadia);
    expect(dartsOf(scene, { darts: { nadia: [3, 9, "x", 1, 2] } } as unknown as State)).toEqual([
      1, 3,
    ]);
    expect(dartsOf(scene, { darts: { nadia: 3 } } as unknown as State)).toEqual([]);
    expect(dartsOf(scene, { darts: [] } as unknown as State)).toEqual([]);
    expect(dartsOf(read(kai), { darts: { kai: [1] } })).toEqual([]);
  });

  test("list a throw into each ring while darts are left, then each option", () => {
    const scene = read(nadia);
    const start = sums.start(scene);
    expect(sums.moves(scene, start)).toEqual([
      toss("nadia", 1),
      toss("nadia", 2),
      toss("nadia", 3),
      ...[2, 5, 8, 9, 12].map((choose) => ({ choose })),
    ]);
    const full = play(scene, start, toss("nadia", 1), toss("nadia", 1));
    expect(sums.moves(scene, full)).toHaveLength(5);
  });
});

describe("the limits of a target", () => {
  test("hold the most darts thrown into the most rings beside the most options far within both", () => {
    const scene = {
      targets: [{ id: "a", rings: [3, 2, 1] }],
      options: [4, 5, 6, 7, 8, 13],
      goal: { impossible: maxDarts },
    };
    const graph = stateGraph(sums, scene, "0");
    // The darts in each ring, from none to four, each count of them with each choice or none.
    const throws = [0, 1, 2, 3, 4].reduce((sum, n) => sum + ((n + 1) * (n + 2)) / 2, 0);
    expect(graph.ok && graph.graph.nodes.length).toBe(throws * 7);
    expect(throws * 7).toBeLessThan(limit);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 20);
  });
});

describe("the schema of a target", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(sumsSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  // A scene, whether the schema takes it, and whether the kind reads it: the kind refuses some the
  // schema takes — a tie, options that leave two totals or none —, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["Nadia's", nadia, true, true],
    ["the most", most, true, true],
    ["Kai's", kai, true, true],
    ["a target alone", { targets: most.targets }, true, true],
    ["options beside a wall", { wall: [[3], [1, 2]], options: [3, 4] }, false, false],
    ["a box beside a target", { ...kai, box: [5] }, false, false],
    ["impossible with no options", withoutOptions, false, false],
    ["value beside a target", { ...kai, goal: { value: "slot-1" } }, false, false],
    ["score beside a wall", { wall: [[3], [1, 2]], box: [3], goal: { score: "a" } }, false, false],
    ["an ID with a hyphen", { targets: [{ id: "a-b", rings: ring }] }, false, false],
    ["five darts", { targets: [{ id: "a", rings: ring, hits: [1, 1, 1, 1, 1] }] }, false, false],
    ["one ring", { targets: [{ id: "a", rings: [3] }] }, false, false],
    ["five boards", { targets: [...most.targets, { id: "e", rings: ring }] }, false, false],
    ["an option twice", { ...kai, options: [5, 5] }, false, false],
    ["a tie", { ...most, targets: most.targets.slice(0, 2) }, true, false],
    ["two totals no darts make", { ...nadia, options: [3, 9] }, true, false],
  ];

  test.each(samples)("%s: the schema %s, the kind %s", (_, scene, schema, kind) => {
    expect(sceneValid(scene)).toBe(schema);
    expect(sums.read(scene).ok).toBe(kind);
  });

  test("takes the moves, states and keys of a target, and refuses others", () => {
    const scene = read(nadia);
    const state = play(scene, sums.start(scene), toss("nadia", 2), { choose: 9 });
    expect(stateValid(state)).toBe(true);
    for (const move of sums.moves(scene, state)) expect(moveValid(move)).toBe(true);
    expect(stateValid({ darts: { nadia: [1, 1, 1, 1, 1] } })).toBe(false);
    expect(stateValid({ darts: { nadia: [] } })).toBe(false);
    expect(moveValid({ throw: { board: "nadia", ring: 4 } })).toBe(false);
    expect(moveValid({ throw: { board: "nadia" } })).toBe(false);
    expect(keyValid(100)).toBe(true);
    expect(keyValid(["board-chidi"])).toBe(true);
    expect(keyValid(["board-chidi", "board-dana"])).toBe(false);
    expect(keyValid(["chidi"])).toBe(false);
  });
});

describe("the tasks of the topic", () => {
  // The key of each task's answer slot in the module, as it is written.
  const tasks: Readonly<Record<string, string>> = {
    "number-puzzles-brick-below-eleven": "7",
    "number-puzzles-middle-of-seventeen": "10",
    "number-puzzles-priya-wall": "17",
    "number-puzzles-two-brick-top": "15",
    "number-puzzles-wall-gap-below": "19",
    "number-puzzles-wall-top": "11",
    "number-puzzles-wall-two-gaps": "4",
    "number-puzzles-cross-cards": "3",
    "number-puzzles-cross-of-ten": "3",
    "number-puzzles-cross-of-twelve": "4",
    "number-puzzles-triangle-own-sums": "7",
    "number-puzzles-triangle-ten": "5",
    "number-puzzles-darts-score": "7",
    "number-puzzles-kai-two-darts": "5",
    "number-puzzles-mei-four-darts": "7",
    "number-puzzles-most-points": "Chidi",
    "number-puzzles-fewest-on-six-rings": "Gus",
    "number-puzzles-nadia-two-darts": "9",
    "number-puzzles-tariq-three-darts": "10",
    "number-puzzles-two-darts-total": "8",
    // Grade 2's, the lesson's own four.
    "number-puzzles-table-two-by-two": "22",
    "number-puzzles-wall-down-from-top": "28",
    "number-puzzles-jamal-four-rows": "82",
    "number-puzzles-table-three-by-three": "7",
  };

  test.each(Object.entries(tasks))("%s proves the task's key, %s", (task, key) => {
    const file = new URL(`./vectors/${task}.json`, import.meta.url);
    const vector = JSON.parse(readFileSync(file, "utf8")) as { scene: unknown; proof: Json };
    const proof = proofJson(prove(sums, vector.scene, "0"));
    expect(proof).toEqual(vector.proof);
    const proved = (proof as { readonly key?: unknown }).key as number | readonly string[];
    // A number is written in figures; a board is the label its statement names it by.
    const written =
      typeof proved === "number"
        ? String(proved)
        : read(vector.scene).targets?.find((board) => `board-${board.id}` === proved[0])?.label;
    expect(written).toBe(key);
  });

  test("every vector named by a task is of this table", { timeout: 60_000 }, () => {
    const files = readdirSync(new URL("./vectors/", import.meta.url))
      // A lesson's stages name their grade, and no task.
      .filter((file) => /^number-puzzles-(?!\d-)/.test(file))
      .map((file) => file.replace(/\.json$/, ""));
    expect(new Set(files)).toEqual(new Set(Object.keys(tasks)));
  });
});
