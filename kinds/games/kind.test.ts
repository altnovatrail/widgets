import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import {
  bestTake,
  isBad,
  othersTurn,
  type Rule,
  round,
  supposed,
  sureTakes,
  winning,
} from "./game.ts";
import handles from "./games.handles.json" with { type: "json" };
import schema from "./games.schema.json" with { type: "json" };
import { counted as games, limit, workLimit } from "./index.ts";
import { badOf, type Move, nextMark, nextMove, pliesOf, positionOf, type State } from "./kind.ts";
import { entryPart, markPart, parts } from "./parts.ts";
import { maxHeap, maxOfTwo, maxTake, rounds, type Scene } from "./scene.ts";
import { gamesSchema, schemaId, version } from "./schema.ts";

const read = (input: unknown): Scene => {
  const r = games.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = games.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, ...played: Move[]) =>
  played.reduce((s, move) => {
    const r = games.play(scene, s, move, at);
    if (!r.ok) throw new Error(r.reason);
    return r.state;
  }, state);

const refusal = (scene: Scene, state: State, move: unknown) => {
  const r = games.play(scene, state, move as Move, at);
  return r.ok ? null : r.reason;
};

const wins = (...take: number[]): Rule => ({ take, last: "wins" });
const loses = (...take: number[]): Rule => ({ take, last: "loses" });

// The lesson's heap of the key: 8 stones, one or two at a time, the last one wins.
const key = { heap: 8, take: [1, 2], table: 8, moves: ["take", "mark"], goal: { win: true } };
const strip = { strip: { cells: 12, at: 2 }, take: [1, 2, 3], moves: ["take", "mark"] };
const plain = { heap: 8, take: [1, 2] };

/** The bad numbers by the plain rule: one is bad where no take leaves the other a bad one. */
function badByHand({ take, last }: Rule, to: number): readonly number[] {
  if (take === "any") return [];
  const bad: boolean[] = [last === "wins"];
  for (let n = 1; n <= to; n++) bad.push(!take.some((k) => k <= n && bad[n - k] === true));
  return bad.flatMap((is, n) => (is && n > 0 ? [n] : []));
}

