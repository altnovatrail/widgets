import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { constraintsLimit, derive, solve } from "../../cores/constraints.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import { TRY, wallProblem } from "./goals.ts";
import { limit, sums, workLimit } from "./index.ts";
import { chosenOf, filledOf, type Move, type Scene, type State } from "./kind.ts";
import { parts } from "./parts.ts";
import { schemaId, sumsSchema, version } from "./schema.ts";
import handles from "./sums.handles.json" with { type: "json" };
import { type Brick, bricksOf, stacks } from "./wall.ts";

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

const fill = (brick: string, number: number): Move => ({ fill: { at: brick, number } });

// The lesson's key: the top 15, the middle row empty, the bottom 2, "?" and 7, Pip's box of nine.
const wall: Brick[][] = [[15], [null, null], [2, "?", 7]];
const box = [2, 3, 4, 5, 6, 7, 9, 10, 12];
const key = { wall, box, goal: { value: "brick-1-2" } };

describe("the wall", () => {
  test("keeps its bricks from the bottom row up, each row from the left", () => {
    const bricks = bricksOf(wall);
    expect(bricks.map((brick) => brick.id)).toEqual([
      ...["brick-1-1", "brick-1-2", "brick-1-3", "brick-2-1", "brick-2-2", "brick-3-1"],
    ]);
    expect(bricks.map((brick) => brick.holds)).toEqual([2, "?", 7, null, null, 15]);
    expect(stacks(bricks)).toEqual([
      { top: 3, under: [0, 1] },
      { top: 4, under: [1, 2] },
      { top: 5, under: [3, 4] },
    ]);
  });

  test("is a problem of the core: a brick to fill a variable, a brick above a constraint linear", () => {
    const { problem, clues, places } = wallProblem(bricksOf(wall));
    expect(places).toEqual([1, 3, 4]);
    expect(clues).toEqual(["brick-2-1", "brick-2-2", "brick-3-1"]);
    expect(problem.constraints).toEqual([
      {
        kind: "linear",
        terms: [
          { variable: 1, factor: 1 },
          { variable: 0, factor: -1 },
        ],
        relation: "equal",
        total: 2,
      },
      {
        kind: "linear",
        terms: [
          { variable: 2, factor: 1 },
          { variable: 0, factor: -1 },
        ],
        relation: "equal",
        total: 7,
      },
      {
        kind: "linear",
        terms: [
          { variable: 1, factor: -1 },
          { variable: 2, factor: -1 },
        ],
        relation: "equal",
        total: -15,
      },
    ]);
    expect(problem.domains[0]).toHaveLength(21);
    expect(solve(problem, constraintsLimit)).toMatchObject({
      outcome: "one",
      solutions: [[3, 5, 10]],
    });
  });

  test("tried, holds each brick tried and keeps the rule of a brick to fill alone", () => {
    const { problem, clues } = wallProblem(bricksOf(wall), new Map([[1, 5]]));
    expect(clues).toEqual([TRY, "brick-2-1", "brick-2-2"]);
    expect(problem.constraints[0]).toEqual({ kind: "in", variable: 0, values: [5] });
    const derived = derive(problem, constraintsLimit);
    expect("end" in derived && derived.end).toBe("solved");
    expect("domains" in derived && derived.domains).toEqual([[5], [7], [12]]);
  });
});

