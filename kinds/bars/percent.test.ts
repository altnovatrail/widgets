// The mode of percents of bars: what its reading refuses and why, each on a scene of the tests' own;
// the key against a count in hundredths of the first number; the cuts, the parts moved, their
// refusals and what a state from outside reads as; a number supposed and what it breaks; the
// graph's count of states and its work; and the parts with what a step hides of them.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { bars, limit, workLimit } from "./index.ts";
import { type AnyMove, type AnyState, isPercent } from "./modes.ts";
import { offered, parts } from "./parts.ts";
import {
  intoFor,
  type PercentScene,
  type PercentState,
  percents,
  stepsOf,
  supposedAt,
  triedPercent,
} from "./percent.ts";

type Json = Record<string, unknown>;

const key: Json = {
  percent: { label: "Price", changes: [{ up: 20 }, { down: 10 }], first: 600 },
  operations: { divide: {}, suppose: {} },
  goal: { worth: { of: "strip", at: 3 } },
};
const pills = (...ids: number[]) => ids.map((n) => ({ id: `${n}`, label: `${n}` }));

/** The key with members of its percents in place of its own, and of its root. */
const withPercent = (members: Json, root: Json = {}): Json =>
  JSON.parse(
    JSON.stringify({ ...key, percent: { ...(key.percent as Json), ...members }, ...root }),
  ) as Json;
const asking = (of: string, at: number): Json => ({ goal: { worth: { of, at } } });

function read(scene: unknown): PercentScene {
  const done = bars.read(scene);
  if (!done.ok || !isPercent(done.scene)) throw new Error(JSON.stringify(done));
  return done.scene;
}

const plays = (scene: PercentScene, ...moves: unknown[]) => {
  let now: AnyState = bars.start(scene);
  for (const move of moves) {
    const done = bars.play(scene, now, move as AnyMove, { version: 0, seed: "0" });
    if (!done.ok) return done.reason;
    now = done.state;
  }
  return now;
};
const divide = (into: unknown) => ({ divide: into });
const shift = (count: unknown) => ({ shift: count });

describe("a scene of percents is refused", () => {
  test.each<[string, Json, string, RegExp]>([
    ["that is no object", { percent: 5 }, "/percent", /object/],
    ["with no change", withPercent({ changes: [] }), "/percent/changes", /1/],
    [
      "with three changes",
      withPercent({ changes: [{ up: 20 }, { up: 20 }, { up: 20 }] }),
      "/percent/changes",
      /2/,
    ],
    [
      "with a change that is no object",
      withPercent({ changes: [5] }),
      "/percent/changes/0",
      /object/,
    ],
    ["with a change of no way", withPercent({ changes: [{}] }), "/percent/changes/0", /up or down/],
    [
      "with a change both ways",
      withPercent({ changes: [{ up: 20, down: 20 }] }),
      "/percent/changes/0",
      /up or down/,
    ],
    [
      "with a percent no such cut makes",
      withPercent({ changes: [{ up: 15 }] }),
      "/percent/changes/0/up",
      /one of 10/,
    ],
    [
      "with everything taken off",
      withPercent({ changes: [{ down: 100 }] }),
      "/percent/changes/0/down",
      /90$/,
    ],
    ["with no number told", withPercent({ first: undefined }), "/percent", /one of the two/],
    ["with both numbers told", withPercent({ last: 648 }), "/percent", /one of the two/],
    [
      "with a number that comes out not whole",
      withPercent({ first: 610 }, { goal: { worth: { of: "strip", at: 2 } } }),
      "/percent/first",
      /whole numbers/,
    ],
    [
      "with a last number that comes of none",
      withPercent({ first: undefined, last: 100 }, asking("strip", 1)),
      "/percent/last",
      /whole numbers/,
    ],
    [
      "with numbers past what the kind counts",
      withPercent({ first: 10_000 }),
      "/percent/first",
      /to 10000/,
    ],
    [
      "with a name longer than sixteen",
      withPercent({ label: "Seventeen letters" }),
      "/percent/label",
      /1 to 16/,
    ],
    [
      "with a goal of the number told",
      withPercent({}, asking("strip", 1)),
      "/goal/worth/at",
      /not told/,
    ],
    [
      "with a goal of a third change",
      withPercent({}, asking("change", 3)),
      "/goal/worth/at",
      /1 to 2/,
    ],
    [
      "with a goal of something else",
      withPercent({}, asking("rest", 1)),
      "/goal/worth/of",
      /strip, change/,
    ],
    [
      "with a number found that is told",
      withPercent({ found: [1] }),
      "/percent/found/0",
      /not told/,
    ],
    [
      "with a number found that is asked",
      withPercent({ found: [3] }),
      "/percent/found/0",
      /not asked/,
    ],
    ["with a number found twice", withPercent({ found: [2, 2] }), "/percent/found/1", /once/],
    [
      "with options none of which answers",
      withPercent({ options: pills(660, 720) }),
      "/percent/options",
      /the answer/,
    ],
    [
      "with a supposition and no goal",
      withPercent({}, { goal: undefined }),
      "/operations/suppose",
      /a goal/,
    ],
    [
      "with an operation of another mode",
      { ...key, operations: { cut: {} } },
      "/operations/cut",
      /no/,
    ],
    ["with a goal of another mode", { ...key, goal: { value: {} } }, "/goal/value", /no member/],
  ])("%s", (_name, scene, path, message) => {
    const done = bars.read(scene);
    expect(done.ok).toBe(false);
    const errors = done.ok ? [] : done.errors;
    expect(errors.find((e) => e.path === path)?.message).toMatch(message);
  });
});

