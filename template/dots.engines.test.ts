// The handles and the lesson of counting figures on the panel of dots, in the engines, as the
// platform's host plays them: the lesson's stages laid by view — the riddle's flag, the key's
// triangle for its four steps, the fork's bands on pegs, the flag again as Шкатулка —, each hint of
// its data a call of highlight on its step's part; the solver's showings — the small figures, the
// figures of two pieces, the answer with its count framed, the bands that are squares ringed —,
// each gone at the next reply or the next state; step 4 of the key kept by taps to the very state
// the lesson writes, and a copy let go and kept again by the tutor's handles; the fork's options
// played by view and a check of the tutor's; and the task of Сам as a task's scene, its handles
// refused in child mode and played in grown-up mode, child mode brought back taking the showing
// away. Every state is held to what the kind's rules give in Node, and every message the widget
// sends to the protocol.
import { describe, expect, test } from "vitest";
import { dots } from "../kinds/dots/index.ts";
import type { Move, Scene, State } from "../kinds/dots/kind.ts";
import { engines, played } from "./harness.ts";
import {
  at,
  reports,
  scenarios,
  sceneOf,
  slow,
  statesOf,
  vectorScene,
} from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them, and the task of Сам it names.
const given = {
  riddle: vectorScene("dots", "dots-lesson-riddle"),
  key: vectorScene("dots", "dots-lesson-key-copies"),
  fork: vectorScene("dots", "dots-lesson-fork"),
  own: vectorScene("dots", "figure-counting-house-wall-line"),
};
const read = (name: keyof typeof given): Scene => sceneOf(dots, given[name]);

const pick = (piece: number): Move => ({ pick: piece });
const keep: Move = { keep: {} };
const check = (...bands: string[]): Move => ({ check: bands });
const choose = (number: number): Move => ({ choose: number });
/** The taps that keep a copy: each of its pieces, then the empty copy. */
const kept = (pieces: readonly number[]): Move[] => [...pieces.map(pick), keep];
// The fork's options: "only A" and "A and C" check both, "A, B and C" checks B.
const options: readonly Move[] = [check("a", "c"), check("a", "c"), check("b")];

// The state step 4 of the key expects, as the lesson writes it.
const SIX = [[1], [1, 2], [1, 2, 3], [2], [2, 3], [3]];
const shown = "rect.copy.shown";
const answer = "rect.mark.answer";

