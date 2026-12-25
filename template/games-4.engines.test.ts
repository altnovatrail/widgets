// Grade 4's lesson of games on the panel of games, in the engines, as the platform's host plays it:
// the key on one scene of seven, whose first four steps hide the log and the buttons, so that a
// tap where a button stands begins no game, the bad numbers marked one a step, and whose last plays
// the game to its end; the fork's three options, each a first take supposed whole from eight, and
// its second step with the log hidden; and the riddle's heap played out in the box. No part of the
// key moves from step to step, and each hint is a call of highlight on parts its step shows. The
// states themselves are the kind's in Node, its scene vectors; every message the widget sends is
// held to the protocol.
import { describe, expect, test } from "vitest";
import type { Move } from "../kinds/games/kind.ts";
import { engines, type Placed, parts, quiet, tap, widgetFrame } from "./harness.ts";
import { longest, scenarios, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("games", `games-4-${name}`);
const marks: readonly Move[] = [{ mark: 3 }, { mark: 6 }];

describe.each(engines())("grade 4's lesson of games on games in %s", (engine) => {
  const { tab, open, states, view, learnerMoves, undo, hint, drawn, tapOn, words } = scenarios(
    "games",
    engine,
  );
  // Before the first change the widget has sent no state: it stands at version 0.
  const last = async () =>
    ((await states()).at(-1)?.params ?? { version: 0 }) as { version: number; state?: unknown };
  const state = async () => (await last()).state;
  const boxes = async () => new Map(await parts(tab()));
  const texts = async (selector: string) =>
    (await widgetFrame(tab())).locator(selector).allTextContents();

  test(
    "marks the bad numbers with no game to begin, wins from seven, supposes the fork's takes and wins from four",
    longest,
    async () => {
      const hidden = ["log", "take-1", "take-2"];
      const key = { scene: "key", hidden };
      await open({
        mode: "child",
        segment: {
          scenes: { key: scene("key"), fork: scene("fork"), box: scene("box") },
          steps: [
            { ...key, moves: [] },
            { ...key, moves: [] },
            { ...key, moves: marks.slice(0, 1) },
            { ...key, moves: marks },
            { scene: "key", moves: marks },
            {
              scene: "fork",
              moves: [],
              fork: [
                { option: 0, move: { suppose: 4 } },
                { option: 1, move: { suppose: 3 } },
                { option: 2, move: { suppose: 2 } },
              ],
            },
            { scene: "fork", moves: [{ mark: 5 }], hidden: ["log"] },
            { scene: "box", moves: [] },
          ],
        },
      });
      let batch = 0;
      const hinted = async (...ids: readonly string[]) => {
        const { version } = await last();
        batch += 1;
        expect(await hint(ids, version, batch)).toMatchObject({ outcome: "done" });
      };

      // Ключ: the numbers marked, and nothing to tap where the buttons will stand.
      await view({ step: 1 });
      const first = await boxes();
      expect([...first.keys()].filter((id) => /^(take|log|answer)/.test(id))).toEqual([]);
      expect(await drawn(".button")).toBe(0);
      await hinted("number-1", "number-2");
      await view({ step: 4 });
      const button = (await boxes()).get("take-1") as Placed;
      await view({ step: 1 });
      const { version } = await last();
      await tap(tab(), button);
      await quiet(tab());
      expect((await last()).version).toBe(version);
      await tapOn("number-3");
      expect(await state()).toEqual({ left: 7, turn: "child", bad: [3] });
      await view({ step: 2 });
      await hinted("number-3");
      await tapOn("number-6");
      expect(await state()).toEqual({ left: 7, turn: "child", bad: [3, 6] });
      await undo();
      expect(await state()).toEqual({ left: 7, turn: "child", bad: [3] });

      // The game: the buttons and the log come, and nothing there before has moved.
      await view({ step: 4 });
      const all = await boxes();
      for (const [id, { x, y }] of first) {
        expect(all.get(id)?.x, id).toBeCloseTo(x, 0);
        expect(all.get(id)?.y, id).toBeCloseTo(y, 0);
      }
      await tapOn("take-2");
      expect(await state()).toEqual({ left: 3, turn: "child", bad: [3, 6] });
      await undo();
      await tapOn("take-1");
      expect(await words("text.turn")).toBe("The other took 1. Your turn.");
      await tapOn("take-2", "take-2");
      expect(await state()).toEqual({ left: 0, turn: "other", bad: [3, 6] });
      expect(await words("text.turn")).toBe("The last move is yours. You win!");

      // Развилка: 4 gives the rest to the other, 3 wins by the bad 5, 2 leaves the 5 to the learner.
      await learnerMoves(false);
      await view({ step: 5 });
      expect(await drawn("text.num")).toBe(0);
      await view({ step: 5, option: 0 });
      expect(await texts("text.num")).toEqual(["4", "4", "4", "0"]);
      expect(await words("text.turn")).toBe("The other made the last move and wins.");
      await view({ step: 5, option: 1 });
      expect(await texts("text.num")).toEqual(["3", "5", "1", "4", "4", "0"]);
      expect(await words("text.turn")).toBe("The last move is yours. You win!");
      await view({ step: 5, option: 2 });
      expect(await texts("text.num")).toEqual(["2", "6", "1", "5"]);
      await view({ step: 6 });
      expect(await texts(".number-face.bad")).toEqual(["5"]);
      await hinted("number-3", "number-6");

      // Шкатулка: the greedy take loses at once, and 1, then the rest wins.
      await learnerMoves(true);
      await view({ step: 7 });
      await hinted("take-1", "take-2");
      await tapOn("take-2");
      expect(await state()).toEqual({ left: 0, turn: "child" });
      await undo();
      await tapOn("take-1", "take-2");
      expect(await state()).toEqual({ left: 0, turn: "other" });
    },
  );
});
