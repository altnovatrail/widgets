// The mode of a ratio of bars: what its reading refuses and why, each on a scene of the tests' own;
// the key against a count of things that never cuts a part; the cuts, their refusals and what a
// state from outside reads as; the graph's count of states and its work; and the parts with what a
// step hides of them.
import { describe, expect, test } from "vitest";
import { prove, stateGraph } from "../../cores/search.ts";
import { bars, limit, workLimit } from "./index.ts";
import { type AnyMove, type AnyState, isRatio } from "./modes.ts";
import { offered, parts } from "./parts.ts";
import { isEven, maxCells, type RatioScene, type RatioState, splitIn, splitsOf } from "./ratio.ts";

type Json = Record<string, unknown>;

const red = { id: "red", label: "Red", color: "red" };
const blue = { id: "blue", label: "Blue", color: "blue" };
const key: Json = {
  ratio: { kinds: [red, blue], before: [2, 3], after: [5, 6], stays: "blue", change: 8 },
  operations: { split: {} },
  goal: { amount: { of: "part" } },
};
const pills = (...ids: number[]) => ids.map((n) => ({ id: `${n}`, label: `${n}` }));

/** The key with members of its ratio in place of its own, and of its root. */
const withRatio = (members: Json, root: Json = {}): Json =>
  JSON.parse(
    JSON.stringify({ ...key, ratio: { ...(key.ratio as Json), ...members }, ...root }),
  ) as Json;
const asking = (of: string, at?: string): Json => ({ goal: { amount: { of, at } } });

function read(scene: unknown): RatioScene {
  const done = bars.read(scene);
  if (!done.ok || !isRatio(done.scene)) throw new Error(JSON.stringify(done));
  return done.scene;
}

const plays = (scene: RatioScene, ...moves: unknown[]) => {
  let now: AnyState = bars.start(scene);
  for (const move of moves) {
    const done = bars.play(scene, now, move as AnyMove, { version: 0, seed: "0" });
    if (!done.ok) return done.reason;
    now = done.state;
  }
  return now;
};
const split = (row: unknown, into: unknown) => ({ split: { row, into } });

describe("a scene of a ratio is refused", () => {
  test.each<[string, Json, string, RegExp]>([
    ["that is no object", { ratio: 5 }, "/ratio", /object/],
    ["with no change told", withRatio({ change: undefined }), "/ratio", /"change" is missing/],
    ["with three kinds", withRatio({ kinds: [red, blue, blue] }), "/ratio/kinds", /exactly 2/],
    ["with a kind that is no object", withRatio({ kinds: [red, 1] }), "/ratio/kinds/1", /object/],
    [
      "with a kind of a word of the mode",
      withRatio({ kinds: [{ ...red, id: "both" }, blue] }),
      "/ratio/kinds/0/id",
      /no word of the mode/,
    ],
    [
      "with two kinds of one ID",
      withRatio({ kinds: [red, { ...blue, id: "red" }] }),
      "/ratio/kinds/1/id",
      /its own/,
    ],
    [
      "with a name longer than half a phone's line",
      withRatio({ kinds: [red, { ...blue, label: "Fifteen letters" }] }),
      "/ratio/kinds/1/label",
      /1 to 14/,
    ],
    [
      "with a colour the panel has none of",
      withRatio({ kinds: [red, { ...blue, color: "pink" }] }),
      "/ratio/kinds/1/color",
      /one of red/,
    ],
    [
      "with one colour for both",
      withRatio({ kinds: [red, { ...blue, color: "red" }] }),
      "/ratio/kinds",
      /for each of the two/,
    ],
    [
      "with a colour for one alone",
      withRatio({ kinds: [red, { ...blue, color: undefined }] }),
      "/ratio/kinds",
      /or for neither/,
    ],
    ["with eleven parts", withRatio({ before: [2, 11] }), "/ratio/before/1", /1 to 10/],
    ["with one number for two", withRatio({ after: [5] }), "/ratio/after", /exactly 2/],
    ["with something else that stays", withRatio({ stays: "green" }), "/ratio/stays", /one of red/],
    [
      "with a gap that turns over",
      withRatio({ stays: "gap", before: [2, 3], after: [3, 2] }),
      "/ratio/stays",
      /same way/,
    ],
    [
      "with no gap",
      withRatio({ stays: "gap", before: [2, 2], after: [3, 2] }),
      "/ratio/stays",
      /same way/,
    ],
    [
      "with ratios no small cut brings to one size",
      withRatio({ before: [2, 7], after: [5, 6] }),
      "/ratio",
      /1 to 5/,
    ],
    [
      "with too many parts to count",
      withRatio({ before: [9, 5], after: [8, 4], change: 10 }),
      "/ratio",
      /at most 24/,
    ],
    ["with a change of nothing", withRatio({ after: [4, 6] }), "/ratio/after", /another/],
    [
      "with a part of no whole number",
      withRatio({ before: [1, 3], after: [1, 1], change: 7 }),
      "/ratio/change",
      /whole number of things/,
    ],
    [
      "with amounts past what the kind counts",
      withRatio({ change: 9000 }),
      "/ratio/change",
      /to 10000/,
    ],
    [
      "with options none of which answers",
      withRatio({ options: pills(7, 9) }),
      "/ratio/options",
      /the answer/,
    ],
    ["with a goal of another mode", { ...key, goal: { value: {} } }, "/goal/value", /no member/],
    ["with a goal of a kind it lacks", withRatio({}, asking("green")), "/goal/amount/of", /one of/],
    ["with a goal of no row", withRatio({}, asking("both")), "/goal/amount/at", /before or after/],
    [
      "with a part of a row",
      withRatio({}, asking("part", "after")),
      "/goal/amount/at",
      /no row beside one part/,
    ],
    [
      "with a goal of no difference",
      withRatio({ before: [3, 5], after: [1, 1], change: 12 }, asking("gap", "after")),
      "/goal/amount",
      /1 or more/,
    ],
    [
      "with a cut where every part is one size from the start",
      withRatio({ before: [2, 3], after: [5, 3], change: 9 }),
      "/operations/split",
      /not one size yet/,
    ],
    [
      "with an operation of another mode",
      { ...key, operations: { cut: {} } },
      "/operations/cut",
      /no/,
    ],
  ])("%s", (_name, scene, path, message) => {
    const done = bars.read(scene);
    expect(done.ok).toBe(false);
    const errors = done.ok ? [] : done.errors;
    expect(errors.find((e) => e.path === path)?.message).toMatch(message);
  });
});