const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe("the game", () => {
  test("finds the bad numbers the plain rule of sums finds", () => {
    const rules = [wins(1, 2), wins(1, 2, 3), wins(1, 3, 4), loses(1, 2, 3), loses(1, 4), wins(1)];
    for (const rule of rules) {
      expect(upTo(maxHeap).filter((n) => isBad(rule, n))).toEqual(badByHand(rule, maxHeap));
    }
  });

  test("names each take sure to win: those that leave a bad number", () => {
    expect(sureTakes(wins(1, 2), 8)).toEqual([2]);
    expect(sureTakes(wins(1, 2, 5), 17)).toEqual([2, 5]);
    expect(sureTakes(wins(1, 2), 6)).toEqual([]);
    expect(sureTakes(wins(1, 2), 0)).toEqual([]);
    expect(sureTakes(loses(1, 2, 3), 15)).toEqual([2]);
    expect([bestTake(wins(1, 2), 8), bestTake(wins(1, 2), 6)]).toEqual([2, null]);
  });

  test("answers with the best take: it ends the game, leaves a bad number, or takes the fewest", () => {
    const answer = (rule: Rule, left: number) => othersTurn(rule, left)[0]?.take;
    expect(answer(wins(1, 2, 3), 3)).toBe(3);
    expect(answer(wins(1, 2, 3), 7)).toBe(3);
    expect(answer(wins(1, 2, 3), 8)).toBe(1);
    expect(answer(loses(1, 2), 2)).toBe(1);
    // The last one it has to take, where nothing else is left.
    expect(answer(loses(1, 2), 1)).toBe(1);
    // It leaves the child a bad number wherever one can be left, whatever the rule.
    for (const rule of [wins(1, 3, 4), loses(1, 2, 3), wins(1, 2, 6)]) {
      for (const n of upTo(maxHeap).filter((left) => !isBad(rule, left))) {
        const [ply] = othersTurn(rule, n);
        const end = ply?.left === 0;
        expect(end ? rule.last === "wins" : isBad(rule, ply?.left ?? 0), `${n}`).toBe(true);
      }
    }
  });

  test("plays a round, a supposition with the reply that keeps the win, and the winning line", () => {
    const three = wins(1, 2, 3);
    expect(round(three, 10, 3)).toEqual([
      { who: "child", take: 3, left: 7 },
      { who: "other", take: 3, left: 4 },
    ]);
    expect(supposed(three, 10, 3)).toEqual(round(three, 10, 3));
    expect(supposed(three, 10, 2)).toEqual([
      { who: "child", take: 2, left: 8 },
      { who: "other", take: 1, left: 7 },
      { who: "child", take: 3, left: 4 },
    ]);
    expect(round(three, 2, 2)).toEqual([{ who: "child", take: 2, left: 0 }]);
    expect(supposed(three, 2, 2)).toEqual(round(three, 2, 2));
    const line = winning(wins(1, 2), { left: 8, turn: "child" });
    expect(line?.map(({ take }) => take)).toEqual([2, 1, 2, 1, 2]);
    expect(line?.at(-1)).toEqual({ who: "child", take: 2, left: 0 });
    expect(winning(wins(1, 2), { left: 6, turn: "other" })?.[0]?.who).toBe("other");
    expect(winning(wins(1, 2), { left: 6, turn: "child" })).toBeNull();
  });

  test("proves every first move of the lesson's tasks", () => {
    const first = (scene: object, goal = true) => {
      const proof = prove(games, { ...scene, moves: ["take"], goal: { first: goal } }, "0");
      return (proofJson(proof) as { readonly key?: unknown }).key;
    };
    expect(first({ heap: 4, take: [1, 2] })).toBe(1);
    expect(first({ heap: 10, take: [1, 2, 3] })).toBe(2);
    expect(first({ heap: 22, take: [1, 2, 3, 4] })).toBe(2);
    expect(first({ heap: 15, take: [1, 2, 3], last: "loses" })).toBe(2);
    expect(first({ heap: 14, take: [1, 2], last: "loses" })).toBe(1);
    expect(first({ heap: 18, take: [1, 2, 6] })).toBe(1);
    expect(first({ heap: 12, take: [1, 3, 4] })).toBe(3);
    expect(first({ heap: 19, take: [1, 3, 4] })).toBe(3);
    expect(first({ strip: { cells: 12, at: 2 }, take: [1, 2, 3] })).toBe(2);
  });
});

describe("the scene", () => {
  test("reads the board, the rule in order, who starts, what is played and the goal", () => {
    expect(read({ ...key, take: [2, 1] })).toEqual({
      board: { of: "heap", count: 8, table: 8 },
      thing: { picture: "rock" },
      rule: { take: [1, 2], last: "wins" },
      starts: "child",
      plays: new Set(["take", "mark"]),
      goal: { asks: "win" },
    });
    expect(read(strip)).toMatchObject({
      board: { of: "strip", cells: 12, at: 2 },
      thing: { picture: "frog" },
      goal: null,
    });
    expect(
      read({ ...plain, last: "loses", starts: "other", thing: { bead: "red" } }),
    ).toMatchObject({
      board: { table: null },
      thing: { bead: "red" },
      rule: { last: "loses" },
      starts: "other",
    });
    expect(read({ ...key, goal: { bad: { to: 7 } } }).goal).toEqual({
      asks: "bad",
      of: upTo(7),
      bad: [3, 6],
    });
    expect(read({ ...key, goal: { give: { among: [7, 6, 4] } } }).goal).toEqual({
      asks: "give",
      of: [4, 6, 7],
      bad: [6],
    });
  });

  test("keeps the log room for the rounds of a game, eight at most", () => {
    expect(rounds(read(plain))).toBe(4);
    expect(rounds(read({ ...plain, starts: "other" }))).toBe(5);
    expect(rounds(read({ ...plain, heap: 36 }))).toBe(8);
  });

  test("names every error by its path", () => {
    const refused: readonly (readonly [unknown, readonly string[]])[] = [
      ["a heap", [""]],
      [{ take: [1] }, [""]],
      [{ heap: 1, take: [1] }, ["/heap"]],
      [{ heap: 8 }, [""]],
      [{ ...plain, color: "red" }, ["/color"]],
      [{ ...plain, starts: "me" }, ["/starts"]],
      [{ ...plain, thing: "rock" }, ["/thing"]],
      [{ ...plain, thing: { card: 3 } }, ["/thing"]],
      [{ ...plain, thing: { picture: "stone" } }, ["/thing/picture"]],
      [{ ...plain, moves: ["take", "take"] }, ["/moves/1"]],
      [{ ...plain, moves: ["play"] }, ["/moves/0"]],
      [{ ...plain, moves: "take" }, ["/moves"]],
      [{ ...key, table: 40 }, ["/table"]],
      [{ ...key, goal: {} }, ["/goal"]],
      [{ ...key, goal: true }, ["/goal"]],
      [{ ...key, goal: { win: false } }, ["/goal/win"]],
      [{ ...key, goal: { first: false } }, ["/goal/first"]],
      [{ ...key, goal: { bad: true } }, ["/goal/bad"]],
      [{ ...key, goal: { bad: { to: 9 } } }, ["/goal/bad/to"]],
      [{ ...key, goal: { give: { among: [3, 3] } } }, ["/goal/give/among/1"]],
      [{ ...key, goal: { give: { among: [3, "6"] } } }, ["/goal/give/among/1"]],
      [{ ...key, goal: { give: {} } }, ["/goal/give"]],
      [{ ...key, starts: "other", goal: { first: true } }, ["/goal/first"]],
      [{ ...strip, strip: 12 }, ["/strip"]],
      [{ ...strip, strip: { cells: 13 } }, ["/strip/cells"]],
      [{ ...strip, goal: { bad: { to: 9 } } }, ["/goal/bad"]],
      [{ ...strip, goal: { give: { among: [3, 4] } } }, ["/goal/give"]],
    ];
    for (const [input, paths] of refused) {
      const found = errorsOf(input).map(({ path }) => path);
      expect(found, JSON.stringify(input)).toEqual(paths);
    }
  });
});

