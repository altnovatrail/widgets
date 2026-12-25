// A weighing of the learner's own: its scene read by the kind and by its schema alike, the things put
// on the pans and taken off, the balance that answers against the learner, held to a search of every
// weighing with no core, what can still be the one, the goals, and the size of the graphs.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { prove, stateGraph } from "../../cores/search.ts";
import { maxAlike, minAlike, panMost } from "./alike.ts";
import { balance, limit, workLimit } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { balanceSchema } from "./schema.ts";
import {
  canWeigh,
  isTrial,
  lighterPan,
  possibleOf,
  shownWeighing,
  type Trial,
  type TrialScene,
  trialOf,
} from "./trial.ts";

const at = { version: 0, seed: "0" };
const letters = (n: number) => [..."ABCDEFGHIJKLM"].slice(0, n);
const alike = (n: number, odd = "lighter", log = 4) => ({
  look: { picture: "ring" },
  letters: letters(n),
  odd,
  log,
});
const read = (input: unknown): TrialScene & Scene => {
  const r = balance.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  if (!isTrial(r.scene)) throw new Error("things alike were expected");
  return r.scene;
};
const errorsOf = (input: unknown) => {
  const r = balance.read(input);
  return r.ok ? [] : r.errors;
};
const play = (scene: Scene, ...moves: readonly unknown[]): Trial =>
  moves.reduce<State>((state, move) => {
    const played = balance.play(scene, state, move as Move, at);
    if (!played.ok) throw new Error(`${JSON.stringify(move)}: ${played.reason}`);
    return played.state;
  }, balance.start(scene)) as Trial;
const w = (left: readonly number[], right: readonly number[]) => ({ weigh: { left, right } });
const upTo = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

describe("a scene of things alike", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false });
  const valid = ajv.compile(balanceSchema());
  const nine = { alike: alike(9, "lighter", 2), goal: { possible: 1 } };

  test("is read with a goal of its own or none, by the kind and by the schema", () => {
    for (const goal of [{ laid: 4 }, { weighed: 1 }, { possible: 8 }, undefined]) {
      const scene = { alike: nine.alike, ...(goal === undefined ? {} : { goal }) };
      expect(errorsOf(scene)).toEqual([]);
      expect(valid(scene), JSON.stringify(goal)).toBe(true);
    }
    for (const look of [{ bead: "red" }, { shape: "circle", color: "blue" }]) {
      const scene = { alike: { ...nine.alike, look } };
      expect(errorsOf(scene)).toEqual([]);
      expect(valid(scene)).toBe(true);
    }
  });

  test.each([
    ["with two things", { ...nine, alike: alike(minAlike - 1) }, "/alike/letters"],
    ["with thirteen", { ...nine, alike: alike(maxAlike + 1) }, "/alike/letters"],
    [
      "with a letter of spaces",
      { alike: { ...alike(3), letters: ["A", " ", "C"] } },
      "/alike/letters/1",
    ],
    [
      "with a letter twice",
      { alike: { ...alike(3), letters: ["A", "B", "A"] } },
      "/alike/letters/2",
    ],
    ["with a card for a look", { alike: { ...alike(3), look: { card: 3 } } }, "/alike/look"],
    [
      "with a named look",
      { alike: { ...alike(3), look: { picture: "ring", name: "Eva" } } },
      "/alike/look",
    ],
    ["with a look of nothing", { alike: { ...alike(3), look: {} } }, "/alike/look"],
    ["with no way to differ", { alike: { ...alike(3), odd: "unlike" } }, "/alike/odd"],
    ["with no room in the log", { alike: alike(3, "lighter", 0) }, "/alike/log"],
    ["with no letters", { alike: { look: { bead: "red" }, odd: "heavier", log: 1 } }, "/alike"],
    ["that is a list", { alike: [] }, "/alike"],
    ["beside options", { ...nine, options: ["same", "untold"] }, "/options"],
    ["with a goal of balances", { ...nine, goal: { odd: "lighter" } }, "/goal"],
    ["with two goals", { ...nine, goal: { laid: 1, weighed: 1 } }, "/goal/weighed"],
    ["with a goal that is no object", { ...nine, goal: 1 }, "/goal"],
    ["with a goal of none", { ...nine, goal: { possible: 0 } }, "/goal/possible"],
  ])("is refused %s, by both", (_, scene, path) => {
    expect(errorsOf(scene).map((e) => e.path)).toContain(path);
    expect(valid(scene)).toBe(false);
  });

  test("is refused by the kind alone where more are asked on a pan than half, or as many as there are", () => {
    for (const [goal, path] of [
      [{ laid: 5 }, "/goal/laid"],
      [{ weighed: 5 }, "/goal/weighed"],
      [{ possible: 9 }, "/goal/possible"],
    ] as const) {
      expect(errorsOf({ ...nine, goal })).toHaveLength(1);
      expect(errorsOf({ ...nine, goal })[0]?.path).toBe(path);
    }
  });

  test("lends no goal of its own to balances", () => {
    const file = new URL("./vectors/balance-eggs-pie.json", import.meta.url);
    const { scene } = JSON.parse(readFileSync(file, "utf8")) as { scene: Record<string, Json> };
    for (const goal of [{ laid: 1 }, { weighed: 1 }, { possible: 1 }]) {
      expect(errorsOf({ ...scene, goal }).length).toBeGreaterThan(0);
      expect(valid({ ...scene, goal })).toBe(false);
    }
  });
});

