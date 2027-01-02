// The pictures that take the whole flat panel, by the kind as the registry assembles it: every key
// against a plain count that shares nothing with the kind, the numbers a scene may not ask, the
// states from outside the kind, the parts at a state, and how many states the largest scenes reach.
// The moves and the proofs of the lessons' scenes are in the vectors.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { aloneApart, aloneNames } from "./alone.ts";
import { cells, limit } from "./index.ts";
import { parts } from "./parts.ts";
import { legsOf, pinwheelOf, wholeRoot } from "./pinwheel.ts";
import { coveredHundredths, pulledOf } from "./pull.ts";
import { registry } from "./registry.ts";
import type { State } from "./sheet.ts";
import { coveredBy, insideOf, sidePairs, stripsOf } from "./strips.ts";

const scene = (operations: object, goal?: object, more: object = {}) => ({
  sheet: { rows: 1, cols: 1 },
  view: "flat",
  operations,
  ...(goal === undefined ? {} : { goal }),
  ...more,
});

const strips = (options: object, of?: string) =>
  scene({ strips: options }, of === undefined ? undefined : { strips_value: { of } });
const pinwheel = (options: object, of?: string) =>
  scene({ pinwheel: options }, of === undefined ? undefined : { pinwheel_value: { of } });
const pull = (options: object, goal?: object) =>
  scene({ pull: options }, goal === undefined ? undefined : { pull_value: goal });

const read = (input: unknown) => {
  const r = cells.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errors = (input: unknown): readonly string[] => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors.map(({ path, message }) => `${path}: ${message}`);
};

/** The number a goal asks, with no search of the graph; undefined where the scene is refused. */
const numberOf = (input: unknown): number | undefined => {
  const r = cells.read(input);
  const asks = r.ok ? cells.asks?.(r.scene) : undefined;
  return asks?.key === "value" ? asks.value : undefined;
};

const keyOf = (input: unknown): Json | undefined => {
  const proof = proofJson(prove(cells, input, "0")) as { readonly key?: Json };
  return proof.key;
};

const states = (input: unknown): number => {
  const graph = stateGraph(cells, input, "0");
  if (!graph.ok) throw new Error("past the limit");
  return graph.graph.nodes.length;
};

const state = (member: string, value: Json): State => ({ marks: {}, [member]: value });

