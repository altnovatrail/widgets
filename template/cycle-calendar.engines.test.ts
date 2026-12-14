// The handles and the lesson of the days of the week on the panel of cycle, in the engines, as the
// platform's host plays them: the lesson's stages laid by view — the riddle's wheel, the key's one
// scene for its four steps with «−1», «+1» and «+7» from the first and no day to choose, the fork's
// wheel from yesterday's sheet and its second step on the peg hopped to Thursday, the riddle again
// for Шкатулка's two steps —, each hint of its brief a call of highlight on its step's part; the
// solver's showings — the days of the way rung and numbered, the day of the answer —, each gone at
// the next reply or the next state; the key's days where they stood while step 4 is laid by taps
// to the very state the lesson writes both ways, «+7» and three «+1» or ten «+1», a tap on a day
// there changing nothing; the fork's options played by view; and the tasks of Сам as tasks'
// scenes, a wheel's and a month's page, their handles refused in child mode and played in grown-up
// mode, child mode brought back taking the showing away. Every state is held to what the kind's
// rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { cycle } from "../kinds/cycle/index.ts";
import type { Move, Scene, State } from "../kinds/cycle/kind.ts";
import { engines, parts, played } from "./harness.ts";
import { at, reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them, and the tasks of Сам it names.
const given = {
  riddle: vectorScene("cycle", "cycle-wheel-riddle"),
  key: vectorScene("cycle", "cycle-wheel-key"),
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
          scenes: { riddle: given.riddle, key: given.key, fork: given.fork },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "fork", moves: [hop(3)] },
            { scene: "riddle", moves: [] },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cycle", version: 0 });

      // Загадка: the hint today's sheet; the learner guesses Saturday by a tap.
      expect(await hint(["sheet-fri"], 0, 1)).toEqual(done(0));
      await tapOn("sat");
      expect(await drawn("rect.chosen")).toBe(1);

      // Ключ, one scene for its four steps, the buttons there from step 1: the hint of each step
      // — today's sheet, the gap from Saturday, the same gap again — and the tutor's showings: the
      // way, seven days rung and ten hops numbered, then Tuesday rung as the answer.
      await view({ step: 1 });
      expect(await drawn("rect.button")).toBe(3);
      expect(await drawn(".day.choosable")).toBe(0);
      expect(await hint(["sheet-sat"], 2, 2)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      expect(await shows(2, 3, [{ handle: "show_best_path" }], [ring, number])).toEqual([7, 10]);
      const stood = await Promise.all(["sat", "sat-sun", "tue", "sheet-sat"].map(boxOf));
      await view({ step: 2 });
      expect(await hint(["sat-sun"], 2, 4)).toEqual(done(2));
      expect(await drawn(`${ring}, ${number}`)).toBe(0);
      await view({ step: 3 });
      expect(await hint(["sat-sun"], 2, 5)).toEqual(done(2));
      expect(await shows(2, 6, [{ handle: "show_answer" }], [answer])).toEqual([1]);

      // Ключ, step 4, the notebook: the hint «+7»; «+7» and three «+1» hop the peg to the lesson's
      // state, each hop numbered and the strip counted, and no day, gap or sheet moves; a tap on
      // Tuesday chooses nothing; the step again, and ten «+1» reach the same state.
      await view({ step: 4 });
      expect(await drawn(answer)).toBe(0);
      expect(await hint(["week"], 2, 7)).toEqual(done(2));
      await tapOn("week", "on", "on", "on");
      expect(await last()).toEqual({ hops: 10 });
      expect(await drawn("text.hop")).toBe(10);
      expect(await Promise.all(["sat", "sat-sun", "tue", "sheet-sat"].map(boxOf))).toEqual(stood);
      await tapOn("tue");
      expect(await drawn("rect.chosen")).toBe(0);
      await view({ step: 4 });
      await tapOn(...Array.from({ length: 10 }, () => "on"));
      expect(await last()).toEqual({ hops: 10 });
      expect(await drawn("text.hop")).toBe(10);
      // The way along the peg's hops writes no number again; the answer rings Tuesday.
      expect(
        await shows(
          17,
          8,
          [{ handle: "show_best_path" }, { handle: "show_answer" }],
          [ring, number, answer],
        ),
      ).toEqual([7, 0, 1]);

      // Развилка: the hint yesterday's sheet; the way from today, two days numbered; the options
      // by view, each hop numbered from today, the way gone with the first; its second step on the
      // peg hopped to Thursday, the state the right option left, the hint the peg.
      await view({ step: 5 });
      expect(await hint(["sheet-mon"], 18, 9)).toEqual(done(18));
      expect(await shows(18, 10, [{ handle: "show_best_path" }], [number])).toEqual([2]);
      for (const option of [0, 1, 2]) await view({ step: 5, option });
      expect(await drawn(number)).toBe(0);
      expect(await drawn("text.hop")).toBe(2);
      await view({ step: 6 });
      expect(await hint(["peg"], 21, 11)).toEqual(done(21));
      expect(await drawn("circle.mark.highlight")).toBe(1);
      expect(await drawn("text.hop")).toBe(2);

      // Шкатулка: the riddle again, the hint the gap after Friday, then today's sheet; the way and
      // the answer together, gone at the learner's tap on Saturday.
      await view({ step: 7 });
      expect(await hint(["fri-sat"], 22, 12)).toEqual(done(22));
      await view({ step: 8 });
      expect(await hint(["sheet-fri"], 22, 13)).toEqual(done(22));
      expect(
        await shows(
          22,
          14,
          [{ handle: "show_best_path" }, { handle: "show_answer" }],
          [ring, number, answer],
        ),
      ).toEqual([7, 8, 1]);
      await tapOn("sat");
      expect(await drawn(`${ring}, ${number}, ${answer}`)).toBe(0);

      const [riddle, key, fork] = [read("riddle"), read("key"), read("fork")];
      const forked = options.map((move) => played(cycle, fork, cycle.start(fork), move, at(18)));
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(cycle, riddle, cycle.start(riddle), choose("sat"), at(0)),
          event: { by: "learner", move: choose("sat") },
        },
        { version: 2, state: cycle.start(key), event: walk(1) },
        ...reports(cycle, key, cycle.start(key), 2, [hop(7), hop(1), hop(1), hop(1)]),
        { version: 7, state: cycle.start(key), event: walk(4) },
        ...reports(
          cycle,
          key,
          cycle.start(key),
          7,
          Array.from({ length: 10 }, () => hop(1)),
        ),
        { version: 18, state: cycle.start(fork), event: walk(5) },
        ...forked.map((state, option) => ({
          version: 19 + option,
          state,
          event: { ...walk(5), option },
        })),
        { version: 22, state: cycle.start(riddle), event: walk(7) },
        {
          version: 23,
          state: played(cycle, riddle, cycle.start(riddle), choose("sat"), at(22)),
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
