// A lesson's segment read and played by the kind, and what the shell tells the drawing at a state:
// on the prototype's scenes of folds and on scenes of paint and of a piece, the distances, the
// outcome of each move, a dead end, the best path and a fork of moves.
import { describe, expect, test } from "vitest";
import type { Json } from "../cores/kind.ts";
import { prove } from "../cores/search.ts";
import { cells } from "../kinds/cells/index.ts";
import { outcome, Walkthrough } from "./lesson.ts";
import type { Segment } from "./messages.ts";
import type { Lesson } from "./widget.ts";

type State = Json;
type Move = Json;

const red = { color: "red" };
const fold4 = {
  sheet: { rows: 4, cols: 4, marks: { A1: red } },
  operations: { fold: red },
  goal: { all_painted: red },
};
const fold4Hole = { ...fold4, sheet: { ...fold4.sheet, holes: ["B2"] } };
// A mirror in the line between the columns 1 and 2: A3's image is off the sheet, so once A3 is
// painted the goal can never be met.
const mirror = {
  sheet: { rows: 1, cols: 3, marks: { A1: red } },
  operations: { paint: red },
  goal: { mirror_symmetric: { line: "v1", color: "red" } },
};
const beetle = {
  sheet: { rows: 1, cols: 3 },
  operations: { step: { cell: "A2" } },
  goal: { step_on: { cell: "A3" } },
};
const fold = (line: string) => ({ fold: { line } });

function walk(segment: Segment): Walkthrough<unknown, State, Move> {
  const read = Walkthrough.read(cells, segment, "7");
  if (!read.ok) throw new Error(read.message);
  return read.value as Walkthrough<unknown, State, Move>;
}

function lessonAt(segment: Segment, step: number, moves: Move[] = [], option?: number) {
  const w = walk(segment);
  const laid = w.lay(step, option);
  if (laid === undefined) throw new Error("no such view");
  let state = laid.state;
  for (const [i, move] of moves.entries()) {
    const played = cells.play(laid.scene as never, state as never, move as never, {
      version: i,
      seed: "7",
    });
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  }
  return w.lesson(laid, state) as Lesson<State, Move>;
}

describe("an outcome", () => {
  test("names what a move does to the distance to the goal", () => {
    expect(outcome(3, 2)).toBe("closer");
    expect(outcome(3, 3)).toBe("same");
    expect(outcome(3, 5)).toBe("farther");
    expect(outcome(3, null)).toBe("unreachable");
    expect(outcome(null, null)).toBe("unreachable");
  });
});

