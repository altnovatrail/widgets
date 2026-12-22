import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { SceneError } from "../../cores/kind.ts";
import { colors as lineColors, maxIdLength } from "../line/things.ts";
import {
  type Band,
  bandColors,
  bandIs,
  bandPart,
  bandShape,
  laidOf,
  maxCorners,
  maxPegs,
  readBands,
  sidePart,
} from "./bands.ts";
import { dots } from "./index.ts";
import { checks } from "./kind.ts";

type Corner = readonly [number, number];

const band = (id: string, color: string, ...corners: Corner[]) => ({ id, color, corners });

const pegs = { across: 10, down: 5, look: "pegs" };

// The fork of the lesson on counting figures: A upright, B long, C on its corner, D leaning.
const fork = [
  band("a", "red", [0, 0], [2, 0], [2, 2], [0, 2]),
  band("b", "blue", [3, 0], [6, 0], [6, 1], [3, 1]),
  band("c", "green", [8, 0], [9, 1], [8, 2], [7, 1]),
  band("d", "orange", [1, 3], [3, 3], [4, 4], [2, 4]),
];

const read = (lattice: unknown, bands: unknown) => {
  const errors: SceneError[] = [];
  const r = readBands(lattice, bands, errors);
  if (r === undefined) throw new Error(JSON.stringify(errors));
  return r;
};

const errorsOf = (lattice: unknown, bands: unknown) => {
  const errors: SceneError[] = [];
  expect(readBands(lattice, bands, errors)).toBeUndefined();
  return errors;
};

// A band of its own on a lattice of the largest size, by its corners.
const one = (...corners: Corner[]): Band => {
  const lattice = { across: maxPegs, down: maxPegs, look: "dots" };
  return read(lattice, [band("x", "pink", ...corners)]).bands[0] as Band;
};