describe("the state", () => {
  test("holds only what the scene plays", () => {
    expect(games.start(read(plain))).toEqual({});
    expect(games.start(read({ ...key, moves: ["mark"], goal: { bad: { to: 8 } } }))).toEqual({
      bad: [],
    });
    expect(games.start(read(strip))).toEqual({ at: 2, turn: "child", bad: [] });
  });

  test("from outside, what no game reaches is the start and what no tap marks is no mark", () => {
    const scene = read(key);
    const start = { left: 8, turn: "child" };
    for (const state of [{}, { left: 9, turn: "child" }, { left: 3 }, { left: 1.5 }, null, 3]) {
      expect(positionOf(scene, state as State)).toEqual(start);
    }
    expect(positionOf(scene, { left: 3, turn: "other" })).toEqual({ left: 3, turn: "other" });
    expect(badOf(scene, { bad: [6, 3] })).toEqual([3, 6]);
    for (const bad of [[3, 9], [0], "3", [3, 3]]) {
      expect(badOf(scene, { bad } as unknown as State)).toEqual([]);
    }
  });

  test("the moves toward bad numbers are one chain, and any other scene lists every move", () => {
    const scene = read({ ...key, goal: { bad: { to: 8 } } });
    const start = games.start(scene);
    expect(games.moves(scene, start)).toEqual([{ mark: 3 }]);
    const wrong = play(scene, start, { mark: 4 }, { mark: 6 });
    expect(nextMark(scene, wrong)).toBe(4);
    expect(games.moves(scene, play(scene, start, { mark: 3 }, { mark: 6 }))).toEqual([]);
    // A mark past the bound that is not bad is wrong; a bad one there is no fault.
    const short = read({ ...key, goal: { bad: { to: 5 } } });
    const past = play(short, games.start(short), { mark: 3 }, { mark: 7 });
    expect(nextMark(short, past)).toBe(7);
    expect(games.meets(short, play(short, past, { mark: 7 }, { mark: 6 }))).toBe(true);
    // Of the heaps to give one alone is marked, whatever number of the table the others are.
    const give = read({ ...key, goal: { give: { among: [5, 6, 7] } } });
    const two = play(give, games.start(give), { mark: 3 }, { mark: 6 });
    expect([games.meets(give, two), nextMark(give, two)]).toEqual([false, 3]);
    expect(games.meets(give, play(give, two, { mark: 3 }))).toBe(true);
    const free = read({ ...plain, table: 3, moves: ["take", "mark"] });
    expect(games.moves(free, games.start(free))).toHaveLength(5);
    expect(games.moves(read(plain), {})).toEqual([]);
    const other = read({ ...key, starts: "other" });
    expect(games.moves(other, games.start(other))).toEqual([{ answer: 1 }]);
    const over = { left: 0, turn: "child", bad: [] } as const;
    expect(games.moves(read(key), over)).toEqual([]);
    expect(games.moves(read(key), { ...over, left: 1 })).toEqual([{ take: 1 }]);
    expect(games.meets(free, games.start(free))).toBe(false);
  });

  test("the next move is the best, the opponent's own, or none", () => {
    const scene = read(key);
    expect(nextMove(scene, { left: 8, turn: "child" })).toEqual({ take: 2 });
    expect(nextMove(scene, { left: 6, turn: "child" })).toBeUndefined();
    expect(nextMove(scene, { left: 6, turn: "other" })).toEqual({ answer: 1 });
    expect(nextMove(scene, { left: 0, turn: "child" })).toBeUndefined();
    expect(nextMark(scene, games.start(scene))).toBeUndefined();
  });

  test("a move's takes, for the log; none for a mark", () => {
    const scene = read({ ...key, moves: ["take", "mark", "suppose"] });
    const from = { left: 8, turn: "child" } as const;
    expect(pliesOf(scene, from, { take: 1 })).toHaveLength(2);
    expect(pliesOf(scene, from, { suppose: 2 })).toHaveLength(3);
    expect(pliesOf(scene, { ...from, turn: "other" }, { answer: 1 })).toHaveLength(1);
    expect(pliesOf(scene, from, { mark: 3 })).toEqual([]);
  });

  test("a move that is none is refused", () => {
    const scene = read(key);
    const start = games.start(scene);
    const none = [
      null,
      3,
      [],
      { take: 1.5 },
      { take: "1" },
      { mark: "3" },
      { go: 1 },
      { answer: 0 },
    ];
    for (const move of none) expect(refusal(scene, start, move)).toBe("not-a-move");
    expect(refusal(read(plain), {}, { answer: 1 })).toBe("op-not-in-scene");
  });

  test("the largest scenes stay well within the limits of states and of work", () => {
    const large = { heap: maxHeap, take: [1, 2, 3, 4], table: maxHeap, moves: ["take", "mark"] };
    for (const goal of [{ win: true }, { bad: { to: maxHeap } }, { first: true }]) {
      const graph = stateGraph(games, { ...large, goal }, "0");
      expect(graph.ok && graph.graph.nodes.length).toBeLessThan(limit / 20);
      expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 20);
    }
  });
});

