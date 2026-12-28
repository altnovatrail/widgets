// A total laid in heaps no two of which are alike: every key and the heaps shown against every way to
// lay few things so, the moves with the boxes kept from the emptiest to the fullest, a fork's
// numbers past the total, a state from outside, what a scene may not say, and the kind's limits.
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import {
  alikeIn,
  type HeapsScene,
  heapsKey,
  heapsLaid,
  heapsOf,
  maxHeaps,
  maxTotal,
  shownHeaps,
} from "./heaps.ts";
import { boxes, limit, workLimit } from "./index.ts";
import { type AnyMove, type AnyState, isHeaps } from "./modes.ts";

const at = { version: 0, seed: "0" };
const opts = (...ids: number[]) => ids.map((id) => ({ id: String(id), label: String(id) }));

const read = (input: unknown): HeapsScene => {
  const r = boxes.read(input);
  if (!r.ok || !isHeaps(r.scene)) throw new Error(JSON.stringify(r));
  return r.scene;
};
const errorsOf = (input: unknown) => {
  const r = boxes.read(input);
  return r.ok ? [] : r.errors;
};
const play = (scene: HeapsScene, state: AnyState, ...moves: AnyMove[]): AnyState =>
  moves.reduce((s, move) => {
    const played = boxes.play(scene, s, move, at);
    if (!played.ok) throw new Error(`${played.reason}: ${JSON.stringify(move)}`);
    return played.state;
  }, state);
const refusal = (scene: HeapsScene, state: unknown, move: unknown) => {
  const played = boxes.play(scene, state as AnyState, move as AnyMove, at);
  return played.ok ? null : played.reason;
};
const give = (box: number, count = 1): AnyMove => ({ give: { box, count } });
const take = (box: number, count = 1): AnyMove => ({ take: { box, count } });

const heaps = (total: number, count: number, more: object = {}, fives = false) => ({
  heaps: { total, boxes: count, ...(fives ? { fives } : {}) },
  ...more,
});
const taps = { moves: ["give", "take"] };
const least = { goal: { fullest: "least" } };

/** Every way to lay so many things in so many boxes, each fuller than the one before it. */
function* waysOf(total: number, count: number, from = 1): Generator<number[]> {
  if (count === 1) {
    if (total >= from) yield [total];
    return;
  }
  for (let n = from; n * count <= total; n++) {
    for (const rest of waysOf(total - n, count - 1, n + 1)) yield [n, ...rest];
  }
}

describe("the keys", () => {
  test("are the bounds over every way to lay the things, by trying each, the heaps shown among them", () => {
    let tried = 0;
    for (let count = 2; count <= 5; count++) {
      for (let total = (count * (count + 1)) / 2; total <= 26; total++) {
        const ways = [...waysOf(total, count)];
        const last = ways.map((way) => way.at(-1) as number);
        const first = ways.map((way) => way[0] as number);
        for (const [goal, key] of [
          [{ fullest: "least" }, Math.min(...last)],
          [{ fullest: "most" }, Math.max(...last)],
          [{ emptiest: "most" }, Math.max(...first)],
        ] as const) {
          const scene = read(heaps(total, count, { ...taps, goal }));
          const name = `${JSON.stringify(goal)} ${total} in ${count}`;
          expect(heapsKey(scene), name).toBe(key);
          const shown = shownHeaps(scene, Array(count).fill(0));
          expect(ways, name).toContainEqual(shown);
          // Of all the ways, those with the key at the box asked of show it, and no other.
          for (const way of ways) {
            const box = goal.emptiest === undefined ? way.at(-1) : way[0];
            expect(boxes.meets(scene, { heaps: way }), `${name}: ${way}`).toBe(box === key);
            tried++;
          }
        }
      }
    }
    expect(tried).toBeGreaterThan(1_000);
  });

  test("of a row are its sum, and of the boxes in use the most that different numbers fill", () => {
    expect(heapsKey(read(heaps(31, 5, { goal: { under: 7 } })))).toBe(25);
    expect(heapsKey(read(heaps(31, 5, { goal: { under: 8 } })))).toBe(30);
    expect(heapsKey(read(heaps(31, 5, { goal: { over: 4 } })))).toBe(30);
    for (const total of [3, 5, 6, 20, 50, 54]) {
      let most = 1;
      while ([...waysOf(total, most + 1)].length > 0) most++;
      const scene = read(heaps(total, 10, { ...taps, goal: { used: "most" } }));
      expect(heapsKey(scene), String(total)).toBe(most);
      const shown = shownHeaps(scene, Array(10).fill(0)) as number[];
      expect(shown.filter((n) => n > 0)).toHaveLength(most);
      expect(boxes.meets(scene, { heaps: shown })).toBe(true);
    }
  });

  test("are proved with the heaps that show them and the row past them", () => {
    expect(proofJson(prove(boxes, heaps(31, 5, { ...taps, ...least }), "0"))).toEqual({
      key: 9,
      asks: "value",
      witness: { heaps: [1, 6, 7, 8, 9], past: [4, 5, 6, 7, 8], makes: 30 },
    });
    // The fullest box can hold no less than one more than each before it: no row says more.
    const tight = proofJson(prove(boxes, heaps(6, 3, { ...taps, ...least }), "0"));
    expect(tight).toEqual({ key: 3, asks: "value", witness: { heaps: [1, 2, 3] } });
    const bare = read(heaps(31, 5));
    expect(boxes.asks?.(bare)).toEqual({ key: "fewest" });
    expect([boxes.meets(bare, {}), heapsKey(bare), shownHeaps(bare, [])]).toEqual([
      false,
      null,
      null,
    ]);
  });

  test("lead there from the things laid, or say that they do not", () => {
    const scene = read(heaps(31, 5, { ...taps, ...least }));
    expect(shownHeaps(scene, [4, 5, 6, 7, 8])).toEqual([4, 5, 6, 7, 9]);
    expect(shownHeaps(scene, [2, 2, 2, 2, 2])).toEqual([2, 5, 7, 8, 9]);
    expect(shownHeaps(scene, [0, 0, 0, 0, 10])).toBeNull();
    // Five in every box leads to 5, 6, 7, 8 and 9, which make 35.
    expect(shownHeaps(scene, [5, 5, 5, 5, 5])).toBeNull();
  });
});

