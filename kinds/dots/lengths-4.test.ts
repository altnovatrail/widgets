// What a figure drawn to scale tells, a part of it and its short sides, an area by its lengths, a
// rectangle inside and a path round it, on scenes of their own beside the vectors: the numbers are
// worked out here a second way, the areas square by square and the rounds step by step.
import { describe, expect, test } from "vitest";
import type { Json, SceneError } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { rectanglesOf } from "./areas.ts";
import { dots } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";

type Side = { readonly length?: number | "?" };
type At = readonly [number, number];

const keyOf = (scene: Json): unknown =>
  (proofJson(prove(dots, scene, "0")) as { key?: unknown }).key;

const errorsOf = (scene: Json): readonly SceneError[] => {
  const read = dots.read(scene);
  return read.ok ? [] : read.errors;
};

function read(scene: Json): Scene {
  const made = dots.read(scene);
  if (!made.ok) throw new Error(JSON.stringify(made.errors));
  return made.scene;
}

/** The state after the moves, or the code of the first refusal. */
function stateOf(scene: Scene, ...moves: readonly Move[]): State | string {
  let state = dots.start(scene);
  for (const move of moves) {
    const played = dots.play(scene, state, move, { version: 0, seed: "0" });
    if (!played.ok) return played.reason;
    state = played.state;
  }
  return state;
}

const rect = (across: number, down: number, sides: readonly Side[] = [{}, {}, {}, {}]) => ({
  corners: [
    [0, 0],
    [across, 0],
    [across, down],
    [0, down],
  ],
  sides: sides as Json,
});

/** A square cut into equal standing strips, the first of them named as its part. */
function strips(count: number, wide: number) {
  const tall = count * wide;
  const xs = Array.from({ length: count + 1 }, (_, i) => i * wide);
  const corners = [...xs.map((x) => [x, 0]), ...[...xs].reverse().map((x) => [x, tall])];
  return {
    corners,
    sides: corners.map(() => ({})),
    inner: xs.slice(1, -1).map((x) => [
      [x, 0],
      [x, tall],
    ]),
    scaled: true,
    part: ["side-1", "inner-1", `side-${2 * count + 1}`, `side-${2 * count + 2}`],
  };
}

describe("a square cut into equal strips", () => {
  test.each([2, 3, 4, 5])("of %i has the way round each by the short sides", (count) => {
    const plane = strips(count, 2);
    // A strip is two short sides and two as long as the square, the square four of those.
    const [strip, square] = [2 + 2 * count, 4 * count];
    for (const short of [1, 7, 125]) {
      const told = (goal: Json) => keyOf({ plane, goal });
      expect(told({ perimeter: { part: strip * short } })).toBe(square * short);
      expect(told({ perimeter: { of: "part", whole: square * short } })).toBe(strip * short);
    }
    expect(keyOf({ plane, goal: { shorts: {} } })).toBe(strip);
  });

  test("tells its strip by a side of its own, and a side of the strip by the strip's way round", () => {
    const sides = strips(3, 2).sides.map((side, i) => (i === 3 ? { length: 18 } : side));
    expect(keyOf({ plane: { ...strips(3, 2), sides }, goal: { perimeter: { of: "part" } } })).toBe(
      48,
    );
    const asked = strips(3, 2).sides.map((side, i) => (i === 3 ? { length: "?" } : side));
    expect(
      keyOf({ plane: { ...strips(3, 2), sides: asked }, goal: { "side-length": { part: 48 } } }),
    ).toBe(18);
  });

  test("tells the rest by the length of several sides in a row", () => {
    const runs = [{ from: 1, to: 3, length: 18 }];
    const plane = { ...strips(3, 2), runs };
    const goal = { perimeter: { of: "part" } };
    expect(keyOf({ plane, goal })).toBe(48);
    expect(errorsOf({ plane, goal: { perimeter: { of: "part", whole: 60 } } })).toEqual([
      {
        path: "/goal/perimeter",
        message: "lengths in the scale the figure is drawn to: the way round would be 72",
      },
    ]);
  });

  test("reads a part whichever way round its sides are written, and from whichever of them", () => {
    const { part, ...plane } = strips(3, 2);
    for (const sides of [part, [...part].reverse(), [...part.slice(2), ...part.slice(0, 2)]]) {
      expect(keyOf({ plane: { ...plane, part: sides }, goal: { shorts: {} } })).toBe(8);
    }
    const second = ["side-2", "inner-2", "side-6", "inner-1"];
    expect(keyOf({ plane: { ...plane, part: second }, goal: { shorts: {} } })).toBe(8);
  });
});