describe("two heaps", () => {
  const two = { heaps: [3, 5], take: "any", moves: ["take", "suppose"] };
  const any: Rule = { take: "any", last: "wins" };

  test("are bad for whoever finds them equal, by any number; by a rule of numbers, by its bad ones", () => {
    for (const a of upTo(8)) {
      for (const b of upTo(8)) expect(isBad(any, [a, b]), `${a} ${b}`).toBe(a === b);
    }
    expect(isBad(any, [0, 4])).toBe(false);
    // The last one loses: equal heaps of two and more are bad still, and one thing alone is.
    const last: Rule = { take: "any", last: "loses" };
    expect([isBad(last, [1, 1]), isBad(last, [0, 1]), isBad(last, [2, 2])]).toEqual([
      ...[false, true, true],
    ]);
    // One or two at a time: a pair is bad where both leave the same over threes.
    for (const a of upTo(7)) {
      for (const b of upTo(7)) {
        expect(isBad(wins(1, 2), [a, b]), `${a} ${b}`).toBe(a % 3 === b % 3);
      }
    }
  });

  test("are answered by making them equal, from the heap that has more", () => {
    expect(sureTakes(any, [3, 5])).toEqual([{ heap: 2, count: 2 }]);
    expect(round(any, [3, 5], { heap: 1, count: 1 })).toEqual([
      { who: "child", take: { heap: 1, count: 1 }, left: [2, 5] },
      { who: "other", take: { heap: 2, count: 3 }, left: [2, 2] },
    ]);
    // The last heap goes whole, and of heaps that are equal the fewest from the first.
    expect(othersTurn(any, [0, 4])).toEqual([
      { who: "other", take: { heap: 2, count: 4 }, left: [0, 0] },
    ]);
    expect(othersTurn(any, [3, 3])[0]?.take).toEqual({ heap: 1, count: 1 });
  });

  test("ask the one first take, its key how many and its witness from which", () => {
    const proof = proofJson(prove(games, { ...two, goal: { first: true } }, "0"));
    expect(proof).toMatchObject({ key: 2, witness: { heap: 2, leaves: [3, 3] } });
    const scene = read({ ...two, goal: { first: true } });
    const start = games.start(scene);
    expect(start).toEqual({ left: [3, 5], turn: "child" });
    const right = play(scene, start, { take: { heap: 2, count: 2 } });
    expect([right, games.meets(scene, right)]).toEqual([{ left: [2, 3], turn: "child" }, true]);
    for (const move of games.moves(scene, start)) {
      const met = games.meets(scene, play(scene, start, move));
      expect(met, JSON.stringify(move)).toBe(
        JSON.stringify(move) === JSON.stringify({ take: { heap: 2, count: 2 } }),
      );
    }
    expect(errorsOf({ ...two, heaps: [4, 4], goal: { first: true } })).toHaveLength(1);
  });

  test("take a move with its heap and no other, and say what is wrong with it", () => {
    const scene = read(two);
    const start = games.start(scene);
    const why = (take: unknown, state = start) => refusal(scene, state, { take });
    for (const take of [
      2,
      null,
      { heap: 1 },
      { heap: 1, count: 1, more: 1 },
      { heap: 1, count: "1" },
    ]) {
      expect(why(take)).toBe("not-a-move");
    }
    expect(why({ heap: 3, count: 1 })).toBe("no-heap");
    expect(why({ heap: 1, count: 4 })).toBe("not-enough");
    expect(why({ heap: 1, count: 0 })).toBe("not-allowed");
    expect(why({ heap: 1, count: 1 }, { left: [1, 5], turn: "other" })).toBe("other-turn");
    expect(why({ heap: 1, count: 1 }, { left: [0, 0], turn: "other" })).toBe("over");
    const few = read({ ...two, take: [1, 2] });
    expect(refusal(few, games.start(few), { take: { heap: 2, count: 3 } })).toBe("not-allowed");
    // And one heap takes no heap's name.
    const one = read(key);
    expect(refusal(one, games.start(one), { take: { heap: 1, count: 1 } })).toBe("not-a-move");
  });

  test("read a state from outside, what no game reaches as the start", () => {
    const scene = read(two);
    for (const left of [5, [3], [3, 5, 1], [4, 5], [3, -1], [1.5, 2], "3,5"]) {
      const state = { left, turn: "child" } as unknown as State;
      expect(positionOf(scene, state)).toEqual({ left: [3, 5], turn: "child" });
    }
    expect(positionOf(scene, { left: [0, 5], turn: "other" }).left).toEqual([0, 5]);
  });

  test("name their parts by the heap, one button and both numbers left in the log", () => {
    const scene = read({ ...two, heaps: [1, 2] });
    const all = parts(scene).map(({ id }) => id);
    expect(all).toEqual([
      ...["turn", "left-1", "heap-1", "heap-1.thing-1"],
      ...["left-2", "heap-2", "heap-2.thing-1", "heap-2.thing-2", "take"],
      ...["log", "log.1", "log.1.child-took", "log.1.child-left-1", "log.1.child-left-2"],
      ...["log.1.other-took", "log.1.other-left-1", "log.1.other-left-2"],
      ...["log.2", "log.2.child-took", "log.2.child-left-1", "log.2.child-left-2"],
      ...["log.2.other-took", "log.2.other-left-1", "log.2.other-left-2"],
    ]);
    const hidden = parts(scene, ["left-2", "take", "log"]).map(({ id }) => id);
    expect(hidden).toEqual(all.filter((id) => !/^(left-2|take|log)/.test(id)));
    expect(parts(read({ heaps: [1, 2], take: "any" })).map(({ id }) => id)).not.toContain("left-1");
  });

  test("of the most things are laid and solved within the limits of the core and of the kind", () => {
    for (const starts of ["child", "other"]) {
      const large = { heaps: [maxOfTwo, maxOfTwo], take: "any", starts, moves: ["take"] };
      const graph = stateGraph(games, { ...large, goal: { win: true } }, "0");
      expect(graph.ok && graph.graph.nodes.length).toBeLessThan(limit / 20);
      expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 20);
    }
  });
});

