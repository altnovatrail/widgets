// A board of numbers: two wiped at a move and their difference written, or their sum and so many
// more, which number can be the last
// one, what a scene of it may say and what it may not, by the schema and by the kind, and the boards
// the solver walks, within its limits at the most numbers.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { becomes, inOrder, lastOnes, pairs, sumOf, sumsWithin, wipe } from "./board.ts";
import { type BoardScene, grounds, maxNumbers, maxWritten, readWiped } from "./boardScene.ts";
import { limit, moves, workLimit } from "./index.ts";
import { leftOf, type Move, type State } from "./kind.ts";
import { columns, parts, wayLines } from "./parts.ts";
import { movesSchema } from "./schema.ts";

const read = (input: unknown): BoardScene => {
  const r = moves.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene as BoardScene;
};
const errorsOf = (input: unknown) => {
  const r = moves.read(input);
  return r.ok ? [] : r.errors.map(({ path, message }) => `${path}: ${message}`);
};
const board = (numbers: readonly unknown[], more: object = {}) => ({
  board: { numbers },
  moves: ["wipe"],
  ...more,
});
const five = [2, 3, 5, 6, 9];
const seven = [1, 2, 3, 4, 5, 6, 7];
const last = (numbers: readonly number[]) =>
  [...lastOnes(inOrder(numbers), null).keys()].sort((a, b) => a - b);
const proofOf = (input: object) => proofJson(prove(moves, input as never, "0"));

describe("two numbers wiped", () => {
  test("leave their difference, in either order", () => {
    expect(becomes([6, 9], null)).toBe(3);
    expect(wipe(five, [6, 9], null)).toEqual([2, 3, 3, 5]);
    expect(wipe(five, [9, 6], null)).toEqual([2, 3, 3, 5]);
    expect(wipe([4, 4, 7], [4, 4], null)).toEqual([0, 7]);
  });

  test("leave their sum and so many more, or fewer, where the board sums", () => {
    expect(becomes([12, 30], 2)).toBe(44);
    expect(becomes([12, 30], 0)).toBe(42);
    expect(wipe([1, 3, 5], [3, 1], -1)).toEqual([3, 5]);
    // The very ones a move could write: 1 + 3 − 1, 3 + 5 − 1, 1 + 5 − 1 and all three less two.
    expect(sumsWithin([1, 3, 5], -1)).toEqual([3, 7]);
    expect(sumsWithin([1, 3, 5], 2)).toEqual([6, 13]);
  });

  test("have to stand there, each as often as it is named", () => {
    expect(wipe(five, [9, 4], null)).toBe("not-there");
    expect(wipe(five, [9, 9], null)).toBe("not-there");
  });

  test("take an even number off the sum", () => {
    for (const two of pairs(five)) {
      const less = sumOf(five) - sumOf(wipe(five, two, null) as readonly number[]);
      expect(less).toBe(2 * Math.min(...two));
    }
  });

  test("are told once where alike", () => {
    expect(pairs([3, 3, 3])).toEqual([[3, 3]]);
    expect(pairs([2, 3, 3])).toEqual([
      [3, 2],
      [3, 3],
    ]);
  });
});

describe("the last number", () => {
  test("is odd where the sum is, and which ones it can be is searched", () => {
    expect(last(five)).toEqual([1, 3, 5, 7, 9]);
    expect(last(seven)).toEqual([0, 2, 4, 6]);
    expect(last([4, 4, 7, 12])).toEqual([3, 5, 11]);
  });

  test("comes with moves that lead to it", () => {
    for (const [number, way] of lastOnes(seven, null)) {
      const end = way.reduce(
        (left, two) => wipe(left, two, null) as readonly number[],
        inOrder(seven),
      );
      expect(end).toEqual([number]);
    }
  });

  test("is proven by the fewest moves, or never reached", () => {
    expect(proofOf(board(five, { goal: { last: 1 } }))).toMatchObject({ key: 4 });
    expect(proofOf(board(five, { goal: { last: 4 } }))).toMatchObject({ key: "unreachable" });
    expect(proofOf(board(five, { goal: { left: 3 } }))).toMatchObject({ key: 2 });
  });

  test("is one alone, whatever the order, where the board sums", () => {
    for (const [sum, end] of [
      [2, 33],
      [0, 25],
      [-1, 21],
    ] as const) {
      expect([...lastOnes(five, sum).keys()], String(sum)).toEqual([end]);
    }
    const sums = (goal: object) => ({ board: { numbers: five, sum: 2 }, moves: ["wipe"], goal });
    expect(proofOf(sums({ comes: { among: [25, 27, 33] } }))).toMatchObject({ key: 33 });
    expect(proofOf(sums({ last: 33 }))).toMatchObject({ key: 4 });
    expect(proofOf(sums({ last: 25 }))).toMatchObject({ key: "unreachable" });
  });

  test("is one of those told, or the one that never comes", () => {
    const comes = proofOf(board(five, { goal: { comes: { among: [0, 4, 7] } } }));
    expect(comes).toMatchObject({ key: 7, asks: "value" });
    expect(proofOf(board(five, { goal: { never: { among: [1, 4, 7] } } }))).toMatchObject({
      key: 4,
      witness: { last: [1, 3, 5, 7, 9] },
    });
  });
});

