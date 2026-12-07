// The handles and the lesson of the days of the week on the panel of cycle, in the engines, as the
// platform's host plays them: the lesson's stages laid by view — the riddle's wheel, the key with
// no buttons for its first three steps and with «−1», «+1», «+7» for the fourth, the fork's wheel
// from yesterday's sheet, the riddle again as Шкатулка —, each hint of its brief a call of
// highlight on its step's part; the solver's showings — the days of the way rung and numbered, the
// day of the answer —, each gone at the next reply or the next state; the key's days where they
// were once its buttons come; step 4 laid by taps to the very state the lesson writes both ways,
// «+7» and three «+1» or ten «+1»; the fork's options played by view; and the tasks of Сам as
// tasks' scenes, a wheel's and a month's page, their handles refused in child mode and played in
// grown-up mode, child mode brought back taking the showing away. Every state is held to what the
// kind's rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { cycle } from "../kinds/cycle/index.ts";
import type { Move, Scene, State } from "../kinds/cycle/kind.ts";
import { engines, parts, played } from "./harness.ts";
import { at, reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

// The key's scene with no hop: its first three steps, drawn with no buttons, which keep their
// room all the same.
const keyOf = (scene: unknown): unknown => {
  const given = structuredClone(scene) as { operations: Record<string, unknown> };
  delete given.operations.hop;
  return given;
};

// The lesson's scenes, as its brief lays them, and the tasks of Сам it names.
const given = {
  riddle: vectorScene("cycle", "cycle-wheel-riddle"),
  key: keyOf(vectorScene("cycle", "cycle-wheel-key")),
  notebook: vectorScene("cycle", "cycle-wheel-key"),
  fork: vectorScene("cycle", "cycle-wheel-fork"),
  play: vectorScene("cycle", "calendar-play-twelve-days"),
  fish: vectorScene("cycle", "calendar-fish-feed-one-row"),
};
const read = (name: keyof typeof given): Scene => sceneOf(cycle, given[name]);

const choose = (day: string): Move => ({ choose: day });
const hop = (by: number): Move => ({ hop: { by } });
// The fork's options: from Monday 2 days on, back 2 days from Monday, from today 2 days on.
const options: readonly Move[] = [hop(2), hop(-2), hop(3)];

const ring = "rect.mark.way";
const number = "text.way-hop";
const answer = "rect.mark.answer";

describe.each(engines())("the lesson of the days of the week on cycle in %s", (engine) => {
  const { tab, open, reply, states, view, mode, hint, drawn, tapOn, shows, moved } = scenarios(
    "cycle",
    engine,
    "keys",
  );
  const done = (version: number) => ({ outcome: "done", version });
  const walk = (step: number) => ({ by: "walkthrough", step });
  const last = async () =>
    ((await states()).at(-1)?.params as { state?: State } | undefined)?.state;
  const boxOf = async (id: string) => (await parts(tab())).get(id);

  test(
    "lays the stages by view, its hints as highlights, the solver's way and answer, step 4 by taps both ways to the lesson's state and the fork's options",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: {
            riddle: given.riddle,
            key: given.key,
            notebook: given.notebook,
            fork: given.fork,
          },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "notebook", moves: [] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cycle", version: 0 });

      // Загадка: the learner guesses Saturday by a tap.
      await tapOn("sat");
      expect(await drawn("rect.chosen")).toBe(1);

      // Ключ, steps 1 to 3: the hint of each — today's sheet, the gap from Saturday, the gap from
      // Sunday — and the tutor's showings: the way, seven days rung and ten hops numbered, then
      // Tuesday rung as the answer.
      await view({ step: 1 });
      expect(await hint(["sheet-sat"], 2, 1)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      expect(await drawn("rect.button")).toBe(0);
      expect(await shows(2, 2, [{ handle: "show_best_path" }], [ring, number])).toEqual([7, 10]);
      await view({ step: 2 });
      expect(await hint(["sat-sun"], 2, 3)).toEqual(done(2));
      expect(await drawn(`${ring}, ${number}`)).toBe(0);
      await view({ step: 3 });
      expect(await hint(["sun-mon"], 2, 4)).toEqual(done(2));
      expect(await shows(2, 5, [{ handle: "show_answer" }], [answer])).toEqual([1]);
      const days = await Promise.all(["sat", "sat-sun", "tue", "sheet-sat"].map(boxOf));

      // Ключ, step 4, the notebook: the buttons come and no day moves; the hint «+7»; «+7» and
      // three «+1» hop the peg to the lesson's state, each hop numbered and the strip counted; the
      // step again, and ten «+1» reach the same state.
      await view({ step: 4 });
      expect(await drawn(answer)).toBe(0);
      expect(await drawn("rect.button")).toBe(3);
      expect(await Promise.all(["sat", "sat-sun", "tue", "sheet-sat"].map(boxOf))).toEqual(days);
      expect(await hint(["week"], 3, 6)).toEqual(done(3));
      await tapOn("week", "on", "on", "on");
      expect(await last()).toEqual({ hops: 10, chosen: null });
      expect(await drawn("text.hop")).toBe(10);
      await view({ step: 4 });
      await tapOn(...Array.from({ length: 10 }, () => "on"));
      expect(await last()).toEqual({ hops: 10, chosen: null });
      expect(await drawn("text.hop")).toBe(10);
      // The way along the peg's hops writes no number again; the answer rings Tuesday.
      expect(
        await shows(
          18,
          7,
          [{ handle: "show_best_path" }, { handle: "show_answer" }],
          [ring, number, answer],
        ),
      ).toEqual([7, 0, 1]);

      // Развилка: the hint yesterday's sheet; the way from today, two days numbered; the options
      // by view, each hop numbered from today, the way gone with the first.
      await view({ step: 5 });
      expect(await hint(["sheet-mon"], 19, 8)).toEqual(done(19));
      expect(await shows(19, 9, [{ handle: "show_best_path" }], [number])).toEqual([2]);
      for (const option of [0, 1, 2]) await view({ step: 5, option });
      expect(await drawn(number)).toBe(0);
      expect(await drawn("text.hop")).toBe(2);

      // Шкатулка: the riddle again, the hint today's sheet; the way and the answer together, gone
      // at the learner's tap on Saturday.
      await view({ step: 6 });
      expect(await hint(["sheet-fri"], 23, 10)).toEqual(done(23));
      expect(
        await shows(
          23,
          11,
          [{ handle: "show_best_path" }, { handle: "show_answer" }],
          [ring, number, answer],
        ),
      ).toEqual([7, 8, 1]);
      await tapOn("sat");
      expect(await drawn(`${ring}, ${number}, ${answer}`)).toBe(0);

      const [riddle, key, notebook, fork] = [
        read("riddle"),
        read("key"),
        read("notebook"),
        read("fork"),
      ];
      const forked = options.map((move) => played(cycle, fork, cycle.start(fork), move, at(19)));
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(cycle, riddle, cycle.start(riddle), choose("sat"), at(0)),
          event: { by: "learner", move: choose("sat") },
        },
        { version: 2, state: cycle.start(key), event: walk(1) },
        { version: 3, state: cycle.start(notebook), event: walk(4) },
        ...reports(cycle, notebook, cycle.start(notebook), 3, [hop(7), hop(1), hop(1), hop(1)]),
        { version: 8, state: cycle.start(notebook), event: walk(4) },
        ...reports(
          cycle,
          notebook,
          cycle.start(notebook),
          8,
          Array.from({ length: 10 }, () => hop(1)),
        ),
        { version: 19, state: cycle.start(fork), event: walk(5) },
        ...forked.map((state, option) => ({
          version: 20 + option,
          state,
          event: { ...walk(5), option },
        })),
        { version: 23, state: cycle.start(riddle), event: walk(6) },
        {
          version: 24,
          state: played(cycle, riddle, cycle.start(riddle), choose("sat"), at(23)),
          event: { by: "learner", move: choose("sat") },
        },
      ]);
    },
  );

  test.each([
    // The school play: the answer Tuesday rung; a week hopped writes 1 to 7, so the way writes
    // 8 to 12 alone.
    { task: "play", tap: "week", answers: 1, numbers: 5, by: 2 },
    // The fish's page: the answer, the 18th under a blot, and its heading rung; a week down writes
    // 1 to 7 on the dates, so the way writes none.
    { task: "fish", tap: "week", answers: 2, numbers: 0, by: -1 },
  ] as const)(
    "refuses the moves and the showings in child mode on the task of Сам, $task, lays them once grown-up mode opens, and takes the showing away when child mode comes back",
    slow,
    async ({ task, tap, answers, numbers, by }) => {
      await open({ scene: given[task], mode: "child" });
      expect(await hint(["week"], 0, 1)).toEqual(done(0));
      for (const [i, call] of [
        { handle: "show_answer" },
        { handle: "show_best_path" },
        { handle: "hop", arguments: { by: 7 } },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      expect(await drawn(`${answer}, ${number}`)).toBe(0);
      // The learner hops a week on, which no answer checks.
      await tapOn(tap);

      await mode("grown_up");
      expect(
        await shows(
          1,
          5,
          [{ handle: "show_answer" }, { handle: "show_best_path" }],
          [answer, number],
        ),
      ).toEqual([answers, numbers]);
      await mode("child");
      expect(await drawn(`${answer}, ${number}, ${ring}`)).toBe(0);
      await mode("grown_up");
      await moved(1, 6, "hop", { by });
      const scene = read(task);
      const first = played(cycle, scene, cycle.start(scene), hop(7), at(0));
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: first, event: { by: "learner", move: hop(7) } },
        ...reports(cycle, scene, first, 1, [hop(by)], "tutor"),
      ]);
    },
  );
});
