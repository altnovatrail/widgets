// Grade 4's lesson of the whole without its middle on its scene vectors, by the lesson's brief: the
// picture of the Key stands still from step to step while the lengths found are written on it; the
// strips a step asks a tap on hold a finger; the row of each step holds its answer beside the
// numbers its mistakes give, never the answer of a step before; every part a step marks or hints is
// there; the Fork's options lay the outer rectangle each reckons with; and the four tasks of a
// child's own take no tap and have the keys of their topic.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { dots } from "../../kinds/dots/index.ts";
import type { Scene, State } from "../../kinds/dots/kind.ts";
import { parts } from "../../kinds/dots/parts.ts";
import { targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { heldOf, stateLaid } from "./showing.ts";
import { jsonOf, sceneOf, WIDTHS } from "./vectors.fixture.ts";

const named = (name: string): Scene => sceneOf(jsonOf(`area-4-${name}`));
const keyOf = (name: string) =>
  (proofJson(prove(dots, jsonOf(`area-4-${name}`) as Json, "0")) as { key: number }).key;
const planeOf = (scene: Scene, width: number) => {
  const { plane } = layout(scene, width);
  if (plane === null) throw new Error("no plane figure");
  return plane;
};

/** The scenes of the Key in the order of its steps; the first two steps share one. */
const key = ["key-side", "key-width", "key-whole", "key-inside", "key"] as const;

describe("the picture of the Key", () => {
  test("stands still while the lengths found are written, each in the place its ? stood at", () => {
    for (const width of [...WIDTHS, 1024]) {
      const first = planeOf(named("key-side"), width);
      for (const name of key) {
        const laid = planeOf(named(name), width);
        expect(laid.corners, `${name} ${width}`).toEqual(first.corners);
        expect(laid.bottom, `${name} ${width}`).toBe(first.bottom);
        for (const side of [0, 1]) {
          expect(laid.edges[side]?.label, `${name} ${width}`).toEqual(first.edges[side]?.label);
        }
      }
    }
  });

  test("gives each strip of the path a finger's room, the ends of the length too", () => {
    for (const width of WIDTHS) {
      for (const name of [...key, "fork"]) {
        for (const { id, box } of planeOf(named(name), width).within.path?.strips ?? []) {
          const thin = Math.min(box.width, box.height);
          expect(thin + 0.01, `${name} ${width} ${id}`).toBeGreaterThanOrEqual(24);
        }
      }
    }
  });

  test("stands still beside long lengths too, whose room leaves the strips less than a finger", () => {
    const laid = [
      [{ length: "?" }, {}],
      [{ length: 120 }, { length: "?" }],
      [{ length: 120 }, { length: 80 }],
    ].map((sides) => {
      const scene = sceneOf({
        plane: {
          ...(jsonOf("area-4-quilt-white-border").plane as object),
          sides: [...sides, {}, {}],
        },
        box: [120, 80, 6000],
        operations: { choose: {} },
        goal: sides.some(({ length }) => length === "?")
          ? { "side-length": {} }
          : { area: { of: "inside" } },
      });
      return planeOf(scene, WIDTHS[0]);
    });
    for (const one of laid) expect(one.corners).toEqual(laid[0]?.corners);
    const strip = laid[0]?.within.path?.strips[0]?.box.height ?? 0;
    expect(strip).toBeGreaterThan(22);
    expect(strip).toBeLessThan(24);
  });

  test("shows no squares until both lengths are found, and the Riddle none at all", () => {
    expect(key.map((name) => named(name).plane?.grid)).toEqual([false, false, true, true, true]);
    expect(named("riddle").plane?.grid).toBe(false);
  });
});

test.each([
  // The numbers of each row beside the answer, by the mistake that gives them.
  ["riddle", 23, [4 * 3, 7 * 5, 7 * 5 + 4 * 3]],
  ["key-side", 9, [7, 7 + 1, 7 + 4]],
  ["key-width", 6, [4 + 1, 7]],
  ["key-whole", 54, [2 * (9 + 6), 7 * 9]],
  ["key-inside", 28, [2 * (7 + 4), 5 * 7]],
  ["key", 26, [8 * 5 - 28, 2 * (7 + 4), 54 + 28]],
  ["fork", 22, [7 * 4 - 18, 6 * 3, 8 * 5]],
])("the row of %s holds %i and the numbers of its mistakes alone", (name, answer, mistakes) => {
  expect(keyOf(name)).toBe(answer);
  expect(new Set(named(name).box)).toEqual(new Set([answer, ...mistakes]));
  const scene = named(name);
  for (const number of mistakes) {
    const wrong = { ...dots.start(scene), chosen: number } as State;
    expect(dots.meets(scene, wrong), `${number}`).toBe(false);
  }
});

test("no row of the Key holds the answer of a step before, whose ring stays on the picture", () => {
  const found: number[] = [];
  for (const name of key) {
    for (const number of found) expect(named(name).box, name).not.toContain(number);
    found.push(keyOf(name));
  }
});

test("every part a step marks or hints at is a part of its scene", () => {
  const strips = ["path-top", "path-right", "path-bottom", "path-left"];
  for (const [name, ids] of [
    ["riddle", ["inside-1"]],
    ...key.map((one) => [one, ["inside-1", ...strips]] as const),
    ["fork", ["inside-1"]],
  ] as const) {
    const scene = named(name);
    const there = parts(scene).map(({ id }) => id);
    expect(there, name).toEqual(
      expect.arrayContaining([...ids, "box", ...scene.box.map((number) => `box-${number}`)]),
    );
  }
});

test("each option of the Fork lays the outer rectangle it reckons with, and none is the answer", () => {
  const scene = named("fork");
  const l = layout(scene, WIDTHS[0]);
  for (const [across, down] of [
    [7, 4],
    [8, 5],
    [6, 3],
  ] as const) {
    const move = { suppose: { outer: [across, down] } } as const;
    const played = dots.play(scene, dots.start(scene), move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    expect(dots.meets(scene, played.state)).toBe(false);
    const { lengths } = stateLaid(l, heldOf(scene, played.state));
    expect(lengths.flatMap((one) => (one.el === "text" ? [one.text] : []))).toEqual([
      `${across} m`,
      `${down} m`,
    ]);
  }
});

test.each([
  ["green-wall-one-window", 37],
  ["stage-gap-for-band", 43],
  ["quilt-white-border", 3600],
  ["side-of-stone-steps", 4800],
])("the child's own %s has the key %i, no row and no tap", (name, answer) => {
  const scene = named(name);
  expect(keyOf(name)).toBe(answer);
  expect(dots.start(scene)).toEqual({});
  for (const width of WIDTHS) {
    const laid = layout(scene, width);
    expect(laid.box).toBeNull();
    expect(laid.plane?.crowded).toBe(false);
    expect(targets(scene, laid, null, [])).toEqual([]);
  }
});