describe("the boards of a scene", () => {
  const walked = (numbers: readonly number[]) => {
    const found = stateGraph(moves, board(numbers, { goal: { last: 0 } }), "0");
    if (!found.ok) throw new Error(found.undecided);
    return { states: found.graph.nodes.length, work: found.graph.work };
  };

  test("are few", () => {
    expect(walked(five).states).toBe(62);
    expect(walked(seven).states).toBe(314);
  });

  test("stay within the solver's limits at the most numbers, far apart", () => {
    const apart = [3, 11, 24, 38, 61, 83, maxWritten];
    expect(apart).toHaveLength(maxNumbers);
    const { states, work } = walked(apart);
    expect(states).toBeGreaterThan(1900);
    expect(states).toBeLessThan(limit / 2);
    expect(work).toBeLessThan(workLimit / 2);
  });
});

describe("a scene of a board", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  const valid = ajv.compile(movesSchema());
  const agree = (input: unknown, takes: boolean) => {
    expect(valid(input), JSON.stringify(input)).toBe(takes);
    expect(moves.read(input).ok, JSON.stringify(errorsOf(input))).toBe(takes);
  };

  test("is taken by the schema and the kind alike", () => {
    agree(board(five), true);
    agree(board([99, 99, 99], { log: 1, goal: { last: 0 } }), true);
    agree(board(seven, { goal: { left: 6 } }), true);
    agree({ board: { numbers: five }, goal: { never: { among: [1, 3, 4] } } }, true);
    const way = (id: string) => ({ id, label: id, moves: [{ wipe: [9, 6] }] });
    agree({ board: { numbers: five }, ways: [way("a"), way("b")] }, true);
    for (const on of grounds) agree({ board: { numbers: five, on } }, true);
    for (const sum of [-1, 0, 9]) agree({ board: { numbers: five, sum } }, true);
  });

  test("is refused by both alike", () => {
    agree(board([1, 2]), false);
    agree(board([...seven, 8]), false);
    agree(board([1, 2, 100]), false);
    agree(board([0, 2, 3]), false);
    agree(board([1.5, 2, 3]), false);
    agree(board(five, { goal: { last: 100 } }), false);
    agree(board(five, { goal: { up: 1 } }), false);
    agree(board(five, { goal: { left: 0 } }), false);
    agree(board(five, { tap: true }), false);
    agree({ board: { numbers: five }, moves: ["turn"] }, false);
    agree({ board: five }, false);
    agree({ board: { numbers: five, on: "sky" } }, false);
    for (const sum of [10, -10, 1.5, "2"]) agree({ board: { numbers: five, sum } }, false);
  });

  test("says what is wrong where only the kind knows it", () => {
    expect(errorsOf({ board: { numbers: five }, goal: { last: 1 } })).toEqual([
      "/goal/last: last only where the scene plays wipe",
    ]);
    expect(errorsOf(board([1, 2, 3], { goal: { left: 3 } }))).toEqual([
      "/goal/left: a whole number from 1 to 2",
    ]);
    expect(errorsOf(board(five, { goal: { comes: { among: [1, 3] } } }))).toEqual([
      "/goal/comes/among: exactly one number that can be the last one",
    ]);
    for (const [numbers, sum] of [
      [[1, 1, 9], -3],
      [[40, 50, 8], 2],
    ] as const) {
      expect(errorsOf({ board: { numbers, sum } })).toEqual(["/board/sum: sums from 0 to 99"]);
    }
    const ways = (...two: unknown[]) => ({
      board: { numbers: five },
      ways: [
        { id: "a", label: "a", moves: two },
        { id: "b", label: "b", moves: [{ wipe: [2, 3] }] },
      ],
    });
    expect(errorsOf(ways({ wipe: [9, 6] }, { wipe: [9, 3] }))).toEqual([
      "/ways/0/moves/1: two numbers that stand there",
    ]);
    expect(errorsOf(ways({ turn: { up: 1, down: 0 } }))).toEqual([
      "/ways/0/moves/0: a move, wipe with two numbers",
    ]);
  });

  test("has room in its log for every move", () => {
    expect(read(board(five)).log).toBe(4);
    expect(read(board(five, { log: 2 })).log).toBe(2);
  });
});