describe("the key of a ratio", () => {
  // The things themselves, with no part cut: every count of the first row's things its ratio takes,
  // the change done to it, and those whose counts then stand in the second ratio.
  const counted = (
    before: number[],
    after: number[],
    stays: string,
    change: number,
    up: 1 | -1,
  ) => {
    const [a, b] = before as [number, number];
    const [c, d] = after as [number, number];
    const found: number[][] = [];
    for (let n = 1; n * (a + b) <= 10_000 * a; n++) {
      if ((n * b) % a !== 0) continue;
      const m = (n * b) / a;
      const first = stays === "red" ? n : n + up * change;
      const second = { red: m + up * change, blue: m, gap: m + up * change, both: m - up * change }[
        stays
      ] as number;
      if (first > 0 && second > 0 && first * d === second * c) found.push([n, m, first, second]);
    }
    return found;
  };

  test("is that of the things counted one by one, whatever stays", { timeout: 60_000 }, () => {
    let [asked, apart] = [0, 0];
    const pairs = [1, 2, 3, 5].flatMap((a) => [1, 2, 4, 5, 7].map((b) => [a, b]));
    for (const before of pairs) {
      for (const after of pairs) {
        for (const stays of ["red", "blue", "both", "gap"]) {
          const scene = withRatio({ before, after, stays, change: 60 }, asking("both", "before"));
          const done = bars.read(scene);
          if (!done.ok) {
            apart += 1;
            continue;
          }
          const { moved, part, cells, answer } = done.scene as RatioScene;
          const found = counted(before, after, stays, 60, moved > 0 ? 1 : -1);
          const amounts = [...cells.before, ...cells.after].map((n) => n * part);
          expect(found, JSON.stringify(scene)).toEqual([amounts]);
          expect(answer).toBe((amounts[0] ?? 0) + (amounts[1] ?? 0));
          asked += 1;
        }
      }
    }
    expect(asked).toBeGreaterThan(400);
    expect(apart).toBeGreaterThan(50);
  });

  test("is one part, one of the two, both or the gap, before or after", () => {
    const keyOf = (goal: Json) => prove(bars, withRatio({}, goal), "0");
    expect(keyOf(asking("part"))).toMatchObject({
      key: 8,
      witness: { before: [4, 6], after: [5, 6], moved: 1, part: 8 },
    });
    expect(keyOf(asking("red", "before"))).toMatchObject({ key: 32 });
    expect(keyOf(asking("blue", "after"))).toMatchObject({ key: 48 });
    expect(keyOf(asking("both", "before"))).toMatchObject({ key: 80 });
    expect(keyOf(asking("both", "after"))).toMatchObject({ key: 88 });
    expect(keyOf(asking("gap", "before"))).toMatchObject({ key: 16 });
  });
});

