// The takes made and the rounds of the log, worked out from the trail of a view in Node.
import { describe, expect, test } from "vitest";
import { inSight, made, roundsOf } from "./rounds.ts";
import { named, sceneOf, seenOf } from "./vectors.fixture.ts";

const key = named("games-heap-8");
const takes = (seen: ReturnType<typeof seenOf>) => made(seen).map(({ who, take }) => [who, take]);

describe("the takes made", () => {
  test("are the learner's and the opponent's of every move, a mark none", () => {
    const seen = seenOf(key, [{ take: 2 }, { mark: 3 }, { take: 1 }]);
    expect(takes(seen)).toEqual([
      ["child", 2],
      ["other", 1],
      ["child", 1],
      ["other", 1],
    ]);
    expect(made(seen).at(-1)?.left).toBe((seen.state as { left: number }).left);
  });

  test("go on from the state a trail starts at, and are none for a state alone", () => {
    const seen = seenOf(key, [{ take: 2 }], { left: 5, turn: "child", bad: [] });
    expect(made(seen).map(({ left }) => left)).toEqual([3, 2]);
    expect(made({ scene: key })).toEqual([]);
  });

  test("of a supposition are three, the learner's reply the last", () => {
    const seen = seenOf(named("games-fork-10"), [{ suppose: 2 }, { answer: 1 }]);
    expect(takes(seen)).toEqual([
      ["child", 2],
      ["other", 1],
      ["child", 3],
      ["other", 1],
    ]);
  });
});

describe("the rounds", () => {
  test("open at each take of the learner's, and at the opponent's where it begins", () => {
    const other = sceneOf({ heap: 6, take: [1, 2], starts: "other", moves: ["take"] });
    const rounds = roundsOf(made(seenOf(other, [{ answer: 1 }, { take: 2 }, { take: 1 }])));
    expect(rounds.map((round) => [round.child?.ply.take, round.other?.ply.take])).toEqual([
      [undefined, 1],
      [2, 1],
      [1, 1],
    ]);
  });

  test("go on with the answer's takes, told from those made", () => {
    const [first, ...rest] = made(seenOf(key, [{ take: 2 }, { take: 2 }]));
    const rounds = roundsOf(first === undefined ? [] : [first], rest);
    expect(rounds[0]?.child?.shown).toBe(false);
    expect(rounds[0]?.other?.shown).toBe(true);
    expect(rounds).toHaveLength(2);
    // The answer is seen from its first take, those made are seen to the last.
    expect(inSight(rounds, 1)).toEqual([rounds[0]]);
    expect(inSight(roundsOf(made(seenOf(key, [{ take: 2 }, { take: 2 }]))), 1)).toHaveLength(1);
    expect(inSight(rounds, 8)).toEqual(rounds);
  });
});
