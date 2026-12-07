// The solver's showings of sticks and of digits on the panel of dots: the sticks shared at a state,
// the squares of the count, the move that makes the answer — the witness's, or the solver's best
// path on a text to reach, refused where the solver has no graph —, and the answer of every goal of
// sticks or digits, with their refusals; what each lays within the drawing — squares under the
// sticks, sticks in green and the ghosts of those moved, the sticks shared ringed — and what the
// parts under them say in both languages; and, on every scene vector of sticks and of digits at
// every state and width, the answer laid with no part moved and no height asked.
import { describe, expect, test } from "vitest";
import { dots } from "../../kinds/dots/index.ts";
import type { Scene, State } from "../../kinds/dots/kind.ts";
import { answersAt, sceneGraph } from "../../shell/lesson.ts";
import { layout } from "./layout.ts";
import { heldOf, shownParts, stateLaid } from "./showing.ts";
import { answerShown, joined, NOTHING, type Showing, shownLaid } from "./shown.ts";
import * as read from "./stickShown.ts";
import { type Solver, sharedShown, squaresShown } from "./stickShown.ts";
import {
  jsonOf,
  named,
  PANEL,
  sceneOf,
  sticksNamed,
  stickVectors,
  textNamed,
  textVectors,
  WIDTHS,
} from "./vectors.fixture.ts";

// The showings that read the state, at the scene's start where no state is given.
const moveShown = (scene: Scene, solver: Solver, state = dots.start(scene)) =>
  read.moveShown(scene, state, solver);
const sticksAnswer = (scene: Scene, solver: Solver, state = dots.start(scene)) =>
  read.sticksAnswer(scene, state, solver);
const answerOf = (scene: Scene, solver: Solver, state = dots.start(scene)) =>
  read.answerOf(scene, state, solver);

/** What the solver computes at a state of a scene given as JSON, as the shell asks it. */
const solverOf =
  (input: unknown, state?: State): Solver =>
  () => {
    const graph = sceneGraph(dots, input, "0");
    const scene = sceneOf(input);
    const answers = graph && answersAt(graph, state ?? dots.start(scene));
    return answers === undefined || graph === undefined
      ? { ok: false, reason: "no-graph" }
      : { ok: true, answers };
  };
const solverNamed = (name: string, state?: State) => solverOf(jsonOf(name), state);
const asked = () => {
  throw new Error("the solver is asked");
};
const showing = (shown: Showing | string): Showing => {
  if (typeof shown === "string") throw new Error(`refused: ${shown}`);
  return shown;
};

const key = sticksNamed("matchsticks-lesson-key");
const riddle = sticksNamed("matchsticks-lesson-riddle");
const fork = textNamed("matchsticks-lesson-fork");
const five = textNamed("matchsticks-lesson-fork-five");
const KEY_ROW = ["2.0-3.0", "2.1-3.1", "3.0-3.1", "3.0-4.0", "3.1-4.1", "4.0-4.1"];
const SQUARES = [["cell-0.1"], ["cell-1.1"], ["cell-0.0", "cell-1.0", "cell-0.1", "cell-1.1"]];

describe("the sticks shared", () => {
  test("are the sticks that lie at the state and are a side of two whole small squares", () => {
    expect(sharedShown(key, dots.start(key))).toEqual({ ...NOTHING, shared: ["1.0-1.1"] });
    expect(sharedShown(key, { laid: KEY_ROW })).toEqual({
      ...NOTHING,
      shared: ["1.0-1.1", "2.0-2.1", "3.0-3.1"],
    });
    // The two top squares lost their middle stick: only the bottom two share one, across.
    expect(sharedShown(riddle, dots.start(riddle))).toEqual({ ...NOTHING, shared: ["1.1-1.2"] });
    // A big square of four whole ones: each inner stick is shared, those across first.
    const sticks = [...(jsonOf("matchsticks-lesson-riddle").sticks as string[]), "1.0-1.1"];
    const block = sceneOf({ lattice: { across: 3, down: 3 }, sticks });
    expect(showing(sharedShown(block, {})).shared).toEqual([
      "0.1-1.1",
      "1.1-2.1",
      "1.0-1.1",
      "1.1-1.2",
    ]);
  });

  test("are refused off a lattice of sticks, and where no stick is shared", () => {
    expect(sharedShown(fork, dots.start(fork))).toBe("no-sticks");
    expect(sharedShown(named("dots-lesson-key-copies"), {})).toBe("no-sticks");
    const one = sticksNamed("matchsticks-one-square-to-five");
    expect(sharedShown(one, dots.start(one))).toBe("no-shared");
  });
});

