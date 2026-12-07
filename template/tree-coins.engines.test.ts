// The handles and the lesson of coins on the panel of tree, in the engines, as the platform's host
// plays them: the lesson's stages laid by view — the riddle's hand and its numbers, the key's purse
// for its first two steps and its payment for the third, the fork's hand, the riddle again as
// Шкатулка —, each hint of its data a call of highlight on its step's part; step 2 by three taps to
// the very tray the lesson expects; the solver's showings — the ways to pay in rows under the
// options, the fewest ringed, the tray counting the money on, the rest of the fewest faded after
// the fork's coin of 2, the hand counted on —, each gone at the next view, a clear or the next
// state, no part moved by them; the fork's two options, played by view; and the task of Сам as a
// task's scene, the kind's handles refused in child mode and laid once grown-up mode opens, child
// mode brought back taking the showing away. Узнай is a stage of cards, as the lesson of ways
// plays it. Every state is held to what the kind's rules give in Node, and every message the
// widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { tree } from "../kinds/tree/index.ts";
import type { Move, Scene } from "../kinds/tree/kind.ts";
import { engines, parts, played } from "./harness.ts";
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
  const { tab, open, reply, states, view, mode, hint, drawn, tapOn, shows } = scenarios(
    "tree",
    engine,
    "keys",
  );
  const done = (version: number) => ({ outcome: "done", version });
  const walk = (step: number) => ({ by: "walkthrough", step });
  const boxesOf = async (ids: readonly string[]) => {
    const laid = await parts(tab());
    return ids.map((id) => laid.get(id));
  };

  test(
    "lays the stages by view, its hints as highlights, step 2 by taps to the lesson's tray, the solver's ways, answer and counting on, and the fork's options",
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
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "tree", version: 0 });

      // Загадка: the learner guesses a number by a tap.
      await tapOn("option-3");
      expect(await drawn("rect.option-chosen")).toBe(1);

      // Ключ, step 1: the hint the boat's tag; step 2: the hint the tray, then the coins of 5, 2
      // and 1 taken by taps to the tray the step expects.
      await view({ step: 1 });
      expect(await hint(["tag-boat"], 2, 1)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await view({ step: 2 });
      expect(await hint(["tray"], 2, 2)).toEqual(done(2));
      await tapOn("purse.1", "purse.3", "purse.4");
      const tray = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(tray?.state).toEqual({ taken: { purse: [5, 2, 1] } });
      expect(tree.meets(read("key"), tray?.state as never)).toBe(true);

      // Step 3, the payment laid by view: the hint the tray; the tutor's ways in two rows under the
      // options, the fewest ringed, and the answer, the slots counting 5, 7, 8 and the option 3
      // ringed; nothing above the rows moved.
      await view({ step: 3 });
      expect(await hint(["tray"], 5, 3)).toEqual(done(5));
      const kept = ["tray", "tray.3", "option-3", "option-6"];
      const before = await boxesOf(kept);
      expect(
        await shows(
          5,
          4,
          [{ handle: "show_ways" }, { handle: "show_answer" }],
          [badge, answer, faded],
        ),
      ).toEqual([3, 2, 0]);
      expect(await boxesOf(kept)).toEqual(before);

      // Развилка: the showings gone; the hint the first coin of 5; each option by view, the coin of
      // 5 a payment the fewest lacks, the coin of 2 the rest of the fewest faded in three slots and
      // the option 4 ringed.
      await view({ step: 4 });
      expect(await drawn(`${badge}, ${answer}`)).toBe(0);
      expect(await hint(["hand.1"], 6, 5)).toEqual(done(6));
      await view({ step: 4, option: 0 });
      const [refused] = await reply({ version: 7, batch: 6 }, [{ handle: "show_answer" }]);
      expect(refused?.result).toEqual({ outcome: "refused", version: 7, reason: "other-payment" });
      await view({ step: 4, option: 1 });
      expect(await shows(8, 7, [{ handle: "show_answer" }], [faded, badge, answer])).toEqual([
        3, 4, 1,
      ]);

      // Шкатулка: the riddle's hand again, the hint the hand; its counting on, 5, 7, 9, 11, gone at
      // clear.
      await view({ step: 5 });
      expect(await hint(["holder-hand"], 9, 8)).toEqual(done(9));
      expect(
        await shows(9, 9, [{ handle: "show_count", arguments: { holder: "hand" } }], [badge]),
      ).toEqual([4]);
      await reply({ version: 9, batch: 10 }, [{ handle: "clear" }]);
      expect(await drawn(badge)).toBe(0);

      const [riddle, key, fork, box] = [read("riddle"), read("key"), read("fork"), read("box")];
      const forked = options.map((move) => played(tree, fork, tree.start(fork), move, at(6)));
      expect(forked).toEqual([{ taken: { hand: [5] } }, { taken: { hand: [2] } }]);
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(tree, riddle, tree.start(riddle), choose("3"), at(0)),
          event: { by: "learner", move: choose("3") },
        },
        { version: 2, state: tree.start(key), event: walk(1) },
        ...reports(tree, key, tree.start(key), 2, paid),
        { version: 6, state: tree.start(fork), event: walk(4) },
        ...forked.map((state, option) => ({
          version: 7 + option,
          state,
          event: { ...walk(4), option },
        })),
        { version: 9, state: tree.start(box), event: walk(5) },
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
