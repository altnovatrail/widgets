// What of a leaf is in sight under others, by its polygons: the shape itself where nothing covers it,
// its edge and the edges that cross it, two pieces where a band parts it, one side shared, a hole
// ringed round its edge and cut across in an outline, never more polygons or corners than an outline
// of the protocol has, crossings no two edges reckon alike; and the point clear for a label.
import { describe, expect, test } from "vitest";
import type { Box, Point } from "../frame.ts";
import { leafShape } from "./flatPile.ts";
import { clearest, edgesInSight, inSight } from "./flatSight.ts";

const box = (x: number, y: number, width: number, height: number): Box => ({ x, y, width, height });
const square = (b: Box): readonly Point[] => leafShape("rectangle", b);
const area = (polygon: readonly Point[]): number =>
  polygon.reduce((sum, a, i) => {
    const b = polygon[(i + 1) % polygon.length] as Point;
    return sum + (a.x * b.y - b.x * a.y) / 2;
  }, 0);
const areas = (polygons: readonly (readonly Point[])[]) => polygons.map((p) => Math.round(area(p)));

const LEAF = box(0, 0, 100, 60);

describe("what is in sight", () => {
  test("is the shape itself where nothing lies on it, and nothing where it is hidden whole", () => {
    for (const shape of ["rectangle", "circle", "triangle", "diamond", "hexagon"]) {
      const own = leafShape(shape, LEAF);
      expect(areas(inSight(own, LEAF, [])), shape).toEqual([Math.round(area(own))]);
      expect(inSight(own, LEAF, [square(box(-1, -1, 102, 62))]), shape).toEqual([]);
      expect(areas(inSight(own, LEAF, [square(box(200, 0, 9, 9))])), shape).toHaveLength(1);
    }
  });

  test("runs along the edges that cross it, by their corners alone", () => {
    expect(inSight(square(LEAF), LEAF, [square(box(60, 30, 80, 80))])).toEqual([
      [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 30 },
        { x: 60, y: 30 },
        { x: 60, y: 60 },
        { x: 0, y: 60 },
      ],
    ]);
  });

  test("is two pieces where a leaf parts it, and one side shared parts nothing", () => {
    expect(areas(inSight(square(LEAF), LEAF, [square(box(40, -5, 20, 90))]))).toEqual([2400, 2400]);
    // A leaf over its right half to the last pixel, and one beside it that only touches.
    expect(areas(inSight(square(LEAF), LEAF, [square(box(50, 0, 50, 60))]))).toEqual([3000]);
    expect(areas(inSight(square(LEAF), LEAF, [square(box(100, 0, 50, 60))]))).toEqual([6000]);
    // Two leaves over it that share a side hide what they hide together.
    expect(
      areas(inSight(square(LEAF), LEAF, [square(box(50, 0, 25, 60)), square(box(75, 0, 25, 60))])),
    ).toEqual([3000]);
    // Two pieces that meet in a corner are two.
    expect(
      areas(inSight(square(LEAF), LEAF, [square(box(0, 0, 50, 30)), square(box(50, 30, 50, 30))])),
    ).toEqual([1500, 1500]);
  });

  test("has a ring round a hole, and is cut in two across it where a leaf lies on its middle", () => {
    const hole = square(box(40, 20, 20, 20));
    // The leaf's edge clockwise and the hole's the other way, with no line between.
    expect(areas(edgesInSight(square(LEAF), [hole]))).toEqual([6000, -400]);
    expect(areas(inSight(square(LEAF), LEAF, [hole]))).toEqual([2800, 2800]);
    // Two holes, the second in one of the halves.
    const two = inSight(square(LEAF), LEAF, [hole, square(box(10, 10, 10, 10))]);
    expect(areas(two).reduce((a, b) => a + b, 0)).toBe(5500);
    expect(two).toHaveLength(3);
  });

  test("joins the ends of edges that reckon their crossing apart, on every shape at every place", () => {
    const side = 40;
    const over = (x: number, y: number, w: number, h: number): Box =>
      box(x * side + 3, y * side + 3, w * side - 6, h * side - 6);
    const shapes = ["rectangle", "circle", "triangle", "diamond", "hexagon"];
    // A square's corner on a leaf, and a leaf's on it: one piece in sight each time, by its corners.
    for (const under of shapes) {
      for (const upper of shapes) {
        const b = over(0, 0, 4, 4);
        const seen = inSight(leafShape(under, b), b, [leafShape(upper, over(3, 0, 2, 4))]);
        expect(seen.length, `${under} ${upper}`).toBeLessThanOrEqual(3);
        const whole = area(leafShape(under, b));
        expect(areas(seen).reduce((x, y) => x + y, 0)).toBeGreaterThan(whole / 2);
      }
    }
  });

  test("has a point clear of its edges for a label, in the largest of its pieces", () => {
    const [x, y] = [50, 30];
    const middle = clearest([square(LEAF)]);
    expect(Math.abs((middle as Point).x - x)).toBeLessThan(22);
    expect(Math.abs((middle as Point).y - y)).toBeLessThan(3);
    const parted = inSight(square(LEAF), LEAF, [square(box(20, -5, 20, 90))]);
    expect((clearest(parted) as Point).x).toBeGreaterThan(40);
    expect(clearest([])).toBeUndefined();
    const tiny = square(box(0, 0, 1, 1));
    expect(clearest([tiny])).toEqual(tiny[0]);
  });

  test("keeps to an outline's 16 polygons, the largest, and 32 corners, the flattest left out", () => {
    const wide = box(0, 0, 400, 400);
    const bands = Array.from({ length: 18 }, (_, i) => square(box(10 + i * 21, -5, 10, 410)));
    const parted = inSight(square(wide), wide, bands);
    expect(parted).toHaveLength(16);
    const round = leafShape("circle", wide);
    const bites = [box(-150, 100, 200, 200), box(350, 100, 200, 200), box(100, -150, 200, 200)];
    const [bitten, ...more] = inSight(
      round,
      wide,
      bites.map((b) => leafShape("circle", b)),
    );
    expect(more).toEqual([]);
    expect(bitten).toHaveLength(32);
    const whole = area(round);
    expect(area(bitten ?? [])).toBeLessThan(whole);
    expect(area(bitten ?? [])).toBeGreaterThan(whole * 0.8);
  });
});
