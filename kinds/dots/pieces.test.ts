import { describe, expect, test } from "vitest";
import type { SceneError } from "../../cores/kind.ts";
import {
  cornersOf,
  cut,
  type Drawing,
  figureOf,
  fits,
  outlineOf,
  type Point,
  readDrawing,
  shapeOf,
  toggled,
} from "./pieces.ts";

type Points = Readonly<Record<string, readonly [number, number]>>;
type Lines = readonly (readonly string[])[];

const read = (points: Points, lines: Lines): Drawing => {
  const errors: SceneError[] = [];
  const drawing = readDrawing(points, lines, errors);
  if (drawing === undefined) throw new Error(JSON.stringify(errors));
  return drawing;
};

const errorsOf = (points: unknown, lines: unknown): SceneError[] => {
  const errors: SceneError[] = [];
  expect(readDrawing(points, lines, errors)).toBeUndefined();
  return errors;
};

const outlines = (drawing: Drawing) => drawing.pieces.map((piece) => piece.outline.join(" "));

const names = (points: readonly Point[] | undefined) => points?.map((p) => p.name).join(" ");

// The key of the lesson on counting figures: a big triangle, two lines from its top to its bottom.
const key = read({ T: [6, 0], A: [0, 9], P: [4, 9], Q: [8, 9], B: [12, 9] }, [
  ["T", "A"],
  ["T", "P"],
  ["T", "Q"],
  ["T", "B"],
  ["A", "P", "Q", "B"],
]);

// Its riddle: Tom's flag, a square with a line from each corner to the corner across.
const flag = read({ A: [0, 0], B: [8, 0], C: [8, 8], D: [0, 8], O: [4, 4] }, [
  ["A", "B"],
  ["B", "C"],
  ["C", "D"],
  ["D", "A"],
  ["A", "O", "C"],
  ["B", "O", "D"],
]);

// The task squares-inside-squares: a square, a square on its corner in it, a square in that.
const nested = read(
  {
    A: [0, 0],
    B: [8, 0],
    C: [8, 8],
    D: [0, 8],
    E: [4, 0],
    F: [8, 4],
    G: [4, 8],
    H: [0, 4],
    I: [2, 2],
    J: [6, 2],
    K: [6, 6],
    L: [2, 6],
  },
  [
    ["A", "E", "B"],
    ["B", "F", "C"],
    ["D", "G", "C"],
    ["A", "H", "D"],
    ["E", "J", "F"],
    ["G", "K", "F"],
    ["H", "L", "G"],
    ["H", "I", "E"],
    ["I", "J"],
    ["J", "K"],
    ["L", "K"],
    ["I", "L"],
  ],
);