describe("the scene", () => {
  test('reads the wall, the box, the "?" and the goal answered on the core', () => {
    const scene = read(key);
    expect(scene.asked).toBe(1);
    expect(scene.box).toEqual(box);
    expect(scene.goal).toMatchObject({ asks: "value", at: 1, answer: 3 });
    const bare = read({ wall: [[5], [2, 3]] });
    expect([bare.asked, bare.box, bare.goal]).toEqual([null, null, null]);
    expect(read({ ...key, goal: { fill: true } }).goal).toMatchObject({
      asks: "fill",
      filling: new Map([
        [1, 3],
        [3, 5],
        [4, 10],
      ]),
    });
  });

  test("refuses with a path for each error", () => {
    expect(errorsOf(null)).toEqual([{ path: "", message: "an object" }]);
    expect(errorsOf({})).toEqual([{ path: "", message: 'the member "wall" is missing' }]);
    expect(errorsOf({ wall: [[1]] })).toEqual([
      { path: "/wall", message: "an array of 2 to 3 items" },
    ]);
    expect(errorsOf({ wall: [[5], [2, 3], [1, 1, 2], [0, 0, 0, 0]] })).toHaveLength(1);
    expect(
      errorsOf({
        wall: [
          [5, 1],
          [2, 3],
        ],
      }),
    ).toEqual([{ path: "/wall/0", message: "an array of exactly 1 items" }]);
    expect(errorsOf({ wall: [["x"], [2.5, -1]] })).toEqual([
      { path: "/wall/0/0", message: 'a whole number from 0 to 20, null or "?"' },
      { path: "/wall/1/0", message: "a whole number from 0 to 20" },
      { path: "/wall/1/1", message: "a whole number from 0 to 20" },
    ]);
    expect(errorsOf({ wall: [["?"], ["?", 3]] })).toEqual([
      { path: "/wall/0/0", message: 'one "?" at most' },
    ]);
    expect(errorsOf({ wall: [[6], [2, 3]] })).toEqual([
      { path: "/wall/0/0", message: "the sum of the two bricks under it, 5" },
    ]);
    expect(errorsOf({ wall, box: [21, 1.5] })).toEqual([
      { path: "/box/0", message: "a whole number from 0 to 20" },
      { path: "/box/1", message: "a whole number from 0 to 20" },
    ]);
    expect(errorsOf({ wall, box: Array.from({ length: 11 }, () => 1) })).toHaveLength(1);
  });

  test("refuses a goal it cannot answer or a box cannot meet", () => {
    const goal = (members: unknown, more: object = {}) =>
      errorsOf({ ...key, goal: members, ...more });
    expect(goal({})).toEqual([{ path: "/goal", message: "one goal, value or fill" }]);
    expect(goal({ value: "brick-1-2", fill: true })).toEqual([
      { path: "/goal", message: "one goal, value or fill" },
    ]);
    expect(goal({ sum: 1 })).toEqual([
      { path: "/goal/sum", message: "no member of this name is allowed here" },
    ]);
    expect(goal({ fill: true }, { box: undefined })).toEqual([
      { path: "/goal", message: "a goal only beside Pip's box, whose numbers meet it" },
    ]);
    expect(goal({ value: "brick-2-1" })).toEqual([
      { path: "/goal/value", message: 'the "?" of the wall, brick-1-2' },
    ]);
    expect(goal({ value: "brick-1-2" }, { wall: [[15], [null, null], [2, 3, 7]] })).toEqual([
      { path: "/goal/value", message: 'a wall with a "?", which the goal asks' },
    ]);
    expect(goal({ value: "brick-1-2" }, { box: [5] })).toEqual([
      { path: "/box", message: "a box that holds the answer, 3" },
    ]);
    expect(goal({ fill: true }, { box: [3, 5] })).toEqual([
      { path: "/box", message: "a box that holds each number of the filling: it lacks 10" },
    ]);
    expect(goal({ fill: true }, { wall: [[5], [2, 3]] })).toEqual([
      { path: "/goal/fill", message: 'a wall with a brick to fill, empty or the "?"' },
    ]);
    for (const fill of [false, {}, []]) {
      expect(goal({ fill })).toEqual([
        {
          path: "/goal/fill",
          message: "true, or the bricks tried, at least one, each with its number",
        },
      ]);
    }
    expect(
      goal({ fill: { "brick-1-1": 2, "brick-4-1": 1, "brick-2-1": 8, "brick-2-2": 21 } }),
    ).toEqual([
      { path: "/goal/fill/brick-1-1", message: 'an empty brick or the "?" of the wall' },
      { path: "/goal/fill/brick-4-1", message: 'an empty brick or the "?" of the wall' },
      { path: "/goal/fill/brick-2-1", message: "a number of the box" },
      { path: "/goal/fill/brick-2-2", message: "a whole number from 0 to 20" },
    ]);
    // A try in a middle brick tells the bricks under it by its own rule: 9 in the middle right
    // tells the "?" 2, and the middle left is then 4; the top 15 is left as given.
    expect(read({ ...key, goal: { fill: { "brick-2-2": 9 } } }).goal).toMatchObject({
      filling: new Map([
        [1, 2],
        [3, 4],
        [4, 9],
      ]),
    });
    // A try that fills no brick under the bottom left leaves it open.
    expect(
      goal({ fill: { "brick-1-2": 3 } }, { wall: [[null], [null, null], [null, "?", 7]] }),
    ).toEqual([
      {
        path: "/goal/fill",
        message: "a try that fills every empty brick, each the sum of the two under it",
      },
    ]);
    expect(goal({ fill: true }, { wall: [[null], [null, null], [2, "?", 7]] })).toEqual([
      { path: "/goal/fill", message: "a wall with one filling: two fillings differ" },
    ]);
    expect(goal({ fill: true }, { wall: [[5], [null, null], [4, "?", 4]] })).toEqual([
      { path: "/goal/fill", message: "a wall some numbers from 0 to 20 fill" },
    ]);
  });
});

