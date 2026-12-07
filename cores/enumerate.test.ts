import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { counted, extreme, ways } from "./enumerate.ts";
import type { Ask, Json, Kind, Played, Read } from "./kind.ts";
import { proofJson, prove, stateGraph } from "./search.ts";

// A toy kind for the tests alone: a walker on a grid of rows and columns that steps right or down
// from the top left cell, never onto a hole. With twins, each step can be made by two moves, so
// that two moves lead to one state; with stay, a move leaves the walker where it is. The goal is a set of cells, or every cell, and the scene names
// what the goal asks; where it asks a maximum or a minimum, the measure is the column less the row,
// or a constant, and where it asks a count, it may count a cell and its mirror in the diagonal as
// one.
type Cell = readonly [number, number];
interface Scene {
  readonly rows: number;
  readonly columns: number;
  readonly holes: readonly Cell[];
  readonly twins: boolean;
  readonly stay?: boolean;
  readonly goal: readonly Cell[] | "every" | null;
  readonly asks?: "count" | "paths" | "max" | "min" | "fewest";
  readonly mirror?: boolean;
  readonly measure?: "slope" | "flat" | "half";
}
type State = Cell;
type Move = { readonly d: "r" | "d" | "R" | "D" | "s" };

const seed = "0";
const same = (a: Cell, b: Cell): boolean => a[0] === b[0] && a[1] === b[1];

function walker(limit = 1000): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit: Number.MAX_SAFE_INTEGER,
    read: (input: unknown): Read<Scene> => ({
      ok: true,
      scene: { holes: [], twins: false, goal: null, ...(input as object) } as unknown as Scene,
    }),
    start: () => [0, 0],
    play(scene, state, { d }): Played<State> {
      if (d === "s") {
        return { ok: true, state };
      }
      const [row, column] = state;
      const next: Cell = d === "r" || d === "R" ? [row, column + 1] : [row + 1, column];
      if (next[0] >= scene.rows || next[1] >= scene.columns) {
        return { ok: false, reason: "edge" };
      }
      if (scene.holes.some((hole) => same(hole, next))) {
        return { ok: false, reason: "hole" };
      }
      return { ok: true, state: next };
    },
    moves: (scene) =>
      [
        ...(scene.twins
          ? [{ d: "r" }, { d: "R" }, { d: "d" }, { d: "D" }]
          : [{ d: "r" }, { d: "d" }]),
        ...(scene.stay ? [{ d: "s" }] : []),
      ] as Move[],
    hasGoal: (scene) => scene.goal !== null,
    meets: (scene, state) =>
      scene.goal === "every" || (scene.goal ?? []).some((cell) => same(cell, state)),
    asks(scene): Ask<State> {
      switch (scene.asks) {
        case "count":
          return scene.mirror
            ? { key: "count", images: ([row, column]) => [[column, row]] }
            : { key: "count" };
        case "paths":
          return { key: "paths" };
        case "max":
        case "min": {
          const measure = scene.measure ?? "slope";
          return {
            key: scene.asks,
            measure: ([row, column]) =>
              measure === "slope" ? column - row : measure === "flat" ? 7 : (column + 1) / 2,
          };
        }
        default:
          return { key: "fewest" };
      }
    },
  };
}

// The cells of a 3 × 3 grid where the column and the row sum to 2, in the graph's order.
const diagonal: readonly Cell[] = [
  [0, 2],
  [1, 1],
  [2, 0],
];