describe("the key of percents", () => {
  test("is that counted in hundredths, forward and back", { timeout: 60_000 }, () => {
    let asked = 0;
    type Way = { readonly up?: number; readonly down?: number };
    const ways = percents.flatMap((n): Way[] =>
      n === 100 ? [{ up: n }] : [{ up: n }, { down: n }],
    );
    const times = (way: Way) => 100 + (way.up ?? 0) - (way.down ?? 0);
    for (const a of ways) {
      for (const b of ways) {
        const numbers = [800, (800 * times(a)) / 100, (800 * times(a) * times(b)) / 10_000];
        const [, second, third] = numbers as [number, number, number];
        const scene = withPercent({ changes: [a, b], first: 800 });
        const done = bars.read(scene);
        const per = [times(a), times(b)].map((n) => intoFor(Math.abs(n - 100)));
        const whole = [second, third, 800 / (per[0] ?? 1), second / (per[1] ?? 1)];
        expect(done.ok, JSON.stringify(scene.percent)).toBe(
          whole.every((n) => Number.isInteger(n) && n <= 10_000),
        );
        if (!done.ok) continue;
        asked += 1;
        const one = done.scene as PercentScene;
        expect(one.numbers).toEqual(numbers);
        expect(one.worth).toEqual([Math.abs(second - 800), Math.abs(third - second)]);
        const back = withPercent(
          { changes: [a, b], first: undefined, last: third },
          asking("strip", 1),
        );
        expect(read(back)).toMatchObject({ numbers, answer: 800 });
      }
    }
    expect(asked).toBeGreaterThan(200);
  });

  test("is one part, what a change is worth, or a strip's number", () => {
    const keyOf = (goal: Json) => prove(bars, withPercent({}, goal), "0");
    expect(keyOf(asking("part", 1))).toMatchObject({
      key: 120,
      witness: { numbers: [600, 720, 648], worth: [120, 72] },
    });
    expect(keyOf(asking("change", 2))).toMatchObject({ key: 72 });
    expect(keyOf(asking("part", 2))).toMatchObject({ key: 72 });
    expect(keyOf(asking("strip", 2))).toMatchObject({ key: 720 });
    expect(keyOf(asking("strip", 3))).toMatchObject({ key: 648 });
  });
});

describe("the tasks of Сам of the lesson of percents, grade 5", () => {
  test.each([
    ["percents-puzzle-still-to-do", 350],
    ["percents-lemon-tree-sale", 60],
    ["percents-bicycle-park", 420],
    ["percents-potter-three-months", 300],
  ])("%s proves the task's key, %i", (task, key) => {
    const file = new URL(`./vectors/${task}.json`, import.meta.url);
    const vector = JSON.parse(readFileSync(file, "utf8")) as { scene: unknown };
    expect(proofJson(prove(bars, vector.scene, "0"))).toMatchObject({ key, asks: "value" });
    // The first strip alone is laid: the child draws the next, whose length would tell its number.
    expect(read(vector.scene).divides).toBe(true);
  });
});

