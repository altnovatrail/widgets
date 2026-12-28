// A sheet cut apart, a triangle in its rectangle and a ring of points, each held to a count that
// knows none of the kind's rules: the unit sides round the parts of every small sheet, the areas by
// the corners, and every way there is to draw lines between a few points.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import {
  allDrawn,
  askTooMuch,
  canDraw,
  completion,
  countsOf,
  endsOf,
  linesOf,
  link,
  linksThrough,
  maxJoined,
  maxLinks,
  maxTold,
  type Ring,
  ringNames,
} from "./degrees.ts";
import { dots } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";
import { maxNumber } from "./scene.ts";
import { cutSupposed, moreOf, type Sheet, sheetPieces, sumBySides, waysRound } from "./sheet.ts";
import { twiceOf } from "./triangle.ts";

const read = (input: unknown): Scene => {
  const scene = dots.read(input as Json);
  if (!scene.ok) throw new Error(JSON.stringify(scene.errors));
  return scene.scene;
};
const errorsOf = (input: unknown): readonly { path: string }[] => {
  const scene = dots.read(input as Json);
  return scene.ok ? [] : scene.errors;
};
const keyOf = (input: unknown): unknown => {
  const proof = proofJson(prove(dots, input as Json, "0"));
  return "key" in proof ? proof.key : proof;
};
/** How many states the solver works through on a scene. */
const statesOf = (input: unknown): number => {
  const graph = stateGraph(dots, input, "0");
  if (!graph.ok) throw new Error("a graph within the kind's limits");
  return graph.graph.nodes.length;
};
const idsOf = (scene: Scene): string[] => parts(scene).map(({ id }) => id);
const play = (scene: Scene, state: State, move: unknown) =>
  dots.play(scene, state, move as Move, { version: 0, seed: "0" });
const reached = (scene: Scene, ...moves: unknown[]): State =>
  moves.reduce<State>((state, move) => {
    const played = play(scene, state, move);
    if (!played.ok) throw new Error(`${JSON.stringify(move)}: ${played.reason}`);
    return played.state;
  }, dots.start(scene));

