import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { constraintsLimit, derive, solve } from "../../cores/constraints.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import { figureProblem, largestOf, POOL, TRY, workedOut } from "./goals.ts";
import { limit, sums, workLimit } from "./index.ts";
import { chosenOf, filledOf, heldAt, type Move, type Scene, type State } from "./kind.ts";
import { parts } from "./parts.ts";
import { figureOf } from "./scene.ts";
import { schemaId, sumsSchema, version } from "./schema.ts";
import { answer, solvingSteps } from "./showings.ts";
import handles from "./sums.handles.json" with { type: "json" };
import { supposition } from "./suppose.ts";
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
const take = (at: string, number: number): Move => ({ take: { at, number } });

// The lesson's key: the top 15, the middle row empty, the bottom 2, "?" and 7, the row of options of nine.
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
    const { problem, clues, places } = figureProblem(figureOf(read({ wall })));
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
    expect(problem.domains[0]).toHaveLength(101);
    expect(solve(problem, constraintsLimit)).toMatchObject({
      outcome: "one",
      solutions: [[3, 5, 10]],
    });
  });

  test("tried, holds each brick tried and keeps the rule of a brick to fill alone", () => {
    const { problem, clues } = figureProblem(figureOf(read({ wall })), {
      tried: new Map([[1, 5]]),
    });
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
    expect(errorsOf({})).toEqual([
      {
        path: "",
        message:
          'one figure, "wall", "magic", "column", "product", "number", "targets", "weights", "window" or "tally"',
      },
    ]);
    expect(errorsOf({ wall: [[1]] })).toEqual([
      { path: "/wall", message: "an array of 2 to 4 items" },
    ]);
    expect(
      errorsOf({ wall: [[5], [2, 3], [1, 1, 2], [0, 0, 0, 0], [0, 0, 0, 0, 0]] }),
    ).toHaveLength(1);
    expect(
      errorsOf({
        wall: [
          [5, 1],
          [2, 3],
        ],
      }),
    ).toEqual([{ path: "/wall/0", message: "an array of exactly 1 items" }]);
    expect(errorsOf({ wall: [["x"], [2.5, -1]] })).toEqual([
      { path: "/wall/0/0", message: 'a whole number from 0 to 10000, null or "?"' },
      { path: "/wall/1/0", message: "a whole number from 0 to 10000" },
      { path: "/wall/1/1", message: "a whole number from 0 to 10000" },
    ]);
    expect(errorsOf({ wall: [["?"], ["?", 3]] })).toEqual([
      { path: "/wall/0/0", message: 'one "?" at most' },
    ]);
    expect(errorsOf({ wall: [[6], [2, 3]] })).toEqual([
      { path: "/wall/0/0", message: "the sum of the two bricks under it, 5" },
    ]);
    expect(errorsOf({ wall, box: [10001, 1.5] })).toEqual([
      { path: "/box/0", message: "a whole number from 0 to 10000" },
      { path: "/box/1", message: "a whole number from 0 to 10000" },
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
      { path: "/goal", message: "a goal only beside the row of options, whose numbers meet it" },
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
      goal({ fill: { "brick-1-1": 2, "brick-4-1": 1, "brick-2-1": 8, "brick-2-2": 10001 } }),
    ).toEqual([
      { path: "/goal/fill/brick-1-1", message: 'an empty brick or the "?" of the wall' },
      { path: "/goal/fill/brick-4-1", message: 'an empty brick or the "?" of the wall' },
      { path: "/goal/fill/brick-2-1", message: "a number of the box" },
      { path: "/goal/fill/brick-2-2", message: "a whole number from 0 to 10000" },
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
    expect(goal({ fill: true }, { wall: [[20], [null, null], [2, "?", null]] })).toEqual([
      { path: "/goal/fill", message: "a wall with one filling: two fillings differ" },
    ]);
    expect(goal({ fill: true }, { wall: [[5], [null, null], [4, "?", 4]] })).toEqual([
      { path: "/goal/fill", message: "a wall some numbers from 0 to 100 fill" },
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

  test("take a number out of the place that holds it, keeping the other fills and the choice", () => {
    const two = play(
      scene,
      start,
      fill("brick-2-1", 5),
      fill("brick-1-2", 3),
      { choose: 4 },
      take("brick-1-2", 3),
    );
    expect(two).toEqual({ filled: { "brick-2-1": 5 }, chosen: 4 });
    expect(play(scene, two, take("brick-2-1", 5), { choose: 4 })).toEqual(start);
    // A fill made twice, as a tutor's call may be, keeps the number; a take clears a supposition.
    const put = play(scene, start, fill("brick-1-2", 3));
    expect(play(scene, put, fill("brick-1-2", 3))).toEqual(put);
    const under = play(scene, put, { suppose: { at: "brick-1-2", number: 5 } });
    expect(play(scene, under, fill("brick-1-2", 3))).toEqual(put);
    expect(play(scene, under, take("brick-1-2", 3))).toEqual(start);
    // The goal met by the "?" is met no more once the "?" is empty.
    expect(sums.meets(scene, put)).toBe(true);
    expect(sums.meets(scene, play(scene, put, take("brick-1-2", 3)))).toBe(false);
  });

  test("refuse to take out a number the place does not hold, and what a fill refuses", () => {
    const put = play(scene, start, fill("brick-1-2", 3));
    expect(refusal(scene, put, take("brick-1-2", 5))).toBe("not-there");
    expect(refusal(scene, put, take("brick-2-1", 3))).toBe("not-there");
    expect(refusal(scene, put, take("brick-1-1", 2))).toBe("given");
    expect(refusal(scene, put, take("brick-3-2", 3))).toBe("no-place");
    expect(refusal(scene, put, take("brick-1-2", 8))).toBe("not-in-box");
    expect(refusal(scene, put, { take: { at: "brick-1-2" } })).toBe("not-a-move");
    expect(refusal(scene, put, { take: "brick-1-2" })).toBe("not-a-move");
  });

  test("tell the number a place shows as put there: none where it is empty, given or supposed", () => {
    const put = play(scene, start, fill("brick-1-2", 3));
    expect(heldAt(scene, put, "brick-1-2")).toBe(3);
    expect(heldAt(scene, put, "brick-2-1")).toBeNull();
    expect(heldAt(scene, put, "brick-1-1")).toBeNull();
    expect(heldAt(scene, put, "slot-1")).toBeNull();
    const under = play(scene, put, { suppose: { at: "brick-1-2", number: 5 } });
    expect(heldAt(scene, under, "brick-1-2")).toBeNull();
    const beside = play(scene, put, { suppose: { at: "brick-2-1", number: 5 } });
    expect(heldAt(scene, beside, "brick-1-2")).toBe(3);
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
      { jump: 1 },
    ]) {
      expect(refusal(scene, start, move)).toBe("not-a-move");
    }
    const look = read({ wall });
    expect(refusal(look, {}, fill("brick-1-2", 3))).toBe("op-not-in-scene");
    expect(refusal(look, {}, { choose: 3 })).toBe("op-not-in-scene");
  });

  test('list the fills of the "?" but the one there, each choice, the suppositions of the "?"', () => {
    const cases = read({ wall: [["?"], [null, 4]], box: [5, 5, 9] });
    const suppose = (number: number): Move => ({ suppose: { at: "brick-2-1", number } });
    expect(sums.moves(cases, sums.start(cases))).toEqual([
      fill("brick-2-1", 5),
      fill("brick-2-1", 9),
      { choose: 5 },
      { choose: 9 },
      suppose(5),
      suppose(9),
    ]);
    const filled = play(cases, sums.start(cases), fill("brick-2-1", 9));
    // A fork's options stand at the start alone.
    expect(sums.moves(cases, filled)).toEqual([fill("brick-2-1", 5), { choose: 5 }, { choose: 9 }]);
    const supposed = play(cases, sums.start(cases), suppose(5));
    expect(sums.moves(cases, supposed).slice(-1)).toEqual([suppose(9)]);
    const noAsk = read({ wall: [[null], [2, 3]], box: [5] });
    expect(sums.moves(noAsk, sums.start(noAsk))).toEqual([{ choose: 5 }]);
    expect(sums.moves(read({ wall }), {})).toEqual([]);
  });

  test("take no choice of a card where the scene says so: refused, listed nowhere, read as none", () => {
    const unchosen = read({ ...key, choose: false });
    expect(unchosen.chooses).toBe(false);
    expect(scene.chooses).toBe(true);
    expect(sums.start(unchosen)).toEqual({ filled: {}, chosen: null });
    for (const move of [{ choose: 5 }, { choose: 8 }, { choose: "3" }]) {
      expect(refusal(unchosen, sums.start(unchosen), move)).toBe("op-not-in-scene");
    }
    expect(refusal(unchosen, sums.start(unchosen), { choose: 3, fill: fill("brick-1-2", 3) })).toBe(
      "not-a-move",
    );
    expect(sums.moves(unchosen, sums.start(unchosen)).some((m) => "choose" in m)).toBe(false);
    expect(chosenOf(unchosen, { filled: {}, chosen: 3 })).toBeNull();
    // The goal value is met by a fill of the "?" alone, no card chosen from outside meeting it.
    expect(sums.meets(unchosen, { filled: {}, chosen: 3 })).toBe(false);
    expect(sums.meets(unchosen, play(unchosen, sums.start(unchosen), fill("brick-1-2", 3)))).toBe(
      true,
    );
    expect(errorsOf({ ...key, choose: true })).toEqual([
      { path: "/choose", message: "false, its one value: a card takes no choice" },
    ]);
    expect(errorsOf({ wall, choose: false })).toEqual([
      { path: "/choose", message: "false only beside the row of options" },
    ]);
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

// The lesson's fork: a triangle, each side 12, the cards 3, 4 and 6 each once.
const fork = {
  magic: { shape: "triangle", slots: [5, "?", null, 2, null, 1], sum: 12 },
  box: [3, 4, 6],
  once: true,
  goal: { value: "slot-2" },
};
const suppose = (at: string, number: number): Move => ({ suppose: { at, number } });

describe("the magic figures", () => {
  test("read the circles, each line with its sum and its tag, a line a sum of the core", () => {
    const scene = read(fork);
    expect(scene.places.map((spot) => spot.holds)).toEqual([5, "?", null, 2, null, 1]);
    expect(scene.magic?.lines).toEqual([
      { name: "right", id: "line-right", slots: [0, 1, 2], sum: 12, tag: null },
      { name: "bottom", id: "line-bottom", slots: [2, 3, 4], sum: 12, tag: null },
      { name: "left", id: "line-left", slots: [4, 5, 0], sum: 12, tag: null },
    ]);
    expect([scene.asked, scene.once, scene.goal]).toMatchObject([1, true, { answer: 3 }]);
    const { problem, clues } = figureProblem(figureOf(scene));
    expect(clues).toEqual(["line-right", "line-bottom", "line-left", POOL]);
    expect(problem.domains).toEqual([
      [3, 4, 6],
      [3, 4, 6],
      [3, 4, 6],
    ]);
    expect(problem.constraints).toEqual([
      { kind: "sum", variables: [0, 1], total: 7 },
      { kind: "sum", variables: [1, 2], total: 10 },
      { kind: "sum", variables: [2], total: 6 },
      { kind: "pool", variables: [0, 1, 2], values: [3, 4, 6] },
    ]);
    const cross = read({ magic: { shape: "cross", slots: [3, 2, 5, "?", 2], sum: 10 } });
    expect(cross.magic?.lines.map((line) => [line.id, line.slots])).toEqual([
      ["line-row", [1, 2, 3]],
      ["line-column", [0, 2, 4]],
    ]);
  });

  test("read a triangle of four on a side, a cross of arms of two and a grid by their lines", () => {
    const slots = (count: number) => Array.from({ length: count }, () => null);
    const lines = (magic: object) =>
      read({ magic }).magic?.lines.map((line) => [line.id, line.slots]);
    expect(lines({ shape: "triangle", side: 4, slots: slots(9), sum: 17 })).toEqual([
      ["line-right", [0, 1, 2, 3]],
      ["line-bottom", [3, 4, 5, 6]],
      ["line-left", [6, 7, 8, 0]],
    ]);
    expect(lines({ shape: "triangle", side: 3, slots: slots(6), sum: 12 })).toEqual(
      lines(fork.magic),
    );
    expect(lines({ shape: "cross", arm: 2, slots: slots(9), sum: 25 })).toEqual([
      ["line-row", [2, 3, 4, 5, 6]],
      ["line-column", [0, 1, 4, 7, 8]],
    ]);
    const square = { shape: "grid", slots: [slots(3), slots(3), slots(3)], sum: 15 };
    expect(lines({ ...square, diagonals: true })).toEqual([
      ["line-row-1", [0, 1, 2]],
      ["line-row-2", [3, 4, 5]],
      ["line-row-3", [6, 7, 8]],
      ["line-column-1", [0, 3, 6]],
      ["line-column-2", [1, 4, 7]],
      ["line-column-3", [2, 5, 8]],
      ["line-diagonal-1", [0, 4, 8]],
      ["line-diagonal-2", [2, 4, 6]],
    ]);
    expect(lines({ ...square, diagonals: false })).toHaveLength(6);
    const wide = read({ magic: { shape: "grid", slots: [[1, 2, "?"], slots(3)], sum: 9 } });
    expect(wide.magic).toMatchObject({ shape: "grid", size: 2, columns: 3 });
    expect(wide.places.map((spot) => [spot.id, spot.holds])).toEqual([
      ["slot-1", 1],
      ["slot-2", 2],
      ["slot-3", "?"],
      ...[4, 5, 6].map((n) => [`slot-${n}`, null]),
    ]);
    expect(wide.magic?.lines.map((line) => line.name)).toEqual([
      ...["row-1", "row-2", "column-1", "column-2", "column-3"],
    ]);
  });

  test("refuse a grid's rows and diagonals, and a size of another shape or past its most", () => {
    const grid = (members: object) => errorsOf({ magic: { shape: "grid", sum: 10, ...members } });
    expect(grid({ slots: [[1, 2]] })).toEqual([
      { path: "/magic/slots", message: "an array of 2 to 3 items" },
    ]);
    expect(grid({ slots: [[1], [2]] })).toEqual([
      { path: "/magic/slots/0", message: "an array of 2 to 3 items" },
    ]);
    expect(grid({ slots: [[1, 2, 3], [4, 5], 6], diagonals: "yes" })).toEqual([
      { path: "/magic/slots/1", message: "an array of exactly 3 items" },
      { path: "/magic/slots/2", message: "an array of exactly 3 items" },
      { path: "/magic/diagonals", message: "true or false" },
    ]);
    expect(
      grid({
        slots: [
          [1, 2, 3],
          [4, 5, null],
        ],
        diagonals: true,
      }),
    ).toEqual([{ path: "/magic/diagonals", message: "diagonals only of a square grid" }]);
    expect(
      grid({
        slots: [
          [1, "x"],
          ["?", null],
        ],
        sum: 3,
      }),
    ).toEqual([
      { path: "/magic/slots/0/1", message: 'a whole number from 0 to 10000, null or "?"' },
    ]);
    expect(
      grid({
        slots: [
          [1, "?"],
          ["?", 2],
        ],
        sum: 3,
      }),
    ).toEqual([{ path: "/magic/slots/1/0", message: 'one "?" at most' }]);
    const own = (sums: object) =>
      errorsOf({
        magic: {
          shape: "grid",
          slots: [
            [1, 2],
            [3, null],
          ],
          sums,
        },
      });
    expect(own({ "row-1": 3, "row-2": 5 })).toEqual([
      { path: "/magic/sums", message: 'the member "column-1" is missing' },
      { path: "/magic/sums", message: 'the member "column-2" is missing' },
    ]);
    expect(own({ "row-1": 4, "row-2": 5, "column-1": 4, "column-2": 9 })).toEqual([
      { path: "/magic/sums/row-1", message: "the sum of the numbers of line-row-1, 3" },
    ]);
    // A goal's errors name a grid and its boxes.
    const square = {
      shape: "grid",
      slots: [
        [1, "?"],
        [3, null],
      ],
      sum: 4,
    };
    expect(errorsOf({ magic: square, box: [3], goal: { fill: { "slot-1": 3 } } })).toEqual([
      { path: "/goal/fill/slot-1", message: 'an empty box or the "?" of the grid' },
    ]);
    const shape = (members: object) => errorsOf({ magic: { slots: [], sum: 10, ...members } });
    expect(shape({ shape: "grid", side: 3, arm: 1 })).toEqual([
      { path: "/magic/side", message: "a member of a triangle alone" },
      { path: "/magic/arm", message: "a member of a cross alone" },
    ]);
    expect(shape({ shape: "triangle", diagonals: true })).toEqual([
      { path: "/magic/diagonals", message: "a member of a grid alone" },
    ]);
    expect(shape({ shape: "triangle", side: 5 })).toEqual([
      { path: "/magic/side", message: "a whole number from 3 to 4" },
    ]);
    expect(shape({ shape: "triangle", side: 4, slots: [1] })).toEqual([
      { path: "/magic/slots", message: "an array of exactly 9 items" },
    ]);
  });

  test("give the parts of the circles, the lines and their tags", () => {
    const tagged = read({
      magic: {
        shape: "triangle",
        slots: [4, 5, 2, 6, 1, "?"],
        sums: { right: 11, bottom: 9, left: 12 },
      },
      box: [7],
    });
    expect(parts(tagged).map((part) => part.id)).toEqual([
      ...["slot-1", "slot-2", "slot-3", "slot-4", "slot-5", "slot-6"],
      ...["line-right", "line-bottom", "line-left", "sum-right", "sum-bottom", "sum-left"],
      ...["box", "box-7"],
    ]);
    expect(parts(tagged)[8]).toEqual({
      id: "line-left",
      of: "line",
      line: "left",
      slots: ["slot-5", "slot-6", "slot-1"],
    });
    expect(parts(tagged)[11]).toEqual({ id: "sum-left", of: "tag", line: "left" });
    expect(parts(read(fork)).filter((part) => part.of === "tag")).toEqual([]);
  });

  test("refuse with a path for each error", () => {
    const magic = (members: object, more: object = {}) =>
      errorsOf({
        magic: { shape: "triangle", slots: [5, "?", null, 2, null, 1], ...members },
        ...more,
      });
    expect(errorsOf({ wall, magic: fork.magic })).toEqual([
      {
        path: "",
        message:
          'one figure, "wall", "magic", "column", "product", "number", "targets", "weights", "window" or "tally"',
      },
    ]);
    expect(magic({})).toEqual([
      {
        path: "/magic",
        message: 'one of "sum", every line\'s, "sums", each line\'s, and "equal", one nobody tells',
      },
    ]);
    expect(magic({ sum: 10001 })).toEqual([
      { path: "/magic/sum", message: "a whole number from 0 to 10000" },
    ]);
    expect(magic({ sums: { right: 12, left: 12.5 } })).toEqual([
      { path: "/magic/sums", message: 'the member "bottom" is missing' },
    ]);
    expect(magic({ sums: { right: 12, bottom: -1, left: 12 } })).toEqual([
      { path: "/magic/sums/bottom", message: "a whole number from 0 to 10000" },
    ]);
    expect(magic({ sum: 12, slots: ["?", "?", 1, 2, 3, "x"] })).toEqual([
      { path: "/magic/slots/5", message: 'a whole number from 0 to 10000, null or "?"' },
    ]);
    expect(magic({ sum: 12, slots: ["?", "?", 1, 2, 3, 4] })).toEqual([
      { path: "/magic/slots/1", message: 'one "?" at most' },
      { path: "/magic/sum", message: "the sum of the numbers of line-bottom, 6" },
    ]);
    expect(magic({ sum: 12, slots: [5, 4, 2, 2, 8, 1] })).toEqual([
      { path: "/magic/sum", message: "the sum of the numbers of line-right, 11" },
      { path: "/magic/sum", message: "the sum of the numbers of line-left, 14" },
    ]);
    expect(errorsOf({ magic: { shape: 3, slots: [], sum: 1 } })).toEqual([
      { path: "/magic/shape", message: "one of triangle, cross, grid, star" },
    ]);
    expect(errorsOf({ magic: { slots: [] } })).toEqual([
      { path: "/magic", message: 'the member "shape" is missing' },
    ]);
    expect(magic({ sum: 12 }, { once: true })).toEqual([
      { path: "/once", message: "a pool only beside the row of options" },
    ]);
    expect(magic({ sum: 12 }, { box: [3], once: "yes" })).toEqual([
      { path: "/once", message: "true or false" },
    ]);
  });

  test("answer their goals on the core, a pool's cards each once", () => {
    const goal = (members: object, more: object = {}) =>
      errorsOf({ ...fork, goal: members, ...more });
    expect(proofJson(prove(sums, { ...fork, goal: { fill: true } }, "0"))).toMatchObject({
      key: [3, 4, 6],
      witness: { places: ["slot-2", "slot-3", "slot-5"] },
    });
    expect(goal({ value: "slot-3" })).toEqual([
      { path: "/goal/value", message: 'the "?" of the figure, slot-2' },
    ]);
    expect(goal({ value: "slot-2" }, { box: [3, 4, 4] })).toEqual([
      { path: "/goal/value", message: "a figure the cards of the box fill, each once" },
    ]);
    // With the left circle empty too, no side but the right holds one empty circle.
    const open = { once: false, magic: { ...fork.magic, slots: [5, "?", null, 2, null, null] } };
    expect(goal({ value: "slot-2" }, open)).toEqual([
      {
        path: "/goal/value",
        message: 'a figure that tells the number on "?": two fillings differ there',
      },
    ]);
    expect(goal({ fill: true }, open)).toEqual([
      { path: "/goal/fill", message: "a figure with one filling: two fillings differ" },
    ]);
    expect(goal({ fill: { "slot-1": 3 } })).toEqual([
      { path: "/goal/fill/slot-1", message: 'an empty circle or the "?" of the figure' },
    ]);
    expect(goal({ fill: { "slot-2": 4 } })).toEqual([
      {
        path: "/goal/fill",
        message: "a try the rule fills the figure from, with the cards of the box each once",
      },
    ]);
    expect(goal({ fill: [] })).toEqual([
      {
        path: "/goal/fill",
        message: "true, or the circles tried, at least one, each with its number",
      },
    ]);
    expect(
      goal({ value: "slot-2" }, { magic: { ...fork.magic, slots: [5, 3, 4, 2, 6, 1] } }),
    ).toEqual([{ path: "/goal/value", message: 'a figure with a "?", which the goal asks' }]);
    expect(goal({ fill: true }, { magic: { ...fork.magic, slots: [5, 3, 4, 2, 6, 1] } })).toEqual([
      { path: "/goal/fill", message: 'a figure with a circle to fill, empty or the "?"' },
    ]);
    expect(goal({ fill: true }, { magic: { ...fork.magic, sum: 30 } })).toEqual([
      { path: "/goal/fill", message: "a figure the cards of the box fill, each once" },
    ]);
  });
});

describe("a pool with a card for every place", () => {
  // A cross of nine circles with none given, which a search of its fillings passes the limit on.
  const cross = {
    magic: {
      shape: "cross",
      arm: 2,
      slots: [null, null, null, null, "?", null, null, null, null],
      sum: 260,
    },
    box: [10, 20, 30, 40, 50, 60, 70, 80, 90],
    once: true,
  };
  const value = { value: "slot-5" };

  test("tells the circle two lines share by the lines and all the cards", () => {
    expect(proofJson(prove(sums, { ...cross, goal: value }, "0"))).toMatchObject({
      key: 70,
      witness: {
        steps: [
          {
            place: "slot-5",
            lost: [10, 20, 30, 40, 50, 60, 80, 90],
            left: [70],
            by: ["line-row", "line-column", POOL],
          },
        ],
      },
    });
    // A smaller limit leaves the search undecided as the core's own does, and far sooner.
    const scene = read(cross);
    const small = 1_000_000;
    expect(solvingSteps(scene, small)).toEqual([{ at: "slot-5", number: 70, by: null, ring: [] }]);
    expect(answer(scene, small)).toEqual({ numbers: { "slot-5": 70 }, asked: "slot-5" });
  });

  test("refuses sums no cards make, and leaves the rest undecided", () => {
    const none = [
      { path: "/goal/value", message: "a figure the cards of the box fill, each once" },
    ];
    // 200 for the middle, no card; then 70, beside which the four least cards pass the row.
    expect(errorsOf({ ...cross, magic: { ...cross.magic, sum: 325 }, goal: value })).toEqual(none);
    const { sum: _, ...bare } = cross.magic;
    const uneven = { ...bare, sums: { row: 160, column: 360 } };
    expect(errorsOf({ ...cross, magic: uneven, goal: value })).toEqual(none);
    expect(errorsOf({ ...cross, goal: { fill: true } })).toEqual([
      {
        path: "/goal/fill",
        message: "a figure the core of constraints decides within its limit of work",
      },
    ]);
  });

  test("agrees with the core where a small limit leaves the core undecided", () => {
    let told = 0;
    let seed = 7;
    const random = (below: number): number => {
      seed = (seed * 48271) % 2147483647;
      return seed % below;
    };
    for (let n = 0; n < 40; n += 1) {
      const deck = Array.from({ length: 12 }, (_, i) => i + 1);
      const cards = [0, 1, 2, 3, 4, 5].map(() => deck.splice(random(deck.length), 1)[0]);
      const [a, b, c, d, e, f] = cards as [number, number, number, number, number, number];
      const scene = read(
        n % 2 === 0
          ? {
              magic: {
                shape: "cross",
                slots: [null, null, null, null, null],
                sums: { row: b + c + d, column: a + c + e },
              },
              box: [a, b, c, d, e].sort((x, y) => x - y),
              once: true,
            }
          : {
              magic: {
                shape: "triangle",
                slots: [a, null, null, null, null, null],
                sums: { right: a + b + c, bottom: c + d + e, left: e + f + a },
              },
              box: [b, c, d, e, f].sort((x, y) => x - y),
              once: true,
            },
      );
      const figure = figureOf(scene);
      const full = workedOut(figure);
      const small = workedOut(figure, null, 400);
      expect(full.end).not.toBe("undecided");
      expect(small.end).not.toBe("contradiction");
      if (small.end === "undecided") told += small.numbers.size;
      for (const [place, number] of small.numbers) expect(full.numbers.get(place)).toBe(number);
    }
    expect(told).toBeGreaterThan(10);
  });
});

describe("one line filled", () => {
  // The grid of grade 2's lesson: row 2 holds one empty box, and the corners take many fillings.
  const grid = {
    magic: {
      shape: "grid",
      slots: [
        [null, 24, null],
        [16, null, 38],
        [null, "?", null],
      ],
      sums: {
        "row-1": 67,
        "row-2": 79,
        "row-3": 76,
        "column-1": 50,
        "column-2": 88,
        "column-3": 84,
      },
    },
    box: [25, 39, 54],
    choose: false,
  };
  const goal = (fill: unknown, members: object = {}) =>
    errorsOf({ ...grid, ...members, goal: { fill } });

  test("asks the line's own places alone, whatever the others leave open", () => {
    const scene = read({ ...grid, goal: { fill: "line-row-2" } });
    expect(sums.asks?.(scene)).toMatchObject({ key: "values", values: [25] });
    const start = sums.start(scene);
    const line = play(scene, start, fill("slot-5", 25));
    expect(sums.meets(scene, start)).toBe(false);
    expect(sums.meets(scene, line)).toBe(true);
    expect(sums.meets(scene, play(scene, line, take("slot-5", 25)))).toBe(false);
    expect(sums.meets(scene, play(scene, start, fill("slot-5", 54)))).toBe(false);
    const column = read({ ...grid, goal: { fill: "line-column-2" } });
    expect(sums.asks?.(column)).toMatchObject({ values: [25, 39] });
    // The whole grid has many fillings.
    expect(goal(true)).toEqual([
      { path: "/goal/fill", message: "a grid with one filling: two fillings differ" },
    ]);
  });

  test("refuses a line open to two fillings, a part of no line, one with nothing to fill and a box that lacks its number", () => {
    expect(goal("line-row-3")).toEqual([
      {
        path: "/goal/fill",
        message: "a line with one filling: two fillings differ at slot-7, slot-9",
      },
    ]);
    const none = "a line by its part, line-row-1 the top row, with a box to fill";
    for (const part of ["line-row-4", "slot-5", "row-2", "sum-row-2", "column-2"]) {
      expect(goal(part), part).toEqual([{ path: "/goal/fill", message: none }]);
    }
    expect(goal("line-row-2", { box: [39, 54] })).toEqual([
      { path: "/box", message: "a box that holds each number of the filling: it lacks 25" },
    ]);
    // A triangle's side all given; a wall has no line.
    const given = { shape: "triangle", slots: [5, 4, 3, null, 8, null], sum: 12 };
    const circle = "a line by its part, as line-row, with a circle to fill";
    expect(errorsOf({ magic: given, box: [1], goal: { fill: "line-right" } })).toEqual([
      { path: "/goal/fill", message: circle },
    ]);
    expect(errorsOf({ ...key, goal: { fill: "line-row-1" } })).toEqual([
      expect.objectContaining({ path: "/goal/fill" }),
    ]);
  });
});

describe("the pool", () => {
  const scene = read({ ...fork, box: [3, 4, 4, 6], goal: undefined });
  const start = sums.start(scene);

  test("moves a card spent to its new place, from the first that holds it", () => {
    const twice = play(scene, start, fill("slot-2", 4), fill("slot-3", 4));
    expect(twice.filled).toEqual({ "slot-2": 4, "slot-3": 4 });
    expect(play(scene, twice, fill("slot-5", 4)).filled).toEqual({ "slot-3": 4, "slot-5": 4 });
    // A place filled again with its own number keeps it.
    expect(play(scene, twice, fill("slot-2", 4)).filled).toEqual(twice.filled);
    // Taken out, its card is back in the pool.
    const once = play(scene, twice, take("slot-2", 4));
    expect(once.filled).toEqual({ "slot-3": 4 });
    expect(play(scene, once, { choose: 4 }).chosen).toBe(4);
  });

  test("refuses a choice or a supposition of a card every copy of which is elsewhere", () => {
    const twice = play(scene, start, fill("slot-2", 4), fill("slot-3", 4));
    expect(refusal(scene, twice, { choose: 4 })).toBe("used");
    expect(refusal(scene, twice, suppose("slot-5", 4))).toBe("used");
    expect(play(scene, twice, suppose("slot-3", 4)).supposed).toEqual({ at: "slot-3", number: 4 });
    expect(play(scene, twice, { choose: 6 }).chosen).toBe(6);
    expect(sums.moves(scene, twice).filter((move) => "choose" in move)).toEqual([
      { choose: 3 },
      { choose: 6 },
    ]);
  });

  test("lets a card chosen go, and a fill that spends it lets the choice go", () => {
    const chosen = play(scene, start, { choose: 6 });
    expect(play(scene, chosen, { choose: 6 }).chosen).toBeNull();
    const spent = play(scene, chosen, fill("slot-2", 6));
    expect(spent).toEqual({ filled: { "slot-2": 6 }, chosen: null });
    expect(chosenOf(scene, { filled: { "slot-2": 6 }, chosen: 6 })).toBeNull();
    expect(play(scene, start, { choose: 4 }, fill("slot-2", 4)).chosen).toBe(4);
  });

  test("reads a state from outside: a fill past a card's copies, in the places' order, as none", () => {
    expect(
      filledOf(scene, { filled: { "slot-2": 4, "slot-3": 4, "slot-5": 4, "slot-6": 3 } }),
    ).toEqual(
      new Map([
        [1, 4],
        [2, 4],
      ]),
    );
  });
});

describe("the supposition", () => {
  const scene = read(fork);
  const start = sums.start(scene);
  const of = (move: Move, from: State = start) => supposition(scene, play(scene, from, move));

  test("plays the fork's three options as the brief lays them", () => {
    expect(of(suppose("slot-2", 4))).toEqual({
      at: "slot-2",
      number: 4,
      forced: [
        { at: "slot-3", number: 3, by: "line-right" },
        { at: "slot-5", number: 6, by: "line-left" },
      ],
      ring: "line-bottom",
    });
    expect(of(suppose("slot-2", 6))).toEqual({
      at: "slot-2",
      number: 6,
      forced: [],
      ring: "slot-3",
    });
    expect(of(suppose("slot-2", 3))).toMatchObject({
      forced: [
        { at: "slot-3", number: 4 },
        { at: "slot-5", number: 6 },
      ],
      ring: null,
    });
  });

  test("meets nothing, and goes with the next move", () => {
    const supposed = play(scene, start, suppose("slot-2", 3));
    expect(sums.meets(scene, supposed)).toBe(false);
    expect(supposed).toEqual({ filled: {}, chosen: null, supposed: { at: "slot-2", number: 3 } });
    expect(play(scene, supposed, { choose: 3 })).toEqual({ filled: {}, chosen: 3 });
    expect(play(scene, supposed, suppose("slot-2", 4)).supposed).toEqual({
      at: "slot-2",
      number: 4,
    });
    expect(supposition(scene, start)).toBeNull();
  });

  test("reads the state's fills beside it", () => {
    const filled = play(scene, start, fill("slot-3", 4));
    expect(of(suppose("slot-5", 6), filled)).toEqual({
      at: "slot-5",
      number: 6,
      forced: [{ at: "slot-2", number: 3, by: "line-right" }],
      ring: null,
    });
  });

  test("lays a wall's bricks and rings the brick above that breaks", () => {
    const wallScene = read(key);
    expect(supposition(wallScene, sums.start(wallScene))).toBeNull();
    const supposed = play(wallScene, sums.start(wallScene), suppose("brick-1-2", 5));
    expect(supposition(wallScene, supposed)).toEqual({
      at: "brick-1-2",
      number: 5,
      forced: [
        { at: "brick-2-1", number: 7, by: "brick-2-1" },
        { at: "brick-2-2", number: 12, by: "brick-2-2" },
      ],
      ring: "brick-3-1",
    });
  });

  test("refuses what no move supposes, and forces nothing past the limit of work", () => {
    expect(refusal(scene, start, suppose("slot-1", 3))).toBe("given");
    expect(refusal(scene, start, suppose("slot-7", 3))).toBe("no-place");
    expect(refusal(scene, start, suppose("slot-2", 5))).toBe("not-in-box");
    expect(refusal(scene, start, { suppose: { at: "slot-2" } })).toBe("not-a-move");
    expect(refusal(read({ wall }), {}, suppose("brick-1-2", 3))).toBe("op-not-in-scene");
    expect(supposition(scene, { ...start, supposed: { at: "slot-1", number: 5 } })).toBeNull();
    expect(supposition(scene, { ...start, supposed: { at: "slot-2", number: 4 } }, 0)).toEqual({
      at: "slot-2",
      number: 4,
      forced: [],
      ring: null,
    });
  });
});

describe("the limits", () => {
  // The most states a wall's graph holds: a "?" and a box of ten numbers, each filled and chosen,
  // and each supposed from the start.
  const largest = {
    wall: [["?"], [null, null], [null, null, null]],
    box: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  };

  test('hold the largest box beside a "?" far within both', () => {
    const graph = stateGraph(sums, largest, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(11 * 11 + 10);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 20);
    expect(11 * 11 + 10).toBeLessThan(limit);
  });

  test("work a figure out to the least of a hundred, a thousand and ten thousand it needs", () => {
    const most = (top: number) => largestOf(figureOf(read({ wall: [[top], [null, null]] })));
    expect([99, 100, 101, 1000, 1001, 10_000].map(most)).toEqual([
      100, 100, 1000, 1000, 10_000, 10_000,
    ]);
  });

  test("tell a wall of thousands a rule at a time, its lost numbers by their count", () => {
    const thousands = {
      wall: [[2024], [1010, null], ["?", null, 512]],
      box: [502, 508, 1014, 1512],
      goal: { value: "brick-1-1" },
    };
    const proof = proofJson(prove(sums, thousands, "0")) as unknown as {
      key: number;
      witness: { steps: { place: string; lost: number; left: number[]; by: string[] }[] };
    };
    expect(proof.key).toBe(508);
    expect(proof.witness.steps[0]).toEqual({
      place: "brick-2-2",
      lost: 10_000,
      left: [1014],
      by: ["brick-3-1"],
    });
    expect(proof.witness.steps.at(-1)).toMatchObject({ place: "brick-1-1", left: [508] });
    // A try stands first, its step the try's.
    const tried = {
      wall: [[9000], [null, null], ["?", 2000, 3500]],
      box: [1500, 1600, 3500, 3600, 5500],
      goal: { fill: { "brick-1-1": 1600 } },
    };
    const filled = proofJson(prove(sums, tried, "0")) as unknown as {
      witness: { steps: unknown[] };
    };
    expect(filled.witness.steps).toHaveLength(3);
    expect(filled.witness.steps[0]).toMatchObject({ place: "brick-1-1", by: [TRY] });
  });

  test("reach past a thousand where the rules do and no number told does", () => {
    const over = { wall: [[null], [900, null], [400, "?", 300]], box: [500, 600] };
    expect(largestOf(figureOf(read(over)))).toBe(10_000);
    expect(read({ ...over, goal: { value: "brick-1-2" } }).goal).toMatchObject({ answer: 500 });
    // Numbers that fit no range keep the least, whose words the refusal says.
    const never = { wall: [[9], [null, null], [5, "?", 5]], box: [1] };
    expect(errorsOf({ ...never, goal: { value: "brick-1-2" } })).toEqual([
      { path: "/goal/value", message: "a wall some numbers from 0 to 100 fill" },
    ]);
  });

  test("tell figures of thousands by rules put together, whatever stays open elsewhere", () => {
    const middle = { wall: [[2000], [null, null], [500, "?", 700]], box: [400, 500, 900, 1100] };
    expect(read({ ...middle, goal: { value: "brick-1-2" } }).goal).toMatchObject({ answer: 400 });
    expect(read({ ...middle, goal: { fill: true } }).goal).toMatchObject({
      filling: new Map([
        [1, 400],
        [3, 900],
        [4, 1100],
      ]),
    });
    const rows = [
      ["?", 700, 600],
      [null, 500, null],
      [null, null, null],
    ];
    const grid = { magic: { shape: "grid", sum: 1500, slots: rows }, box: [200, 400] };
    expect(read({ ...grid, goal: { value: "slot-1" } }).goal).toMatchObject({ answer: 200 });
    expect(read({ ...grid, goal: { fill: "line-row-1" } }).goal).toMatchObject({
      filling: new Map([[0, 200]]),
    });
    // The showings lay what every filling holds, and leave the rest.
    expect(answer(read(grid))?.numbers).toEqual({ "slot-1": 200, "slot-8": 300 });
  });

  test("refuse a figure of thousands two fillings of which differ, or none fits", () => {
    const wall = (top: number, right: number | null, goal: unknown) =>
      errorsOf({ wall: [[top], [null, null], [500, "?", right]], box: [400, 500], goal });
    const value = { value: "brick-1-2" };
    expect(wall(2000, null, value)).toEqual([
      {
        path: "/goal/value",
        message: 'a wall that tells the number on "?": two fillings differ there',
      },
    ]);
    expect(wall(2000, null, { fill: true })).toEqual([
      { path: "/goal/fill", message: "a wall with one filling: two fillings differ" },
    ]);
    for (const goal of [value, { fill: true }]) {
      expect(wall(2001, 700, goal)).toMatchObject([
        { message: "a wall some numbers from 0 to 10000 fill" },
      ]);
    }
    const line = {
      magic: {
        shape: "grid",
        sum: 1500,
        slots: [
          [null, null, 600],
          [null, 500, null],
        ],
      },
      box: [200, 400],
    };
    expect(errorsOf({ ...line, goal: { fill: "line-row-1" } })).toMatchObject([
      { path: "/goal/fill" },
    ]);
    // A try whose rules break a number, one tried or one they give, has no filling.
    const tried = { wall: [[null], [6000, null], [2000, null, 1000]], box: [3000, 5000] };
    for (const at of ["brick-3-1", "brick-2-2"]) {
      const fill = { "brick-1-2": 3000, [at]: 5000 };
      expect(errorsOf({ ...tried, goal: { fill } })).toMatchObject([{ path: "/goal/fill" }]);
    }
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
    ["the key with no choice of a card", { ...key, choose: false }, true, true],
    ["a choice of a card said true", { ...key, choose: true }, false, false],
    ["no choice of a card with no box", { wall, choose: false }, false, false],
    ["no wall", { box }, false, false],
    ["a wall of one row", { wall: [[5]] }, false, false],
    [
      "a wall of five rows",
      { wall: [[5], [2, 3], [1, 1, 2], [0, 1, 0, 2], [0, 0, 1, 0, 2]] },
      false,
      false,
    ],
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
    ["a number past 10000", { wall: [[10001], [null, null]] }, false, false],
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
    ["the fork", fork, true, true],
    ["a cross", { magic: { shape: "cross", slots: [3, 2, 5, "?", 2], sum: 10 } }, true, true],
    [
      "a triangle's own sums",
      {
        magic: {
          shape: "triangle",
          slots: fork.magic.slots,
          sums: { right: 12, bottom: 12, left: 12 },
        },
      },
      true,
      true,
    ],
    [
      "a cross's own sums",
      { magic: { shape: "cross", slots: [3, 2, 5, "?", 2], sums: { row: 10, column: 10 } } },
      true,
      true,
    ],
    ["a pool false", { ...fork, once: false }, true, true],
    ["a wall and a figure", { wall, magic: fork.magic }, false, false],
    ["no figure", { box }, false, false],
    ["a shape unknown", { magic: { ...fork.magic, shape: "square" } }, false, false],
    [
      "a triangle of five",
      { magic: { ...fork.magic, slots: [5, "?", null, 2, null] } },
      false,
      false,
    ],
    ["a cross of six", { magic: { ...fork.magic, shape: "cross" } }, false, false],
    [
      "a triangle of four on a side",
      {
        magic: { shape: "triangle", side: 4, slots: [1, 5, null, 2, 4, null, 3, 6, "?"], sum: 17 },
      },
      true,
      true,
    ],
    ["a triangle of four with six circles", { magic: { ...fork.magic, side: 4 } }, false, false],
    ["a triangle of a side of three said", { magic: { ...fork.magic, side: 3 } }, true, true],
    [
      "a cross of arms of two",
      { magic: { shape: "cross", arm: 2, slots: [1, 2, 3, 4, "?", 6, 7, 8, 9], sum: 25 } },
      true,
      true,
    ],
    [
      "a cross with a side",
      { magic: { shape: "cross", side: 3, slots: [3, 2, 5, "?", 2], sum: 10 } },
      false,
      false,
    ],
    ["a triangle with an arm", { magic: { ...fork.magic, arm: 1 } }, false, false],
    [
      "a grid with its own sums",
      {
        magic: {
          shape: "grid",
          slots: [
            [1, "?"],
            [3, 4],
          ],
          sums: { "row-1": 3, "row-2": 7, "column-1": 4, "column-2": 6 },
        },
      },
      true,
      true,
    ],
    [
      "a magic square",
      {
        magic: {
          shape: "grid",
          diagonals: true,
          slots: [
            [2, 7, 6],
            [9, 5, 1],
            [4, 3, "?"],
          ],
          sum: 15,
        },
      },
      true,
      true,
    ],
    [
      "the sums of diagonals on a grid that asks none",
      {
        magic: {
          shape: "grid",
          diagonals: false,
          slots: [
            [1, "?"],
            [3, 4],
          ],
          sums: {
            "row-1": 3,
            "row-2": 7,
            "column-1": 4,
            "column-2": 6,
            "diagonal-1": 5,
            "diagonal-2": 5,
          },
        },
      },
      false,
      false,
    ],
    [
      "diagonals on a grid not square",
      {
        magic: {
          shape: "grid",
          diagonals: true,
          slots: [
            [1, 2, 3],
            [4, 5, "?"],
          ],
          sum: 6,
        },
      },
      false,
      false,
    ],
    [
      "a grid's rows of two lengths",
      {
        magic: {
          shape: "grid",
          slots: [
            [1, 2, 3],
            [4, "?"],
          ],
          sum: 6,
        },
      },
      false,
      false,
    ],
    [
      "a grid of four rows",
      {
        magic: {
          shape: "grid",
          slots: [
            [1, 2],
            [3, 4],
            [5, 6],
            [7, "?"],
          ],
          sum: 6,
        },
      },
      false,
      false,
    ],
    [
      "a grid's boxes in one row",
      { magic: { shape: "grid", slots: [1, 2, 3, "?"], sum: 6 } },
      false,
      false,
    ],
    [
      "a wall of four rows",
      { wall: [[50], [null, null], [null, null, null], [3, "?", 5, 2]] },
      true,
      true,
    ],
    ["no sum", { magic: { shape: "triangle", slots: fork.magic.slots } }, false, false],
    [
      "a sum and sums",
      { magic: { ...fork.magic, sums: { right: 12, bottom: 12, left: 12 } } },
      false,
      false,
    ],
    [
      "a cross's sums on a triangle",
      { magic: { shape: "triangle", slots: fork.magic.slots, sums: { row: 10, column: 10 } } },
      false,
      false,
    ],
    [
      "a triangle's sums short",
      { magic: { shape: "triangle", slots: fork.magic.slots, sums: { right: 12, left: 12 } } },
      false,
      false,
    ],
    [
      "one line to fill",
      { ...fork, once: undefined, box: [1, 2, 3, 4, 6], goal: { fill: "line-right" } },
      true,
      true,
    ],
    ["a line of no figure to fill", { ...fork, goal: { fill: "line-top" } }, false, false],
    ["a sum past 10000", { magic: { ...fork.magic, sum: 10001 } }, false, false],
    ["a pool with no box", { magic: fork.magic, once: true }, false, false],
    ["a pool of no boolean", { ...fork, once: 1 }, false, false],
    ["a member no figure has", { magic: { ...fork.magic, shown: 1 } }, false, false],
    [
      "a line all given that misses its sum",
      { magic: { ...fork.magic, slots: [5, 4, 2, 2, 8, 1] } },
      true,
      false,
    ],
    ["a pool that fills nothing", { ...fork, box: [3, 4, 4] }, true, false],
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
    expect(stateValid({ filled: { "brick-5-1": 1 } })).toBe(false);
    expect(stateValid({ filled: { "brick-4-4": 1, "slot-9": 2 } })).toBe(true);
    expect(stateValid({ filled: { "brick-1-1": 10001 } })).toBe(false);
    for (const move of sums.moves(scene, state)) expect(moveValid(move)).toBe(true);
    expect(moveValid({ fill: { at: "brick-1-2", number: 3 }, choose: 3 })).toBe(false);
    expect(moveValid({ fill: { at: "brick-1-2" } })).toBe(false);
    expect(moveValid({ choose: 10001 })).toBe(false);
    const figure = read(fork);
    const supposed = play(figure, sums.start(figure), suppose("slot-2", 4));
    expect(stateValid(supposed)).toBe(true);
    expect(stateValid({ ...supposed, supposed: { at: "slot-13", number: 4 } })).toBe(false);
    expect(stateValid({ ...supposed, supposed: { at: "slot-2" } })).toBe(false);
    for (const move of sums.moves(figure, sums.start(figure))) expect(moveValid(move)).toBe(true);
    expect(moveValid({ suppose: { at: "slot-2", number: 4, more: 1 } })).toBe(false);
    expect(keyValid([3, 4, 6])).toBe(true);
    // A sum of three operands of four digits, a result of four and its three carries.
    const cells = Array.from({ length: 20 }, (_, i) => i);
    expect(keyValid(cells.slice(1))).toBe(true);
    expect(keyValid(cells)).toBe(false);
    expect(keyValid(3)).toBe(true);
    expect(keyValid([5, 7, 12])).toBe(true);
    expect(keyValid([])).toBe(false);
    expect(keyValid(10_001)).toBe(false);
    expect(keyValid("unreachable")).toBe(false);
  });
});

test("the handles file opens with the shell's handles, as they are", () => {
  expect(Object.keys(handles)).toEqual(Object.keys(shell));
  expect(handles.handles.slice(0, shell.handles.length)).toEqual(shell.handles);
});
