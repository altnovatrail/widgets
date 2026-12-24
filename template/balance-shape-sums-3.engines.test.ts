// Grade 3's lesson of shape sums on the panel of balance, in the engines, as the platform's host
// plays it: the riddle guessed by a tap on a number; the key, whose rows are added into the new row
// by a tap on each, then halved by the button its first step hides, no part of the task's moving
// from step to step; the fork's options played on the three rows already added; and the riddle's rows
// again, added, halved and one taken off. Every state is held to what the kind's rules give in Node,
// and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { balance } from "../kinds/balance/index.ts";
import type { Move } from "../kinds/balance/kind.ts";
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

const scene = (name: string) => vectorScene("balance", `shape-sums-3-${name}`);
const [riddle, key, fork, box] = [scene("riddle"), scene("key"), scene("fork"), scene("box")];

const numbers = (of: unknown) =>
  (of as { readonly box: readonly number[] }).box.map((n) => `number-${n}`);
const all: readonly Move[] = [{ join: 1 }, { join: 2 }, { join: 3 }];
const half: Move = { halve: true };

describe.each(engines())("grade 3's lesson of shape sums on balance in %s", (engine) => {
  const { tab, open, reply, states, view, hint, drawn, tapOn, words } = scenarios(
    "balance",
    engine,
    "keys",
  );

  // The task's rows, the place of the new one and the "?": what stands still, whatever is in it.
  const still = async () =>
    [...(await parts(tab()))].filter(([id]) => /^row-|^sum$|^halve$|^number-/.test(id));

  test(
    "adds the rows, halves them and takes one off by taps, no part of the task's moving",
    longest,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork, box },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: [...numbers(key), "halve"] },
            { scene: "key", moves: all, hidden: numbers(key) },
            { scene: "key", moves: [...all, half], hidden: ["halve"] },
            {
              scene: "fork",
              moves: all,
              hidden: [...numbers(fork), "halve"],
              fork: [
                { option: 0, move: { choose: 80 } },
                { option: 1, move: { join: 3 } },
                { option: 2, move: half },
              ],
            },
            { scene: "box", moves: [], hidden: numbers(box) },
          ],
        },
      });
      await tapOn("number-20");
      expect(await drawn("rect.mark.chosen")).toBe(1);

      // Ключ, step 1: the three rows tapped, one of them out and in again.
      await view({ step: 1 });
      expect(await words("text.sum-words")).toBe("the added rows go here");
      const empty = new Map(await still());
      expect(empty.has("halve")).toBe(false);
      await tapOn("row-1", "row-3", "row-3", "row-2", "row-3");
      expect(await drawn("circle.row-badge")).toBe(3);
      expect(await drawn("text.sum-words")).toBe(0);
      expect((await parts(tab())).has("sum-left-6")).toBe(true);
      for (const [id, place] of await still()) expect(place, id).toEqual(empty.get(id));

      // Step 2: the button, then a second tap that gives the half back, and the half again.
      await view({ step: 2 });
      for (const [id, place] of await still()) {
        if (id !== "halve") expect(place, id).toEqual(empty.get(id));
      }
      await tapOn("halve", "halve", "halve");
      expect(await drawn("rect.pill.halve.done")).toBe(1);
      expect((await parts(tab())).has("sum-left-4")).toBe(false);

      // Step 4: the number, beside one of each.
      await view({ step: 3 });
      await tapOn("number-8");
      expect((await hint(["row-1"], (await states()).length, 1))?.outcome).toBeDefined();

      // Развилка: each option played on the three rows added; the whole sum chooses its number, which
      // the step hides, so that a row taken out by the option before it is back.
      await view({ step: 4 });
      await view({ step: 4, option: 1 });
      expect(await drawn("circle.row-badge")).toBe(2);
      await view({ step: 4, option: 0 });
      expect(await drawn("circle.row-badge")).toBe(3);
      expect((await parts(tab())).has("sum-left-6")).toBe(true);
      expect(await drawn("rect.mark.chosen")).toBe(0);
      await view({ step: 4, option: 2 });
      expect((await parts(tab())).has("sum-left-4")).toBe(false);

      // Шкатулка: the lone star left by row 2 taken off the half.
      await view({ step: 5 });
      await tapOn("row-1", "row-2", "row-3", "halve", "row-2");
      const left = await parts(tab());
      expect([left.has("sum-left-1"), left.has("sum-left-2")]).toEqual([true, false]);

      const [guess, laid, tried, again] = [riddle, key, fork, box].map((s) => sceneOf(balance, s));
      if (!guess || !laid || !tried || !again) throw new Error("a scene is missing");
      const last = <T>(list: readonly T[]) => list.at(-1) as T;
      const taps: Move[] = [{ join: 1 }, { join: 3 }, { join: 3 }, { join: 2 }, { join: 3 }];
      const joined = last(statesOf(balance, laid, all));
      const halved = last(statesOf(balance, laid, [...all, half]));
      const pairs = last(statesOf(balance, tried, all));
      const sent = (await states()).map((m) => (m.params as { state: unknown }).state);
      expect(sent).toEqual([
        played(balance, guess, balance.start(guess), { choose: 20 }, at(0)),
        balance.start(laid),
        ...statesOf(balance, laid, taps),
        halved,
        joined,
        halved,
        played(balance, laid, halved, { choose: 8 }, at(0)),
        pairs,
        played(balance, tried, pairs, { join: 3 }, at(0)),
        played(balance, tried, pairs, { choose: 80 }, at(0)),
        played(balance, tried, pairs, half, at(0)),
        balance.start(again),
        ...statesOf(balance, again, [...all, half, { join: 2 }]),
      ]);
    },
  );

  test(
    "moves the new row by the tutor's handles and says in Russian why a tap is refused",
    slow,
    async () => {
      await open({ mode: "grown_up", language: "ru", scene: key });
      expect(await words("text.sum-words")).toBe("сюда складываются ряды");
      await tapOn("halve");
      expect(await words(".status")).toContain("Новый ряд пуст");
      const [one] = await reply({ version: 0, batch: 1 }, [
        { handle: "join", arguments: { row: 1 } },
      ]);
      expect(one?.result).toEqual({ outcome: "done", version: 1 });
      const [odd] = await reply({ version: 1, batch: 2 }, [{ handle: "halve" }]);
      expect(odd?.result).toEqual({ outcome: "refused", version: 1, reason: "not-even" });
      await tapOn("halve");
      expect(await words(".status")).toContain("не всё чётно");
      // The solver's numbers are written in the shapes of the new row too.
      const [told] = await reply({ version: 1, batch: 3 }, [{ handle: "show_values" }]);
      expect(told?.result).toEqual({ outcome: "done", version: 1 });
      expect(await drawn(".thing.value text.written")).toBe(9);
    },
  );
});
