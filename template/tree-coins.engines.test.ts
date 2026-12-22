// The handles and the lesson of coins on the panel of tree, in the engines, as the platform's host
// plays them, by the lesson's brief: the lesson's stages laid by view — the riddle's hand and its
// numbers, the key's purse for its first two steps and its payment for the third, the fork's hand
// and its number with the coin of 2 in the tray, the riddle's hand again as Шкатулка's two steps —,
// each hint of its data a call of highlight on its step's part; the widget's undo and reset shown
// where the learner moves the coins — step 2 —, none over the riddle, whose number a tap lets go, and
// hidden, their room kept, where the host takes
// every touch, none over Шкатулка's hand, which plays nothing; step 2 by taps, 5 and 5 taken back by
// the widget's undo, to the very tray the lesson expects; the solver's showings — the ways to pay in
// rows under the options, the fewest ringed, the tray counting the money on, the rest of the fewest
// faded after the fork's coin of 2, the hand counted on —, each gone at the next view, a clear or
// the next state, no part moved by them; the fork's two options, played by view; and the task of
// Сам as a task's scene, the kind's handles refused in child mode and laid once grown-up mode
// opens, child mode brought back taking the showing away. Узнай is a stage of cards, as the lesson
// of ways plays it. Every state is held to what the kind's rules give in Node, and every message
// the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { tree } from "../kinds/tree/index.ts";
import type { Move, Scene } from "../kinds/tree/kind.ts";
import { engines, parts, played, widgetFrame } from "./harness.ts";
import { at, reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them, and the task of Сам it names.
const given = {
  riddle: vectorScene("tree", "tree-coins-riddle"),
  key: vectorScene("tree", "tree-coins-key"),
  fork: vectorScene("tree", "tree-coins-fork"),
  box: vectorScene("tree", "tree-coins-box"),
};
const kiteTask = vectorScene("tree", "coins-kite-fewest-from-hand");
const read = (name: keyof typeof given): Scene => sceneOf(tree, given[name]);

const take = (part: string): Move => ({ take: part });
const choose = (option: string): Move => ({ choose: option });
// The key's payment as step 2 expects it: the coin of 5, then of 2, then of 1.
const paid: readonly Move[] = ["purse.1", "purse.3", "purse.4"].map(take);
// The fork's options that are moves: a coin of 5 first, a coin of 2 first; the third is a text.
const options: readonly Move[] = [take("hand.1"), take("hand.3")];

const badge = "text.shown-way";
const answer = "rect.mark.answer";
const faded = "g.thing.faded";

describe.each(engines())("the lesson of coins on tree in %s", (engine) => {
  const { tab, open, reply, states, view, mode, learnerMoves, undo, hint, drawn, tapOn, shows } =
    scenarios("tree", engine);
  const done = (version: number) => ({ outcome: "done", version });
  const walk = (step: number) => ({ by: "walkthrough", step });
  const boxesOf = async (ids: readonly string[]) => {
    const laid = await parts(tab());
    return ids.map((id) => laid.get(id));
  };
  const shown = async (button: "undo" | "reset") =>
    (await widgetFrame(tab())).locator(`.bar button.${button}`).isVisible();

  test(
    "lays the stages by view, its hints as highlights, the widget's undo and reset where the learner moves, step 2 by taps to the lesson's tray after a coin undone, the solver's ways, answer and counting on, and the fork's options",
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
            { scene: "key", moves: paid },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "fork", moves: [take("hand.3")] },
            { scene: "box", moves: [] },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "tree", version: 0 });

      // Загадка: the hint the car's tag; no undo and no reset, as no coin moves, the learner
      // guessing a number by a tap.
      expect(await hint(["tag-car"], 0, 1)).toEqual(done(0));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      expect(await drawn(".bar:not([hidden])")).toBe(0);
      await tapOn("option-3");
      expect(await drawn("rect.option-chosen")).toBe(1);

      // Ключ, step 1, the marks': the host takes every touch, the buttons hidden, their room kept;
      // the hint the boat's tag. Step 2, the moves the learner's: the buttons shown and nothing
      // moved; the hint the tray; 5 and 5 taken, the second given back by the widget's undo, then
      // the coins of 2 and 1: the tray the step expects.
      await learnerMoves(false);
      await view({ step: 1 });
      expect(await shown("undo")).toBe(false);
      expect(await drawn(".bar button")).toBe(2);
      expect(await hint(["tag-boat"], 2, 2)).toEqual(done(2));
      const kept = ["purse.1", "tray", "option-6"];
      const marked = await boxesOf(kept);
      await learnerMoves(true);
      await view({ step: 2 });
      expect(await shown("undo")).toBe(true);
      expect(await boxesOf(kept)).toEqual(marked);
      expect(await hint(["tray"], 2, 3)).toEqual(done(2));
      await tapOn("purse.1", "purse.1");
      await undo();
      await tapOn("purse.3", "purse.4");
      const tray = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(tray?.state).toEqual({ taken: { purse: [5, 2, 1] } });
      expect(tree.meets(read("key"), tray?.state as never)).toBe(true);

      // Step 3, the payment laid by view, the marks' again: the hint the tray; the tutor's ways in
      // two rows under the options, the fewest ringed, and the answer, the slots counting 5, 7, 8
      // and the option 3 ringed; nothing above the rows moved.
      await learnerMoves(false);
      await view({ step: 3 });
      expect(await hint(["tray"], 7, 4)).toEqual(done(7));
      const still = ["tray", "tray.3", "option-3", "option-6"];
      const before = await boxesOf(still);
      expect(
        await shows(
          7,
          5,
          [{ handle: "show_ways" }, { handle: "show_answer" }],
          [badge, answer, faded],
        ),
      ).toEqual([3, 2, 0]);
      expect(await boxesOf(still)).toEqual(before);

      // Развилка: the showings gone; the hint the first coin of 5; each option by view, the coin of
      // 5 a payment the fewest lacks, the coin of 2 the rest of the fewest faded in three slots and
      // the option 4 ringed. Its number, the coin of 2 in the tray by view, the state as it stood:
      // the showings gone, the hint the tray.
      await view({ step: 4 });
      expect(await drawn(`${badge}, ${answer}`)).toBe(0);
      expect(await hint(["hand.1"], 8, 6)).toEqual(done(8));
      await view({ step: 4, option: 0 });
      const [refused] = await reply({ version: 9, batch: 7 }, [{ handle: "show_answer" }]);
      expect(refused?.result).toEqual({ outcome: "refused", version: 9, reason: "other-payment" });
      await view({ step: 4, option: 1 });
      expect(await shows(10, 8, [{ handle: "show_answer" }], [faded, badge, answer])).toEqual([
        3, 4, 1,
      ]);
      await view({ step: 5 });
      expect(await drawn(`${faded}, ${badge}, ${answer}`)).toBe(0);
      expect(await hint(["tray"], 10, 9)).toEqual(done(10));

      // Шкатулка: the riddle's hand again, which plays nothing, so no bar stands over it; its
      // rings, the hint the hand, its counting on, 5, 7, 9, 11, gone at clear; its number on the
      // same scene, the hint the hand again.
      await view({ step: 6 });
      expect(await drawn(".bar:not([hidden])")).toBe(0);
      expect(await hint(["holder-hand"], 11, 10)).toEqual(done(11));
      expect(
        await shows(11, 11, [{ handle: "show_count", arguments: { holder: "hand" } }], [badge]),
      ).toEqual([4]);
      await reply({ version: 11, batch: 12 }, [{ handle: "clear" }]);
      expect(await drawn(badge)).toBe(0);
      await view({ step: 7 });
      expect(await hint(["holder-hand"], 11, 13)).toEqual(done(11));
      expect(await drawn("rect.mark.highlight")).toBe(1);

      const [riddle, key, fork, box] = [read("riddle"), read("key"), read("fork"), read("box")];
      const back = played(tree, key, tree.start(key), take("purse.1"), at(2));
      const forked = options.map((move) => played(tree, fork, tree.start(fork), move, at(8)));
      expect(forked).toEqual([{ taken: { hand: [5] } }, { taken: { hand: [2] } }]);
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(tree, riddle, tree.start(riddle), choose("3"), at(0)),
          event: { by: "learner", move: choose("3") },
        },
        { version: 2, state: tree.start(key), event: walk(1) },
        ...reports(tree, key, tree.start(key), 2, [take("purse.1"), take("purse.1")]),
        { version: 5, state: back, event: { by: "learner", rewind: "undo" } },
        ...reports(tree, key, back, 5, [take("purse.3"), take("purse.4")]),
        { version: 8, state: tree.start(fork), event: walk(4) },
        ...forked.map((state, option) => ({
          version: 9 + option,
          state,
          event: { ...walk(4), option },
        })),
        { version: 11, state: tree.start(box), event: walk(6) },
      ]);
    },
  );

  test(
    "refuses the kind's handles in child mode on the task of Сам, takes the learner's taps, lays the ways and the answer once grown-up mode opens, and takes them away when child mode comes back",
    slow,
    async () => {
      await open({ scene: kiteTask, mode: "child" });
      expect(await hint(["tag-kite"], 0, 1)).toEqual(done(0));
      for (const [i, call] of [
        { handle: "show_count", arguments: {} },
        { handle: "show_ways" },
        { handle: "show_answer" },
        { handle: "take", arguments: { part: "hand.1" } },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      // The learner takes the coins of 5 and 2 and chooses 2, which no answer checks here.
      await tapOn("hand.1", "hand.2", "option-2");
      await mode("grown_up");
      // The three ways in rows, the first ringed; the tray counting 5, 7; and the option 2 ringed.
      const kept = await boxesOf(["tray", "option-7"]);
      expect(
        await shows(3, 6, [{ handle: "show_ways" }, { handle: "show_answer" }], [badge, answer]),
      ).toEqual([2, 2]);
      expect(await boxesOf(["tray", "option-7"])).toEqual(kept);
      await mode("child");
      expect(await drawn(`${badge}, ${answer}, ${faded}`)).toBe(0);
      const kite = sceneOf(tree, kiteTask);
      const taps = [take("hand.1"), take("hand.2"), choose("2")];
      const reported = reports(tree, kite, tree.start(kite), 0, taps);
      expect((await states()).map((m) => m.params)).toEqual(reported);
      expect(tree.meets(kite, reported.at(-1)?.state as never)).toBe(true);
    },
  );
});
