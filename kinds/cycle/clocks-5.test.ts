// Grade 5's lesson of two wrong clocks on its scene vectors, step by step: the parts its taps mark
// and its hints name; each state a step expects, reached by the taps of the two buttons from the
// hours its view lays, met by the scene's goal, and each state the lesson has words for beside it;
// the fork's options, of which the right one alone is hours gone; and the four tasks of Сам, bare
// of any move, their keys held to a count of minutes made another way.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { cycle } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";

const given = (name: string): object =>
  (
    JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")) as {
      scene: object;
    }
  ).scene;
const sceneOf = (name: string): Scene => {
  const r = cycle.read(given(name));
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const at = { version: 0, seed: "0" };
const play = (scene: Scene, from: State, moves: readonly Move[]): State =>
  moves.reduce((state, move) => {
    const played = cycle.play(scene, state, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, from);
const hop = (by: number): Move => ({ hop: { by } });
/** The taps of the two buttons from so many hours gone to so many: each one hour. */
const taps = (from: number, to: number): Move[] =>
  Array.from({ length: Math.abs(to - from) }, () => hop(Math.sign(to - from)));
const proofOf = (name: string) => proofJson(prove(cycle, given(name), "0"));
const idsOf = (name: string) => parts(sceneOf(name)).map((part) => part.id);

describe("the lesson's parts", () => {
  test("are the two clocks and the lines its hints name, and the buttons", () => {
    const named = [
      ["clocks-5-key", ["first", "second", "line-1", "line-7", "back", "on"]],
      ["clocks-5-fork", ["first", "second", "line-4"]],
      ["clocks-5-box", ["back", "on", "line-3"]],
    ] as const;
    for (const [name, ids] of named) {
      expect(idsOf(name), name).toEqual(expect.arrayContaining([...ids]));
    }
  });
});

type Step = {
  readonly name: string;
  readonly scene: string;
  /** The hours its view lays gone, and those it expects. */
  readonly from: number;
  readonly to: number;
  readonly key: unknown;
  /** Every other number of hours its table has a line for. */
  readonly wrong: readonly number[];
};
const steps: readonly Step[] = [
  {
    name: "the key's fourth, to the two faces",
    scene: "clocks-5-key",
    from: 1,
    to: 7,
    key: [4, 0],
    wrong: [0, 1, 2, 3, 4, 5, 6, 8],
  },
  {
    name: "the box's first, three hours",
    scene: "clocks-5-box",
    from: 0,
    to: 3,
    key: 9,
    wrong: [0, 1, 2, 4, 5, 6, 7],
  },
];

describe("a step that expects a state", () => {
  test.each(steps)(
    "$name: is reached by taps, from a wrong hour too, and met there alone",
    ({ scene: name, from, to, key, wrong }) => {
      const scene = sceneOf(name);
      expect(proofOf(name)).toMatchObject({ key });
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

test("the key's second step plays its first hour from the start", () => {
  const scene = sceneOf("clocks-5-key");
  const first = play(scene, cycle.start(scene), [hop(1)]);
  expect(first).toEqual({ hops: 1 });
  expect(cycle.meets(scene, first)).toBe(false);
});

test("the fork takes its right option as the hours gone, and the others as minutes supposed", () => {
  const scene = sceneOf("clocks-5-fork");
  expect(proofOf("clocks-5-fork")).toMatchObject({ key: 32 });
  const start = cycle.start(scene);
  const right = play(scene, start, [hop(4)]);
  expect(right).toEqual({ hops: 4, supposed: null });
  expect(cycle.meets(scene, right)).toBe(true);
  for (const apart of [8, 44, 56]) {
    const supposed = play(scene, start, [{ suppose: { by: 4, apart } }]);
    expect(supposed).toEqual({ hops: 4, supposed: apart });
    expect(cycle.meets(scene, supposed), `${apart}`).toBe(false);
  }
});

describe("the tasks of Сам", () => {
  const minutesOf = (time: string): number => {
    const [hours = 0, minutes = 0] = time.split(":").map(Number);
    return hours * 60 + minutes;
  };
  /** A time of day on a face of twelve hours. */
  const face = (minutes: number): number[] => {
    const hour = Math.floor(minutes / 60) % 12;
    return [hour === 0 ? 12 : hour, minutes % 60];
  };
  /** The whole hours after which clocks that lose so many minutes an hour are so far apart. */
  const hoursOf = (apart: number, each: number): number => {
    expect(apart % each).toBe(0);
    return apart / each;
  };

  test("two that lose are so far apart past midnight, at the real time of the twins", () => {
    const hours = hoursOf(24, 6 - 2);
    expect(face(minutesOf("19:20") + hours * 60)).toEqual([1, 20]);
    expect(proofOf("clocks-cycle-twins-alarm-clocks")).toMatchObject({ key: [1, 20] });
  });

  test("one that gains and one that loses part by both their minutes", () => {
    const each = 60 / 10 + 60 / 30;
    expect(proofOf("clocks-cycle-tin-and-cork-clock")).toMatchObject({ key: hoursOf(72, each) });
  });

  test("two wrong faces of the submarine tell one real time", () => {
    const hours = hoursOf(minutesOf("3:35") - minutesOf("3:10"), 8 - 3);
    const real = face(minutesOf("3:35") + hours * 3);
    expect(real).toEqual(face(minutesOf("3:10") + hours * 8));
    expect(proofOf("clocks-cycle-submarine-both-slow")).toMatchObject({ key: real });
  });

  test("two wrong faces of the hut tell when both were set", () => {
    const hours = hoursOf(minutesOf("18:50") - minutesOf("18:20"), 5 - 2);
    const set = face(minutesOf("18:50") + hours * 2 - hours * 60);
    expect(set).toEqual(face(minutesOf("18:20") + hours * 5 - hours * 60));
    expect(proofOf("clocks-cycle-hill-hut-two-slow")).toMatchObject({ key: set });
  });

  test.each([
    ["twins-alarm-clocks", { hop: { clock: "N", by: 1, minutes: 60 } }],
    ["tin-and-cork-clock", hop(1)],
    ["submarine-both-slow", { hop: { clock: "R", by: 1, minutes: 5 } }],
    ["hill-hut-two-slow", { hop: { clock: "W", by: -1, minutes: 60 } }],
  ] as const)("%s takes no move and has no button", (name, move) => {
    const scene = sceneOf(`clocks-cycle-${name}`);
    expect(cycle.play(scene, cycle.start(scene), move, at)).toMatchObject({ ok: false });
    expect(idsOf(`clocks-cycle-${name}`).filter((id) => /(^|-)(on|back)/.test(id))).toEqual([]);
  });
});
