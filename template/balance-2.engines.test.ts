// The lesson of balance that swaps things on level balances and counts them, in the engines, as the
// platform's host plays it: the riddle answered by a tap on a number; the key, its first step hiding
// the "?" whole with its room kept, its steps' states laid by touch on the balances and sent as the
// very JSON the lesson expects; the taps that are no move answered in words under the panel; the
// fork's three ways to take some off, two of them supposed on one pan, played by its options; and
// the riddle played again by swaps, a swap taken back by the bar and by the handle. Every state is
// held to what the kind's rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { balance } from "../kinds/balance/index.ts";
import type { Move } from "../kinds/balance/kind.ts";
import type { Weighed } from "../kinds/balance/level.ts";
import { engines, parts, played } from "./harness.ts";
import {
  at,
  longest,
  scenarios,
  sceneOf,
  slow,
  statesOf,
  vectorScene,
} from "./scenarios.engines.ts";

const riddle = vectorScene("balance", "balance-2-riddle");
const key = vectorScene("balance", "balance-2-key");
const fork = vectorScene("balance", "balance-2-fork");
const box = vectorScene("balance", "balance-2-box");
const own = vectorScene("balance", "balance-2-own-lorry-buses-cars");

const swap = (thing: string, by: number): Move => ({ swap: thing, balance: "?", by });
// One watermelon of the "?" swapped all the way, as steps 3 and 4 of the key lay it.
const one = [swap("watermelon", 1), swap("pineapple", 2)];
// The fork's options, in the order the lesson shows them.
const picks: readonly Move[] = [
  { suppose: { take: "kiwi", from: "left", balance: 1, count: 6 } },
  { off: "kiwi", balance: 1, count: 6 },
  { suppose: { put: "kiwi", on: "right", balance: 1, count: 6 } },
];

