// The handles and the lesson of counting figures on the panel of dots, in the engines, as the
// platform's host plays them: the lesson's stages laid by view — the riddle's flag, the key's
// triangle for its four steps, each view laying again the copies the steps before it kept, the
// fork's bands on pegs and its step of the band that is no square, the flag with its copies as
// Шкатулка —, each hint of the brief a call of highlight on its step's part; the key's steps 1, 2
// and 4 and Шкатулка's halves kept by taps to the very states the lesson writes, with no choice in
// them, a tap on the row of options changing none; the solver's showings — the small figures, the figures
// of two pieces, the answer with its count framed, the bands that are squares ringed —, each gone
// at the next reply or the next state; a copy let go and kept again by the tutor's handles; the
// fork's options played by view and a check of the tutor's; and the task of Сам as a task's scene,
// its handles refused in child mode and played in grown-up mode, child mode brought back taking the
// showing away. Every state is held to what the kind's rules give in Node, and every message the
// widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { dots } from "../kinds/dots/index.ts";
import type { Move, Scene, State } from "../kinds/dots/kind.ts";
import { engines, played } from "./harness.ts";
import {
  at,
  longest,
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
  box: vectorScene("dots", "dots-lesson-flag-copies"),
  own: vectorScene("dots", "figure-counting-house-wall-line"),
};
const read = (name: keyof typeof given): Scene => sceneOf(dots, given[name]);

const pick = (piece: number): Move => ({ pick: piece });
const keep: Move = { keep: {} };
const check = (...bands: string[]): Move => ({ check: bands });
const choose = (number: number): Move => ({ choose: number });
/** The taps that keep copies: each of a copy's pieces, then the empty copy, a copy after another. */
const kept = (...copies: readonly (readonly number[])[]): Move[] =>
  copies.flatMap((pieces) => [...pieces.map(pick), keep]);
// The fork's options: "only the red one" and "the red and the green" check both, "the red, the
// blue and the green" checks the blue.
const options: readonly Move[] = [check("a", "c"), check("a", "c"), check("b")];

