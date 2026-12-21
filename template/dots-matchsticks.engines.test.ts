// The handles and the lesson of matchstick shapes on the panel of dots, in the engines, as the
// platform's host plays them: the lesson's stages laid by view — the riddle's big square, the key's
// row for its first three steps, its notebook with the tally for the fourth, the fork's 2 and its
// 3 to make a 5, the riddle again as Шкатулка's two steps —, each hint of its data a call of
// highlight on its step's parts; the solver's showings — the stick shared, the row continued with
// 13 framed, the move of the fork, the squares and the answer of Шкатулка —, each gone at the next
// reply or the next state, and the move refused, not laid empty, where the state lies off every
// way to the 3; step 4 laid by taps to the very state the lesson writes, with the numbers of the
// row; the fork's options played by view, the moves the host's and the widget's undo and reset
// hidden; the 3 made a 5 by sticks lifted and put down, a wrong move taken back by the widget's
// undo, the digit where it stood on the fork's first part; and the task of Сам as a task's scene,
// its handles refused in child mode and played in grown-up mode, child mode brought back taking the
// showing away. Every state is held to what the kind's rules give in Node, and every message the
// widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { dots } from "../kinds/dots/index.ts";
import type { Move, Scene, State } from "../kinds/dots/kind.ts";
import { engines, parts, played, widgetFrame } from "./harness.ts";
import { at, reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them, and the task of Сам it names.
const given = {
  riddle: vectorScene("dots", "matchsticks-lesson-riddle"),
  key: vectorScene("dots", "matchsticks-lesson-key"),
  notebook: vectorScene("dots", "matchsticks-lesson-key-notebook"),
  fork: vectorScene("dots", "matchsticks-lesson-fork"),
  five: vectorScene("dots", "matchsticks-lesson-fork-five"),
  own: vectorScene("dots", "matchsticks-row-of-four-shared-gone"),
};
const read = (name: keyof typeof given): Scene => sceneOf(dots, given[name]);

const choose = (number: number): Move => ({ choose: number });
const lay = (place: string): Move => ({ lay: place });
// The fork's options: the lower-left stick to the lower right, the middle one there, a new stick.
const options: readonly Move[] = [
  { move: { from: "s1:lower-left", to: "s1:lower-right" } },
  { move: { from: "s1:middle", to: "s1:lower-right" } },
  lay("s1:lower-right"),
];
const toFive: Move = { move: { from: "s1:upper-right", to: "s1:upper-left" } };
// The wrong move of the fork's second part: the 3's lower right stick to the lower left, a 2.
const toTwo: Move = { move: { from: "s1:lower-right", to: "s1:lower-left" } };

// The places of squares 3 and 4, as the learner lays them: square 3 first, then square 4.
const SQUARE_3 = ["2.0-3.0", "2.1-3.1", "3.0-3.1"];
const SQUARE_4 = ["3.0-4.0", "3.1-4.1", "4.0-4.1"];
// The eight sticks round the riddle's big square, the hint of Шкатулка's number.
const ROUND = [
  "0.0-1.0",
  "1.0-2.0",
  "0.2-1.2",
  "1.2-2.2",
  "0.0-0.1",
  "0.1-0.2",
  "2.0-2.1",
  "2.1-2.2",
];
const put = "rect.stick.shown";
const ghost = "rect.empty-place.ghost";
const shared = "path.mark.shared";
const squares = "rect.square-shown";
const answer = "rect.mark.answer";

describe.each(engines())("the lesson of matchstick shapes on dots in %s", (engine) => {
  const { tab, open, reply, states, view, mode, learnerMoves, hint, drawn, tapOn, shows, moved } =
    scenarios("dots", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  const walk = (step: number) => ({ by: "walkthrough", step });
  const last = async () =>
    ((await states()).at(-1)?.params as { state?: State } | undefined)?.state;

  test(
    "lays the stages by view, its hints as highlights, the solver's showings, step 4 by taps to the lesson's state with the row's numbers, the fork's options with the widget's buttons hidden, and the 3 made a 5 after a move undone",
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
            { scene: "notebook", moves: [] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "five", moves: [] },
            { scene: "riddle", moves: [] },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "dots", version: 0 });

      // Загадка: the hint the place blown away; the learner guesses 4 by a tap on the row of options.
      expect(await hint(["1.0-1.1"], 0, 1)).toEqual(done(0));
      expect(await drawn("path.mark.highlight")).toBe(1);
      await tapOn("box-4");
      expect(await drawn("rect.mark.chosen")).toBe(1);

      // Ключ, steps 1 to 3: the hint of each — the two squares, square 3, its empty places — and
      // the tutor's showings: the stick the squares share, then the row of four with 13 framed.
      await view({ step: 1 });
      expect(await hint(["cell-0.0", "cell-1.0"], 2, 2)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(2);
      expect(await shows(2, 3, [{ handle: "show_shared" }], [shared])).toEqual([1]);
      await view({ step: 2 });
      expect(await hint(["cell-2.0"], 2, 4)).toEqual(done(2));
      expect(await drawn(shared)).toBe(0);
      await view({ step: 3 });
      expect(await hint(SQUARE_3, 2, 5)).toEqual(done(2));
      expect(await drawn("path.mark.highlight")).toBe(3);
      expect(await shows(2, 6, [{ handle: "show_answer" }], [put, answer])).toEqual([6, 1]);

      // Ключ, step 4, the notebook: the hint square 4; the learner lays squares 3 and 4 by taps,
      // and the row's numbers come under each square once it is whole: the lesson's state.
      await view({ step: 4 });
      expect(await drawn(`${put}, ${answer}`)).toBe(0);
      expect(await hint(["cell-3.0"], 3, 7)).toEqual(done(3));
      expect(await drawn(".tally")).toBe(2);
      await tapOn(...SQUARE_3);
      expect(await drawn(".tally")).toBe(3);
      await tapOn(...SQUARE_4);
      expect(await last()).toEqual({ laid: [...SQUARE_3, ...SQUARE_4] });
      expect(await drawn(".tally")).toBe(4);
      expect(await drawn("rect.empty-place")).toBe(0);

      // Развилка: its moves are the options', so the widget's undo and reset are hidden, their
      // room kept. The hint the 2's lower-left stick; the options by view, the third a stick laid;
      // from it no way leads to the 3, so the move is refused, not shown empty; back at the 2, the
      // tutor shows the move: the stick at the lower right in green, its old place a ghost.
      await learnerMoves(false);
      await view({ step: 5 });
      const frame = await widgetFrame(tab());
      expect(await frame.locator(".bar button.undo").isVisible()).toBe(false);
      expect(await frame.locator(".bar button.reset").count()).toBe(1);
      expect(await hint(["s1:lower-left"], 10, 8)).toEqual(done(10));
      for (const option of [0, 1, 2]) await view({ step: 5, option });
      expect(await drawn("rect.stick")).toBe(6);
      const [refused] = await reply({ version: 13, batch: 9 }, [{ handle: "show_move" }]);
      expect(refused?.result).toEqual({ outcome: "refused", version: 13, reason: "no-graph" });
      await view({ step: 5 });
      expect(await shows(14, 10, [{ handle: "show_move" }], [put, ghost])).toEqual([1, 1]);
      const digit = (await parts(tab())).get("s1");

      // The fork's second part, its moves the learner's: the buttons shown and the digit where it
      // stood. The hint the 3; the learner moves its lower right stick to the lower left, a 2, takes
      // it back by the widget's undo, and puts the upper right stick at the upper left: the very
      // state the lesson writes, in one move.
      await learnerMoves(true);
      await view({ step: 6 });
      expect(await drawn(`${put}, ${ghost}`)).toBe(0);
      expect(await frame.getByRole("button", { name: "Undo" }).isVisible()).toBe(true);
      expect((await parts(tab())).get("s1")).toEqual(digit);
      expect(await hint(["s1"], 15, 11)).toEqual(done(15));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await tapOn("s1:lower-right", "s1:lower-left");
      await frame.getByRole("button", { name: "Undo" }).click();
      await tapOn("s1:upper-right", "s1:upper-left");
      expect(await last()).toEqual({
        symbols: { s1: ["bottom", "lower-right", "middle", "top", "upper-left"] },
        moves: 1,
      });

      // Шкатулка: the riddle again, its steps the marks', so no tap reaches the widget. Its
      // crosses: the hint the place blown away; the tutor shows the squares and the stick shared,
      // then the answer, 3 framed. Its number, on the same scene, so its view changes no version
      // and takes the tutor's showings away: the hint the eight sticks round the big square.
      await view({ step: 7 });
      expect(await hint(["1.0-1.1"], 19, 12)).toEqual(done(19));
      expect(
        await shows(
          19,
          13,
          [{ handle: "show_squares" }, { handle: "show_shared" }],
          [squares, shared],
        ),
      ).toEqual([3, 1]);
      expect(await shows(19, 14, [{ handle: "show_answer" }], [squares, shared, answer])).toEqual([
        3, 0, 1,
      ]);
      await view({ step: 8 });
      expect(await drawn(`${squares}, ${answer}`)).toBe(0);
      expect(await hint(ROUND, 19, 15)).toEqual(done(19));
      expect(await drawn("path.mark.highlight")).toBe(8);

      const [riddle, notebook, fork, five] = [
        read("riddle"),
        read("notebook"),
        read("fork"),
        read("five"),
      ];
      const laid = reports(
        dots,
        notebook,
        dots.start(notebook),
        3,
        [...SQUARE_3, ...SQUARE_4].map(lay),
      );
      const forked = options.map((move) => played(dots, fork, dots.start(fork), move, at(10)));
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(dots, riddle, dots.start(riddle), choose(4), at(0)),
          event: { by: "learner", move: choose(4) },
        },
        { version: 2, state: dots.start(read("key")), event: walk(1) },
        { version: 3, state: dots.start(notebook), event: walk(4) },
        ...laid,
        { version: 10, state: dots.start(fork), event: walk(5) },
        ...forked.map((state, option) => ({
          version: 11 + option,
          state,
          event: { ...walk(5), option },
        })),
        { version: 14, state: dots.start(fork), event: walk(5) },
        { version: 15, state: dots.start(five), event: walk(6) },
        {
          version: 16,
          state: played(dots, five, dots.start(five), toTwo, at(15)),
          event: { by: "learner", move: toTwo },
        },
        { version: 17, state: dots.start(five), event: { by: "learner", rewind: "undo" } },
        {
          version: 18,
          state: played(dots, five, dots.start(five), toFive, at(17)),
          event: { by: "learner", move: toFive },
        },
        { version: 19, state: dots.start(riddle), event: walk(7) },
      ]);
    },
  );

  test(
    "refuses the moves and the showings in child mode on the task of Сам, lays them once grown-up mode opens, and takes the showing away when child mode comes back",
    slow,
    async () => {
      await open({ scene: given.own, mode: "child" });
      expect(await hint(["2.0-2.1"], 0, 1)).toEqual(done(0));
      expect(await drawn("path.mark.highlight")).toBe(1);
      for (const [i, call] of [
        { handle: "show_answer" },
        { handle: "show_squares" },
        { handle: "show_shared" },
        { handle: "lay", arguments: { at: "2.0-2.1" } },
        { handle: "choose", arguments: { thing: 2 } },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      expect(await drawn(`${squares}, ${answer}`)).toBe(0);
      // The learner lays the stick back where the wind took it, which no answer checks.
      await tapOn("2.0-2.1");

      await mode("grown_up");
      // The answer: the two squares still whole as the task draws them, 2 framed.
      expect(await shows(1, 7, [{ handle: "show_answer" }], [squares, answer])).toEqual([2, 1]);
      await mode("child");
      expect(await drawn(`${squares}, ${answer}`)).toBe(0);
      await mode("grown_up");
      await moved(1, 8, "choose", { thing: 2 });
      const own = read("own");
      const first = played(dots, own, dots.start(own), lay("2.0-2.1"), at(0));
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: first, event: { by: "learner", move: lay("2.0-2.1") } },
        ...reports(dots, own, first, 1, [choose(2)], "tutor"),
      ]);
    },
  );
});
