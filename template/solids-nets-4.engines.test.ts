// Grade 4's lesson of nets on the panel of solids, in the engines, as the platform's host plays it:
// its stages laid by view with the row of numbers and the two buttons hidden where a step hides
// them, their room kept, so that no part of the key but the die moves from step to step and nothing
// is left to tap; each hint of its data a call of highlight on its step's parts, its mark along the
// face or the square itself; the die rolled by a tap to the very states the lesson writes, the right
// one and the wrong ones; and the options of the key, the fork and the box rolling the die or laying
// a wrong one on the next square. Every message the widget sends is held to the protocol.
import { describe, expect, test } from "vitest";
import type { Move, State } from "../kinds/solids/kind.ts";
import { engines, type Placed, parts, quiet, tap } from "./harness.ts";
import { longest, scenarios, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("solids", `nets-4-${name}`);
const roll = (square: number): Move => ({ roll: square });
const die = (top: number, front: number): Move => ({ suppose: { top, front } });
const lowest = (dots: number): Move => ({ suppose: { face: "bottom", dots } });
const fork = (...moves: readonly Move[]) => moves.map((move, option) => ({ option, move }));
const rest = { painted: {}, chosen: null, eye: null };
const on = (square: number, supposed: State["supposed"] = null) => ({ ...rest, supposed, square });

describe.each(engines())("grade 4's lesson of nets on solids in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("solids", engine, "keys");
  const last = async () => (await states()).at(-1)?.params as { version: number; state: State };
  const boxes = async () => new Map(await parts(tab()));

  test(
    "lays the stages by view, nothing of the key moving but the die, rolls it on one step alone and lays what each option rolls or supposes",
    longest,
    async () => {
      const buttons = ["roll-back", "roll"];
      const hidden = ["box", ...buttons];
      const lowestPicks = [6, 4, 3].map(lowest);
      const secondPicks = [die(1, 2), die(3, 2), roll(3)];
      const lastPicks = [die(5, 6), die(1, 5), roll(4)];
      const firstOfFork = [die(2, 1), die(1, 5), roll(2)];
      const endOfFork = [die(4, 6), die(2, 6), roll(3)];
      await open({
        mode: "child",
        segment: {
          scenes: {
            riddle: lesson("riddle"),
            rolled: lesson("key-rolled"),
            key: lesson("key"),
            lowest: lesson("key-lowest"),
            last: lesson("key-last"),
            first: lesson("fork-first"),
            fork: lesson("fork"),
          },
          steps: [
            { scene: "riddle", moves: [], hidden: buttons },
            { scene: "rolled", moves: [], hidden: ["box"] },
            { scene: "key", moves: [roll(2)], hidden },
            { scene: "lowest", moves: [roll(2)], hidden, fork: fork(...lowestPicks) },
            { scene: "key", moves: [roll(2)], hidden, fork: fork(...secondPicks) },
            { scene: "last", moves: [roll(2), roll(3)], hidden, fork: fork(...lastPicks) },
            { scene: "first", moves: [], hidden, fork: fork(...firstOfFork) },
            { scene: "fork", moves: [roll(2)], hidden, fork: fork(...endOfFork) },
            { scene: "riddle", moves: [], hidden, fork: fork(roll(2)) },
            { scene: "riddle", moves: [roll(2)], hidden },
          ],
        },
      });
      let batch = 0;
      const hinted = async (step: number, id: string, mark: string, option?: number) => {
        await view(option === undefined ? { step } : { step, option });
        const { version } = await last();
        batch += 1;
        expect(await hint([id], version, batch), `step ${step}`).toEqual({
          outcome: "done",
          version,
        });
        expect(await drawn(".mark.highlight"), `step ${step}`).toBe(1);
        expect(await drawn(`${mark}.mark.highlight`), `step ${step}`).toBe(1);
      };
      // Each option of a step, the die it leaves and how many faces it rings.
      const picks = async (step: number, stands: readonly (readonly [object, number])[]) => {
        for (const [option, [state, rings]] of stands.entries()) {
          await view({ step, option });
          expect((await last()).state, `step ${step}, option ${option}`).toEqual(state);
          expect(await drawn(".ring"), `step ${step}, option ${option}`).toBe(rings);
        }
      };
      const still = async () => {
        const all = [...(await boxes())];
        return all.filter(([id]) => !/^die|^roll/.test(id));
      };

      // Загадка: a guess among four numbers, and no button that shows the answer.
      expect(await drawn(".button")).toBe(0);
      expect((await boxes()).has("roll")).toBe(false);
      await tapOn("box-3");
      expect((await last()).state).toEqual({ ...rest, chosen: "3", square: 1 });
      await hinted(0, "track-2", "path");

      // Ключ: the die rolled by its button, too far and back, to the state of the first step.
      await hinted(1, "roll", "rect");
      const first = await still();
      const button = (await boxes()).get("roll") as Placed;
      for (const [id, square] of [
        ["roll", 2],
        ["roll", 3],
        ["roll", 4],
        ["roll-back", 3],
        ["roll-back", 2],
      ] as const) {
        await tapOn(id);
        expect((await last()).state).toEqual(on(square));
      }

      // The other steps have no button, and a tap where it stood rolls nothing.
      await view({ step: 2 });
      expect((await last()).state).toEqual(on(2));
      expect(await still()).toEqual(first);
      expect(await drawn(".button")).toBe(0);
      const { version } = await last();
      await tap(tab(), button);
      await quiet(tab());
      expect((await last()).version).toBe(version);

      await hinted(3, "die-top", "path");
      expect(await still()).toEqual(first);
      const dots = (n: number) => on(2, { face: "bottom", dots: n });
      await picks(3, [
        [dots(6), 2],
        [dots(4), 2],
        [dots(3), 0],
      ]);
      // The hint's mark beside a ring lies on no ground, which would cover the ring.
      await hinted(3, "die-top", "path", 0);
      expect([await drawn(".ring"), await drawn(".mark-ground")]).toEqual([2, 0]);
      await hinted(4, "track-3", "path");
      expect((await last()).state).toEqual(on(2));
      expect(await still()).toEqual(first);
      await picks(4, [
        [on(2, { top: 1, front: 2 }), 2],
        [on(2, { top: 3, front: 2 }), 2],
        [on(3), 0],
      ]);
      // The die covers the square behind it, whose mark is then the ring round its box.
      await hinted(5, "track-4", "rect");
      expect(await still()).toEqual(first);
      await picks(5, [
        [on(3, { top: 5, front: 6 }), 2],
        [on(3, { top: 1, front: 5 }), 2],
        [on(4), 0],
      ]);

      // Развилка: another die, its track turning; the wrong dice over it, faded.
      await hinted(6, "track-2", "path");
      const turning = await still();
      await picks(6, [
        [on(1, { top: 2, front: 1 }), 2],
        [on(1, { top: 1, front: 5 }), 2],
        [on(2), 0],
      ]);
      await hinted(7, "track-3", "path");
      expect(await still()).toEqual(turning);
      await picks(7, [
        [on(2, { top: 4, front: 6 }), 2],
        [on(2, { top: 2, front: 6 }), 2],
        [on(3), 0],
      ]);

      // Шкатулка: the riddle's die, its numbers hidden too, then rolled.
      await hinted(8, "die-right", "path");
      expect(await drawn(".button")).toBe(0);
      await picks(8, [[{ ...rest, square: 2 }, 0]]);
      await view({ step: 9 });
      expect((await last()).state).toEqual({ ...rest, square: 2 });
    },
  );
});
