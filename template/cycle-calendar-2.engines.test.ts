// Grade 2's lesson of dates on the panel of cycle, in the engines, as the platform's host plays it:
// its stages laid by view — the riddle's wheel, the key's one scene for its four steps, the picks
// of the second each a hop of whole weeks from today, the third on the peg after three of them, the
// fork's three options and its second step after four weeks, the riddle's wheel again for
// Шкатулка —, each hint of its data a call of highlight on its step's part; the key's peg hopped by
// «+1», «+7» and «+1» to the very JSON step 4 writes, its whole weeks folded in the strip and no
// day or gap moved; and the four tasks of Сам as tasks' scenes, the child's own hops taken. Every
// state is held to what the kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { cycle } from "../kinds/cycle/index.ts";
import type { Move, Scene, State } from "../kinds/cycle/kind.ts";
import { engines, parts, played } from "./harness.ts";
import {
  at,
  longest,
  reports,
  scenarios,
  sceneOf,
  slow,
  vectorScene,
} from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("cycle", "cycle-wheel-weeks-riddle"),
  key: vectorScene("cycle", "cycle-wheel-weeks-key"),
  fork: vectorScene("cycle", "cycle-wheel-weeks-fork"),
};
const read = (name: keyof typeof given): Scene => sceneOf(cycle, given[name]);

const hop = (by: number): Move => ({ hop: { by } });
const forked = (options: readonly Move[]) => options.map((move, option) => ({ option, move }));
// The whole weeks of the key's second step, and the fork's days.
const weeks = [hop(14), hop(21), hop(28)];
const counts = [hop(28), hop(30), hop(31)];

describe.each(engines())("grade 2's lesson of dates on cycle in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("cycle", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  const last = async () =>
    ((await states()).at(-1)?.params as { state?: State } | undefined)?.state;
  const boxesOf = async (ids: readonly string[]) => {
    const laid = await parts(tab());
    return ids.map((id) => laid.get(id));
  };

  test(
    "lays the stages by view, its hints as highlights, both forks' options and step 4 by taps to the lesson's state",
    longest,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [hop(1)], fork: forked(weeks) },
            { scene: "key", moves: [hop(22)] },
            { scene: "key", moves: [] },
            { scene: "fork", moves: [], fork: forked(counts) },
            { scene: "fork", moves: [hop(28)] },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cycle", version: 0 });

      // Загадка: the hint today's sheet; the learner guesses Friday by a tap.
      expect(await hint(["sheet-sun"], 0, 1)).toEqual(done(0));
      await tapOn("fri");
      expect(await drawn("rect.chosen")).toBe(1);

      // Ключ, step 1: yesterday's sheet. Step 2 from today: each pick folds its weeks, and no
      // number stands round the wheel, as the peg is back on Friday.
      await view({ step: 1 });
      expect(await hint(["sheet-thu"], 2, 2)).toEqual(done(2));
      const still = ["thu", "fri", "thu-fri", "tue", "sheet-thu", "on", "week"];
      const stood = await boxesOf(still);
      await view({ step: 2 });
      expect(await hint(["peg"], 3, 3)).toEqual(done(3));
      for (const [option, cells] of [2, 3, 4].entries()) {
        await view({ step: 2, option });
        expect(await drawn("rect.count.week")).toBe(cells);
        expect(await drawn("text.hop")).toBe(0);
      }
      // Step 3 on the peg after three weeks, where the child hops the gaps.
      await view({ step: 3 });
      expect(await last()).toEqual({ hops: 22 });
      expect(await hint(["peg"], 7, 4)).toEqual(done(7));

      // Step 4, the notebook: «+1», three «+7» and four «+1» to the state the lesson writes.
      await view({ step: 4 });
      expect(await hint(["on"], 8, 5)).toEqual(done(8));
      await tapOn("on", "week", "week", "week", "on", "on", "on", "on");
      expect(JSON.stringify(await last())).toBe('{"hops":26}');
      expect(await drawn("rect.count.week")).toBe(3);
      expect(await drawn("rect.count:not(.week)")).toBe(4);
      expect(await drawn("text.hop")).toBe(4);
      expect(await boxesOf(still)).toEqual(stood);

      // Развилка: each option from Tuesday; its second step after four weeks, on Tuesday again.
      await view({ step: 5 });
      expect(await hint(["peg"], 17, 6)).toEqual(done(17));
      for (const [option, left] of [0, 2, 3].entries()) {
        await view({ step: 5, option });
        expect(await drawn("rect.count.week")).toBe(4);
        expect(await drawn("text.hop")).toBe(left);
      }
      await view({ step: 6 });
      expect(await hint(["peg"], 21, 7)).toEqual(done(21));
      expect(await drawn("text.hop")).toBe(0);

      // Шкатулка: the riddle's wheel again, its guess gone, with no button.
      await view({ step: 7 });
      expect(await hint(["sheet-sun"], 22, 8)).toEqual(done(22));
      expect(await drawn("rect.chosen, rect.button")).toBe(0);

      const [riddle, key, fork] = [read("riddle"), read("key"), read("fork")];
      const walk = (step: number) => ({ by: "walkthrough", step });
      const from = (scene: Scene, move: Move) =>
        played(cycle, scene, cycle.start(scene), move, at(0));
      const today = from(key, hop(1));
      const options = (
        scene: Scene,
        state: State,
        moves: readonly Move[],
        step: number,
        v: number,
      ) =>
        moves.map((move, option) => ({
          version: v + option,
          state: played(cycle, scene, state, move, at(v - 1)),
          event: { ...walk(step), option },
        }));
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: from(riddle, { choose: "fri" }),
          event: { by: "learner", move: { choose: "fri" } },
        },
        { version: 2, state: cycle.start(key), event: walk(1) },
        { version: 3, state: today, event: walk(2) },
        ...options(key, today, weeks, 2, 4),
        { version: 7, state: from(key, hop(22)), event: walk(3) },
        { version: 8, state: cycle.start(key), event: walk(4) },
        ...reports(
          cycle,
          key,
          cycle.start(key),
          8,
          [1, 7, 7, 7, 1, 1, 1, 1].map((by) => hop(by)),
        ),
        { version: 17, state: cycle.start(fork), event: walk(5) },
        ...options(fork, cycle.start(fork), counts, 5, 18),
        { version: 21, state: from(fork, hop(28)), event: walk(6) },
        { version: 22, state: cycle.start(riddle), event: walk(7) },
      ]);
    },
  );

  test(
    "takes the child's hops on the tasks of Сам: on by weeks, back by days, on by months, and none on a page with no peg",
    slow,
    async () => {
      const tasks = [
        ["calendar-kite-show-tomorrow-sheet", ["back", "week"], 6],
        ["calendar-bike-ride-nine-days-before", ["back", "back"], -2],
        ["calendar-swim-badge-five-months", ["on", "on"], 2],
      ] as const;
      for (const [name, buttons, hops] of tasks) {
        await open({ scene: vectorScene("cycle", name), mode: "child" });
        await tapOn(...buttons);
        expect(await last(), name).toEqual({ hops });
      }
      await open({
        scene: vectorScene("cycle", "calendar-farm-visit-hidden-names"),
        mode: "child",
      });
      expect(await drawn("rect.button, circle.peg")).toBe(0);
    },
  );
});