describe("prove asks", () => {
  test("the fewest moves where the kind says so, or says nothing", () => {
    const scene = { rows: 3, columns: 3, goal: [[2, 2]] };
    const plain: Kind<Scene, State, Move> = { ...walker() };
    delete (plain as { asks?: unknown }).asks;
    const expected = {
      key: 4,
      witness: { path: [{ d: "r" }, { d: "r" }, { d: "d" }, { d: "d" }] },
      ends: [[2, 2]],
    };
    expect(proofJson(prove(walker(), scene, seed))).toEqual(expected);
    expect(proofJson(prove(walker(), { ...scene, asks: "fewest" }, seed))).toEqual(expected);
    expect(proofJson(prove(plain, scene, seed))).toEqual(expected);
  });

  test("a count of the states that meet the goal, a path to each", () => {
    expect(
      proofJson(prove(walker(), { rows: 3, columns: 3, goal: diagonal, asks: "count" }, seed)),
    ).toEqual({
      key: 3,
      asks: "count",
      witness: {
        paths: [
          [{ d: "r" }, { d: "r" }],
          [{ d: "r" }, { d: "d" }],
          [{ d: "d" }, { d: "d" }],
        ],
      },
      ends: diagonal,
    });
  });

  test("a count up to the scene's symmetries keeps the first of each class", () => {
    const scene = { rows: 3, columns: 3, goal: diagonal, asks: "count", mirror: true };
    expect(proofJson(prove(walker(), scene, seed))).toEqual({
      key: 2,
      asks: "count",
      witness: {
        paths: [
          [{ d: "r" }, { d: "r" }],
          [{ d: "r" }, { d: "d" }],
        ],
      },
      ends: [
        [0, 2],
        [1, 1],
      ],
    });
    // Every cell of 3 × 3 up to the mirror: the diagonal's three and three pairs.
    expect(prove(walker(), { ...scene, goal: "every" }, seed)).toMatchObject({ key: 6 });
  });

  test("a count of the ways of the fewest moves, by the layers of the graph", () => {
    // From the top left of 3 × 3 to the bottom right: 4 moves, 2 of them right, 6 ways.
    const scene = { rows: 3, columns: 3, goal: [[2, 2]], asks: "paths" };
    expect(proofJson(prove(walker(), scene, seed))).toEqual({
      key: 6,
      asks: "paths",
      witness: { path: [{ d: "r" }, { d: "r" }, { d: "d" }, { d: "d" }] },
      ends: [[2, 2]],
    });
    // A move that stays starts no way of the fewest moves.
    expect(prove(walker(), { ...scene, stay: true }, seed)).toMatchObject({ key: 6 });
    // A hole in the middle leaves the ways round its two sides.
    expect(prove(walker(), { ...scene, holes: [[1, 1]] }, seed)).toMatchObject({ key: 2 });
    // Two moves for each step: each way of 4 steps is 2 ** 4 ways of moves.
    expect(prove(walker(), { ...scene, twins: true }, seed)).toMatchObject({ key: 96 });
    // Only the nearest states that meet the goal count: the far corner is no fewest way.
    expect(
      prove(
        walker(),
        {
          ...scene,
          goal: [
            [0, 1],
            [2, 2],
          ],
        },
        seed,
      ),
    ).toMatchObject({ key: 1, ends: [[0, 1]] });
  });

  test("a count of ways past the safe integers does not decide", () => {
    // A strip of n cells with twins has 2 ** (n - 1) ways to its far end.
    const strip = (n: number) => ({
      rows: 1,
      columns: n,
      twins: true,
      goal: [[0, n - 1]],
      asks: "paths",
    });
    expect(prove(walker(), strip(53), seed)).toMatchObject({ key: 2 ** 52 });
    expect(prove(walker(), strip(54), seed)).toEqual({ undecided: "limit" });
  });

  test("the greatest and the least measure, the path to the first state of it", () => {
    const scene = { rows: 3, columns: 3, goal: "every", asks: "max" };
    expect(proofJson(prove(walker(), scene, seed))).toEqual({
      key: 2,
      asks: "max",
      witness: { path: [{ d: "r" }, { d: "r" }] },
      ends: [[0, 2]],
    });
    expect(proofJson(prove(walker(), { ...scene, asks: "min" }, seed))).toEqual({
      key: -2,
      asks: "min",
      witness: { path: [{ d: "d" }, { d: "d" }] },
      ends: [[2, 0]],
    });
    // Only the states that meet the goal are measured.
    expect(prove(walker(), { ...scene, goal: diagonal.slice(1) }, seed)).toMatchObject({ key: 0 });
    // Where every state has the measure, the scene's own state is the first.
    expect(proofJson(prove(walker(), { ...scene, measure: "flat" }, seed))).toEqual({
      key: 7,
      asks: "max",
      witness: { path: [] },
      ends: [[0, 0]],
    });
  });

  test("a measure that is no safe integer throws", () => {
    const scene = { rows: 3, columns: 3, goal: "every", asks: "max", measure: "half" };
    expect(() => prove(walker(), scene, seed)).toThrow(RangeError);
    expect(() => stateGraph(walker(), scene, seed)).toThrow(RangeError);
  });

  test("a goal no state meets is unreachable, whatever it asks", () => {
    for (const asks of ["count", "paths", "max", "min"]) {
      expect(
        proofJson(prove(walker(), { rows: 2, columns: 2, goal: [[5, 5]], asks }, seed)),
      ).toEqual({
        key: "unreachable",
        witness: { layers: [1, 2, 1] },
        ends: [],
      });
    }
  });

  test("a scene with no goal asks nothing", () => {
    const kind = walker();
    let asked = 0;
    const counting: Kind<Scene, State, Move> = {
      ...kind,
      asks: (scene) => {
        asked++;
        return kind.asks?.(scene) as Ask<State>;
      },
    };
    expect(prove(counting, { rows: 2, columns: 2, asks: "max" }, seed)).toEqual({
      undecided: "no-goal",
    });
    expect(asked).toBe(0);
  });
});