describe("a side said by the short ones", () => {
  const scene = read({
    plane: strips(3, 2),
    box: [1, 2, 3],
    operations: { measure: {} },
    goal: { shorts: {} },
  });
  const said = (side: string, shorts: number): Move => ({ measure: { side, shorts } });

  test("holds a number, takes another in its place and lets the same go", () => {
    expect(stateOf(scene)).toEqual({ measured: [null, null, null, null] });
    expect(stateOf(scene, said("inner-1", 2))).toEqual({ measured: [null, 2, null, null] });
    expect(stateOf(scene, said("inner-1", 2), said("inner-1", 3))).toEqual({
      measured: [null, 3, null, null],
    });
    expect(stateOf(scene, said("inner-1", 2), said("inner-1", 2))).toEqual(dots.start(scene));
  });

  test("meets the goal once each side has its number, wherever it began", () => {
    const right = [said("side-8", 3), said("side-7", 1), said("inner-1", 3), said("side-1", 1)];
    expect(dots.meets(scene, stateOf(scene, ...right.slice(0, 3)) as State)).toBe(false);
    expect(dots.meets(scene, stateOf(scene, ...right) as State)).toBe(true);
  });

  test("reads a state from outside: what is no number of the box is none said", () => {
    const outside = { measured: [1, 9, "3"] } as unknown as State;
    const played = dots.play(scene, outside, said("side-8", 3), { version: 0, seed: "0" });
    expect(played).toEqual({ ok: true, state: { measured: [1, null, null, 3] } });
  });

  test.each([
    [said("side-2", 1), "not-in-part"],
    [said("inner-2", 1), "not-in-part"],
    [said("side-9", 1), "no-side"],
    [said("side-1", 4), "not-in-box"],
    [{ measure: { side: 1, shorts: 1 } }, "no-side"],
    [{ measure: { side: "side-1", shorts: 1, by: 1 } }, "not-a-move"],
    [{ measure: [] }, "not-a-move"],
  ])("is refused as %j", (move, reason) => {
    expect(stateOf(scene, move as Move)).toBe(reason);
  });
});

/** The squares of a figure's drawing one by one, each by the ray from its middle to the left. */
function squaresOf(corners: readonly At[]): number {
  const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
  let count = 0;
  for (let x = Math.min(...xs); x < Math.max(...xs); x++) {
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const crossed = corners.filter(([ax, ay], i) => {
        const [bx, by] = corners[(i + 1) % corners.length] as At;
        return ax === bx && ax <= x && Math.min(ay, by) <= y && y < Math.max(ay, by);
      });
      count += crossed.length % 2;
    }
  }
  return count;
}

const figures: readonly (readonly [string, readonly At[]])[] = [
  [
    "a rectangle",
    [
      [0, 0],
      [7, 0],
      [7, 5],
      [0, 5],
    ],
  ],
  [
    "an L",
    [
      [0, 0],
      [6, 0],
      [6, 3],
      [11, 3],
      [11, 8],
      [0, 8],
    ],
  ],
  [
    "a T",
    [
      [0, 0],
      [9, 0],
      [9, 3],
      [6, 3],
      [6, 8],
      [3, 8],
      [3, 3],
      [0, 3],
    ],
  ],
  [
    "a U",
    [
      [0, 0],
      [3, 0],
      [3, 5],
      [6, 5],
      [6, 0],
      [9, 0],
      [9, 8],
      [0, 8],
    ],
  ],
  [
    "a plus",
    [
      [3, 0],
      [6, 0],
      [6, 3],
      [9, 3],
      [9, 6],
      [6, 6],
      [6, 9],
      [3, 9],
      [3, 6],
      [0, 6],
      [0, 3],
      [3, 3],
    ],
  ],
];

