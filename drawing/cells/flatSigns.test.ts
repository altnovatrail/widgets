// The signs and holes of the flat panel of cells: a point and a figure of the square of 100 by 100
// mirrored and turned, a sun that each of the card's eight lies lays otherwise, a shape and a round
// hole, a sign's and a hole's stamp in its box, and a dot at the brief's size.
import { describe, expect, test } from "vitest";
import { circle, path, rect } from "../line/shapes.ts";
import {
  dotFigure,
  dotRadius,
  HOLE_INSET,
  holeFigures,
  holeStamp,
  laidSign,
  signFigures,
  signStamp,
  turnedFigure,
  turnedPoint,
} from "./flatSigns.ts";

describe("a point of the square", () => {
  test("goes round the way clock hands go, after its mirror", () => {
    expect(turnedPoint([50, 0], 1, false)).toEqual([100, 50]);
    expect(turnedPoint([50, 0], 2, false)).toEqual([50, 100]);
    expect(turnedPoint([20, 10], 0, true)).toEqual([80, 10]);
    expect(turnedPoint([20, 10], 1, true)).toEqual([90, 80]);
    expect(turnedPoint([20, 10], 4, false)).toEqual([20, 10]);
  });
});

describe("a figure of the square", () => {
  test("turns a circle's centre and every point of a path, and leaves other figures", () => {
    expect(turnedFigure(circle("c", 50, 10, 4), 1, false)).toEqual(circle("c", 90, 50, 4));
    expect(turnedFigure(path("p", "M10 20 L30 40 Q50 60 70 80 Z"), 0, true)).toEqual(
      path("p", "M90 20 L70 40 Q50 60 30 80 Z"),
    );
    const square = rect("r", 10, 10, 80, 80);
    expect(turnedFigure(square, 1, false)).toBe(square);
    expect(turnedFigure(circle("c", 1, 2, 3), 0, false)).toEqual(circle("c", 1, 2, 3));
  });
});

describe("a sign", () => {
  test("is a sun of rays, a disc and a face, or a shape of a line's", () => {
    expect(signFigures("sun").map((f) => f.look)).toEqual([
      "sun-ray",
      "sun",
      "sun-eye",
      "sun-eye",
      "sun-smile",
    ]);
    for (const sign of ["star", "heart", "diamond", "square", "cross"] as const) {
      expect(signFigures(sign).map((f) => f.look)).toEqual(["shape"]);
    }
  });

  test("lays a square and a cross alike on every layer", () => {
    const points = (sign: "square" | "cross", turned: number) =>
      laidSign({ sign, turned, mirrored: true }).map((drawn) =>
        "d" in drawn ? (drawn.d.match(/\d+ \d+/g) ?? []).sort((a, b) => (a < b ? -1 : 1)) : drawn,
      );
    for (const sign of ["square", "cross"] as const) {
      for (const turned of [1, 2, 3]) {
        expect(points(sign, turned)).toEqual(points(sign, 0));
      }
    }
  });

  test("lays a sun apart in each of the eight ways it may lie", () => {
    const ways = [0, 1, 2, 3].flatMap((turned) =>
      [false, true].map((mirrored) =>
        JSON.stringify(
          laidSign({
            sign: "sun",
            ...(turned === 0 ? {} : { turned }),
            ...(mirrored ? { mirrored: true } : {}),
          }),
        ),
      ),
    );
    expect(new Set(ways).size).toBe(8);
    expect(laidSign({})).toEqual([]);
  });

  test("is stamped in its box under its look", () => {
    const box = { x: 1, y: 2, width: 30, height: 30 };
    expect(signStamp({ sign: "star" }, box)).toMatchObject({ look: "flat-sign star", box });
    expect(signStamp({}, box).look).toBe("flat-sign");
  });
});

describe("a hole", () => {
  test("is its sign's shape, or round where it names none", () => {
    expect(holeFigures({})).toEqual([circle("shape", 50, 50, 34)]);
    expect(holeFigures({ sign: "heart", turned: 2 })).toEqual(
      laidSign({ sign: "heart", turned: 2 }),
    );
  });

  test("lies a little inside its cell", () => {
    const stamp = holeStamp({ sign: "star" }, { x: 0, y: 0, width: 50, height: 50 });
    expect(stamp.look).toBe("flat-hole");
    expect(stamp.box).toEqual({
      x: 50 * HOLE_INSET,
      y: 50 * HOLE_INSET,
      width: 50 - 100 * HOLE_INSET,
      height: 50 - 100 * HOLE_INSET,
    });
  });
});

describe("a dot", () => {
  test("is 12 CSS px across on a square of 56, as the brief measures, and never under 3", () => {
    expect(2 * dotRadius(56)).toBe(12);
    expect(dotRadius(4)).toBe(1.5);
    // More of a small picture's square, up to 8 across, and the share alone on a larger one.
    expect([21, 28, 40].map(dotRadius)).toEqual([3, 4, 4.5]);
    expect(dotFigure("red", 10, 20, 56)).toEqual(circle("flat-dot red", 10, 20, 6));
  });
});
