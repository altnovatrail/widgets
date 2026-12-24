// The third year's lesson of lengths on its scene vectors, by the lesson's brief: the walk its
// second step expects meets that step's goal, and no shorter one does; each part a step taps,
// expects or hints is one its scene lays, and each it hides one the panel then leaves out; the
// numbers the steps offer are what the figure proves, beside the traps; the sides an option counts;
// the four tasks of the learner's own, each with the key its solver proves; and on a phone the
// figure and the row of options stand in sight at once, wherever a finger still taps every side.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { dots } from "../../kinds/dots/index.ts";
import type { Move, Scene, State } from "../../kinds/dots/kind.ts";
import type { Box } from "../frame.ts";
import { hit, targets } from "./gesture.ts";
import { layout, panelParts, TARGET } from "./layout.ts";
import { heldOf, stateLaid } from "./showing.ts";
import { shownLaid } from "./shown.ts";
import { answerOf } from "./stickShown.ts";
import { jsonOf, overlap, PANEL, sceneOf, WIDTHS } from "./vectors.fixture.ts";

const jsonAt = (name: string) => jsonOf(`lengths-3-${name}`);
const scene = (name: string): Scene => sceneOf(jsonAt(name));
const keyOf = (name: string) =>
  (proofJson(prove(dots, jsonAt(name) as Json, "0")) as { key: number }).key;

const numbered = (kind: string, ...numbers: readonly number[]) =>
  numbers.map((n) => `${kind}-${n}`);
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const walk = (sides: number): Move[] => upTo(sides).map((side) => ({ walk: side }));
const count = (...sides: string[]): Move => ({ suppose: { sides } });

