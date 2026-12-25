// Grade 4's lesson of the weekdays that come five times on its scene vectors, step by step: the
// parts its taps mark and its hints name, whatever day the 1st stands under; the state the key's
// fourth step expects, the very JSON the lesson writes, met by the scene's goal from wherever the
// child comes, and each state the lesson has words for, none of them met; the weekdays its words
// say come five times there; the fork's options from the four weeks its view opens on, no
// supposition an answer; the riddle that judges nothing; and the four tasks of Сам, each hopped or
// laid to its own key and by no other day.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { cycle } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { timesOfDay } from "./page.ts";
import type { PageScene } from "./pageScene.ts";
import { parts } from "./parts.ts";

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
const play = (scene: Scene, ...moves: Move[]): State =>
  moves.reduce((state, move) => {
    const played = cycle.play(scene, state, move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, cycle.start(scene));
const ids = (scene: Scene) => parts(scene).map((part) => part.id);
const proofOf = (name: string) => proofJson(prove(cycle, given(name), "0"));

const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const heads = days.map((day) => `head-${day}`);
const dates = (last: number) => Array.from({ length: last }, (_, i) => String(i + 1));
const begin = (day: string): Move => ({ begin: day });
const hop = (by: number): Move => ({ hop: { by } });
const suppose = (length: number): Move => ({ suppose: { length } });

const riddle = sceneOf("cycle-month-wheel");
const key = sceneOf("cycle-month-key-dates") as PageScene;
const fork = sceneOf("cycle-month-five-times");
const box = sceneOf("cycle-month-riddle");

/** The weekdays a page has five times with its 1st under a day. */
const fives = (scene: PageScene, first: string) => {
  const { days: week, last } = scene.page;
  return days.filter((day) => timesOfDay(week ?? [], last, first, day) === 5);
};

describe("the lesson's parts", () => {
  test("of the key and of Шкатулка: every date and every heading a step taps or hints", () => {
    for (const scene of [key, box]) {
      expect(ids(scene)).toEqual(expect.arrayContaining([...dates(30), ...heads]));
      expect(ids(scene)).not.toContain("31");
    }
    expect(ids(fork)).toEqual(expect.arrayContaining(dates(29)));
  });

  test("of the riddle: its days, and the sheet its hint names", () => {
    expect(ids(riddle)).toEqual(expect.arrayContaining([...days, "sheet-wed"]));
  });
});

describe("the riddle", () => {
  test("takes any day for a guess and judges none", () => {
    for (const day of days) {
      const guessed = play(riddle, { choose: day });
      expect(guessed).toEqual({ chosen: day });
      expect(cycle.meets(riddle, guessed)).toBe(false);
    }
    expect(proofOf("cycle-month-wheel")).toEqual({ undecided: "no-goal" });
  });
});

describe("the key's fourth step", () => {
  test("is met by the 1st under Monday, from its view and after any other day", () => {
    expect(JSON.stringify(cycle.start(key))).toBe('{"first":"fri"}');
    for (const day of days) {
      const reached = play(key, begin(day), begin("mon"));
      expect(JSON.stringify(reached)).toBe('{"first":"mon"}');
      expect(cycle.meets(key, reached), day).toBe(true);
    }
  });

  test("is met by no other day, each as the lesson's words tell it", () => {
    // The weekdays that come five times where the child put the 1st.
    const told = {
      sun: ["mon", "sun"],
      sat: ["sat", "sun"],
      tue: ["tue", "wed"],
      wed: ["wed", "thu"],
      thu: ["thu", "fri"],
      fri: ["fri", "sat"],
    };
    for (const [day, five] of Object.entries(told)) {
      expect(cycle.meets(key, play(key, begin(day))), day).toBe(false);
      expect(fives(key, day), day).toEqual(five);
    }
    expect(fives(key, "mon")).toEqual(["mon", "tue"]);
  });
});

describe("the fork", () => {
  test("plays each option from the four weeks its view opens on, and takes none for an answer", () => {
    for (const length of [28, 29, 30]) {
      const reached = play(fork, suppose(28), suppose(length));
      expect(reached).toEqual({ supposed: length });
      expect(cycle.meets(fork, reached)).toBe(false);
    }
    expect(proofOf("cycle-month-five-times")).toMatchObject({
      key: ["fri"],
      witness: { over: [29] },
    });
  });
});

describe("Шкатулка", () => {
  test("asks the riddle's month: the days of the 29th and the 30th", () => {
    expect(proofOf("cycle-month-riddle")).toMatchObject({
      key: ["thu", "wed"],
      witness: { over: [29, 30] },
    });
  });
});

describe("the tasks of Сам", () => {
  test.each([
    ["calendar-cycle-first-strawberries", [hop(-364), hop(-1)], "fri"],
    ["calendar-cycle-bees-fly-out-after-snow", [hop(-63), hop(-4)], "sat"],
  ] as const)("%s is hopped back to its key", (name, moves, answer) => {
    const scene = sceneOf(name);
    expect(cycle.meets(scene, play(scene, ...moves))).toBe(true);
    // The weeks without the days left over, and the days without the weeks, are not the count.
    for (const move of moves) expect(cycle.meets(scene, play(scene, move))).toBe(false);
    expect(proofOf(name)).toMatchObject({ key: [answer] });
  });

  test.each([
    ["calendar-cycle-rabbit-fed-at-weekends", "sun"],
    ["calendar-cycle-library-ten-evenings-month", "thu"],
  ])("%s starts with no 1st, and only its key's day fits", (name, answer) => {
    const scene = sceneOf(name);
    expect(cycle.start(scene)).toEqual({ first: null });
    const met = days.filter((day) => cycle.meets(scene, play(scene, begin(day))));
    expect(met).toEqual([answer]);
    expect(proofOf(name)).toMatchObject({ key: [answer] });
  });
});