describe("the reading", () => {
  test("gives the lattice and the bands, each its corners in the scene's order", () => {
    const { lattice, bands } = read(pegs, fork);
    expect(lattice).toEqual(pegs);
    expect(bands.map(({ id, color }) => [id, color])).toEqual([
      ["a", "red"],
      ["b", "blue"],
      ["c", "green"],
      ["d", "orange"],
    ]);
    expect(bands[2]?.corners).toEqual([
      { x: 8, y: 0 },
      { x: 9, y: 1 },
      { x: 8, y: 2 },
      { x: 7, y: 1 },
    ]);
  });

  test("takes a band round its pegs either way, and one that bends inwards", () => {
    expect(one([0, 0], [0, 2], [2, 2], [2, 0]).corners).toHaveLength(4);
    // An arrow's head: its fourth corner bends inwards.
    expect(one([2, 0], [4, 4], [2, 3], [0, 4]).corners).toHaveLength(4);
  });

  test("gives a band the colours of a line's bead but white", () => {
    expect(bandColors).toEqual(lineColors.filter((color) => color !== "white"));
    expect(errorsOf(pegs, [band("a", "white", [0, 0], [1, 0], [0, 1])])).toEqual([
      { path: "/bands/0/color", message: "one of red, orange, yellow, green, blue, purple, pink" },
    ]);
  });

  test("names a band and its side by parts the widget protocol takes", () => {
    expect([bandPart("c"), sidePart("c", 2)]).toEqual(["band-c", "band-c:2"]);
    const common = new URL("../../widget-protocol/schemas/common.schema.json", import.meta.url);
    const { $defs } = JSON.parse(readFileSync(common, "utf8")) as {
      $defs: { part_id: { pattern: string } };
    };
    expect(sidePart("a".repeat(maxIdLength), maxCorners)).toMatch(
      new RegExp($defs.part_id.pattern),
    );
  });

  test("refuses what the schema says, at its place", () => {
    expect(errorsOf([], fork)).toEqual([{ path: "/lattice", message: "an object" }]);
    expect(errorsOf({ across: 10, down: 5 }, fork)).toEqual([
      { path: "/lattice", message: 'the member "look" is missing' },
    ]);
    expect(errorsOf({ across: 1, down: 14, look: "nails", more: 1 }, fork)).toEqual([
      { path: "/lattice/more", message: "no member of this name is allowed here" },
      { path: "/lattice/across", message: "a whole number from 2 to 13" },
      { path: "/lattice/down", message: "a whole number from 2 to 13" },
      { path: "/lattice/look", message: "one of pegs, dots" },
    ]);
    expect(errorsOf(pegs, {})).toEqual([{ path: "/bands", message: "an array of 1 to 6 items" }]);
    expect(errorsOf(pegs, [])).toEqual([{ path: "/bands", message: "an array of 1 to 6 items" }]);
    expect(errorsOf(pegs, ["a"])).toEqual([{ path: "/bands/0", message: "an object" }]);
    expect(errorsOf(pegs, [{ id: "a", color: "red" }])).toEqual([
      { path: "/bands/0", message: 'the member "corners" is missing' },
    ]);
    const id = "an ID in kebab-case, at most 12 characters";
    for (const bad of ["A", "", "a_b", "a".repeat(maxIdLength + 1), 1]) {
      expect(errorsOf(pegs, [{ ...fork[0], id: bad }]), String(bad)).toEqual([
        { path: "/bands/0/id", message: id },
      ]);
    }
    expect(
      errorsOf(pegs, [
        {
          ...fork[0],
          corners: [
            [0, 0],
            [1, 0],
          ],
        },
      ]),
    ).toEqual([{ path: "/bands/0/corners", message: "an array of 3 to 8 items" }]);
    expect(errorsOf(pegs, [{ ...fork[0], corners: [[0, 0], [1], [0, 1.5], "c"] }])).toEqual([
      { path: "/bands/0/corners/1", message: "an array of exactly 2 items" },
      { path: "/bands/0/corners/2/1", message: "a whole number from 0 to 4" },
      { path: "/bands/0/corners/3", message: "an array of exactly 2 items" },
    ]);
  });

  test("holds a corner to the lattice, and to the largest lattice where it could not read one", () => {
    expect(errorsOf(pegs, [band("a", "red", [0, 0], [10, 0], [0, 5])])).toEqual([
      { path: "/bands/0/corners/1/0", message: "a whole number from 0 to 9" },
      { path: "/bands/0/corners/2/1", message: "a whole number from 0 to 4" },
    ]);
    expect(errorsOf({ ...pegs, across: 0 }, [band("a", "red", [0, 0], [13, 0], [0, 4])])).toEqual([
      { path: "/lattice/across", message: "a whole number from 2 to 13" },
      { path: "/bands/0/corners/1/0", message: "a whole number from 0 to 12" },
    ]);
  });

  test("refuses a peg that is no corner: one on a straight side, one twice running, one the band folds back at", () => {
    const message = "a peg the band turns at: one on a straight side is no corner";
    expect(errorsOf(pegs, [band("a", "red", [0, 0], [1, 0], [2, 0], [2, 2], [0, 2])])).toEqual([
      { path: "/bands/0/corners/1", message },
    ]);
    // The first corner, between the last and the second.
    expect(errorsOf(pegs, [band("a", "red", [1, 0], [2, 0], [2, 2], [0, 0])])).toEqual([
      { path: "/bands/0/corners/0", message },
    ]);
    expect(errorsOf(pegs, [band("a", "red", [0, 0], [2, 0], [2, 0], [0, 2])])).toEqual([
      { path: "/bands/0/corners/1", message },
      { path: "/bands/0/corners/2", message },
    ]);
    expect(errorsOf(pegs, [band("a", "red", [0, 0], [3, 0], [1, 0], [1, 2])])).toEqual([
      { path: "/bands/0/corners/1", message },
    ]);
  });

  test("refuses a band that touches or crosses itself", () => {
    const message = "a band that touches itself nowhere";
    // A bow, its sides crossing where no peg is; and a band that comes back to a peg of its own.
    expect(errorsOf(pegs, [band("a", "red", [0, 0], [2, 2], [2, 0], [0, 2])])).toEqual([
      { path: "/bands/0/corners", message },
    ]);
    expect(
      errorsOf(pegs, [band("a", "red", [0, 0], [2, 0], [1, 1], [2, 2], [0, 2], [1, 1])]),
    ).toEqual([{ path: "/bands/0/corners", message }]);
    // A corner on a side of the band that is not next to it.
    expect(errorsOf(pegs, [band("a", "red", [0, 0], [4, 0], [4, 2], [2, 0], [0, 2])])).toEqual([
      { path: "/bands/0/corners", message },
    ]);
  });

  test("refuses an ID or a colour of two bands", () => {
    expect(
      errorsOf(pegs, [
        band("a", "red", [0, 0], [1, 0], [0, 1]),
        band("a", "blue", [3, 0], [4, 0], [3, 1]),
        band("b", "red", [6, 0], [7, 0], [6, 1]),
      ]),
    ).toEqual([
      { path: "/bands/1/id", message: "an ID one band has" },
      { path: "/bands/2/color", message: "a colour one band has" },
    ]);
  });

  test("refuses a band that touches, crosses, holds or lies inside another", () => {
    const square = band("a", "red", [2, 1], [4, 1], [4, 3], [2, 3]);
    const touch = 'a band apart from "a": the two touch or cross';
    const within = 'a band apart from "a": one lies inside the other';
    const beside = (...corners: Corner[]) =>
      errorsOf(pegs, [square, band("b", "blue", ...corners)]);
    // A corner on the other's side, a corner shared, a side along the other's, sides that cross.
    expect(beside([4, 2], [6, 1], [6, 3])).toEqual([{ path: "/bands/1", message: touch }]);
    expect(beside([4, 3], [6, 3], [6, 4])).toEqual([{ path: "/bands/1", message: touch }]);
    expect(beside([4, 0], [6, 0], [6, 4], [4, 4])).toEqual([{ path: "/bands/1", message: touch }]);
    expect(beside([3, 2], [6, 2], [6, 4])).toEqual([{ path: "/bands/1", message: touch }]);
    // Inside it, and round it.
    expect(
      errorsOf(pegs, [
        band("a", "red", [0, 0], [4, 0], [0, 4]),
        band("b", "blue", [1, 1], [2, 1], [1, 2]),
      ]),
    ).toEqual([{ path: "/bands/1", message: within }]);
    expect(beside([1, 0], [5, 0], [5, 4], [1, 4])).toEqual([{ path: "/bands/1", message: within }]);
    // Apart, a peg between them.
    expect(read(pegs, [square, band("b", "blue", [5, 1], [6, 1], [5, 2])]).bands).toHaveLength(2);
  });
});

