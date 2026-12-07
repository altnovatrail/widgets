import { describe, expect, test } from "vitest";
import { canonicalKey } from "./key.ts";
import type { At, Kind, Played, Read, SceneError } from "./kind.ts";
import { moveWork, proofJson, prove, stateGraph } from "./search.ts";

// A toy kind for the tests alone: jugs of given capacities, filled from a tap, emptied, and poured
// one into another until the one is empty or the other full. The goal, where the scene has one, is
// a jug holding the given amount. The scene may allow only some of the moves.
type Op = "fill" | "empty" | "pour";
interface Scene {
  readonly capacities: readonly number[];
  readonly start: readonly number[];
  readonly goal: number | null;
  readonly ops: readonly Op[];
}
type State = readonly number[];
type Move =
  | { readonly op: "fill"; readonly jug: number }
  | { readonly op: "empty"; readonly jug: number }
  | { readonly op: "pour"; readonly from: number; readonly to: number };

const seed = "18446744073709551615";

function amounts(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((x) => Number.isSafeInteger(x) && x >= 0);
}

function jugs(limit = 1000, workLimit = Number.MAX_SAFE_INTEGER): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,
    read(input: unknown): Read<Scene> {
      const errors: SceneError[] = [];
      const o = (typeof input === "object" && input !== null ? input : {}) as Record<
        string,
        unknown
      >;
      const capacities = o.capacities;
      const start = o.start ?? (amounts(capacities) ? capacities.map(() => 0) : undefined);
      if (!amounts(capacities) || capacities.length < 2 || capacities.includes(0)) {
        errors.push({ path: "/capacities", message: "two jugs or more, each of a whole capacity" });
      }
      if (
        !amounts(start) ||
        !amounts(capacities) ||
        start.length !== capacities.length ||
        start.some((x, i) => x > (capacities[i] ?? 0))
      ) {
        errors.push({ path: "/start", message: "an amount in each jug, within its capacity" });
      }
      if (o.goal !== undefined && !(Number.isSafeInteger(o.goal) && (o.goal as number) >= 0)) {
        errors.push({ path: "/goal", message: "a whole amount" });
      }
      if (errors.length > 0) {
        return { ok: false, errors };
      }
      return {
        ok: true,
        scene: {
          capacities: capacities as number[],
          start: start as number[],
          goal: (o.goal as number | undefined) ?? null,
          ops: (o.ops as Op[] | undefined) ?? ["fill", "empty", "pour"],
        },
      };
    },
    start: (scene) => scene.start,
    play(scene, state, move, _at: At): Played<State> {
      const next = [...state];
      if (!scene.ops.includes(move.op)) {
        return { ok: false, reason: "not-allowed" };
      }
      if (move.op === "fill") {
        if (next[move.jug] === scene.capacities[move.jug]) {
          return { ok: false, reason: "full" };
        }
        next[move.jug] = scene.capacities[move.jug] as number;
      } else if (move.op === "empty") {
        if (next[move.jug] === 0) {
          return { ok: false, reason: "empty" };
        }
        next[move.jug] = 0;
      } else {
        const have = next[move.from] as number;
        const room = (scene.capacities[move.to] as number) - (next[move.to] as number);
        const poured = Math.min(have, room);
        if (poured === 0) {
          return { ok: false, reason: "nothing-to-pour" };
        }
        next[move.from] = have - poured;
        next[move.to] = (next[move.to] as number) + poured;
      }
      return { ok: true, state: next };
    },
    // Every move of every jug, whether the scene allows it or the rules take it: play refuses the
    // rest, and the solver skips them.
    moves(scene) {
      const list: Move[] = [];
      scene.capacities.forEach((_, jug) => {
        list.push({ op: "fill", jug }, { op: "empty", jug });
      });
      scene.capacities.forEach((_, from) => {
        scene.capacities.forEach((_, to) => {
          if (from !== to) {
            list.push({ op: "pour", from, to });
          }
        });
      });
      return list;
    },
    hasGoal: (scene) => scene.goal !== null,
    meets: (scene, state) => scene.goal !== null && state.includes(scene.goal),
  };
}