describe("a cut of a ratio's row", () => {
  const scene = read(withRatio({ options: pills(8, 16) }));

  test.each<[string, unknown, string]>([
    ["of no cut", { split: {} }, "not-a-move"],
    ["of no row", split("now", 2), "not-a-move"],
    ["into none", split("before", 0), "not-a-move"],
    ["into six", split("before", 6), "not-a-move"],
    ["of a member more", { split: { row: "before", into: 2, of: "red" } }, "not-a-move"],
    ["of two moves", { ...split("before", 2), choose: "8" }, "not-a-move"],
    ["of no name", { turn: 1 }, "not-a-move"],
    ["of a cut that stands", split("after", 1), "cut-so"],
    ["of a strip", { cut: { bar: "red", count: 1 } }, "op-not-in-scene"],
    ["of an option it lacks", { choose: "9" }, "no-option"],
    ["of an option by a number", { choose: 8 }, "not-a-move"],
  ])("%s is refused", (_name, move, reason) => {
    expect(plays(scene, move)).toBe(reason);
  });

  test("is refused where a phone tells its parts apart no more, and on a scene with no cut", () => {
    const wide = read(withRatio({ before: [10, 10], after: [1, 3], stays: "both", change: 5 }));
    expect(splitsOf(wide, "before")).toEqual([1, 2]);
    expect(20 * 2).toBeLessThanOrEqual(maxCells);
    expect(plays(wide, split("before", 3))).toBe("too-thin");
    const still = read(withRatio({}, { operations: undefined }));
    expect(plays(still, split("before", 2))).toBe("op-not-in-scene");
    expect(plays(still, { choose: "8" })).toBe("op-not-in-scene");
    expect(bars.start(still)).toEqual({});
    expect(bars.moves(still, {})).toEqual([]);
  });

  test("brings every part to one size where what stays has as many parts in both rows", () => {
    const cut = plays(scene, split("before", 2)) as RatioState;
    expect(isEven(scene, splitIn(scene, cut))).toBe(true);
    expect(bars.meets(scene, cut)).toBe(true);
    // Twice as small parts are of one size too, but not the size asked.
    const finer = plays(scene, split("before", 4), split("after", 2)) as RatioState;
    expect(isEven(scene, splitIn(scene, finer))).toBe(true);
    expect(bars.meets(scene, finer)).toBe(false);
    const all = read(withRatio({}, asking("both", "before")));
    expect(bars.meets(all, { split: { before: 4, after: 2 } })).toBe(true);
    expect(bars.meets(all, { split: { before: 1, after: 1 } })).toBe(false);
    // An option chosen answers in place of the cuts.
    expect(
      bars.meets(scene, plays(scene, split("before", 2), { choose: "16" }) as RatioState),
    ).toBe(false);
    expect(bars.meets(scene, plays(scene, { choose: "8" }) as RatioState)).toBe(true);
    const none = read(withRatio({}, { goal: undefined }));
    expect(bars.meets(none, cut)).toBe(false);
    expect(bars.asks?.(none)).toEqual({ key: "fewest" });
  });

  test("reads from outside what the moves reach alone", () => {
    for (const state of [
      null,
      {},
      { split: 2 },
      { split: { before: 6, after: 0 } },
      { split: { before: 1.5, after: "2" } },
    ]) {
      expect(splitIn(scene, state as RatioState)).toEqual({ before: 1, after: 1 });
    }
  });

  test("makes a graph of a state for each two cuts and each option, within the kind's limits", () => {
    const graph = stateGraph(bars, withRatio({ options: pills(8, 9, 10, 11, 12, 13) }), "0");
    if (!graph.ok) throw new Error("no graph");
    expect(graph.graph.nodes.length).toBe(5 * 5 * 7);
    expect(graph.graph.nodes.length).toBeLessThan(limit);
    expect(graph.graph.work).toBeLessThan(workLimit / 10);
  });
});

describe("the parts of a ratio", () => {
  const scene = withRatio({
    before: [10, 10],
    after: [1, 3],
    stays: "both",
    change: 5,
    options: pills(1, 2),
  });
  const ids = (hidden: readonly string[] = []) => parts(read(scene), hidden).map(({ id }) => id);

  test("are the rows, their strips, the numbers, the cards a row may take and the options", () => {
    expect(ids()).toEqual([
      ...["before", "before-red", "before-blue", "after", "after-red", "after-blue"],
      ...["change", "asked", "split-before-1", "split-before-2"],
      ...["split-after-1", "split-after-2", "split-after-3", "split-after-4", "split-after-5"],
      ...["option-1", "option-2"],
    ]);
    const bare = read(withRatio({}, { operations: undefined, goal: undefined }));
    expect(
      parts(bare)
        .map(({ id }) => id)
        .slice(6),
    ).toEqual(["change"]);
    expect(offered(read(scene))).toEqual(["option-1", "option-2"]);
  });

  test("lose what a step hides, and no row or strip", () => {
    const hidden = ["change", "asked", "split-before-2", "option-1", "after", "before-red"];
    const left = ids(hidden);
    for (const id of ["change", "asked", "split-before-2", "option-1"]) {
      expect(left).not.toContain(id);
    }
    for (const id of ["split-before-1", "option-2", "after", "before-red"]) {
      expect(left).toContain(id);
    }
  });
});
