// Grade 6's lesson of games on the panel of games, in the engines, as the platform's host plays it:
// the riddle's row, whose middle wins; the key on one ring, where the squares out are hinted, the
// partner is lit by the step's own move, its square covered and the game played to the end, and no
// square moves from step to step; the fork's three options, each the partner by another rule, red
// where the two touch; and the tasks of Сам, the partner tapped among them. The states themselves
// are the kind's in Node, its scene vectors; every message the widget sends is held to the protocol.
import { describe, expect, test } from "vitest";
import type { AnyMove } from "../kinds/games/modes.ts";
import { engines, parts } from "./harness.ts";
import { longest, scenarios, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("games", `games-6-${name}`);
const lit: AnyMove = { partner: { of: 3, by: "turn" } };

describe.each(engines())("grade 6's lesson of games on games in %s", (engine) => {
  const { tab, open, states, view, learnerMoves, undo, hint, drawn, tapOn, words } = scenarios(
    "games",
    engine,
  );
  // Before the first change the widget has sent no state: it stands at version 0.
  const last = async () =>
    ((await states()).at(-1)?.params ?? { version: 0 }) as { version: number; state?: unknown };
  const state = async () => (await last()).state;

  test(
    "wins by the middle and by the partner, lights the fork's partners and taps one",
    longest,
    async () => {
      const key = { scene: "key" };
      await open({
        mode: "child",
        segment: {
          scenes: {
            riddle: scene("riddle"),
            key: scene("key"),
            fork: scene("fork"),
            ring: scene("own-ring"),
            board: scene("own-board"),
          },
          steps: [
            { scene: "riddle", moves: [] },
            { ...key, moves: [], hidden: ["out"] },
            { ...key, moves: [lit] },
            { ...key, moves: [lit, { cover: 7 }] },
            {
              scene: "fork",
              moves: [],
              fork: [
                { option: 0, move: { partner: { of: 2, by: "upright" } } },
                { option: 1, move: { partner: { of: 2, by: "level" } } },
                { option: 2, move: { partner: { of: 2, by: "turn" } } },
              ],
            },
            { scene: "ring", moves: [] },
            { scene: "board", moves: [] },
          ],
        },
      });
      let batch = 0;
      const hinted = async (...ids: readonly string[]) => {
        const { version } = await last();
        batch += 1;
        expect(await hint(ids, version, batch)).toMatchObject({ outcome: "done" });
      };
      const boxes = async () => new Map(await parts(tab()));

      // Загадка: an end loses at once, the middle wins.
      await tapOn("square-1");
      expect(await words("text.turn")).toBe("No free square is left. You lose.");
      await undo();
      await tapOn("square-3");
      expect(await words("text.turn")).toBe("The other covered 1. Your turn.");

      // Ключ: the squares nobody may cover told by a hint alone while the step hides them.
      await view({ step: 1 });
      expect(await drawn(".square.out")).toBe(0);
      expect((await boxes()).has("out")).toBe(false);
      const first = await boxes();
      await hinted("square-2", "square-3", "square-4");
      await view({ step: 2 });
      expect(await words("text.turn")).toBe("The partner of 3 is 7.");
      expect(await drawn(".pair:not(.edge)")).toBe(2);
      expect(await drawn(".square.out")).toBe(3);
      for (const [id, { x, y }] of first) {
        expect((await boxes()).get(id)?.x, id).toBeCloseTo(x, 0);
        expect((await boxes()).get(id)?.y, id).toBeCloseTo(y, 0);
      }
      await tapOn("square-7");
      expect(await state()).toEqual({ child: [7], other: [1, 3], turn: "child", pair: [] });
      await undo();
      expect(await state()).toEqual({ child: [], other: [3], turn: "child", pair: [3, 7] });
      await view({ step: 3 });
      await hinted("square-5");
      await tapOn("square-5");
      expect(await state()).toEqual({ child: [5, 7], other: [1, 3], turn: "other", pair: [] });
      expect(await words("text.turn")).toBe("No free square is left. You win!");

      // Развилка: over either line the partner touches, by half a turn it does not.
      await learnerMoves(false);
      for (const [option, line, touch] of [
        [0, "The partner of 2 is 3: they touch!", 2],
        [1, "The partner of 2 is 6: they touch!", 2],
        [2, "The partner of 2 is 7.", 0],
      ] as const) {
        await view({ step: 4, option });
        expect(await words("text.turn")).toBe(line);
        expect(await drawn(".pair.touch")).toBe(touch);
      }

      // Сам: straight across a ring of twelve, and the partner of 3 tapped, a wrong one before it.
      await learnerMoves(true);
      await view({ step: 5 });
      await tapOn("square-9");
      expect(await state()).toEqual({ child: [9], other: [1, 3], turn: "child" });
      await view({ step: 6 });
      await tapOn("square-7");
      expect(await words("text.turn")).toBe("3 and 7 are lit: they touch!");
      await tapOn("square-6");
      expect(await state()).toEqual({ pair: [3, 6] });
    },
  );
});
