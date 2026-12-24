// Grade 3's lesson of clock times on its scene vectors, step by step: the parts its taps mark and
// its hints name; each state a step expects, reached by the taps of the clock's buttons from the
// state its view lays, met by the step's own goal or the scene's, and each state the lesson has
// words for beside it; the fork's options and its second step on the clock turned back; and the
// four tasks of Сам, each turned to its own key.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { five, hourMinutes, type Time } from "./dial.ts";
import { cycle } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";

type Given = { readonly goal: object };
const given = (name: string): Given =>
  (
    JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")) as {
      scene: Given;
    }
  ).scene;
const read = (scene: unknown): Scene => {
  const r = cycle.read(scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const sceneOf = (name: string): Scene => read(given(name));
const at = { version: 0, seed: "0" };
const play = (scene: Scene, from: State, moves: readonly Move[]): State =>
  moves.reduce((state, move) => {
    const played = cycle.play(scene, state, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, from);

/** A clock's whole hours and fives from its start, on above 0 and back below. */
type Gone = readonly [hours: number, fives: number];
const state = (clock: string, [hours, fives]: Gone) => ({
  hops: { [clock]: { "60": hours, "5": fives } },
});
/** The taps of the four buttons from one count to another: each one hop, the hours first. */
const taps = (clock: string, from: Gone, to: Gone): Move[] =>
  ([hourMinutes, five] as const).flatMap((minutes, i) => {
    const by = (to[i] as number) - (from[i] as number);
    return Array.from({ length: Math.abs(by) }, () => ({
      hop: { clock, by: Math.sign(by), minutes },
    }));
  });
const hours = (clock: string) => Array.from({ length: 12 }, (_, i) => `${clock}-${i + 1}`);
const buttons = (clock: string) =>
  ["back-hour", "on-hour", "back", "on"].map((button) => `${clock}-${button}`);
const ids = (scene: Scene) => parts(scene).map((part) => part.id);
const earlier = (from: string, minutes: number) => ({ earlier: { from, minutes: [minutes] } });

describe("the lesson's parts", () => {
  test("are the riddle's three clocks, and every clock's hours and four buttons after it", () => {
    expect(ids(sceneOf("cycle-both-riddle"))).toEqual(expect.arrayContaining(["p", "q", "s"]));
    for (const [name, clock] of [
      ["cycle-both-key", "A"],
      ["cycle-both-fork", "T"],
      ["cycle-both-box", "R"],
    ] as const) {
      expect(ids(sceneOf(name)), name).toEqual(
        expect.arrayContaining([...hours(clock), ...buttons(clock), `${clock}-short`]),
      );
    }
  });
});

type Step = {
  readonly name: string;
  readonly scene: string;
  readonly clock: string;
  /** What the step's view lays, and what it expects. */
  readonly from: Gone;
  readonly to: Gone;
  /** The step's own goal, on the scene its vector holds; none where the scene's goal is met. */
  readonly goal?: readonly [minutes: number, vector: string];
  readonly key: Time;
  /** The states the lesson has words for, each beside the time it shows. */
  readonly wrong: readonly Gone[];
};
const steps: readonly Step[] = [
  {
    name: "the key's first, its whole hours",
    scene: "cycle-both-key",
    clock: "A",
    from: [0, 0],
    to: [-2, 0],
    goal: [120, "cycle-both-key-hours"],
    key: [11, 15],
    wrong: [
      [0, 0],
      [2, 0],
      [1, 0],
      [-1, 0],
      [-3, 0],
      [-2, -7],
    ],
  },
  {
    name: "the key's second, to the whole hour",
    scene: "cycle-both-key",
    clock: "A",
    from: [-2, 0],
    to: [-2, -3],
    goal: [135, "cycle-both-key-whole-hour"],
    key: [11, 0],
    wrong: [
      [-2, 0],
      [-2, -7],
      [-2, -4],
      [-2, -1],
      [-2, -2],
      [-2, 9],
    ],
  },
  {
    name: "the key's last, the minutes left",
    scene: "cycle-both-key",
    clock: "A",
    from: [-2, -3],
    to: [-2, -7],
    key: [10, 40],
    wrong: [
      [-2, -3],
      [-2, -10],
      [-2, 1],
      [-2, -6],
      [-2, -8],
    ],
  },
  {
    name: "the box's first, to the whole hour",
    scene: "cycle-both-box",
    clock: "R",
    from: [0, 0],
    to: [-1, -2],
    goal: [70, "cycle-both-box-whole-hour"],
    key: [3, 0],
    wrong: [
      [0, 0],
      [-1, 0],
      [0, -2],
      [-1, -5],
      [1, 0],
    ],
  },
  {
    name: "the box's second, to the start",
    scene: "cycle-both-box",
    clock: "R",
    from: [-1, -2],
    to: [-1, -5],
    key: [2, 45],
    wrong: [
      [-1, -2],
      [-1, -7],
      [-1, 1],
    ],
  },
];

describe("a step that expects a state", () => {
  test.each(steps)(
    "$name: is reached by taps and met by its goal, its wrong states by none",
    ({ scene: name, clock, from, to, goal, key, wrong }) => {
      // A step's own goal takes the place of the scene's, and its vector is that very scene.
      const own =
        goal === undefined ? given(name) : { ...given(name), goal: earlier(clock, goal[0]) };
      if (goal !== undefined) expect(given(goal[1])).toEqual(own);
      const scene = read(own);
      expect(proofJson(prove(cycle, own, "0"))).toMatchObject({ key });
      const view = play(scene, cycle.start(scene), taps(clock, [0, 0], from));
      expect(view).toEqual(state(clock, from));
      const reached = play(scene, view, taps(clock, from, to));
      expect(reached).toEqual(state(clock, to));
      expect(cycle.meets(scene, reached)).toBe(true);
      for (const gone of wrong) {
        const other = play(scene, view, taps(clock, from, gone));
        expect(other).toEqual(state(clock, gone));
        expect(cycle.meets(scene, other), `${gone}`).toBe(false);
      }
    },
  );
});

describe("the fork", () => {
  const scene = sceneOf("cycle-both-fork");
  const view = play(scene, cycle.start(scene), taps("T", [0, 0], [-1, 0]));

  test("takes its right option from 7:10, and not the hour kept there", () => {
    const right = play(scene, view, [{ hop: { clock: "T", by: -8, minutes: five } }]);
    expect(right).toEqual({ ...state("T", [-1, -8]), supposed: null });
    expect(cycle.meets(scene, right)).toBe(true);
    const kept = { clock: "T", by: -8, hour: "kept" } as const;
    const supposed = play(scene, view, [{ suppose: kept }]);
    expect(supposed).toEqual({ ...state("T", [-1, 0]), supposed: kept });
    expect(cycle.meets(scene, supposed)).toBe(false);
  });

  test("passes one whole hour on the way, 7:00, the number its second step asks", () => {
    const proof = proofJson(prove(cycle, given("cycle-both-fork"), "0"));
    expect(proof).toMatchObject({ key: [6, 30] });
    const { lands } = (proof as unknown as { witness: { lands: readonly Time[] } }).witness;
    expect(lands.filter(([, minute]) => minute === 0)).toEqual([[7, 0]]);
  });
});

describe("the tasks of Сам", () => {
  const turned = [
    ["clocks-cycle-rock-pool-sea", [3, 4], [6, 15]],
    ["clocks-cycle-museum-rainy-day", [3, 9], [3, 45]],
    ["clocks-cycle-chick-first-crack", [-4, -5], [8, 45]],
    ["clocks-cycle-hut-clock-slow", [0, 7], [8, 20]],
  ] as const;

  test.each(turned)("%s is turned to its key by the clock's buttons", (name, gone, key) => {
    const scene = sceneOf(name);
    const start = cycle.start(scene);
    expect(cycle.meets(scene, play(scene, start, taps("A", [0, 0], gone)))).toBe(true);
    // The hours alone are the trap of who stops early.
    expect(cycle.meets(scene, play(scene, start, taps("A", [0, 0], [gone[0], 0])))).toBe(false);
    expect(proofJson(prove(cycle, given(name), "0"))).toMatchObject({ key });
  });
});