describe("the parts", () => {
  test("are the bricks from the bottom up, then the box and its cards, a second card counted", () => {
    const scene = read({ wall: [["?"], [null, 4]], box: [5, 5, 9] });
    expect(parts(scene).map((part) => part.id)).toEqual([
      ...["brick-1-1", "brick-1-2", "brick-2-1", "box", "box-5", "box-5-2", "box-9"],
    ]);
    expect(parts(scene)[2]).toEqual({ id: "brick-2-1", of: "brick", row: 2, place: 1 });
    expect(parts(scene)[5]).toEqual({ id: "box-5-2", of: "card", number: 5, copy: 2 });
    expect(parts(read({ wall: [[5], [2, 3]] }))).toHaveLength(3);
  });
});

describe("the moves", () => {
  const scene = read(key);
  const start = sums.start(scene);

  test("start with nothing filled and nothing chosen where the scene has a box, {} where none", () => {
    expect(start).toEqual({ filled: {}, chosen: null });
    expect(sums.start(read({ wall }))).toEqual({});
  });

  test("fill a brick to fill, in place of a number put before, two orders one state", () => {
    const one = play(
      scene,
      start,
      fill("brick-2-2", 12),
      fill("brick-1-2", 5),
      fill("brick-1-2", 3),
    );
    const two = play(scene, start, fill("brick-1-2", 3), fill("brick-2-2", 12));
    expect(one).toEqual(two);
    expect(Object.keys(one.filled ?? {})).toEqual(["brick-1-2", "brick-2-2"]);
  });

  test("choose a card, move the choice and let it go, keeping the fills", () => {
    const filled = play(scene, start, fill("brick-2-1", 5));
    const chosen = play(scene, filled, { choose: 4 });
    expect(chosen).toEqual({ filled: { "brick-2-1": 5 }, chosen: 4 });
    expect(play(scene, chosen, { choose: 9 }).chosen).toBe(9);
    expect(play(scene, chosen, { choose: 4 })).toEqual({
      filled: { "brick-2-1": 5 },
      chosen: null,
    });
  });

  test("refuse a brick given, one the wall lacks, a number the box lacks and what is no move", () => {
    expect(refusal(scene, start, fill("brick-1-1", 3))).toBe("given");
    expect(refusal(scene, start, fill("brick-3-2", 3))).toBe("no-place");
    expect(refusal(scene, start, fill("brick-1-2", 8))).toBe("not-in-box");
    expect(refusal(scene, start, { choose: 8 })).toBe("not-in-box");
    for (const move of [
      null,
      { fill: { at: "brick-1-2" } },
      { fill: { at: "brick-1-2", number: "3" } },
      { fill: { at: 1, number: 3 } },
      { fill: { at: "brick-1-2", number: 3, more: 1 } },
      { fill: null },
      { choose: "3" },
      { choose: 3, fill: fill("brick-1-2", 3) },
      { throw: 1 },
    ]) {
      expect(refusal(scene, start, move)).toBe("not-a-move");
    }
    const look = read({ wall });
    expect(refusal(look, {}, fill("brick-1-2", 3))).toBe("op-not-in-scene");
    expect(refusal(look, {}, { choose: 3 })).toBe("op-not-in-scene");
  });

  test('list the fills of the "?" by each number of the box but the one there, then each choice', () => {
    const cases = read({ wall: [["?"], [null, 4]], box: [5, 5, 9] });
    expect(sums.moves(cases, sums.start(cases))).toEqual([
      fill("brick-2-1", 5),
      fill("brick-2-1", 9),
      { choose: 5 },
      { choose: 9 },
    ]);
    const filled = play(cases, sums.start(cases), fill("brick-2-1", 9));
    expect(sums.moves(cases, filled)).toEqual([fill("brick-2-1", 5), { choose: 5 }, { choose: 9 }]);
    const noAsk = read({ wall: [[null], [2, 3]], box: [5] });
    expect(sums.moves(noAsk, sums.start(noAsk))).toEqual([{ choose: 5 }]);
    expect(sums.moves(read({ wall }), {})).toEqual([]);
  });

  test("read a state from outside: a brick no tap fills, or a number the box lacks, as none", () => {
    expect(
      filledOf(scene, {
        filled: { "brick-1-2": 3, "brick-1-1": 3, "brick-2-1": 11, "brick-2-2": "10" as never },
      }),
    ).toEqual(new Map([[1, 3]]));
    expect(filledOf(scene, { filled: [] as never }).size).toBe(0);
    expect(filledOf(scene, null as never).size).toBe(0);
    expect(chosenOf(scene, { chosen: 8 })).toBeNull();
    expect(chosenOf(scene, { chosen: 3 })).toBe(3);
    expect(chosenOf(read({ wall }), { chosen: 3 })).toBeNull();
  });
});

