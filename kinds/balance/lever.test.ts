// A beam at the mean of all: its scene read by the kind and by its schema alike, the groups found by
// the lever held to a search of every pair of groups, where it begins, its moves and what they refuse,
// its goals, its parts and what a step hides, and the size of the graphs.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { balance, limit, workLimit } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { ends, maxGroup } from "./lever.ts";
import {
  isLever,
  type LeverScene,
  leverStanding,
  leverValue,
  stepsOf,
  turnsOf,
} from "./leverKind.ts";
import { parts } from "./parts.ts";
import { balanceSchema } from "./schema.ts";

const group = (mean: number, count?: number, name = "group") => ({
  name,
  mean,
  ...(count === undefined ? {} : { count }),
});
const key = {
  left: group(14, undefined, "girls"),
  right: group(20, undefined, "boys"),
  mean: 16,
  total: 30,
  moves: ["distance", "shift"],
  numbers: [2, 3, 4, 6],
};
const one = { left: group(10), right: group(20, 1), mean: 12, moves: ["shift"] };
const asked = { left: group(4, 6), right: group(10, 3), moves: ["place"] };

const errorsOf = (input: unknown) => {
  const r = balance.read(input);
  return r.ok ? [] : r.errors.map(({ path }) => path);
};
const read = (lever: unknown, goal?: unknown): Scene & LeverScene => {
  const r = balance.read({ lever, ...(goal === undefined ? {} : { goal }) });
  if (!r.ok || !isLever(r.scene)) throw new Error(JSON.stringify(r));
  return r.scene;
};
const at = { version: 0, seed: "0" };
const play = (scene: Scene, ...moves: readonly unknown[]): State =>
  moves.reduce<State>((state, move) => {
    const played = balance.play(scene, state, move as Move, at);
    if (!played.ok) throw new Error(`${JSON.stringify(move)}: ${played.reason}`);
    return played.state;
  }, balance.start(scene));
const refusal = (scene: Scene, move: unknown, state = balance.start(scene)) => {
  const played = balance.play(scene, state, move as Move, at);
  return played.ok ? undefined : played.reason;
};
const upTo = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