describe("the keys against a plain count", () => {
  test("of a rectangle with strips are the one pair of sides that covers what is told", () => {
    let one = 0;
    for (const width of [1, 2, 3]) {
      for (let covers = 3; covers <= 260; covers += 1) {
        const found: [number, number][] = [];
        for (let a = 1; a <= covers; a += 1) {
          for (let b = a; a * b + width * (a + b) <= covers; b += 1) {
            if (a * b + width * (a + b) === covers) found.push([a, b]);
          }
        }
        const asks = strips({ width, covers }, "inside");
        const [pair] = found;
        if (pair === undefined || found.length > 1) {
          expect(cells.read(asks).ok, `${covers}, ${width} wide`).toBe(false);
          continue;
        }
        one += 1;
        expect(keyOf(asks), `${covers}, ${width} wide`).toEqual(pair);
        expect(keyOf(strips({ width, covers }, "area"))).toBe(pair[0] * pair[1]);
        expect(keyOf(strips({ width, covers }, "sides"))).toEqual(pair.map((side) => side + width));
        expect(keyOf(strips({ width, covers }, "whole"))).toBe(covers + width * width);
      }
    }
    expect(one).toBeGreaterThan(200);
  });

  test("of a slanting square are the areas of its corners, and the legs the ones that fit", () => {
    // Twice the area of a polygon by its corners.
    const twice = (points: readonly (readonly [number, number])[]): number =>
      points.reduce((sum, [x, y], i) => {
        const [nextX, nextY] = points[(i + 1) % points.length] as readonly [number, number];
        return sum + x * nextY - nextX * y;
      }, 0);
    for (let a = 1; a <= 15; a += 1) {
      for (let b = a; b <= 15; b += 1) {
        const slant =
          twice([
            [a, 0],
            [a + b, a],
            [b, a + b],
            [0, b],
          ]) / 2;
        const triangle =
          twice([
            [0, 0],
            [a, 0],
            [0, b],
          ]) / 2;
        const outside = { legs: [a, b], triangles: "outside" };
        expect(keyOf(pinwheel(outside, "slant"))).toBe(slant);
        expect(keyOf(pinwheel(outside, "frame"))).toBe(slant + 4 * triangle);
        expect(keyOf(pinwheel(outside, "triangles"))).toBe(4 * triangle);
        expect(keyOf(pinwheel(outside, "triangle"))).toBe(
          Number.isInteger(triangle) ? triangle : undefined,
        );
        expect(keyOf(pinwheel(outside, "squares"))).toEqual([a * a, b * b]);
        const side = Math.sqrt(slant);
        expect(keyOf(pinwheel(outside, "side"))).toBe(Number.isInteger(side) ? side : undefined);
        // Any two of what is told settle the legs.
        const told = { frame: a + b, slant, hole: b - a };
        expect(legsOf({ frame: told.frame, slant })).toEqual([[a, b]]);
        expect(legsOf({ slant, hole: told.hole })).toEqual([[a, b]]);
        expect(legsOf({ frame: told.frame, hole: told.hole })).toEqual([[a, b]]);
        if (a === b) continue;
        const hole = { hole: b - a, slant, triangles: "inside" };
        expect(keyOf(pinwheel(hole, "legs"))).toEqual([a, b]);
      }
    }
    expect(wholeRoot(289)).toBe(17);
    expect(wholeRoot(290)).toBeUndefined();
  });

  test("of a pulled square are whole numbers counted in hundredths", () => {
    for (let across = -50; across <= 100; across += 5) {
      for (let up = -50; up <= 100; up += 5) {
        // The product of the two lengths in steps of a twentieth: 400 of them make the square.
        const steps = ((100 + across) / 5) * ((100 + up) / 5);
        const whole = steps % 4 === 0;
        const by = [across, up];
        expect(numberOf(pull({ step: 5 }, { of: "covers", by }))).toBe(
          whole ? steps / 4 : undefined,
        );
        if (!whole) continue;
        const covers = steps / 4;
        expect(numberOf(pull({ step: 5 }, { of: "change", by }))).toBe(Math.abs(covers - 100));
        const open = { of: "side", by: [across, null], covers };
        expect(numberOf(pull({ step: 5 }, open))).toBe(Math.abs(up));
      }
    }
    expect(coveredHundredths([5, 5])).toBe(11_025);
  });
});