function replay(kind: Kind<Scene, State, Move>, input: unknown, path: readonly Move[]): State {
  const read = kind.read(input);
  if (!read.ok) {
    throw new Error("invalid scene");
  }
  let state = kind.start(read.scene);
  path.forEach((move, version) => {
    const played = kind.play(read.scene, state, move, { version, seed });
    if (!played.ok) {
      throw new Error(played.reason);
    }
    state = played.state;
  });
  return state;
}

describe("prove", () => {
  test("gives the fewest moves as the key, with a path that reaches the goal", () => {
    const kind = jugs();
    const scene = { capacities: [3, 5], goal: 4 };
    const proof = prove(kind, scene, seed);
    expect("key" in proof && proof.key).toBe(6);
    const json = proofJson(proof);
    expect(json).toEqual({
      key: 6,
      witness: {
        path: [
          { op: "fill", jug: 1 },
          { op: "pour", from: 1, to: 0 },
          { op: "empty", jug: 0 },
          { op: "pour", from: 1, to: 0 },
          { op: "fill", jug: 1 },
          { op: "pour", from: 1, to: 0 },
        ],
      },
      ends: [[3, 4]],
    });
    if (!("witness" in json) || !("path" in json.witness)) {
      throw new Error("no path");
    }
    expect(replay(kind, scene, json.witness.path as Move[])).toEqual([3, 4]);
  });

  test("gives the same proof on every run", () => {
    const scene = { capacities: [4, 7, 9], start: [0, 0, 9], goal: 6 };
    expect(proofJson(prove(jugs(), scene, seed))).toEqual(proofJson(prove(jugs(), scene, seed)));
  });

  test("gives the key 0 where the scene meets its goal already", () => {
    expect(proofJson(prove(jugs(), { capacities: [3, 5], start: [0, 4], goal: 4 }, seed))).toEqual({
      key: 0,
      witness: { path: [] },
      ends: [[0, 4]],
    });
  });

  test("proves that a goal cannot be met, the whole graph its witness", () => {
    const proof = prove(jugs(), { capacities: [2, 4], goal: 3 }, seed);
    const json = proofJson(proof);
    expect(json).toMatchObject({ key: "unreachable", ends: [] });
    if (!("key" in proof) || proof.key !== "unreachable" || !("witness" in json)) {
      throw new Error("not unreachable");
    }
    expect(json.witness).toEqual({ layers: proof.graph.layers.map((layer) => layer.length) });
    const counted = (json.witness as { layers: number[] }).layers.reduce((a, b) => a + b, 0);
    expect(counted).toBe(proof.graph.nodes.length);
    expect(proof.graph.nodes.every((node) => !node.goal && node.distance === null)).toBe(true);
  });

  test("does not decide a scene whose graph passes the limit, though the goal is one move away", () => {
    const scene = { capacities: [97, 101], goal: 101 };
    expect(prove(jugs(100), scene, seed)).toEqual({ undecided: "limit" });
    expect(stateGraph(jugs(100), scene, seed)).toEqual({
      ok: false,
      undecided: "limit",
      passes: "states",
    });
    expect(proofJson(prove(jugs(), scene, seed))).toMatchObject({ key: 1 });
  });

  test("decides a graph of exactly the limit's states", () => {
    const scene = { capacities: [3, 5], goal: 4 };
    const whole = stateGraph(jugs(), scene, seed);
    if (!whole.ok) {
      throw new Error("undecided");
    }
    const count = whole.graph.nodes.length;
    expect(proofJson(prove(jugs(count), scene, seed))).toMatchObject({ key: 6 });
    expect(prove(jugs(count - 1), scene, seed)).toEqual({ undecided: "limit" });
  });

  test("counts each state's listed moves, each its state's key and a move's work more", () => {
    const scene = { capacities: [3, 5], goal: 4 };
    const whole = stateGraph(jugs(), scene, seed);
    if (!whole.ok) {
      throw new Error("undecided");
    }
    // Two jugs list six moves from every state, whether the rules take them or not.
    const work = whole.graph.nodes.reduce(
      (sum, node) => sum + 6 * (canonicalKey(node.state).length + moveWork),
      0,
    );
    expect(whole.graph.work).toBe(work);
    expect(proofJson(prove(jugs(1000, work), scene, seed))).toMatchObject({ key: 6 });
    expect(prove(jugs(1000, work - 1), scene, seed)).toEqual({ undecided: "limit" });
    expect(stateGraph(jugs(1000, work - 1), scene, seed)).toEqual({
      ok: false,
      undecided: "limit",
      passes: "work",
    });
  });

  test("stops at the limit of work before it plays a state's moves", () => {
    let played = 0;
    const counting = jugs(1000, 1);
    const kind = {
      ...counting,
      play: (...args: Parameters<typeof counting.play>) => {
        played++;
        return counting.play(...args);
      },
    };
    expect(stateGraph(kind, { capacities: [3, 5], goal: 4 }, seed)).toEqual({
      ok: false,
      undecided: "limit",
      passes: "work",
    });
    expect(played).toBe(0);
  });

  test("stops before it lists a state's moves where the kind counts them first", () => {
    const scene = { capacities: [3, 5], goal: 4 };
    // Two jugs list six moves from every state.
    const counting = (workLimit: number, least: number) => {
      const kind = jugs(1000, workLimit);
      const calls = { listed: 0 };
      return {
        calls,
        kind: {
          ...kind,
          leastMoves: () => least,
          moves: (...args: Parameters<typeof kind.moves>) => {
            calls.listed++;
            return kind.moves(...args);
          },
        },
      };
    };
    const whole = stateGraph(jugs(), scene, seed);
    if (!whole.ok) {
      throw new Error("undecided");
    }
    const { work } = whole.graph;
    // The same work and the same limit whether the kind counts every move, some or none first.
    for (const least of [0, 3, 6]) {
      const within = counting(work, least);
      const graph = stateGraph(within.kind, scene, seed);
      expect(graph.ok && graph.graph.work).toBe(work);
      expect(within.calls.listed).toBe(whole.graph.nodes.length);
      expect(stateGraph(counting(work - 1, least).kind, scene, seed)).toEqual({
        ok: false,
        undecided: "limit",
        passes: "work",
      });
    }
    const first = counting(1, 6);
    expect(stateGraph(first.kind, scene, seed)).toEqual({
      ok: false,
      undecided: "limit",
      passes: "work",
    });
    expect(first.calls.listed).toBe(0);
    expect(() => stateGraph(counting(work, 7).kind, scene, seed)).toThrow(/at least 7/);
    for (const least of [-1, 1.5, Number.NaN]) {
      expect(() => stateGraph(counting(work, least).kind, scene, seed)).toThrow(/whole number/);
    }
  });

  test("does not decide an invalid scene, and names its errors", () => {
    const errors = [
      { path: "/capacities", message: "two jugs or more, each of a whole capacity" },
      { path: "/start", message: "an amount in each jug, within its capacity" },
    ];
    expect(prove(jugs(), { capacities: [3], start: [4] }, seed)).toEqual({
      undecided: "invalid",
      errors,
    });
    expect(proofJson(prove(jugs(), null, seed))).toMatchObject({ undecided: "invalid" });
    expect(stateGraph(jugs(), { capacities: [3], start: [4] }, seed)).toEqual({
      ok: false,
      undecided: "invalid",
      errors,
    });
  });

  test("does not decide a scene with no goal whose graph passes the limit", () => {
    expect(prove(jugs(10), { capacities: [3, 5] }, seed)).toEqual({ undecided: "limit" });
  });

  test("refuses a kind whose limit of states or of work is no whole number from 1", () => {
    for (const limit of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => stateGraph(jugs(limit), { capacities: [3, 5] }, seed)).toThrow(/states/);
      expect(() => stateGraph(jugs(1000, limit), { capacities: [3, 5] }, seed)).toThrow(/work/);
    }
  });

  test("has nothing to prove on a scene with no goal", () => {
    expect(proofJson(prove(jugs(), { capacities: [3, 5] }, seed))).toEqual({
      undecided: "no-goal",
    });
  });

  test("gives the parts a kind reads off its scene as the key, whatever states its graph reaches", () => {
    // The jugs that can hold the goal's amount, by their places: an answer that is no count of moves.
    const kind: Kind<Scene, State, Move> = {
      ...jugs(),
      asks: (scene) => ({
        key: "parts",
        parts: scene.capacities.flatMap((c, i) => (c >= (scene.goal ?? 0) ? [`jug${i}`] : [])),
        witness: { capacities: [...scene.capacities] },
      }),
    };
    const proof = prove(kind, { capacities: [2, 4], goal: 3 }, seed);
    expect(proofJson(proof)).toEqual({
      key: ["jug1"],
      asks: "parts",
      witness: { capacities: [2, 4] },
    });
    expect("graph" in proof && proof.graph.asks).toBe("parts");
    // The key gives each part once, by UTF-16 code units, whatever order the kind gives them in.
    const unsorted: Kind<Scene, State, Move> = {
      ...kind,
      asks: () => ({ key: "parts", parts: ["jug1", "Jug0", "jug1", "jug0"], witness: {} }),
    };
    const sorted = proofJson(prove(unsorted, { capacities: [2, 4], goal: 3 }, seed));
    expect("key" in sorted && sorted.key).toEqual(["Jug0", "jug0", "jug1"]);
    expect(proofJson(prove(kind, { capacities: [2, 4] }, seed))).toEqual({ undecided: "no-goal" });
    expect(proofJson(prove({ ...kind, limit: 2 }, { capacities: [2, 4], goal: 3 }, seed))).toEqual({
      undecided: "limit",
    });
  });

  test("gives a whole number a kind reads off its scene as the key, signed too, whatever states its graph reaches", () => {
    // The largest jug's capacity, an answer no state of the graph need hold.
    const kind: Kind<Scene, State, Move> = {
      ...jugs(),
      asks: (scene) => ({
        key: "value",
        value: Math.max(...scene.capacities),
        witness: { capacities: [...scene.capacities] },
      }),
    };
    const proof = prove(kind, { capacities: [2, 4], goal: 9 }, seed);
    expect(proofJson(proof)).toEqual({
      key: 4,
      asks: "value",
      witness: { capacities: [2, 4] },
    });
    expect("graph" in proof && proof.graph.asks).toBe("value");
    expect(proofJson(prove(kind, { capacities: [2, 4] }, seed))).toEqual({ undecided: "no-goal" });
    // What a box of a number machine takes away is signed, as its operation is.
    const signed: Kind<Scene, State, Move> = {
      ...kind,
      asks: () => ({ key: "value", value: -3, witness: {} }),
    };
    expect(proofJson(prove(signed, { capacities: [2, 4], goal: 3 }, seed))).toEqual({
      key: -3,
      asks: "value",
      witness: {},
    });
    for (const value of [1.5, Number.NaN, 2 ** 53]) {
      const wrong: Kind<Scene, State, Move> = {
        ...kind,
        asks: () => ({ key: "value", value, witness: {} }),
      };
      expect(() => prove(wrong, { capacities: [2, 4], goal: 3 }, seed)).toThrow(RangeError);
    }
  });

  test("gives whole numbers a kind reads off its scene as the key, in the kind's order, whatever states its graph reaches", () => {
    // The jugs' capacities as the scene gives them, largest first here: no state need hold them.
    const kind: Kind<Scene, State, Move> = {
      ...jugs(),
      asks: (scene) => ({
        key: "values",
        values: [...scene.capacities].reverse(),
        witness: { capacities: [...scene.capacities] },
      }),
    };
    const proof = prove(kind, { capacities: [2, 4], goal: 9 }, seed);
    expect(proofJson(proof)).toEqual({
      key: [4, 2],
      asks: "values",
      witness: { capacities: [2, 4] },
    });
    expect("graph" in proof && proof.graph.asks).toBe("values");
    expect(proofJson(prove(kind, { capacities: [2, 4] }, seed))).toEqual({ undecided: "no-goal" });
    for (const values of [[], [8, 1.5], [Number.NaN], [2 ** 53, 0]]) {
      const wrong: Kind<Scene, State, Move> = {
        ...kind,
        asks: () => ({ key: "values", values, witness: {} }),
      };
      expect(() => prove(wrong, { capacities: [2, 4], goal: 3 }, seed)).toThrow(RangeError);
    }
  });

  test("gives untold where a kind reads its scene's clues as leaving the answer open", () => {
    const kind: Kind<Scene, State, Move> = {
      ...jugs(),
      asks: (scene) => ({ key: "untold", witness: { solutions: [[...scene.capacities], [4, 2]] } }),
    };
    // No state holds 9, yet the key is read off the scene, never unreachable.
    const proof = prove(kind, { capacities: [2, 4], goal: 9 }, seed);
    expect(proofJson(proof)).toEqual({
      key: "untold",
      witness: {
        solutions: [
          [2, 4],
          [4, 2],
        ],
      },
    });
    expect("graph" in proof && proof.graph.asks).toBe("untold");
    expect(proofJson(prove(kind, { capacities: [2, 4] }, seed))).toEqual({ undecided: "no-goal" });
  });

  test("gives the measures every state that meets the goal shares as the key, the path to the first", () => {
    // The amount in the larger jug, which is 4 in every state that meets the goal of 4.
    const kind: Kind<Scene, State, Move> = {
      ...jugs(),
      asks: () => ({ key: "measures", measures: (state) => [state[1] as number, 1] }),
    };
    const scene = { capacities: [3, 5], goal: 4 };
    const proof = prove(kind, scene, seed);
    const json = proofJson(proof);
    expect(json).toMatchObject({ key: [4, 1], asks: "measures" });
    expect("graph" in proof && proof.graph.asks).toBe("measures");
    const fewest = proofJson(prove(jugs(), scene, seed));
    expect("witness" in json && json.witness).toEqual("witness" in fewest && fewest.witness);
    const path = (fewest as unknown as { readonly witness: { readonly path: readonly Move[] } })
      .witness.path;
    expect("ends" in json && json.ends).toEqual([replay(kind, scene, path)]);
    expect(proofJson(prove(kind, { capacities: [3, 5], goal: 6 }, seed))).toMatchObject({
      key: "unreachable",
    });
  });

  test("throws where the states that meet the goal measure apart, or a measure is no whole number", () => {
    const measuring = (
      measures: (state: State) => readonly number[],
    ): Kind<Scene, State, Move> => ({
      ...jugs(),
      asks: () => ({ key: "measures", measures }),
    });
    const scene = { capacities: [3, 5], goal: 4 };
    expect(() =>
      prove(
        measuring((state) => [...state]),
        scene,
        seed,
      ),
    ).toThrow(/measure apart: 3, 4 and 0, 4|measure apart: 0, 4 and 3, 4/);
    expect(() =>
      prove(
        measuring((state) => state.slice(0, 1 + ((state[0] as number) % 2))),
        scene,
        seed,
      ),
    ).toThrow(RangeError);
    expect(() =>
      prove(
        measuring(() => [-1]),
        scene,
        seed,
      ),
    ).toThrow(/a whole number from 0: -1/);
    expect(() =>
      prove(
        measuring(() => [1.5]),
        scene,
        seed,
      ),
    ).toThrow(RangeError);
    expect(() =>
      prove(
        measuring(() => []),
        scene,
        seed,
      ),
    ).toThrow(/a whole number from 0: $/);
  });
});