describe("the pans", () => {
  const scene = read({ alike: alike(9) });

  test("hold a thing in one place, in the order of the letters, whatever the order of the taps", () => {
    const one = play(
      scene,
      { put: 5, on: "left" },
      { put: 2, on: "left" },
      { put: 7, on: "right" },
    );
    expect(one).toEqual({ left: [2, 5], right: [7], weighed: false, log: [] });
    expect(
      play(
        scene,
        { put: 2, on: "right" },
        { put: 7, on: "right" },
        { put: 5, on: "left" },
        { put: 2, on: "left" },
      ),
    ).toEqual(one);
  });

  test("take a tapped thing where fewer lie, the left first, and the left again after a weighing", () => {
    expect(lighterPan(play(scene))).toBe("left");
    expect(lighterPan(play(scene, { put: 1, on: "left" }))).toBe("right");
    const made = play(scene, { put: 1, on: "left" }, { put: 2, on: "right" }, { weigh: true });
    expect(shownWeighing(made)).toEqual({ left: [1], right: [2], tilt: "level" });
    expect(lighterPan(made)).toBe("left");
    const next = play(scene, w([1], [2]), { put: 2, on: "left" });
    expect(next).toMatchObject({ left: [2], right: [] });
    expect(shownWeighing(next)).toBeUndefined();
  });

  test.each([
    ["a list with a thing twice", { left: [1, 1], right: [2, 3], log: [] }],
    ["a thing on both pans", { left: [1], right: [1], log: [] }],
    ["more on a pan than the other can take", { left: upTo(1, 5), right: [], log: [] }],
    ["a log that is no list", { left: [], right: [], log: {} }],
    [
      "a weighing of unlike pans",
      { left: [], right: [], log: [{ left: [1, 2], right: [3], tilt: "level" }] },
    ],
    ["a weighing with no answer", { left: [], right: [], log: [{ left: [1], right: [3] }] }],
    ["a weighing that is no object", { left: [], right: [], log: [1] }],
    [
      "answers no one thing fits",
      {
        left: [],
        right: [],
        log: [
          { left: [1], right: [2], tilt: "level" },
          { left: [1], right: [2], tilt: "left" },
        ],
      },
    ],
    ["no object", 3],
    ["pans that are no lists", { left: 1, right: [], log: [] }],
    [
      "pans said to be weighed with no weighing made",
      { left: [1], right: [2], weighed: true, log: [] },
    ],
    [
      "pans said to be weighed that the last weighing was not of",
      { left: [1], right: [3], weighed: true, log: [{ left: [1], right: [2], tilt: "level" }] },
    ],
    ["no word whether they are weighed", { left: [1], right: [2], weighed: undefined, log: [] }],
  ])("count %s as the start", (_, state) => {
    const given = typeof state === "object" ? { weighed: false, ...state } : state;
    expect(trialOf(scene, given)).toEqual({ left: [], right: [], weighed: false, log: [] });
  });

  test("lay the things just weighed again as a weighing not yet made, which may grow or be made", () => {
    const again = play(scene, w([1], [2]), { put: 1, on: "left" }, { put: 2, on: "right" });
    expect(shownWeighing(again)).toBeUndefined();
    expect(canWeigh(scene, again)).toBe(true);
    const more = balance.play(scene, again, { put: 3, on: "left" }, at);
    expect(more).toMatchObject({ ok: true, state: { left: [1, 3], right: [2], weighed: false } });
    expect(play(scene, w([1], [2]), { put: 1, on: "left" }, w([1], [2]))).toMatchObject({
      weighed: true,
      log: [{ tilt: "level" }, { tilt: "level" }],
    });
  });
});