describe("the squares", () => {
  test("are the witness's, small then big, or the one of a number", () => {
    expect(squaresShown(riddle, undefined)).toEqual({ ...NOTHING, squares: SQUARES });
    expect(squaresShown(riddle, 3)).toEqual({ ...NOTHING, squares: [SQUARES[2]] });
    const gone = sticksNamed("matchsticks-row-of-four-shared-gone");
    expect(showing(squaresShown(gone, undefined)).squares).toEqual([["cell-0.0"], ["cell-3.0"]]);
  });

  test("are refused with no goal, off a lattice of sticks, on a goal of no squares and past their number", () => {
    const { lattice, sticks } = jsonOf("matchsticks-lesson-riddle");
    const loose = sceneOf({ lattice, sticks });
    expect(squaresShown(loose, undefined)).toBe("no-goal");
    expect(squaresShown(fork, undefined)).toBe("no-sticks");
    expect(squaresShown(key, undefined)).toBe("no-squares");
    expect(squaresShown(riddle, 4)).toBe("no-square");
    expect(squaresShown(sticksNamed("dots-sticks-none"), undefined)).toBe("no-square");
  });
});

describe("the move", () => {
  test("of one stick moved is the witness's, read with no solver, while its stick lies where it was", () => {
    const fiveTo = textNamed("matchsticks-five-to-new-digit");
    expect(moveShown(fiveTo, asked)).toEqual({
      ...NOTHING,
      put: ["s1:upper-right"],
      left: ["s1:upper-left"],
    });
    // The stick moved since, there or elsewhere, leaves no move of the witness's to show.
    for (const held of [
      ["bottom", "lower-right", "middle", "top", "upper-right"],
      ["bottom", "lower-left", "lower-right", "middle", "top"],
    ]) {
      const state = { symbols: { s1: held }, moves: 1, chosen: null };
      expect(moveShown(fiveTo, asked, state), held.join()).toBe("no-move");
    }
  });

  test("of a text to reach is the solver's best path from the state now, a stick laid among it", () => {
    expect(moveShown(fork, solverNamed("matchsticks-lesson-fork"))).toEqual({
      ...NOTHING,
      put: ["s1:lower-right"],
      left: ["s1:lower-left"],
    });
    expect(moveShown(five, solverNamed("matchsticks-lesson-fork-five"))).toEqual({
      ...NOTHING,
      put: ["s1:upper-left"],
      left: ["s1:upper-right"],
    });
    expect(moveShown(textNamed("dots-digits-lay"), solverNamed("dots-digits-lay"))).toEqual({
      ...NOTHING,
      put: ["s1:top"],
    });
    // Every move left from the state now: the four sticks of 25 to 52, three once one is moved.
    const swap = { text: "25", operations: { move: {} }, goal: { reach: { text: "52" } } };
    const all = showing(moveShown(sceneOf(swap), solverOf(swap)));
    expect([all.put.length, all.left.length]).toEqual([4, 4]);
    const first = { move: { from: all.left[0] as string, to: all.put[0] as string } };
    const after = dots.play(sceneOf(swap), dots.start(sceneOf(swap)), first, {
      version: 0,
      seed: "0",
    });
    if (!after.ok) throw new Error(after.reason);
    const rest = showing(moveShown(sceneOf(swap), solverOf(swap, after.state)));
    expect(rest.put).toHaveLength(3);
    expect(rest.left).not.toContain(all.left[0]);
  });

  test("is refused with no goal, off a text, on a count, with no move left and with no graph", () => {
    const loose = sceneOf({ text: "2", operations: { move: {} } });
    expect(moveShown(loose, asked)).toBe("no-goal");
    expect(moveShown(key, asked)).toBe("no-text");
    expect(moveShown(textNamed("matchsticks-shirt-number"), asked)).toBe("no-move");
    const three = {
      symbols: { s1: ["bottom", "lower-right", "middle", "top", "upper-right"] },
      moves: 1,
    };
    expect(moveShown(fork, solverNamed("matchsticks-lesson-fork", three))).toBe("no-move");
    expect(
      moveShown(textNamed("dots-digits-unreachable"), solverNamed("dots-digits-unreachable")),
    ).toBe("no-move");
    // A stick moved that no way to the 3 moves lies off the graph.
    const off = {
      symbols: { s1: ["bottom", "lower-left", "lower-right", "top", "upper-right"] },
      moves: 1,
    };
    expect(moveShown(fork, solverNamed("matchsticks-lesson-fork", off))).toBe("no-graph");
  });

  test("is refused, not laid empty, on a text to reach past the limit of work", {
    timeout: 60_000,
  }, () => {
    const two = {
      text: "25+52=77",
      operations: { move: {} },
      goal: { reach: { text: "52+25=77" } },
    };
    expect(moveShown(sceneOf(two), solverOf(two))).toBe("no-graph");
    expect(answerOf(sceneOf(two), solverOf(two))).toBe("no-graph");
  });
});