describe("a sheet cut apart", () => {
  const sheetOf = (across: number, down: number, cuts: readonly object[]) =>
    read({ sheet: { across, down, cuts } }).sheet as Sheet;

  test("has the ways round its parts that the unit sides round them count", () => {
    let seen = 0;
    for (let across = 2; across <= 6; across++) {
      for (let down = 2; down <= 6; down++) {
        for (let x = 1; x < across; x++) {
          for (let y = 0; y < down; y++) {
            const cuts = [{ down: x }, ...(y === 0 ? [] : [{ across: y }])];
            const sheet = sheetOf(across, down, cuts);
            // Each cell of the sheet has a unit side on the edge of its part where it meets none.
            const part = (i: number, j: number) =>
              i < 0 || j < 0 || i >= across || j >= down
                ? -1
                : (i < x ? 0 : 1) + (y > 0 && j >= y ? 2 : 0);
            let sides = 0;
            for (let i = 0; i < across; i++) {
              for (let j = 0; j < down; j++) {
                const near = [part(i - 1, j), part(i + 1, j), part(i, j - 1), part(i, j + 1)];
                sides += near.filter((one) => one !== part(i, j)).length;
              }
            }
            expect(waysRound(sheet), JSON.stringify({ across, down, cuts })).toBe(sides);
            seen += 1;
          }
        }
      }
    }
    expect(seen).toBeGreaterThan(200);
  });

  test("numbers its parts in rows from the top, whatever the order its cuts are given in", () => {
    const sheet = sheetOf(12, 9, [{ down: 8 }, { across: 4 }, { down: 4 }]);
    expect(sheetPieces(sheet).map(({ x, y, width, height }) => [x, y, width, height])).toEqual([
      [0, 0, 4, 4],
      [4, 0, 4, 4],
      [8, 0, 4, 4],
      [0, 4, 4, 5],
      [4, 4, 4, 5],
      [8, 4, 4, 5],
    ]);
  });

  test("takes a cut for a length where all run one way, and what they make fits a box", () => {
    const one = sheetOf(14, 10, [{ down: 5 }, { down: 9 }]);
    expect(moreOf(one, 20)).toBe(80);
    expect([cutSupposed(one, 20), cutSupposed(one, 0), cutSupposed(one, 2.5)]).toEqual([
      true,
      false,
      false,
    ]);
    expect(cutSupposed(one, maxNumber)).toBe(false);
    expect(cutSupposed(sheetOf(12, 9, [{ down: 4 }, { across: 4 }]), 9)).toBe(false);
  });

  test("keys every goal, and asks no state of the solver but the number chosen", () => {
    const sheet = { across: 12, down: 9, cuts: [{ down: 4 }, { down: 8 }, { across: 4 }] };
    const box = [9, 12, 18, 102];
    const operations = { apart: {}, choose: {} };
    const asked = (goal: object) => keyOf({ sheet, box, operations, goal });
    expect(asked({ perimeters: {} })).toBe(102);
    expect(asked({ perimeters: { of: 4 } })).toBe(18);
    expect(asked({ cut: { of: 3 } })).toBe(12);
    // Nothing chosen, and each number of the box: the parts drawn apart are no state of its own.
    expect(statesOf({ sheet, box, operations, goal: { perimeters: {} } })).toBe(5);
    expect(errorsOf({ sheet, goal: { cut: { of: 4 } } })).toMatchObject([{ path: "/goal/cut/of" }]);
    expect(errorsOf({ sheet, goal: { perimeters: { of: 7 } } })).toMatchObject([
      { path: "/goal/perimeters/of" },
    ]);
  });

  test("goes back from all the ways round to the one sheet of its cuts that makes them", () => {
    // Every length the blank side may have, by the ways round counted part by part.
    const made = (across: number, down: number, cuts: Sheet["cuts"]) =>
      waysRound(sheetOf(across, down, cuts.map(({ way, at }) => ({ [way]: at })) as never));
    for (const [across, down, cuts] of [
      [12, 9, [{ down: 4 }, { down: 8 }, { across: 4 }]],
      [12, 9, [{ across: 5 }]],
      [10, 10, [{ down: 3 }, { across: 4 }, { across: 7 }]],
    ] as const) {
      const sheet = { across, down, cuts };
      const read = sheetOf(across, down, cuts as never);
      const sum = waysRound(read);
      const lengths = Array.from({ length: 20 }, (_, i) => i + 9);
      expect(lengths.filter((long) => made(across, long, read.cuts) === sum)).toEqual([down]);
      for (const blank of ["down", "across"] as const) {
        const side = blank === "down" ? down : across;
        const asked = (ask: string) =>
          keyOf({ sheet: { ...sheet, blank: [blank] }, goal: { whole: { sum, ask } } });
        expect([asked(blank), asked("round")]).toEqual([side, 2 * (across + down)]);
        const { told, sides } = sumBySides({ ...read, blank: [blank] });
        expect((sum - (told ?? 0)) / sides).toBe(side);
      }
    }
  });

  test("takes a sheet with no length written for a square, and refuses one that is none", () => {
    const sheet = { across: 50, down: 50, blank: ["across", "down"], cuts: [{ down: 10 }] };
    for (const [ask, key] of [
      ["round", 200],
      ["down", 50],
      ["across", 50],
    ] as const) {
      expect(keyOf({ sheet, goal: { whole: { sum: 300, ask } } })).toBe(key);
    }
    expect(
      errorsOf({ sheet: { ...sheet, across: 60 }, goal: { whole: { sum: 320, ask: "down" } } }),
    ).toMatchObject([{ path: "/goal/whole" }]);
  });

  test("gives each part its colour, as many as the cuts make", () => {
    const sheet = { across: 6, down: 4, cuts: [{ down: 3 }] };
    expect(read({ sheet: { ...sheet, colors: ["green", "green"] } }).sheet?.colors).toEqual([
      "green",
      "green",
    ]);
    expect(read({ sheet }).sheet?.colors).toBeNull();
  });
});

