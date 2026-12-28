// Two blocks beside each other: what they may be, how many small cubes and how many of the first
// fill the second, and the moves that take them apart or lay bricks.
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import { solids } from "./index.ts";
import { errorsOf, played, read } from "./play.fixture.ts";

const cards = (...numbers: number[]) => numbers.map((number) => ({ number }));
const size = (long: number, wide: number, high: number) => ({ size: [long, wide, high] });
const cubes = { first: size(2, 2, 2), second: size(4, 4, 4) };
const bricks = { first: size(3, 2, 2), second: size(6, 4, 4), brick: true };

describe("two blocks", () => {
  test("have 80 small cubes at most in both, a brick and its box as many as fit it", () => {
    expect(errorsOf({ pair: cubes })).toEqual([]);
    expect(errorsOf({ pair: { first: size(5, 4, 1), second: size(4, 4, 4) } })).toEqual([
      "/pair: 80 small cubes at most in the two",
    ]);
    expect(errorsOf({ pair: bricks })).toEqual([]);
    const noRoom = "/pair: a first block that fills the second as it stands, with no room left";
    expect(errorsOf({ pair: { ...bricks, first: size(2, 3, 2) } })).toEqual([noRoom]);
    expect(
      errorsOf({ pair: { first: size(3, 3, 3), second: size(4, 4, 3) }, suppose: true }),
    ).toEqual([noRoom]);
    expect(errorsOf({ pair: { first: size(7, 5, 5), second: 1, brick: 1 } })).toHaveLength(5);
    expect(
      errorsOf({ pair: { first: { ...size(1, 1, 1), label: "" }, second: size(1, 1, 1) } }),
    ).toEqual(["/pair/first/label: words of 1 to 32 characters, not only spaces"]);
    expect(errorsOf({ pair: 1 })).toHaveLength(1);
  });

  test("ask their own goals, each with what it needs", () => {
    const goal = (pair: object, goal: object, ...box: number[]) =>
      errorsOf({ pair, box: cards(...(box.length === 0 ? [8, 64] : box)), goal });
    expect(goal(cubes, { cubes: "first" })).toEqual([]);
    expect(goal(cubes, { cubes: "third" })).toEqual(["/goal/cubes: first or second"]);
    expect(goal(cubes, { cubes: "second" }, 16)).toEqual([
      "/box: a card of the cubes of the second block, 64",
    ]);
    expect(goal(cubes, { fits: true }, 2)).toEqual([
      "/box: a card of the first blocks that fill the second, 8",
    ]);
    expect(goal({ first: size(3, 1, 1), second: size(4, 1, 1) }, { fits: true })).toHaveLength(1);
    expect(goal(cubes, { apart: ["second"] })).toEqual([]);
    expect(goal(cubes, { apart: ["second", "first"] })).toEqual([
      "/goal/apart: each block once, the first before the second",
    ]);
    expect(goal(cubes, { apart: ["first", "first"] })).toHaveLength(1);
    expect(goal(cubes, { apart: ["both"] })).toEqual(["/goal/apart/0: first or second"]);
    expect(goal(bricks, { apart: ["first"] })).toEqual([
      "/goal/apart: no brick, which is laid and comes not apart",
    ]);
    expect(goal(bricks, { laid: 2 })).toEqual([]);
    expect(goal(bricks, { laid: 3 })).toEqual([
      "/goal/laid: layers of a brick that the second block holds",
    ]);
    expect(goal(cubes, { laid: 1 })).toHaveLength(1);
    expect(goal(cubes, { laid: 0 })).toEqual(["/goal/laid: a whole number from 1 to 4"]);
  });

  test("come apart each on its own, four states, and are laid a layer at a time", () => {
    const states = (scene: object) => {
      const graph = stateGraph(solids, scene, "0");
      return graph.ok ? graph.graph.nodes.length : 0;
    };
    expect(states({ pair: cubes })).toBe(4);
    expect(states({ pair: bricks })).toBe(3);
    expect(played({ pair: cubes }, [{ apart: "second" }, { apart: "first" }])).toMatchObject({
      apart: ["first", "second"],
    });
    expect(played({ pair: bricks }, [{ lay: 1 }, { lay: 2 }, { lay: 1 }])).toMatchObject({
      laid: 1,
    });
    const s = read({ pair: bricks, box: cards(8), goal: { fits: true } });
    expect(solids.meets(s, { ...solids.start(s), laid: 3, chosen: "8" })).toBe(false);
    const c = read({ pair: cubes, box: cards(8), goal: { fits: true } });
    expect(solids.meets(c, { ...solids.start(c), apart: ["second", "first"], chosen: "8" })).toBe(
      false,
    );
  });
});
