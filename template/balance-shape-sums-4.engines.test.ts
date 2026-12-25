// Grade 4's lesson of shape sums on the panel of balance, in the engines, as the platform's host plays
// it: the riddle guessed by a tap on a number; the key, whose second row is tapped into the new one,
// the first taken off it and what is left shared by the button its first step hides, no part of the
// task's moving; and the fork's options, a triangle's number supposed in both rows at once. Every state
// is held to what the kind's rules give in Node, and every message the widget sends to the protocol.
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

const scene = (name: string) => vectorScene("balance", `shape-sums-4-${name}`);
const [riddle, key, fork] = [scene("riddle"), scene("key"), scene("fork")];

const numbers = (of: unknown) =>
  (of as { readonly box: readonly number[] }).box.map((n) => `number-${n}`);
const less: readonly Move[] = [{ join: 2 }, { join: 1 }];
const share: Move = { share: true };
const triangle = (number: number): Move => ({ suppose: { shape: "triangle", number } });

describe.each(engines())("grade 4's lesson of shape sums on balance in %s", (engine) => {
  const { tab, open, reply, states, view, drawn, tapOn, words } = scenarios(
    "balance",
    engine,
    "keys",
  );

  // The task's rows, the place of the new one and the "?": what stands still, whatever is in it.
  const still = async () =>
    [...(await parts(tab()))].filter(([id]) => /^row-|^sum$|^share$/.test(id));

  test(
    "takes a row off a row and shares what is left by taps, no part of the task's moving",
    longest,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: [...numbers(key), "share"] },
            { scene: "key", moves: less, hidden: numbers(key) },
            { scene: "key", moves: [...less, share], hidden: ["share"] },
            {
              scene: "fork",
              moves: [],
              hidden: numbers(fork),
              fork: [
                { option: 0, move: triangle(30) },
                { option: 1, move: triangle(20) },
              ],
            },
          ],
        },
      });
      await tapOn("number-16");

      // Ключ, step 1: row 1 first, which does not hold row 2; let go, then row 2 less row 1.
      await view({ step: 1 });
      expect(await words("text.sum-words")).toBe("new row");
      const empty = new Map(await still());
      await tapOn("row-1", "row-2", "row-1", "row-2", "row-1");
      expect(await drawn("circle.row-badge")).toBe(2);
      expect(await drawn("circle.row-badge.off")).toBe(1);
      const left = await parts(tab());
      expect([left.has("sum-left-4"), left.has("sum-left-5")]).toEqual([true, false]);
      for (const [id, place] of await still()) expect(place, id).toEqual(empty.get(id));

      // Step 2: the share, given back by a second tap, and taken again.
      await view({ step: 2 });
      for (const [id, place] of await still()) {
        if (id !== "share") expect(place, id).toEqual(empty.get(id));
      }
      await tapOn("share", "share", "share");
      expect(await drawn("rect.pill.halve.done")).toBe(1);
      expect((await parts(tab())).has("sum-left-2")).toBe(false);

      // Step 3: the number, beside one circle.
      await view({ step: 3 });
      await tapOn("number-24");

      // Развилка: 30 in every triangle breaks both rows, 20 none.
      await view({ step: 4 });
      await view({ step: 4, option: 0 });
      expect(await drawn("rect.mark.break")).toBe(2);
      await view({ step: 4, option: 1 });
      expect(await drawn("rect.mark.break")).toBe(0);
      expect(await drawn("rect.mark.supposed")).toBe(6);

      const [guess, laid, tried] = [riddle, key, fork].map((s) => sceneOf(balance, s));
      if (!guess || !laid || !tried) throw new Error("a scene is missing");
      const taps: Move[] = [{ join: 1 }, { join: 1 }, ...less];
      const taken = statesOf(balance, laid, less).at(-1);
      const shared = statesOf(balance, laid, [...less, share]).at(-1);
      if (taken === undefined || shared === undefined) throw new Error("no state");
      const start = balance.start(tried);
      const sent = (await states()).map((m) => (m.params as { state: unknown }).state);
      expect(sent).toEqual([
        played(balance, guess, balance.start(guess), { choose: 16 }, at(0)),
        balance.start(laid),
        ...statesOf(balance, laid, taps),
        shared,
        taken,
        shared,
        played(balance, laid, shared, { choose: 24 }, at(0)),
        start,
        played(balance, tried, start, triangle(30), at(0)),
        played(balance, tried, start, triangle(20), at(0)),
      ]);
    },
  );

  test(
    "takes a row off by the tutor's handles and says in Russian why a tap is refused",
    slow,
    async () => {
      await open({ mode: "grown_up", language: "ru", scene: key });
      expect(await words("text.sum-words")).toBe("новый ряд");
      expect(await words("text.halve-words")).toBe("Поделить");
      const [one] = await reply({ version: 0, batch: 1 }, [
        { handle: "join", arguments: { row: 1 } },
      ]);
      expect(one?.result).toEqual({ outcome: "done", version: 1 });
      await tapOn("row-2");
      expect(await words(".status")).toContain("Этот ряд не вычесть");
      await tapOn("share");
      expect(await words(".status")).toContain("разные фигуры");
      const [bad] = await reply({ version: 1, batch: 2 }, [{ handle: "share" }]);
      expect(bad?.result).toEqual({ outcome: "refused", version: 1, reason: "two-shapes" });
      const [told] = await reply({ version: 1, batch: 3 }, [{ handle: "show_values" }]);
      expect(told?.result).toEqual({ outcome: "done", version: 1 });
    },
  );
});
