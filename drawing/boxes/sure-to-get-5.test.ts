// Grade 5's lesson of the fullest box on its scene vectors, by the lesson's brief: a step that waits
// on things shared out expects the one sharing its buttons reach from what the step lays that meets
// the scene's goal, and every sharing it answers in words of its own is one they reach; the numbers
// its steps offer are the kind's keys; the fork's numbers are laid out and only one meets the goal;
// the Key's scenes lay every button and box alike, so nothing moves from step to step; the panels
// keep to a phone's height; and the tasks of Сам lay no button and tell no number of their own.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { boxes } from "../../kinds/boxes/index.ts";
import type { AnyMove, AnyState } from "../../kinds/boxes/modes.ts";
import { jsonIn } from "../vectors.fixture.ts";
import { buttonsOf, isUnits, laidFor, partsAt } from "./modes.ts";
import { type UnitsScene, unitFigures } from "./unitsShown.ts";
import { PANEL, unitsNamed, unitsVectors, WIDTHS } from "./vectors.fixture.ts";

/** The whole rounds laid, and the boxes that hold one more. */
type Sharing = readonly [rounds: number, more: number];

const folder = new URL("../../kinds/boxes/vectors/", import.meta.url);
const at = { version: 0, seed: "0" };
const vector = (name: string) => `sure-to-get-5-${name}`;
const sceneOf = (name: string): UnitsScene => unitsNamed(vector(name));
const stateOf = ([rounds, more]: Sharing) => ({ rounds, more }) as AnyState;

/** The key a vector's scene is proved at, by the vector's name. */
const keyOf = (name: string) =>
  (proofJson(prove(boxes, jsonIn(folder, vector(name)) as Json, "0")) as { key: number }).key;

const layoutOf = (scene: UnitsScene, width: number, hosted = false) => {
  const l = laidFor(scene, width, [], hosted, "en");
  if (!isUnits(l)) throw new Error("a bag's layout");
  return l;
};

/** Every sharing the learner's buttons reach from one, by its own JSON. */
function reachedFrom(scene: UnitsScene, from: Sharing): Map<string, AnyState> {
  const seen = new Map([[JSON.stringify(stateOf(from)), stateOf(from)]]);
  for (const [, state] of seen) {
    for (const button of layoutOf(scene, PANEL).buttons) {
      const played = boxes.play(scene, state, button.move, at);
      if (played.ok) seen.set(JSON.stringify(played.state), played.state);
    }
  }
  return seen;
}

/** The steps that wait on a sharing: what each lays first, expects and answers in its own words. */
const steps: readonly {
  readonly scene: string;
  readonly from: Sharing;
  readonly right: Sharing;
  readonly wrong: readonly Sharing[];
}[] = [
  {
    scene: "key-whole-rounds",
    from: [0, 0],
    right: [3, 0],
    wrong: [
      [1, 0],
      [2, 0],
      [3, 1],
      [3, 2],
    ],
  },
  { scene: "key-left-over", from: [3, 0], right: [3, 2], wrong: [[3, 1]] },
  {
    scene: "key-five-sure",
    from: [0, 0],
    right: [4, 1],
    wrong: [
      [0, 5],
      [4, 0],
      [5, 0],
    ],
  },
  {
    scene: "box",
    from: [0, 0],
    right: [4, 2],
    wrong: [
      [4, 0],
      [4, 1],
    ],
  },
];

describe("a step that waits on things shared out", () => {
  test.each(steps)(
    "on $scene expects the only sharing its buttons reach that meets the goal",
    ({ scene, from, right, wrong }) => {
      const read = sceneOf(scene);
      const reached = reachedFrom(read, from);
      const meet = [...reached].filter(([, state]) => boxes.meets(read, state)).map(([id]) => id);
      expect(meet).toEqual([JSON.stringify(stateOf(right))]);
      const played =
        unitsVectors.find(({ file }) => file === `${vector(scene)}.json`)?.states ?? [];
      for (const sharing of [from, right, ...wrong]) {
        expect(played).toContainEqual(stateOf(sharing));
        expect([...reached.keys()]).toContain(JSON.stringify(stateOf(sharing)));
      }
    },
  );

  test("past three rounds of the key no round can be filled up, so its words send back by Undo", () => {
    const scene = sceneOf("key-whole-rounds");
    const all = [...reachedFrom(scene, [3, 1]).keys()];
    expect(all).toEqual([[3, 1] as const, [3, 2] as const].map((s) => JSON.stringify(stateOf(s))));
  });
});

describe("the numbers the lesson asks", () => {
  test.each([
    ["riddle", 5],
    ["key-whole-rounds", 3],
    ["key-left-over", 4],
    ["key-five-sure", 25],
    ["fork-notes", 6],
    ["fork-enough", 43],
    ["box", 5],
    ["box-why", 5],
    ["birds", 5],
    ["buttons", 22],
    ["caps", 4],
    ["three-friends", 18],
  ] as const)("of %s is %i", (name, key) => {
    expect(keyOf(name)).toBe(key);
  });

  test("of the fork lay their notes: 6 come out even, 7 lack a child, 42 have no room", () => {
    const fork = sceneOf("fork-notes");
    const laid = [7, 6, 42].map((fullest) => {
      const move = { suppose: { fullest } } as AnyMove;
      const played = boxes.play(fork, boxes.start(fork), move, at);
      return played.ok ? [played.state, boxes.meets(fork, played.state)] : played.reason;
    });
    expect(laid).toEqual([
      [{ rounds: 6, more: 0, supposed: 7 }, false],
      [{ rounds: 6, more: 0, supposed: 6 }, true],
      "too-many",
    ]);
  });
});

test("the key's scenes of 20 balls lay every part alike, so nothing moves from step to step", () => {
  const places = (name: string, width: number) => {
    const scene = sceneOf(name);
    return partsAt(layoutOf(scene, width), scene, boxes.start(scene), "en").map(({ id, box }) => [
      id,
      box,
    ]);
  };
  for (const width of WIDTHS) {
    expect(places("key-left-over", width)).toEqual(places("key-whole-rounds", width));
  }
});

test.each([
  ["key-whole-rounds", 280],
  ["key-left-over", 280],
  ["key-five-sure", 280],
  ["fork-notes", 250],
  ["box-why", 250],
])("the panel of %s stands within %i on a phone, its bar beside", (name, most) => {
  expect(layoutOf(sceneOf(name), PANEL).height).toBeLessThanOrEqual(most);
});

test("the tasks of Сам lay their boxes for the pen, with no button and no number but none laid", () => {
  for (const [name, said] of [
    ["birds", ["tree", "tree", "tree", "tree"]],
    ["buttons", ["Laid: 0", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]],
    ["caps", []],
  ] as const) {
    const scene = sceneOf(name);
    expect(buttonsOf(scene), name).toEqual([]);
    const hosted = layoutOf(scene, PANEL, true);
    expect(hosted.height, name).toBeLessThanOrEqual(250);
    const state = boxes.start(scene) as never;
    const figures = [...hosted.figures, ...unitFigures(hosted, scene, state, "en")];
    const words = figures.flatMap((f) => (f.el === "text" ? [f.text] : []));
    expect(words.sort(), name).toEqual([...said].sort());
  }
});