describe("a triangle in its rectangle", () => {
  test("has the areas its corners give, wherever its top stands", () => {
    const twice = (corners: readonly (readonly [number, number])[]) =>
      Math.abs(
        corners.reduce((sum, [x, y], i) => {
          const [u, v] = corners[(i + 1) % corners.length] as [number, number];
          return sum + x * v - u * y;
        }, 0),
      );
    for (const [base, height] of [
      [10, 6],
      [7, 5],
      [4, 6],
    ] as const) {
      for (let top = 0; top <= base; top++) {
        const [a, b, t, foot] = [
          [0, height],
          [base, height],
          [top, 0],
          [top, height],
        ] as const;
        const of = (part: Parameters<typeof twiceOf>[2]) => twiceOf({ base, height }, top, part);
        expect(of("triangle")).toBe(twice([a, t, b]));
        expect(of("left-half")).toBe(twice([a, t, foot]));
        expect(of("right-half")).toBe(twice([foot, t, b]));
        expect(of("left")).toBe(twice([a, [0, 0], t, foot]));
        expect(of("right")).toBe(twice([foot, t, [base, 0], b]));
        expect(of("rectangle")).toBe(twice([a, [0, 0], [base, 0], b]));
      }
    }
  });

  test("slides past a place whose halves are no whole numbers, and is refused where a goal asks one", () => {
    const triangle = { base: 10, height: 7, tops: [4] };
    const box = [14, 21, 35, 70];
    const operations = { height: {}, slide: {}, choose: {} };
    const scene = read({ triangle, box, operations, goal: { area: {} } });
    expect(reached(scene, { slide: 3 }, { height: {} })).toEqual({
      height: true,
      top: 3,
      chosen: null,
    });
    expect(keyOf({ triangle, box, operations, goal: { area: {} } })).toBe(35);
    const still = { triangle: { ...triangle, tops: [3] }, box, operations: { choose: {} } };
    expect(errorsOf({ ...still, goal: { area: { of: "left-half" } } })).toMatchObject([
      { path: "/goal/area" },
    ]);
    expect(errorsOf({ ...still, goal: { area: { of: "middle" } } })).toMatchObject([
      { path: "/goal/area/of" },
    ]);
  });

  test("is painted in its colour, its height dashed from the start with no tap to draw it", () => {
    const fin = { base: 30, height: 18, tops: [24], color: "gray", dashed: true };
    const scene = read({ triangle: fin, goal: { area: {} } });
    expect(scene.triangle).toMatchObject({ color: "gray", dashed: true });
    expect(keyOf({ triangle: fin, goal: { area: {} } })).toBe(270);
    expect(idsOf(scene)).toEqual(["rectangle-1", "triangle-1", "height"]);
    const two = read({ triangle: { ...fin, tops: [0, 24] } });
    expect(idsOf(two)).not.toContain("height");
    const plain = read({ triangle: { base: 30, height: 18, tops: [24] } });
    expect(plain.triangle).toMatchObject({ color: null, dashed: false });
    expect(errorsOf({ triangle: fin, operations: { height: {} } })).toMatchObject([
      { path: "/operations/height" },
    ]);
  });

  test("refuses the moves its picture has no place for", () => {
    const scene = read({
      triangle: { base: 12, height: 7, tops: [0, 4] },
      operations: { slide: {}, suppose: {} },
    });
    const start = dots.start(scene);
    const refused = (move: unknown) => {
      const played = play(scene, start, move);
      return played.ok ? "" : played.reason;
    };
    expect(refused({ slide: 0 })).toBe("there");
    expect(refused({ slide: 13 })).toBe("no-place");
    expect(refused({ slide: "4" })).toBe("not-a-move");
    expect(refused({ height: {} })).toBe("op-not-in-scene");
    expect(refused({ suppose: { area: "square" } })).toBe("not-a-move");
    expect(reached(scene, { slide: 4 })).toMatchObject({ top: 4 });
    expect(
      errorsOf({ triangle: { base: 12, height: 7, tops: [0, 4] }, operations: { height: {} } }),
    ).toMatchObject([{ path: "/operations/height" }]);
  });
});

