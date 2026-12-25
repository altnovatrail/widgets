// Grade 4's lesson of shape sums on the panel of balance, in the engines, as the platform's host plays
// it: the riddle guessed by a tap on a number; the key, whose rows are compared on a scene of their
// own, then the second tapped into the new one, the first taken off it and what is left shared by the
// button the step before hides, no part of the task's moving; the fork's options, a diamond's number
// supposed in both rows at once and its right one on clean rows; and the riddle's rows again. Every
// state is held to what the kind's rules give in Node, and every message the widget sends to the
// protocol.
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
const [riddle, key, fork, box] = [scene("riddle"), scene("key"), scene("fork"), scene("box")];

const numbers = (of: unknown) =>
  (of as { readonly box: readonly number[] }).box.map((n) => `number-${n}`);
const less: readonly Move[] = [{ join: 2 }, { join: 1 }];
const share: Move = { share: true };
const diamond = (number: number): Move => ({ suppose: { shape: "diamond", number } });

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
          scenes: { riddle, key_rows: key, key, fork, box },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key_rows", moves: [], hidden: [...numbers(key), "share"] },
            { scene: "key", moves: [], hidden: [...numbers(key), "share"] },
            { scene: "key", moves: less, hidden: numbers(key) },
            { scene: "key", moves: [...less, share], hidden: ["share"] },
            {
              scene: "fork",
              moves: [],
              hidden: numbers(fork),
              fork: [
                { option: 0, move: diamond(30) },
                { option: 1, move: { choose: 30 } },
                { option: 2, move: diamond(15) },
              ],
            },
            { scene: "fork", moves: [] },
            { scene: "box", moves: [], hidden: [...numbers(box), "share"] },
            { scene: "box", moves: less, hidden: ["share"] },
          ],
        },
      });
      await tapOn("number-16");

      // Ключ, step 2: row 1 first, which does not hold row 2; let go, then row 2 less row 1.
      await view({ step: 1 });
      await view({ step: 2 });
      expect(await words("text.sum-words")).toBe("new row");
      const empty = new Map(await still());
      await tapOn("row-1", "row-2", "row-1", "row-2", "row-1");
      expect(await drawn("circle.row-badge")).toBe(2);
      expect(await drawn("circle.row-badge.off")).toBe(1);
      const left = await parts(tab());
      expect([left.has("sum-left-4"), left.has("sum-left-5")]).toEqual([true, false]);
      for (const [id, place] of await still()) expect(place, id).toEqual(empty.get(id));

      // Step 3: the share, given back by a second tap, and taken again.
      await view({ step: 3 });
      for (const [id, place] of await still()) {
        if (id !== "share") expect(place, id).toEqual(empty.get(id));
      }
      await tapOn("share", "share", "share");
      expect(await drawn("rect.pill.halve.done")).toBe(1);
      expect((await parts(tab())).has("sum-left-2")).toBe(false);

      // Step 4: the number, beside one circle.
      await view({ step: 4 });
      await tapOn("number-30");

      // Развилка: 30 in every diamond breaks both rows, 15 too; after either the right option, a
      // number its step hides, shows the rows clean. Then the number, nothing chosen as it opens.
      await view({ step: 5 });
      for (const option of [0, 2]) {
        await view({ step: 5, option });
        expect(await drawn("rect.mark.break")).toBe(2);
        await view({ step: 5, option: 1 });
        for (const mark of ["break", "supposed", "chosen"]) {
          expect(await drawn(`rect.mark.${mark}`), mark).toBe(0);
        }
      }
      await view({ step: 6 });
      expect(await drawn("rect.mark.chosen")).toBe(0);
      await tapOn("number-20");

      // Шкатулка: two squares left, then the number of one.
      await view({ step: 7 });
      await tapOn("row-2", "row-1");
      expect((await parts(tab())).has("sum-left-3")).toBe(false);
      await view({ step: 8 });
      await tapOn("number-8");

      const [guess, laid, tried, again] = [riddle, key, fork, box].map((s) => sceneOf(balance, s));
      if (!guess || !laid || !tried || !again) throw new Error("a scene is missing");
      const last = <T>(list: readonly T[]) => list.at(-1) as T;
      const taps: Move[] = [{ join: 1 }, { join: 1 }, ...less];
      const taken = last(statesOf(balance, laid, less));
      const shared = last(statesOf(balance, laid, [...less, share]));
      const start = balance.start(tried);
      const picked = (move: Move) => played(balance, tried, start, move, at(0));
      const sent = (await states()).map((m) => (m.params as { state: unknown }).state);
      expect(sent).toEqual([
        played(balance, guess, balance.start(guess), { choose: 16 }, at(0)),
        // The rows compared, then the scene of the taps, the same rows under another name.
        balance.start(laid),
        balance.start(laid),
        ...statesOf(balance, laid, taps),
        shared,
        taken,
        shared,
        played(balance, laid, shared, { choose: 30 }, at(0)),
        start,
        picked(diamond(30)),
        picked({ choose: 30 }),
        picked(diamond(15)),
        picked({ choose: 30 }),
        start,
        picked({ choose: 20 }),
        balance.start(again),
        ...statesOf(balance, again, [...less, { choose: 8 }]),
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
