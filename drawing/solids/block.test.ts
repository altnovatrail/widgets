// A block of cubes drawn in depth: what of it is in sight told apart into its layers, its cubes and
// its cuts, which share no point; a cut taken still touched where it stood, and shaded; the room the
// same whatever is taken or lifted, and the layer on the table in its place; no polygon with a hole
// in it; the glass box in front of what stands in it; and the edge, as large as the room lets it.
import { describe, expect, test } from "vitest";
import type { Block } from "../../kinds/solids/block.ts";
import { solids } from "../../kinds/solids/index.ts";
import type { Triangle } from "../../kinds/solids/sight.ts";
import type { Point } from "../frame.ts";
import { type BlockNow, blockEdge, blockUnits, layBlock, outlined } from "./block.ts";
import { SIZES } from "./sizes.ts";
import { named } from "./vectors.fixture.ts";

const block = (of: unknown): Block => {
  const r = solids.read({ block: of });
  if (!r.ok || r.scene.block === null) throw new Error(JSON.stringify(r));
  return r.scene.block;
};
const fork = named("views-3-fork").block as Block;
const every = named("solids-block-cases").block as Block;
const start: BlockNow = { taken: [], lifted: [] };
const lay = (of: Block, now: BlockNow = start, cube = 40) =>
  layBlock(of, now, { cube, arrow: null }, { x: 10, y: 20 });

/** The area of polygons, in squares of a side. */
const area = (faces: readonly (readonly Point[])[], side = 40) =>
  faces.reduce((sum, points) => {
    const twice = points.reduce((t, p, i) => {
      const q = points[(i + 1) % points.length] as Point;
      return t + p.x * q.y - q.x * p.y;
    }, 0);
    return sum + Math.abs(twice) / 2;
  }, 0) /
  side ** 2;
const areas = (regions: readonly { readonly faces: readonly (readonly Point[])[] }[]) =>
  regions.reduce((sum, r) => sum + area(r.faces), 0);

