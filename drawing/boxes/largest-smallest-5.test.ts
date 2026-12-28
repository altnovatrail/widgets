// Grade 5's lesson of the largest and the smallest on its scene vectors, by the lesson's brief: a
// step that waits on heaps expects the one row its taps reach from what the step lays that meets
// the scene's goal, and every row it answers in words of its own is one they reach; the numbers its
// steps offer are the kind's keys; the fork's rows are laid past the total too and only one meets
// the goal; the scenes of one stage lay every part alike, so no box moves from step to step; the
// steps' panels keep to a phone's height; and the tasks of Сам lay no button.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { boxes } from "../../kinds/boxes/index.ts";
import type { AnyMove, AnyState } from "../../kinds/boxes/modes.ts";
import { jsonIn } from "../vectors.fixture.ts";
import { buttonsOf, isUnits, laidFor, partsAt } from "./modes.ts";
import { type UnitsScene, unitFigures } from "./unitsShown.ts";
import { PANEL, unitsNamed, unitsVectors, WIDTHS } from "./vectors.fixture.ts";

type Row = readonly number[];

const folder = new URL("../../kinds/boxes/vectors/", import.meta.url);
const at = { version: 0, seed: "0" };
const vector = (name: string) => `largest-smallest-5-${name}`;
const sceneOf = (name: string): UnitsScene => unitsNamed(vector(name));

/** The key a vector's scene is proved at, by the vector's name. */
const keyOf = (name: string) =>
  (proofJson(prove(boxes, jsonIn(folder, vector(name)) as Json, "0")) as { key: number }).key;

const layoutOf = (scene: UnitsScene, width: number, hosted = false) => {
  const l = laidFor(scene, width, [], hosted, "en");
  if (!isUnits(l)) throw new Error("a bag's layout");
  return l;
};

/** Every row the learner's buttons reach from one, by its own JSON. */
function reachedFrom(scene: UnitsScene, from: Row): Map<string, AnyState> {
  const seen = new Map<string, AnyState>([[JSON.stringify(from), { heaps: from } as AnyState]]);
  for (const [, state] of seen) {
    for (const button of layoutOf(scene, PANEL).buttons) {
      const played = boxes.play(scene, state, button.move, at);
      if (!played.ok) continue;
      const { heaps } = played.state as { heaps: Row };
      const id = JSON.stringify(heaps);
      if (!seen.has(id)) seen.set(id, played.state);
    }
  }
  return seen;
}

/** The steps that wait on heaps: what each lays first, expects and answers in its own words. */
const steps: readonly {
  readonly scene: string;
  readonly from: Row;
  readonly right: Row;
  readonly wrong: readonly Row[];
}[] = [
  {
    scene: "key-under-eight",
    from: [3, 4, 5, 6, 7],
    right: [4, 5, 6, 7, 8],
    wrong: [
      [4, 5, 6, 8, 8],
      [3, 4, 5, 6, 8],
      [3, 5, 6, 7, 8],
      [4, 5, 6, 7, 9],
    ],
  },
  { scene: "key-example", from: [4, 5, 6, 7, 8], right: [4, 5, 6, 7, 9], wrong: [] },
  {
    scene: "box-limit",
    from: [0, 0, 4],
    right: [2, 3, 4],
    wrong: [
      [3, 3, 4],
      [1, 3, 4],
      [2, 3, 5],
    ],
  },
  { scene: "box-example", from: [2, 3, 4], right: [2, 3, 5], wrong: [] },
];

describe("a step that waits on heaps", () => {
  test.each(steps)(
    "on $scene expects the only row its buttons reach that meets the goal",
    ({ scene, from, right, wrong }) => {
      const read = sceneOf(scene);
      const reached = reachedFrom(read, from);
      const meet = [...reached].filter(([, state]) => boxes.meets(read, state)).map(([id]) => id);
      expect(meet).toEqual([JSON.stringify(right)]);
      const played =
        unitsVectors.find(({ file }) => file === `${vector(scene)}.json`)?.states ?? [];
      for (const heaps of [from, right, ...wrong]) {
        expect(played).toContainEqual({ heaps });
        expect([...reached.keys()]).toContain(JSON.stringify(heaps));
      }
    },
  );

  test.each([
    ["key-example", [4, 5, 6, 7, 8]],
    ["box-example", [2, 3, 4]],
  ] as const)("on %s has two boxes alike after any other tap", (scene, from) => {
    const read = sceneOf(scene);
    const others = [...reachedFrom(read, from)].filter(
      ([id, state]) => id !== JSON.stringify(from) && !boxes.meets(read, state),
    );
    expect(others).toHaveLength(from.length - 1);
    for (const [, state] of others) {
      expect(new Set((state as { heaps: Row }).heaps).size).toBe(from.length - 1);
    }
  });
});

