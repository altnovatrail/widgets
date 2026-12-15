// The handles and the lesson of clock times on the panel of cycle, in the engines, as the
// platform's host plays them: the lesson's stages laid by view — the riddle's three clocks, the
// key's one scene for its four steps, A's buttons drawn from the first, the fork's clock T and its
// second step on T turned back, the riddle again for Шкатулка's two steps —, each hint of its data
// a call of highlight on its step's part; the solver's showings — the way rung hour by hour and the
// answer —, each gone at the next reply or the next state; the key's hours where they stood while
// four taps turn A to the very state step 4 writes, the hops numbered; the fork's options played
// by view; and the task of Сам as a task's scene, its handles refused in child mode and played in
// grown-up mode, child mode brought back taking the showing away. Every state is held to what the
// kind's rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { cycle } from "../kinds/cycle/index.ts";
import type { Move, Scene, State } from "../kinds/cycle/kind.ts";
import { engines, parts, played } from "./harness.ts";
import { at, reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them, and the task of Сам it names.
const given = {
  riddle: vectorScene("cycle", "cycle-lesson-riddle"),
  key: vectorScene("cycle", "cycle-lesson-key"),
  fork: vectorScene("cycle", "cycle-lesson-fork"),
  own: vectorScene("cycle", "clocks-seeds-water-later"),
};
const read = (name: keyof typeof given): Scene => sceneOf(cycle, given[name]);

const choose = (clock: string): Move => ({ choose: clock });
const hop = (clock: string, by: number): Move => ({ hop: { clock, by } });
// The fork's options: on 3 hours, back to 12 and stop, back 3 hours.
const options: readonly Move[] = [hop("T", 3), hop("T", -2), hop("T", -3)];

const ring = "rect.mark.way";
const number = "text.way-hop";
const answer = "circle.mark.answer";
const hands = ".answer-hand";

describe.each(engines())("the lesson of clock times on cycle in %s", (engine) => {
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
    "lays the stages by view, its hints as highlights, the solver's way and answer, step 4 by taps to the lesson's state and the fork's options",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "fork", moves: [hop("T", -3)] },
            { scene: "riddle", moves: [] },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cycle", version: 0 });

      // Загадка: the hint R's short hand; the learner guesses q by a tap.
      expect(await hint(["R-short"], 0, 1)).toEqual(done(0));
      await tapOn("q");
      expect(await drawn("circle.chosen")).toBe(1);

      // Ключ, one scene for its four steps, A's buttons there from step 1: the hint of each step
      // — the short hand, 9, the gap 12-1 — and the tutor's showings: A's way, four hours rung and
      // numbered, then y ringed and the answer's hands on A, which turns.
      await view({ step: 1 });
      expect(await drawn("rect.button")).toBe(2);
      expect(await hint(["A-short"], 2, 2)).toEqual(done(2));
      expect(await drawn("path.mark.highlight")).toBe(1);
      expect(await shows(2, 3, [{ handle: "show_best_path" }], [ring, number])).toEqual([4, 4]);
      const stood = await Promise.all(["A-9", "A-12-1", "y"].map(boxOf));
      await view({ step: 2 });
      expect(await hint(["A-9"], 2, 4)).toEqual(done(2));
      expect(await drawn(`${ring}, ${number}`)).toBe(0);
      await view({ step: 3 });
      expect(await hint(["A-12-1"], 2, 5)).toEqual(done(2));
      expect(await shows(2, 6, [{ handle: "show_answer" }], [answer, hands])).toEqual([1, 2]);

      // Ключ, step 4, the notebook: the hint «1 ▶»; four taps turn A to the lesson's state, each
      // hop numbered, and no hour, gap or clock moves; the answer's hands lie over A at 1:30.
      await view({ step: 4 });
      expect(await drawn(`${answer}, ${hands}`)).toBe(0);
      expect(await hint(["A-on"], 2, 7)).toEqual(done(2));
      await tapOn("A-on", "A-on", "A-on", "A-on");
      expect(await last()).toEqual({ hops: { A: 4 }, chosen: null });
      expect(await drawn("text.hop")).toBe(4);
      expect(await Promise.all(["A-9", "A-12-1", "y"].map(boxOf))).toEqual(stood);
      expect(await shows(6, 8, [{ handle: "show_answer" }], [hands, answer])).toEqual([2, 1]);

      // Развилка: the hint the short hand; the way back from 2, three hours rung; the options by
      // view, each hop numbered on its way, the way gone with the first; its second step on T
      // turned back three hours, the hint the short hand again.
      await view({ step: 5 });
      expect(await drawn(hands)).toBe(0);
      expect(await hint(["T-short"], 7, 9)).toEqual(done(7));
      expect(await shows(7, 10, [{ handle: "show_best_path" }], [number])).toEqual([3]);
      for (const option of [0, 1, 2]) await view({ step: 5, option });
      expect(await drawn(number)).toBe(0);
      expect(await drawn("text.hop")).toBe(3);
      await view({ step: 6 });
      expect(await hint(["T-short"], 10, 11)).toEqual(done(10));
      expect(await drawn("text.hop")).toBe(3);

      // Шкатулка: the riddle again, the hint 10, then the gap 12-1; the way and the answer
      // together, gone at the learner's tap on p.
      await view({ step: 7 });
      expect(await hint(["R-10"], 11, 12)).toEqual(done(11));
      await view({ step: 8 });
      expect(await hint(["R-12-1"], 11, 13)).toEqual(done(11));
      expect(
        await shows(
          11,
          14,
          [{ handle: "show_best_path" }, { handle: "show_answer" }],
          [ring, number, answer],
        ),
      ).toEqual([3, 3, 1]);
      await tapOn("p");
      expect(await drawn(`${ring}, ${number}, ${answer}`)).toBe(0);

      const [riddle, key, fork] = [read("riddle"), read("key"), read("fork")];
      const forked = options.map((move) => played(cycle, fork, cycle.start(fork), move, at(7)));
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(cycle, riddle, cycle.start(riddle), choose("q"), at(0)),
          event: { by: "learner", move: choose("q") },
        },
        { version: 2, state: cycle.start(key), event: walk(1) },
        ...reports(
          cycle,
          key,
          cycle.start(key),
          2,
          [1, 2, 3, 4].map(() => hop("A", 1)),
        ),
        { version: 7, state: cycle.start(fork), event: walk(5) },
        ...forked.map((state, option) => ({
          version: 8 + option,
          state,
          event: { ...walk(5), option },
        })),
        { version: 11, state: cycle.start(riddle), event: walk(7) },
        {
          version: 12,
          state: played(cycle, riddle, cycle.start(riddle), choose("p"), at(11)),
          event: { by: "learner", move: choose("p") },
        },
      ]);
    },
  );

  test(
    "refuses the moves and the showings in child mode on the task of Сам, lays them once grown-up mode opens, and takes the showing away when child mode comes back",
    slow,
    async () => {
      await open({ scene: given.own, mode: "child" });
      expect(await hint(["A-short"], 0, 1)).toEqual(done(0));
      for (const [i, call] of [
        { handle: "show_answer" },
        { handle: "show_best_path" },
        { handle: "hop", arguments: { clock: "A", by: 2 } },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      expect(await drawn(`${hands}, ${number}`)).toBe(0);
      // The learner hops the hand an hour on, which no answer checks.
      await tapOn("A-on");

      await mode("grown_up");
      // The answer: half past 12 laid over the clock, the way two hours rung.
      expect(
        await shows(1, 7, [{ handle: "show_answer" }, { handle: "show_best_path" }], [hands, ring]),
      ).toEqual([2, 2]);
      await mode("child");
      expect(await drawn(`${hands}, ${ring}`)).toBe(0);
      await mode("grown_up");
      await moved(1, 8, "hop", { clock: "A", by: 1 });
      const own = read("own");
      const first = played(cycle, own, cycle.start(own), hop("A", 1), at(0));
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: first, event: { by: "learner", move: hop("A", 1) } },
        ...reports(cycle, own, first, 1, [hop("A", 1)], "tutor"),
      ]);
    },
  );
});