describe("the balance's answer", () => {
  // The fewest weighings that are sure for so many possible of so many things, by every way to weigh.
  const known = new Map<string, number>();
  const sure = (possible: number, things: number): number => {
    if (possible <= 1) return 0;
    const at = `${possible}/${things}`;
    const before = known.get(at);
    if (before !== undefined) return before;
    let best = Number.POSITIVE_INFINITY;
    for (let left = 0; left <= possible; left += 1) {
      for (let right = 0; left + right <= possible; right += 1) {
        const rest = possible - left - right;
        const most = Math.max(left, right, rest);
        const fits = Math.max(left, right) <= Math.floor(things / 2);
        if (most === possible || !fits || Math.abs(left - right) > things - possible) continue;
        best = Math.min(best, 1 + sure(most, things));
      }
    }
    known.set(at, best);
    return best;
  };

  test.each(["lighter", "heavier"])(
    "makes the key the fewest weighings that are sure, one %s",
    (odd) => {
      for (let n = minAlike; n <= maxAlike; n += 1) {
        const proof = prove(balance, { alike: alike(n, odd), goal: { possible: 1 } }, "0");
        expect(proof, String(n)).toMatchObject({ key: sure(n, n) });
        expect(Math.ceil(Math.log(n) / Math.log(3) - 1e-9)).toBe(sure(n, n));
      }
    },
  );

  test.each(["lighter", "heavier"])(
    "leaves the most that any answer would, level on a tie, one %s",
    (odd) => {
      for (let n = minAlike; n <= maxAlike; n += 1) {
        const scene = read({ alike: alike(n, odd) });
        for (let k = 1; k <= panMost(scene.alike); k += 1) {
          const [l, r] = [upTo(1, k), upTo(k + 1, 2 * k)];
          const { log } = play(scene, w(l, r));
          const most = Math.max(k, n - 2 * k);
          expect(possibleOf(scene.alike, log)).toHaveLength(most);
          expect(log[0]?.tilt).toBe(n - 2 * k === most ? "level" : "left");
          // Of the second weighing, one against one of any two things, a cleared one among them.
          for (const pair of [
            [1, 2],
            [1, n],
            [n - 1, n],
          ] as const) {
            if (k === 1 && pair[1] === 2) continue;
            const after = play(scene, w(l, r), w([pair[0]], [pair[1]])).log;
            const leaves = (["level", "left", "right"] as const).map(
              (tilt) =>
                possibleOf(scene.alike, [
                  log[0],
                  { left: [pair[0]], right: [pair[1]], tilt },
                ] as typeof log).length,
            );
            expect(possibleOf(scene.alike, after)).toHaveLength(Math.max(...leaves));
          }
        }
      }
    },
  );

  test("clears the pan that hangs the wrong way for the one that differs", () => {
    const log = [{ left: [1, 2], right: [3, 4], tilt: "left" }] as const;
    expect(possibleOf(read({ alike: alike(6, "heavier") }).alike, log)).toEqual([1, 2]);
    expect(possibleOf(read({ alike: alike(6, "lighter") }).alike, log)).toEqual([3, 4]);
  });
});

describe("the goals", () => {
  test("of things laid ask the fewest taps, and of a first weighing how many it leaves", () => {
    for (const n of [1, 2, 3, 4]) {
      expect(prove(balance, { alike: alike(8), goal: { laid: n } }, "0")).toMatchObject({
        key: 2 * n,
      });
      expect(prove(balance, { alike: alike(8), goal: { weighed: n } }, "0")).toMatchObject({
        key: Math.max(n, 8 - 2 * n),
      });
    }
  });

  test("of a first weighing are not met by a later one", () => {
    const scene = read({ alike: alike(9), goal: { weighed: 3 } });
    const later = play(scene, w([1], [2]), w([3, 4, 5], [6, 7, 8]));
    expect(balance.meets(scene, later)).toBe(false);
    expect(balance.meets(scene, balance.start(scene))).toBe(false);
    expect(balance.meets(read({ alike: alike(9) }), later)).toBe(false);
  });

  test("lay a graph far within the kind's limits, however long the log", () => {
    for (let n = minAlike; n <= maxAlike; n += 1) {
      for (const goal of [{ laid: 1 }, { weighed: 1 }, { possible: 1 }]) {
        const built = stateGraph(balance, { alike: alike(n), goal }, "0");
        if (!built.ok) throw new Error(JSON.stringify(built));
        expect(built.graph.nodes.length).toBeLessThanOrEqual(limit / 10);
        expect(built.graph.work).toBeLessThan(workLimit / 10);
      }
    }
  });
});