describe("the rules", () => {
  test("keep the largest scenes far within the limit of states", () => {
    // 9 240 has more factors than any other number so small: 32 pairs, 31 of them with a bed left.
    expect(sidePairs(9240)).toHaveLength(32);
    expect(states(strips({ width: 1, covers: 9239 }))).toBe(1 + 1 + 32 + 31);
    expect(states(pinwheel({ legs: [3, 5], triangles: "outside" }))).toBe(3);
    expect(states(pull({ step: 10 }))).toBe(16 * 16);
    expect(states(pull({ step: 5 }))).toBe(31 * 31);
    expect(31 * 31).toBeLessThan(limit / 3);
  });

  test("take no state from outside that is none of the scene's", () => {
    const options = { width: 1, covers: 76 };
    const held = (value: Json) => stripsOf(options, state("strips", value));
    expect(held({ corner: true, sides: [7, 11], off: true })).toEqual({
      corner: true,
      sides: [7, 11],
      off: true,
    });
    const wrongStrips: readonly Json[] = [
      null,
      { corner: true },
      { corner: "on", off: false },
      { corner: true, sides: [11, 7], off: false },
      { corner: true, sides: [8, 10], off: false },
      { corner: false, sides: [7, 11], off: false },
      { corner: true, sides: [1, 77], off: true },
      { corner: true, off: true },
      { corner: true, off: false, suppose: [6, 10] },
      { corner: false, off: false, suppose: [0, 10] },
    ];
    for (const value of wrongStrips) {
      expect(held(value), JSON.stringify(value)).toBeUndefined();
    }
    const wrongTriangles: readonly Json[] = [
      null,
      { laid: true },
      { laid: false, moved: true },
      { laid: true, moved: true, suppose: "slant" },
      { laid: true, moved: false, suppose: "hole" },
    ];
    for (const value of wrongTriangles) {
      expect(pinwheelOf(state("pinwheel", value)), JSON.stringify(value)).toBeUndefined();
    }
    for (const value of [null, [10], [5, 0], [110, 0], ["10", 0]]) {
      expect(pulledOf({ step: 10 }, state("pull", value)), JSON.stringify(value)).toBeUndefined();
    }
    const context = { version: 0, seed: "0" };
    for (const [input, name, move, reason] of [
      [strips(options), "strips", { corner: "on" }, "no-strips"],
      [pinwheel({ legs: [3, 5], triangles: "outside" }), "pinwheel", { lay: "on" }, "no-triangles"],
      [pull({ step: 10 }), "pull", { side: "up", by: 10 }, "no-square"],
    ] as const) {
      const at = read(input);
      expect(cells.play(at, state(name, null), { [name]: move }, context)).toEqual({
        ok: false,
        reason,
      });
      expect(cells.moves(at, state(name, null))).toEqual([]);
    }
  });

  test("meet a goal where the state shows what it asks, by the learner's way or a supposition", () => {
    const meets = (input: unknown, member: string, value: Json) =>
      cells.meets(read(input), state(member, value));
    const whole = { corner: true, sides: [7, 11], off: false };
    const bed = strips({ width: 1, covers: 76 }, "inside");
    expect(meets(strips({ width: 1, covers: 76 }, "sides"), "strips", whole)).toBe(true);
    expect(meets(bed, "strips", whole)).toBe(false);
    expect(meets(bed, "strips", { ...whole, off: true })).toBe(true);
    expect(meets(bed, "strips", { corner: false, off: false, suppose: [6, 10] })).toBe(true);
    expect(meets(bed, "strips", { corner: false, off: false, suppose: [5, 10] })).toBe(false);
    expect(meets(bed, "strips", null)).toBe(false);
    const told = pinwheel({ frame: 9, slant: 41, triangles: "outside" }, "triangle");
    expect(meets(told, "pinwheel", { laid: true, moved: false })).toBe(false);
    expect(meets(told, "pinwheel", { laid: true, moved: true })).toBe(true);
    expect(meets(told, "pinwheel", null)).toBe(false);
    expect(meets(pull({ step: 10 }, { of: "covers", by: [10, 0] }), "pull", null)).toBe(false);
  });

  test("count what a rectangle covers with its strips, and what is left without them", () => {
    expect(coveredBy(2, [6, 9])).toBe(84);
    expect(insideOf(1, [1, 77])).toBeUndefined();
    expect(insideOf(2, [7, 13])).toEqual([5, 11]);
  });
});