describe("the goals", () => {
  test('value: met where the "?" holds the answer, or with nothing put there its card is chosen', () => {
    const scene = read(key);
    const start = sums.start(scene);
    expect(sums.hasGoal(scene)).toBe(true);
    expect(sums.hasGoal(read({ wall }))).toBe(false);
    expect(sums.meets(read({ wall }), {})).toBe(false);
    expect(sums.meets(scene, start)).toBe(false);
    expect(sums.meets(scene, play(scene, start, { choose: 3 }))).toBe(true);
    expect(sums.meets(scene, play(scene, start, fill("brick-1-2", 3)))).toBe(true);
    expect(sums.meets(scene, play(scene, start, fill("brick-1-2", 5), { choose: 3 }))).toBe(false);
    expect(proofJson(prove(sums, key, "0"))).toMatchObject({
      key: 3,
      asks: "value",
      witness: { at: "brick-1-2" },
    });
  });

  test("fill: met where every brick to fill holds its number, its key their numbers in order", () => {
    const tried = { ...key, goal: { fill: { "brick-1-2": 5 } } };
    const scene = read(tried);
    const step2 = play(scene, sums.start(scene), fill("brick-1-2", 5), fill("brick-2-1", 7));
    expect(sums.meets(scene, step2)).toBe(false);
    expect(sums.meets(scene, play(scene, step2, fill("brick-2-2", 12)))).toBe(true);
    expect(proofJson(prove(sums, tried, "0"))).toMatchObject({
      key: [5, 7, 12],
      asks: "values",
      witness: { places: ["brick-1-2", "brick-2-1", "brick-2-2"] },
    });
    expect(proofJson(prove(sums, { ...key, goal: { fill: true } }, "0"))).toMatchObject({
      key: [3, 5, 10],
    });
  });
});

describe("the limits", () => {
  // The most states a wall's graph holds: a "?" and a box of ten numbers, each filled and chosen.
  const largest = {
    wall: [["?"], [null, null], [null, null, null]],
    box: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  };

  test('hold the largest box beside a "?" far within both', () => {
    const graph = stateGraph(sums, largest, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(11 * 11);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 20);
    expect(11 * 11).toBeLessThan(limit);
  });
});

