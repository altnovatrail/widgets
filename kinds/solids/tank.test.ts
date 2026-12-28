// A tank of water: what it may hold, its numbers, and the stone and the layer moved.
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import { solids } from "./index.ts";
import { errorsOf, played, read } from "./play.fixture.ts";

const cards = (...numbers: number[]) => numbers.map((number) => ({ number }));
const tank = { size: [25, 20, 16], water: 8, after: 13 };

describe("a tank", () => {
  test("is higher than its water, which a stone lifts, and holds 10 000 small cubes at most", () => {
    const why = (more: object) => errorsOf({ tank: { ...tank, ...more } });
    expect(why({})).toEqual([]);
    expect(why({ after: 8 })).toEqual(["/tank/after: higher than the water with no stone"]);
    expect(why({ size: [25, 20, 13] })).toEqual([
      "/tank/size: a tank higher than its water, so that none runs over",
    ]);
    expect(why({ size: [50, 20, 16] })).toEqual([
      "/tank: 10000 small cubes under the water's line at most",
    ]);
    expect(why({ size: [25, 20] })).toHaveLength(1);
    expect(why({ size: [25, 101, 16], water: 0, after: "13", label: " " })).toHaveLength(4);
    expect(errorsOf({ tank: 1 })).toHaveLength(1);
  });

  test("stands alone, and asks its own goals", () => {
    const goal = (goal: object, more: object = {}) =>
      errorsOf({ tank: { ...tank, ...more }, box: cards(500), goal });
    expect(goal({ layer: true })).toEqual([]);
    expect(goal({ water: true })).toEqual(["/box: a card of the cubes of the water, 4000"]);
    expect(goal({ painted: 1 })).toEqual([
      ...["/goal: a goal of a tank of water: layer, water, stone, rises, depth, sunk, out"],
    ]);
    const { after: _, ...still } = tank;
    for (const name of ["stone", "rises", "sunk"]) {
      expect(errorsOf({ tank: still, box: cards(500), goal: { [name]: true } })).toEqual([
        `/tank: the member "after" is missing: the goal ${name} asks of a stone`,
      ]);
    }
    expect(errorsOf({ tank, building: { rows: [[1]] }, suppose: true })).toHaveLength(2);
    expect(errorsOf({ building: { rows: [[1]] }, box: cards(1), goal: { stone: true } })).toEqual([
      ': the member "tank" is missing: the goal stone asks of it',
    ]);
  });

  test("asks how far the stone lifts the water, and how high the water stands in a second tank", () => {
    const answer = (goal: object, ...numbers: number[]) =>
      read({ tank, box: cards(...numbers), goal }).answer;
    expect(answer({ rises: true }, 8, 13, 21, 5)).toEqual({
      ...{ thing: "5", value: 5, witness: { layer: 500, water: 8, rises: 5 } },
    });
    // 4000 of water, the stone out: 10 layers of 400, and what stood there before under them.
    expect(answer({ depth: { into: [20, 20] } }, 8, 10)).toMatchObject({
      ...{ value: 10, witness: { layer: 500, water: 8, into: 400 } },
    });
    expect(answer({ depth: { into: [20, 20], water: 6 } }, 10, 16)).toMatchObject({ value: 16 });
    const why = (depth: unknown) => errorsOf({ tank, box: cards(10), goal: { depth } });
    expect(why({ into: [15, 20] })).toEqual([
      "/goal/depth/into: a bottom that 4000 small cubes of water cover in whole layers",
    ]);
    expect(why({ into: [20, 20], water: 91 })).toEqual([
      "/goal/depth: water at most 100 high in the second tank, not 101",
    ]);
    expect(why({ into: [20, 20], water: 1 })).toEqual([
      "/box: a card of how high the water stands in the second tank, 11",
    ]);
    for (const wrong of [true, { water: 6 }, { into: [20] }, { into: [0, 20] }]) {
      expect(why(wrong)).toHaveLength(1);
    }
    expect(why({ into: [20, 20], water: 0 })).toHaveLength(1);
  });

  test("lets the stone down and lifts a layer out, each apart from the other: four states", () => {
    const scene = { tank, box: cards(500), goal: { layer: true } };
    const graph = stateGraph(solids, scene, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(4 * 2);
    expect(played(scene, [{ sink: true }, { layer: true }])).toMatchObject({
      sunk: true,
      out: true,
    });
    expect(played({ building: { rows: [[1]] } }, [{ layer: true }])).toBe("op-not-in-scene");
    expect(played({ building: { rows: [[1]] } }, [{ sink: true }])).toBe("op-not-in-scene");
    const s = read(scene);
    expect(solids.meets(s, { ...solids.start(s), out: 1 } as never)).toBe(false);
  });
});
