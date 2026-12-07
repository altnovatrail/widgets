// The geometry of a piece and of a stretch: the largest upright square a shape holds — a square, a
// long shape, a triangle on its side and on its corner, a shape that is not convex and one whose
// box's middle lies outside it, a shape of no area —; a shape of more corners than the protocol
// gives a polygon cut into polygons that share sides alone; and the band along a stretch.
import { describe, expect, test } from "vitest";
import { inside, twiceArea } from "../../kinds/dots/pieces.ts";
import { outlineProblems } from "../../template/outline.ts";
import { boxAround, type Point } from "../frame.ts";
import { band, innerSquare, MOST_CORNERS, withinCorners } from "./geometry.ts";

const polygon = (...corners: readonly (readonly [number, number])[]): Point[] =>
  corners.map(([x, y]) => ({ x, y }));

/** The corners of a box, drawn in by a hair, which lie inside a shape that holds the box. */
const cornersIn = (box: { x: number; y: number; width: number; height: number }): Point[] =>
  polygon(
    [box.x + 0.01, box.y + 0.01],
    [box.x + box.width - 0.01, box.y + 0.01],
    [box.x + box.width - 0.01, box.y + box.height - 0.01],
    [box.x + 0.01, box.y + box.height - 0.01],
  );

describe("the largest upright square a shape holds", () => {
  test("is a square whole, found at once", () => {
    expect(innerSquare(polygon([10, 20], [110, 20], [110, 120], [10, 120]))).toEqual({
      x: 10,
      y: 20,
      width: 100,
      height: 100,
    });
  });

  test("is as high as a long shape, in its middle", () => {
    expect(innerSquare(polygon([0, 0], [200, 0], [200, 50], [0, 50]))).toEqual({
      x: 75,
      y: 0,
      width: 50,
      height: 50,
    });
  });

  test("stands in the square corner of a triangle, half its sides", () => {
    const square = innerSquare(polygon([0, 0], [100, 0], [0, 100]));
    expect(square.width).toBeGreaterThan(49.5);
    expect(square.width).toBeLessThanOrEqual(50);
    expect(square.x).toBeLessThan(0.5);
    expect(square.y).toBeLessThan(0.5);
  });

  test("stands on the base of a triangle, by its base and height", () => {
    // A base of 86.67 and a height of 195, as the middle piece of the lesson's key on a phone.
    const square = innerSquare(polygon([130, 0], [173.33, 195], [86.67, 195]));
    const exact = (86.66 * 195) / (86.66 + 195);
    expect(square.width).toBeGreaterThan(exact - 0.5);
    expect(square.width).toBeLessThanOrEqual(exact + 0.01);
    expect(square.y + square.height).toBeCloseTo(195, 0);
  });

  test("is found to the precision asked", () => {
    const shape = polygon([0, 0], [100, 0], [0, 100]);
    expect(innerSquare(shape, 0.01).width).toBeGreaterThan(49.98);
    expect(innerSquare(shape, 8).width).toBeGreaterThan(34);
  });

  test("lies inside a shape that is not convex, in its widest arm", () => {
    // An L: an arm of 40 across the top, one of 60 down the left.
    const shape = polygon([0, 0], [120, 0], [120, 40], [60, 40], [60, 150], [0, 150]);
    const square = innerSquare(shape);
    expect(square.width).toBeGreaterThan(59.5);
    expect(square.width).toBeLessThanOrEqual(60);
    for (const corner of cornersIn(square)) expect(inside(corner, shape)).toBe(true);
  });

  test("is found where the middle of the shape's box lies outside the shape", () => {
    // A U: two arms of 30 and a bar of 30 under a notch.
    const shape = polygon([0, 0], [30, 0], [30, 60], [60, 60], [60, 0], [90, 0], [90, 90], [0, 90]);
    expect(inside({ x: 45, y: 45 }, shape)).toBe(false);
    const square = innerSquare(shape);
    expect(square.width).toBeGreaterThan(29.5);
    expect(square.width).toBeLessThanOrEqual(30);
    for (const corner of cornersIn(square)) expect(inside(corner, shape)).toBe(true);
  });

  test("has no side in a shape of no area", () => {
    expect(innerSquare(polygon([0, 5], [10, 5], [20, 5])).width).toBe(0);
    expect(innerSquare(polygon([0, 0], [10, 10], [20, 20])).width).toBe(0);
  });
});

describe("a shape as polygons of the protocol", () => {
  /** A ring of teeth: so many along the top, as many less two along the bottom, clockwise. */
  const teeth = (along: number): Point[] => [
    ...Array.from({ length: along }, (_, i) => ({ x: i, y: i % 2 === 0 ? 0 : 3 })),
    ...Array.from({ length: (along + 1) / 2 }, (_, j) => ({
      x: along - 1 - 2 * j,
      y: j % 2 === 0 ? 20 : 24,
    })),
  ];

  test("is itself where it has no more corners than a polygon may", () => {
    const shape = teeth(21);
    expect(shape).toHaveLength(MOST_CORNERS);
    expect(withinCorners(shape)).toEqual([shape]);
  });

  test("is cut into polygons that share sides alone and cover it", () => {
    const shape = teeth(25);
    expect(shape).toHaveLength(38);
    const polygons = withinCorners(shape);
    expect(polygons).toHaveLength(7);
    expect(polygons[0]).toHaveLength(MOST_CORNERS);
    for (const ear of polygons.slice(1)) expect(ear).toHaveLength(3);
    expect(outlineProblems("piece-1", boxAround(shape, 0), polygons)).toEqual([]);
    const area = polygons.reduce((sum, p) => sum + twiceArea(p), 0);
    expect(area).toBe(twiceArea(shape));
    // Each polygon runs clockwise, as the shape does.
    for (const p of polygons) expect(twiceArea(p)).toBeGreaterThan(0);
  });

  test("cuts no ear that holds another corner, on its side either", () => {
    // A square with a notch to its middle: the notch's corner lies on the side that would cut
    // off either of the first two corners, so the third is the first ear.
    const shape = polygon([0, 0], [40, 0], [40, 40], [20, 20], [0, 40]);
    const polygons = withinCorners(shape, 4);
    expect(polygons).toEqual([
      polygon([0, 0], [40, 0], [20, 20], [0, 40]),
      polygon([40, 0], [40, 40], [20, 20]),
    ]);
    expect(outlineProblems("piece-1", boxAround(shape, 0), polygons)).toEqual([]);
    expect(polygons.reduce((sum, p) => sum + twiceArea(p), 0)).toBe(twiceArea(shape));
  });
});

describe("a shape of no area", () => {
  test("has no ear, and is left as it is", () => {
    const flat = polygon([0, 0], [10, 0], [20, 0], [30, 0]);
    expect(withinCorners(flat, 3)).toEqual([flat]);
  });
});

describe("the band along a stretch", () => {
  test("lies half its width to each side of a stretch across, clockwise", () => {
    expect(band({ x: 10, y: 50 }, { x: 90, y: 50 }, 12)).toEqual(
      polygon([10, 44], [90, 44], [90, 56], [10, 56]),
    );
  });

  test("turns with a slanted stretch, as long as it and as wide as asked", () => {
    const corners = band({ x: 0, y: 0 }, { x: 30, y: 40 }, 12);
    expect(corners).toHaveLength(4);
    expect(twiceArea(corners) / 2).toBeCloseTo(50 * 12, 9);
    const [a, b, c] = corners as [Point, Point, Point, Point];
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeCloseTo(50, 9);
    expect(Math.hypot(c.x - b.x, c.y - b.y)).toBeCloseTo(12, 9);
  });
});