function stateAfter(on: Scene, moves: readonly Move[]): State {
  let state = dots.start(on);
  for (const move of moves) {
    const played = dots.play(on, state, move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  }
  return state;
}

/** The four sides of the left of the two flags, one of them inside. */
const FLAG = ["side-1", "side-5", "side-6", "inner-1"];

/** The lesson's steps: its scene, the parts it taps, expects or hints, and those it hides. */
const steps: readonly {
  readonly at: string;
  readonly scene: string;
  readonly names: readonly string[];
  readonly hides?: readonly string[];
}[] = [
  { at: "riddle", scene: "riddle", names: [...numbered("box", 24, 36, 48), "inner-3"] },
  {
    at: "key, crosses",
    scene: "key",
    names: [...numbered("side", ...upTo(8)), ...numbered("inner", 1, 2)],
    hides: ["box"],
  },
  {
    at: "key, the walk",
    scene: "key-round",
    names: [...numbered("side", ...upTo(8)), ...numbered("inner", 1, 2)],
    hides: ["box"],
  },
  {
    at: "key, the sides",
    scene: "key",
    names: [...numbered("box", 6, 8, 12), ...numbered("inner", 1, 2), "side-5"],
    hides: numbered("box", 30, 40, 60),
  },
  {
    at: "key, the length",
    scene: "key",
    names: [...numbered("box", 8, 30, 40, 60), ...numbered("inner", 1, 2), "side-1"],
  },
  { at: "fork", scene: "fork", names: ["inner-1"], hides: ["box"] },
  { at: "fork, one flag", scene: "fork", names: [...numbered("box", 11, 33, 44, 66), "inner-1"] },
  {
    at: "box, crosses",
    scene: "box",
    names: [...numbered("side", ...upTo(8)), ...numbered("inner", 1, 2, 3, 4)],
    hides: ["box"],
  },
  { at: "box, the length", scene: "box", names: [...numbered("box", 24, 36, 48), "side-1"] },
];

describe("each step", () => {
  test.each(steps)("$at: names parts its scene lays and hides the rest", (step) => {
    const on = scene(step.scene);
    for (const width of WIDTHS) {
      const shown = panelParts(layout(on, width, step.hides ?? []), "en");
      for (const id of step.names) {
        const part = shown.find((one) => one.id === id);
        expect(part, `${width} ${id}`).toBeDefined();
        expect(part?.box.width, `${width} ${id}`).toBeGreaterThanOrEqual(TARGET);
        expect(part?.box.height, `${width} ${id}`).toBeGreaterThanOrEqual(TARGET);
      }
      const hidden = shown.filter((one) => step.hides?.includes(one.id)).map((one) => one.id);
      expect(hidden, `${width}`).toEqual([]);
    }
  });

  test("the walk all round meets its goal, and no walk short of it does", () => {
    const own = scene("key-round");
    expect(stateAfter(own, walk(8))).toEqual({ walked: upTo(8) });
    expect(dots.meets(own, stateAfter(own, walk(8)))).toBe(true);
    for (const short of [0, ...upTo(7)]) {
      expect(dots.meets(own, stateAfter(own, walk(short))), `${short}`).toBe(false);
    }
    expect(dots.play(own, dots.start(own), { walk: 9 }, { version: 0, seed: "0" })).toMatchObject({
      ok: false,
    });
  });

  test("the key's two scenes differ by the goal alone, so that nothing moves between its steps", () => {
    const { goal: _, ...key } = jsonAt("key");
    const { goal: __, ...round } = jsonAt("key-round");
    expect(round).toEqual(key);
  });
});

describe("the numbers the steps offer", () => {
  test("are the figure's, beside those of whole shapes added", () => {
    const [key, square, flags] = ["key", "box", "fork"].map(scene) as [Scene, Scene, Scene];
    // Three squares have 12 sides, and each side inside takes two of them off the edge.
    expect(3 * 4 - 2 * (key.plane?.inner.length as number)).toBe(key.plane?.sides.length);
    expect(keyOf("key")).toBe((key.plane?.sides.length as number) * 5);
    expect(key.box).toEqual([6, 8, 12, 6 * 5, 8 * 5, 12 * 5]);
    expect([keyOf("riddle"), keyOf("box")]).toEqual([24, 24]);
    expect(square.box).toEqual([8 * 3, 6 * 6, 4 * 12]);
    // Back from the ribbon to a side, and on to the four sides of one flag.
    expect(keyOf("fork")).toBe(66 / (flags.plane?.sides.length as number));
    expect(flags.box).toEqual([11, 3 * 11, FLAG.length * 11, 66]);
  });

  test("and the sides an option counts lie as bands, three, seven and six of them, then a flag's four", () => {
    const fork = scene("fork");
    const laid = layout(fork, PANEL, ["box"]);
    const edge = numbered("side", ...upTo(6));
    const bands = [["side-1", "side-5", "side-6"], [...edge, "inner-1"], edge, FLAG].map(
      (sides) => {
        const state = stateAfter(fork, [count(...sides)]);
        expect(dots.meets(fork, state)).toBe(false);
        const { shaded, sticks, lengths } = stateLaid(laid, heldOf(fork, state));
        return [...shaded, ...sticks, ...lengths].filter((one) => one.look === "side-counted")
          .length;
      },
    );
    expect(bands).toEqual([3, 7, 6, 4]);
  });
});

test("the tasks of the learner's own are proved at their keys and offer no tap", () => {
  const keys = {
    "lace-on-long-scarf": 180,
    "toy-raft-three-boards": 140,
    "boards-round-sandpit": 9,
    "pool-big-and-small-square": 48,
  };
  for (const [name, key] of Object.entries(keys)) {
    expect(keyOf(name), name).toBe(key);
    const on = scene(name);
    expect([on.box.length, on.plays.size], name).toEqual([0, 0]);
  }
});

describe("a figure over the row of options on a phone", () => {
  const foot = ({ y, height }: Box) => y + height;

  test.each(["riddle", "key", "fork", "box"])("%s: stands with it in sight at once", (name) => {
    const laid = layout(scene(name), PANEL);
    const top = laid.plane?.box.y as number;
    expect(foot(laid.box?.box as Box) - top).toBeLessThanOrEqual(230);
    for (const side of [...(laid.plane?.edges ?? []), ...(laid.plane?.inner ?? [])]) {
      const long = Math.hypot(side.to.x - side.from.x, side.to.y - side.from.y);
      expect(long).toBeGreaterThanOrEqual(65);
    }
  });

  test("keeps its height where a side would be too short for a finger", () => {
    for (const name of ["plus", "joined"]) {
      const { plane } = layout(scene(name), PANEL);
      expect(plane?.box.height, name).toBeGreaterThan(130);
    }
  });

  test.each([
    [
      "an L",
      PANEL,
      [
        [0, 0],
        [2, 0],
        [2, 3],
        [4, 3],
        [4, 5],
        [0, 5],
      ],
      [2, 3, null, null, 4, 5],
    ],
    [
      "a U",
      390,
      [
        [0, 0],
        [2, 0],
        [2, 2],
        [4, 2],
        [4, 0],
        [6, 0],
        [6, 4],
        [0, 4],
      ],
      [2, 2, 2, 2, 2, 4, 6, 4],
    ],
  ])(
    "keeps the height of %s where a length would lie over a side or another",
    (_, width, corners, told) => {
      const notched = sceneOf({
        plane: {
          corners,
          sides: told.map((length) => (length === null ? {} : { length })),
          unit: "cm",
        },
        box: [2, 3],
        operations: told.includes(null) ? { write: {} } : { choose: {} },
      });
      const { plane } = layout(notched, width);
      expect(plane?.crowded).toBe(false);
      expect(plane?.box.height).toBeGreaterThan(130);
    },
  );

  test("and a tap inside a square walks along no side", () => {
    const fork = jsonAt("fork") as { plane: { sides: unknown[] } };
    const row = sceneOf({
      ...fork,
      plane: { ...fork.plane, sides: [{ length: 5 }, {}, {}, {}, {}, {}] },
      operations: { walk: {} },
      goal: { round: {} },
    });
    const laid = layout(row, PANEL);
    const list = targets(row, laid, null, [], undefined, []);
    const figure = laid.plane?.box as Box;
    const [left, top, right] = [figure.x, figure.y, figure.x + figure.width];
    for (let x = left + 14; x < right - 14; x += 5) {
      // The band of the side inside, between the two squares, says that it is no side of the edge.
      if (Math.abs(x - (left + right) / 2) < 14) continue;
      for (let y = top + 14; y < foot(figure) - 14; y += 5) {
        expect(hit(list, { x, y }), `${x} ${y}`).toBeUndefined();
      }
    }
  });

  test("and the tutor's answer writes there the lengths that a clear place holds", () => {
    const wall = { ...jsonAt("fork"), operations: { choose: {} } };
    const fork = sceneOf(wall);
    const laid = layout(fork, PANEL);
    const start = dots.start(fork);
    const showing = answerOf(fork, start, () => {
      throw new Error("no graph is asked");
    });
    if (typeof showing === "string") throw new Error(showing);
    const state = stateLaid(laid, heldOf(fork, start));
    const told = shownLaid(laid, state.height, showing).over.filter((one) => one.look === "told");
    expect(told.length).toBeGreaterThan(0);
    const labels = (laid.plane?.edges ?? []).map((edge) => edge.label).filter((l) => l.width > 0);
    for (const label of labels) {
      expect(label.x >= 0 && label.x + label.width <= PANEL && label.y >= 0).toBe(true);
      expect(overlap(label, laid.box?.box as Box)).toBe(false);
    }
  });
});
