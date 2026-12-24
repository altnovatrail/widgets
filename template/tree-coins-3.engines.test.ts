// The third year's lesson of coins on the panel of tree, in the engines, as the platform's host
// plays it, in Russian: the fewest coins, the biggest first and then without it. The riddle's number
// by a tap, with no undo and no reset over a strip no coin of which moves; the key's four steps, 80
// paid by seven taps on the purse by way of a coin given back by the widget's undo, then, on the
// scene laid anew, by four coins of 20 after the first way begun again and a reset, the numbers in
// sight on the steps of marks alone and nothing above them moved from the first step to the last;
// the fork's three options, each a coin laid from the step's own position, and its numbers; Шкатулка's
// tray, filled by the way with the 50 to a ninth coin refused, then paid; and the tasks of Сам,
// the hidden coins' numbers off the panel while the host takes every touch. Every state is held to what the
// kind's rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { tree } from "../kinds/tree/index.ts";
import type { Move, State } from "../kinds/tree/kind.ts";
import { type Box, engines, parts } from "./harness.ts";
import { reports, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("tree", "coins-3-riddle"),
  first: vectorScene("tree", "coins-3-key"),
  second: vectorScene("tree", "coins-3-key-again"),
  fork: vectorScene("tree", "coins-3-fork"),
  box: vectorScene("tree", "coins-3-box"),
};
const strip = (...values: number[]): Move[] => values.map((value) => ({ take: `strip-${value}` }));
// A tap on any of the coins of one value takes the last of them that lies there, so the first of them
// is tapped again and again.
const purse = (...places: number[]) => places.map((place) => `purse.${place}`);
const take = (ids: readonly string[]): Move[] => ids.map((id) => ({ take: id }));
const options = (...ids: (number | string)[]) => ids.map((id) => `option-${id}`);

const FIRST = options(3, 7, 10, 80);
const SECOND = options(1, 3, 4, "first");
const FORK = options(3, 7, 10, 16);
const BOX = options(6, 8, 9, 15);

const bar = ".bar:not([hidden])";

