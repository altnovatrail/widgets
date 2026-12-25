// Grade 4's lesson of games on the panel of games, in the engines, as the platform's host plays it:
// the riddle's first move from four; the key on one scene of eight, whose first step marks one bad
// number, whose second shows the log hidden and the other bad number marked, whose third takes the
// first move and whose last plays the game to its end; and the fork's two options, each a first
// take supposed whole from ten, ending at the number one of the two is left with. The states
// themselves are the kind's in Node, its scene vectors; every message the widget sends is held to
// the protocol.
import { describe, expect, test } from "vitest";
import type { Move } from "../kinds/games/kind.ts";
import { engines, parts, widgetFrame } from "./harness.ts";
import { longest, scenarios, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("games", `games-${name}`);
const [riddle, key, fork] = [scene("riddle-4"), scene("heap-8"), scene("fork-10")];
const marks: readonly Move[] = [{ mark: 3 }, { mark: 6 }];

describe.each(engines())("grade 4's lesson of games on games in %s", (engine) => {
  const { tab, open, states, view, learnerMoves, undo, hint, drawn, tapOn, words } = scenarios(
    "games",
    engine,
  );
  const last = async () => (await states()).at(-1)?.params as { version: number; state: unknown };
  const state = async () => (await last()).state;
  const texts = async (selector: string) =>
    (await widgetFrame(tab())).locator(selector).allTextContents();

  test(
    "takes from four, marks the bad numbers of eight, wins the game and supposes the fork's takes",
    longest,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: ["log"] },
            { scene: "key", moves: marks.slice(0, 1), hidden: ["log"] },
            { scene: "key", moves: marks },
            { scene: "key", moves: [...marks, { take: 2 }] },
            {
              scene: "fork",
              moves: [],
              fork: [
                { option: 0, move: { suppose: 3 } },
                { option: 1, move: { suppose: 2 } },
              ],
            },
          ],
        },
      });

      // Загадка: two loses at once, the other taking the last; one leaves three.
      await tapOn("take-2");
      expect(await state()).toEqual({ left: 0, turn: "child" });
      await undo();
      await tapOn("take-1");
      expect(await state()).toEqual({ left: 2, turn: "child" });

      // Ключ: a number marked on the table, the log not there yet, its room given back.
      await view({ step: 1 });
      expect((await parts(tab())).has("log")).toBe(false);
      const stood = await parts(tab());
      await tapOn("number-3");
      expect(await state()).toMatchObject({ bad: [3] });
      await view({ step: 2 });
      await tapOn("number-6");
      expect(await state()).toEqual({ left: 8, turn: "child", bad: [3, 6] });

      // The first move and the game, the numbers marked still there and nothing moved.
      await view({ step: 3 });
      for (const [id, { y }] of await parts(tab())) {
        if (stood.has(id)) expect(y, id).toBeCloseTo(stood.get(id)?.y ?? 0, 0);
      }
      await tapOn("take-2");
      expect(await words("text.turn")).toBe("The other took 1. Your turn.");
      await view({ step: 4 });
      await tapOn("take-2", "take-2");
      expect(await state()).toEqual({ left: 0, turn: "other", bad: [3, 6] });
      expect(await words("text.turn")).toBe("The last move is yours. You win!");

      // Развилка: 3 leaves the learner at 4, 2 leaves the other at 8 and then at 4.
      await learnerMoves(false);
      await view({ step: 5 });
      expect(await drawn("text.num")).toBe(0);
      await view({ step: 5, option: 0 });
      expect(await texts("text.num")).toEqual(["3", "7", "3", "4"]);
      expect(await words("text.turn")).toBe("The other took 3. Your turn.");
      await view({ step: 5, option: 1 });
      expect(await texts("text.num")).toEqual(["2", "8", "1", "7", "3", "4"]);
      expect(await words("text.turn")).toBe("You took 3. The other's turn.");
      const { version } = await last();
      expect(await hint(["number-4"], version, version + 50)).toMatchObject({ outcome: "done" });
    },
  );
});
