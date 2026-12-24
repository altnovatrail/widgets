// Grade 3's lesson of dates across months on its scene vectors, step by step: the parts its taps
// mark, its hints name and its steps hide; the states the key's second and fourth steps expect, the
// very JSON the lesson writes, each met by its step's own goal and not by the scene's, and each
// state the lesson has words for; the fork's options and its second step after the whole weeks; the
// riddle's day, and the five gaps of Шкатулка that lead to it; and the four tasks of Сам, each
// hopped or read to its own key.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { cycle } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";
import { dayAfter } from "./wheel.ts";
import type { WheelScene } from "./wheelScene.ts";

const given = (name: string): { goal?: unknown } =>
  (
    JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")) as {
      scene: { goal?: unknown };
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
const ids = (scene: Scene, hidden: readonly string[] = []) =>
  parts(scene, hidden).map((part) => part.id);
const keyOf = (name: string) => proofJson(prove(cycle, given(name), "0"));

const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const gaps = days.map((day, i) => `${day}-${days[(i + 1) % 7]}`);

const riddle = sceneOf("cycle-far-riddle");
const key = sceneOf("cycle-far-key");
const march = sceneOf("cycle-far-key-march");
const april = sceneOf("cycle-far-key-april");
const fork = sceneOf("cycle-far-fork");

describe("the lesson's parts", () => {
  test("of every scene: its days and gaps in their order round the wheel, its sheet and the peg", () => {
    for (const [scene, sheet] of [
      [riddle, "sheet-thu"],
      [key, "sheet-tue"],
      [fork, "sheet-fri"],
    ] as const) {
      expect(ids(scene).slice(0, 14)).toEqual([...days, ...gaps]);
      expect(ids(scene)).toEqual(expect.arrayContaining([sheet, "peg"]));
    }
  });

  test("the buttons: the key's by a day alone, the fork's by a week too, the riddle's none", () => {
    const buttons = (scene: Scene) => ids(scene).filter((id) => /^(back|on|week)$/.test(id));
    expect([key, fork, riddle].map(buttons)).toEqual([["back", "on"], ["back", "on", "week"], []]);
  });

  test("the date reached, which the key's first two steps hide and its third names in a hint", () => {
    expect(ids(key)).toContain("date-fri");
    expect(ids(key, ["date-fri"])).toEqual(ids(key).filter((id) => id !== "date-fri"));
  });
});

describe("the key", () => {
  // Each step that expects a state: its own goal, the hops its view plays first, the hops the
  // lesson expects, the day they stand on, and the hops the lesson has words for.
  const steps = [
    {
      name: "cycle-far-key-march",
      goal: march,
      from: 0,
      right: 3,
      day: "fri",
      wrong: [4, 2, 1, -3],
    },
    {
      name: "cycle-far-key-april",
      goal: april,
      from: 3,
      right: 5,
      day: "sun",
      wrong: [6, 7, 4, 1],
    },
  ] as const;

  test.each(steps)("$name is hopped from its view to the state the lesson writes", (step) => {
    const { goal, from, right, day } = step;
    const viewed = from === 0 ? [] : [hop(from)];
    const reached = play(key, ...viewed, ...taps(right - from));
    expect(JSON.stringify(reached)).toBe(`{"hops":${right}}`);
    expect(standsOn(key, right)).toBe(day);
    // The step's own goal takes it; the scene's counts the whole months and does not.
    expect(cycle.meets(goal, reached)).toBe(true);
    expect(cycle.meets(key, reached)).toBe(false);
    expect(keyOf(step.name)).toMatchObject({ key: [day], witness: { hops: right } });
  });

  test.each(steps)(
    "$name reaches its view and every state it has words for, none its goal's",
    (step) => {
      const { goal, from, wrong } = step;
      const viewed = from === 0 ? [] : [hop(from)];
      for (const hops of [from, ...wrong]) {
        const reached = play(key, ...viewed, ...taps(hops - from));
        expect(reached).toEqual({ hops });
        expect(cycle.meets(goal, reached), String(hops)).toBe(false);
      }
    },
  );

  test("asks both steps on one wheel, whose own goal ends on the day of the last", () => {
    const { goal: _, ...wheel } = given("cycle-far-key");
    for (const name of ["cycle-far-key-march", "cycle-far-key-april"]) {
      expect(given(name)).toMatchObject(wheel);
    }
    expect(keyOf("cycle-far-key")).toMatchObject({ key: ["sun"], witness: { hops: 61 } });
    expect(standsOn(key, 31)).toBe("fri");
  });
});

describe("the fork", () => {
  test("takes the 62 days alone, and its second step stands on Friday again, six days short", () => {
    for (const [by, day, right] of [
      [62, "thu", true],
      [8, "sat", false],
      [56, "fri", false],
    ] as const) {
      expect(cycle.meets(fork, play(fork, hop(by))), String(by)).toBe(right);
      expect(standsOn(fork, by)).toBe(day);
    }
    expect(cycle.meets(fork, play(fork, hop(56), ...taps(6)))).toBe(true);
    expect(keyOf("cycle-far-fork")).toMatchObject({ key: ["thu"] });
  });
});

describe("the riddle and Шкатулка", () => {
  test("take Tuesday alone of the days, and no hop", () => {
    for (const day of days) {
      expect(cycle.meets(riddle, play(riddle, { choose: day })), day).toBe(day === "tue");
    }
    expect(cycle.play(riddle, cycle.start(riddle), hop(1), at)).toEqual({
      ok: false,
      reason: "op-not-in-scene",
    });
    expect(keyOf("cycle-far-riddle")).toMatchObject({ key: ["tue"] });
  });

  test("lead there by the five gaps Шкатулка marks, the days June and July leave over", () => {
    const hopped = ["thu-fri", "fri-sat", "sat-sun", "sun-mon", "mon-tue"];
    expect(ids(riddle)).toEqual(expect.arrayContaining(hopped));
    const start = days.indexOf("thu");
    expect(hopped).toEqual(hopped.map((_, i) => gaps[(start + i) % 7]));
    expect(standsOn(riddle, hopped.length)).toBe(standsOn(riddle, 61));
  });
});

describe("the tasks of Сам", () => {
  const hopped: readonly (readonly [string, readonly Move[], string])[] = [
    ["calendar-cycle-big-wheel-september-to-october", [...weeks(4), ...taps(2)], "wed"],
    ["calendar-cycle-farm-cheese-hundred-days", [...weeks(14), ...taps(2)], "sun"],
    ["calendar-cycle-snow-hut-built-in-december", taps(-31), "mon"],
  ];

  test.each(hopped)("%s is hopped to its key by the peg's buttons", (name, moves, answer) => {
    const scene = sceneOf(name);
    expect(cycle.meets(scene, play(scene, ...moves))).toBe(true);
    expect(cycle.meets(scene, play(scene, ...moves.slice(0, -1)))).toBe(false);
    expect(keyOf(name)).toMatchObject({ key: [answer] });
  });

  test("calendar-cycle-chess-day-last-monday is read off its page, with no peg and no button", () => {
    const name = "calendar-cycle-chess-day-last-monday";
    expect(keyOf(name)).toMatchObject({ key: 24 });
    expect(ids(sceneOf(name)).filter((id) => /^(peg|back|on|week)$/.test(id))).toEqual([]);
  });
});