describe("a move on percents", () => {
  const scene = read(withPercent({ options: pills(648, 660) }));

  test.each<[string, unknown[], string]>([
    ["a cut into three", [divide(3)], "not-a-move"],
    ["a cut into a word", [divide("5")], "not-a-move"],
    ["a part before a cut", [shift(1)], "not-cut"],
    ["no part", [divide(5), shift(0)], "not-a-move"],
    ["eleven parts", [divide(10), shift(11)], "not-a-move"],
    ["more parts than there are", [divide(5), shift(6)], "none-left"],
    ["every part taken off", [divide(5), shift(1), divide(5), shift(5)], "none-left"],
    [
      "a cut past the last change",
      [divide(5), shift(1), divide(5), shift(1), divide(2)],
      "all-made",
    ],
    ["an equal part supposed", [{ suppose: { unit: 5 } }], "not-in-scene"],
    ["no number supposed", [{ suppose: { asked: 0 } }], "not-a-move"],
    ["two numbers supposed", [{ suppose: { asked: 5, unit: 5 } }], "not-a-move"],
    ["an option it lacks", [{ choose: "5" }], "no-option"],
    ["two moves", [{ ...divide(5), ...shift(1) }], "not-a-move"],
    ["no name", [{ turn: 1 }], "not-a-move"],
    ["a cut of a strip", [{ cut: { bar: "a", count: 1 } }], "op-not-in-scene"],
  ])("%s is refused", (_name, moves, reason) => {
    expect(plays(scene, ...moves)).toBe(reason);
  });

  test("cuts the strip of now, moves its parts, and makes it whole by the same cut", () => {
    const steps = (...moves: unknown[]) => stepsOf(scene, plays(scene, ...moves) as PercentState);
    expect(steps(divide(5))).toEqual([{ into: 5, parts: 0 }]);
    expect(steps(divide(5), divide(5))).toEqual([]);
    expect(steps(divide(5), divide(10))).toEqual([{ into: 10, parts: 0 }]);
    expect(steps(divide(5), shift(1), shift(2))).toEqual([{ into: 5, parts: 3 }]);
    const both = [divide(5), shift(1), divide(10)];
    expect(steps(...both)).toEqual([
      { into: 5, parts: 1 },
      { into: 10, parts: 0 },
    ]);
    expect(steps(...both, divide(10))).toEqual([{ into: 5, parts: 1 }]);
    const still = read(withPercent({}, { operations: undefined }));
    for (const move of [divide(5), { suppose: { asked: 5 } }, { choose: "648" }]) {
      expect(plays(still, move)).toBe("op-not-in-scene");
    }
    expect(bars.moves(still, {})).toEqual([]);
  });

  test("meets the goal where the changes it asks are made by any cut, or by the option", () => {
    const meets = (one: PercentScene, ...moves: unknown[]) =>
      bars.meets(one, plays(one, ...moves) as PercentState);
    const up = [divide(10), shift(2)];
    expect(meets(scene, ...up)).toBe(false);
    expect(meets(scene, ...up, divide(10), shift(1))).toBe(true);
    expect(meets(scene, ...up, divide(10), shift(2))).toBe(false);
    expect(meets(scene, ...up, divide(10), shift(1), { choose: "660" })).toBe(false);
    expect(meets(scene, { choose: "648" })).toBe(true);
    expect(meets(scene, ...up, divide(10), shift(1), { suppose: { asked: 648 } })).toBe(false);
    const part = read(withPercent({}, asking("part", 1)));
    expect(meets(part, divide(5))).toBe(true);
    expect(meets(part, divide(10))).toBe(false);
    const worth = read(withPercent({}, asking("change", 1)));
    expect(meets(worth, divide(5), shift(1))).toBe(true);
    const back = read(
      withPercent({ changes: [{ down: 20 }], first: undefined, last: 240 }, asking("strip", 1)),
    );
    expect(meets(back, divide(5))).toBe(false);
    expect(meets(back, divide(5), shift(1))).toBe(true);
    const none = read(withPercent({}, { goal: undefined, operations: { divide: {} } }));
    expect(bars.meets(none, {})).toBe(false);
  });

  test("lets a number supposed go with the next move, and holds none beside an option", () => {
    const tried = plays(scene, divide(5), { choose: "660" }, { suppose: { asked: 660 } });
    expect(tried).toEqual({
      steps: [{ into: 5, parts: 0 }],
      supposed: { asked: 660 },
      chosen: null,
    });
    expect(supposedAt(scene, tried as PercentState)).toBe(660);
    expect(bars.graphState?.(scene, tried as PercentState)).toEqual({
      steps: [{ into: 5, parts: 0 }],
      supposed: null,
      chosen: null,
    });
    const next = plays(scene, { suppose: { asked: 660 } }, divide(5)) as PercentState;
    expect(supposedAt(scene, next)).toBeNull();
    expect(supposedAt(scene, { supposed: { asked: 660 }, chosen: "648" })).toBeNull();
  });

  test("reads from outside what the moves reach alone", () => {
    for (const steps of [null, 5, [5], [{ into: 3, parts: 1 }], [{ into: 5, parts: 6 }]]) {
      expect(stepsOf(scene, { steps } as unknown as PercentState)).toEqual([]);
    }
    expect(
      stepsOf(scene, {
        steps: [
          { into: 5, parts: 0 },
          { into: 5, parts: 1 },
        ],
      }),
    ).toEqual([{ into: 5, parts: 0 }]);
    for (const supposed of [5, { asked: 0 }, { asked: 1.5 }, { asked: 10_001 }]) {
      expect(supposedAt(scene, { supposed } as unknown as PercentState)).toBeNull();
    }
  });
});

