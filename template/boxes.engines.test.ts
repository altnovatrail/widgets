// The handles and the lesson «Sure to get» on the panel of boxes, in the engines, as the platform's
// host plays them, by the lesson's brief: the lesson's stages laid by view — the riddle's jar and
// its numbers, the key's box for its four steps, the fork's jar and its button, its box of the two
// alike after the right option's draw, the riddle's jar again with no numbers as Шкатулка —, each
// hint of its data a call of highlight on its step's part; the widget's undo and reset shown where
// the learner moves — the riddle, step 2, Шкатулка — and hidden, their room kept, where the host
// takes every touch; the riddle's ball and guess laid again by the widget's reset; step 2 by taps,
// a blue ball taken back by the widget's undo, to the handful the lesson expects, as Шкатулка's
// step to its green balls after a yellow one undone; the solver's showings — the ball to come
// faded, every ball numbered, the slot that must help and the option of the number ringed, the
// fork's ball that had to match —, each gone at the next view or a clear, no part moved by them;
// the fork's options, played by view; and the task of Сам as a task's scene, the kind's handles
// refused in child mode and laid once grown-up mode opens, child mode brought back taking the
// showing away. Узнай is a stage of cards, as the lessons of tree play it. Every state is held to
// what the kind's rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { bag as boxes } from "../kinds/boxes/index.ts";
import type { Move, Scene, State } from "../kinds/boxes/kind.ts";
import { engines, parts, played, widgetFrame } from "./harness.ts";
import { at, reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them, and the task of Сам it names.
const given = {
  riddle: vectorScene("boxes", "boxes-sure-riddle"),
  key: vectorScene("boxes", "boxes-sure-lucky"),
  fork: vectorScene("boxes", "boxes-lesson-sure-to-get-fork"),
  box: vectorScene("boxes", "boxes-lesson-sure-to-get-box"),
};
const pumpkin = vectorScene("boxes", "sure-to-get-jar-orange-pumpkin");
const read = (name: keyof typeof given): Scene => sceneOf(boxes, given[name]);

const out = (color: string): Move => ({ out: color });
const choose = (option: string): Move => ({ choose: option });
const draw = (n: number): Move => ({ draw: n });
// The unluckiest handful as step 2 expects it: every red ball, then both yellow ones.
const handful: readonly Move[] = ["red", "red", "red", "red", "yellow", "yellow"].map(out);
// The fork's options: Tom takes two, three or four balls, each a draw the bag plays out.
const options: readonly Move[] = [draw(2), draw(3), draw(4)];

const badge = "text.shown-way";
const answer = "rect.mark.answer";
const faded = "g.thing.faded";

describe.each(engines())("the lesson «Sure to get» on boxes in %s", (engine) => {
  const {
    open,
    reply,
    states,
    view,
    mode,
    learnerMoves,
    undo,
    reset,
    hint,
    drawn,
    tapOn,
    shows,
    tab,
  } = scenarios("boxes", engine);
  const done = (version: number) => ({ outcome: "done", version });
  const walk = (step: number) => ({ by: "walkthrough", step });
  const boxesOf = async (ids: readonly string[]) => {
    const laid = await parts(tab());
    return ids.map((id) => laid.get(id));
  };
  const shown = async (button: "undo" | "reset") =>
    (await widgetFrame(tab())).locator(`.bar button.${button}`).isVisible();
  const stateNow = async () =>
    ((await states()).at(-1)?.params as { state?: unknown } | undefined)?.state;

  test(
    "lays the stages by view, its hints as highlights, the widget's undo and reset where the learner moves, step 2 and Шкатулка by taps to the states the lesson expects after a ball undone, the solver's worst luck and answer, and the fork's options",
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
            { scene: "key", moves: handful },
            { scene: "key", moves: handful },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "fork", moves: [draw(4)] },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "boxes", version: 0 });

      // Загадка: the hint the green row; the widget's undo and reset over the jar. The learner
      // takes a green ball out and guesses 5; reset lays the jar again, the guess with the ball,
      // and the learner guesses 5 again.
      expect(await hint(["in-green"], 0, 1)).toEqual(done(0));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      expect([await shown("undo"), await shown("reset")]).toEqual([true, true]);
      await tapOn("in-green", "option-5");
      expect(await stateNow()).toEqual({ out: { green: 1 }, chosen: "5" });
      await reset();
      await tapOn("option-5");
      expect(await drawn("rect.option-chosen")).toBe(1);

      // Ключ, step 1, the marks': the host takes every touch, the buttons hidden, their room kept;
      // the hint the blue row. Step 2, the moves the learner's: the buttons shown and nothing
      // moved; the hint the red row; every red ball out, a blue one, the trap, given back by the
      // widget's undo, then both yellow ones: the handful the step's own goal expects, which the
      // scene's goal, sure, does not take.
      await learnerMoves(false);
      await view({ step: 1 });
      expect(await shown("undo")).toBe(false);
      expect(await drawn(".bar button")).toBe(2);
      expect(await hint(["in-blue"], 5, 2)).toEqual(done(5));
      const kept = ["in-red", "box-blue", "box-blue.1", "option-7"];
      const marked = await boxesOf(kept);
      await learnerMoves(true);
      await view({ step: 2 });
      expect(await shown("undo")).toBe(true);
      expect(await boxesOf(kept)).toEqual(marked);
      expect(await hint(["in-red"], 5, 3)).toEqual(done(5));
      await tapOn("in-red", "in-red", "in-red", "in-red", "in-blue");
      await undo();
      await tapOn("in-yellow", "in-yellow");
      const table = (await stateNow()) as State;
      expect(table).toEqual({ out: { red: 4, yellow: 2 } });
      expect(boxes.meets(read("key"), table)).toBe(false);

      // Step 3, the handful laid by view, the marks' again: the hint the bag; the tutor's worst
      // luck and answer, the blue ball to come faded, the seven balls numbered, its slot and the
      // option 7 ringed; nothing moved. Step 4: the showings gone, the hint the red box.
      await learnerMoves(false);
      await view({ step: 3 });
      expect(await hint(["bag"], 13, 4)).toEqual(done(13));
      expect(
        await shows(
          13,
          5,
          [{ handle: "show_unlucky" }, { handle: "show_answer" }],
          [faded, badge, answer],
        ),
      ).toEqual([1, 7, 2]);
      expect(await boxesOf(kept)).toEqual(marked);
      await view({ step: 4 });
      expect(await drawn(`${badge}, ${answer}, ${faded}`)).toBe(0);
      expect(await hint(["box-red"], 13, 6)).toEqual(done(13));

      // Развилка, the host's touches: the hint the bag; the option 4 by view, its answer the
      // second red slot, the ball that had to match, ringed, no number laid; the option 2, the
      // bag's white and red balls still to come faded. The box of the two alike, the draw of 4
      // laid by its view: the showings gone, the hint the green box, the buttons still hidden.
      await view({ step: 5 });
      expect(await hint(["bag"], 14, 7)).toEqual(done(14));
      await view({ step: 5, option: 2 });
      expect(await shows(15, 8, [{ handle: "show_answer" }], [badge, answer, faded])).toEqual([
        4, 1, 0,
      ]);
      await view({ step: 5, option: 0 });
      expect(await shows(16, 9, [{ handle: "show_unlucky" }], [faded, answer])).toEqual([2, 1]);
      await view({ step: 6 });
      expect(await drawn(`${badge}, ${answer}, ${faded}`)).toBe(0);
      expect(await hint(["box-green"], 17, 10)).toEqual(done(17));
      expect(await shown("undo")).toBe(false);
      expect(await drawn(".bar:not([hidden])")).toBe(1);

      // Шкатулка, the learner's moves on the riddle's jar with no numbers: the buttons shown; the
      // hint the green row; every green ball out, a yellow one, lucky, given back by undo; the
      // yellow ball to come faded and its slot ringed, gone at clear.
      await learnerMoves(true);
      await view({ step: 7 });
      expect(await shown("reset")).toBe(true);
      expect(await hint(["in-green"], 18, 11)).toEqual(done(18));
      await tapOn("in-green", "in-green", "in-green", "in-green", "in-yellow");
      await undo();
      expect(await stateNow()).toEqual({ out: { green: 4 } });
      expect(await shows(24, 12, [{ handle: "show_unlucky" }], [faded, answer])).toEqual([1, 1]);
      await reply({ version: 24, batch: 13 }, [{ handle: "clear" }]);
      expect(await drawn(`${faded}, ${answer}`)).toBe(0);

      const [riddle, key, fork, box] = (["riddle", "key", "fork", "box"] as const).map(read) as [
        Scene,
        Scene,
        Scene,
        Scene,
      ];
      const forked = [2, 0].map((option, i) =>
        played(boxes, fork, boxes.start(fork), options[option] as Move, at(14 + i)),
      );
      expect(forked).toEqual([
        { out: { red: 2, green: 1, white: 1 } },
        { out: { red: 1, green: 1 } },
      ]);
      const learner = (rewind: "undo" | "reset") => ({ by: "learner", rewind });
      const green = ["green", "green", "green", "green"].map(out);
      expect((await states()).map((m) => m.params)).toEqual([
        ...reports(boxes, riddle, boxes.start(riddle), 0, [out("green"), choose("5")]),
        { version: 3, state: boxes.start(riddle), event: learner("reset") },
        ...reports(boxes, riddle, boxes.start(riddle), 3, [choose("5")]),
        { version: 5, state: boxes.start(key), event: walk(1) },
        ...reports(boxes, key, boxes.start(key), 5, [...handful.slice(0, 4), out("blue")]),
        { version: 11, state: { out: { red: 4 } }, event: learner("undo") },
        ...reports(boxes, key, { out: { red: 4 } }, 11, handful.slice(4)),
        { version: 14, state: boxes.start(fork), event: walk(5) },
        { version: 15, state: forked[0], event: { ...walk(5), option: 2 } },
        { version: 16, state: forked[1], event: { ...walk(5), option: 0 } },
        { version: 17, state: forked[0], event: walk(6) },
        { version: 18, state: boxes.start(box), event: walk(7) },
        ...reports(boxes, box, boxes.start(box), 18, [...green, out("yellow")]),
        { version: 24, state: { out: { green: 4 } }, event: learner("undo") },
      ]);
    },
  );

  test(
    "refuses the kind's handles in child mode on the task of Сам, takes the learner's taps, lays the answer once grown-up mode opens, and takes it away when child mode comes back",
    slow,
    async () => {
      await open({ scene: pumpkin, mode: "child" });
      expect(await hint(["in-green"], 0, 1)).toEqual(done(0));
      for (const [i, call] of [
        { handle: "show_unlucky" },
        { handle: "show_answer" },
        { handle: "out", arguments: { color: "green" } },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      // The learner takes two green balls out and chooses 9, which no answer checks here.
      await tapOn("in-green", "in-green", "option-9");
      await mode("grown_up");
      // The six green balls still to come and the orange one faded, nine numbered, the orange
      // slot and the option 9 ringed.
      const kept = await boxesOf(["box-orange", "option-9"]);
      expect(await shows(3, 5, [{ handle: "show_answer" }], [faded, badge, answer])).toEqual([
        7, 9, 2,
      ]);
      expect(await boxesOf(["box-orange", "option-9"])).toEqual(kept);
      await mode("child");
      expect(await drawn(`${badge}, ${answer}, ${faded}`)).toBe(0);
      const scene = sceneOf(boxes, pumpkin);
      const taps = [out("green"), out("green"), choose("9")];
      expect((await states()).map((m) => m.params)).toEqual(
        reports(boxes, scene, boxes.start(scene), 0, taps),
      );
    },
  );
});