describe("the pieces", () => {
  test("of the lesson's drawings are numbered as its brief numbers them", () => {
    // The key: 1, 2 and 3 from the left.
    expect(outlines(key)).toEqual(["T P A", "T Q P", "T B Q"]);
    // The flag: 1 at the left, 2 at the top, 3 at the bottom, 4 at the right.
    expect(outlines(flag)).toEqual(["A O D", "A B O", "O C D", "B C O"]);
  });

  test("of one middle from the left are numbered from the top", () => {
    const across = read({ A: [4, 0], B: [0, 8], C: [8, 8], D: [2, 4], E: [6, 4] }, [
      ["B", "D", "A"],
      ["A", "E", "C"],
      ["B", "C"],
      ["D", "E"],
    ]);
    expect(outlines(across)).toEqual(["A E D", "D E C B"]);
  });

  test("keep every point round them, a point a side passes straight through too", () => {
    expect(outlines(nested)).toEqual([
      "A E I H",
      "I L H",
      "H L G D",
      "E J I",
      "I J K L",
      "L K G",
      "E B F J",
      "J F K",
      "F C G K",
    ]);
  });

  test("lie on the sides of each stretch: on the right of one who walks it, then on the left", () => {
    const sides = (from: string, to: string) =>
      key.stretches.find((s) => s.from === from && s.to === to)?.sides;
    expect(sides("T", "A")).toEqual([0, 1]);
    expect(sides("T", "P")).toEqual([1, 2]);
    expect(sides("T", "Q")).toEqual([2, 3]);
    expect(sides("T", "B")).toEqual([3, 0]);
    expect(sides("A", "P")).toEqual([0, 1]);
    expect(sides("Q", "B")).toEqual([0, 3]);
    expect(key.stretches.map((s) => s.line)).toEqual([0, 1, 2, 3, 4, 4, 4]);
  });

  // A flag on a pole: a triangle with a line from its top that ends inside it, and a pole that
  // hangs under its bottom side.
  const pole: Points = { T: [2, 0], L: [0, 4], M: [2, 4], R: [4, 4], K: [2, 2], N: [2, 8] };

  test.each([
    [
      "the line inside drawn last",
      [
        ["T", "L"],
        ["L", "M", "R"],
        ["R", "T"],
        ["T", "K"],
        ["M", "N"],
      ],
    ],
    [
      "the line inside drawn first, from the top",
      [
        ["T", "K"],
        ["M", "N"],
        ["T", "L"],
        ["L", "M", "R"],
        ["R", "T"],
      ],
    ],
    [
      "the line inside drawn first, from its end",
      [
        ["K", "T"],
        ["N", "M"],
        ["L", "T"],
        ["R", "M", "L"],
        ["T", "R"],
      ],
    ],
    [
      "the sides the other way round",
      [
        ["L", "T"],
        ["T", "R"],
        ["R", "M", "L"],
        ["K", "T"],
        ["M", "N"],
      ],
    ],
    [
      "the bottom side first",
      [
        ["R", "M", "L"],
        ["T", "R"],
        ["T", "K"],
        ["L", "T"],
        ["N", "M"],
      ],
    ],
    [
      // The walk round the piece starts at the top and comes back to it before the line inside.
      "the right side first, from the top",
      [
        ["T", "R"],
        ["R", "M", "L"],
        ["L", "T"],
        ["T", "K"],
        ["M", "N"],
      ],
    ],
  ] as const)("leave out a line that bounds nothing, %s", (_, lines) => {
    const drawing = read(pole, lines);
    expect(outlines(drawing)).toEqual(["T R M L"]);
    // The line inside has the piece on both its sides, the pole none on either.
    const sides = (a: string, b: string) =>
      drawing.stretches.find((s) => [s.from, s.to].sort().join() === [a, b].sort().join())?.sides;
    expect(sides("K", "T")).toEqual([1, 1]);
    expect(sides("M", "N")).toEqual([0, 0]);
    expect(names(outlineOf(drawing, [1]))).toBe("T R M L");
  });

  test("of a line that ends inside a line that ends inside are left whole", () => {
    // A hook inside a square: from a corner in, then on to a second point.
    const hook = read({ A: [0, 0], B: [8, 0], C: [8, 8], D: [0, 8], E: [2, 2], F: [4, 6] }, [
      ["F", "E"],
      ["E", "A"],
      ["A", "B"],
      ["B", "C"],
      ["C", "D"],
      ["D", "A"],
    ]);
    expect(outlines(hook)).toEqual(["A B C D"]);
  });

  test("of parts side by side are numbered together, and a part with no piece has none", () => {
    const apart = read(
      {
        A: [10, 0],
        B: [14, 0],
        C: [10, 4],
        D: [0, 0],
        E: [4, 0],
        F: [0, 4],
        G: [20, 0],
        H: [20, 4],
      },
      [
        ["A", "B"],
        ["B", "C"],
        ["C", "A"],
        ["D", "E"],
        ["E", "F"],
        ["F", "D"],
        ["G", "H"],
      ],
    );
    expect(outlines(apart)).toEqual(["D E F", "A B C"]);
    expect(read({ A: [0, 0], B: [4, 0] }, [["A", "B"]]).pieces).toEqual([]);
  });

  test("of a part inside a piece of another part are not cut: the piece has a hole", () => {
    const points: Point[] = [
      { name: "A", x: 0, y: 0 },
      { name: "B", x: 9, y: 0 },
      { name: "C", x: 0, y: 9 },
      { name: "D", x: 1, y: 1 },
      { name: "E", x: 3, y: 1 },
      { name: "F", x: 1, y: 3 },
    ];
    const triangle = (a: number) => [
      [a, a + 1] as const,
      [a + 1, a + 2] as const,
      [a + 2, a] as const,
    ];
    expect(cut(points, [...triangle(0), ...triangle(3)])).toBe("nested");
    // A line alone inside a piece is a part inside it too.
    expect(cut(points, [...triangle(0), [3, 4]])).toBe("nested");
    expect(cut(points.slice(0, 3), triangle(0))).toEqual({
      pieces: [{ number: 1, outline: ["A", "B", "C"] }],
      sides: [
        [1, 0],
        [1, 0],
        [1, 0],
      ],
    });
  });

  test("whose outline comes back to a point of it are not cut: the hole is joined to the side", () => {
    const big = { A: [0, 0], B: [9, 0], C: [0, 9] } as const;
    const sides = [
      ["A", "B"],
      ["B", "C"],
      ["C", "A"],
    ];
    const refusal = [
      {
        path: "/lines",
        message: "a drawing each piece of which has an outline that passes no point twice",
      },
    ];
    // A small triangle inside the big one, a line from the big one's corner to its own.
    expect(
      errorsOf({ ...big, D: [1, 1], E: [3, 1], F: [1, 3] }, [
        ...sides,
        ["D", "E"],
        ["E", "F"],
        ["F", "D"],
        ["A", "D"],
      ]),
    ).toEqual(refusal);
    // A small triangle inside that has the big one's corner for its own.
    expect(
      errorsOf({ ...big, E: [3, 1], F: [1, 3] }, [...sides, ["A", "E"], ["E", "F"], ["F", "A"]]),
    ).toEqual(refusal);
    // A line that ends inside and forks there is no hole: the piece is left whole.
    const fork = read({ ...big, D: [2, 2], E: [4, 2], F: [2, 4] }, [
      ...sides,
      ["A", "D"],
      ["D", "E"],
      ["D", "F"],
    ]);
    expect(outlines(fork)).toEqual(["A B C"]);
  });
});