describe("the answer of sticks and of digits", () => {
  test("lays the row continued, the squares, the move, and frames the count or the thing", () => {
    expect(sticksAnswer(key, asked)).toEqual({ ...NOTHING, framed: 13, put: KEY_ROW });
    expect(sticksAnswer(riddle, asked)).toEqual({ ...NOTHING, framed: 3, squares: SQUARES });
    const one = sticksNamed("matchsticks-one-square-to-five");
    expect(sticksAnswer(one, asked)).toEqual({ ...NOTHING, framed: 16 });
    expect(sticksAnswer(sticksNamed("matchsticks-pair-of-squares-sticks"), asked)).toEqual({
      ...NOTHING,
      framed: 7,
    });
    expect(showing(sticksAnswer(sticksNamed("dots-sticks-ring"), asked)).framed).toBeNull();
    expect(sticksAnswer(textNamed("matchsticks-five-to-new-digit"), asked)).toEqual({
      ...NOTHING,
      framed: 3,
      put: ["s1:upper-right"],
      left: ["s1:upper-left"],
    });
    expect(showing(sticksAnswer(textNamed("matchsticks-sum-answer-fix"), asked)).framed).toBe("s2");
    expect(sticksAnswer(textNamed("matchsticks-shirt-number"), asked)).toEqual({
      ...NOTHING,
      framed: 9,
    });
    expect(sticksAnswer(fork, solverNamed("matchsticks-lesson-fork"))).toEqual({
      ...NOTHING,
      put: ["s1:lower-right"],
      left: ["s1:lower-left"],
    });
  });

  test("is refused with no goal, with nothing to lay, and as the move is", () => {
    const loose = sceneOf({ text: "2", operations: { move: {} } });
    expect(sticksAnswer(loose, asked)).toBe("no-goal");
    const { lattice, sticks } = jsonOf("matchsticks-pair-of-squares-sticks");
    const bare = sceneOf({ lattice, sticks, goal: { count: { of: "sticks" } } });
    expect(sticksAnswer(bare, asked)).toBe("no-answer");
    expect(
      sticksAnswer(textNamed("dots-digits-unreachable"), solverNamed("dots-digits-unreachable")),
    ).toBe("no-move");
  });

  test("reads the state now: the places of a row still lacking, and the thing alone once its stick is moved", () => {
    expect(sticksAnswer(key, asked, { laid: KEY_ROW.slice(0, 3) })).toEqual({
      ...NOTHING,
      framed: 13,
      put: KEY_ROW.slice(3),
    });
    expect(sticksAnswer(key, asked, { laid: KEY_ROW })).toEqual({ ...NOTHING, framed: 13 });
    const fiveTo = textNamed("matchsticks-five-to-new-digit");
    const moved = { symbols: { s1: ["bottom", "lower-right", "middle", "top", "upper-right"] } };
    expect(sticksAnswer(fiveTo, asked, { ...moved, moves: 1, chosen: null })).toEqual({
      ...NOTHING,
      framed: 3,
    });
  });

  test("of a drawing or of bands is theirs", () => {
    const copies = named("dots-lesson-key-copies");
    expect(answerOf(copies, asked)).toEqual(answerShown(copies));
    expect(answerOf(key, asked)).toEqual(sticksAnswer(key, asked));
  });

  test("lies together with another showing of one version, each thing once", () => {
    const shared = showing(sharedShown(riddle, dots.start(riddle)));
    const both = joined(
      showing(squaresShown(riddle, 3)),
      joined(shared, showing(sticksAnswer(riddle, asked))),
    );
    expect(both).toEqual({ ...NOTHING, framed: 3, shared: ["1.1-1.2"], squares: SQUARES });
    const moved = showing(moveShown(fork, solverNamed("matchsticks-lesson-fork")));
    expect(joined(moved, moved)).toEqual(moved);
  });
});