describe("a scene of a beam", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false });
  const valid = ajv.compile(balanceSchema());

  test("is read with each goal of its own or none, by the kind and by the schema", () => {
    for (const scene of [
      { lever: key },
      { lever: key, goal: { group: "left" } },
      { lever: key, goal: { per: "right" } },
      { lever: key, goal: { distances: true } },
      { lever: one, goal: { group: "left" } },
      { lever: asked, goal: { mean: true } },
      { lever: { left: group(10), right: group(20), mean: 12 }, goal: { per: "right" } },
      { lever: { ...key, moves: undefined, numbers: undefined, distances: true } },
    ]) {
      const given = JSON.parse(JSON.stringify(scene));
      expect(errorsOf(given)).toEqual([]);
      expect(valid(given), JSON.stringify(valid.errors)).toBe(true);
    }
  });

  test("is refused by both where its form is none of the kind's", () => {
    for (const [lever, path] of [
      [{ ...key, left: { mean: 14 } }, "/lever/left"],
      [{ ...key, left: group(14, undefined, "  ") }, "/lever/left/name"],
      [{ ...key, left: group(14, undefined, "fifteen letters") }, "/lever/left/name"],
      [{ ...key, left: group(14, 0) }, "/lever/left/count"],
      [{ ...key, right: group(101) }, "/lever/right/mean"],
      [{ ...key, mean: 16.5 }, "/lever/mean"],
      [{ ...key, total: 101 }, "/lever/total"],
      [{ ...key, moves: [] }, "/lever/moves"],
      [{ ...key, moves: ["shift", "shift"] }, "/lever/moves/1"],
      [{ ...key, moves: ["swap"] }, "/lever/moves/0"],
      [{ ...key, numbers: [2] }, "/lever/numbers"],
      [{ ...key, numbers: [2, 4, 4] }, "/lever/numbers/2"],
      [{ ...key, numbers: [0, 2, 4] }, "/lever/numbers/0"],
      [{ ...key, distances: "yes" }, "/lever/distances"],
      [{ ...key, unit: "litre" }, "/lever/unit"],
      [{ ...key, unit: "" }, "/lever/unit"],
      [{ ...key, amount: "kilograms" }, "/lever/amount"],
      [[], "/lever"],
    ] as const) {
      expect(errorsOf({ lever }), path).toContain(path);
      expect(valid({ lever }), path).toBe(false);
    }
    for (const goal of [
      { which: "heaviest" },
      { group: "middle" },
      { mean: 16 },
      [],
      { laid: 1 },
    ]) {
      expect(errorsOf({ lever: key, goal }).length, JSON.stringify(goal)).toBeGreaterThan(0);
      expect(valid({ lever: key, goal }), JSON.stringify(goal)).toBe(false);
    }
    expect(errorsOf({ lever: key, things: {} })).toEqual(["/things"]);
    expect(valid({ lever: key, things: {} })).toBe(false);
    expect(errorsOf({ things: {}, balances: [], goal: { per: "left" } })).toContain("/goal");
  });

  test("is refused where what it tells does not stand together", () => {
    for (const [lever, path] of [
      // Means the wrong way round, and a mean of all at or past one of them.
      [{ ...key, left: group(20) }, "/lever/right/mean"],
      [{ ...key, mean: 14 }, "/lever/mean"],
      [{ ...key, mean: 21 }, "/lever/mean"],
      // How many, told twice, the mean with both groups, and neither.
      [{ ...key, left: group(14, 20) }, "/lever/total"],
      [{ left: group(4, 6), right: group(10, 3), mean: 6 }, "/lever/mean"],
      [{ left: group(4, 6), right: group(10) }, "/lever"],
      // No whole number of either levels the beam, or comes to the mean.
      [{ ...key, total: 31 }, "/lever/total"],
      [{ left: group(14, 21), right: group(20), mean: 18 }, undefined],
      [{ left: group(14, 20), right: group(20), mean: 18 }, undefined],
      [{ left: group(10), right: group(15), mean: 12, total: 6 }, "/lever/total"],
      [{ left: group(10), right: group(15, 3), mean: 12 }, "/lever/right/count"],
      [{ left: group(0), right: group(50, 3), mean: 1 }, "/lever/right/count"],
      [{ left: group(4, 5), right: group(10, 3), moves: ["place"] }, "/lever"],
      // A move with nothing to stand on.
      [{ left: group(4, 6), right: group(10, 3) }, "/lever/moves"],
      [{ ...key, moves: ["distance", "place"] }, "/lever/moves"],
      [{ left: group(10), right: group(20), mean: 12, moves: ["shift"] }, "/lever/moves"],
      [{ ...key, distances: true }, "/lever/moves"],
      // The distances, told beside a mean that is asked, would give it.
      [{ ...asked, distances: true }, "/lever/distances"],
      [{ ...key, moves: ["shift"] }, "/lever"],
      [{ ...key, numbers: [2, 3] }, "/lever/numbers"],
      // Groups alike, and a pivot in the middle, level it at once.
      [{ ...key, mean: 17 }, "/lever/total"],
      [{ left: group(4, 3), right: group(10, 3), moves: ["place"] }, "/lever"],
    ] as const) {
      expect(errorsOf({ lever }), JSON.stringify(lever)).toEqual(path === undefined ? [] : [path]);
    }
  });

  test("is refused a goal it cannot answer", () => {
    const still = { left: group(10), right: group(20), mean: 12 };
    for (const [lever, goal, path] of [
      [still, { group: "left" }, "/goal/group"],
      [one, { group: "right" }, "/goal/group"],
      [asked, { group: "right" }, "/goal/group"],
      [asked, { per: "right" }, "/goal/per"],
      [key, { per: "left" }, "/goal/per"],
      [key, { mean: true }, "/goal/mean"],
      [one, { distances: true }, "/goal/distances"],
    ] as const) {
      expect(errorsOf({ lever, goal }), JSON.stringify(goal)).toEqual([path]);
    }
  });
});