describe("a ring of points", () => {
  /** Every list of numbers that some lines between so many points give them. */
  const drawable = (count: number): Set<string> => {
    const lines = linesOf(count);
    const found = new Set<string>();
    for (let set = 0; set < 2 ** lines.length; set++) {
      const held = lines.filter((_, i) => Math.floor(set / 2 ** i) % 2 === 1);
      found.add(countsOf(count, held).join());
    }
    return found;
  };
  const lists = (count: number): number[][] =>
    Array.from({ length: count ** count }, (_, n) =>
      Array.from({ length: count }, (_unused, i) => Math.floor(n / count ** i) % count),
    );

  test.each([3, 4, 5])(
    "tells of every list of %i numbers whether lines give it, and draws them",
    (count) => {
      const found = drawable(count);
      for (const wants of lists(count)) {
        const can = found.has(wants.join());
        expect(canDraw(wants), wants.join()).toBe(can);
        const lines = completion(wants, []);
        expect(lines === undefined, wants.join()).toBe(!can);
        if (lines !== undefined) expect(countsOf(count, lines)).toEqual(wants);
      }
    },
  );

  test("tells which points ask for more than there is, by the fewest of them", () => {
    expect(askTooMuch([3, 1, 0, 1])).toEqual({ asked: [3], given: [1, 1] });
    expect(askTooMuch([1, 3, 1, 3])).toEqual({ asked: [3, 3], given: [2, 1, 1] });
    expect(askTooMuch([1, 0, 0])).toEqual({ asked: [1], given: [] });
    expect(askTooMuch([4, 3, 3, 2, 2])).toBeNull();
    expect(askTooMuch([3, 3, 3, 3, 3, 3, 3])).toBeNull();
  });

  test("finishes a drawing begun wherever one can be, and leaves none that cannot", () => {
    const wants = [3, 3, 2, 2, 2];
    const lines = linesOf(5);
    for (let set = 0; set < 2 ** lines.length; set++) {
      const held = lines.filter((_, i) => Math.floor(set / 2 ** i) % 2 === 1);
      if (held.length > 3) continue;
      const free = lines.filter((line) => !held.includes(line));
      let can = false;
      for (let more = 0; more < 2 ** free.length && !can; more++) {
        const all = [...held, ...free.filter((_, i) => Math.floor(more / 2 ** i) % 2 === 1)];
        can = countsOf(5, all).every((has, i) => has === wants[i]);
      }
      const rest = completion(wants, held);
      expect(rest !== undefined, held.join()).toBe(can);
      if (rest !== undefined) expect(countsOf(5, [...held, ...rest])).toEqual(wants);
    }
  });

  test("draws the most lines there are, nine points each joined to every other", () => {
    const every = Array.from({ length: 9 }, () => 8);
    expect(completion(every, [])).toHaveLength(maxLinks);
    const scene = { degrees: every, operations: { link: {} }, goal: { possible: {} } };
    expect(keyOf(scene)).toBe(maxLinks);
    // One state for each line of the one way the solver draws, and the ring with none.
    expect(statesOf(scene)).toBe(maxLinks + 1);
  });

  test("joins two points and parts them, and refuses what is no line", () => {
    const ring = read({ degrees: [2, 2, 2] }).ring as Ring;
    expect(link(ring, [], ["B", "A"])).toEqual(["seg:A-B"]);
    expect(link(ring, ["seg:A-B"], ["A", "B"])).toEqual([]);
    expect(link(ring, [], ["A", "A"])).toBe("itself");
    expect(link(ring, [], ["A", "D"])).toBe("no-point");
    expect(link(ring, [], "AB")).toBe("not-a-move");
    expect(
      linksThrough(ring, [
        ["A", "B"],
        ["B", "A"],
      ]),
    ).toBe("taken");
    expect(
      linksThrough(ring, [
        ["C", "A"],
        ["B", "A"],
      ]),
    ).toEqual(["seg:A-B", "seg:A-C"]);
    expect(linesOf(3).map(endsOf)).toEqual([
      ["A", "B"],
      ["A", "C"],
      ["B", "C"],
    ]);
    expect(ringNames).toHaveLength(12);
  });

  test("counts the lines of twelve points at the most, and draws those of nine", () => {
    const wants = (count: number, each: number) => Array.from({ length: count }, () => each);
    expect(keyOf({ degrees: wants(12, 11), goal: { lines: {} } })).toBe(maxTold);
    expect(keyOf({ degrees: [...wants(11, 11), "?"], goal: { wanted: { lines: maxTold } } })).toBe(
      11,
    );
    expect(errorsOf({ degrees: wants(13, 2) })).toMatchObject([{ path: "/degrees" }]);
    for (const operation of ["link", "suppose"]) {
      const scene = (count: number) => ({
        degrees: wants(count, 2),
        operations: { [operation]: {} },
      });
      expect(errorsOf(scene(maxJoined + 1))).toMatchObject([{ path: `/operations/${operation}` }]);
      expect(errorsOf(scene(maxJoined))).toEqual([]);
    }
  });

  test("is met by any lines that give each point its number, and by nothing short of it", () => {
    const scene = read({
      degrees: [2, 2, 2, 2],
      operations: { link: {} },
      goal: { possible: {} },
    });
    const ways = [
      ["AB", "BC", "CD", "AD"],
      ["AC", "BC", "BD", "AD"],
      ["AB", "BD", "CD", "AC"],
    ];
    for (const way of ways) {
      const moves = way.map((ends) => ({ link: [...ends] }));
      expect(dots.meets(scene, reached(scene, ...moves.slice(1)))).toBe(false);
      const state = reached(scene, ...moves);
      expect(dots.meets(scene, state)).toBe(true);
      expect(allDrawn(scene.ring as Ring, state.links as string[])).toBe(true);
    }
  });

  test("asks one point's number by the lines, and refuses one no lines give", () => {
    const asked = (lines: number) => ({
      degrees: [4, 3, 3, 2, "?"],
      box: [1, 2, 3],
      operations: { choose: {} },
      goal: { wanted: { lines } },
    });
    expect(keyOf(asked(7))).toBe(2);
    for (const lines of [5, 6, 9]) {
      const errors = errorsOf(asked(lines));
      if (lines === 6) expect(errors).toMatchObject([{ path: "/goal/wanted/lines" }]);
      else expect(errors.length, String(lines)).toBeGreaterThan(0);
    }
    expect(errorsOf({ ...asked(7), goal: { lines: {} } })).toMatchObject([{ path: "/goal/lines" }]);
    expect(errorsOf({ ...asked(7), operations: { choose: {}, link: {} } })).toMatchObject([
      { path: "/operations/link" },
    ]);
  });
});