describe("the moves", () => {
  const scene = read(heaps(31, 5, { ...taps, ...least }, true));
  const start = boxes.start(scene);

  test("put one or five into a box and take them out, never past the next box or below the one before", () => {
    const five = play(scene, start, give(5, 5), give(5), give(4, 5));
    expect(five).toEqual({ heaps: [0, 0, 0, 5, 6] });
    expect(play(scene, five, take(5), take(4, 5))).toEqual({ heaps: [0, 0, 0, 0, 5] });
    expect(refusal(scene, five, give(4, 5))).toBe("order");
    expect(refusal(scene, five, take(5, 5))).toBe("order");
    expect(refusal(scene, five, take(3))).toBe("empty");
    expect(refusal(scene, { heaps: [4, 5, 6, 7, 9] }, give(5))).toBe("none-left");
    expect(refusal(scene, five, give(6))).toBe("no-box");
  });

  test("lay a fork's row from either end, past the total too, and no row a box cannot hold", () => {
    const fork = read(heaps(26, 4, { moves: ["suppose"], goal: { emptiest: "most" } }));
    const none = boxes.start(fork);
    const row = (at: object) => play(fork, none, { suppose: at } as AnyMove);
    expect(row({ emptiest: 5 })).toEqual({ heaps: [5, 6, 7, 8] });
    expect(boxes.meets(fork, row({ emptiest: 5 }))).toBe(true);
    expect(row({ emptiest: 6 })).toEqual({ heaps: [6, 7, 8, 9] });
    expect(boxes.meets(fork, row({ emptiest: 6 }))).toBe(false);
    expect(row({ fullest: 7 })).toEqual({ heaps: [4, 5, 6, 7] });
    expect(refusal(fork, none, { suppose: { fullest: 3 } })).toBe("too-few");
    expect(refusal(fork, none, { suppose: { emptiest: 24 } })).toBe("too-many");
    for (const wrong of [{ middle: 3 }, {}, { emptiest: 5, fullest: 8 }, 5]) {
      expect(refusal(fork, none, { suppose: wrong })).toBe("not-a-move");
    }
  });

  test("refuse what the scene does not play and what is no move", () => {
    const ones = read(heaps(9, 2, { moves: ["give"] }));
    expect(refusal(ones, {}, give(2, 5))).toBe("op-not-in-scene");
    expect(refusal(ones, {}, take(2))).toBe("op-not-in-scene");
    expect(refusal(ones, {}, { suppose: { fullest: 5 } })).toBe("op-not-in-scene");
    expect(refusal(ones, {}, { choose: "5" })).toBe("op-not-in-scene");
    expect(refusal(ones, {}, { put: 1 })).toBe("op-not-in-scene");
    for (const move of [
      give(2, 2),
      { give: { box: 2 } },
      { give: { box: "2", count: 1 } },
      { give: 2 },
      { fly: 1 },
      { give: { box: 1, count: 1 }, take: { box: 1, count: 1 } },
      [],
    ]) {
      expect(refusal(ones, {}, move), JSON.stringify(move)).toBe("not-a-move");
    }
  });

  test("list the one thing that leads to the heaps shown, then the options", () => {
    const all = read(
      heaps(31, 5, { ...least, options: opts(8, 9), moves: ["give", "take", "choose"] }),
    );
    const choices = [{ choose: "8" }, { choose: "9" }];
    expect(boxes.moves(all, boxes.start(all))).toEqual([give(5), ...choices]);
    expect(boxes.moves(all, { heaps: [4, 5, 6, 7, 9], chosen: null })).toEqual(choices);
    expect(boxes.moves(all, { heaps: [0, 0, 0, 0, 12], chosen: null })).toEqual(choices);
    expect(boxes.meets(all, { heaps: [4, 5, 6, 7, 9], chosen: "8" })).toBe(false);
    expect(boxes.meets(all, play(all, boxes.start(all), { choose: "9" }))).toBe(true);
  });
});

