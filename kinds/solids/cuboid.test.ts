// A closed box and the ways over its faces: what a box may be, the squares of its three ways and the
// shortest of them, and the moves that lay faces flat and draw the line.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import {
  cuboidGoals,
  layings,
  legsOf,
  rootOf,
  shortestOver,
  sidesOf,
  squareOver,
  squaresOver,
} from "./cuboid.ts";
import { solids } from "./index.ts";
import { errorsOf, played, read } from "./play.fixture.ts";
import { schemaId, solidsSchema, version } from "./schema.ts";

const cards = (...numbers: number[]) => numbers.map((number) => ({ number }));
const size = (long: number, wide: number, high: number) => ({ long, wide, high });
const box = (...lengths: number[]) => ({ size: lengths, flat: true });
const key = box(6, 5, 3);

/**
 * The shortest way over the box found by walking: the corner across is reached over one edge at a
 * point t along it, straight on each side, for every pair of faces that share the edge.
 */
function walked({ long, wide, high }: ReturnType<typeof size>): number {
  let least = Number.POSITIVE_INFINITY;
  const steps = 4000;
  for (const [edge, a, b] of [
    [long, high, wide],
    [high, long, wide],
    [wide, high, long],
  ] as const) {
    for (let i = 0; i <= steps; i++) {
      const t = (edge * i) / steps;
      least = Math.min(least, Math.hypot(t, a) + Math.hypot(edge - t, b));
    }
  }
  return least;
}

/**
 * The shortest way from a corner to the one across over any faces, each crossed straight between
 * points an eighth apart on the edges: a little longer than the true one, and never shorter.
 */
function roundFaces(sides: readonly [number, number, number]): number {
  const points: number[][] = [];
  sides.forEach((side, axis) => {
    for (let i = 0; i <= side * 8; i++) {
      for (const [u, v] of [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ] as const) {
        const point = [0, 0, 0];
        point[axis] = i / 8;
        point[(axis + 1) % 3] = u * (sides[(axis + 1) % 3] as number);
        point[(axis + 2) % 3] = v * (sides[(axis + 2) % 3] as number);
        points.push(point);
      }
    }
  });
  const onFace = (p: readonly number[], q: readonly number[]) =>
    p.some((n, axis) => n === q[axis] && (n === 0 || n === sides[axis]));
  const far = points.map((p) => (p.every((n) => n === 0) ? 0 : Number.POSITIVE_INFINITY));
  const left = new Set(points.keys());
  while (left.size > 0) {
    const i = [...left].reduce((a, b) => ((far[b] as number) < (far[a] as number) ? b : a));
    left.delete(i);
    const p = points[i] as number[];
    if (p.every((n, axis) => n === sides[axis])) return far[i] as number;
    for (const j of left) {
      const q = points[j] as number[];
      if (!onFace(p, q)) continue;
      const on = (far[i] as number) + Math.hypot(...p.map((n, axis) => n - (q[axis] as number)));
      if (on < (far[j] as number)) far[j] = on;
    }
  }
  return Number.POSITIVE_INFINITY;
}

