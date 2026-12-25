import { describe, expect, test } from "vitest";
import type { Move, State } from "../../kinds/moves/kind.ts";
import type { Road } from "../../kinds/moves/road.ts";
import type { Solved } from "../../shell/widget.ts";
import {
  answerShown,
  joined,
  minuteOn,
  minuteShown,
  NOTHING,
  nextShown,
  toldLesson,
} from "./showings.ts";
import { minuteSaid } from "./text.ts";
import { named, noSolver, sceneOf, seenOf } from "./vectors.fixture.ts";

const key = named("moves-pouring-key");
const told = named("moves-pouring-followed");
const road = named("moves-motion-key");
const apart = named("moves-motion-apart");
// Moves told that come back to the line of the start on their way.
const loop = sceneOf({
  jugs: [
    { id: "small", capacity: 3 },
    { id: "big", capacity: 8 },
  ],
  tap: true,
  moves: ["fill", "empty", "pour"],
  goal: { after: { moves: [{ fill: "big" }, { empty: "big" }, { fill: "small" }], of: "small" } },
});
const start = (scene: typeof key) => seenOf(scene).state;

const solved =
  (distance: number | null, best: readonly { move: Move; state: State }[] = []) =>
  (): Solved<State, Move> =>
    ({ ok: true, answers: { distance, best } }) as never;

describe("the next move and the answer", () => {
  test("are the solver's on an amount, refused where nothing reaches it and at the goal", () => {
    const best = [{ move: { empty: "small" }, state: { holds: { small: 0, big: 5 } } }];
    expect(nextShown(seenOf(key), solved(1, best))).toEqual({
      ...NOTHING,
      next: { empty: "small" },
    });
    expect(answerShown(seenOf(key), solved(1, best))).toEqual({
      ...NOTHING,
      answer: { path: best },
    });
    expect(nextShown(seenOf(key), solved(0))).toBe("no-answer");
    expect(answerShown(seenOf(key), solved(null))).toBe("no-answer");
    const noGraph = (): Solved<State, Move> => ({ ok: false, reason: "no-graph" });
    expect(answerShown(seenOf(key), noGraph)).toBe("no-graph");
  });

  test("are the moves told from where the state stands, refused off them", () => {
    expect(nextShown(seenOf(told), noSolver)).toMatchObject({ next: { fill: "ten" } });
    const there = seenOf(told, [], { holds: { ten: 6, four: 0 } });
    expect(answerShown(there, noSolver)).toMatchObject({
      answer: { path: [{ state: { holds: { ten: 2, four: 4 } } }] },
    });
    const none = seenOf(told, [], { holds: { ten: 5, four: 0 } });
    expect(nextShown(none, noSolver)).toBe("other-way");
    // Back at the line of the start by a move the list has not: the list is left all the same.
    const back = seenOf(told, [{ fill: "ten" }, { empty: "ten" }]);
    expect(nextShown(back, noSolver)).toBe("other-way");
    expect(answerShown(back, noSolver)).toBe("other-way");
  });

  test("follow the list and not the litres where it comes back to a line", () => {
    const seen = seenOf(loop, [{ fill: "big" }, { empty: "big" }]);
    expect(nextShown(seen, noSolver)).toMatchObject({ next: { fill: "small" } });
    const whole = seenOf(loop, [{ fill: "big" }, { empty: "big" }, { fill: "small" }]);
    expect(answerShown(whole, noSolver)).toMatchObject({ answer: { path: [] } });
    expect(nextShown(whole, noSolver)).toBe("no-answer");
  });

  test("are a lesson's best path too, where the solver's shortest way is another", () => {
    const best = [{ move: { fill: "small" }, state: { holds: { small: 3, big: 0 } } }];
    const lesson = { solver: { shows: ["best_path"], best } } as never;
    const moves = (seen: ReturnType<typeof seenOf>) =>
      toldLesson({ ...seen, lesson })?.solver?.best.map(({ move }) => move);
    expect(moves(seenOf(loop))).toEqual([{ fill: "big" }, { empty: "big" }, { fill: "small" }]);
    expect(moves(seenOf(loop, [{ fill: "small" }]))).toEqual([]);
    expect(moves(seenOf(key))).toEqual([{ fill: "small" }]);
    expect(toldLesson(seenOf(loop))).toBeUndefined();
  });

  test("are the minutes to the one asked, refused past it, and none with no goal", () => {
    expect(nextShown(seenOf(apart), noSolver)).toMatchObject({ next: { minute: 1 } });
    expect(answerShown({ scene: apart, state: { minute: 6 } }, noSolver)).toMatchObject({
      answer: { path: [] },
    });
    const before = named("moves-motion-before");
    expect(answerShown({ scene: before, state: { minute: 4 } }, noSolver)).toBe("past");
    for (const file of ["moves-pouring-fork", "moves-road-look"]) {
      expect(nextShown(seenOf(named(file)), noSolver)).toBe("no-goal");
      expect(answerShown(seenOf(named(file)), noSolver)).toBe("no-goal");
    }
  });

  test("join at one version", () => {
    const next = { ...NOTHING, next: { fill: "big" } };
    const minute = { ...NOTHING, minute: true };
    const answer = { ...NOTHING, answer: { path: [] } };
    expect(joined(joined(next, minute), answer)).toEqual({
      next: { fill: "big" },
      minute: true,
      way: false,
      answer: { path: [] },
    });
    expect(joined(answer, { ...NOTHING, next: { empty: "big" } }).next).toEqual({
      empty: "big",
    });
  });
});

