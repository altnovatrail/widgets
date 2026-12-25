// Grade 4's lesson of clocks that go more wrong with every hour on its scene vectors, step by
// step: the parts its taps mark and its hints name; each state a step expects, reached by the taps
// of the two buttons from the state its view lays, met by the step's own goal or the scene's, and
// each state the lesson has words for beside it; the fork's options from the start, and its way
// back from the hour the first step ended at; and the four tasks of Сам, each turned to its own key.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { five, hourMinutes, type Time } from "./dial.ts";
import { cycle } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";

const given = (name: string): { readonly goal: object } =>
  (
    JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")) as {
      scene: { goal: object };
    }
  ).scene;
const sceneOf = (name: string): Scene => {
  const r = cycle.read(given(name));
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const play = (scene: Scene, from: State, moves: readonly Move[]): State =>
  moves.reduce((state, move) => {
    const played = cycle.play(scene, state, move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, from);
const hop = (by: number): Move => ({ hop: { by } });
/** The taps of the two buttons from so many hours gone to so many: each one hour. */
const taps = (from: number, to: number): Move[] =>
  Array.from({ length: Math.abs(to - from) }, () => hop(Math.sign(to - from)));
const keyOf = (name: string) => proofJson(prove(cycle, given(name), "0"));

describe("the lesson's parts", () => {
  test("are the riddle's three clocks, and the clocks, the lines and the buttons after it", () => {
    const ids = (name: string) => parts(sceneOf(name)).map((part) => part.id);
    expect(ids("clocks-4-riddle")).toEqual(expect.arrayContaining(["p", "q", "s"]));
    // The hints of Ключ, of the fork, whose line is still to be written, and of Шкатулка.
    expect(ids("cycle-drift-key")).toEqual(expect.arrayContaining(["on", "line-2", "right"]));
    expect(ids("clocks-4-key-hour")).toEqual(ids("cycle-drift-key"));
    expect(ids("clocks-4-back")).toEqual(expect.arrayContaining(["right", "line-7"]));
    expect(ids("clocks-4-back")).toEqual(ids("clocks-4-fork"));
    expect(ids("clocks-4-box")).toEqual(expect.arrayContaining(["back", "on", "right"]));
  });

  test("stand on the same clocks from step to step, but for the goal", () => {
    const alike = [
      ["clocks-4-key-hour", "cycle-drift-key"],
      ["clocks-4-back", "clocks-4-fork"],
    ] as const;
    for (const [one, other] of alike) {
      expect({ ...given(one), goal: null }).toEqual({ ...given(other), goal: null });
    }
  });
});

type Step = {
  readonly name: string;
  readonly scene: string;
  /** The hours its view lays gone, and those it expects. */
  readonly from: number;
  readonly to: number;
  readonly key: Time;
  /** The hours the lesson has words for, and those its other words take. */
  readonly wrong: readonly number[];
};
const steps: readonly Step[] = [
  {
    name: "the key's first, one hour",
    scene: "clocks-4-key-hour",
    from: 0,
    to: 1,
    key: [12, 10],
    wrong: [0, 2, 5, 3, 4, 6, 7],
  },
  {
    name: "the key's last, to 4:00",
    scene: "cycle-drift-key",
    from: 2,
    to: 5,
    key: [4, 50],
    wrong: [2, 4, 6, 7, 0, 1, 3],
  },
  {
    name: "the box's first, to 11:00",
    scene: "clocks-4-box",
    from: 0,
    to: 3,
    key: [11, 15],
    wrong: [0, 1, 2, 4, 5, 6, 7],
  },
];

describe("a step that expects a state", () => {
  test.each(steps)(
    "$name: is reached by taps, from a wrong hour too, and met there alone",
    ({ scene: name, from, to, key, wrong }) => {
      const scene = sceneOf(name);
      expect(keyOf(name)).toMatchObject({ key });
      const view = play(scene, cycle.start(scene), taps(0, from));
      const reached = play(scene, view, taps(from, to));
      expect(reached).toEqual({ hops: to });
      expect(cycle.meets(scene, reached)).toBe(true);
      for (const hours of wrong) {
        const other = play(scene, view, taps(from, hours));
        expect(other).toEqual({ hops: hours });
        expect(cycle.meets(scene, other), `${hours}`).toBe(false);
        expect(cycle.meets(scene, play(scene, other, taps(hours, to))), `${hours}`).toBe(true);
      }
    },
  );
});

describe("the fork", () => {
  test("takes its right option as the hours gone, and no time supposed", () => {
    const scene = sceneOf("clocks-4-fork");
    expect(keyOf("clocks-4-fork")).toMatchObject({ key: [12, 30] });
    const start = cycle.start(scene);
    const right = play(scene, start, [hop(6)]);
    expect(right).toEqual({ hops: 6, supposed: null });
    expect(cycle.meets(scene, right)).toBe(true);
    for (const time of ["12:55", "1:30", "12:30"]) {
      const supposed = play(scene, start, [{ suppose: { by: 6, time } }]);
      expect(supposed).toEqual({ hops: 6, supposed: time });
      expect(cycle.meets(scene, supposed), time).toBe(false);
    }
  });

  test("goes one hour on from its first step's to the real time of the second", () => {
    const scene = sceneOf("clocks-4-back");
    expect(keyOf("clocks-4-back")).toMatchObject({ key: [2, 0], witness: { hours: 7 } });
    const view = play(scene, cycle.start(scene), [hop(6)]);
    expect(cycle.meets(scene, view)).toBe(false);
    expect(cycle.meets(scene, play(scene, view, [hop(1)]))).toBe(true);
  });
});

describe("the riddle", () => {
  test("is met by the clock of three hours' minutes alone", () => {
    const scene = sceneOf("clocks-4-riddle");
    expect(keyOf("clocks-4-riddle")).toMatchObject({ key: ["q"] });
    const met = ["p", "q", "s"].filter((choose) =>
      cycle.meets(scene, play(scene, cycle.start(scene), [{ choose }])),
    );
    expect(met).toEqual(["q"]);
  });
});

describe("the tasks of Сам", () => {
  const turned = [
    ["clocks-cycle-alarm-clock-beach-day", five, 9, [6, 45]],
    ["clocks-cycle-fox-photo-at-night", five, 8, [6, 0]],
    ["clocks-cycle-ship-cabin-apart", hourMinutes, 4, [3, 45]],
    ["clocks-cycle-tower-seen-from-park", hourMinutes, 1, [4, 30]],
  ] as const;

  test.each(turned)("%s is turned to its key by the clock's buttons", (name, minutes, by, key) => {
    const scene = sceneOf(name);
    const start = cycle.start(scene);
    const turns = Array.from({ length: by }, () => ({ hop: { clock: "A", by: 1, minutes } }));
    expect(cycle.meets(scene, start)).toBe(false);
    expect(cycle.meets(scene, play(scene, start, turns))).toBe(true);
    expect(keyOf(name)).toMatchObject({ key });
  });
});