describe("a closed box", () => {
  test("has three lengths up to 15, a short unit and a caption", () => {
    expect(errorsOf({ cuboid: key })).toEqual([]);
    expect(errorsOf({ cuboid: { ...key, unit: "cm", label: "A box" } })).toEqual([]);
    expect(errorsOf({ cuboid: { size: [15, 1, 15] } })).toEqual([]);
    expect(errorsOf({ cuboid: { ...box(16, 5, 0) } })).toEqual([
      "/cuboid/size/0: a whole number from 1 to 15",
      "/cuboid/size/2: a whole number from 1 to 15",
    ]);
    expect(errorsOf({ cuboid: box(6, 5) })).toHaveLength(1);
    expect(errorsOf({ cuboid: 1 })).toHaveLength(1);
    expect(errorsOf({ cuboid: { ...key, flat: false, unit: "metre", label: "" } })).toEqual([
      "/cuboid/flat: true",
      "/cuboid/unit: 4 characters at most",
      "/cuboid/label: words of 1 to 32 characters, not only spaces",
    ]);
    expect(errorsOf({ cuboid: { ...key, unit: " " } })).toHaveLength(1);
  });

  test("stands alone, and takes a supposition where its faces lie flat", () => {
    const alone = "none: the scene lays a closed box alone";
    expect(errorsOf({ cuboid: key, building: { rows: [[1]] }, plan: true })).toEqual([
      `/building: ${alone}`,
      `/plan: ${alone}`,
    ]);
    expect(errorsOf({ cuboid: key, suppose: true })).toEqual([]);
    expect(errorsOf({ cuboid: key, suppose: 1 })).toEqual(["/suppose: true"]);
    expect(errorsOf({ cuboid: { size: [6, 5, 3] }, suppose: true })).toEqual([
      `/suppose: ${alone}`,
    ]);
  });

  test("asks its own goals, each with what it needs", () => {
    const goal = (cuboid: object, goal: object, ...box: number[]) =>
      errorsOf({ cuboid, box: cards(...(box.length === 0 ? [10, 100] : box)), goal });
    expect(goal(key, { shortest: true })).toEqual([]);
    expect(goal(key, { shortest: true }, 14)).toEqual(["/box: a card of the shortest way, 10"]);
    expect(goal(box(5, 4, 3), { shortest: true })).toEqual([
      "/cuboid/size: a shortest way of a whole number, its square not 74: ask the goal best",
    ]);
    expect(goal(key, { over: "front-top" })).toEqual([]);
    expect(goal(key, { over: "left-top" })).toEqual(["/box: a card of the square of the way, 106"]);
    expect(goal(key, { over: "top-front" })).toHaveLength(1);
    expect(goal(key, { best: true })).toEqual([]);
    expect(goal(key, { opened: ["left-top", "front-top"] })).toEqual([]);
    expect(goal(key, { opened: ["left-top", "left-top"] })).toEqual([
      "/goal/opened/1: this pair of faces is given twice",
    ]);
    expect(goal(key, { opened: ["bottom"] })).toHaveLength(1);
    expect(goal(key, { opened: [] })).toHaveLength(1);
    const still = { size: [6, 5, 3] };
    expect(goal(still, { shortest: true })).toEqual([]);
    for (const step of [{ best: true }, { opened: ["front-top"] }]) {
      expect(goal(still, step)).toEqual([
        '/cuboid: the member "flat" is missing: the goal asks faces laid flat',
      ]);
    }
    expect(goal(key, { count: true })).toEqual([
      "/goal: a goal of a closed box: shortest, over, best, opened",
    ]);
    for (const name of cuboidGoals) {
      const value = name === "over" ? "front-top" : name === "opened" ? ["front-top"] : true;
      const ofBuilding = { building: { rows: [[1]] }, box: cards(1), goal: { [name]: value } };
      expect(errorsOf(ofBuilding)).toContain(
        `: the member "cuboid" is missing: the goal ${name} asks of it`,
      );
    }
  });
});

describe("the ways over a box", () => {
  test("are the long sides of three triangles, by the edge two faces share", () => {
    const k = size(6, 5, 3);
    expect(layings.map((laying) => sidesOf(k, laying))).toEqual([
      { shared: 6, across: [3, 5] },
      { shared: 3, across: [6, 5] },
      { shared: 5, across: [3, 6] },
    ]);
    expect(layings.map((laying) => legsOf(k, laying))).toEqual([
      [6, 8],
      [11, 3],
      [9, 5],
    ]);
    expect(layings.map((laying) => squareOver(k, laying))).toEqual([100, 130, 106]);
    expect(shortestOver(k)).toEqual(["front-top"]);
    expect(shortestOver(size(4, 4, 4))).toEqual([...layings]);
  });

  test("are the shortest a walk over an edge can be, on every box up to 7 by 7 by 7", () => {
    for (let long = 1; long <= 7; long++) {
      for (let wide = 1; wide <= 7; wide++) {
        for (let high = 1; high <= 7; high++) {
          const b = size(long, wide, high);
          const least = Math.min(
            ...Object.values(squaresOver({ ...b, flat: true, unit: null, label: null })),
          );
          expect(walked(b)).toBeCloseTo(Math.sqrt(least), 4);
        }
      }
    }
  });

  test("are no longer than a way over any number of faces", () => {
    for (const [a, b, c] of [
      [1, 1, 4],
      [1, 4, 4],
      [2, 3, 4],
      [3, 2, 2],
      [3, 3, 3],
      [4, 1, 2],
    ] as const) {
      const least = Math.min(...layings.map((laying) => squareOver(size(a, b, c), laying)));
      const any = roundFaces([a, b, c]);
      expect(any).toBeGreaterThan(Math.sqrt(least) - 1e-9);
      expect(any).toBeLessThan(Math.sqrt(least) + 0.05);
    }
  });

  test("have a length to name where the square is a whole number's", () => {
    expect([100, 625, 289, 25, 1].map(rootOf)).toEqual([10, 25, 17, 5, 1]);
    expect([74, 106, 1125, 2].map(rootOf)).toEqual([null, null, null, null]);
  });
});

