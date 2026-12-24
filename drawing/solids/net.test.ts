// A net laid on the sheet and the cube beside it: each square in its place with its look, the face
// it stands on by the squares folded, two on one face ringed on both; the cube's six faces, which
// share no point, within its room, the square on the table the bottom one; a net and its cube side
// by side at 390 px; and the shapes and the cubes of the row of options within their cells, a cube
// clear of its letter.
import { describe, expect, test } from "vitest";
import { isFolded, type Net } from "../../kinds/solids/net.ts";
import type { Box, Point } from "../frame.ts";
import { layout } from "./layout.ts";
import {
  type Figure,
  foldSize,
  layFold,
  layNet,
  looked,
  netSize,
  PAINTED_UNIT,
  paintedEdge,
  paintedFigures,
  shapeFigures,
} from "./net.ts";
import { SIZES } from "./sizes.ts";
import { boundsOf, named, within } from "./vectors.fixture.ts";

const s = SIZES.phone;
const key = named("nets-3-key").net as Net;
const wrong = named("nets-3-no-net").net as Net;
const at = { x: 8, y: 8 };
const looks = (figures: readonly Figure[], look: string) => figures.filter((f) => f.look === look);

/** Every square folded that can be, in an order that stands. */
function allOf(net: Net): string[] {
  let folded: string[] = [];
  for (let i = 0; i < 5; i++)
    for (const { id } of net.squares) {
      if (id === net.bottom || folded.includes(id)) continue;
      const next = net.squares.map((q) => q.id).filter((q) => q === id || folded.includes(q));
      if (isFolded(net, next)) folded = next;
    }
  return folded;
}

describe("the sheet", () => {
  test("lays each square in its place, the bottom's alone on a face at the start", () => {
    const laid = layNet(key, [], s, at);
    for (const { square, box, face } of laid.squares) {
      expect(box).toEqual({
        x: 8 + square.column * 28,
        y: 8 + square.row * 28,
        width: 28,
        height: 28,
      });
      expect(face).toBe(square.id === key.bottom ? "bottom" : null);
    }
    expect(laid.box).toEqual({ ...at, ...netSize(key, s) });
    expect(looks(laid.figures, "net-square on-table")).toHaveLength(1);
    expect(looks(laid.figures, "net-square")).toHaveLength(5);
  });

  test("fades a square folded, and closes with a square on every face", () => {
    const folded = allOf(key);
    expect(folded).toHaveLength(5);
    const laid = layNet(key, folded, s, at);
    expect(new Set(laid.squares.map((q) => q.face)).size).toBe(6);
    expect(laid.squares.some((q) => q.twice)).toBe(false);
    expect(looks(laid.figures, "net-square folded")).toHaveLength(5);
    expect(looks(laid.figures, "thing folded")).toHaveLength(5);
    expect(looks(laid.figures, "ring")).toHaveLength(0);
  });

  test("rings two squares on one face, on the sheet and on the cube", () => {
    const laid = layNet(wrong, allOf(wrong), s, at);
    expect(laid.squares.filter((q) => q.twice)).toHaveLength(2);
    expect(looks(laid.figures, "ring")).toHaveLength(2);
    const cube = layFold(laid, s, at);
    expect(cube.faces.map((f) => f.squares.length).sort()).toEqual([0, 1, 1, 1, 1, 2]);
    expect(looks(cube.figures, "ring")).toHaveLength(1);
    expect(looks(cube.figures, "fold-open")).toHaveLength(1);
  });
});