describe("the groups that level the beam", () => {
  test("are those whose mean is the mean of all, over every three means to twelve", () => {
    let some = 0;
    for (const left of upTo(0, 10)) {
      for (const right of upTo(left + 2, 12)) {
        for (const mean of upTo(left + 1, right - 1)) {
          const total = 30;
          // By the means alone, with no lever: every way to share the thirty in two.
          const ways = upTo(0, total).filter(
            (n) => n * left + (total - n) * right === mean * total,
          );
          const given = { left: group(left), right: group(right), mean, total };
          const r = balance.read({ lever: given, goal: { group: "left" } });
          expect(r.ok, JSON.stringify(given)).toBe(ways.length === 1);
          if (!r.ok || !isLever(r.scene)) continue;
          some += 1;
          const counts = { left: ways[0], right: total - (ways[0] as number) };
          expect(r.scene.lever.counts).toEqual(counts);
          const now = { ...leverStanding(r.scene, undefined), groups: r.scene.lever.counts };
          const turns = turnsOf(r.scene.lever, now);
          expect(turns?.left).toBe(turns?.right);
        }
      }
    }
    expect(some).toBeGreaterThan(50);
  });

  test("are told by the goals: how many, how many for one, and the mean", () => {
    const value = (lever: unknown, goal: never) => leverValue(read(lever, goal).lever, goal);
    expect(value(key, { group: "left" } as never)).toBe(20);
    expect(value(key, { group: "right" } as never)).toBe(10);
    expect(value(key, { per: "right" } as never)).toBe(2);
    expect(value(one, { per: "right" } as never)).toBe(4);
    expect(value(asked, { mean: true } as never)).toBe(6);
    expect(value(key, { distances: true } as never)).toBeNull();
    // A goal off the beam is asked with no move, and no state meets it.
    const still = read({ left: group(10), right: group(20), mean: 12 }, { per: "right" });
    expect(balance.meets(still, balance.start(still))).toBe(false);
    expect(balance.asks?.(still)).toMatchObject({ key: "value", value: 4 });
  });
});

