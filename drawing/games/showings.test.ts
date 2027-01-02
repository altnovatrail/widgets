// The tutor's showings on the panel of games, read off the scene and the state in Node.
import { describe, expect, test } from "vitest";
import { answerShown, joined, NOTHING, nextShown, numberShown, type Showing } from "./showings.ts";
import { named, seenOf } from "./vectors.fixture.ts";

const key = named("games-heap-8");
const other = named("games-other-starts");
const look = named("games-look");
const won = [{ take: 2 }, { take: 2 }, { take: 2 }];
const lost = [{ take: 2 }, { take: 1 }, { take: 2 }];

const lineOf = (shown: Showing | string) =>
  typeof shown === "string" ? shown : shown.line.map(({ take }) => take);

describe("the next move", () => {
  test("is a take sure to win, the opponent's turn, or the next number to mark", () => {
    expect(nextShown(seenOf(key))).toEqual({ ...NOTHING, next: ["take-2"] });
    expect(nextShown(seenOf(other))).toEqual({ ...NOTHING, next: ["answer"] });
    const bad = named("games-bad-8");
    expect(nextShown(seenOf(bad))).toEqual({ ...NOTHING, next: ["number-3"] });
    expect(nextShown(seenOf(bad, [{ mark: 4 }]))).toEqual({ ...NOTHING, next: ["number-4"] });
    expect(nextShown(seenOf(named("games-strip-bad")))).toEqual({ ...NOTHING, next: ["cell-4"] });
  });

  test("is refused with no goal, at it, once the game is over and at a bad number", () => {
    expect(nextShown(seenOf(look))).toBe("no-goal");
    expect(nextShown(seenOf(key, won))).toBe("met");
    expect(nextShown(seenOf(key, lost))).toBe("over");
    expect(nextShown(seenOf(named("games-win-unreachable")))).toBe("no-answer");
  });
});

describe("the answer", () => {
  test("is the first take, the bad numbers, or the takes of both to the win", () => {
    const answer = (name: string) => answerShown(seenOf(named(name)));
    expect(answer("games-fork-10")).toEqual({ ...NOTHING, answer: ["take-2"] });
    expect(answer("games-bad-8")).toEqual({ ...NOTHING, answer: ["number-3", "number-6"] });
    expect(answer("games-give-20")).toEqual({ ...NOTHING, answer: ["number-20"] });
    expect(answer("games-4-bricks")).toEqual({
      ...NOTHING,
      answer: [8, 9, 10, 11].map((n) => `heap-1.thing-${n}`).concat("take"),
    });
    const { state } = seenOf(named("games-heaps-first"), [{ take: { heap: 2, count: 2 } }]);
    expect(answerShown({ scene: named("games-heaps-first"), state })).toBe("past");
    expect(lineOf(answer("games-heap-8"))).toEqual([2, 1, 2, 1, 2]);
    expect(lineOf(answerShown(seenOf(key, [{ take: 2 }])))).toEqual([2, 1, 2]);
  });

  test("is refused with no goal, at the win, once the game is lost and where nothing wins", () => {
    expect(answerShown(seenOf(look))).toBe("no-goal");
    expect(answerShown(seenOf(named("games-fork-10"), [{ take: 2 }]))).toBe("past");
    expect(answerShown(seenOf(key, won))).toBe("met");
    expect(answerShown(seenOf(key, lost))).toBe("over");
    expect(answerShown(seenOf(named("games-win-unreachable")))).toBe("no-answer");
  });
});

describe("a number", () => {
  test("is shown with those one take leads to, the end among them", () => {
    const leads = (name: string, n: number) => {
      const shown = numberShown(named(name), n);
      return typeof shown === "string" ? shown : shown.number;
    };
    expect(leads("games-heap-8", 5)).toEqual({ id: "number-5", leads: ["number-4", "number-3"] });
    expect(leads("games-heap-8", 1)).toEqual({ id: "number-1", leads: ["number-0"] });
    expect(leads("games-strip-bad", 11)).toEqual({ id: "cell-11", leads: ["cell-12"] });
    expect(leads("games-heap-8", 9)).toBe("no-number");
    expect(leads("games-strip-bad", 12)).toBe("no-number");
    expect(leads("games-strip-bad", 13)).toBe("no-number");
    expect(leads("games-riddle-4", 3)).toBe("no-table");
    expect(leads("games-heaps-named", 3)).toBe("no-table");
  });
});

test("two showings of one version lie together, the later over the earlier", () => {
  const first: Showing = { ...NOTHING, next: ["take-1"], answer: ["number-3"] };
  const number = { id: "number-5", leads: ["number-3"] };
  const line = [{ who: "child", take: 2, left: 0 }] as const;
  expect(joined(first, { ...NOTHING, next: ["take-2"], number })).toEqual({
    next: ["take-2"],
    answer: ["number-3"],
    line: [],
    theirs: [],
    number,
  });
  expect(joined({ ...first, line, number }, NOTHING)).toEqual({ ...first, line, number });
  expect(joined(first, { ...NOTHING, answer: ["number-6"], line }).answer).toEqual(["number-6"]);
});