describe("the graph's distances aim at the key", () => {
  test("toward the states of the extreme measure where the goal asks one", () => {
    const result = stateGraph(walker(), { rows: 3, columns: 3, goal: "every", asks: "max" }, seed);
    if (!result.ok) throw new Error("undecided");
    const { graph } = result;
    expect(graph.at([0, 0])?.distance).toBe(2);
    expect(graph.at([0, 1])?.distance).toBe(1);
    expect(graph.at([0, 2])).toMatchObject({ goal: true, distance: 0 });
    // A state that meets the goal but cannot reach the greatest measure, moving right and down.
    expect(graph.at([1, 2])).toMatchObject({ goal: true, distance: null });
    expect(graph.asks).toBe("max");
  });

  test("and the nearest state that meets the goal, whatever its measure, told apart", () => {
    const goal: readonly Cell[] = [
      [0, 2],
      [2, 2],
    ];
    const result = stateGraph(walker(), { rows: 3, columns: 3, goal, asks: "max" }, seed);
    if (!result.ok) throw new Error("undecided");
    const { graph } = result;
    expect(graph.at([0, 0])).toMatchObject({ distance: 2, nearest: 2 });
    // Met short of the best, then short of it with the goal still ahead.
    expect(graph.at([2, 2])).toMatchObject({ goal: true, distance: null, nearest: 0 });
    expect(graph.at([1, 0])).toMatchObject({ goal: false, distance: null, nearest: 3 });
    const fewest = stateGraph(walker(), { rows: 3, columns: 3, goal }, seed);
    if (!fewest.ok) throw new Error("undecided");
    expect(fewest.graph.asks).toBe("fewest");
    expect(fewest.graph.nodes.every((node) => node.nearest === node.distance)).toBe(true);
  });

  test("toward every state that meets the goal where it asks a count", () => {
    const result = stateGraph(
      walker(),
      { rows: 3, columns: 3, goal: diagonal, asks: "count" },
      seed,
    );
    if (!result.ok) throw new Error("undecided");
    expect(result.graph.at([0, 0])?.distance).toBe(2);
    expect(result.graph.at([2, 0])?.distance).toBe(0);
    expect(result.graph.asks).toBe("count");
  });
});

