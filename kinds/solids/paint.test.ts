// The paint of a block and the block sawn apart: how many faces of each cube have paint, against
// the count of a block's corners, edges and middles; the reading of the paint and of what a scene
// may lay beside it; and the moves that saw and suppose.
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import { solids } from "./index.ts";
import type { State } from "./kind.ts";
import { blockFaces, paintedOf, paintSupposed } from "./paint.ts";

const cube = (x: number, y: number, z: number) => ({ x, y, z });
const noBottom = blockFaces.filter((face) => face !== "bottom");
const block = (more: object) => ({
  block: { size: [3, 3, 3], paint: blockFaces, saw: true, ...more },
});
const cards = (...numbers: number[]) => numbers.map((number) => ({ number }));
const at = { version: 0, seed: "0" };

const read = (scene: unknown) => {
  const r = solids.read(scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errorsOf = (scene: unknown) => {
  const r = solids.read(scene);
  return r.ok ? [] : r.errors.map((e) => `${e.path}: ${e.message}`);
};

describe("the painted faces of a cube", () => {
  const size = { long: 4, wide: 3, high: 3 };

  test("are the block's it lies on that have paint", () => {
    expect(paintedOf(size, blockFaces, cube(0, 0, 0))).toEqual(["bottom", "back", "left"]);
    expect(paintedOf(size, blockFaces, cube(3, 2, 2))).toEqual(["top", "front", "right"]);
    expect(paintedOf(size, noBottom, cube(0, 0, 0))).toEqual(["back", "left"]);
    expect(paintedOf(size, blockFaces, cube(1, 1, 1))).toEqual([]);
  });

  test("counted on every size a block may have are the corners, the edges, the middles and inside", () => {
    let sizes = 0;
    for (let long = 2; long <= 6; long++)
      for (let wide = 2; wide <= 4; wide++)
        for (let high = 2; high <= 4; high++) {
          sizes++;
          const [a, b, c] = [long - 2, wide - 2, high - 2];
          const by = [a * b * c, 2 * (a * b + b * c + a * c), 4 * (a + b + c), 8];
          for (const [painted, value] of by.entries()) {
            const own = { size: [long, wide, high], paint: blockFaces };
            const scene = { block: own, box: cards(value), goal: { painted } };
            const { answer } = read(scene);
            expect(answer?.value, `${long} ${wide} ${high}: ${painted}`).toBe(value);
            expect(answer?.witness).toMatchObject({ whole: long * wide * high, painted: by });
          }
        }
    expect(sizes).toBe(45);
  });

  test("of a block with no paint on its bottom go by their places", () => {
    const scene = {
      block: { size: [3, 3, 3], label: "no paint below", paint: noBottom },
      box: cards(6, 9),
      goal: { painted: 1 },
    };
    expect(read(scene).answer).toMatchObject({
      thing: "9",
      witness: {
        places: {
          corners: [0, 0, 4, 4],
          edges: [0, 4, 8, 0],
          middles: [1, 5, 0, 0],
          inside: [1, 0, 0, 0],
        },
      },
    });
  });
});

describe("the reading of the paint", () => {
  test("takes the faces in order, and a label where one out of sight has none", () => {
    expect(errorsOf(block({}))).toEqual([]);
    expect(errorsOf(block({ paint: ["top", "bottom", "back", "left"] }))).toEqual([]);
    expect(errorsOf(block({ paint: noBottom }))).toEqual([
      '/block: the member "label" is missing: a face out of sight has no paint, which it tells',
    ]);
    expect(errorsOf(block({ paint: ["front", "top"], label: "two" }))).toEqual([
      "/block/paint: faces each once, in the order top, bottom, front, back, left, right",
    ]);
    expect(errorsOf(block({ paint: [] }))).toHaveLength(1);
    expect(errorsOf(block({ size: [3, 1, 3] }))).toEqual([
      "/block/paint: a block 2 cubes at least along each side",
    ]);
  });

  test("takes a block of any size drawn only whole, and one to saw of 64 cubes, one to lift of 36 at most", () => {
    const large = (more: object) =>
      errorsOf({ block: { size: [6, 3, 3], paint: blockFaces, ...more } });
    expect(large({})).toEqual([]);
    expect(large({ saw: true })).toEqual([]);
    expect(large({ size: [6, 4, 3], saw: true })).toEqual(["/block/size: 64 cubes at most"]);
    expect(large({ lift: true })).toEqual(["/block/size: 36 cubes at most"]);
    expect(errorsOf({ block: { size: [6, 3, 3] } })).toEqual(["/block/size: 36 cubes at most"]);
  });

  test("takes a colour of the paint, blue where none is named, and no tint beside one like it", () => {
    expect(read(block({})).block?.color).toBe("blue");
    expect(read(block({ color: "yellow" })).block?.color).toBe("yellow");
    expect(errorsOf({ ...block({ color: "red" }), suppose: true })).toEqual([]);
    for (const color of ["yellow", "orange"]) {
      expect(errorsOf({ ...block({ color }), suppose: true })).toEqual([
        `/suppose: none beside ${color} paint, which its amber tint would read as`,
      ]);
    }
    for (const color of ["white", "green"]) {
      expect(errorsOf(block({ color }))[0]).toMatch(/^\/block\/color: a colour of paint/);
    }
    expect(errorsOf({ block: { size: [3, 3, 3], color: "red" } })).toEqual([
      '/block: the member "paint" is missing: the colour is the paint\'s',
    ]);
  });

  test("takes it on a whole block alone, one to saw with no layers to lift", () => {
    expect(errorsOf(block({ holds: [[1, 1, 1]] }))[0]).toBe(
      "/block/holds: none: the block painted is whole",
    );
    expect(errorsOf(block({ lift: true }))).toEqual([
      "/block/lift: no layer lifted off a block sawn apart",
    ]);
    expect(errorsOf(block({ saw: false }))).toEqual(["/block/saw: true"]);
    expect(errorsOf({ block: { size: [3, 3, 3], saw: true } })).toEqual([
      '/block: the member "paint" is missing: a painted block is sawn',
    ]);
    expect(errorsOf({ ...block({}), suppose: false })).toEqual(["/suppose: true"]);
  });

  test("refuses a goal of more painted faces than a cube has", () => {
    const goal = { painted: 4 };
    expect(errorsOf({ ...block({}), box: cards(8), goal })).toEqual([
      "/goal/painted: a whole number from 0 to 3",
    ]);
  });
});

describe("the moves of a painted block", () => {
  const raw = {
    ...block({ paint: noBottom, label: "no paint below" }),
    box: cards(6, 9),
    goal: { painted: 1 },
    suppose: true,
  };
  const scene = read(raw);
  const play = (state: State, move: object) => solids.play(scene, state, move as never, at);
  const start = solids.start(scene);

  test("saw it apart and put it together, a supposition cleared", () => {
    const supposed = play(start, { suppose: { painted: [1], all: true } });
    expect(supposed).toMatchObject({ ok: true, state: { supposed: { painted: [1], all: true } } });
    const sawn = play(supposed.ok ? supposed.state : start, { saw: true });
    expect(sawn).toMatchObject({ ok: true, state: { supposed: null, sawn: true } });
    expect(play(sawn.ok ? sawn.state : start, { saw: true })).toMatchObject({
      ok: true,
      state: start,
    });
    expect(play(start, { saw: false })).toEqual({ ok: false, reason: "not-a-move" });
  });

  test("keep a supposition of every face with paint as one of the paint alone", () => {
    expect(paintSupposed(blockFaces, { painted: [0, 3], all: true })).toEqual({ painted: [0, 3] });
    expect(paintSupposed(noBottom, { painted: [0, 3], all: true })).toEqual({
      painted: [0, 3],
      all: true,
    });
    expect(paintSupposed(noBottom, { painted: [3, 0] })).toBe("not-a-count");
  });

  test("a state whose supposition no move lays is none of the scene's", () => {
    for (const supposed of [{ painted: [2, 1] }, { painted: [] }, { top: 1, front: 2 }, 7]) {
      expect(play({ ...start, supposed } as never, { saw: true })).toEqual({
        ok: false,
        reason: "not-a-state",
      });
    }
    expect(play({ ...start, sawn: 1 } as never, { saw: true })).toEqual({
      ok: false,
      reason: "not-a-state",
    });
  });

  test("leave a tint out of the graph, which answers at a state that has one", () => {
    const made = stateGraph(solids, raw, "0");
    if (!made.ok) throw new Error("no graph");
    const supposed = play(start, { suppose: { painted: [2] } });
    expect(made.graph.nodes).toHaveLength(6);
    expect(made.graph.at(supposed.ok ? supposed.state : start)?.index).toBe(0);
  });
});