describe("an area by the lengths told", () => {
  /** A figure each of whose sides is told, every length the drawn one by a number. */
  const told = (corners: readonly At[], by: number) => ({
    corners: corners as unknown as Json,
    sides: corners.map(([x, y], i) => {
      const [nx, ny] = corners[(i + 1) % corners.length] as At;
      return { length: by * (Math.abs(nx - x) + Math.abs(ny - y)) };
    }),
  });

  test.each(figures)("of %s is as many squares as the drawing has", (_, corners) => {
    const squares = squaresOf(corners);
    const goal = { area: {} };
    expect(keyOf({ plane: told(corners, 1), goal })).toBe(squares);
    expect(keyOf({ plane: told(corners, 4), goal })).toBe(16 * squares);
    const places = corners.map(([x, y]) => ({ x, y }));
    const cut = rectanglesOf(places).reduce((sum, [across, down]) => sum + across * down, 0);
    expect(cut).toBe(squares);
  });

  test("is of the lengths, never of the drawing: a floor drawn square may be told long", () => {
    const plane = rect(4, 4, [{ length: 20 }, { length: 3 }, {}, {}]);
    expect(keyOf({ plane, goal: { area: {} } })).toBe(60);
  });

  test("leaves the rectangles inside out of what lies between, and refuses more than the figure", () => {
    const inside = [{ from: [1, 1], to: [3, 3], across: 2, down: 2 }];
    const plane = { ...rect(8, 5, [{ length: 8 }, { length: 5 }, {}, {}]), inside };
    const area = (of: Json) => keyOf({ plane, goal: { area: { of } } });
    expect([area("inside"), area("between")]).toEqual([4, 36]);
    const full = [
      { from: [1, 1], to: [3, 3], across: 8, down: 4 },
      { from: [4, 1], to: [6, 3], across: 8, down: 1 },
    ];
    expect(
      errorsOf({ plane: { ...plane, inside: full }, goal: { area: { of: "between" } } }),
    ).toEqual([{ path: "/goal/area", message: "rectangles inside smaller than the figure" }]);
  });
});

describe("a path round a rectangle", () => {
  const bed = (across: number, down: number, path: number, sides?: readonly Side[]) => ({
    ...rect(9, 6, sides),
    inside: [{ from: [1, 1], to: [8, 5], across, down }],
    path,
  });

  test.each([
    [7, 4, 1],
    [20, 10, 2],
    [3, 3, 5],
  ])("of a bed %i by %i, %i wide, lies at both of its ends each way", (across, down, path) => {
    const plane = bed(across, down, path);
    const [long, high] = [across + 2 * path, down + 2 * path];
    const area = (of: Json) => keyOf({ plane, goal: { area: of } });
    expect(area({})).toBe(long * high);
    expect(area({ of: "inside" })).toBe(across * down);
    // The path cut into two long strips and two short ones between them.
    expect(area({ of: "between" })).toBe(2 * long * path + 2 * down * path);
    const asked = bed(across, down, path, [{}, { length: "?" }, {}, {}]);
    expect(keyOf({ plane: asked, goal: { "side-length": {} } })).toBe(high);
  });

  test("tells the bed by the lengths outside it, and a given one that does not fit is refused", () => {
    const outside = rect(9, 6, [{ length: 24 }, { length: 14 }, {}, {}]);
    const inside = [{ from: [1, 1], to: [8, 5] }];
    const plane = { ...outside, inside, path: 2 };
    expect(keyOf({ plane, goal: { area: { of: "inside" } } })).toBe(200);
    expect(errorsOf({ plane: bed(7, 4, 1, [{}, { length: 5 }, {}, {}]) })).toHaveLength(1);
  });

  test("lets an option reckon with it at none, one or both of its ends, and with nothing else", () => {
    const scene = read({ plane: bed(7, 4, 1), operations: { suppose: {} } });
    const outer = (...lengths: readonly unknown[]) =>
      stateOf(scene, { suppose: { outer: lengths } } as unknown as Move);
    for (const across of [7, 8, 9]) {
      for (const down of [4, 5, 6]) {
        expect(outer(across, down)).toEqual({ supposed: { outer: [across, down] } });
      }
    }
    expect(outer(10, 6)).toBe("no-outer");
    expect(outer(6, 9)).toBe("no-outer");
    expect(outer(9)).toBe("not-a-move");
    const bare = read({ plane: rect(9, 6), operations: { suppose: {} } });
    expect(stateOf(bare, { suppose: { outer: [9, 6] } } as Move)).toBe("not-a-move");
  });
});