describe.each(engines())("the lesson of counting figures on dots in %s", (engine) => {
  const { open, reply, states, view, mode, hint, drawn, tapOn, shows, moved } = scenarios(
    "dots",
    engine,
    "keys",
  );
  const done = (version: number) => ({ outcome: "done", version });
  const walk = (step: number) => ({ by: "walkthrough", step });
  const last = async () =>
    ((await states()).at(-1)?.params as { state?: State } | undefined)?.state;

  test(
    "lays the stages by view, its hints as highlights, the figures and the answer shown, step 4 kept by taps to the lesson's state, the fork's options and the tutor's moves",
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
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "dots", version: 0 });

      // Загадка: the learner guesses 6 by a tap on Pip's box.
      await tapOn("box-6");
      expect(await drawn("rect.mark.chosen")).toBe(1);

      // Ключ, steps 1 to 3: the hint of each — piece 1, the line T–P, the three pieces together —
      // and the tutor's showing of the step: the small figures, the figures of two pieces, the
      // answer with 6 framed; each reply takes the last one's showing away.
      await view({ step: 1 });
      expect(await hint(["piece-1"], 2, 1)).toEqual(done(2));
      expect(await drawn("path.mark.highlight")).toBe(1);
      expect(
        await shows(2, 2, [{ handle: "show_figures", arguments: { size: 1 } }], [shown]),
      ).toEqual([3]);
      await view({ step: 2 });
      expect(await hint(["seg:T-P"], 2, 3)).toEqual(done(2));
      expect(await drawn(shown)).toBe(0);
      expect(
        await shows(2, 4, [{ handle: "show_figures", arguments: { size: 2 } }], [shown]),
      ).toEqual([2]);
      await view({ step: 3 });
      expect(await hint(["piece-1", "piece-2", "piece-3"], 2, 5)).toEqual(done(2));
      expect(await drawn("path.mark.highlight")).toBe(3);
      expect(await shows(2, 6, [{ handle: "show_answer" }], [shown, answer])).toEqual([6, 1]);

      // Ключ, step 4: the hint the empty copy; the learner keeps each triangle on a copy of its
      // own, out of order, and the line reads the count in order: the very state the lesson writes.
      await view({ step: 4 });
      expect(await hint(["copy-new"], 2, 7)).toEqual(done(2));
      expect(await drawn(`${shown}, ${answer}`)).toBe(0);
      const taps = [[2], [1, 2, 3], [3], [1], [2, 3], [1, 2]].flatMap(kept);
      for (const move of taps) {
        await tapOn("keep" in move ? "copy-new" : `piece-${(move as { pick: number }).pick}`);
      }
      expect(await last()).toEqual({ picked: [], kept: SIX, chosen: null });
      expect(await drawn("rect.copy:not(.empty)")).toBe(6);
      // The tutor lets the copy of 2 and 3 go and keeps it again, by its handles.
      const tutor = [{ drop: [2, 3] }, pick(2), pick(3), keep] as Move[];
      await moved(18, 8, "drop", { copy: [2, 3] });
      expect(await drawn("rect.copy:not(.empty)")).toBe(5);
      await moved(19, 9, "pick", { piece: 2 });
      await moved(20, 10, "pick", { piece: 3 });
      await moved(21, 11, "keep", {});
      expect(await last()).toEqual({ picked: [], kept: SIX, chosen: null });

      // Развилка: the hint band C; the options by view, A and C laid square, then B ringed; the
      // tutor shows the bands that are squares and checks A and C itself.
      await view({ step: 5 });
      expect(await hint(["band-c"], 23, 12)).toEqual(done(23));
      await view({ step: 5, option: 0 });
      expect(await drawn(".square-corner")).toBe(8);
      await view({ step: 5, option: 2 });
      expect(await drawn(".breaks")).toBe(1);
      expect(await shows(25, 13, [{ handle: "show_answer" }], ["path.mark.answer"])).toEqual([2]);
      await moved(25, 14, "check", { bands: ["a", "c"] });
      expect(await drawn(".breaks")).toBe(0);

      // Шкатулка: the flag again, the hint piece 1; the answer's eight copies on two lines and 8
      // framed, gone at the learner's tap on 8.
      await view({ step: 6 });
      expect(await hint(["piece-1"], 27, 15)).toEqual(done(27));
      expect(await shows(27, 16, [{ handle: "show_answer" }], [shown, answer])).toEqual([8, 1]);
      await tapOn("box-8");
      expect(await drawn(`${shown}, ${answer}`)).toBe(0);

      const [flag, key, pegs] = [read("riddle"), read("key"), read("fork")];
      const learnt = reports(dots, key, dots.start(key), 2, taps);
      const byTutor = reports(dots, key, learnt.at(-1)?.state as State, 18, tutor, "tutor");
      const forked = options.map((move) => played(dots, pegs, dots.start(pegs), move, at(23)));
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(dots, flag, dots.start(flag), choose(6), at(0)),
          event: { by: "learner", move: choose(6) },
        },
        { version: 2, state: dots.start(key), event: walk(1) },
        ...learnt,
        ...byTutor,
        { version: 23, state: dots.start(pegs), event: walk(5) },
        { version: 24, state: forked[0], event: { ...walk(5), option: 0 } },
        { version: 25, state: forked[2], event: { ...walk(5), option: 2 } },
        {
          version: 26,
          state: played(dots, pegs, forked[2] as State, check("a", "c"), at(25)),
          event: { by: "tutor", move: check("a", "c") },
        },
        { version: 27, state: dots.start(flag), event: walk(6) },
        {
          version: 28,
          state: played(dots, flag, dots.start(flag), choose(8), at(27)),
          event: { by: "learner", move: choose(8) },
        },
      ]);
    },
  );

  test(
    "refuses the moves and the showings in child mode on the task of Сам, lays them once grown-up mode opens, and takes the showing away when child mode comes back",
    slow,
    async () => {
      await open({ scene: given.own, mode: "child" });
      expect(await hint(["piece-1"], 0, 1)).toEqual(done(0));
      expect(await drawn("path.mark.highlight")).toBe(1);
      for (const [i, call] of [
        { handle: "show_answer" },
        { handle: "show_figures", arguments: { size: 1 } },
        { handle: "pick", arguments: { piece: 3 } },
        { handle: "choose", arguments: { thing: 3 } },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      expect(await drawn(`${shown}, ${answer}`)).toBe(0);
      // The learner shades the triangle the line cuts off the wall.
      await tapOn("piece-3");

      await mode("grown_up");
      // The answer: three triangles, 3 framed.
      expect(await shows(1, 6, [{ handle: "show_answer" }], [shown, answer])).toEqual([3, 1]);
      await mode("child");
      expect(await drawn(`${shown}, ${answer}`)).toBe(0);
      await mode("grown_up");
      await moved(1, 7, "pick", { piece: 3 });
      await moved(2, 8, "choose", { thing: 3 });
      const moves = [pick(3), pick(3), choose(3)];
      expect((await states()).map((m) => m.params)).toEqual(
        statesOf(dots, read("own"), moves).map((state, i) => ({
          version: 1 + i,
          state,
          event: { by: i < 1 ? "learner" : "tutor", move: moves[i] },
        })),
      );
    },
  );
});
