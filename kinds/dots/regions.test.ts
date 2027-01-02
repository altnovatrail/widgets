// The areas of a picture, by lengths and by shares: what each figure of a lesson's scene comes to,
// exact and whatever its drawing; what a scene is refused for, each at its place; what a learner's
// hand does and is refused; what an option adds and takes away; the move the solver gives next; and a
// state from outside, whose marks the scene has no place for count as none.
import { describe, expect, test } from "vitest";
import { fractionText } from "../../cores/arith.ts";
import { stateGraph } from "../../cores/search.ts";
import { dots } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { areaOfFigure, isPlain, type Regions } from "./regions.ts";
import { nextWorked, passesTo, type RegionsGoal, regionsAnswer, workedOf } from "./regionsPlay.ts";
import { neighbours, shareOf } from "./shares.ts";
import fork from "./vectors/area-6-fork.json" with { type: "json" };
import heights from "./vectors/area-6-heights.json" with { type: "json" };
import parallel from "./vectors/area-6-key-parallel.json" with { type: "json" };
import slideTo from "./vectors/area-6-key-slide.json" with { type: "json" };
import midpoints from "./vectors/area-6-midpoints.json" with { type: "json" };
import riddle from "./vectors/area-6-riddle.json" with { type: "json" };
import across from "./vectors/area-ratios-6-across.json" with { type: "json" };
import bothSides from "./vectors/area-ratios-6-both-sides.json" with { type: "json" };
import forkLine from "./vectors/area-ratios-6-fork-line.json" with { type: "json" };
import line from "./vectors/area-ratios-6-key-line.json" with { type: "json" };
import passed from "./vectors/area-ratios-6-key-pass.json" with { type: "json" };
import threeSides from "./vectors/area-ratios-6-three-sides.json" with { type: "json" };
import passes from "./vectors/dots-shares-passes.json" with { type: "json" };

type Members = Record<string, unknown>;

const read = (raw: unknown): Scene => {
  const one = dots.read(raw);
  if (!one.ok) throw new Error(JSON.stringify(one.errors));
  return one.scene;
};
const errorsOf = (raw: unknown) => {
  const one = dots.read(raw);
  return one.ok ? [] : one.errors;
};
const regionsOf = (raw: unknown): Regions => read(raw).regions as Regions;
const areaIn = (raw: unknown, figure: string): string =>
  fractionText(areaOfFigure(regionsOf(raw), figure));
const ctx = { version: 0, seed: "0" };
const played = (scene: Scene, ...moves: readonly Move[]): State =>
  moves.reduce<State>((state, move) => {
    const one = dots.play(scene, state, move, ctx);
    if (!one.ok) throw new Error(`${JSON.stringify(move)}: ${one.reason}`);
    return one.state;
  }, dots.start(scene));
const reasonOf = (scene: Scene, move: unknown, state: State = dots.start(scene)) => {
  const one = dots.play(scene, state, move as Move, ctx);
  return one.ok ? undefined : one.reason;
};

const without = (all: Members): Members =>
  Object.fromEntries(Object.entries(all).filter(([, value]) => value !== undefined));

/** A scene with members of its picture, and then of its own, in place of those it has; an undefined one goes. */
const edited = (
  { scene }: { readonly scene: object },
  picture: Members,
  more: Members = {},
): Members => {
  const whole = scene as Members;
  const name = "slide" in whole ? "slide" : "shares";
  const own = without({ ...(whole[name] as Members), ...picture });
  return without({ ...whole, [name]: own, ...more });
};

// A triangle of 3, 4 and 5 and a square beside it, by lengths.
const slide = (told: Members, more: Members = {}) => ({
  slide: without({ points: { A: [0, 0], B: [4, 0], C: [0, 3] }, figures: ["ABC"], ...told }),
  ...more,
});
// A triangle with a point on its base, by shares.
const shares = (told: Members, more: Members = {}) => ({
  shares: without({
    points: { A: [30, 0], B: [0, 60], C: [90, 60], D: { on: "BC", parts: [1, 2] } },
    figures: ["ABC"],
    lines: ["AD"],
    told: [{ figure: "ABD", area: 4 }],
    ...told,
  }),
  ...more,
});