describe("the core's functions on a graph", () => {
  const built = stateGraph(walker(), { rows: 3, columns: 3, goal: diagonal }, seed);
  if (!built.ok) throw new Error("undecided");
  const { graph } = built;

  test("counted, with images that are no states of the graph", () => {
    expect(counted(graph).map((node) => node.state)).toEqual(diagonal);
    expect(counted(graph, (): Cell[] => [[9, 9]]).length).toBe(3);
    expect(() => counted(graph, (): Cell[] => [[0.5, 0]])).toThrow(RangeError);
  });

  test("ways and extreme where no state meets the goal", () => {
    const none = stateGraph(walker(), { rows: 2, columns: 2 }, seed);
    if (!none.ok) throw new Error("undecided");
    expect(ways(none.graph)).toBeUndefined();
    expect(extreme(none.graph.nodes, "max", () => 1)).toBeUndefined();
  });

  test("ways from the scene's own state when it meets the goal", () => {
    const start = stateGraph(walker(), { rows: 2, columns: 2, goal: [[0, 0]] }, seed);
    if (!start.ok) throw new Error("undecided");
    expect(ways(start.graph)).toMatchObject({ count: 1 });
  });

  test("extreme keeps every state of the measure, in order", () => {
    expect(extreme(graph.nodes, "min", ([row]) => row)).toEqual({
      value: 0,
      at: [graph.at([0, 2])?.index],
    });
    expect(extreme(graph.nodes, "max", () => 3)?.at).toHaveLength(3);
  });
});

describe("the schema of vectors", () => {
  const schema = JSON.parse(readFileSync(new URL("./vector.schema.json", import.meta.url), "utf8"));
  const proof = new Ajv2020({ strict: true, strictTypes: false }).compile({
    ...schema.properties.proof,
    $defs: schema.$defs,
  });

  test("takes every form of proof the core gives", () => {
    const scenes = [
      { rows: 3, columns: 3, goal: [[2, 2]] },
      { rows: 3, columns: 3, goal: diagonal, asks: "count" },
      { rows: 3, columns: 3, goal: [[2, 2]], asks: "paths" },
      { rows: 3, columns: 3, goal: "every", asks: "max" },
      { rows: 3, columns: 3, goal: "every", asks: "min" },
      { rows: 2, columns: 2, goal: [[5, 5]], asks: "count" },
    ];
    for (const scene of scenes) {
      const json = proofJson(prove(walker(), scene, seed));
      expect(proof(json), JSON.stringify(proof.errors)).toBe(true);
    }
    const read: Json[] = [
      { key: ["b", "c"], asks: "parts", witness: { rule: "c" } },
      { key: 6, asks: "value", witness: { row: [1, 2] } },
      { key: -3, asks: "value", witness: { ops: [8, -3] } },
      { key: [8, 30], asks: "values", witness: { long: 6 } },
      {
        key: "untold",
        witness: {
          solutions: [
            [1, 2],
            [2, 1],
          ],
        },
      },
    ];
    for (const json of read) {
      expect(proof(json), JSON.stringify(proof.errors)).toBe(true);
    }
  });

  test("refuses a key that names its ask and witness apart", () => {
    const wrong: Json[] = [
      { key: 4, asks: "fewest", witness: { path: [] }, ends: [[0, 0]] },
      { key: 2, asks: "count", witness: { path: [] }, ends: [[0, 0]] },
      { key: 2, asks: "max", witness: { paths: [[]] }, ends: [[0, 0]] },
      { key: 0, asks: "count", witness: { paths: [] }, ends: [] },
      { key: 2, asks: "max", witness: { path: [] }, ends: [] },
      { key: 0, asks: "paths", witness: { path: [] }, ends: [[0, 0]] },
      { key: 1.5, asks: "value", witness: {} },
      { key: ["b"], asks: "value", witness: {} },
      { key: 6, asks: "value" },
      { key: 8, asks: "values", witness: {} },
      { key: [], asks: "values", witness: {} },
      { key: [8, 1.5], asks: "values", witness: {} },
      { key: ["b"], asks: "values", witness: {} },
      { key: [8, 30], asks: "values" },
      { key: [8, 30], asks: "values", witness: {}, ends: [] },
      { key: "untold" },
      { key: "untold", asks: "value", witness: {} },
      { key: "untold", witness: {}, ends: [] },
    ];
    for (const json of wrong) {
      expect(proof(json), JSON.stringify(json)).toBe(false);
    }
  });
});