describe("the reading", () => {
  const points = { A: [0, 0], B: [4, 0], C: [0, 4] };

  test("refuses points and lines of another form, at their place", () => {
    expect(errorsOf([], [])).toEqual([{ path: "/points", message: "an object" }]);
    expect(errorsOf({ A: [0, 0] }, [])).toEqual([{ path: "/points", message: "2 to 40 points" }]);
    expect(errorsOf({ A: [0, 0], B: "4, 0", C: [0, -1], AB: [1, 1], A100: [2, 2] }, [])).toEqual([
      { path: "/points/B", message: "an array of exactly 2 items" },
      { path: "/points/C/1", message: "a whole number from 0 to 24" },
      { path: "/points/AB", message: "a point's name, a capital letter and up to two digits" },
      { path: "/points/A100", message: "a point's name, a capital letter and up to two digits" },
    ]);
    expect(errorsOf(points, {})).toEqual([
      { path: "/lines", message: "an array of 1 to 40 items" },
    ]);
    expect(errorsOf(points, [])).toEqual([
      { path: "/lines", message: "an array of 1 to 40 items" },
    ]);
    expect(errorsOf(points, [["A"], "AB", ["A", 1]])).toEqual([
      { path: "/lines/0", message: "an array of 2 to 25 items" },
      { path: "/lines/1", message: "an array of 2 to 25 items" },
      { path: "/lines/2/1", message: "a point of the scene, by its name" },
    ]);
  });

  test("takes a point's name of a letter and digits, and the points by their names", () => {
    const drawing = read({ A: [0, 0], B1: [4, 0], C12: [0, 4] }, [
      ["A", "B1"],
      ["B1", "C12"],
      ["C12", "A"],
    ]);
    expect(drawing.points.map((p) => p.name)).toEqual(["A", "B1", "C12"]);
    expect(drawing.byName.get("C12")).toEqual({ name: "C12", x: 0, y: 4 });
    expect(drawing.lines).toEqual([
      ["A", "B1"],
      ["B1", "C12"],
      ["C12", "A"],
    ]);
  });

  test("refuses two lines along one another, by the point one passes", () => {
    // B to D lies along A to C: each passes a point of the other that it does not name.
    expect(
      errorsOf({ A: [0, 0], B: [2, 0], C: [4, 0], D: [6, 0] }, [
        ["A", "C"],
        ["B", "D"],
      ]),
    ).toEqual([
      { path: "/lines/0", message: 'the point "B", which lies between "A" and "C", in its list' },
      { path: "/lines/1", message: 'the point "C", which lies between "B" and "D", in its list' },
    ]);
  });

  test("takes lines that meet at a point both name, an end of one on the other too", () => {
    const drawing = read({ A: [0, 0], B: [4, 0], C: [8, 0], D: [4, 4] }, [
      ["A", "B", "C"],
      ["B", "D"],
      ["D", "A"],
      ["D", "C"],
    ]);
    expect(outlines(drawing)).toEqual(["A B D", "B C D"]);
  });
});

