import { describe, expect, test } from "vitest";
import { constraintsLimit, derive } from "../../cores/constraints.ts";
import { stateGraph } from "../../cores/search.ts";
import { figureProblem } from "./goals.ts";
import { limit, sums, workLimit } from "./index.ts";
import type { Scene } from "./kind.ts";
import { figureOf } from "./scene.ts";
import { answer, dartTotals, solvingSteps } from "./showings.ts";

const read = (input: unknown): Scene => {
  const r = sums.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

// The lesson's key, its riddle and its fork, as the brief lays them.
const box = [2, 3, 4, 5, 6, 7, 9, 10, 12];
const key = read({ wall: [[15], [null, null], [2, "?", 7]], box, goal: { value: "brick-1-2" } });
const riddle = read({
  wall: [[18], [null, null], [2, "?", 6]],
  box: [4, 5, 10],
  goal: { value: "brick-1-2" },
});
const fork = read({
  magic: { shape: "triangle", slots: [5, "?", null, 2, null, 1], sum: 12 },
  box: [3, 4, 6],
  once: true,
  goal: { value: "slot-2" },
});
// Nadia's board, two darts thrown, and Tariq's, three.
const nadia = read({
  targets: [{ id: "nadia", label: "Nadia", rings: [6, 4, 1] }],
  options: [2, 5, 8, 9, 12],
  goal: { impossible: 2 },
});
const tariq = read({
  targets: [{ id: "tariq", label: "Tariq", rings: [5, 3, 1] }],
  options: [3, 7, 10, 11, 15],
  goal: { impossible: 3 },
});
// A wall of three rows with the top alone given: no filling is the one, so nothing is settled.
const open = read({ wall: [[20], [null, null], [null, null, null]] });
// A wall with no goal whose numbers given disagree: no filling holds, so nothing is laid.
const broken = read({ wall: [[5], [null, null], [10, null, 10]] });

const pair = (at: string, number: number, by: string, ring: string[]) => ({ at, number, by, ring });

describe("show_steps", () => {
  test('tries the "?" where no pair has one brick unknown, then fills up from it', () => {
    expect(solvingSteps(key)).toEqual([
      { at: "brick-1-2", number: 3, by: null, ring: [] },
      pair("brick-2-1", 5, "brick-2-1", ["brick-1-1", "brick-1-2"]),
      pair("brick-2-2", 10, "brick-2-2", ["brick-1-2", "brick-1-3"]),
    ]);
    expect(solvingSteps(riddle)?.map((step) => [step.at, step.number])).toEqual([
      ["brick-1-2", 5],
      ["brick-2-1", 7],
      ["brick-2-2", 11],
    ]);
  });

  test("fills a pair with one brick unknown first, a brick under from the one above too", () => {
    const priya = read({
      wall: [["?"], [null, null], [3, 5, 4]],
      box: [8, 12, 16, 17, 18],
      goal: { value: "brick-3-1" },
    });
    expect(solvingSteps(priya)).toEqual([
      pair("brick-2-1", 8, "brick-2-1", ["brick-1-1", "brick-1-2"]),
      pair("brick-2-2", 9, "brick-2-2", ["brick-1-2", "brick-1-3"]),
      pair("brick-3-1", 17, "brick-3-1", ["brick-2-1", "brick-2-2"]),
    ]);
    const below = read({ wall: [[11], [null, 6], [null, 2, null]] });
    expect(solvingSteps(below)).toEqual([
      pair("brick-1-3", 4, "brick-2-2", ["brick-2-2", "brick-1-2"]),
      pair("brick-2-1", 5, "brick-3-1", ["brick-3-1", "brick-2-2"]),
      pair("brick-1-1", 3, "brick-2-1", ["brick-2-1", "brick-1-2"]),
    ]);
  });

  test("rings the side with one empty circle first, as the fork's walkthrough", () => {
    expect(solvingSteps(fork)).toEqual([
      { at: "slot-5", number: 6, by: "line-left", ring: ["line-left"] },
      { at: "slot-3", number: 4, by: "line-bottom", ring: ["line-bottom"] },
      { at: "slot-2", number: 3, by: "line-right", ring: ["line-right"] },
    ]);
  });

  test('tries the first brick settled where the wall has no "?"', () => {
    const plain = read({ wall: [[15], [null, null], [2, null, 7]] });
    expect(solvingSteps(plain)?.map((step) => [step.at, step.by])).toEqual([
      ["brick-1-2", null],
      ["brick-2-1", "brick-2-1"],
      ["brick-2-2", "brick-2-2"],
    ]);
  });

  test("leaves out what no filling settles, a target, and all past the limit of work", () => {
    expect(solvingSteps(open)).toEqual([]);
    expect(solvingSteps(broken)).toEqual([]);
    expect(solvingSteps(nadia)).toBeNull();
    expect(solvingSteps(key, 0)).toEqual([]);
  });
});

describe("show_answer", () => {
  test("lays every place's number, in the places' order, and frames the \"?\"", () => {
    expect(answer(key)).toEqual({
      numbers: { "brick-1-2": 3, "brick-2-1": 5, "brick-2-2": 10 },
      asked: "brick-1-2",
    });
    expect(answer(fork)).toEqual({
      numbers: { "slot-2": 3, "slot-3": 4, "slot-5": 6 },
      asked: "slot-2",
    });
  });

  test('frames none with no "?", lays none unsettled or past the limit, none on a target', () => {
    expect(answer(read({ wall: [[null], [3, 5]] }))).toEqual({
      numbers: { "brick-2-1": 8 },
      asked: null,
    });
    expect(answer(open)).toEqual({ numbers: {}, asked: null });
    expect(answer(broken)).toEqual({ numbers: {}, asked: null });
    expect(answer(key, 0)).toEqual({ numbers: {}, asked: "brick-1-2" });
    expect(answer(tariq)).toBeNull();
  });
});

describe("show_totals", () => {
  test("lists every total the darts score, small ones first, each with one line of darts", () => {
    expect(dartTotals(nadia)).toEqual([
      { total: 2, darts: [1, 1] },
      { total: 5, darts: [1, 4] },
      { total: 7, darts: [1, 6] },
      { total: 8, darts: [4, 4] },
      { total: 10, darts: [4, 6] },
      { total: 12, darts: [6, 6] },
    ]);
    expect(dartTotals(tariq)?.map((line) => line.total)).toEqual([3, 5, 7, 9, 11, 13, 15]);
    expect(dartTotals(tariq)?.[3]).toEqual({ total: 9, darts: [1, 3, 5] });
  });

  test("is none where no darts are thrown, and empty past the limit of work", () => {
    const score = read({
      targets: [{ id: "kai", rings: [5, 2], hits: [1, 2] }],
      options: [6, 7],
      goal: { score: "kai" },
    });
    expect(dartTotals(score)).toBeNull();
    expect(dartTotals(key)).toBeNull();
    expect(dartTotals(nadia, 0)).toEqual([]);
  });
});

describe("the limits of the brief", () => {
  // The largest of each form a scene holds: a wall of three rows, a figure of six circles and of
  // five beside a pool of ten, four boards of four darts, and the darts thrown.
  const pool = (shape: string, slots: number) => ({
    magic: { shape, slots: ["?", ...Array.from({ length: slots - 1 }, () => null)], sum: 20 },
    box: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    once: true,
  });
  const boards = ["a", "b", "c", "d"].map((id, i) => ({
    id,
    label: id,
    rings: [20, 10, 1],
    hits: [0, 1, 2, 3].map((d) => (d <= i ? 1 : 3)),
  }));

  test("hold each form's largest graph far within the kind's limits", () => {
    for (const [scene, states] of [
      [pool("triangle", 6), 121],
      [pool("cross", 5), 121],
      [{ targets: boards, goal: { most: true } }, 1],
    ] as const) {
      const graph = stateGraph(sums, scene, "0");
      if (!graph.ok) throw new Error(graph.undecided);
      expect(graph.graph.nodes.length).toBe(states);
      expect(graph.graph.nodes.length).toBeLessThan(limit / 20);
      expect(graph.graph.work).toBeLessThan(workLimit / 20);
    }
  });

  test("lay every showing of the largest within a part of the core's limit of work", () => {
    // A wall that settles nothing under a top of 20, a sixth of the core's limit; under a top of
    // 100, the largest number, past it, so its showings lay nothing, within the time the limit holds.
    const derived = derive(figureProblem(figureOf(open)).problem, constraintsLimit);
    expect(derived.work).toBeLessThan(constraintsLimit / 6);
    const widest = read({ wall: [[100], [null, null], [null, null, null]] });
    expect(derive(figureProblem(figureOf(widest)).problem, constraintsLimit)).toMatchObject({
      undecided: "limit",
    });
    expect(solvingSteps(widest)).toEqual([]);
    expect(answer(widest)?.numbers).toEqual({});
    // The "?" found by ten tries, a hundredth of the core's limit, and four darts thrown into three
    // rings, each solve of a total a small part of it.
    const tries = read({
      wall: [[20], [null, null], [0, "?", 0]],
      box: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      goal: { value: "brick-1-2" },
    });
    expect(solvingSteps(tries, constraintsLimit / 100)).toHaveLength(3);
    expect(answer(tries, constraintsLimit / 100)?.numbers).toEqual({
      "brick-1-2": 10,
      "brick-2-1": 10,
      "brick-2-2": 10,
    });
    const four = read({
      targets: [{ id: "a", rings: [3, 2, 1] }],
      options: [4, 5, 6, 7, 8, 13],
      goal: { impossible: 4 },
    });
    expect(dartTotals(four, constraintsLimit / 10_000)).toHaveLength(9);
  });
});

describe("the limits of grade 2's figures", () => {
  // A wall of four rows, a triangle of four on a side, a cross of arms of two and a magic square.
  const pool = (magic: object) => ({ magic, box: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], once: true });
  const asked = (slots: number) => ["?", ...Array.from({ length: slots - 1 }, () => null)];
  const empty = [null, null, null];

  test("hold each figure's largest graph as small as a wall's of three rows", () => {
    for (const [scene, states] of [
      [
        {
          wall: [[30], [null, null], empty, [0, "?", 0, 0]],
          box: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          goal: { value: "brick-1-2" },
        },
        131,
      ],
      [pool({ shape: "triangle", side: 4, slots: asked(9), sum: 20 }), 121],
      [pool({ shape: "cross", arm: 2, slots: asked(9), sum: 20 }), 121],
      [pool({ shape: "grid", diagonals: true, slots: [asked(3), empty, empty], sum: 15 }), 121],
    ] as const) {
      const graph = stateGraph(sums, scene, "0");
      if (!graph.ok) throw new Error(graph.undecided);
      expect(graph.graph.nodes.length).toBe(states);
      expect(graph.graph.work).toBeLessThan(workLimit / 20);
    }
  });

  test("lay nothing past the core's limit of work where nothing narrows the figure", {
    timeout: 60_000,
  }, () => {
    for (const input of [
      { wall: [[60], [null, null], empty, [null, null, null, null]] },
      pool({ shape: "cross", arm: 2, slots: asked(9), sum: 20 }),
      { magic: { shape: "grid", slots: [asked(3), empty, empty], sum: 60 } },
    ]) {
      const scene = read(input);
      expect(derive(figureProblem(figureOf(scene)).problem, constraintsLimit)).toMatchObject({
        undecided: "limit",
      });
      expect(solvingSteps(scene)).toEqual([]);
      expect(answer(scene)?.numbers).toEqual({});
    }
    // A figure a task gives settles within a small part of it, the key's grid every box.
    const grid = read({
      magic: {
        shape: "grid",
        slots: [
          [14, null, 23],
          [null, "?", 18],
          [25, 16, null],
        ],
        sums: {
          "row-1": 58,
          "row-2": 65,
          "row-3": 68,
          "column-1": 56,
          "column-2": 67,
          "column-3": 68,
        },
      },
    });
    const steps = solvingSteps(grid, constraintsLimit / 100);
    expect(steps?.map((step) => [step.at, step.number, step.by])).toEqual([
      ["slot-2", 21, "line-row-1"],
      ["slot-9", 27, "line-row-3"],
      ["slot-4", 17, "line-column-1"],
      ["slot-5", 30, "line-row-2"],
    ]);
    expect(steps?.[0]?.ring).toEqual(["line-row-1"]);
  });
});
