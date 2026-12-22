// Grade 2's lesson of clock times on the panel of cycle, in the engines, as the platform's host
// plays it: its stages laid by view — the riddle's three clocks, the key's one scene for its four
// steps, the clocks to choose hidden on the first two, the fork's three options and its second
// step on the clock turned back, the riddle's clocks again for Шкатулка —, each hint of its data a
// call of highlight on its step's part; the key's clock turned by five taps to the very JSON step 4
// writes, its hops numbered in minutes, with no hour, gap or clock moved; the hour supposed kept,
// its rim and tag, gone with the next option; and the four tasks of Сам as tasks' scenes, the
// child's own turns taken. Every state is held to what the kind's rules give in Node, and every
// message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { cycle } from "../kinds/cycle/index.ts";
import type { Move, Scene, State } from "../kinds/cycle/kind.ts";
import { engines, parts, played } from "./harness.ts";
import { at, reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("cycle", "cycle-minutes-riddle"),
  key: vectorScene("cycle", "cycle-minutes-key"),
  fork: vectorScene("cycle", "cycle-minutes-fork"),
};
const read = (name: keyof typeof given): Scene => sceneOf(cycle, given[name]);

const choose = (clock: string): Move => ({ choose: clock });
const hop = (clock: string, by: number): Move => ({ hop: { clock, by } });
// The fork's options: six hops back with the hour kept, seven back, six back.
const options: readonly Move[] = [
  { suppose: { clock: "T", by: -6, hour: "kept" } },
  hop("T", -7),
  hop("T", -6),
];
const toChoose = ["x", "y", "z"];
const toBake = ["p", "q", "s"];

describe.each(engines())("grade 2's lesson of clock times on cycle in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn } = scenarios("cycle", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  const last = async () =>
    ((await states()).at(-1)?.params as { state?: State } | undefined)?.state;
  const has = async (ids: readonly string[]) => {
    const laid = await parts(tab());
    return ids.map((id) => laid.has(id));
  };
  const boxesOf = async (ids: readonly string[]) => {
    const laid = await parts(tab());
    return ids.map((id) => laid.get(id));
  };

  test(
    "lays the stages by view, its hints as highlights, step 4 by taps to the lesson's state and the fork's options",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: toChoose },
            { scene: "key", moves: [], hidden: toChoose },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "fork", moves: [hop("T", -6)] },
            { scene: "riddle", moves: [], hidden: toBake },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cycle", version: 0 });

      // Загадка: the hint R's long hand; the learner guesses s by a tap.
      expect(await hint(["R-long"], 0, 1)).toEqual(done(0));
      await tapOn("s");
      expect(await drawn("circle.chosen")).toBe(1);

      // Ключ, steps 1 to 3 on one scene: the clocks to choose come on step 3 and move nothing.
      await view({ step: 1 });
      expect(await has(toChoose)).toEqual([false, false, false]);
      expect(await hint(["A-long"], 2, 2)).toEqual(done(2));
      const stood = await boxesOf(["A-9", "A-12-1", "A-1-2", "A-on"]);
      await view({ step: 2 });
      expect(await hint(["A-9"], 2, 3)).toEqual(done(2));
      await view({ step: 3 });
      expect(await has(toChoose)).toEqual([true, true, true]);
      expect(await hint(["A-12-1"], 2, 4)).toEqual(done(2));

      // Step 4, the notebook: five taps of «5 ▶» to the state the lesson writes.
      await view({ step: 4 });
      expect(await hint(["A-on"], 2, 5)).toEqual(done(2));
      await tapOn("A-on", "A-on", "A-on", "A-on", "A-on");
      expect(JSON.stringify(await last())).toBe('{"hops":{"A":5},"chosen":null}');
      expect(await drawn("text.hop")).toBe(5);
      expect(await boxesOf(["A-9", "A-12-1", "A-1-2", "A-on"])).toEqual(stood);

      // Развилка: the hour kept shows no time, and the next option lets it go.
      await view({ step: 5 });
      expect(await hint(["T-short"], 8, 6)).toEqual(done(8));
      await view({ step: 5, option: 0 });
      expect(await drawn("circle.off-rim")).toBe(1);
      expect(await words("text.off-text")).toBe("doesn’t fit");
      await view({ step: 5, option: 1 });
      expect(await drawn("circle.off-rim, text.off-text")).toBe(0);
      expect(await drawn("text.hop")).toBe(7);
      await view({ step: 5, option: 2 });
      expect(await drawn("text.hop")).toBe(6);
      // Its second step on T turned back: the state is the option's, the hint the short hand.
      await view({ step: 6 });
      expect(await hint(["T-short"], 11, 7)).toEqual(done(11));
      expect(await drawn("text.hop")).toBe(6);

      // Шкатулка: the riddle's clocks again, those to choose hidden until the hops are made.
      await view({ step: 7 });
      expect(await has(toBake)).toEqual([false, false, false]);
      expect(await hint(["R-10"], 12, 8)).toEqual(done(12));
      await view({ step: 8 });
      expect(await has(toBake)).toEqual([true, true, true]);
      expect(await hint(["R-12-1"], 12, 9)).toEqual(done(12));

      const [riddle, key, fork] = [read("riddle"), read("key"), read("fork")];
      const walk = (step: number) => ({ by: "walkthrough", step });
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(cycle, riddle, cycle.start(riddle), choose("s"), at(0)),
          event: { by: "learner", move: choose("s") },
        },
        { version: 2, state: cycle.start(key), event: walk(1) },
        ...reports(
          cycle,
          key,
          cycle.start(key),
          2,
          [1, 2, 3, 4, 5].map(() => hop("A", 1)),
        ),
        { version: 8, state: cycle.start(fork), event: walk(5) },
        ...options.map((move, option) => ({
          version: 9 + option,
          state: played(cycle, fork, cycle.start(fork), move, at(8)),
          event: { ...walk(5), option },
        })),
        { version: 12, state: cycle.start(riddle), event: walk(7) },
      ]);
    },
  );

  test(
    "takes the child's turns on the tasks of Сам: past 12 back, past 12 on, from clock to clock, and none on a row",
    slow,
    async () => {
      const tasks = [
        ["clocks-kite-went-up", "A-back", -1],
        ["clocks-bike-ride-hour-on", "A-on", 1],
        ["clocks-woods-walk-how-long", "A-on", 1],
      ] as const;
      for (const [name, button, by] of tasks) {
        await open({ scene: vectorScene("cycle", name), mode: "child" });
        await tapOn(button, button);
        expect(await last(), name).toEqual({ hops: { A: 2 * by } });
        expect(await drawn("text.hop"), name).toBe(2);
      }
      await open({ scene: vectorScene("cycle", "clocks-pony-rides-row"), mode: "child" });
      expect(await drawn("rect.button")).toBe(0);
      expect(await drawn("text.asked")).toBe(1);
    },
  );
});