describe("the parts", () => {
  const ids = (scene: Scene, hidden: string[] = [], state?: State) =>
    parts(scene, hidden, state).map(({ id }) => id);

  test("name the heap's things, the buttons, the table and the log, and follow whose turn it is", () => {
    const scene = read({ ...key, heap: 3, table: 2, goal: { win: true } });
    expect(ids(scene)).toEqual([
      "turn",
      "left",
      "heap",
      "thing-1",
      "thing-2",
      "thing-3",
      "take-1",
      "take-2",
      "table",
      "number-0",
      "number-1",
      "number-2",
      "log",
      "log.1",
      "log.1.child-took",
      "log.1.child-left",
      "log.1.other-took",
      "log.1.other-left",
      "log.2",
      "log.2.child-took",
      "log.2.child-left",
      "log.2.other-took",
      "log.2.other-left",
    ]);
    expect(ids(scene, [], { left: 3, turn: "other", bad: [] })).toContain("answer");
    expect(ids(scene, [], { left: 0, turn: "other", bad: [] })).toContain("take-1");
    expect(entryPart(2, "other", "left")).toBe("log.2.other-left");
  });

  test("name the strip's cells and its counter, and nothing of a game a scene does not play", () => {
    const scene = read({ ...strip, strip: { cells: 3 }, moves: ["mark"] });
    expect(ids(scene)).toEqual(["cell-1", "cell-2", "cell-3", "counter"]);
    expect([markPart(scene, 3), markPart(read(key), 3)]).toEqual(["cell-3", "number-3"]);
  });

  test("a step hides how many are left, the table and the log, each whole, and nothing else", () => {
    const all = ids(read(key));
    const shown = ids(read(key), ["left", "table", "log", "heap", "number-3"]);
    expect(shown).toEqual(all.filter((id) => !/^(left$|table|number|log)/.test(id)));
  });

  test("a step hides a button by its own part, and no other", () => {
    const all = ids(read(key));
    expect(ids(read(key), ["take-1"])).toEqual(all.filter((id) => id !== "take-1"));
    const other = read({ ...key, starts: "other" });
    const buttons = (hidden: string[]) =>
      ids(other, hidden).filter((id) => /^(take|answer)/.test(id));
    expect([buttons(["take-1", "take-2"]), buttons(["answer"])]).toEqual([["answer"], []]);
  });
});

