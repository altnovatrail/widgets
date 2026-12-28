// A painted cube told by its cubes without paint: what the scene gives, the layer laid round and
// taken off, the saw that waits for it, and the counts and the tints of the whole, each against a
// count of its cubes by hand.
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import { solids } from "./index.ts";
import type { Move, State } from "./kind.ts";
import { edgesOf } from "./paint.ts";
import { errorsOf, played, read } from "./play.fixture.ts";

const cards = (...numbers: number[]) => numbers.map((number) => ({ number }));

describe("the cubes without paint", () => {
  test("are 1, 8 or 27, the block round them painted on every face and two cubes longer", () => {
    for (const [bare, edge] of [
      [1, 3],
      [8, 4],
      [27, 5],
    ]) {
      const { block } = read({ block: { bare } });
      expect(block).toMatchObject({ long: edge, wide: edge, high: edge, bare: (edge ?? 0) - 2 });
      expect(block?.cubes).toHaveLength((edge ?? 0) ** 3);
      expect(block?.paint).toHaveLength(6);
    }
    for (const bare of [0, 2, 9, 26, 28, 2.5, "8"]) {
      expect(errorsOf({ block: { bare } })).toHaveLength(1);
    }
  });

  test("stand beside no size, cut, layer, paint or glass of a block given whole, nor 27 beside a saw", () => {
    for (const more of [{ size: [4, 4, 4] }, { paint: ["top"] }, { lift: true }, { glass: true }]) {
      const [name] = Object.keys(more);
      expect(errorsOf({ block: { bare: 8, ...more } })).toEqual([
        `/block/${name}: no member of this name is allowed here`,
      ]);
    }
    expect(errorsOf({ block: { bare: 27, saw: true } })).toEqual([
      "/block/saw: none: the whole is 64 cubes at most to saw",
    ]);
    expect(errorsOf({ block: { bare: 8, saw: 1, color: "green", label: "" } })).toHaveLength(3);
    expect(errorsOf({ block: { bare: 8, color: "orange" }, suppose: true })).toEqual([
      "/suppose: none beside orange paint, which its amber tint would read as",
    ]);
  });

  test("ask an edge or the layer, which a block of a size does not", () => {
    const goal = (block: object, goal: object) => errorsOf({ block, box: cards(2, 4), goal });
    expect(goal({ bare: 8 }, { edge: "inside" })).toEqual([]);
    expect(goal({ bare: 8 }, { edge: "outside" })).toEqual(["/goal/edge: inside or whole"]);
    expect(goal({ bare: 1 }, { edge: "whole" })).toEqual([
      "/box: a card of the edge of the whole, 3",
    ]);
    expect(goal({ bare: 8 }, { left: true })).toEqual([
      "/goal: a goal of a block of cubes: edge, wrapped, painted, sawn",
    ]);
    expect(goal({ size: [4, 4, 4] }, { wrapped: true })[0]).toContain("/block/size");
    expect(goal({ size: [3, 3, 3] }, { edge: "whole" })).toEqual([
      "/goal: a goal of a block of cubes: left, count, missing, lifted, painted, sawn",
    ]);
    expect(errorsOf({ building: { rows: [[1]] }, box: cards(1), goal: { edge: "whole" } })).toEqual(
      [': the member "block" is missing: the goal edge asks of it'],
    );
  });
});

describe("the layer laid round", () => {
  const scene = {
    block: { bare: 8, saw: true },
    suppose: true,
    box: cards(24),
    goal: { painted: 2 },
  };

  test("goes on and off, the saw only once it is on and the layer only while the whole is whole", () => {
    const states = (...moves: Move[]) => played(scene, moves);
    expect(states({ saw: true })).toBe("not-wrapped");
    expect(states({ suppose: { painted: [2] } })).toBe("not-wrapped");
    expect(states({ suppose: { edges: true } })).toBe("not-wrapped");
    expect(states({ wrap: true })).toMatchObject({ wrapped: true, sawn: false });
    expect(states({ wrap: true }, { wrap: true })).toMatchObject({ wrapped: false });
    expect(states({ wrap: true }, { saw: true }, { wrap: true })).toBe("sawn");
    expect(states({ wrap: true }, { suppose: { edges: true } }, { wrap: true })).toMatchObject({
      wrapped: false,
      supposed: null,
    });
    expect(played({ block: { size: [2, 2, 2] } }, [{ wrap: true }])).toBe("op-not-in-scene");
  });

  test("has three states beside each choice, and none sawn that is not wrapped", () => {
    const graph = stateGraph(solids, scene, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(6);
    const bad = {
      painted: {},
      chosen: null,
      eye: null,
      supposed: null,
      sawn: true,
      wrapped: false,
    };
    expect(solids.meets(read({ ...scene, goal: { sawn: true } }), bad as State)).toBe(false);
  });

  test("tints 48 along the edges with their corners, 32 without counting one twice, 24 between them", () => {
    const { block } = read(scene);
    if (block === null) throw new Error("no block");
    const along = block.cubes.map((c) => edgesOf(block, c));
    expect(along.reduce((sum, n) => sum + n, 0)).toBe(48);
    expect(along.filter((n) => n > 0)).toHaveLength(32);
    expect(along.filter((n) => n === 1)).toHaveLength(24);
  });
});
