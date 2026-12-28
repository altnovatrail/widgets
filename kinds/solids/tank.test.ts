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
      ...["/goal: a goal of a tank of water: layer, water, stone, sunk, out"],
    ]);
    const { after: _, ...still } = tank;
    for (const name of ["stone", "sunk"]) {
      expect(errorsOf({ tank: still, box: cards(500), goal: { [name]: true } })).toEqual([
        `/tank: the member "after" is missing: the goal ${name} asks of a stone`,
      ]);
    }
    expect(errorsOf({ tank, building: { rows: [[1]] }, suppose: true })).toHaveLength(2);
    expect(errorsOf({ building: { rows: [[1]] }, box: cards(1), goal: { stone: true } })).toEqual([
      ': the member "tank" is missing: the goal stone asks of it',
    ]);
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
