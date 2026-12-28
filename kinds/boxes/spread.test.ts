// Things shared out among boxes: every key against the best and the worst of every way to share few
// things out, the moves to the state each gives and why the rest are refused, a state from outside,
// what a scene may not say, and the kind's limits.
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { boxes, limit, workLimit } from "./index.ts";
import { type AnyMove, type AnyState, isSpread } from "./modes.ts";
import {
  fullestLaid,
  heldIn,
  maxBoxes,
  maxThings,
  mostLaid,
  type SpreadScene,
  spreadAnswer,
  spreadOf,
} from "./spread.ts";

const at = { version: 0, seed: "0" };
const words = { label: "One each" };
const opts = (...ids: number[]) => ids.map((id) => ({ id: String(id), label: String(id) }));

const read = (input: unknown): SpreadScene => {
  const r = boxes.read(input);
  if (!r.ok || !isSpread(r.scene)) throw new Error(JSON.stringify(r));
  return r.scene;
};
const errorsOf = (input: unknown) => {
  const r = boxes.read(input);
  return r.ok ? [] : r.errors;
};
const play = (scene: SpreadScene, state: AnyState, ...moves: AnyMove[]): AnyState =>
  moves.reduce((s, move) => {
    const played = boxes.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);
const refusal = (scene: SpreadScene, state: unknown, move: unknown) => {
  const played = boxes.play(scene, state as AnyState, move as AnyMove, at);
  return played.ok ? null : played.reason;
};

const spread = (things: number | null, count: number | string[], more: object = {}) => ({
  spread: { ...(things === null ? {} : { things }), boxes: count },
  ...more,
});
const taps = { round: words, put: words, moves: ["round", "put"] };
const key = spread(22, 6, { ...taps, goal: { fullest: "least" } });

/** The fullest box of every way to put so many things into so many boxes. */
function* fullestOf(things: number, count: number, most = 0): Generator<number> {
  if (count === 1) yield Math.max(most, things);
  else for (let n = 0; n <= things; n++) yield* fullestOf(things - n, count - 1, Math.max(most, n));
}

describe("the keys", () => {
  test("are what every way to share the things out holds, by trying each", () => {
    for (let count = 2; count <= 4; count++) {
      for (let things = 2; things <= 12; things++) {
        const least = Math.min(...fullestOf(things, count));
        const scene = read(spread(things, count, { goal: { fullest: "least" } }));
        expect(spreadAnswer(scene)?.key, `${things} in ${count}`).toBe(least);
        if (things < count) continue;
        const rounds = read(spread(things, count, { goal: { rounds: true } }));
        expect(spreadAnswer(rounds)?.key).toBe(Math.floor(things / count));
      }
      for (let holds = 2; holds <= 4; holds++) {
        let fewest = 1;
        while (Math.min(...fullestOf(fewest, count)) < holds) fewest++;
        const scene = read(spread(null, count, { goal: { enough: holds } }));
        expect(spreadAnswer(scene)?.key, `${holds} in one of ${count}`).toBe(fewest);
      }
    }
  });

  test("are proved with the sharing that shows them", () => {
    expect(proofJson(prove(boxes, key, "0"))).toEqual({
      key: 4,
      asks: "value",
      witness: { rounds: 3, more: 4 },
    });
    expect(proofJson(prove(boxes, spread(22, 6), "0"))).toEqual({ undecided: "no-goal" });
    expect(boxes.asks?.(read(spread(22, 6)))).toEqual({ key: "fewest" });
    expect(boxes.meets(read(spread(22, 6)), {})).toBe(false);
  });
});

describe("the moves", () => {
  const scene = read(key);
  const start = boxes.start(scene);

  test("lay a round and one more, whichever came first, and stop with the hand", () => {
    const four = play(scene, start, { round: 3 }, { put: 4 });
    expect(four).toEqual({ rounds: 3, more: 4 });
    expect(boxes.meets(scene, four)).toBe(true);
    expect(play(scene, start, { put: 1 }, { round: 1 }, { put: 5 })).toEqual({
      rounds: 2,
      more: 0,
    });
    expect(heldIn(scene, { rounds: 3, more: 4 })).toEqual([4, 4, 4, 4, 3, 3]);
    expect(refusal(scene, { rounds: 3, more: 0 }, { round: 1 })).toBe("not-enough");
    expect(refusal(scene, four, { round: 1 })).toBe("none-left");
    expect(refusal(scene, four, { put: 1 })).toBe("none-left");
  });

  test("without things given, lay as many as put the number into every box, or the kind's most", () => {
    const enough = read(spread(null, 6, { ...taps, goal: { enough: 5 } }));
    expect([mostLaid(enough), fullestLaid(enough)]).toEqual([30, 5]);
    expect(boxes.meets(enough, play(enough, boxes.start(enough), { round: 4 }, { put: 1 }))).toBe(
      true,
    );
    expect(mostLaid(read(spread(null, 7, taps)))).toBe(maxThings);
    // Past the most a scene has, no more are laid.
    expect(mostLaid(read(spread(null, 12, { ...taps, goal: { enough: 5 } })))).toBe(60);
  });

  test("lay what a number supposes: its rounds, or every thing with what it lacks named", () => {
    const fork = read(spread(42, 7, { moves: ["suppose"], goal: { fullest: "least" } }));
    const start = boxes.start(fork);
    expect(start).toEqual({ rounds: 0, more: 0, supposed: null });
    const six = play(fork, start, { suppose: { fullest: 6 } });
    expect(six).toEqual({ rounds: 6, more: 0, supposed: 6 });
    expect(boxes.meets(fork, six)).toBe(true);
    const seven = play(fork, start, { suppose: { fullest: 7 } });
    expect(seven).toEqual({ rounds: 6, more: 0, supposed: 7 });
    expect(boxes.meets(fork, seven)).toBe(false);
    expect(refusal(fork, start, { suppose: { fullest: 8 } })).toBe("too-many");
    for (const wrong of [{ emptiest: 6 }, { fullest: 0 }, { fullest: 6, emptiest: 6 }, 6]) {
      expect(refusal(fork, start, { suppose: wrong })).toBe("not-a-move");
    }
    // The next thing laid lets the number go.
    const both = read(spread(42, 7, { put: words, moves: ["suppose", "put"] }));
    expect(play(both, boxes.start(both), { suppose: { fullest: 3 } }, { put: 1 })).toEqual({
      rounds: 3,
      more: 1,
      supposed: null,
    });
  });

  test("choose an option, move the choice and let it go, the answer by its number", () => {
    const riddle = read(
      spread(50, 12, { options: opts(4, 5), moves: ["choose"], goal: { fullest: "least" } }),
    );
    expect(boxes.start(riddle)).toEqual({ chosen: null });
    const five = play(riddle, { chosen: null }, { choose: "4" }, { choose: "5" });
    expect(five).toEqual({ chosen: "5" });
    expect(boxes.meets(riddle, five)).toBe(true);
    expect(boxes.meets(riddle, { chosen: "4" })).toBe(false);
    expect(play(riddle, five, { choose: "5" })).toEqual({ chosen: null });
    expect(refusal(riddle, five, { choose: "7" })).toBe("no-option");
    expect(refusal(riddle, five, { choose: 5 })).toBe("not-a-move");
  });

  test("refuse what the scene does not play and what is no move", () => {
    for (const move of [
      { choose: "4" },
      { suppose: { fullest: 4 } },
      { out: "red" },
      { give: { box: 1, count: 1 } },
    ]) {
      expect(refusal(scene, start, move), JSON.stringify(move)).toBe("op-not-in-scene");
    }
    for (const move of [
      null,
      1,
      {},
      { fly: 1 },
      { round: 0 },
      { put: 1.5 },
      { round: 1, put: 1 },
    ]) {
      expect(refusal(scene, start, move), JSON.stringify(move)).toBe("not-a-move");
    }
    expect(refusal(read(spread(22, 6)), {}, { round: 1 })).toBe("op-not-in-scene");
    expect(refusal(read(spread(22, 6)), {}, { put: 1 })).toBe("op-not-in-scene");
  });

  test("are listed while the hand has things for them, then the options", () => {
    const all = read({ ...key, options: opts(3, 4), moves: ["round", "put", "choose"] });
    const choices = [{ choose: "3" }, { choose: "4" }];
    expect(boxes.moves(all, { rounds: 0, more: 0 })).toEqual([
      { round: 1 },
      { put: 1 },
      ...choices,
    ]);
    expect(boxes.moves(all, { rounds: 3, more: 0 })).toEqual([{ put: 1 }, ...choices]);
    expect(boxes.moves(all, { rounds: 3, more: 4 })).toEqual(choices);
  });
});

test("a state from outside that no moves reach counts as nothing laid", () => {
  const scene = read(key);
  const none = { rounds: 0, more: 0, supposed: null, chosen: null };
  for (const state of [
    null,
    { rounds: 4, more: 0 },
    { rounds: 3, more: 5 },
    { rounds: 1, more: 6 },
    { rounds: -1, more: 0 },
    { rounds: "1", more: 0 },
  ]) {
    expect(spreadOf(scene, state as never), JSON.stringify(state)).toEqual(none);
  }
  expect(spreadOf(scene, { rounds: 1, more: 2, supposed: 9, chosen: "4" })).toEqual({
    ...none,
    rounds: 1,
    more: 2,
  });
});

describe("a scene", () => {
  test("names its boxes or counts them", () => {
    expect(read(spread(9, ["Пн", "Вт"]))).toMatchObject({ boxes: 2, names: ["Пн", "Вт"] });
    expect(read(spread(9, 3))).toMatchObject({ things: 9, boxes: 3, names: null, goal: null });
    expect(read(spread(null, 3)).things).toBeNull();
  });

  test("is refused with a path for each error", () => {
    const count = `a whole number of boxes from 2 to ${maxBoxes}, or their names`;
    const cases: readonly (readonly [object, readonly (readonly [string, string])[]])[] = [
      [{ spread: 7 }, [["/spread", "an object"]]],
      [{ spread: {} }, [["/spread", 'the member "boxes" is missing']]],
      [spread(9, 13), [["/spread/boxes", count]]],
      [spread(9, 2.5), [["/spread/boxes", count]]],
      [spread(61, 2), [["/spread/things", "a whole number from 2 to 60"]]],
      [spread(9, ["", "Tue"]), [["/spread/boxes/0", "a name of 1 to 6 characters"]]],
      [spread(9, 3, { goal: {} }), [["/goal", "one goal, fullest or rounds or enough"]]],
      [
        spread(9, 3, { goal: { rounds: true, enough: 2 } }),
        [["/goal", "one goal, fullest or rounds or enough"]],
      ],
      [spread(9, 3, { goal: { rounds: false } }), [["/goal/rounds", "true alone"]]],
      [spread(9, 3, { goal: { fullest: "most" } }), [["/goal/fullest", '"least" alone']]],
      [spread(9, 3, { goal: { enough: 1 } }), [["/goal/enough", "a whole number from 2 to 60"]]],
      [
        spread(null, 12, { goal: { enough: 6 } }),
        [["/goal/enough", "a number that 60 things make sure"]],
      ],
      [
        spread(10, 5, { goal: { enough: 4 } }),
        [["/goal/enough", "a number that 10 things make sure"]],
      ],
      [
        spread(5, 6, { goal: { rounds: true } }),
        [["/goal/rounds", "rounds only where the things give every box one"]],
      ],
      [
        spread(43, 7, { moves: ["suppose"], goal: { enough: 7 } }),
        [["/moves", "suppose never beside a goal of enough"]],
      ],
      [
        spread(null, 3, { goal: { fullest: "least" } }),
        [["/goal/fullest", "fullest only where the scene gives its things"]],
      ],
      [
        spread(null, 3, { moves: ["suppose"] }),
        [["/moves", "suppose only where the scene gives its things"]],
      ],
      [
        spread(9, 3, { moves: ["round"] }),
        [["/moves", "round only beside the button's words, round"]],
      ],
      [
        spread(9, 3, { put: words }),
        [["/put", "the button's words only where the scene plays put"]],
      ],
      [
        spread(9, 3, { moves: ["choose"] }),
        [["/moves", "choose only where the scene lays options"]],
      ],
      [spread(9, 3, { moves: ["out"] }), [["/moves/0", "one of round, put, suppose, choose"]]],
      [spread(9, 3, { bag: {} }), [["/bag", "no member of this name is allowed here"]]],
    ];
    for (const [scene, errors] of cases) {
      expect(errorsOf(scene), JSON.stringify(scene)).toEqual(
        errors.map(([path, message]) => ({ path, message })),
      );
    }
  });
});

test("the most things, boxes and options decide well within the kind's limits", () => {
  const most = spread(maxThings, maxBoxes, {
    ...taps,
    options: opts(1, 2, 3, 4, 5, 6),
    moves: ["round", "put", "choose"],
    goal: { fullest: "least" },
  });
  const graph = stateGraph(boxes, most, "0");
  if (!graph.ok) throw new Error("the largest scene of things shared out is not decided");
  expect(graph.graph.nodes.length).toBe(61 * 7);
  expect(graph.graph.nodes.length).toBeLessThan(limit / 10);
  expect(graph.graph.work).toBeLessThan(workLimit / 10);
});