describe.each(engines())("the lesson of level balances in %s", (engine) => {
  const { tab, open, reply, states, undo, view, hint, drawn, tapOn, words } = scenarios(
    "balance",
    engine,
  );
  const said = () => words("p.bar-said");
  /** The right pan of the "?" as the widget last sent it. */
  const asked = async () => {
    const sent = (await states()).at(-1)?.params as { state: Weighed } | undefined;
    return JSON.stringify(sent?.state.asked);
  };

  test(
    "answers the riddle by a tap, keeps the room of the \"?\" hidden, lays the key's states by touch, says a tap that is no move, and plays the fork's options",
    longest,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: ["asked"] },
            { scene: "key", moves: [] },
            { scene: "key", moves: one },
            { scene: "key", moves: one },
            { scene: "fork", moves: [], fork: picks.map((move, option) => ({ option, move })) },
            { scene: "fork", moves: [] },
          ],
        },
      });
      await tapOn("number-4");
      expect(await drawn("rect.mark.chosen")).toBe(1);

      // Step 1: the "?" is no part, and its room stays, so the next view moves nothing.
      await view({ step: 1 });
      const before = await parts(tab());
      expect([...before.keys()].some((id) => id.startsWith("asked"))).toBe(false);
      expect((await hint(["asked-right"], 2, 1))?.outcome).toBe("refused");
      expect((await hint(["b2-left-pineapple"], 2, 2))?.outcome).toBe("done");
      await tapOn("b1-left-watermelon");
      expect(await said()).toBe("");
      const height = await tab()
        .locator("#widget iframe")
        .evaluate((el) => el.clientHeight);
      await view({ step: 2 });
      expect(
        await tab()
          .locator("#widget iframe")
          .evaluate((el) => el.clientHeight),
      ).toBe(height);
      const after = await parts(tab());
      for (const [id, place] of before) expect(after.get(id), id).toEqual(place);

      // Step 2: a balance tapped first, another thing and a balance where the thing is not alone
      // are said; the taps of the learner swap one watermelon all the way.
      await tapOn("b1-left-watermelon");
      expect(await said()).toBe("Start on the “?” balance: tap a thing on its right pan.");
      await tapOn("asked-right-watermelon-1", "b2-left-pineapple");
      expect(await said()).toBe("Now tap the same thing where it lies alone on a balance.");
      await tapOn("b1-left-watermelon", "asked-right-pineapple", "b1-right-pineapple");
      expect(await said()).toBe("On balance 1 the pan holds more than the pineapple.");
      await tapOn("b2-left-pineapple");
      expect(await said()).toBe("");
      expect(await asked()).toBe('[{"thing":"orange","count":9},{"thing":"watermelon","count":1}]');

      // Step 3 opens on the pan step 2 left, a number of it no move; step 4 on the same pan.
      const left = (await states()).length;
      await view({ step: 3 });
      await tapOn("number-9");
      await view({ step: 4 });
      expect(await states()).toHaveLength(left);
      expect((await hint(["asked-right"], 4, 3))?.outcome).toBe("done");
      await tapOn("asked-right-watermelon", "b1-left-watermelon");
      await tapOn("asked-right-pineapple", "b2-left-pineapple");
      expect(await asked()).toBe('[{"thing":"orange","count":18}]');

      // The fork: some off one pan, or put on one, tips the balance; the same off both keeps it.
      const tips = [1, 0, 1];
      for (const [option, breaks] of tips.entries()) {
        await view({ step: 5, option });
        expect(await drawn("rect.mark.break"), String(option)).toBe(breaks);
      }
      // Its second step asks the count on the scene's first state.
      await view({ step: 6 });
      expect(await drawn("rect.mark.break")).toBe(0);

      const [guess, laid, tried] = [riddle, key, fork].map((scene) => sceneOf(balance, scene));
      if (!guess || !laid || !tried) throw new Error("a scene is missing");
      const swaps = statesOf(balance, laid, [...one, ...one]);
      const start = balance.start(tried);
      const sent = (await states()).map((m) => m.params) as { state: unknown; event: unknown }[];
      expect(sent.map((m) => m.state)).toEqual([
        played(balance, guess, balance.start(guess), { choose: 4 }, at(0)),
        balance.start(laid),
        ...swaps,
        ...picks.map((move) => played(balance, tried, start, move, at(0))),
        start,
      ]);
      expect(sent.slice(2, 6).map((m) => m.event)).toEqual(
        [...one, ...one].map((move) => ({ by: "learner", move })),
      );
    },
  );

  test(
    "takes a swap back by the bar and by the tutor's handle, and rings the answer's number",
    slow,
    async () => {
      const scene = sceneOf(balance, box);
      await open({ scene: box, mode: "grown_up" });
      const [first, second] = statesOf(balance, scene, [swap("melon", 1), swap("pear", 2)]);
      await tapOn("asked-right-melon", "b1-left-melon", "asked-right-pear", "b2-left-pear");
      await undo();
      const [back] = await reply({ version: 3, batch: 1 }, [{ handle: "undo" }]);
      expect(back?.result).toEqual({ outcome: "done", version: 4 });
      const sent = (await states()).map((m) => (m.params as { state: unknown }).state);
      expect(sent).toEqual([first, second, first, balance.start(scene)]);
      const [answer] = await reply({ version: 4, batch: 2 }, [{ handle: "show_answer" }]);
      expect(answer?.result).toEqual({ outcome: "done", version: 4 });
      expect(await drawn("rect.mark.answer")).toBe(1);
    },
  );

  test(
    "says in Russian why a tap is no move, on a task of the stage solved alone",
    slow,
    async () => {
      await open({ scene: own, mode: "child", language: "ru" });
      await tapOn("b1-left-lorry");
      expect(await said()).toBe("Начните с весов «?»: коснитесь вещи на их правой чаше.");
      await tapOn("asked-right-lorry", "b1-left-lorry", "asked-right-bus-1", "b1-right-bus-1");
      expect(await said()).toBe("На весах 1 их 2, а не одна вещь.");
      expect(await states()).toHaveLength(1);
    },
  );
});