describe("what an area comes to", () => {
  test("by lengths, is what the places give, a whole number or not", () => {
    expect(areaIn(fork.scene, "ACD")).toBe("40");
    expect(areaIn(fork.scene, "COD")).toBe("25");
    expect(areaIn(fork.scene, "AOB")).toBe("9");
    expect(areaIn(heights.scene, "ABP")).toBe("60");
    const moved = {
      points: { A: [6, 0], B: [12, 0], C: [9, 8], D: [0, 8], O: { cross: ["AC", "BD"] } },
      lengths: undefined,
      told: undefined,
    };
    const askew = edited(fork, moved, { goal: undefined, operations: undefined, box: undefined });
    expect(areaIn(askew, "ADO")).toBe("72/5");
  });

  test("in squares of the places, is the unit that the scene gives them", () => {
    expect(areaIn(midpoints.scene, "AKON")).toBe("13");
    expect(areaIn(midpoints.scene, "DMON")).toBe("16");
  });

  test("by shares, comes from the parts of the lines and one area told, however the corners are drawn", () => {
    expect(areaIn(passed.scene, "ACD")).toBe("16");
    expect(areaIn(threeSides.scene, "DEF")).toBe("28");
    expect(areaIn(across.scene, "ADO")).toBe("8");
    const drawn = { A: [900, 10], B: [20, 30], C: [400, 800] };
    const { points } = passed.scene.shares;
    const moved = edited(passed, { points: { ...points, ...drawn } });
    expect(areaIn(moved, "ACD")).toBe("16");
  });

  test("is the same whichever way the figure is named", () => {
    for (const name of ["ACD", "CAD", "DCA"]) expect(areaIn(passed.scene, name)).toBe("16");
  });

  test("shares a line: two triangles of one tip are as their bases", () => {
    const regions = regionsOf(passed.scene);
    expect(neighbours(regions, "ABD", "ACD")).toEqual({ tip: "A", bases: ["BD", "CD"] });
    expect(shareOf(regions, "ABD", "ACD")).toEqual({ num: 2, den: 1 });
    expect(neighbours(regions, "BDE", "ACD")).toBeUndefined();
    expect(neighbours(regions, "ABCD", "ACD")).toBeUndefined();
  });

  test("is written within a figure that no line drawn runs through", () => {
    const regions = regionsOf(passed.scene);
    expect(isPlain(regions, regions.stretches, "ACD")).toBe(true);
    expect(isPlain(regions, regions.stretches, "ABD")).toBe(false);
    expect(isPlain(regions, regions.stretches, "ACE")).toBe(false);
  });
});