describe("what a minute does", () => {
  const two = (a: [number, number, "left" | "right", number?], b: typeof a): Road => ({
    length: 1000,
    movers: [a, b].map(([at, speed, goes, waits = 0], i) => ({
      ...{ id: "ab"[i] as string, picture: "dog", name: null, at, speed, goes, waits },
    })) as never,
  });
  const says = (r: Road, minute = 0) => minuteSaid(minuteOn(r, minute), "m", "en");

  test("adds the paces of two that go against each other, together or apart", () => {
    expect(says(two([0, 7, "right"], [84, 5, "left"]))).toBe("Closer by 7 + 5 = 12 m each minute");
    expect(says(two([100, 4, "left"], [100, 5, "right"]))).toBe(
      "Farther by 4 + 5 = 9 m each minute",
    );
    // In the order of the lanes, whichever stands on the left.
    expect(says(two([84, 5, "left"], [0, 7, "right"]))).toBe("Closer by 5 + 7 = 12 m each minute");
  });

  test("takes the paces from each other where one follows the other", () => {
    expect(says(two([0, 9, "right"], [56, 5, "right"]))).toBe("Closer by 9 − 5 = 4 m each minute");
    expect(says(two([0, 5, "right"], [56, 9, "right"]))).toBe("Farther by 9 − 5 = 4 m each minute");
    expect(says(two([0, 5, "right"], [56, 5, "right"]))).toBe("As far: 5 − 5 = 0 m");
  });

  test("counts one that waits as standing", () => {
    const late = two([0, 60, "right"], [0, 100, "right", 4]);
    expect(says(late)).toBe("Farther by 60 m each minute");
    expect(says(late, 4)).toBe("Closer by 100 − 60 = 40 m each minute");
    expect(minuteSaid(minuteOn(late, 4), "m", "ru")).toBe("Ближе на 100 − 60 = 40 м за минуту");
    expect(minuteSaid(minuteOn(late, 4), "km", "en")).toBe("Closer by 100 − 60 = 40 km each hour");
    expect(minuteSaid(minuteOn(late, 4), "km", "ru")).toBe("Ближе на 100 − 60 = 40 км за час");
  });

  test("is refused where the road runs no further, and where the two pass each other", () => {
    // The hedgehog and the turtle, 3 and 4 a minute, are 3 apart after one minute and 4 after two.
    const past = named("moves-motion-past");
    expect(minuteShown(past, start(past))).toEqual({ ...NOTHING, minute: true });
    expect(minuteShown(past, { minute: 1 })).toBe("passing");
    expect(minuteShown(past, { minute: 2 })).toBe("road-ends");
  });

  test("is refused on jugs and once they met", () => {
    expect(minuteShown(key, start(key))).toBe("no-road");
    expect(minuteShown(road, { minute: 7 })).toBe("met");
    expect(minuteShown(road, { minute: 6 })).toEqual({ ...NOTHING, minute: true });
  });
});