describe("the schema", () => {
  test("is the file kinds/sums/sums.schema.json", async () => {
    const text = `${JSON.stringify(sumsSchema(), null, 2)}\n`;
    await expect(text).toMatchFileSnapshot("./sums.schema.json");
  });

  test("names its version in its $id and keeps the conventions of the format's schemas", () => {
    expect(sumsSchema().$id).toBe(schemaId(version));
    expect(conventions(sumsSchema())).toEqual([]);
  });

  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(sumsSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  // A scene, whether the schema takes it, and whether the kind reads it. The kind refuses some
  // that the schema takes — a second "?", a brick not the sum of the two under it, a goal the wall
  // does not answer or the box cannot meet —, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the key", key, true, true],
    ["a wall alone", { wall }, true, true],
    ["a wall of two rows", { wall: [[5], [2, 3]] }, true, true],
    ["fill true", { ...key, goal: { fill: true } }, true, true],
    ["fill tried", { ...key, goal: { fill: { "brick-1-2": 5 } } }, true, true],
    ["a box of one number twice", { wall, box: [5, 5] }, true, true],
    ["no wall", { box }, false, false],
    ["a wall of one row", { wall: [[5]] }, false, false],
    ["a wall of four rows", { wall: [[5], [2, 3], [1, 1, 2], [0, 1, 0, 2]] }, false, false],
    [
      "a top of two bricks",
      {
        wall: [
          [5, 1],
          [2, 3, 4],
        ],
      },
      false,
      false,
    ],
    ["a row too short", { wall: [[5], [2]] }, false, false],
    ["a number past 20", { wall: [[21], [null, null]] }, false, false],
    ["a brick of no form", { wall: [["x"], [null, null]] }, false, false],
    ["an empty box", { wall, box: [] }, false, false],
    ["a box of eleven", { wall, box: Array.from({ length: 11 }, () => 1) }, false, false],
    ["a goal with no box", { wall, goal: key.goal }, false, false],
    ["two goals", { ...key, goal: { value: "brick-1-2", fill: true } }, false, false],
    ["no goal named", { ...key, goal: {} }, false, false],
    ["fill false", { ...key, goal: { fill: false } }, false, false],
    ["fill of no brick", { ...key, goal: { fill: {} } }, false, false],
    ["a try of no part", { ...key, goal: { fill: { brick: 5 } } }, false, false],
    ["a value of no part", { ...key, goal: { value: "top" } }, false, false],
    ["a member no scene has", { ...key, shown: 1 }, false, false],
    ['two "?"', { wall: [["?"], ["?", 3]] }, true, false],
    ["a brick not the sum", { wall: [[6], [2, 3]] }, true, false],
    ["a goal of another brick", { ...key, goal: { value: "brick-2-1" } }, true, false],
    ["a box that lacks the answer", { ...key, box: [5] }, true, false],
    ["a try of a brick given", { ...key, goal: { fill: { "brick-1-1": 2 } } }, true, false],
  ];

  test.each(samples)("%s: the schema %s, the kind %s", (_, scene, schema, kind) => {
    expect(sceneValid(scene)).toBe(schema);
    expect(sums.read(scene).ok).toBe(kind);
  });

  test("takes the kind's moves, states and keys, and refuses others", () => {
    const scene = read(key);
    const state = play(scene, sums.start(scene), fill("brick-1-2", 5), { choose: 3 });
    expect(stateValid(state)).toBe(true);
    expect(stateValid({})).toBe(true);
    expect(stateValid({ filled: { "brick-4-1": 1 } })).toBe(false);
    expect(stateValid({ filled: { "brick-1-1": 21 } })).toBe(false);
    for (const move of sums.moves(scene, state)) expect(moveValid(move)).toBe(true);
    expect(moveValid({ fill: { at: "brick-1-2", number: 3 }, choose: 3 })).toBe(false);
    expect(moveValid({ fill: { at: "brick-1-2" } })).toBe(false);
    expect(moveValid({ choose: 21 })).toBe(false);
    expect(keyValid(3)).toBe(true);
    expect(keyValid([5, 7, 12])).toBe(true);
    expect(keyValid([])).toBe(false);
    expect(keyValid(21)).toBe(false);
    expect(keyValid("unreachable")).toBe(false);
  });
});

test("the handles file is the shell's handles, as they are, until the kind's drawing adds its own", () => {
  expect(handles).toEqual(shell);
});