describe("a picture of areas", () => {
  const place = "/slide/points/D";
  test.each([
    [
      "a point named in small",
      slide({ points: { a: [0, 0], B: [4, 0] }, figures: undefined }),
      "/slide/points/a",
    ],
    ["a lone point", slide({ points: { A: [0, 0] }, figures: undefined }), "/slide/points"],
    [
      "a place past the sheet",
      slide({ points: { A: [0, 0], B: [101, 0], C: [0, 3] } }),
      "/slide/points/B/0",
    ],
    [
      "a point told by itself",
      slide({ points: { A: [0, 0], B: [4, 0], C: [0, 3], D: { on: "AD", parts: [1, 1] } } }),
      place,
    ],
    [
      "a line of one point twice",
      slide({ points: { A: [0, 0], B: [4, 0], C: [0, 3], D: { on: "AA", parts: [1, 1] } } }),
      place,
    ],
    [
      "a part too great",
      slide({ points: { A: [0, 0], B: [4, 0], C: [0, 3], D: { on: "AB", parts: [1, 7] } } }),
      `${place}/parts/1`,
    ],
    [
      "parts marked untold as false",
      slide({
        points: { A: [0, 0], B: [4, 0], C: [0, 3], D: { on: "AB", parts: [1, 1], untold: false } },
      }),
      `${place}/untold`,
    ],
    [
      "a crossing of one line",
      slide({ points: { A: [0, 0], B: [4, 0], C: [0, 3], D: { cross: ["AB"] } } }),
      `${place}/cross`,
    ],
    [
      "a crossing of lines side by side",
      slide({ points: { A: [0, 0], B: [4, 0], C: [0, 3], E: [4, 3], D: { cross: ["AB", "CE"] } } }),
      place,
    ],
    [
      "two points in one place",
      slide({ points: { A: [0, 0], B: [4, 0], C: [0, 3], D: [0, 3] } }),
      place,
    ],
    ["a figure of a point it has not", slide({ figures: ["ABX"] }), "/slide/figures/0"],
    [
      "a figure whose sides cross",
      slide({ points: { A: [0, 0], B: [4, 0], C: [0, 3], D: [4, 3] }, figures: ["ABCD"] }),
      "/slide/figures/0",
    ],
    ["a figure twice", slide({ figures: ["ABC", "CAB"] }), "/slide/figures/1"],
    ["a line to a point it has not", slide({ lines: ["AX"] }), "/slide/lines/0"],
    ["a unit that is no word", slide({ unit: "cm2" }), "/slide/unit"],
    [
      "a length off a side that slants",
      slide({ lengths: [{ side: "BC", length: 6 }] }),
      "/slide/lengths/0/length",
    ],
    [
      "an area its places do not give",
      slide({ told: [{ figure: "ABC", area: 12 }] }),
      "/slide/told/0/area",
    ],
    [
      "squares beside a length",
      slide({ squares: 2, lengths: [{ side: "AB", length: 4 }] }),
      "/slide/squares",
    ],
    [
      "a height to a side that slants",
      slide({ heights: [{ from: "A", to: "BC" }] }),
      "/slide/heights/0/to",
    ],
    [
      "a height from no point",
      slide({ heights: [{ from: 3, to: "AB" }] }),
      "/slide/heights/0/from",
    ],
    [
      "an area told of a figure not drawn whole",
      slide({
        points: { A: [0, 0], B: [4, 0], C: [4, 3], D: [0, 3] },
        figures: ["ABCD"],
        told: [{ figure: "ABC", area: 6 }],
      }),
      "/slide/told/0/figure",
    ],
    ["a height of nothing", slide({ heights: [{ from: "C", to: "AC" }] }), "/slide/heights/0/to"],
    ["no areas told", shares({ told: [] }), "/shares/told"],
    [
      "three places on one line",
      shares({ points: { A: [0, 0], B: [50, 0], C: [90, 0], D: { on: "BC", parts: [1, 2] } } }),
      "/shares/points",
    ],
    [
      "a point no line leads to",
      shares({
        lines: undefined,
        figures: ["ABD"],
        points: { A: [30, 0], B: [0, 60], C: [90, 60], D: { on: "BC", parts: [1, 2] } },
      }),
      "/shares/lines",
    ],
  ])("is refused with %s", (_, raw, path) => {
    expect(errorsOf(raw).map((one) => one.path)).toContain(path);
    for (const { message } of errorsOf(raw)) expect(message).not.toBe("");
  });

  const tipped = (triangle: Members, more: Members = {}) =>
    slide({
      points: { A: [0, 4], B: [6, 4] },
      figures: undefined,
      triangle: { base: "AB", from: [0, 0], to: [12, 0], tips: [0], ...triangle },
      ...more,
    });
  test.each([
    ["steps that end between two places", tipped({ steps: 5 }), "/slide/triangle/steps"],
    ["a line of one place", tipped({ to: [0, 0] }), "/slide/triangle/to"],
    ["more places than a finger tells", tipped({ to: [60, 0] }), "/slide/triangle/to"],
    ["a line that leaves the base's way", tipped({ to: [12, 2] }), "/slide/triangle/to"],
    ["a line on the base", tipped({ from: [0, 4], to: [12, 4] }), "/slide/triangle/to"],
    ["a tip off its line", tipped({ tips: [13] }), "/slide/triangle/tips/0"],
    ["a tip with a point's letter", tipped({ name: "A" }), "/slide/triangle/name"],
  ])("is refused with a tip's line of %s", (_, raw, path) => {
    expect(errorsOf(raw).map((one) => one.path)).toContain(path);
  });

  test("has a height between two places in thirds of a unit, a whole number of units apart", () => {
    const raw = (parts: number[]) =>
      slide({
        points: {
          A: [0, 0],
          B: [10, 0],
          C: { on: "AB", parts: [1, 2] },
          D: [0, 30],
          E: [10, 30],
          F: { on: "DE", parts: [1, 2] },
          G: [1, 60],
          H: [11, 60],
          P: { on: "GH", parts },
        },
        figures: undefined,
        lines: ["AB", "CF", "DE", "GH"],
        heights: [{ from: "P", to: "CF" }],
      });
    expect(regionsOf(raw([1, 2])).slide?.heights).toMatchObject([{ to: "CF", length: 1 }]);
    expect(errorsOf(raw([1, 1])).map((one) => one.path)).toEqual(["/slide/heights/0/to"]);
  });

  test("names its tip, and steps along its line as far as it says", () => {
    const { slide: read } = regionsOf(tipped({ steps: 4, name: "C" }));
    expect(read?.triangle?.places.map(({ left }) => left)).toEqual([0, 3, 6, 9, 12]);
    expect(read?.triangle?.name).toBe("C");
  });

  test("has parts that come to a grid fine enough to be exact, or is refused", () => {
    const points: Members = { A: [0, 0], B: [900, 0], C: [0, 900] };
    for (const [i, name] of [..."DEFGHI"].entries()) {
      points[name] = { on: `${name === "D" ? "A" : "CDEFGH"[i]}B`, parts: [5, 6] };
    }
    const raw = { shares: { points, figures: ["ABC"], told: [{ figure: "ABC", area: 1 }] } };
    const [error] = errorsOf(raw);
    expect(error?.path).toBe("/shares/points");
    expect(error?.message).toMatch(/fine grid/);
  });

  test("is alone in its scene, and asks of a goal what the picture has", () => {
    const asks = (goal: unknown, raw: Members = fork.scene) => errorsOf({ ...raw, goal });
    expect(asks({ area: {} })[0]?.message).toMatch(/no triangle's tip slides/);
    expect(asks({ difference: ["AOB", "COD"] })[0]).toEqual({
      path: "/goal/difference",
      message: "the larger of the two first",
    });
    expect(asks({ difference: ["AOB"] })[0]?.path).toBe("/goal/difference");
    expect(asks({ times: ["ACD", "COD"] })[0]?.message).toBe("a whole number: it comes to 8/5");
    expect(asks({ tip: 3 }, slideTo.scene)).toEqual([]);
    expect(asks({ tip: 0 }, slideTo.scene)[0]?.message).toMatch(/another place/);
    expect(asks({ tip: 9 }, slideTo.scene)[0]?.message).toMatch(/a place of the tip/);
    expect(asks({ parallel: "DF" }, parallel.scene)[0]?.path).toBe("/goal/parallel");
    expect(asks({ "drawn-line": ["AB"] }, line.scene)[0]?.path).toBe("/goal/drawn-line");
    expect(asks({ "drawn-line": ["CE"] }, edited(line, {}, { operations: undefined }))).toEqual(
      expect.arrayContaining([
        { path: "/goal/drawn-line", message: "the operation link, which draws the line" },
      ]),
    );
  });

  test("plays only what it has", () => {
    const plays = (raw: Members, operations: Members) =>
      errorsOf({ ...raw, operations, goal: undefined }).map((one) => one.path);
    const bare = (raw: Members) => {
      const { goal: _, ...rest } = raw;
      return rest;
    };
    expect(plays(bare(fork.scene), { slide: {} })).toContain("/operations/slide");
    expect(plays(bare(passed.scene), { link: {}, pass: {} })).toContain("/operations/link");
    expect(plays(bare(slide({})), { link: {} })).toContain("/operations/link");
    const all = {
      told: [
        { figure: "ABD", area: 4 },
        { figure: "ACD", area: 8 },
      ],
    };
    expect(plays(shares(all), { pass: {} })).toContain("/operations/pass");
  });
});

describe("a tip slid", () => {
  const scene = read(slideTo.scene);

  test("goes to a place of its line, and the goal is met at the one asked alone", () => {
    expect(played(scene, { slide: 3 })).toMatchObject({ top: 3 });
    expect(dots.meets(scene, played(scene, { slide: 3 }))).toBe(false);
    expect(dots.meets(scene, played(scene, { slide: 3 }, { slide: 7 }))).toBe(true);
    expect(reasonOf(scene, { slide: 0 })).toBe("there");
    expect(reasonOf(scene, { slide: 8 })).toBe("no-place");
    expect(reasonOf(scene, { slide: "up" })).toBe("not-a-move");
  });

  test("takes away an option's areas, under which its triangle is not drawn", () => {
    const scene = read(
      slide(
        {
          points: { A: [0, 4], B: [6, 4], C: [3, 0] },
          triangle: { base: "AB", from: [0, 0], to: [12, 0], tips: [0] },
        },
        { operations: { slide: {}, suppose: {} } },
      ),
    );
    const supposed = played(scene, { suppose: { areas: { add: ["ABC"] } } });
    expect(supposed.supposed).not.toBeNull();
    expect(dots.play(scene, supposed, { slide: 12 }, ctx)).toMatchObject({
      ok: true,
      state: { top: 12, supposed: null },
    });
  });

  test("leaves the area as it is, which the scene asks wherever the tip stands", () => {
    const strip = read(riddle.scene);
    for (const top of [0, 11, 20]) {
      expect(dots.meets(strip, played(strip, { slide: top }, { choose: 12 }))).toBe(true);
      expect(dots.meets(strip, played(strip, { slide: top }, { choose: 24 }))).toBe(false);
    }
  });
});

describe("a line drawn", () => {
  test("by lengths, stands in place of the one before, and is met by any beside the side asked", () => {
    const scene = read(parallel.scene);
    const first = played(scene, { link: ["A", "C"] });
    expect(first).toMatchObject({ links: ["seg:A-C"] });
    const next = played(scene, { link: ["A", "C"] }, { link: ["F", "C"] });
    expect(next).toMatchObject({ links: ["seg:C-F"] });
    expect(dots.meets(scene, first)).toBe(false);
    expect(dots.meets(scene, next)).toBe(true);
    expect(reasonOf(scene, { link: ["A", "B"] })).toBe("line-there");
    expect(reasonOf(scene, { link: ["A", "A"] })).toBe("itself");
    expect(reasonOf(scene, { link: ["A", "X"] })).toBe("no-point");
    expect(reasonOf(scene, { link: ["A"] })).toBe("not-a-move");
  });

  test("by shares, stands beside the others, crosses none where no point is, and is parted again", () => {
    const scene = read(forkLine.scene);
    const one = played(scene, { link: ["B", "E"] });
    expect(dots.meets(scene, one)).toBe(true);
    expect(reasonOf(scene, { link: ["C", "D"] }, one)).toBe("crosses");
    expect(played(scene, { link: ["B", "E"] }, { link: ["E", "B"] })).toMatchObject({ links: [] });
  });

  // A line from S to T with its middle M, whose two halves the learner may draw, whatever they are called.
  const halves = (s: string, m: string, t: string) => {
    const raw = {
      shares: {
        points: {
          [s]: [300, 0],
          [t]: [0, 600],
          X: [900, 600],
          [m]: { on: s + t, parts: [1, 1] },
          Y: { on: `${s}X`, parts: [1, 1] },
        },
        lines: [`${s}X`, `${t}X`, `${m}X`, `${m}Y`],
        told: [{ figure: `${m}XY`, area: 4 }],
      },
      operations: { link: {} },
      goal: { "drawn-line": [s + t] },
    };
    const scene = read(raw);
    const next = (state: State) => {
      const regions = scene.regions as Regions;
      return nextWorked(regions, scene.plays, workedOf(regions, scene.plays, state), {
        line: [[s, t].sort().join("")],
      });
    };
    return { scene, next };
  };
  test.each([
    ["A", "D", "B"],
    ["A", "B", "C"],
    ["C", "A", "B"],
  ] as const)("from %s by %s to %s, is one picture whichever lines make it up", (s, m, t) => {
    const { scene, next } = halves(s, m, t);
    const whole = [`seg:${[s, t].sort().join("-")}`];
    const half = played(scene, { link: [m, t] });
    expect(dots.meets(scene, half)).toBe(false);
    expect(next(half)).toEqual({ link: [s, t].sort() });
    // The whole takes the place of its half.
    const on = played(scene, { link: [m, t] }, { link: [s, t] });
    expect(on).toMatchObject({ links: whole });
    expect(dots.meets(scene, on)).toBe(true);
    const both = played(scene, { link: [m, t] }, { link: [s, m] });
    expect(dots.meets(scene, both)).toBe(true);
    expect(next(both)).toBeUndefined();
    const { links } = workedOf(scene.regions, scene.plays, {
      links: [...whole, ...(half.links as string[])],
    });
    expect(links).toEqual(whole);
  });

  test("more than the line asked is led back by the solver, one at a time", () => {
    // Two lines from E to the base's two thirds: only the first is asked.
    const raw = shares(
      {
        points: {
          A: [300, 0],
          B: [0, 600],
          C: [900, 600],
          D: { on: "BC", parts: [1, 1] },
          E: { on: "AD", parts: [1, 1] },
        },
      },
      { operations: { link: {} }, goal: { "drawn-line": ["BE"] } },
    );
    const scene = read(raw);
    const regions = scene.regions as Regions;
    const goal: RegionsGoal = { line: ["BE"] };
    const at = (links: string[]) =>
      nextWorked(regions, scene.plays, { top: 0, links, passed: [] }, goal);
    expect(at([])).toEqual({ link: ["B", "E"] });
    expect(at(["seg:C-E"])).toEqual({ link: ["C", "E"] });
    expect(at(["seg:B-E"])).toBeUndefined();
  });
});

describe("an area passed on", () => {
  const scene = read(passes.scene);
  const regions = scene.regions as Regions;

  test("goes from a piece known to one beside it, whichever is named first, and stays", () => {
    const one = played(scene, { pass: { from: "ABE", to: "BDE" } });
    expect(one).toMatchObject({ passed: ["ABE"] });
    expect(dots.meets(scene, one)).toBe(false);
    const both = played(
      scene,
      { pass: { from: "BDE", to: "ABE" } },
      { pass: { from: "ABE", to: "ACD" } },
    );
    expect(dots.meets(scene, both)).toBe(true);
    expect(reasonOf(scene, { pass: { from: "BDE", to: "ABE" } }, one)).toBe("has-area");
  });

  test("is refused, each by its own reason", () => {
    const why = (from: unknown, to: unknown) => reasonOf(scene, { pass: { from, to } });
    expect(why("ABE", "ACD")).toBe("no-area");
    expect(why("BDE", "ACD")).toBe("no-base");
    expect(why("BDE", "EDB")).toBe("itself");
    expect(why("BDE", "ABX")).toBe("no-piece");
    expect(why("BDE", "AB")).toBe("no-piece");
    expect(reasonOf(scene, { pass: { from: "BDE" } })).toBe("not-a-move");
    expect(reasonOf(scene, { pass: "BDE" })).toBe("not-a-move");
  });

  test("comes to the piece asked by the fewest passes, from where the learner is", () => {
    expect(passesTo(regions, [], "ACD")?.map(({ pass }) => pass.to)).toEqual(["ABE", "ACD"]);
    expect(passesTo(regions, ["ABE"], "ACD")?.map(({ pass }) => pass.to)).toEqual(["ACD"]);
    expect(passesTo(regions, ["ABE", "ACD"], "ACD")).toEqual([]);
  });

  test("cannot be asked of a piece no pass reaches", () => {
    // The piece asked has four corners, and no area is passed on to one.
    const loose = {
      shares: {
        points: {
          A: [0, 0],
          B: [600, 0],
          C: [0, 600],
          D: { on: "BC", parts: [1, 1] },
          E: { on: "AC", parts: [1, 1] },
        },
        figures: ["ABC"],
        lines: ["DE"],
        told: [{ figure: "CDE", area: 4 }],
      },
      operations: { pass: {} },
      goal: { area: { of: "ABDE" } },
    };
    expect(errorsOf(loose).map((one) => one.path)).toContain("/operations/pass");
  });
});

describe("an option's areas", () => {
  const scene = read(fork.scene);
  const option = (areas: unknown) => reasonOf(scene, { suppose: { areas } });

  test("are added and taken away, and the same again is let go", () => {
    const move = { suppose: { areas: { add: ["ACD"], less: ["COD"] } } } as const;
    const laid = played(scene, move);
    expect(laid).toMatchObject({ supposed: { areas: { add: ["ACD"], less: ["CDO"] } } });
    expect(played(scene, move, move)).toMatchObject({ supposed: null });
  });

  test("are refused, each by its own reason", () => {
    expect(option({ add: ["COD"], less: ["ACD"] })).toBe("no-whole");
    expect(option({ add: ["ACD", "CAD"] })).toBe("no-figure");
    expect(option({ add: ["ACX"] })).toBe("no-figure");
    for (const areas of [
      "ACD",
      {},
      { add: [] },
      { add: ["ACD"], less: [] },
      { add: ["ACD"], by: 2 },
    ]) {
      expect(option(areas), JSON.stringify(areas)).toBe("not-a-move");
    }
    expect(option({ add: Array.from({ length: 7 }, () => "ACD") })).toBe("not-a-move");
    const halves = read(
      shares(
        {
          told: [{ figure: "ABD", area: 1 }],
          lines: ["AD"],
          points: { A: [30, 0], B: [0, 60], C: [90, 60], D: { on: "BC", parts: [2, 1] } },
        },
        { operations: { suppose: {} } },
      ),
    );
    expect(reasonOf(halves, { suppose: { areas: { add: ["ACD"] } } })).toBe("no-whole");
  });
});

describe("the solver", () => {
  test("lays as few states as the picture's own moves lead through", () => {
    for (const [name, { scene }, most] of [
      ["slide", riddle, 4],
      ["parallel", parallel, 3],
      ["line", forkLine, 4],
      ["pass", passes, 8],
    ] as const) {
      const graph = stateGraph(dots, scene, "0");
      expect(graph.ok && graph.graph.nodes.length, name).toBeLessThanOrEqual(most);
      expect(graph.ok && graph.graph.nodes.length, name).toBeGreaterThan(0);
    }
  });
});

describe("the answer and the state", () => {
  test("is a whole number with the areas it is of; a move has none", () => {
    const answer = (raw: unknown, goal: RegionsGoal) => regionsAnswer(regionsOf(raw), goal, []);
    expect(answer(bothSides.scene, { times: ["ABC", "AKL"] })).toEqual({
      value: 2,
      witness: { areas: { ABC: "24", AKL: "12" } },
    });
    expect(answer(riddle.scene, { area: null })).toEqual({ value: 12, witness: { area: 12 } });
    expect(answer(slideTo.scene, { tip: 7 })).toBeNull();
  });

  test("from outside, holds only what the scene has a place for", () => {
    const plays = new Set(["slide", "link", "pass"]);
    const none = { top: 0, links: [], passed: [] };
    expect(workedOf(null, plays, { top: 3 })).toEqual(none);
    const strip = regionsOf(riddle.scene);
    expect(workedOf(strip, plays, null)).toEqual({ ...none, top: 3 });
    expect(workedOf(strip, plays, { top: 99 })).toEqual({ ...none, top: 3 });
    expect(workedOf(strip, new Set(), { top: 5 })).toEqual({ ...none, top: 3 });
    const pieces = regionsOf(passed.scene);
    expect(workedOf(pieces, plays, { passed: ["ACD", "ABE", "XYZ"], links: "all" })).toEqual({
      ...none,
      passed: ["ACD"],
    });
    const led = regionsOf(forkLine.scene);
    // Two lines that cross where no point is: the first of the picture's order stays.
    expect(workedOf(led, plays, { links: ["seg:C-D", "seg:B-E", "seg:A-B"] }).links).toEqual([
      "seg:B-E",
    ]);
  });
});