describe("a band's shape", () => {
  test("is a triangle of three corners, whichever way it points", () => {
    expect(bandShape(one([1, 0], [2, 2], [0, 2]))).toBe("triangle");
    expect(bandShape(one([3, 0], [5, 0], [4, 2]))).toBe("triangle");
    expect(bandShape(one([0, 5], [3, 3], [3, 6]))).toBe("triangle");
  });

  test("is a square of four equal sides and square corners, upright, leaning or on its corner", () => {
    expect(bandShape(one([0, 0], [2, 0], [2, 2], [0, 2]))).toBe("square");
    expect(bandShape(one([1, 0], [3, 1], [2, 3], [0, 2]))).toBe("square");
    expect(bandShape(one([8, 0], [9, 1], [8, 2], [7, 1]))).toBe("square");
    // Round its pegs the other way.
    expect(bandShape(one([0, 0], [0, 2], [2, 2], [2, 0]))).toBe("square");
  });

  test("is a rectangle where its four corners are square and its sides not all equal", () => {
    expect(bandShape(one([3, 0], [6, 0], [6, 1], [3, 1]))).toBe("rectangle");
    expect(bandShape(one([1, 0], [3, 2], [2, 3], [0, 1]))).toBe("rectangle");
    expect(bandIs(one([3, 0], [6, 0], [6, 1], [3, 1]), "rectangle")).toBe(true);
    expect(bandIs(one([0, 0], [2, 0], [2, 2], [0, 2]), "rectangle")).toBe(true);
    expect(bandIs(one([0, 0], [2, 0], [2, 2], [0, 2]), "square")).toBe(true);
    expect(bandIs(one([3, 0], [6, 0], [6, 1], [3, 1]), "square")).toBe(false);
    expect(bandIs(one([1, 0], [2, 2], [0, 2]), "rectangle")).toBe(false);
  });

  test("is none where a band has equal sides and no square corner, or other corners", () => {
    expect(bandShape(one([9, 0], [10, 2], [9, 4], [8, 2]))).toBeNull();
    expect(bandShape(one([1, 3], [2, 3], [3, 5], [0, 5]))).toBeNull();
    expect(bandShape(one([1, 0], [2, 1], [2, 3], [0, 3], [0, 1]))).toBeNull();
  });
});

