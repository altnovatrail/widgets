// Grade 3's lesson of dates across months on the panel of cycle, in the engines, as the platform's
// host plays it: its stages laid by view — the riddle's wheel, the key's one scene for its four
// steps, the date reached hidden on the first two with no part moved as it comes, the second and
// the fourth hopped by «+1» to the very JSON the lesson writes, the fork's three options past a
// month and its second step after the whole weeks, the riddle's wheel again for Шкатулка —, each
// hint of its data a call of highlight on its step's part; and the four tasks of Сам as tasks'
// scenes, the child's own hops taken at a phone's width. Every state is held to what the kind's
// rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { cycle } from "../kinds/cycle/index.ts";
import type { Move, Scene, State } from "../kinds/cycle/kind.ts";
import { engines, parts, played, quiet } from "./harness.ts";
import { at, longest, reports, scenarios, sceneOf, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("cycle", "cycle-far-riddle"),
  key: vectorScene("cycle", "cycle-far-key"),
  fork: vectorScene("cycle", "cycle-far-fork"),
};
const read = (name: keyof typeof given): Scene => sceneOf(cycle, given[name]);

const hop = (by: number): Move => ({ hop: { by } });
/** So many taps of «+1». */
const taps = (count: number): Move[] => Array.from({ length: count }, () => hop(1));
const date = ["date-fri"];
// The fork's options: the days that go by, the whole weeks taken for days, the whole weeks alone.
const counts = [hop(62), hop(8), hop(56)];

describe.each(engines())("grade 3's lesson of dates on cycle in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("cycle", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  const last = async () =>
    ((await states()).at(-1)?.params as { state?: State } | undefined)?.state;
  const boxesOf = async (ids: readonly string[]) => {
    const laid = await parts(tab());
    return ids.map((id) => laid.get(id));
  };

  test(
    "lays the stages by view, its hints as highlights, the fork's options and the key's hops by taps to the lesson's states",
    longest,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: date },
            { scene: "key", moves: [], hidden: date },
            { scene: "key", moves: [hop(3)] },
            { scene: "key", moves: [hop(3)] },
            {
              scene: "fork",
              moves: [],
              fork: counts.map((move, option) => ({ option, move })),
            },
            { scene: "fork", moves: [hop(56)] },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cycle", version: 0 });

      // Загадка: the hint June's sheet; the learner guesses Saturday by a tap.
      expect(await hint(["sheet-thu"], 0, 1)).toEqual(done(0));
      await tapOn("sat");
      expect(await drawn("rect.chosen")).toBe(1);

      // Ключ, steps 1 and 2 on the start, the date they lead to hidden: three «+1» to Friday.
      await view({ step: 1 });
      expect(await hint(["sheet-tue"], 2, 2)).toEqual(done(2));
      expect((await parts(tab())).has("date-fri")).toBe(false);
      const still = ["tue", "fri", "sun", "thu-fri", "sheet-tue", "back", "on"];
      const stood = await boxesOf(still);
      await view({ step: 2 });
      expect(await hint(["on"], 2, 3)).toEqual(done(2));
      await tapOn("on", "on", "on");
      expect(JSON.stringify(await last())).toBe('{"hops":3}');
      expect(await drawn("rect.count")).toBe(3);

      // Steps 3 and 4 open on the peg at Friday, the date by it, nothing moved for it.
      await view({ step: 3 });
      expect(await hint(date, 5, 4)).toEqual(done(5));
      expect((await parts(tab())).has("date-fri")).toBe(true);
      expect(await boxesOf(still)).toEqual(stood);
      await view({ step: 4 });
      expect(await hint(["on"], 5, 5)).toEqual(done(5));
      await tapOn("on", "on");
      expect(JSON.stringify(await last())).toBe('{"hops":5}');
      expect(await drawn("rect.count")).toBe(5);
      expect(await drawn("rect.count.week")).toBe(0);
      expect(await boxesOf(still)).toEqual(stood);

      // Развилка: each option from Friday, its whole weeks in one cell; its second step after them.
      await view({ step: 5 });
      expect(await hint(["sheet-fri"], 8, 6)).toEqual(done(8));
      for (const [option, left] of [6, 1, 0].entries()) {
        await view({ step: 5, option });
        expect(await drawn("rect.count.week")).toBe(1);
        expect(await drawn("text.hop")).toBe(left);
      }
      await view({ step: 6 });
      expect(await last()).toEqual({ hops: 56 });
      expect(await hint(["peg"], 11, 7)).toEqual(done(11));
      expect(await drawn("text.hop")).toBe(0);

      // Шкатулка: the riddle's wheel again, its guess gone, with no button.
      await view({ step: 7 });
      expect(await hint(["sheet-thu"], 12, 8)).toEqual(done(12));
      expect(await drawn("rect.chosen, rect.button")).toBe(0);

      const [riddle, key, fork] = [read("riddle"), read("key"), read("fork")];
      const from = (scene: Scene, move: Move) =>
        played(cycle, scene, cycle.start(scene), move, at(0));
      const walk = (step: number) => ({ by: "walkthrough", step });
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: from(riddle, { choose: "sat" }),
          event: { by: "learner", move: { choose: "sat" } },
        },
        { version: 2, state: cycle.start(key), event: walk(1) },
        ...reports(cycle, key, cycle.start(key), 2, taps(3)),
        ...reports(cycle, key, from(key, hop(3)), 5, taps(2)),
        { version: 8, state: cycle.start(fork), event: walk(5) },
        ...counts.map((move, option) => ({
          version: 9 + option,
          state: from(fork, move),
          event: { ...walk(5), option },
        })),
        { version: 12, state: cycle.start(riddle), event: walk(7) },
      ]);
    },
  );

  test("takes the child's hops on the tasks of Сам at a phone's width", longest, async () => {
    const tasks = [
      [
        "calendar-cycle-big-wheel-september-to-october",
        ["week", "week", "week", "week", "on", "on"],
      ],
      ["calendar-cycle-farm-cheese-hundred-days", [...Array<string>(14).fill("week"), "on", "on"]],
      ["calendar-cycle-snow-hut-built-in-december", ["back", "back", "back"]],
    ] as const;
    const byOf = { week: 7, on: 1, back: -1 };
    for (const [name, buttons] of tasks) {
      const scene = vectorScene("cycle", name);
      await open({ scene, mode: "child" });
      const wide = await frameWidth(tab(), "298px");
      await quiet(tab());
      await tapOn(...buttons);
      const read = sceneOf(cycle, scene);
      const moves = buttons.map((button) => hop(byOf[button as keyof typeof byOf]));
      expect(
        (await states()).map((m) => m.params),
        name,
      ).toEqual(reports(cycle, read, cycle.start(read), 0, moves));
      await frameWidth(tab(), wide);
    }
    await open({
      scene: vectorScene("cycle", "calendar-cycle-chess-day-last-monday"),
      mode: "child",
    });
    expect(await drawn("rect.button, circle.peg")).toBe(0);
  });
});