// Each step's one expected state is the rings' by their letters, and each other state its lesson has
// words for is one the taps reach: a right weighing of other letters among them, which finds the ring too.
describe("the steps of grade 4's lesson of weighings", () => {
  const vector = (name: string) =>
    (
      JSON.parse(
        readFileSync(new URL(`./vectors/weighings-4-${name}.json`, import.meta.url), "utf8"),
      ) as { scene: { alike: Json; goal: Json } }
    ).scene;
  const taps = (scene: TrialScene & Scene, from: Trial, ...tapped: readonly (number | "weigh")[]) =>
    tapped.reduce<Trial>((state, n) => {
      const move = n === "weigh" ? { weigh: true } : { put: n, on: lighterPan(state) };
      const played = balance.play(scene, state, move as Move, at);
      if (!played.ok) throw new Error(`${JSON.stringify(move)}: ${played.reason}`);
      return played.state as Trial;
    }, from);
  const pairs = (a: number, b: number, c: number) =>
    [
      [a, c],
      [b, a],
      [b, c],
      [c, a],
      [c, b],
    ] as const;

  test.each([
    {
      step: "Ключ, step 1",
      scene: { ...vector("key"), goal: { laid: 3 } },
      shown: [],
      right: [1, 2, 3, 4, 5, 6],
      key: 6,
      others: [],
      wrong: [0, 1, 2, 3, 4, 5, 7, 8].map((n) => upTo(1, n)),
    },
    {
      step: "Ключ, step 4",
      scene: vector("key"),
      shown: [w([1, 3, 5], [2, 4, 6])],
      right: [7, 8, "weigh"],
      key: 2,
      others: pairs(7, 8, 9),
      wrong: [[], [7], [7, 8], [7, 8, 9]],
    },
    {
      step: "Шкатулка",
      scene: vector("box"),
      shown: [],
      right: [1, 2, "weigh"],
      key: 1,
      others: pairs(1, 2, 3),
      wrong: [[], [1], [1, 2]],
    },
  ] as const)("$step: its state is reached and meets its goal", (step) => {
    const scene = read(step.scene);
    const from = play(scene, ...step.shown);
    expect(prove(balance, step.scene, "0")).toMatchObject({ key: step.key });
    const right = taps(scene, from, ...step.right);
    const graph = stateGraph(balance, step.scene, "0");
    if (!graph.ok) throw new Error("no graph");
    expect(graph.graph.at(right)).toBeDefined();
    expect(balance.meets(scene, right)).toBe(true);
    for (const [l, r] of step.others) {
      const other = taps(scene, from, l, r, "weigh");
      expect(other).toMatchObject({ left: [l], right: [r], log: { length: right.log.length } });
      expect(other.log.at(-1)?.tilt).toBe("level");
      expect(balance.meets(scene, other)).toBe(true);
      expect(trialOf(scene, other)).toEqual(other);
    }
    for (const tapped of step.wrong) {
      const state = taps(scene, from, ...tapped);
      expect(balance.meets(scene, state), JSON.stringify(state)).toBe(false);
      expect(trialOf(scene, state)).toEqual(state);
    }
  });

  test("Развилка: so many rings each option leaves", () => {
    const scene = read(vector("fork"));
    const leaves = (...moves: readonly unknown[]) =>
      possibleOf(scene.alike, play(scene, ...moves).log);
    expect(leaves(w([1, 2, 3, 4], [5, 6, 7, 8]))).toEqual([5, 6, 7, 8]);
    expect(leaves(w([1], [2]))).toEqual([3, 4, 5, 6, 7, 8]);
    const first = w([1, 2, 3], [4, 5, 6]);
    expect(leaves(first)).toEqual([4, 5, 6]);
    expect(leaves(first, w([4], [5]))).toEqual([6]);
    expect(leaves(first, w([1], [2]))).toEqual([4, 5, 6]);
    expect(leaves(first, w([7], [8]))).toEqual([4, 5, 6]);
  });
});