describe("stateGraph", () => {
  test("gives each state its distance to the goal, null from a dead end", () => {
    // With no emptying the water only grows, and both jugs full is a dead end.
    const kind = jugs();
    const scene = { capacities: [3, 5], goal: 1, ops: ["fill", "pour"] };
    const result = stateGraph(kind, scene, seed);
    if (!result.ok) {
      throw new Error("undecided");
    }
    const { graph } = result;
    const proof = prove(kind, scene, seed);
    if (!("path" in proof)) {
      throw new Error("no key");
    }
    expect(graph.at([0, 0])?.distance).toBe(proof.key);
    const dead = graph.at([3, 5]);
    expect(dead).toMatchObject({ goal: false, distance: null, next: [] });
    expect(graph.at([1, 5])).toMatchObject({ goal: true, distance: 0 });
    // A state on the best path is a move nearer than the one before it.
    let state = [0, 0] as State;
    for (const move of proof.path) {
      const before = graph.at(state)?.distance as number;
      state = replay(kind, { ...scene, start: state }, [move]);
      expect(graph.at(state)?.distance).toBe(before - 1);
    }
    expect(graph.at([2, 2])).toBeUndefined();
    expect(graph.at([0.5, 0])).toBeUndefined();
  });

  test("lays the states by layers, every accepted move an edge", () => {
    const result = stateGraph(jugs(), { capacities: [3, 5], goal: 4 }, seed);
    if (!result.ok) {
      throw new Error("undecided");
    }
    const { graph } = result;
    expect(graph.layers[0]).toEqual([0]);
    expect(graph.layers[1]?.map((i) => graph.nodes[i]?.state)).toEqual([
      [3, 0],
      [0, 5],
    ]);
    graph.layers.forEach((layer, depth) => {
      for (const index of layer) {
        expect(graph.nodes[index]?.layer).toBe(depth);
      }
    });
    for (const node of graph.nodes) {
      for (const edge of node.next) {
        expect(graph.nodes[edge.to]?.layer).toBeLessThanOrEqual(node.layer + 1);
      }
    }
    // From the start only the two fills are taken: the rest are refused and skipped.
    expect(graph.nodes[0]?.next.map((edge) => edge.move)).toEqual([
      { op: "fill", jug: 0 },
      { op: "fill", jug: 1 },
    ]);
  });

  test("plays each move at its state's layer, with the seed given", () => {
    const kind = jugs();
    const seen: At[] = [];
    const spy: typeof kind = {
      ...kind,
      play: (scene, state, move, at) => {
        seen.push(at);
        return kind.play(scene, state, move, at);
      },
    };
    const result = stateGraph(spy, { capacities: [3, 5] }, seed);
    if (!result.ok) {
      throw new Error("undecided");
    }
    expect(seen.every((at) => at.seed === seed)).toBe(true);
    expect(seen[0]?.version).toBe(0);
    expect(Math.max(...seen.map((at) => at.version))).toBe(result.graph.layers.length - 1);
  });

  test("takes a state a move gives back for the same state, an edge to itself, with no new key", () => {
    const kind = jugs();
    // Emptying an empty jug changes nothing: this kind gives back the state it was given.
    const same: typeof kind = {
      ...kind,
      play: (scene, state, move, at) =>
        move.op === "empty" && state[move.jug] === 0
          ? { ok: true, state }
          : kind.play(scene, state, move, at),
    };
    const plain = stateGraph(kind, { capacities: [3, 5], goal: 4 }, seed);
    const result = stateGraph(same, { capacities: [3, 5], goal: 4 }, seed);
    if (!result.ok || !plain.ok) {
      throw new Error("undecided");
    }
    expect(result.graph.nodes.map((node) => node.key)).toEqual(
      plain.graph.nodes.map((node) => node.key),
    );
    expect(result.graph.nodes[0]?.next.map((edge) => [edge.move, edge.to])).toEqual([
      [{ op: "fill", jug: 0 }, 1],
      [{ op: "empty", jug: 0 }, 0],
      [{ op: "fill", jug: 1 }, 2],
      [{ op: "empty", jug: 1 }, 0],
    ]);
    expect(proofJson(prove(same, { capacities: [3, 5], goal: 4 }, seed))).toEqual(
      proofJson(prove(kind, { capacities: [3, 5], goal: 4 }, seed)),
    );
  });

  test("finds a state that holds a showing made a move at the node of the state without it, as the kind gives it", () => {
    const kind = jugs();
    // A third amount stands for a showing: no move writes it, and the graph holds the two jugs.
    const shown: typeof kind = { ...kind, graphState: (_scene, state) => state.slice(0, 2) };
    const plain = stateGraph(kind, { capacities: [3, 5], goal: 4 }, seed);
    const result = stateGraph(shown, { capacities: [3, 5], goal: 4 }, seed);
    if (!result.ok || !plain.ok) {
      throw new Error("undecided");
    }
    expect(plain.graph.at([3, 0, 7])).toBeUndefined();
    const node = result.graph.at([3, 0, 7]);
    expect(node?.state).toEqual([3, 0]);
    expect(node).toBe(result.graph.at([3, 0]));
    expect(node?.distance).toBe(plain.graph.at([3, 0])?.distance);
    // A state the scene cannot reach stays none, with the showing or without.
    expect(result.graph.at([1, 1, 7])).toBeUndefined();
  });

  test("marks no goal and no distance on a scene with no goal", () => {
    const result = stateGraph(jugs(), { capacities: [3, 5] }, seed);
    if (!result.ok) {
      throw new Error("undecided");
    }
    expect(result.graph.nodes.length).toBe(16);
    expect(result.graph.nodes.every((node) => !node.goal && node.distance === null)).toBe(true);
  });
});