describe("the schema", () => {
  test("is the file kinds/games/games.schema.json", async () => {
    const text = `${JSON.stringify(gamesSchema(), null, 2)}\n`;
    await expect(text).toMatchFileSnapshot("./games.schema.json");
  });

  test("names its version in its $id and keeps the conventions of the format's schemas", () => {
    expect(gamesSchema().$id).toBe(schemaId(version));
    expect(conventions(gamesSchema())).toEqual([]);
  });

  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(gamesSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  // A scene, whether the schema takes it, and whether the kind reads it: the kind refuses some that
  // the schema takes, for what a schema cannot say, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the heap of the key", key, true, true],
    ["a strip", strip, true, true],
    ["a heap to look at", plain, true, true],
    ["a supposition", { ...plain, moves: ["suppose"] }, true, true],
    ["bad cells", { ...strip, goal: { bad: true } }, true, true],
    ["a heap to give", { ...key, goal: { give: { among: [6, 7] } } }, true, true],
    ["two heaps", { heaps: [3, 5], take: "any" }, true, true],
    ["two heaps by numbers", { heaps: [1, 20], take: [1, 3] }, true, true],
    ["any number from one heap", { ...plain, take: "any" }, false, false],
    ["any number along a strip", { ...strip, take: "any" }, false, false],
    ["three heaps", { heaps: [3, 5, 2], take: "any" }, false, false],
    ["an empty heap", { heaps: [0, 5], take: "any" }, false, false],
    ["a table by two heaps", { heaps: [3, 5], take: "any", table: 5 }, false, false],
    ["marks by two heaps", { heaps: [3, 5], take: "any", moves: ["mark"] }, false, false],
    ["a heap by two", { ...plain, heaps: [3, 5] }, false, false],
    ["no board", { take: [1, 2] }, false, false],
    ["two boards", { ...plain, strip: { cells: 8 } }, false, false],
    ["a rule without 1", { ...plain, take: [2, 3] }, false, false],
    ["a number of the rule twice", { ...plain, take: [1, 1] }, false, false],
    ["a rule of five", { ...plain, take: [1, 2, 3, 4, 5] }, false, false],
    ["a name on the things", { ...plain, thing: { bead: "red", name: "red" } }, false, false],
    ["a card for a thing", { ...plain, thing: { card: 3 } }, false, false],
    ["a table by a strip", { ...strip, table: 8 }, false, false],
    ["marks with no table", { ...plain, moves: ["mark"] }, false, false],
    ["a heap of a strip to give", { ...strip, goal: { give: { among: [3, 4] } } }, false, false],
    ["two goals", { ...key, goal: { win: true, first: true } }, false, false],
    ["no goal named", { ...key, goal: {} }, false, false],
    ["a first move with no take", { ...plain, goal: { first: true } }, false, false],
    ["bad numbers with no mark", { ...plain, table: 8, goal: { bad: { to: 8 } } }, false, false],
    ["a supposition of the other", { ...plain, starts: "other", moves: ["suppose"] }, false, false],
    [
      "a first move of the other",
      { ...plain, starts: "other", moves: ["take"], goal: { first: true } },
      false,
      false,
    ],
    ["two first moves", { ...key, heap: 17, take: [1, 2, 5], goal: { first: true } }, true, false],
    ["a counter on the last cell", { ...strip, strip: { cells: 8, at: 8 } }, true, false],
    ["a bound past the table", { ...key, goal: { bad: { to: 9 } } }, true, false],
    ["no bad number up to it", { ...key, goal: { bad: { to: 2 } } }, true, false],
  ];

  test.each(samples)("%s: the schema %s, the kind %s", (_, scene, inSchema, inKind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(inSchema);
    expect(games.read(scene).ok).toBe(inKind);
  });

  test("takes the kind's moves, states and keys, and refuses others", () => {
    const two = { heaps: [3, 5], take: "any", moves: ["take"] };
    for (const input of [key, strip, plain, { ...key, starts: "other" }, two]) {
      const scene = read(input);
      expect(stateValid(games.start(scene))).toBe(true);
      for (const move of games.moves(scene, games.start(scene))) {
        expect(moveValid(move), JSON.stringify(move)).toBe(true);
        expect(stateValid(play(scene, games.start(scene), move))).toBe(true);
      }
    }
    expect(stateValid({ left: 37 })).toBe(false);
    for (const move of [
      { take: 0 },
      { answer: 2 },
      { take: 1, mark: 1 },
      { suppose: 10 },
      { take: [1, 2] },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    expect([keyValid(3), keyValid("unreachable"), keyValid([3, 6])]).toEqual([true, true, true]);
    expect([keyValid([]), keyValid([3, 3]), keyValid("three")]).toEqual([false, false, false]);
  });
});

test("the handles file opens with the shell's handles, as they are", () => {
  expect(Object.keys(handles)).toEqual(Object.keys(shell));
  expect(handles.handles.slice(0, shell.handles.length)).toEqual(shell.handles);
});

test("the handles bound a number as the kind's schema does", () => {
  const bounds = (name: string, arg: string): unknown => {
    const handle = handles.handles.find((h) => h.name === name);
    const props: Record<string, unknown> = handle?.inputSchema.properties ?? {};
    return props[arg];
  };
  expect(schema.properties.take.oneOf[0]?.items).toMatchObject({ minimum: 1, maximum: maxTake });
  const { minimum, maximum } = schema.properties.heaps.items;
  expect(maximum).toBe(maxOfTwo);
  for (const [name, arg] of [
    ["take", "count"],
    ["suppose", "take"],
  ] as const) {
    expect(bounds(name, arg)).toMatchObject({ minimum, maximum });
    expect(bounds(name, "heap")).toMatchObject({ minimum: 1, maximum: 2 });
  }
  for (const name of ["mark", "show_number"]) {
    expect(bounds(name, "number")).toMatchObject({ minimum: 1, maximum: maxHeap });
  }
});