describe("faces laid flat", () => {
  const scene = { cuboid: key, suppose: true, box: cards(10), goal: { shortest: true } };
  const laid = (...moves: Parameters<typeof played>[1]) => {
    const state = played(scene, moves);
    if (typeof state === "string") return state;
    const { opened, shown, way } = state;
    return { opened, shown, way };
  };

  test("stay laid beside the next pair, and the one in sight is laid back by its own move", () => {
    expect(laid()).toEqual({ opened: [], shown: null, way: false });
    expect(laid({ flat: "left-top" }, { way: true }, { flat: "front-top" })).toEqual({
      opened: ["front-top", "left-top"],
      shown: "front-top",
      way: true,
    });
    const both = [{ flat: "front-top" }, { flat: "left-top" }, { way: true }] as const;
    expect(laid(...both, { flat: "left-top" })).toEqual({
      opened: ["front-top"],
      shown: "front-top",
      way: true,
    });
    expect(laid(...both, { flat: "left-top" }, { flat: "front-top" })).toEqual(laid());
    expect(laid(...both, { way: true })).toMatchObject({ way: false });
  });

  test("refuse a line over none, a pair that is none, and a box that only stands", () => {
    expect(laid({ way: true })).toBe("not-flat");
    expect(laid({ flat: "front-left" })).toBe("no-pair");
    expect(laid({ flat: 1 } as never)).toBe("not-a-move");
    const still = { cuboid: { size: [6, 5, 3] } };
    expect(played(still, [{ flat: "front-top" }])).toBe("op-not-in-scene");
    expect(played(still, [{ way: true }])).toBe("op-not-in-scene");
    expect(played({ building: { rows: [[1]] } }, [{ way: true }])).toBe("op-not-in-scene");
  });

  test("give way to a way supposed, which the next move clears and the graph leaves out", () => {
    for (const along of ["edges", "front", "top", "right", ...layings]) {
      expect(played(scene, [{ suppose: { along } } as never])).toMatchObject({
        supposed: { along },
        opened: [],
      });
    }
    expect(laid({ suppose: { along: "back" } } as never)).toBe("no-way");
    expect(laid({ suppose: { copies: 2 } })).toBe("op-not-in-scene");
    expect(played({ cuboid: key, box: cards(10) }, [{ suppose: { along: "edges" } }])).toBe(
      "op-not-in-scene",
    );
    expect(
      played({ pair: { first: { size: [1, 1, 1] }, second: { size: [2, 1, 1] } }, suppose: true }, [
        { suppose: { along: "edges" } },
      ]),
    ).toBe("op-not-in-scene");
    expect(played(scene, [{ suppose: { along: "edges" } }, { flat: "front-top" }])).toMatchObject({
      supposed: null,
      opened: ["front-top"],
    });
    const s = read(scene);
    const state = { ...solids.start(s), supposed: { along: "edges" } } as const;
    expect(solids.graphState?.(s, state)).toEqual(solids.start(s));
  });

  test("keep a scene of six cards to 175 states, and refuse a state that no moves give", () => {
    const graph = stateGraph(solids, { ...scene, box: cards(10, 1, 2, 3, 4, 5) }, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(25 * 7);
    const s = read(scene);
    const start = solids.start(s);
    for (const wrong of [
      { shown: "front-top" },
      { way: true },
      { opened: ["front-top"] },
      { opened: ["left-top", "front-top"], shown: "left-top" },
      { opened: ["left-top"], shown: "front-top" },
      { opened: ["left-top"], shown: "left-top", way: 1 },
      { opened: "left-top", shown: "left-top" },
    ]) {
      const state = { ...start, ...wrong } as never;
      expect(solids.play(s, state, { choose: "10" }, { version: 0, seed: "0" })).toEqual({
        ok: false,
        reason: "not-a-state",
      });
    }
  });

  test("meet the goal of a shortest way drawn, or of the pairs opened", () => {
    const meets = (goal: object, ...moves: Parameters<typeof played>[1]) => {
      const input = { cuboid: key, box: cards(10), goal };
      const state = played(input, moves);
      return typeof state === "string" ? state : solids.meets(read(input), state);
    };
    const best = { best: true };
    expect(meets(best, { flat: "front-top" })).toBe(false);
    expect(meets(best, { flat: "front-top" }, { way: true })).toBe(true);
    expect(meets(best, { flat: "left-top" }, { way: true })).toBe(false);
    expect(meets(best, { choose: "10" })).toBe(false);
    const opened = { opened: ["front-right", "front-top"] };
    expect(meets(opened, { flat: "front-right" }, { way: true })).toBe(false);
    expect(meets(opened, { flat: "front-right" }, { way: true }, { flat: "front-top" })).toBe(true);
    expect(meets(opened, { flat: "front-right" }, { flat: "front-top" })).toBe(false);
  });
});

describe("the schema of a box", () => {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  ajv.addSchema(solidsSchema());
  const of = (name: string) => ajv.compile({ $ref: `${schemaId(version)}${name}` });
  const [scene, move, state, key_] = ["", "#/$defs/move", "#/$defs/state", "#/$defs/key"].map(
    of,
  ) as [ReturnType<typeof of>, ReturnType<typeof of>, ReturnType<typeof of>, ReturnType<typeof of>];

  test("takes the scenes the kind takes, and refuses what it can say of the rest", () => {
    const own = { cuboid: key, box: cards(10, 100) };
    const still = { cuboid: { size: [6, 5, 3] }, box: cards(10) };
    const row = { building: { rows: [[1, 1, 1]] }, box: cards(54, 14) };
    for (const good of [
      { cuboid: key },
      { ...own, goal: { shortest: true } },
      { ...own, suppose: true, goal: { over: "front-top" } },
      { ...own, goal: { best: true } },
      { ...own, goal: { opened: ["left-top", "front-top"] } },
      { ...still, goal: { shortest: true } },
      { ...row, ground: "row", goal: { outside: "largest" } },
      { ...row, plan: "given", goal: { surface: true } },
    ]) {
      expect(errorsOf(good), JSON.stringify(good)).toEqual([]);
      expect(scene(good), JSON.stringify(scene.errors)).toBe(true);
    }
    for (const bad of [
      { cuboid: box(16, 1, 1) },
      { cuboid: { ...key, flat: false } },
      { cuboid: { ...key, unit: "metre" } },
      { cuboid: key, building: { rows: [[1]] } },
      { ...still, suppose: true },
      { ...still, goal: { best: true } },
      { ...still, goal: { opened: ["front-top"] } },
      { ...own, goal: { count: true } },
      { ...own, goal: { opened: ["front-top", "front-top"] } },
      { ...own, goal: { over: "top-front" } },
      { ...row, goal: { shortest: true } },
      { ...row, goal: { surface: true } },
      { ...row, goal: { outside: "most" }, ground: "row" },
      {
        ...row,
        ground: "row",
        beside: [{ id: "b", rows: [[1]] }],
        goal: { outside: "largest" },
      },
    ]) {
      expect(errorsOf(bad), JSON.stringify(bad)).not.toEqual([]);
      expect(scene(bad), JSON.stringify(bad)).toBe(false);
    }
  });

  test("takes every state and move of a box, and the keys it makes", () => {
    const input = { cuboid: key, suppose: true, box: cards(10) };
    const graph = stateGraph(solids, input, "0");
    for (const node of graph.ok ? graph.graph.nodes : []) {
      expect(state(node.state), JSON.stringify(node.state)).toBe(true);
    }
    for (const along of ["edges", "front", "top", "right", ...layings]) {
      const suppose = { along };
      expect(move({ suppose }), along).toBe(true);
      expect(state(played(input, [{ suppose } as never])), along).toBe(true);
    }
    for (const good of [{ flat: "left-top" }, { way: true }]) expect(move(good)).toBe(true);
    for (const bad of [
      { flat: "top-left" },
      { flat: true },
      { way: false },
      { flat: "left-top", way: true },
      { suppose: { along: "left" } },
      { suppose: { along: "edges", more: 1 } },
    ]) {
      expect(move(bad), JSON.stringify(bad)).toBe(false);
    }
    expect(key_(["flat-front-top"])).toBe(true);
    expect(key_(layings.map((laying) => `flat-${laying}`))).toBe(true);
    expect(key_(["flat-top-front"])).toBe(false);
    expect(key_(["box-10", "box-9"])).toBe(false);
  });
});