describe("a scene", () => {
  test("allows one picture and nothing beside it, and no options", () => {
    const names = registry.operations.filter((op) => op.flat === true).map((op) => op.name);
    for (const name of aloneNames) {
      expect(aloneApart(name).map((other) => other.name)).toEqual(
        expect.arrayContaining(names.slice(0, names.indexOf(name))),
      );
      expect(aloneApart(name)).toHaveLength(names.indexOf(name));
    }
    const beside = { strips: { width: 1, covers: 76 }, pull: { step: 10 } };
    expect(errors(scene(beside))).toEqual([
      "/operations/pull: the scene is seen flat and allows strips beside pull: its picture takes the whole flat panel, which lays it alone",
    ]);
    const option = { id: "a", sheet: { rows: 1, cols: 1 } };
    expect(
      errors(
        scene({ pull: { step: 10 } }, undefined, { options: [option, { ...option, id: "b" }] }),
      ),
    ).toContain(
      "/operations/pull: a picture of its own beside a task's options: the flat panel lays it alone",
    );
    expect(errors({ ...scene({ pull: { step: 10 } }), sheet: { rows: 1, cols: 2 } })).toContain(
      "/operations/pull: a sheet of one cell with nothing on it: the picture is drawn off the parameters",
    );
  });

  test("is refused by its numbers, each where it is wrong", () => {
    expect(errors(strips({ width: 4, covers: 76, count: false }, "side"))).toHaveLength(3);
    expect(errors(strips([], "whole"))).toHaveLength(1);
    expect(errors(scene({ strips: { width: 1, covers: 76 } }, { strips_value: null }))).toEqual([
      "/goal/strips_value: an object",
    ]);
    expect(errors(strips({ width: 1, covers: 59 }, "sides"))).toEqual([
      "/goal/strips_value: more than one pair of sides makes 60: 2 by 30, 3 by 20, 4 by 15, …",
    ]);
    const none = { strips_value: { of: "whole" } };
    for (const goal of [
      none,
      { pinwheel_value: { of: "frame" } },
      { pull_value: { of: "covers", by: [0, 0] } },
    ]) {
      expect(errors(scene({ choose: {} }, goal)).join()).toContain("the scene allows no operation");
    }

    const legs = "two whole numbers from 1 to 15, the shorter side first";
    expect(errors(pinwheel({ legs: [5, 3], triangles: "outside" }))).toEqual([
      `/operations/pinwheel/legs: ${legs}`,
    ]);
    expect(
      errors(pinwheel({ legs: [3, 5], frame: 8, triangles: "round", paper: false })),
    ).toHaveLength(3);
    expect(errors(pinwheel({ frame: 9, triangles: "outside" }))).toEqual([
      "/operations/pinwheel: the legs, or two of the frame's side, the slanting square's area and the hole's side",
    ]);
    expect(errors(pinwheel({ frame: 9, slant: 0, triangles: "outside" }))).toHaveLength(1);
    expect(errors(pinwheel([], "frame"))).toHaveLength(1);
    expect(
      errors(scene({ pinwheel: { legs: [3, 5], triangles: "outside" } }, { pinwheel_value: 1 })),
    ).toEqual(["/goal/pinwheel_value: an object"]);

    expect(errors(pull({ step: 20, count: 1 }))).toHaveLength(2);
    expect(errors(pull([], { of: "covers", by: [10, 10] }))).toHaveLength(1);
    expect(errors(scene({ pull: { step: 10 } }, { pull_value: [] }))).toHaveLength(1);
    const wrong = (goal: object) => errors(pull({ step: 10 }, goal));
    expect(wrong({ of: "covers", by: [15, 0] })).toEqual([
      "/goal/pull_value/by: two pulls by steps of 10 from -50 to 100, one of them null at most",
    ]);
    expect(wrong({ of: "covers", by: [null, null], covers: 100 })).toHaveLength(1);
    expect(wrong({ of: "covers", by: 10 })).toHaveLength(1);
    expect(wrong({ of: "covers", by: [10, null] })).toEqual([
      "/goal/pull_value/covers: told where a side is left open, and only there",
    ]);
    expect(wrong({ of: "covers", by: [10, 10], covers: 121 })).toHaveLength(1);
    expect(wrong({ of: "side", by: [10, 10] })).toEqual([
      "/goal/pull_value/by: a side left open, null, which the goal asks",
    ]);
  });

  test("has its parts by the scene, a slanting square's triangles and squares by the state", () => {
    const ids = (input: unknown, at?: State) => parts(read(input), [], at).map(({ id }) => id);
    expect(ids(strips({ width: 1, covers: 118, pairs: true }))).toEqual([
      ...["inside", "strip-right", "strip-bottom", "corner", "across", "up"],
      ...["turn-corner", "turn-strip", "pair-1", "pair-7"],
    ]);
    const inside = pinwheel({ legs: [2, 7], triangles: "inside" });
    const still = ["slant", "hole", "leg-short", "leg-long", "lay-triangles", "move-triangles"];
    const laid = [...still, "triangle-1", "triangle-2", "triangle-3", "triangle-4"];
    expect(ids(inside)).toEqual(still);
    expect(ids(inside, state("pinwheel", { laid: true, moved: false }))).toEqual(laid);
    expect(ids(inside, state("pinwheel", { laid: true, moved: true }))).toEqual([
      ...laid,
      "square-short",
      "square-long",
    ]);
    expect(ids(pinwheel({ hole: 1, slant: 25, triangles: "inside" }))).toEqual(laid);
    expect(ids(pull({ step: 5 }))).toEqual([
      ...["rectangle", "outline", "across", "up"],
      ...["across-less", "across-more", "up-less", "up-more"],
    ]);
  });
});