test("the parts of a state from outside the kind count for what they are", () => {
  const sheet = read({
    sheet: { across: 12, down: 9, cuts: [{ down: 4 }] },
    operations: { apart: {} },
  });
  expect(play(sheet, { apart: "yes" } as never, { apart: {} })).toMatchObject({
    ok: true,
    state: { apart: true },
  });
  const triangle = read({
    triangle: { base: 10, height: 6, tops: [4] },
    operations: { slide: {} },
  });
  expect(play(triangle, { top: 40 } as never, { slide: 4 })).toEqual({
    ok: false,
    reason: "there",
  });
  const ring = read({ degrees: [2, 2, 2], operations: { link: {} } });
  expect(
    play(ring, { links: ["seg:B-C", "seg:B-Z"] } as never, { link: ["A", "B"] }),
  ).toMatchObject({
    ok: true,
    state: { links: ["seg:A-B", "seg:B-C"] },
  });
});

describe("a scene of these pictures that says what is no picture of theirs", () => {
  const cuts = [{ down: 4 }];
  const sheet = { across: 12, down: 9, cuts };
  const triangle = { base: 10, height: 6, tops: [4] };
  const ring = [2, 2, 2];
  const plane = {
    corners: [
      [0, 0],
      [4, 0],
      [4, 4],
      [0, 4],
    ],
    sides: [{}, {}, {}, {}],
    scaled: true,
  };
  const listed = (shorts: unknown) => ({
    plane,
    box: [1, 2, 4],
    operations: { measure: { shorts }, choose: {} },
    goal: { shorts: {} },
  });

  test.each<[string, object]>([
    ["/sheet", { sheet: 12 }],
    ["/sheet/across", { sheet: { ...sheet, across: 1 } }],
    ["/sheet/unit", { sheet: { ...sheet, unit: "centimetres" } }],
    ["/sheet/blank", { sheet: { ...sheet, blank: [] } }],
    ["/sheet/blank", { sheet: { ...sheet, blank: ["down", "down"] } }],
    ["/sheet/cuts", { sheet: { ...sheet, cuts: [] } }],
    ["/sheet/cuts/0", { sheet: { ...sheet, cuts: [4] } }],
    ["/sheet/cuts/0", { sheet: { ...sheet, cuts: [{ down: 4, across: 4 }] } }],
    [
      "/sheet",
      {
        sheet: {
          across: 1000,
          down: 1000,
          cuts: [500, 250, 750].map((down) => ({ down })).concat([{ down: 125 }]),
        },
      },
    ],
    ["/goal/cut", { sheet, goal: { cut: 1 } }],
    ["/goal/cut", { sheet, goal: { cut: {} } }],
    ["/goal/cut", { sheet, goal: { cut: { of: 1, more: 18 } } }],
    ["/goal/cut/of", { sheet, goal: { cut: { of: 0 } } }],
    ["/goal/cut/of", { sheet: { ...sheet, blank: ["down"] }, goal: { cut: { of: 1 } } }],
    ["/goal/cut/more", { sheet, goal: { cut: { more: 0 } } }],
    [
      "/goal/cut/more",
      { sheet: { ...sheet, cuts: [...cuts, { across: 4 }] }, goal: { cut: { more: 42 } } },
    ],
    ["/goal/perimeters/of", { sheet, goal: { perimeters: { of: 0 } } }],
    ["/goal/whole", { sheet, goal: { whole: 18 } }],
    ["/goal/whole/sum", { sheet, goal: { whole: { sum: 0, ask: "down" } } }],
    ["/goal/whole/ask", { sheet, goal: { whole: { sum: 18, ask: "cut" } } }],
    ["/goal/whole/ask", { sheet, goal: { whole: { sum: 18, ask: "down" } } }],
    ["/goal/whole", { degrees: ring, goal: { whole: { sum: 18, ask: "round" } } }],
    ["/sheet/colors", { sheet: { ...sheet, colors: "green" } }],
    ["/sheet/colors", { sheet: { ...sheet, colors: cuts.concat(cuts).map(() => "white") } }],
    ["/goal/perimeters", { degrees: ring, goal: { perimeters: {} } }],
    ["/goal/lines", { sheet, goal: { lines: {} } }],
    ["/operations/apart", { degrees: ring, operations: { apart: {} } }],
    ["/operations/link", { sheet, operations: { link: {} } }],
    ["/operations/slide", { sheet, operations: { slide: {} } }],
    ["/operations/height", { triangle: { ...triangle, tops: [0, 4] }, operations: { height: {} } }],
    ["/triangle", { triangle: [] }],
    ["/triangle/base", { triangle: { ...triangle, base: 0 } }],
    ["/triangle/unit", { triangle: { ...triangle, unit: "" } }],
    ["/triangle/color", { triangle: { ...triangle, color: "white" } }],
    ["/triangle/dashed", { triangle: { ...triangle, dashed: 1 } }],
    ["/triangle/tops/0", { triangle: { ...triangle, tops: [11] } }],
    ["/triangle/tops/1", { triangle: { ...triangle, tops: [4, 4] } }],
    ["/goal/area", { triangle, goal: { area: 30 } }],
    ["/goal/area/of", { triangle, goal: { area: { of: "corner" } } }],
    ["/goal/area", { triangle: { ...triangle, tops: [0, 4] }, goal: { area: { of: "left" } } }],
    ["/degrees", { degrees: [1, 1] }],
    ["/degrees/2", { degrees: ["?", 1, "?"] }],
    ["/goal/lines", { degrees: ["?", 1, 1], goal: { lines: {} } }],
    ["/goal/lines", { degrees: ring, goal: { lines: 3 } }],
    ["/goal/wanted", { degrees: ring, goal: { wanted: { lines: 3 } } }],
    ["/goal/wanted/lines", { degrees: ["?", 1, 1], goal: { wanted: { lines: 0 } } }],
    ["/operations/measure/shorts", listed([])],
    ["/operations/measure/shorts/0", listed([0])],
    ["/operations/measure/shorts/1", listed([1, 1])],
  ])("is refused at %s", (path, scene) => {
    expect(errorsOf(scene).map((error) => error.path)).toContain(path);
  });
});