describe("the moves on a beam", () => {
  test("begin from groups alike, the larger half on the left, or from the other where that is level", () => {
    const groupsOf = (lever: unknown) => leverStanding(read(lever), undefined).groups;
    expect(groupsOf(key)).toEqual({ left: 15, right: 15 });
    const even = { left: group(14), right: group(18), mean: 15, total: 31 + 1, moves: ["shift"] };
    expect(groupsOf(even)).toEqual({ left: 16, right: 16 });
    expect(groupsOf({ ...even, mean: 17, total: 4 })).toEqual({ left: 2, right: 2 });
    const odd = { left: group(7), right: group(14), mean: 10, total: 7, moves: ["shift"] };
    expect(groupsOf(odd)).toEqual({ left: 3, right: 4 });
    expect(groupsOf(one)).toEqual({ left: 0, right: 1 });
    expect(leverStanding(read(asked), undefined).pivot).toBe(7);
  });

  test("write a distance, right or wrong, and take it back", () => {
    const scene = read(key, { group: "left" });
    const two = play(scene, { distance: { group: "left", number: 2 } });
    expect(two).toMatchObject({ distances: { left: 2, right: null } });
    expect(play(scene, { distance: { group: "left", number: 6 } })).toMatchObject({
      distances: { left: 6, right: null },
    });
    expect(
      play(
        scene,
        { distance: { group: "left", number: 2 } },
        { distance: { group: "left", number: 2 } },
      ),
    ).toEqual(balance.start(scene));
  });

  test("move from one group to the other, set it, and grow the one not told alone", () => {
    const scene = read(key);
    expect(play(scene, { shift: { group: "right", by: 5 } })).toMatchObject({
      groups: { left: 10, right: 20 },
    });
    expect(play(scene, { shift: { group: "right", to: 0 } })).toMatchObject({
      groups: { left: 30, right: 0 },
    });
    expect(play(read(one), { shift: { group: "left", to: 100 } })).toEqual({
      groups: { left: 100, right: 1 },
    });
    expect(refusal(read(one), { shift: { group: "right", by: 1 } })).toBe("group-told");
  });

  test("refuse what is out of room, no move, or another scene's", () => {
    const scene = read(key);
    expect(refusal(scene, { shift: { group: "left", by: 16 } })).toBe("none-left");
    expect(refusal(scene, { shift: { group: "left", to: 31 } })).toBe("none-left");
    expect(refusal(read(one), { shift: { group: "left", to: 101 } })).toBe("too-many");
    expect(refusal(read(one), { distance: { group: "left", number: 2 } })).toBe("op-not-in-scene");
    expect(refusal(read(asked), { shift: { group: "left", by: 1 } })).toBe("op-not-in-scene");
    expect(refusal(scene, { place: 15 })).toBe("op-not-in-scene");
    expect(refusal(scene, { weigh: true })).toBe("op-not-in-scene");
    for (const move of [
      null,
      [],
      {},
      { distance: 2 },
      { distance: { group: "left", number: 2.5 } },
      { shift: { group: "left", by: 0 } },
      { shift: { group: "left" } },
      { shift: { group: "up", by: 1 } },
      { place: 15, shift: {} },
    ]) {
      expect(refusal(scene, move), JSON.stringify(move)).toBe("not-a-move");
    }
    for (const place of [4, 10, 0]) expect(refusal(read(asked), { place })).toBe("off-the-beam");
  });

  test("are no moves of any other scene of the kind", () => {
    const r = balance.read({
      things: { a: { shape: "circle", color: "red" }, b: { shape: "star", color: "blue" } },
      balances: [{ left: [{ thing: "a" }], right: [{ thing: "b" }], tilt: "left" }],
      options: ["a", "b"],
    });
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    for (const move of [{ place: 5 }, { shift: { group: "left", by: 1 } }]) {
      expect(balance.play(r.scene, balance.start(r.scene), move as Move, at).ok).toBe(false);
    }
  });

  test("read a state from outside as the start where no move comes to it", () => {
    const scene = read(key);
    const start = leverStanding(scene, undefined);
    for (const state of [
      null,
      { groups: { left: 15, right: 16 } },
      { groups: { left: -1, right: 31 } },
      { groups: { left: 15 } },
      { groups: 30 },
      { pivot: 15 },
      { distances: { left: 9 } },
      { distances: 2 },
    ]) {
      expect(leverStanding(scene, state), JSON.stringify(state)).toEqual(start);
    }
    const grown = read(one);
    expect(leverStanding(grown, { groups: { left: 3, right: 2 } }).groups).toEqual({
      left: 0,
      right: 1,
    });
    for (const pivot of [4, 10, 5.5]) expect(leverStanding(read(asked), { pivot }).pivot).toBe(7);
  });

  test("go by one where the way is short, and by five or ten too where it is long", () => {
    const shift = (total: number) =>
      stepsOf(read({ ...key, total, moves: ["shift"], numbers: undefined }).lever);
    expect(shift(12)).toEqual([1]);
    expect(shift(30)).toEqual([1, 5]);
    expect(shift(60)).toEqual([1, 10]);
    expect(stepsOf(read(one).lever)).toEqual([1, 10]);
    expect(stepsOf(read(asked).lever)).toEqual([1]);
  });
});