describe("the way round written in a part", () => {
  const plane = { ...strips(3, 4), told: true, unit: "cm" };
  const goal = (part: number) => ({ perimeter: { part } });
  const errors = (scene: { readonly [member: string]: unknown }) =>
    errorsOf(scene as Json).map(({ path, message }) => `${path} ${message}`);
  const cramped = "/plane/told a part with room for its perimeter in it, on one line or on two";

  test("is the goal's, whether it asks the figure's way round or a side", () => {
    expect(keyOf({ plane: { ...strips(2, 6), told: true }, goal: goal(42) })).toBe(56);
    const sides = strips(2, 6).sides.map((side, i) => (i === 2 ? { length: "?" } : side));
    const asked = { ...strips(2, 6), sides, told: true };
    expect(keyOf({ plane: asked, goal: { "side-length": { part: 42 } } })).toBe(14);
  });

  test("is refused where no goal gives it", () => {
    const none = '/plane/told a goal that gives the part\'s way round, "part"';
    for (const other of [
      {},
      { goal: { shorts: {} } },
      { goal: { perimeter: { of: "part", whole: 72 } } },
    ]) {
      expect(errors({ plane: { ...plane, unit: "m" }, ...other })).toEqual([none]);
    }
  });

  test("is refused on a figure with no part, and by any word but true", () => {
    const { part: _, ...whole } = plane;
    expect(errors({ plane: whole })).toEqual(['/plane/told a figure with a "part" by its sides']);
    expect(errors({ plane: { ...plane, told: 160 }, goal: goal(56) })).toEqual([
      "/plane/told true, or left out",
    ]);
  });

  test("is refused beside another length, which would tell the same", () => {
    const only =
      "/plane/told a figure with no other length given: the way round its part tells them all";
    const sides = plane.sides.map((side, i) => (i === 3 ? { length: 21 } : side));
    expect(errors({ plane: { ...plane, sides }, goal: goal(56) })).toEqual([only]);
    const runs = [{ from: 1, to: 3, length: 21 }];
    expect(errors({ plane: { ...plane, runs }, goal: goal(56) })).toEqual([only]);
  });

  test("needs room for its words on a phone, for longer ones more", () => {
    // A third of a square is some 60 pixels across on a phone, a quarter 45.
    expect(errors({ plane, goal: goal(56) })).toEqual([]);
    expect(errors({ plane, goal: goal(560) })).toEqual([]);
    expect(errors({ plane, goal: goal(5600) })).toEqual([cramped]);
    expect(errors({ plane: { ...plane, unit: "m" }, goal: goal(5600) })).toEqual([]);
    expect(errors({ plane: { ...strips(4, 3), told: true, unit: "cm" }, goal: goal(560) })).toEqual(
      [cramped],
    );
  });

  test("stands on one line in a part too low for two", () => {
    const flat = (high: number) => ({
      corners: [
        [0, 0],
        [12, 0],
        [12, high],
        [12, 12],
        [0, 12],
        [0, high],
      ],
      sides: [{}, {}, {}, {}, {}, {}],
      inner: [
        [
          [12, high],
          [0, high],
        ],
      ],
      scaled: true,
      part: ["side-1", "side-2", "inner-1", "side-6"],
      told: true,
      unit: "m",
    });
    expect(errors({ plane: flat(2), goal: goal(140) })).toEqual([]);
    expect(errors({ plane: flat(1), goal: goal(130) })).toEqual([cramped]);
  });

  test("needs a part that is a rectangle, with nothing inside it", () => {
    const odd = "/plane/told a part that is a rectangle with no side inside it";
    const two = { ...plane, part: ["side-1", "side-2", "inner-2", "side-6", "side-7", "side-8"] };
    expect(errors({ plane: two, goal: goal(80) })).toEqual([odd]);
    // An L beside the small square that makes it a large one.
    const corner = {
      corners: [
        [0, 0],
        [6, 0],
        [12, 0],
        [12, 6],
        [12, 12],
        [0, 12],
      ],
      sides: Array.from({ length: 6 }, () => ({})),
      inner: [
        [
          [6, 0],
          [6, 6],
        ],
        [
          [6, 6],
          [12, 6],
        ],
      ],
      scaled: true,
      part: ["side-1", "inner-1", "inner-2", "side-4", "side-5", "side-6"],
      told: true,
    };
    expect(errors({ plane: corner, goal: goal(48) })).toEqual([odd]);
  });
});

