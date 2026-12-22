// Grade 2's lesson of dates on its scene vectors, step by step: the parts its taps mark and its
// hints name; the picks of the key's second step, each back on today's day; the state the key's
// last step expects, the very JSON the lesson writes, and each state the lesson has words for; the
// fork's options and its second step after four whole weeks; the riddle's day, asked again by
// Шкатулка; and the four tasks of Сам, each hopped or read to its own key.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { cycle } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";
import { dayAfter } from "./wheel.ts";
import type { WheelScene } from "./wheelScene.ts";

const given = (name: string): unknown =>
  (
    JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")) as {
      scene: unknown;
    }
  ).scene;
const sceneOf = (name: string): Scene => {
  const r = cycle.read(given(name));
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const at = { version: 0, seed: "0" };
const play = (scene: Scene, ...moves: Move[]): State =>
  moves.reduce((state, move) => {
    const played = cycle.play(scene, state, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, cycle.start(scene));
const hop = (by: number): Move => ({ hop: { by } });
/** So many taps of «+1», or of «−1» below 0. */
const taps = (count: number): Move[] =>
  Array.from({ length: Math.abs(count) }, () => hop(Math.sign(count)));
const weeks = (count: number): Move[] => Array.from({ length: count }, () => hop(7));
/** The day the peg stands on, so many days from its start. */
const standsOn = (scene: Scene, hops: number): string => {
  const { wheel } = scene as WheelScene;
  return dayAfter(wheel, wheel.start, hops);
};
const ids = (scene: Scene) => parts(scene).map((part) => part.id);
const keyOf = (name: string) => proofJson(prove(cycle, given(name), "0"));

const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const gaps = days.map((day, i) => `${day}-${days[(i + 1) % 7]}`);

const riddle = sceneOf("cycle-wheel-weeks-riddle");
const key = sceneOf("cycle-wheel-weeks-key");
const fork = sceneOf("cycle-wheel-weeks-fork");

describe("the lesson's parts", () => {
  test("of every scene: its days and gaps in their order round the wheel, its sheet and the peg", () => {
    for (const [scene, sheet] of [
      [riddle, "sheet-sun"],
      [key, "sheet-thu"],
      [fork, "sheet-tue"],
    ] as const) {
      expect(ids(scene).slice(0, 14)).toEqual([...days, ...gaps]);
      expect(ids(scene)).toEqual(expect.arrayContaining([sheet, "peg"]));
    }
  });

  test("the buttons of the scenes that hop, and none of the riddle's", () => {
    for (const scene of [key, fork]) {
      expect(ids(scene)).toEqual(expect.arrayContaining(["back", "on", "week"]));
    }
    expect(ids(riddle).filter((id) => /^(back|on|week)$/.test(id))).toEqual([]);
  });
});

describe("the key", () => {
  test("brings the peg back to today at each pick of whole weeks, as step 2 plays them", () => {
    for (const by of [14, 21, 28]) {
      const reached = play(key, hop(1), hop(by));
      expect(reached).toEqual({ hops: 1 + by });
      expect(standsOn(key, 1 + by)).toBe("fri");
      expect(cycle.meets(key, reached)).toBe(false);
    }
    // Step 3 stands on the three weeks, laid by one move.
    expect(play(key, hop(22))).toEqual({ hops: 22 });
  });

  test("ends on 26 hops, by a day, three weeks and four days, and the scene's goal takes them", () => {
    const reached = play(key, ...taps(1), ...weeks(3), ...taps(4));
    expect(JSON.stringify(reached)).toBe('{"hops":26}');
    expect(cycle.meets(key, reached)).toBe(true);
    expect(keyOf("cycle-wheel-weeks-key")).toMatchObject({ key: ["tue"], witness: { hops: 26 } });
  });

  test("reaches every state its last step has words for, and the goal takes none", () => {
    const wrong: readonly (readonly [Move[], number])[] = [
      [[], 0],
      // Counted from yesterday's sheet: the strip stops at 24.
      [[...weeks(3), ...taps(4)], 25],
      [[...taps(1), ...weeks(3)], 22],
      [weeks(3), 21],
      [taps(1), 1],
      [taps(5), 5],
      [[...taps(1), ...weeks(3), ...taps(5)], 27],
      [[...taps(1), ...weeks(4)], 29],
      [taps(-1), -1],
    ];
    for (const [moves, hops] of wrong) {
      const reached = play(key, ...moves);
      expect(reached).toEqual({ hops });
      expect(cycle.meets(key, reached), String(hops)).toBe(false);
    }
  });
});

describe("the fork", () => {
  test("takes three days after the four weeks alone, and its second step stands on Tuesday again", () => {
    for (const [by, day, right] of [
      [28, "tue", false],
      [30, "thu", false],
      [31, "fri", true],
    ] as const) {
      expect(cycle.meets(fork, play(fork, hop(by))), String(by)).toBe(right);
      expect(standsOn(fork, by)).toBe(day);
    }
    expect(keyOf("cycle-wheel-weeks-fork")).toMatchObject({ key: ["fri"] });
  });
});

test("the riddle takes Wednesday alone of the days, and no hop", () => {
  for (const day of days) {
    expect(cycle.meets(riddle, play(riddle, { choose: day })), day).toBe(day === "wed");
  }
  expect(cycle.play(riddle, cycle.start(riddle), hop(1), at)).toEqual({
    ok: false,
    reason: "op-not-in-scene",
  });
  expect(keyOf("cycle-wheel-weeks-riddle")).toMatchObject({ key: ["wed"] });
});

describe("the tasks of Сам", () => {
  const hopped: readonly (readonly [string, readonly Move[], string])[] = [
    ["calendar-kite-show-tomorrow-sheet", [...taps(-1), ...weeks(3), ...taps(2)], "thu"],
    ["calendar-bike-ride-nine-days-before", taps(-9), "tue"],
    ["calendar-swim-badge-five-months", taps(5), "mar"],
  ];

  test.each(hopped)("%s is hopped to its key by the peg's buttons", (name, moves, answer) => {
    const scene = sceneOf(name);
    expect(cycle.meets(scene, play(scene, ...moves))).toBe(true);
    expect(cycle.meets(scene, play(scene, ...moves.slice(0, -1)))).toBe(false);
    expect(keyOf(name)).toMatchObject({ key: [answer] });
  });

  test("calendar-farm-visit-hidden-names is read off its page, with no peg and no button", () => {
    const name = "calendar-farm-visit-hidden-names";
    expect(keyOf(name)).toMatchObject({ key: ["wed"], witness: { up: [12, 5] } });
    expect(ids(sceneOf(name)).filter((id) => /^(peg|back|on|week)$/.test(id))).toEqual([]);
  });
});
