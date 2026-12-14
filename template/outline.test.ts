// What the test host holds a part's outline to beyond its schema.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { parse } from "yaml";
import type { Part, Point } from "../shell/messages.ts";
import { outlineProblems, overlap } from "./outline.ts";

const square = (x: number, y: number, side = 10): Point[] => [
  { x, y },
  { x: x + side, y },
  { x: x + side, y: y + side },
  { x, y: y + side },
];

// An L of three squares of 10: two along the bottom, one above the left.
const ell = (x: number, y: number): Point[] => [
  { x, y },
  { x: x + 10, y },
  { x: x + 10, y: y + 10 },
  { x: x + 20, y: y + 10 },
  { x: x + 20, y: y + 20 },
  { x, y: y + 20 },
];

describe("two polygons", () => {
  test("overlap where their insides share an area", () => {
    expect(overlap(square(0, 0), square(0, 0))).toBe(true);
    expect(overlap(square(0, 0), square(5, 5))).toBe(true);
    expect(overlap(square(0, 0, 30), square(10, 10))).toBe(true);
    expect(overlap(square(10, 10), square(0, 0, 30))).toBe(true);
    // A thin cross: no corner of either lies inside the other.
    const upright = [
      { x: 4, y: -10 },
      { x: 6, y: -10 },
      { x: 6, y: 20 },
      { x: 4, y: 20 },
    ];
    expect(overlap(square(0, 0), upright)).toBe(true);
    expect(overlap(ell(0, 0), square(10, 0, 5))).toBe(false);
    expect(overlap(ell(0, 0), square(8, 2, 5))).toBe(true);
  });

  test("do not overlap where they share a side, a corner, or nothing", () => {
    expect(overlap(square(0, 0), square(10, 0))).toBe(false);
    expect(overlap(square(0, 0), square(10, 10))).toBe(false);
    expect(overlap(square(0, 0), square(3, 10, 4))).toBe(false);
    expect(overlap(square(0, 0), square(40, 40))).toBe(false);
    // The square that fills the notch of an L.
    expect(overlap(ell(0, 0), square(10, 0))).toBe(false);
    // A side shared by two faces of a cube, drawn slanting.
    const front = [
      { x: 0, y: 3 },
      { x: 7, y: 3 },
      { x: 7, y: 10 },
      { x: 0, y: 10 },
    ];
    const top = [
      { x: 0, y: 3 },
      { x: 3, y: 0 },
      { x: 10, y: 0 },
      { x: 7, y: 3 },
    ];
    const side = [
      { x: 7, y: 3 },
      { x: 10, y: 0 },
      { x: 10, y: 7 },
      { x: 7, y: 10 },
    ];
    expect([overlap(front, top), overlap(front, side), overlap(top, side)]).toEqual([
      false,
      false,
      false,
    ]);
  });
});

describe("a part's outline", () => {
  test("of spec's example, a building drawn in depth, keeps the protocol", () => {
    const example = parse(
      readFileSync(
        new URL(
          "../widget-protocol/examples/to-host/valid/parts-notification-3.yaml",
          import.meta.url,
        ),
        "utf8",
      ),
    ) as { params: { parts: Part[] } };
    for (const { id, box, outline } of example.params.parts) {
      expect(outline).toBeDefined();
      expect(outlineProblems(id, box, outline ?? [])).toEqual([]);
    }
  });

  test("names a polygon off its box, one of no area, and two that overlap", () => {
    const box = { x: 0, y: 0, width: 20, height: 20 };
    const flat = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 20, y: 0 },
    ];
    expect(outlineProblems("a", box, [square(0, 0), square(15, 15), flat, square(5, 5)])).toEqual([
      "part a: polygons 0 and 3 of its outline overlap",
      "part a: polygon 1 of its outline leaves its box",
      "part a: polygon 2 of its outline has no area",
    ]);
  });

  test("names a polygon whose sides cross, a bow tie, and takes a polygon that is not convex", () => {
    const box = { x: 0, y: 0, width: 20, height: 20 };
    const bowTie = [
      { x: 0, y: 0 },
      { x: 10, y: 10 },
      { x: 10, y: 0 },
      { x: 0, y: 16 },
    ];
    expect(outlineProblems("a", box, [bowTie])).toEqual([
      "part a: polygon 0 of its outline crosses itself",
    ]);
    expect(outlineProblems("a", box, [ell(0, 0)])).toEqual([]);
  });

  test("holds a corner within its box as the platform's host adds its sides, a corner off it by the rounding alone named", () => {
    const box = { x: 0.1, y: 0.2, width: 0.3, height: 0.4 };
    const corners = [
      { x: 0.1, y: 0.2 },
      { x: 0.1 + 0.3, y: 0.2 },
      { x: 0.1 + 0.3, y: 0.2 + 0.4 },
    ];
    expect(outlineProblems("a", box, [corners])).toEqual([]);
    // 0.1 + 0.2 is a hair past 0.3 in floating point.
    const past = { x: 0, y: 0, width: 0.3, height: 1 };
    const hair = [
      { x: 0, y: 0 },
      { x: 0.1 + 0.2, y: 0 },
      { x: 0, y: 1 },
    ];
    expect(outlineProblems("a", past, [hair])).toEqual([
      "part a: polygon 0 of its outline leaves its box",
    ]);
  });
});