// What the key's steps keep, each on the copies of the steps before it, and Шкатулка's halves.
const SMALL = kept([1], [2], [3]);
const PAIRS = kept([1, 2], [2, 3]);
const WHOLE = kept([1, 2, 3]);
// The halves kept out of order, each shaded in either order: the state keeps them in one order.
const HALVES = kept([4, 3], [1, 2], [4, 2], [3, 1]);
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
  /** The learner's taps that play the moves of copies: a piece, or the empty copy. */
  const tapped = async (moves: readonly Move[]) => {
    for (const move of moves) {
      await tapOn("keep" in move ? "copy-new" : `piece-${(move as { pick: number }).pick}`);
    }
  };

  test(
    "lays the stages by view, each laying the copies kept before it, its hints as highlights, the figures and the answer shown, the key's steps and Шкатулка's halves kept by taps to the lesson's states, the fork's options and the tutor's moves",
    longest,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle: given.riddle, key: given.key, fork: given.fork, box: given.box },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: SMALL },
            { scene: "key", moves: [...SMALL, ...PAIRS] },
            { scene: "key", moves: [...SMALL, ...PAIRS] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "fork", moves: [check("a", "c")] },
            { scene: "box", moves: [] },
            { scene: "box", moves: HALVES },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "dots", version: 0 });

      // Загадка: the hint the top piece; the learner guesses 6 by a tap on the row of options.
      expect(await hint(["piece-2"], 0, 1)).toEqual(done(0));
      await tapOn("box-6");
      expect(await drawn("rect.mark.chosen")).toBe(1);

      // Ключ, step 1: the hint piece 1, the tutor's small figures; the learner keeps each small
      // piece on a copy of its own, and the state is step 1's, with no choice in it.
      await view({ step: 1 });
      expect(await hint(["piece-1"], 2, 2)).toEqual(done(2));
      expect(await drawn("path.mark.highlight")).toBe(1);
      expect(
        await shows(2, 3, [{ handle: "show_figures", arguments: { size: 1 } }], [shown]),
      ).toEqual([3]);
      await tapped(SMALL);
      expect(await last()).toEqual({ picked: [], kept: [[1], [2], [3]] });
      expect(await drawn(shown)).toBe(0);

      // Step 2: its view lays the three small copies again, the state shown, so no version; the
      // hint the line T–P, the figures of two pieces shown; the learner keeps both pairs.
      await view({ step: 2 });
      expect(await hint(["seg:T-P"], 8, 4)).toEqual(done(8));
      expect(
        await shows(8, 5, [{ handle: "show_figures", arguments: { size: 2 } }], [shown]),
      ).toEqual([2]);
      await tapped(PAIRS);
      expect(await last()).toEqual({ picked: [], kept: [[1], [1, 2], [2], [2, 3], [3]] });

      // Step 3, a single choice the program's marks take: the hint the three pieces; a tap on
      // The 6 among the options plays nothing, the scene choosing nothing; the tutor shows the answer.
      await view({ step: 3 });
      expect(await hint(["piece-1", "piece-2", "piece-3"], 14, 6)).toEqual(done(14));
      expect(await drawn("path.mark.highlight")).toBe(3);
      const before = (await states()).length;
      await tapOn("box-6");
      expect(await states()).toHaveLength(before);
      expect(await drawn("rect.mark.chosen")).toBe(0);
      expect(await shows(14, 7, [{ handle: "show_answer" }], [shown, answer])).toEqual([6, 1]);

      // Step 4: the hint the empty copy, the showing gone; the learner keeps the whole, and the
      // line reads the count in order: the very state the lesson writes.
      await view({ step: 4 });
      expect(await hint(["copy-new"], 14, 8)).toEqual(done(14));
      expect(await drawn(`${shown}, ${answer}`)).toBe(0);
      await tapped(WHOLE);
      expect(await last()).toEqual({ picked: [], kept: SIX });
      expect(await drawn("rect.copy:not(.empty)")).toBe(6);
      // The tutor lets the copy of 2 and 3 go and keeps it again, by its handles.
      const tutor = [{ drop: [2, 3] }, pick(2), pick(3), keep] as Move[];
      await moved(18, 9, "drop", { copy: [2, 3] });
      expect(await drawn("rect.copy:not(.empty)")).toBe(5);
      await moved(19, 10, "pick", { piece: 2 });
      await moved(20, 11, "pick", { piece: 3 });
      await moved(21, 12, "keep", {});
      expect(await last()).toEqual({ picked: [], kept: SIX });

      // Развилка: the hint the green band; the options by view, the red and the green laid square,
      // then the blue ringed; the tutor shows the bands that are squares and checks them itself.
      await view({ step: 5 });
      expect(await hint(["band-c"], 23, 13)).toEqual(done(23));
      await view({ step: 5, option: 0 });
      expect(await drawn(".square-corner")).toBe(8);
      await view({ step: 5, option: 2 });
      expect(await drawn(".breaks")).toBe(1);
      expect(await shows(25, 14, [{ handle: "show_answer" }], ["path.mark.answer"])).toEqual([2]);
      await moved(25, 15, "check", { bands: ["a", "c"] });
      expect(await drawn(".breaks")).toBe(0);
      // Its step of the band that is no square: the view checks the red and the green, the state
      // shown; the hint the red band.
      await view({ step: 6 });
      expect(await hint(["band-a"], 26, 16)).toEqual(done(26));
      expect(await drawn(".square-corner")).toBe(8);

      // Шкатулка: the flag with its copies, the hint the line A–O; the learner keeps the four
      // halves; step 2's view lays them again, its hint the line of copies, and the tutor's answer
      // lays the eight copies and frames 8.
      await view({ step: 7 });
      expect(await hint(["seg:A-O"], 27, 17)).toEqual(done(27));
      await tapped(HALVES);
      expect(await last()).toEqual({
        picked: [],
        kept: [
          [1, 2],
          [1, 3],
          [2, 4],
          [3, 4],
        ],
      });
      await view({ step: 8 });
      expect(await hint(["copies"], 39, 18)).toEqual(done(39));
      expect(await shows(39, 19, [{ handle: "show_answer" }], [shown, answer])).toEqual([8, 1]);

      const [flag, key, pegs, box] = [read("riddle"), read("key"), read("fork"), read("box")];
      const learnt = reports(dots, key, dots.start(key), 2, [...SMALL, ...PAIRS, ...WHOLE]);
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
        { version: 27, state: dots.start(box), event: walk(7) },
        ...reports(dots, box, dots.start(box), 27, HALVES),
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