describe("the solver at a state", () => {
  test("on the prototype's square gives the distance, the best path and the layers", () => {
    const lesson = lessonAt(
      { scenes: { square: fold4 }, steps: [{ scene: "square", moves: [] }] },
      0,
    );
    const solver = lesson.solver;
    expect(solver?.distance).toBe(4);
    const proof = prove(cells, fold4, "7");
    expect("path" in proof && proof.path).toEqual(solver?.best.map((stage) => stage.move));
    expect(solver?.best.at(-1)?.state).toEqual("ends" in proof && proof.ends[0]);
    expect(solver?.layers.map((layer) => layer.length)).toEqual(
      "graph" in proof && proof.graph.layers.map((layer) => layer.length),
    );
    expect(solver?.layers[0]).toEqual([{ state: { marks: { A1: red } }, distance: 4 }]);
    // Only a fold beside A1 brings the goal closer: one that lays A4 or D1 leaves it as far as one
    // that lays nothing.
    expect(solver?.next.map(({ move, outcome }) => [move, outcome])).toEqual([
      [fold("v1"), "closer"],
      [fold("v2"), "same"],
      [fold("v3"), "same"],
      [fold("h1"), "closer"],
      [fold("h2"), "same"],
      [fold("h3"), "same"],
    ]);
  });

  test("on the square with a hole counts five folds, and none at the goal", () => {
    const segment = { scenes: { holed: fold4Hole }, steps: [{ scene: "holed", moves: [] }] };
    expect(lessonAt(segment, 0).solver?.distance).toBe(5);
    const proof = prove(cells, fold4Hole, "7");
    const path = "path" in proof ? proof.path : [];
    const end = lessonAt(segment, 0, [...path]).solver;
    expect(end).toMatchObject({ distance: 0, best: [] });
    expect(end?.next.every((next) => next.outcome === "same")).toBe(true);
  });

  test("in a dead end gives the goal unreachable, from it and from every move", () => {
    const segment = { scenes: { mirror }, steps: [{ scene: "mirror", moves: [] }] };
    const start = lessonAt(segment, 0).solver;
    expect(start?.distance).toBe(1);
    expect(start?.next.map(({ move, outcome, distance }) => [move, outcome, distance])).toEqual([
      [{ paint: { cell: "A2" } }, "closer", 0],
      [{ paint: { cell: "A3" } }, "unreachable", null],
    ]);
    const dead = lessonAt(segment, 0, [{ paint: { cell: "A3" } }]).solver;
    expect(dead).toMatchObject({ distance: null, best: [] });
    expect(dead?.next.map((next) => next.outcome)).toEqual(["unreachable"]);
  });

  test("of a piece that steps away gives the move farther", () => {
    const segment = { scenes: { beetle }, steps: [{ scene: "beetle", moves: [] }] };
    expect(lessonAt(segment, 0).solver?.next).toEqual([
      {
        move: { step: { to: "A1" } },
        state: { marks: {}, step_at: "A1" },
        distance: 2,
        outcome: "farther",
      },
      {
        move: { step: { to: "A3" } },
        state: { marks: {}, step_at: "A3" },
        distance: 0,
        outcome: "closer",
      },
    ]);
  });

  test("on a scene whose goal asks a maximum aims at the states of it, not the nearest", () => {
    // Any state with A1 painted meets the goal; the measure is the count of cells painted.
    const most: typeof cells = {
      ...cells,
      asks: () => ({ key: "max", measure: (state) => Object.keys(state.marks as object).length }),
    };
    const row = {
      sheet: { rows: 1, cols: 3 },
      operations: { paint: red },
      goal: { cells_painted: { cells: ["A1"], color: "red" } },
    };
    const read = Walkthrough.read(
      most,
      { scenes: { row }, steps: [{ scene: "row", moves: [] }] },
      "7",
    );
    if (!read.ok) throw new Error(read.message);
    const laid = read.value.lay(0);
    if (laid === undefined) throw new Error("no such view");
    const solver = read.value.lesson(laid, laid.state).solver;
    expect(solver).toMatchObject({ asks: "max", distance: 3, nearest: 1 });
    expect(solver?.best.map((stage) => stage.move)).toEqual(
      ["A1", "A2", "A3"].map((cell) => ({ paint: { cell } })),
    );
    expect(prove(most, row, "7")).toMatchObject({ key: 3, asks: "max" });
    expect(prove(cells, row, "7")).toMatchObject({ key: 1, asks: "fewest" });
  });

  test("is none on a scene with no goal, or at a state its graph does not hold", () => {
    const { goal: _, ...open } = fold4;
    const lesson = lessonAt({ scenes: { open }, steps: [{ scene: "open", moves: [] }] }, 0);
    expect(lesson.solver).toBeUndefined();
    const w = walk({ scenes: { square: fold4 }, steps: [{ scene: "square", moves: [] }] });
    const laid = w.lay(0);
    expect(laid && w.lesson(laid, { marks: { A1: { color: "blue" } } }).solver).toBeUndefined();
  });
});