describe.each(engines())("the lesson of the fewest coins on tree in %s", (engine) => {
  const { tab, open, reply, states, view, learnerMoves, undo, reset, hint, drawn, tapOn } =
    scenarios("tree", engine);
  const done = (version: number) => ({ outcome: "done", version });
  const last = async () => (await states()).at(-1)?.params as { version: number; state: State };
  const version = async () => (await last()).version;
  const laid = async () => parts(tab());
  /** The parts laid but the numbers, which a step may hide. */
  const still = (now: ReadonlyMap<string, Box>) =>
    new Map([...now].filter(([id]) => !id.startsWith("option-")));
  const numbers = (now: ReadonlyMap<string, Box>) =>
    [...now.keys()].filter((id) => id.startsWith("option-"));

  test(
    "answers the riddle and pays the key's 80 by the purse twice, the 50 first and then without it",
    slow,
    async () => {
      const seven = purse(1, 2, 6, 6, 6, 6, 6);
      const four = purse(2, 2, 2, 2);
      await open({
        mode: "child",
        language: "ru",
        segment: {
          scenes: { riddle: given.riddle, first: given.first, second: given.second },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "first", moves: [], hidden: FIRST },
            { scene: "first", moves: take(seven) },
            { scene: "second", moves: [], hidden: SECOND },
            { scene: "second", moves: take(four) },
          ],
        },
      });
      // Загадка: the hint the tag; a number by a tap, and no bar, as no coin moves.
      expect(await hint(["tag-kite"], 0, 1)).toEqual(done(0));
      expect(await drawn(bar)).toBe(0);
      await tapOn("option-9");
      expect((await last()).state).toEqual({ chosen: "9" });

      // Ключ, step 1: the numbers hidden, the hint the tray. A third big coin makes 90 and comes
      // back by the widget's undo; the five coins of 2 finish the first way.
      await learnerMoves(true);
      await view({ step: 1 });
      const purses = still(await laid());
      expect(numbers(await laid())).toEqual([]);
      expect(await drawn(bar)).toBe(1);
      expect(await hint(["tray"], await version(), 2)).toEqual(done(await version()));
      await tapOn(...purse(1, 2, 2));
      expect((await last()).state).toEqual({ taken: { purse: [50, 20, 20] } });
      await undo();
      await tapOn(...purse(6, 6, 6, 6, 6));
      const first = { taken: { purse: [50, 20, 2, 2, 2, 2, 2] } };
      expect((await last()).state).toEqual(first);
      expect(tree.meets(sceneOf(tree, given.first), first)).toBe(true);

      // Step 2, the marks': the same coins laid by view, the numbers under them, nothing moved.
      await learnerMoves(false);
      await view({ step: 2 });
      expect(numbers(await laid())).toEqual(FIRST);
      expect(still(await laid())).toEqual(purses);

      // Step 3: a full purse again, on a scene of its own at the same places. The first way begun
      // again, the purse laid anew by the reset, then the four coins of 20.
      await learnerMoves(true);
      await view({ step: 3 });
      expect((await last()).state).toEqual({ taken: {} });
      expect(await laid()).toEqual(purses);
      await tapOn(...purse(1, 2));
      expect((await last()).state).toEqual({ taken: { purse: [50, 20] } });
      await reset();
      const from = await version();
      const before = (await states()).length;
      await tapOn(...four);
      const second = sceneOf(tree, given.second);
      expect((await states()).slice(before).map((m) => m.params)).toEqual(
        reports(tree, second, tree.start(second), from, take(four)),
      );
      expect((await last()).state).toEqual({ taken: { purse: [20, 20, 20, 20] } });

      // Step 4, the marks': the 7 a part of its own, beside the 4.
      await learnerMoves(false);
      await view({ step: 4 });
      expect(numbers(await laid())).toEqual(SECOND);
      expect(still(await laid())).toEqual(purses);
    },
  );

  test(
    "lays the fork's three first coins, and pays the riddle's kite in Шкатулка past a full tray",
    slow,
    async () => {
      const way = [20, 20, 20, 2, 2, 2];
      await open({
        mode: "child",
        language: "ru",
        segment: {
          scenes: { fork: given.fork, box: given.box },
          steps: [
            {
              scene: "fork",
              moves: [],
              hidden: FORK,
              fork: strip(50, 2, 20).map((move, option) => ({ option, move })),
            },
            { scene: "fork", moves: strip(20) },
            { scene: "box", moves: [], hidden: BOX },
            { scene: "box", moves: strip(...way) },
          ],
        },
      });
      expect(await hint(["tag-rocket"], 0, 1)).toEqual(done(0));
      const rocket = await laid();
      for (const [option, value] of [50, 2, 20].entries()) {
        await view({ step: 0, option });
        expect((await last()).state).toEqual({ taken: { strip: [value] } });
        expect(await laid()).toEqual(rocket);
      }
      await view({ step: 1 });
      expect((await last()).state).toEqual({ taken: { strip: [20] } });
      expect(numbers(await laid())).toEqual(FORK);
      expect(still(await laid())).toEqual(rocket);

      const box = sceneOf(tree, given.box);
      await view({ step: 2 });
      const kite = await laid();
      expect(await hint(["tag-kite"], await version(), 2)).toEqual(done(await version()));
      const full = [50, 2, 2, 2, 2, 2, 2, 2];
      await tapOn(...full.map((value) => `strip-${value}`));
      const at64 = await last();
      expect(at64.state).toEqual({ taken: { strip: full } });
      await tapOn("strip-2");
      expect(await last()).toEqual(at64);
      await reset();
      await tapOn(...way.map((value) => `strip-${value}`));
      expect((await last()).state).toEqual(statesOf(tree, box, strip(...way)).at(-1));
      expect(tree.meets(box, (await last()).state)).toBe(true);
      await view({ step: 3 });
      expect(numbers(await laid())).toEqual(BOX);
      expect(still(await laid())).toEqual(kite);
    },
  );

  test(
    "plays the tasks of Сам, the coins of the tent by touch, and lays the hidden coins with no numbers beside the task's own",
    slow,
    async () => {
      await open({ scene: vectorScene("tree", "coins-3-own-tent"), mode: "child", language: "ru" });
      const [refused] = await reply({ version: 0, batch: 1 }, [{ handle: "show_answer" }]);
      expect(refused?.result).toEqual({ outcome: "refused", version: 0, reason: "not-allowed" });
      await tapOn(...purse(2, 2, 4));
      expect((await last()).state).toEqual({ taken: { purse: [60, 60, 10] } });

      const bank = vectorScene("tree", "coins-3-own-piggy-bank");
      await open({ scene: bank, mode: "child", language: "ru" });
      await learnerMoves(false);
      expect(await drawn(bar)).toBe(0);
      expect([...(await laid()).keys()]).toEqual([
        "holder-piggy",
        ...[1, 2, 3, 4, 5, 6].map((n) => `piggy.${n}`),
      ]);
    },
  );
});