describe("a block", () => {
  test("shows its front whole, its top and its right side slanted to half", () => {
    const laid = lay(block({ size: [4, 3, 2] }));
    // 4 × 2 of the front, 4 × 3 of the top and 3 × 2 of the right side, each half as deep.
    expect(areas(laid.layers)).toBeCloseTo(8 + 6 + 3);
    expect(areas(laid.cubes)).toBeCloseTo(17);
    expect(laid.layers.map((l) => l.cubes)).toEqual([12, 12]);
    expect(laid.box).toEqual({ x: 10, y: 20, width: 40 * 5.5, height: 40 * 3.5 });
  });

  test("parts what is in sight between its layers and its cuts, whatever is taken", () => {
    for (const taken of [[], ["front"], ["side"], ["front", "side"]]) {
      const laid = lay(fork, { taken, lifted: [] });
      expect(laid.cuts.map((c) => [c.cut, c.taken])).toEqual([
        ["front", taken.includes("front")],
        ["side", taken.includes("side")],
      ]);
      // A mouth on the front is a whole square, one on the right side half of one.
      expect(area(laid.cuts[0]?.faces ?? [])).toBeCloseTo(1);
      expect(area(laid.cuts[1]?.faces ?? [])).toBeCloseTo(0.5);
      expect(laid.layers.map((l) => l.cubes)).toEqual([
        12,
        12 -
          (taken.includes("front") ? 3 : 0) -
          (taken.includes("side") ? 4 : 0) +
          (taken.length === 2 ? 1 : 0),
        12,
      ]);
      const hollow = laid.figures.filter((f) => f.look === "hollow");
      expect(hollow).toHaveLength(taken.length);
    }
  });

  test("keeps every cut a part whatever is taken or lifted, a hole before what stands behind it", () => {
    const behind = [
      [2, 3, 3],
      [3, 2, 3],
      [3, 3, 2],
    ];
    const of = block({
      size: [3, 3, 3],
      lift: true,
      cuts: [
        { id: "a", cubes: behind },
        { id: "b", cubes: [[3, 3, 3]] },
        { id: "c", cubes: [[3, 1, 3]] },
      ],
    });
    const hole = (now: BlockNow) => area(lay(of, now).cuts.find((c) => c.cut === "b")?.faces ?? []);
    for (const lifted of [[], [2], [3], [2, 3]])
      for (let set = 0; set < 8; set++) {
        const taken = ["a", "b", "c"].filter((_, i) => (set >> i) % 2 === 1);
        const laid = lay(of, { taken, lifted });
        expect(
          laid.cuts.map((c) => c.cut),
          taken.join(),
        ).toEqual(["a", "b", "c"]);
      }
    // The corner's cube shows its front, its top and its right side.
    expect(hole({ taken: ["b"], lifted: [] })).toBeCloseTo(2);
  });

  test("tints the cubes of a cut until it is taken", () => {
    const tinted = (taken: string[]) =>
      lay(fork, { taken, lifted: [] }).figures.filter((f) => f.look.endsWith(" to-cut")).length;
    expect(tinted([])).toBe(2);
    // The other tunnel's mouth, and its cube at the far side, seen through the hole.
    expect(tinted(["front"])).toBe(2);
    expect(tinted(["front", "side"])).toBe(0);
  });

  test("keeps its room and the layer on the table as its layers rise, their cubes drawn by the state", () => {
    const flat = lay(every);
    const ground = (now: BlockNow) => {
      const cubes = lay(every, now).cubes.filter((c) => c.cube.z === 0);
      return new Map(cubes.map((c) => [c.id, c.box.y + c.box.height]));
    };
    for (const lifted of [[2], [3], [2, 3]]) {
      const now = { taken: [], lifted };
      const laid = lay(every, now);
      expect(laid.box).toEqual(flat.box);
      expect(laid.layers.map((l) => l.lifted)).toEqual([1, 2, 3].map((l) => lifted.includes(l)));
      for (const { box } of [...laid.layers, ...laid.cuts, ...laid.cubes]) {
        expect(box.x).toBeGreaterThanOrEqual(laid.box.x - 0.01);
        expect(box.y).toBeGreaterThanOrEqual(laid.box.y - 0.01);
        expect(box.x + box.width).toBeLessThanOrEqual(laid.box.x + laid.box.width + 0.01);
        expect(box.y + box.height).toBeLessThanOrEqual(laid.box.y + laid.box.height + 0.01);
      }
      for (const [id, foot] of ground(start)) {
        if (id.includes("-3-1") || id.startsWith("cube-4"))
          expect(ground(now).get(id), id).toBeCloseTo(foot);
      }
      expect(laid.layers.find((l) => l.lifted)?.box.y).toBeLessThan(
        flat.layers.find((l) => lifted.includes(l.level))?.box.y ?? 0,
      );
    }
  });

  test("keeps room for the layers that lift alone, so its cubes are larger", () => {
    const size = [4, 3, 3];
    const [none, top, all] = [undefined, [3], true].map((lift) =>
      block(lift === undefined ? { size } : { size, lift }),
    ) as [Block, Block, Block];
    expect(blockUnits(none).height).toBe(4.5);
    expect(blockUnits(top).height).toBe(6.5);
    expect(blockUnits(all).height).toBe(8.5);
    expect(blockEdge(top, SIZES.phone, 282)).toBe(SIZES.phone.cube);
    expect(blockEdge(all, SIZES.phone, 282)).toBeLessThan(SIZES.phone.cube);
    const laid = lay(top, { taken: [], lifted: [3] });
    expect(laid.box).toEqual(lay(top).box);
    // The layer lifted reaches the room's top and no further.
    expect(Math.min(...laid.layers.map((l) => l.box.y))).toBeCloseTo(laid.box.y);
  });

  test("stands in a glass box, whose front lies over its cubes", () => {
    const boxed = named("views-3-box-to-fill").block as Block;
    const looks = lay(boxed).figures.map((f) => f.look);
    const { long, wide, high } = boxed;
    expect(looks.filter((l) => l === "floor")).toHaveLength(long * wide);
    expect(looks.filter((l) => l === "floor glass-wall")).toHaveLength(long * high + wide * high);
    expect(looks.slice(-3)).toEqual(["glass", "glass", "glass"]);
    expect(looks.indexOf("glass")).toBeGreaterThan(looks.lastIndexOf("cube-right"));
  });

  test("holds the arrow in its room", () => {
    const { arrow } = SIZES.phone;
    const laid = layBlock(
      fork,
      start,
      { cube: 26, arrow: { sizes: arrow, word: "Front" } },
      { x: 0, y: 0 },
    );
    expect(laid.arrow?.y).toBeGreaterThan(26 * blockUnits(fork).height);
    expect((laid.arrow?.y ?? 0) + (laid.arrow?.height ?? 0)).toBeCloseTo(laid.box.height);
  });

  test("is as large as the panel's cubes, or smaller where its height or the width asks it", () => {
    const small = block({ size: [2, 2, 1] });
    expect(blockEdge(small, SIZES.phone, 282)).toBe(26);
    expect(blockEdge(small, SIZES.phone, 60)).toBe(20);
    const high = block({ size: [3, 3, 4], lift: true });
    const edge = blockEdge(high, SIZES.phone, 282);
    expect(edge * blockUnits(high).height).toBeCloseTo(SIZES.phone.blockHeight);
  });
});

describe("the outline of small triangles", () => {
  /** The two triangles of a square of the grid. */
  const square = (i: number, j: number): Triangle[] =>
    [
      [i, j, 0],
      [i, j, 1],
    ] as unknown as Triangle[];

  test("goes round a hole in two polygons, none with a hole in it", () => {
    const ring = [0, 1, 2].flatMap((i) =>
      [0, 1, 2].flatMap((j) => (i === 1 && j === 1 ? [] : square(i, j))),
    );
    const loops = outlined(ring);
    expect(loops).toHaveLength(2);
    const faces = loops.map((loop) => loop.map(([x, y]) => ({ x, y })));
    expect(area(faces, 1)).toBeCloseTo(8);
    expect(outlined(ring.concat(square(1, 1)))).toHaveLength(1);
  });
});