describe("a board played", () => {
  const scene = read(board(five, { goal: { last: 1 } }));
  const play = (state: State, move: unknown) => {
    const r = moves.play(scene, state, move as Move, { version: 0, seed: "0" });
    return r.ok ? r.state : r.reason;
  };
  const start = moves.start(scene);

  test("takes two that stand there and refuses every other move", () => {
    expect(start).toEqual({ board: five });
    expect(play(start, { wipe: [5, 9] })).toEqual({ board: [2, 3, 4, 6] });
    expect(play(start, { wipe: [5, 5] })).toBe("not-there");
    for (const no of [[5], [5, 6, 9], [5, "6"], [5, -1], "5"]) {
      expect(play(start, { wipe: no }), JSON.stringify(no)).toBe("not-a-move");
    }
    expect(play(start, { fill: "a" })).toBe("not-a-move");
    expect(play(start, { lay: "a" })).toBe("op-not-in-scene");
    expect(play({ board: [7] }, { wipe: [7, 7] })).toBe("not-there");
    expect(moves.moves(scene, { board: [7] })).toEqual([]);
    expect(moves.moves(scene, start)).toHaveLength(10);
  });

  test("reads a state from outside, and one no board leaves as the start", () => {
    expect(leftOf(scene, { board: [5, 3] })).toEqual([3, 5]);
    for (const no of [[], [-1], [100], ["3"], [1, 2, 3, 4, 5, 6], 3]) {
      expect(leftOf(scene, { board: no } as never)).toEqual(five);
    }
    expect(leftOf(scene, null as never)).toEqual(five);
  });

  test("reads a move of two whole numbers alone", () => {
    expect(readWiped({ wipe: [3, 0] })).toEqual([3, 0]);
    expect(readWiped({ wipe: [3, 0], lay: "a" })).toBeUndefined();
    expect(readWiped(null)).toBeUndefined();
  });

  test("writes sums where the scene says so, in a way told too", () => {
    const sums = read({ board: { numbers: [4, 7, 1], sum: 2 }, moves: ["wipe"] });
    const one = moves.play(sums, moves.start(sums), { wipe: [7, 4] }, { version: 0, seed: "0" });
    expect(one).toEqual({ ok: true, state: { board: [1, 13] } });
    const way = { id: "a", label: "a", moves: [{ wipe: [7, 4] }, { wipe: [13, 1] }] };
    const told = read({ board: { numbers: [4, 7, 1], sum: 2 }, ways: [way, { ...way, id: "b" }] });
    expect(told.ways?.[0]?.lines.at(-1)).toEqual([16]);
  });

  test("lays a way whole, once", () => {
    const way = (id: string, two: readonly number[]) => ({ id, label: id, moves: [{ wipe: two }] });
    const told = read({ board: { numbers: five }, ways: [way("a", [9, 6]), way("b", [2, 3])] });
    const one = moves.play(told, moves.start(told), { lay: "a" }, { version: 0, seed: "0" });
    expect(one).toEqual({ ok: true, state: { board: [2, 3, 3, 5], laid: ["a"] } });
    expect(moves.moves(told, { board: five, laid: ["a"] })).toEqual([{ lay: "b" }]);
    expect(wayLines(told)).toBe(2);
    expect(columns(told)).toEqual(["pair", "sum"]);
  });

  test("has a part for each place, and for each line with the two, those left and the sum", () => {
    const ids = parts(read(board(five, { log: 1 }))).map(({ id }) => id);
    expect(ids.slice(0, 5)).toEqual(["tile-1", "tile-2", "tile-3", "tile-4", "tile-5"]);
    expect(ids.slice(5)).toEqual([
      "log",
      ...["log.0", "log.0.pair", "log.0.left", "log.0.sum"],
      ...["log.1", "log.1.pair", "log.1.left", "log.1.sum"],
    ]);
  });
});