describe("the cube beside the sheet", () => {
  /** The corners of a polygon as its path writes them. */
  const cornersOf = (d: string): Point[] =>
    [...d.matchAll(/([\d.-]+) ([\d.-]+)/g)].map(([, x, y]) => ({ x: Number(x), y: Number(y) }));
  /** Whether a point lies within a polygon, off its sides. */
  const inside = (points: readonly Point[], p: Point) =>
    points.reduce((on, a, i) => {
      const b = points[(i + 1) % points.length] as Point;
      return a.y > p.y !== b.y > p.y && p.x < a.x + ((p.y - a.y) / (b.y - a.y)) * (b.x - a.x)
        ? !on
        : on;
    }, false);

  test("shows six faces within its room that share no point, at both sizes", () => {
    for (const sizes of [SIZES.phone, SIZES.ipad]) {
      const cube = layFold(layNet(key, [], sizes, at), sizes, at);
      const faces = cube.figures.flatMap((f) =>
        f.el === "path" && (f.look === "fold-open" || f.look === "fold-face")
          ? [cornersOf(f.d)]
          : [],
      );
      expect(faces).toHaveLength(6);
      const { width, height } = foldSize(sizes);
      expect(cube.box).toEqual({ ...at, width, height });
      const all = faces.flat();
      expect(Math.min(...all.map((p) => p.x))).toBeCloseTo(at.x);
      expect(Math.max(...all.map((p) => p.x))).toBeCloseTo(at.x + width);
      expect(Math.min(...all.map((p) => p.y))).toBeCloseTo(at.y);
      expect(Math.max(...all.map((p) => p.y))).toBeCloseTo(at.y + height);
      for (let x = at.x + 0.7; x < at.x + width; x += 1.9)
        for (let y = at.y + 0.3; y < at.y + height; y += 1.7) {
          const on = faces.filter((points) => inside(points, { x, y }));
          expect(on.length, `${x} ${y}`).toBeLessThanOrEqual(1);
        }
    }
  });

  test("stands beside the sheet at 390 px, a net of five columns too", () => {
    for (const file of ["nets-3-key", "nets-3-fork", "nets-3-row-of-four", "solids-net-cases"]) {
      const scene = named(file);
      const l = layout(scene, 298, "ru");
      if (l.net === null || l.net.fold === null) continue;
      const cube: Box = { ...l.net.fold, ...foldSize(l.sizes) };
      expect(cube.x, file).toBeGreaterThan(l.net.laid.box.x + l.net.laid.box.width);
      expect(cube.x + cube.width, file).toBeLessThanOrEqual(298);
    }
  });
});

describe("the row of options", () => {
  test("holds a square's picture, a shape and a cube within a cell", () => {
    const cell = { x: 0, y: 0, width: 56, height: 56 };
    for (const f of looked({ picture: "star" }, cell, 4)) {
      const box = f.el === "stamp" ? f.box : boundsOf(f);
      expect(within(box, cell)).toBe(true);
    }
    const shape = { columns: 4, rows: 3, squares: key.squares };
    const laid = shapeFigures(shape, 12, { x: 4, y: 10 });
    expect(laid).toHaveLength(6);
    const cube = paintedFigures({ top: "red", front: "blue", right: "green" }, 30, { x: 2, y: 2 });
    const room = { x: 2, y: 2, width: 30 * PAINTED_UNIT.width, height: 30 * PAINTED_UNIT.height };
    for (const f of cube) if (f.el === "path") expect(within(boundsOf(f), room)).toBe(true);
    expect(looks(cube, "fold-edge")).toHaveLength(3);
  });

  test("makes a cube as large as its cell and its letter let it", () => {
    const cell = { x: 0, y: 0, width: 64, height: 64 };
    expect(paintedEdge(20, cell, 4, null)).toBe(20);
    expect(paintedEdge(99, cell, 4, null)).toBeCloseTo(56 / 1.5);
    const letter = { x: 3, y: 3, width: 9, height: 12 };
    const edge = paintedEdge(99, cell, 4, letter);
    expect(edge).toBeLessThanOrEqual(56 / 1.5);
    // The slant from the front's top left corner to the back's stays right of the letter.
    const x = (cell.width - 1.5 * edge) / 2;
    const y = (cell.height - 1.5 * edge) / 2 + edge / 2;
    expect(12 + 15).toBeLessThanOrEqual(x + y + 0.01);
  });
});