describe("what a showing of sticks lays on a phone's panel of 298", () => {
  const laidOn = (scene: Scene, state: State, shown: Showing) => {
    const l = layout(scene, PANEL);
    const held = heldOf(scene, state);
    const laid = stateLaid(l, held);
    return { l, held, laid, told: shownLaid(l, laid.height, shown) };
  };
  const looks = (scene: Scene, state: State, shown: Showing, lang: "en" | "ru") => {
    const { l, held, laid, told } = laidOn(scene, state, shown);
    return shownParts(l, held, laid, lang, told)
      .filter((part) => part.look !== "" && part.look !== "empty")
      .map((part) => [part.id, part.look]);
  };

  test("the row continued: a stick in green on each place, the count framed, no height asked", () => {
    const { laid, told } = laidOn(key, dots.start(key), showing(sticksAnswer(key, asked)));
    expect(told.over.filter((f) => f.look === "stick shown")).toHaveLength(6);
    expect(told.over.filter((f) => f.look === "stick-head shown")).toHaveLength(6);
    expect(told.under).toEqual([]);
    expect(told.marks).toEqual([{ id: "box-13", kind: "answer" }]);
    expect(told.height).toBe(laid.height);
    const said = looks(key, dots.start(key), told.showing, "en");
    expect(said).toHaveLength(7);
    for (const place of KEY_ROW) expect(said).toContainEqual([place, "empty; a stick goes here"]);
    expect(said).toContainEqual(["box-13", "answer"]);
  });

  test("the squares shaded under the sticks, the big one round the small, each cell saying so", () => {
    const { l, told } = laidOn(
      riddle,
      dots.start(riddle),
      showing(squaresShown(riddle, undefined)),
    );
    const s = l.sticks;
    expect(told.under.map((f) => f.look)).toEqual(["square-shown", "square-shown", "square-shown"]);
    expect(told.under[2]).toMatchObject({
      x: (s?.box.x ?? 0) + (s?.half ?? 0),
      width: 2 * (s?.pitch ?? 0) - 2 * (s?.half ?? 0),
    });
    const said = looks(riddle, dots.start(riddle), told.showing, "ru");
    expect(said).toContainEqual(["cell-0.0", "в показанном квадрате"]);
    expect(said).toContainEqual(["cell-1.1", "в показанном квадрате"]);
  });

  test("the sticks shared ringed and said, and a move's sticks in green with their ghosts", () => {
    const ringed = laidOn(
      riddle,
      dots.start(riddle),
      showing(sharedShown(riddle, dots.start(riddle))),
    );
    expect(ringed.told.marks).toEqual([{ id: "1.1-1.2", kind: "shared" }]);
    expect(looks(riddle, dots.start(riddle), ringed.told.showing, "en")).toEqual([
      ["1.1-1.2", "shared"],
    ]);
    expect(looks(riddle, dots.start(riddle), ringed.told.showing, "ru")).toEqual([
      ["1.0-1.1", "пусто"],
      ["1.1-1.2", "общая"],
    ]);
    const move = showing(moveShown(fork, solverNamed("matchsticks-lesson-fork")));
    const { told } = laidOn(fork, dots.start(fork), move);
    expect(told.over.map((f) => f.look)).toEqual([
      "empty-place ghost",
      "stick shown",
      "stick-head shown",
    ]);
    const said = looks(fork, dots.start(fork), move, "en");
    expect(said).toContainEqual(["s1:lower-left", "the stick leaves"]);
    expect(said).toContainEqual(["s1:lower-right", "empty; a stick goes here"]);
    expect(looks(fork, dots.start(fork), move, "ru")).toContainEqual([
      "s1:lower-right",
      "пусто; сюда кладётся палочка",
    ]);
  });
});

describe("the answer on every scene vector of sticks and of digits, at every state it reaches", () => {
  for (const { file, scene, states } of [...stickVectors, ...textVectors]) {
    const input = jsonOf(file.replace(/\.json$/, ""));
    for (const width of WIDTHS) {
      test(`${file} at ${width}: no part moved, no height asked`, () => {
        const l = layout(scene, width);
        for (const state of states) {
          const answer = answerOf(scene, solverOf(input, state), state);
          if (typeof answer === "string") continue;
          const held = heldOf(scene, state);
          const laid = stateLaid(l, held);
          const told = shownLaid(l, laid.height, answer);
          const at = `${file} at ${width}, ${JSON.stringify(state)}`;
          expect(told.height, at).toBe(laid.height);
          const before = shownParts(l, held, laid, "en");
          const parts = shownParts(l, held, laid, "en", told);
          expect(
            parts.map((p) => [p.id, p.box]),
            at,
          ).toEqual(before.map((p) => [p.id, p.box]));
          const laidAll = [...answer.put, ...answer.left];
          expect(told.over.length, at).toBeGreaterThanOrEqual(laidAll.length);
        }
      });
    }
  }
});
