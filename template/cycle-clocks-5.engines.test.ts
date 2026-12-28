// Grade 5's lesson of two wrong clocks on the panel of cycle, in the engines, as the platform's host
// plays it, on an iPad's panel and on a phone's: every part a step taps or hints reported, the
// taps' a finger's; both clocks, the table and the buttons in one place through a scene's steps;
// the hours by taps of the two buttons to the states the lesson expects, and none of them on a step
// of a pick, the real time a «?» all along; the fork's minutes supposed, gone with the right option
// and at the second step; and the tasks of Сам, which have no button. Every state is held to what
// the kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { cycle } from "../kinds/cycle/index.ts";
import type { Move } from "../kinds/cycle/kind.ts";
import { engines, parts, quiet, widgetFrame } from "./harness.ts";
import { reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const scenes = {
  key: vectorScene("cycle", "clocks-5-key"),
  fork: vectorScene("cycle", "clocks-5-fork"),
  box: vectorScene("cycle", "clocks-5-box"),
};
const hop = (by: number): Move => ({ hop: { by } });
const supposed = (apart: number): Move => ({ suppose: { by: 4, apart } });
const buttons = ["back", "on"];

/** The lesson's steps: the hours the view lays gone, the parts a tap lands on and the hint. */
const steps: readonly {
  readonly scene: keyof typeof scenes;
  readonly gone?: number;
  readonly taps?: readonly string[];
  readonly hint?: readonly string[];
}[] = [
  { scene: "key" },
  { scene: "key", hint: ["first", "second"] },
  { scene: "key", gone: 1, hint: ["line-1"] },
  { scene: "key", gone: 1, taps: buttons, hint: ["on"] },
  { scene: "key", gone: 7, hint: ["first"] },
  { scene: "fork", hint: ["first", "second"] },
  { scene: "fork", gone: 4, hint: ["line-4"] },
  { scene: "box", taps: buttons, hint: ["on"] },
  { scene: "box", gone: 3 },
];
const [GAP, HOUR, CHECK, FORK, WHY, BOX] = [0, 1, 3, 5, 6, 7];
const answers = [supposed(8), hop(4), supposed(44), supposed(56)];
const forks: Readonly<Record<number, readonly Move[]>> = { [HOUR]: [hop(1)], [FORK]: answers };
const segment = {
  scenes,
  steps: steps.map(({ scene, gone = 0 }, step) => ({
    scene,
    moves: gone === 0 ? [] : [hop(gone)],
    ...(forks[step] === undefined
      ? {}
      : { fork: forks[step].map((move, option) => ({ option, move })) }),
  })),
};

describe.each(engines())("grade 5's lesson of two wrong clocks on cycle in %s", (engine) => {
  const { tab, open, states, view, hint, tapOn, learnerMoves } = scenarios("cycle", engine, "keys");
  const last = async () => (await states()).at(-1)?.params as { version: number; state: unknown };
  const written = async (look: string) =>
    (await widgetFrame(tab())).locator(`text.${look}`).allTextContents();

  test.each([
    ["an iPad's panel", "640px"],
    ["a phone's panel", "298px"],
  ])(
    "lays every step's parts, its buttons a finger's, each scene's clocks in place, on %s",
    slow,
    async (_, width) => {
      await open({ mode: "child", language: "ru", segment });
      await frameWidth(tab(), width);
      await quiet(tab());
      const places = new Map<string, unknown>();
      for (const [step, { scene, taps = [], hint: shown }] of steps.entries()) {
        if (step > 0) await view({ step });
        await learnerMoves(taps.length > 0);
        const laid = await parts(tab());
        for (const id of taps) {
          const part = laid.get(id);
          expect(part?.width, `${step} ${id}`).toBeGreaterThanOrEqual(24);
          expect(part?.height, `${step} ${id}`).toBeGreaterThanOrEqual(24);
        }
        // The hands turn; the clocks, the lines and the buttons stay.
        const place = [...laid]
          .filter(([id]) => /^(first|second|back|on|line-\d+)$/.test(id))
          .map(([id, { x, y, width: across, height }]) => ({ id, x, y, across, height }));
        expect(place.length, `${step}`).toBeGreaterThan(4);
        expect(place, `${step}`).toEqual(places.get(scene) ?? place);
        places.set(scene, place);
        if (shown === undefined) continue;
        const version = (await last())?.version ?? 0;
        expect(await hint([...shown], version, step + 1)).toEqual({ outcome: "done", version });
      }
      expect(places.size).toBe(3);
    },
  );

  test(
    "goes to the hours the steps expect by taps, and by none on a pick's step",
    slow,
    async () => {
      await open({ mode: "child", segment });
      await frameWidth(tab(), "298px");
      const on = (count: number) => Array.from({ length: count }, () => "on");
      const runs = [
        [CHECK, "key", 1, [...on(7), "back"], ["7", "?", "4:28", "3:46", "42"]],
        [BOX, "box", 0, on(3), ["3", "2:00", "2:06", "1:57", "9"]],
      ] as const;
      for (const [step, name, gone, taps, line] of runs) {
        await view({ step });
        await learnerMoves(true);
        const { version, state } = await last();
        expect(state).toEqual({ hops: gone });
        const before = (await states()).length;
        await tapOn(...taps);
        const moves = taps.map((id) => hop(id === "on" ? 1 : -1));
        const scene = sceneOf(cycle, scenes[name]);
        expect((await states()).slice(before).map((m) => m.params)).toEqual(
          reports(cycle, scene, { hops: gone }, version, moves),
        );
        expect((await written("table-text")).slice(-line.length)).toEqual(line);
      }
      await view({ step: GAP });
      await learnerMoves(false);
      const stood = await last();
      await tapOn("on", "back");
      expect(await last()).toEqual(stood);
    },
  );

  test("holds the fork's minutes against the table, and none after them", slow, async () => {
    await open({ mode: "child", segment });
    await view({ step: HOUR, option: 0 });
    expect((await last()).state).toEqual({ hops: 1 });
    for (const [option, apart] of [8, null, 44, 56].entries()) {
      await view({ step: FORK, option });
      expect((await last()).state).toEqual({ hops: 4, supposed: apart });
      expect(await written("off-text"), `${apart}`).toEqual(apart === null ? [] : [String(apart)]);
    }
    await view({ step: WHY });
    expect((await last()).state).toEqual({ hops: 4, supposed: null });
    expect(await written("off-text")).toEqual([]);
    expect((await written("table-text")).slice(-5)).toEqual(["4", "12:00", "12:44", "12:12", "32"]);
  });

  test("lays the tasks of Сам bare, with nothing to press", slow, async () => {
    for (const [name, shown] of [
      ["twins-alarm-clocks", ["N", "F"]],
      ["tin-and-cork-clock", ["first", "second", "line-12"]],
      ["submarine-both-slow", ["G", "R"]],
      ["hill-hut-two-slow", ["W", "G"]],
    ] as const) {
      await open({ scene: vectorScene("cycle", `clocks-cycle-${name}`), mode: "child" });
      const wide = await frameWidth(tab(), "298px");
      await quiet(tab());
      const laid = [...(await parts(tab())).keys()];
      expect(laid, name).toEqual(expect.arrayContaining([...shown]));
      expect(
        laid.filter((id) => /(^|-)(on|back)(-hour)?$/.test(id)),
        name,
      ).toEqual([]);
      await frameWidth(tab(), wide);
    }
  });
});