describe("a rectangle inside", () => {
  const floor = rect(12, 8, [{ length: 12 }, { length: 8 }, {}, {}]);
  const rug = (from: At, to: At, across: number, down: number, unit = "m") =>
    errorsOf({
      plane: { ...floor, unit, inside: [{ from: [...from], to: [...to], across, down }] },
    }).map(({ path, message }) => `${path} ${message}`);
  const least = (across: number, down: number) => [
    `/plane/inside/0 a rectangle with room for its lengths in it: drawn at least ${across} across and ${down} down`,
  ];

  test("is drawn large enough for its lengths, and larger for longer ones", () => {
    expect(rug([1, 1], [4, 4], 3, 3)).toEqual([]);
    expect(rug([1, 1], [3, 4], 2, 3)).toEqual(least(3, 3));
    expect(rug([1, 1], [4, 3], 3, 2)).toEqual(least(3, 3));
    expect(rug([1, 1], [4, 4], 3, 3, "дмдм")).toEqual(least(5, 3));
  });
});

describe("the squares of the unit on a figure", () => {
  const grid = (plane: { readonly [member: string]: Json }) =>
    errorsOf({ plane: { ...plane, grid: true } }).map(({ message }) => message);
  const off = "a figure whose every length is as many squares as it is drawn";

  test("are drawn where each length told is as many squares as it is long", () => {
    expect(grid(rect(9, 6))).toEqual([]);
    expect(grid(rect(9, 6, [{ length: 9 }, {}, {}, { length: 6 }]))).toEqual([]);
    const inside = [{ from: [1, 1], to: [8, 5], across: 7, down: 4 }];
    expect(grid({ ...rect(9, 6), inside, path: 1 })).toEqual([]);
  });

  test("are refused beside a length that is not, a side's, a rectangle's inside or a path's", () => {
    expect(grid(rect(9, 6, [{ length: 10 }, {}, {}, {}]))).toEqual([off]);
    const inside = (across: number, down: number) => [{ from: [1, 1], to: [8, 5], across, down }];
    expect(grid({ ...rect(9, 6), inside: inside(6, 4) })).toEqual([off]);
    expect(grid({ ...rect(9, 6), inside: inside(7, 3) })).toEqual([off]);
    expect(grid({ ...rect(9, 6), inside: [{ from: [1, 1], to: [8, 5] }], path: 2 })).toEqual([off]);
  });

  test("are refused on a figure with a side that slants, or longer than a phone lays large", () => {
    const slant = {
      corners: [
        [0, 0],
        [4, 0],
        [4, 4],
      ],
      sides: [{}, {}, {}],
    };
    expect(grid(slant)).toEqual([off]);
    expect(grid(rect(13, 4))).toEqual(["a figure no longer than 12 squares"]);
  });
});