describe("a figure", () => {
  test("is a set of pieces whose outline is one polygon, from its top left clockwise", () => {
    expect(names(outlineOf(key, [1]))).toBe("T P A");
    expect(names(outlineOf(key, [1, 2]))).toBe("T Q P A");
    expect(names(outlineOf(key, [1, 2, 3]))).toBe("T B Q P A");
    expect(names(outlineOf(flag, [3, 4]))).toBe("B C D O");
  });

  test("is none of no piece, of pieces that touch at a point alone, or of pieces round one left out", () => {
    expect(outlineOf(key, [])).toBeUndefined();
    // Pieces 1 and 3 of the key touch at the top only; the flag's top and bottom at the middle.
    expect(outlineOf(key, [1, 3])).toBeUndefined();
    expect(outlineOf(flag, [2, 3])).toBeUndefined();
    // Every piece but the square in the middle: a ring, of two outlines.
    expect(outlineOf(nested, [1, 2, 3, 4, 6, 7, 8, 9])).toBeUndefined();
    expect(names(outlineOf(nested, [1, 2, 3, 4, 5, 6, 7, 8, 9]))).toBe("A E B F C G D H");
  });

  test("has for its corners the points its sides turn at", () => {
    expect(names(cornersOf(outlineOf(key, [1, 2, 3]) as Point[]))).toBe("T B A");
    expect(names(cornersOf(outlineOf(nested, [1]) as Point[]))).toBe("A E H");
    expect(names(cornersOf(outlineOf(nested, [2, 4, 5, 6, 8]) as Point[]))).toBe("E F G H");
  });

  const at = (...places: (readonly [number, number])[]): Point[] =>
    places.map(([x, y], i) => ({ name: `P${i}`, x, y }));

  test("is a triangle of three corners, a square of four equal sides and a square corner, a rectangle of four square corners", () => {
    expect(shapeOf(at([0, 0], [4, 0], [0, 3]))).toBe("triangle");
    expect(shapeOf(at([0, 0], [4, 0], [4, 4], [0, 4]))).toBe("square");
    // On its corner, and leaning.
    expect(shapeOf(at([2, 0], [4, 2], [2, 4], [0, 2]))).toBe("square");
    expect(shapeOf(at([1, 0], [4, 1], [3, 4], [0, 3]))).toBe("square");
    // A long shape, upright and leaning, is a rectangle, and a square is one too.
    expect(shapeOf(at([0, 0], [8, 0], [8, 4], [0, 4]))).toBe("rectangle");
    expect(shapeOf(at([2, 0], [6, 4], [4, 6], [0, 2]))).toBe("rectangle");
    expect(fits(at([0, 0], [4, 0], [4, 4], [0, 4]), "rectangle")).toBe(true);
    expect(fits(at([0, 0], [8, 0], [8, 4], [0, 4]), "square")).toBe(false);
    expect(fits(at([0, 0], [4, 0], [0, 3]), "rectangle")).toBe(false);
    // A diamond with no square corner, a shape of four unequal sides, and five corners.
    expect(shapeOf(at([2, 0], [4, 4], [2, 8], [0, 4]))).toBeNull();
    expect(shapeOf(at([0, 0], [4, 0], [4, 4], [0, 3]))).toBeNull();
    expect(shapeOf(at([0, 0], [4, 0], [4, 4], [0, 4], [1, 2]))).toBeNull();
    expect(shapeOf(at([0, 0], [4, 0]))).toBeNull();
  });

  test("is told by the shape asked, with its corners by their names", () => {
    expect(figureOf(key, [2, 3], "triangle")).toEqual(["T", "B", "P"]);
    expect(figureOf(key, [2, 3], "square")).toBeUndefined();
    expect(figureOf(key, [1, 3], "triangle")).toBeUndefined();
    expect(figureOf(nested, [2, 4, 5, 6, 8], "square")).toEqual(["E", "F", "G", "H"]);
    expect(figureOf(nested, [2, 4, 5, 6, 8], "triangle")).toBeUndefined();
    // The flag whole is a square, and no triangle.
    expect(figureOf(flag, [1, 2, 3, 4], "square")).toEqual(["A", "B", "C", "D"]);
  });
});

test("a piece picked is added in ascending order, and picked again let go", () => {
  expect(toggled([], 2)).toEqual([2]);
  expect(toggled([2], 1)).toEqual([1, 2]);
  expect(toggled([1, 2], 3)).toEqual([1, 2, 3]);
  expect(toggled([1, 2, 3], 2)).toEqual([1, 3]);
});