describe("the goals of a beam", () => {
  test("are met by a level beam with no wrong distance beside it, by every state the proof lists", () => {
    const scene = read(key, { group: "left" });
    const level = { shift: { group: "left", by: 5 } };
    expect(balance.meets(scene, balance.start(scene))).toBe(false);
    expect(balance.meets(scene, play(scene, level))).toBe(true);
    const beside = (n: number) => play(scene, level, { distance: { group: "right", number: n } });
    expect(balance.meets(scene, beside(4))).toBe(true);
    expect(balance.meets(scene, beside(2))).toBe(false);
    const proof = proofJson(
      prove(balance, { lever: key, goal: { group: "left" } }, "0"),
    ) as unknown as {
      witness: { right: State[] };
    };
    expect(proof.witness.right).toHaveLength(4);
    for (const state of proof.witness.right) expect(balance.meets(scene, state)).toBe(true);
    // No goal, and a goal none of its states: never met.
    expect(balance.meets(read(key), play(read(key), level))).toBe(false);
  });

  test("lead from every state a learner comes to, a wrong distance mended or taken back first", () => {
    const input = { lever: key, goal: { group: "left" } };
    const scene = read(key, { group: "left" });
    const built = stateGraph(balance, input, "0");
    if (!built.ok) throw new Error(built.undecided);
    const wrong = { distance: { group: "right", number: 6 } };
    const right = { distance: { group: "right", number: 4 } };
    const level = { shift: { group: "left", by: 5 } };
    const from = (...moves: readonly unknown[]) => built.graph.at(play(scene, ...moves))?.distance;
    expect(from()).toBe(1);
    expect(from(right)).toBe(1);
    expect(from(wrong)).toBe(2);
    expect(from(wrong, level)).toBe(1);
    expect(from(right, level)).toBe(0);
  });

  test("keep a graph within the kind's limits, up to four numbers beside a hundred in a group", () => {
    const statesOf = (lever: unknown, goal: unknown) => {
      const built = stateGraph(balance, { lever, goal }, "0");
      if (built.ok) return built.graph.nodes.length;
      return built.undecided === "limit" ? built.passes : built.errors;
    };
    const long = { ...key, left: group(1), right: group(100), mean: 2, total: 99 };
    expect(statesOf(key, { group: "left" })).toBe(25 * 31);
    expect(statesOf({ ...long, numbers: [1, 2, 3, 98] }, { group: "left" })).toBe(25 * 100);
    const grown = { ...one, moves: ["distance", "shift"], numbers: [2, 3, 4, 8] };
    expect(statesOf(grown, { per: "right" })).toBe(25 * 101);
    expect(statesOf({ ...long, numbers: [1, 2, 3, 4, 5, 98] }, { group: "left" })).toBe("states");
    const asks = { left: group(0, 99), right: group(100, 1), moves: ["place"] };
    expect(statesOf(asks, { mean: true })).toBe(99);
    expect([limit, workLimit]).toEqual([3000, 6_000_000]);
  });
});

describe("the parts of a beam", () => {
  test("are its groups, its beam and what the scene lays, and a step hides the numbers alone", () => {
    const ids = (scene: Scene, hidden: readonly string[] = []) =>
      parts(scene, hidden).map(({ id }) => id);
    const all = [
      ...["group-left", "group-right", "size-left", "size-right", "beam", "pivot"],
      ...["distance-left", "distance-right", "turning-left", "turning-right", "total"],
      ...["to-left-5", "to-left-1", "to-right-1", "to-right-5"],
      ...["number-2", "number-3", "number-4", "number-6"],
    ];
    expect(ids(read(key))).toEqual(all);
    const kept = ["group-left", "group-right", "beam", "pivot", "total"];
    expect(ids(read(key), all)).toEqual(kept);
    expect(ids(read({ left: group(10), right: group(20), mean: 12 }))).toEqual(all.slice(0, 6));
    expect(ids(read(asked)).slice(6)).toEqual(["to-left-1", "to-right-1"]);
  });
});

test("the most in a group is a hundred, on either end", () => {
  const scene = read({ left: group(0), right: group(maxGroup, 1), mean: 1 }, { group: "left" });
  expect(scene.lever.counts).toEqual({ left: 99, right: 1 });
  expect(ends).toEqual(["left", "right"]);
});