describe("what a band checked lays", () => {
  const [a, b, c, d] = read(pegs, fork).bands as [Band, Band, Band, Band];

  test("is each side by its steps across and down, from the first corner in order", () => {
    expect(laidOf(a).sides).toEqual([
      { across: 2, down: 0 },
      { across: 0, down: 2 },
      { across: 2, down: 0 },
      { across: 0, down: 2 },
    ]);
    expect(laidOf(b).sides).toEqual([
      { across: 3, down: 0 },
      { across: 0, down: 1 },
      { across: 3, down: 0 },
      { across: 0, down: 1 },
    ]);
    expect(laidOf(c).sides).toEqual(Array(4).fill({ across: 1, down: 1 }));
    expect(laidOf(d).sides).toEqual([
      { across: 2, down: 0 },
      { across: 1, down: 1 },
      { across: 2, down: 0 },
      { across: 1, down: 1 },
    ]);
  });

  test("is the corners that are square, by their numbers", () => {
    expect([a, b, c, d].map((one) => laidOf(one).square)).toEqual([
      [1, 2, 3, 4],
      [1, 2, 3, 4],
      [1, 2, 3, 4],
      [],
    ]);
    // A triangle with one square corner, its second; a house with three, the top of its roof
    // and the two at its floor.
    expect(laidOf(one([0, 0], [0, 2], [2, 2])).square).toEqual([2]);
    expect(laidOf(one([1, 0], [2, 1], [2, 3], [0, 3], [0, 1])).square).toEqual([1, 3, 4]);
  });

  test("names nothing that breaks a square on a square, upright or on its corner", () => {
    expect(laidOf(a)).toMatchObject({ band: "a", breaks: null });
    expect(laidOf(c)).toMatchObject({ band: "c", breaks: null });
  });

  test("names the first side of another length than the first", () => {
    expect(laidOf(b).breaks).toEqual({ side: 2 });
    expect(laidOf(d).breaks).toEqual({ side: 2 });
    // A long band given from its short side, and a kite whose third side is the first longer one.
    expect(laidOf(one([3, 0], [3, 1], [6, 1], [6, 0])).breaks).toEqual({ side: 2 });
    expect(laidOf(one([0, 1], [1, 0], [2, 1], [1, 4])).breaks).toEqual({ side: 3 });
    expect(laidOf(one([1, 0], [2, 2], [0, 2])).breaks).toEqual({ side: 2 });
  });

  test("names the first corner that is not square where every side is equal", () => {
    // The tall thin band of the task of leaning squares.
    const thin = laidOf(one([9, 0], [10, 2], [9, 4], [8, 2]));
    expect(thin.sides).toEqual(Array(4).fill({ across: 1, down: 2 }));
    expect(thin).toMatchObject({ square: [], breaks: { corner: 1 } });
  });

  test("takes no corner where the band bends inwards for a square one, whichever way it goes round", () => {
    // An L: its fourth corner, at the bend, is three quarters of a turn.
    const bend: Corner[] = [
      [0, 0],
      [2, 0],
      [2, 1],
      [1, 1],
      [1, 2],
      [0, 2],
    ];
    expect(laidOf(one(...bend))).toMatchObject({ square: [1, 2, 3, 5, 6], breaks: { side: 2 } });
    const back = [bend[0] as Corner, ...bend.slice(1).reverse()];
    expect(laidOf(one(...back))).toMatchObject({ square: [1, 2, 3, 5, 6], breaks: { side: 2 } });
    // A square round its pegs the other way keeps its four.
    expect(laidOf(one([0, 0], [0, 2], [2, 2], [2, 0]))).toMatchObject({
      square: [1, 2, 3, 4],
      breaks: null,
    });
  });

  test("names what breaks a square on every band of the vectors that is none, and nothing on a square", {
    timeout: 60_000,
  }, () => {
    const dir = new URL("./vectors/", import.meta.url);
    let bands = 0;
    for (const file of readdirSync(dir)) {
      const { scene } = JSON.parse(readFileSync(new URL(file, dir), "utf8")) as {
        scene: { lattice?: unknown; bands?: unknown };
      };
      const read = readBands(scene.lattice, scene.bands, []);
      for (const made of read?.bands ?? []) {
        bands++;
        expect(laidOf(made).breaks === null, `${file} ${made.id}`).toBe(
          bandShape(made) === "square",
        );
      }
    }
    expect(bands).toBeGreaterThan(20);
  });
});

describe("what a band checked lays beside a count of rectangles", () => {
  test("breaks at the first corner that is not square, the sides' lengths breaking nothing", () => {
    expect(laidOf(one([3, 0], [6, 0], [6, 1], [3, 1]), "rectangle").breaks).toBeNull();
    expect(laidOf(one([0, 0], [2, 0], [2, 2], [0, 2]), "rectangle").breaks).toBeNull();
    expect(laidOf(one([1, 0], [2, 2], [0, 2]), "rectangle").breaks).toEqual({ corner: 1 });
    expect(laidOf(one([0, 0], [4, 0], [4, 4], [0, 3]), "rectangle").breaks).toEqual({ corner: 3 });
    // Beside a count of squares the long band breaks at its second side.
    expect(laidOf(one([3, 0], [6, 0], [6, 1], [3, 1]), "square").breaks).toEqual({ side: 2 });
  });

  test("is what the kind's checks lay on a scene that counts rectangles", () => {
    const file = new URL("./vectors/dots-bands-rectangles.json", import.meta.url);
    const { scene } = JSON.parse(readFileSync(file, "utf8")) as { scene: unknown };
    const read = dots.read(scene);
    if (!read.ok) throw new Error("unread");
    expect(checks(read.scene, { checked: ["a", "d"], chosen: null })).toMatchObject([
      { band: "a", breaks: null },
      { band: "d", breaks: { corner: 1 } },
    ]);
  });
});