describe("a number supposed on percents", () => {
  test("rings the strip its percent was taken of, or the number told that does not come out", () => {
    const last = read(key);
    expect(triedPercent(last, 648)).toBeNull();
    expect(triedPercent(last, 660)).toEqual({ strip: 1, why: "other-whole" });
    expect(triedPercent(last, 700)).toEqual({ strip: 1, why: "told" });
    const worth = read(withPercent({}, asking("change", 2)));
    expect(triedPercent(worth, 60)).toEqual({ strip: 1, why: "other-whole" });
    const part = read(withPercent({}, asking("part", 2)));
    expect(triedPercent(part, 60)).toEqual({ strip: 1, why: "other-whole" });
    expect(triedPercent(part, 61)).toEqual({ strip: 1, why: "told" });
    const back = read(
      withPercent({ changes: [{ down: 20 }], first: undefined, last: 240 }, asking("strip", 1)),
    );
    expect(triedPercent(back, 288)).toEqual({ strip: 2, why: "told" });
    expect(triedPercent(back, 300)).toBeNull();
    const none = read(withPercent({}, { goal: undefined, operations: {} }));
    expect(triedPercent(none, 5)).toBeNull();
  });
});

describe("the graph of percents", () => {
  test("holds every scene the mode reads within the kind's limits", { timeout: 60_000 }, () => {
    const most = withPercent(
      { changes: [{ up: 100 }, { up: 100 }], first: 20, options: pills(80, 1, 2, 3, 4, 5) },
      {},
    );
    const graph = stateGraph(bars, most, "0");
    if (!graph.ok) throw new Error("no graph");
    // A cut of 2, 4, 5 or 10 with every count of its parts, twice, beside each option or none.
    const cuts = [2, 4, 5, 10];
    const made = cuts.reduce((sum, into) => sum + into, 0);
    const states = 1 + (made + cuts.length) + made * (made + cuts.length);
    expect(graph.graph.nodes.length).toBe(7 * states);
    expect(graph.graph.nodes.length).toBeLessThan(limit);
    expect(graph.graph.work).toBeLessThan(workLimit);
  });
});

describe("the parts of percents", () => {
  const ids = (scene: unknown, hidden: readonly string[] = []) =>
    parts(read(scene), hidden).map(({ id }) => id);

  test("are the strips with their parts, the changes, the numbers, the buttons and the options", () => {
    const scene = withPercent({ found: [2], options: pills(648, 660) });
    const pieces = (k: number) => Array.from({ length: 10 }, (_, i) => `strip-${k}-${i + 1}`);
    expect(ids(scene)).toEqual([
      ...["strip-1", ...pieces(1), "strip-2", ...pieces(2), "strip-3"],
      ...["change-1", "change-2", "number-1", "number-2", "number-3"],
      ...["divide-2", "divide-4", "divide-5", "divide-10", "shift", "undo"],
      ...["option-648", "option-660"],
    ]);
    expect(offered(read(scene))).toEqual(["option-648", "option-660"]);
    const part = ids(withPercent({}, asking("part", 1)));
    expect(part).toContain("asked");
    expect(part.filter((id) => id.startsWith("number"))).toEqual(["number-1"]);
  });

  test("lose what a step hides, and undo with the last of the other buttons", () => {
    const buttons = ["divide-2", "divide-4", "divide-5", "divide-10", "shift"];
    const scene = withPercent({ options: pills(648, 660) }, asking("strip", 3));
    const some = ids(scene, ["divide-2", "number-3", "option-660", "strip-1"]);
    expect(some).toEqual(expect.arrayContaining(["divide-4", "undo", "option-648", "strip-1"]));
    for (const id of ["divide-2", "number-3", "option-660"]) expect(some).not.toContain(id);
    expect(ids(scene, buttons)).not.toContain("undo");
    expect(ids(withPercent({}, asking("part", 1)), ["asked"])).not.toContain("asked");
  });
});