describe("a step's view", () => {
  const segment: Segment = {
    scenes: { square: fold4, holed: fold4Hole },
    steps: [
      { scene: "square", moves: [] },
      {
        scene: "square",
        moves: [fold("v1")],
        fork: [
          { option: 0, move: fold("v2") },
          { option: 1, move: fold("h1") },
          { option: 3, move: fold("v3") },
        ],
        solver: ["distance"],
        parts: ["A1", "A2"],
      },
      { scene: "holed", moves: [], path: [fold("v1"), fold("v2")] },
      { scene: "holed", moves: [], hidden: ["A1"] },
    ],
  };

  test("lays its position, and the move of the fork's option picked", () => {
    const w = walk(segment);
    expect(w.length).toBe(4);
    expect(w.lay(1)?.state).toEqual({ marks: { A1: red, A2: red } });
    expect(w.lay(1, 1)).toMatchObject({
      step: 1,
      option: 1,
      name: "square",
      state: { marks: { A1: red, A2: red, B1: red, B2: red } },
    });
    // The moves to it come beside it, from the scene's own state: the step's, then the option's.
    const { from, moves } = w.lay(1, 1)?.trail ?? { from: undefined, moves: [] };
    expect(from).toEqual({ marks: { A1: red } });
    expect(moves.map(({ move }) => move)).toEqual([fold("v1"), fold("h1")]);
    expect(moves.at(-1)?.state).toEqual(w.lay(1, 1)?.state);
    expect(w.lay(1)?.trail.moves).toHaveLength(1);
    expect(w.lay(1, 2)).toBeUndefined();
    expect(w.lay(0, 0)).toBeUndefined();
    expect(w.lay(4)).toBeUndefined();
  });

  test("gives each option of a fork of moves its consequence from the position", () => {
    const lesson = lessonAt(segment, 1);
    expect(lesson.fork.map(({ option, outcome }) => [option, outcome])).toEqual([
      [0, "closer"],
      [1, "closer"],
      [3, "same"],
    ]);
    expect(lesson.solver?.shows).toEqual(["distance"]);
    expect(lesson.solver?.distance).toBe(3);
  });

  test("answers at a state that holds a showing made a move, a fork's option among them, as at the state without it", () => {
    // A row of three things with a tap and a count from an end: the count is a fork's option,
    // which no move of the search makes, and the solver answers after it all the same.
    const row = {
      sheet: {
        rows: 1,
        cols: 3,
        things: { cat: { picture: "cat" }, owl: { picture: "owl" }, fox: { picture: "fox" } },
        holds: { A1: "cat", A2: "owl", A3: "fox" },
      },
      operations: { choose: {}, count_from: {} },
      goal: { thing_at: { nth: 2, end: "right" } },
    };
    const counting: Segment = {
      scenes: { row },
      steps: [
        {
          scene: "row",
          moves: [],
          fork: [
            { option: 0, move: { count_from: { end: "left" } } },
            { option: 1, move: { count_from: { end: "right" } } },
          ],
          solver: ["distance"],
        },
      ],
    };
    const plain = lessonAt(counting, 0);
    expect(plain.fork.map(({ option, outcome }) => [option, outcome])).toEqual([
      [0, "same"],
      [1, "same"],
    ]);
    const counted = lessonAt(counting, 0, [], 1);
    expect(counted.solver?.distance).toBe(1);
    expect(counted.solver?.best.map((stage) => stage.move)).toEqual([{ choose: { cell: "A2" } }]);
    const chosen = lessonAt(counting, 0, [{ choose: { cell: "A2" } }], 1);
    expect(chosen.solver?.distance).toBe(0);
  });

  test("highlights its parts while the state is the one it laid", () => {
    expect(lessonAt(segment, 1).parts).toEqual(["A1", "A2"]);
    expect(lessonAt(segment, 1, [], 3).parts).toEqual(["A1", "A2"]);
    expect(lessonAt(segment, 1, [fold("h1")]).parts).toEqual([]);
  });

  test("hides its hidden parts at whatever state, and none where it names none", () => {
    expect(lessonAt(segment, 3).hidden).toEqual(["A1"]);
    expect(lessonAt(segment, 3, [fold("v1")]).hidden).toEqual(["A1"]);
    expect(lessonAt(segment, 1).hidden).toEqual([]);
    expect(lessonAt(segment, 2).hidden).toEqual([]);
  });

  test("plays the author's moves in turn from the position", () => {
    const lesson = lessonAt(segment, 2);
    expect(lesson).toMatchObject({ step: 2, scene: "holed", fork: [], parts: [] });
    expect(lesson.path.map((stage) => stage.move)).toEqual([fold("v1"), fold("v2")]);
    expect(lesson.path[1]?.state).toEqual({ marks: { A1: red, A2: red, A3: red, A4: red } });
    expect(lesson.option).toBeUndefined();
  });
});

describe("a segment the kind refuses", () => {
  const refused = (segment: Segment, kind = cells) => {
    const read = Walkthrough.read(kind, segment, "7");
    return read.ok ? "taken" : read.message;
  };
  const one = (step: Segment["steps"][number], scenes: Segment["scenes"] = { square: fold4 }) =>
    refused({ scenes, steps: [step] });

  test("names its first refusal with its JSON Pointer in init", () => {
    expect(one({ scene: "square", moves: [] }, { square: { sheet: {} } })).toMatch(
      /^the scene square fails the kind's schema: .* at #\/params\/segment\/scenes\/square/,
    );
    expect(one({ scene: "round", moves: [] })).toBe(
      "the segment has no scene round at #/params/segment/steps/0/scene",
    );
    expect(one({ scene: "square", moves: [fold("v9")] })).toBe(
      "the kind's rules refuse the move, no-line, at #/params/segment/steps/0/moves/0",
    );
    expect(one({ scene: "square", moves: [], fork: [{ option: 0, move: fold("x") }] })).toBe(
      "the kind's rules refuse the move, no-line, at #/params/segment/steps/0/fork/0/move",
    );
    expect(
      one({
        scene: "square",
        moves: [],
        fork: [
          { option: 1, move: fold("v1") },
          { option: 1, move: fold("h1") },
        ],
      }),
    ).toBe("the fork gives the option 1 twice at #/params/segment/steps/0/fork/1");
    expect(one({ scene: "square", moves: [], path: [fold("v1"), { paint: {} }] })).toBe(
      "the kind's rules refuse the move, op-not-in-scene, at #/params/segment/steps/0/path/1",
    );
    const { goal: _, ...open } = fold4;
    expect(one({ scene: "open", moves: [], solver: ["graph"] }, { open })).toBe(
      "the solver has nothing to show on a scene with no goal at #/params/segment/steps/0/solver",
    );
    expect(
      refused(
        { scenes: { square: fold4 }, steps: [{ scene: "square", moves: [] }] },
        {
          ...cells,
          limit: 3,
        },
      ),
    ).toBe(
      "the scene square passes the kind's limit of states or of work at #/params/segment/scenes/square",
    );
  });

  test("takes a scene with no goal whose graph passes the limit: nothing is computed on it", () => {
    const { goal: _, ...open } = fold4;
    expect(
      refused({ scenes: { open }, steps: [{ scene: "open", moves: [] }] }, { ...cells, limit: 3 }),
    ).toBe("taken");
  });
});