test("heaps alike are named with each neighbour, the empty ones apart", () => {
  expect(alikeIn([0, 0, 2, 2, 3])).toEqual([false, false, true, true, false]);
  expect(heapsLaid([1, 6, 7])).toBe(14);
});

test("a state from outside that no moves reach counts as none laid", () => {
  const scene = read(heaps(31, 5, { ...taps, ...least }));
  const none = [0, 0, 0, 0, 0];
  for (const state of [
    null,
    { heaps: [1, 2, 3, 4] },
    { heaps: [2, 1, 3, 4, 5] },
    { heaps: [1, 2, 3, 4, 40] },
    { heaps: [6, 7, 8, 9, 10] },
    { heaps: [1, 2, 3, 4, 5.5] },
  ]) {
    expect(heapsOf(scene, state as never), JSON.stringify(state)).toEqual(none);
  }
  const look = read(heaps(31, 5));
  expect(boxes.start(look)).toEqual({});
  expect(heapsOf(look, { heaps: [1, 2, 3, 4, 5] })).toEqual(none);
});

describe("a scene", () => {
  test("is refused with a path for each error", () => {
    const goals = "one goal, fullest or emptiest or used or under or over";
    const cases: readonly (readonly [object, readonly (readonly [string, string])[]])[] = [
      [{ heaps: 7 }, [["/heaps", "an object"]]],
      [heaps(61, 3), [["/heaps/total", "a whole number from 1 to 60"]]],
      [heaps(20, 11), [["/heaps/boxes", "a whole number from 2 to 10"]]],
      [{ heaps: { total: 9, boxes: 3, fives: 1 } }, [["/heaps/fives", "true or false"]]],
      [heaps(9, 3, { goal: {} }), [["/goal", goals]]],
      [heaps(9, 3, { goal: { fullest: "least", emptiest: "most" } }), [["/goal", goals]]],
      [heaps(9, 3, { goal: { fullest: "best" } }), [["/goal/fullest", "least or most"]]],
      [heaps(9, 3, { goal: { emptiest: "least" } }), [["/goal/emptiest", "most"]]],
      [heaps(5, 3, least), [["/goal/fullest", "a total that different numbers in every box make"]]],
      [
        heaps(6, 3, { goal: { used: "most" } }),
        [["/goal/used", "used only where the things do not fill every box"]],
      ],
      [
        heaps(9, 3, { goal: { under: 2 } }),
        [["/goal/under", "a number from the count of boxes to the total"]],
      ],
      [
        heaps(9, 3, { goal: { over: 8 } }),
        [["/goal/over", "a row whose fullest box the total holds"]],
      ],
      [
        heaps(9, 3, { moves: ["give"], goal: { under: 9 } }),
        [["/goal", "a row that the total makes, where give alone lays it"]],
      ],
      [
        heaps(9, 3, { moves: ["give"], goal: { over: 3 } }),
        [["/goal", "a row that the total makes, where give alone lays it"]],
      ],
      [heaps(9, 3, { goal: { over: 0 } }), [["/goal/over", "a whole number from 1 to 60"]]],
      [heaps(9, 3, { moves: ["take"] }), [["/moves", "take only beside give"]]],
      [
        heaps(9, 3, { moves: ["choose"] }),
        [["/moves", "choose only where the scene lays options"]],
      ],
      [heaps(9, 3, { moves: ["round"] }), [["/moves/0", "one of give, take, suppose, choose"]]],
      [heaps(9, 3, { draw: {} }), [["/draw", "no member of this name is allowed here"]]],
    ];
    for (const [scene, errors] of cases) {
      expect(errorsOf(scene), JSON.stringify(scene)).toEqual(
        errors.map(([path, message]) => ({ path, message })),
      );
    }
  });
});

test("the most things, boxes and options decide well within the kind's limits", () => {
  const most = heaps(maxTotal, maxHeaps, {
    ...least,
    options: opts(1, 2, 3, 4, 5, 6),
    moves: ["give", "take", "choose"],
  });
  const graph = stateGraph(boxes, most, "0");
  if (!graph.ok) throw new Error("the largest scene of heaps is not decided");
  expect(graph.graph.nodes.length).toBe(61 * 7);
  expect(graph.graph.nodes.length).toBeLessThan(limit / 10);
  expect(graph.graph.work).toBeLessThan(workLimit / 10);
});