describe("the numbers the lesson asks", () => {
  test.each([
    ["riddle", 5],
    ["key-under-seven", 25],
    ["key-under-eight", 30],
    ["key-example", 9],
    ["fork", 5],
    ["fork-limit", 30],
    ["box-limit", 9],
    ["box-example", 5],
    ["pea-seeds", 28],
    ["album-pages", 8],
    ["wind-chime", 12],
    ["bicycle-tour", 11],
  ] as const)("of %s is %i", (name, key) => {
    expect(keyOf(name)).toBe(key);
  });

  test("of the fork lay their rows: 6 past the things there are, 4 short of them, 5 just so", () => {
    const fork = sceneOf("fork");
    const rows = [6, 5, 4].map((emptiest) => {
      const move = { suppose: { emptiest } } as AnyMove;
      const played = boxes.play(fork, boxes.start(fork), move, at);
      return played.ok ? [played.state, boxes.meets(fork, played.state)] : played.reason;
    });
    expect(rows).toEqual([
      [{ heaps: [6, 7, 8, 9] }, false],
      [{ heaps: [5, 6, 7, 8] }, true],
      [{ heaps: [4, 5, 6, 7] }, false],
    ]);
  });
});

test("the first step of the key says no sum of the row it asks for", () => {
  const scene = sceneOf("key-under-seven");
  const state = { heaps: [0, 0, 0, 0, 7] } as never;
  const figures = unitFigures(layoutOf(scene, PANEL), scene, state, "en");
  const said = figures.flatMap((f) => (f.el === "text" && f.look === "laid-line" ? [f.text] : []));
  expect(said).toEqual(["Laid 7 of 31"]);
});

test("the scenes of a stage lay the boxes alike, so none moves from step to step", () => {
  const places = (name: string, width: number) => {
    const scene = sceneOf(name);
    return partsAt(layoutOf(scene, width), scene, boxes.start(scene), "en")
      .filter(({ id }) => /^(?:box|give|laid)/u.test(id))
      .map(({ id, box }) => [id, box]);
  };
  for (const width of WIDTHS) {
    for (const [first, ...others] of [
      ["key-under-seven", "key-under-eight", "key-example"],
      ["fork", "fork-limit"],
      ["box-limit", "box-example"],
    ] as const) {
      for (const other of others) expect(places(other, width)).toEqual(places(first, width));
    }
  }
});

test.each([
  ["key-under-seven", 280],
  ["key-under-eight", 280],
  ["key-example", 280],
  ["fork-limit", 250],
  ["box-limit", 280],
  ["box-example", 280],
])("the panel of %s stands within %i on a phone, its bar beside", (name, most) => {
  expect(layoutOf(sceneOf(name), PANEL).height).toBeLessThanOrEqual(most);
});

test("the tasks of Сам lay their boxes for the pen, with no button and nothing told but the total", () => {
  for (const [name, total] of [
    ["pea-seeds", 43],
    ["album-pages", 36],
    ["wind-chime", 58],
    ["bicycle-tour", 52],
  ] as const) {
    const scene = sceneOf(name);
    expect(buttonsOf(scene), name).toEqual([]);
    const hosted = layoutOf(scene, PANEL, true);
    expect(hosted.height, name).toBeLessThanOrEqual(250);
    const figures = unitFigures(hosted, scene, boxes.start(scene) as never, "en");
    const words = figures.flatMap((f) => (f.el === "text" ? [f.text] : []));
    expect(words, name).toEqual([`In all: ${total}`]);
  }
});
