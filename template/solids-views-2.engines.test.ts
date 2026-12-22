// Grade 2's lesson of views on the panel of solids, in the engines, as the platform's host plays
// it: its stages laid by view with the row of options hidden where a step hides it, each hint of
// its data a call of highlight on its step's parts, the plan given beside two grids of three
// columns by five squares painted by taps to the very states the lesson writes, no part shown
// moving from step to step of the key, and the fork's options played out as looks. Every message
// the widget sends is held to the protocol.
import { describe, expect, test } from "vitest";
import type { Move } from "../kinds/solids/kind.ts";
import { engines, parts } from "./harness.ts";
import { longest, scenarios, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("solids", `views-2-${name}`);
const squares = (heights: readonly number[]) =>
  heights.flatMap((h, i) => Array.from({ length: h }, (_, level) => `${i + 1}-${level + 1}`));
const left = squares([4, 3, 5]);
const right = squares([5, 3, 4]);
const looks = ["front", "left", "back"] as const;

describe.each(engines())("grade 2's lesson of views on solids in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("solids", engine, "keys");
  const last = async () =>
    (await states()).at(-1)?.params as { version: number; state: { eye: string | null } };

  test(
    "lays the stages by view, no part of the key moving, and takes the taps to the states the lesson writes",
    longest,
    async () => {
      const box = ["box"];
      await open({
        mode: "child",
        segment: {
          scenes: {
            riddle: lesson("riddle"),
            key: lesson("key"),
            right: lesson("key-from-the-right"),
            fork: lesson("fork"),
          },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: box },
            { scene: "key", moves: [], hidden: box },
            {
              scene: "key",
              moves: left.map((square): Move => ({ paint: `view-left-${square}` })),
              hidden: ["box-e"],
            },
            { scene: "right", moves: [], hidden: box },
            {
              scene: "fork",
              moves: [],
              fork: looks.map((look, option) => ({ option, move: { look } })),
            },
            { scene: "riddle", moves: [], hidden: box },
          ],
        },
      });
      let batch = 0;
      const hinted = async (step: number, ids: readonly string[]) => {
        await view({ step });
        const { version } = await last();
        batch += 1;
        expect(await hint(ids, version, batch), `step ${step}`).toEqual({
          outcome: "done",
          version,
        });
        expect(await drawn("rect.mark.highlight"), `step ${step}`).toBe(ids.length);
      };
      const boxes = async () => new Map(await parts(tab()));

      // Загадка: a guess among three pictures.
      await tapOn("box-b");
      expect((await last()).state).toEqual({ painted: {}, chosen: "b", eye: null });

      // Ключ: the plan's rows ringed by the hints of steps 1 and 2; Bo's view painted by taps from
      // its last column.
      await hinted(1, ["plan-back-1", "plan-back-2", "plan-back-3"]);
      const first = await boxes();
      expect(first.has("box")).toBe(false);
      await hinted(2, ["plan-middle-1", "plan-middle-2", "plan-middle-3"]);
      await tapOn(...[...left].reverse().map((square) => `view-left-${square}`));
      expect(JSON.stringify((await last()).state)).toBe(
        JSON.stringify({ painted: { left }, chosen: null, eye: null }),
      );
      // Step 3 stands on the state painted, four pictures shown; step 4 lays Bo's view as given and
      // the grid from the right in the room kept for it.
      await hinted(3, ["arrow"]);
      const third = await boxes();
      expect(["box-a", "box-d", "box-e"].map((id) => third.has(id))).toEqual([true, true, false]);
      await hinted(4, ["view-left"]);
      const fourth = await boxes();
      for (const [id, part] of first) {
        expect(third.get(id), id).toEqual(part);
        expect(fourth.get(id), id).toEqual(part);
      }
      await tapOn(...[...right].reverse().map((square) => `view-right-${square}`));
      expect(JSON.stringify((await last()).state)).toBe(
        JSON.stringify({ painted: { right }, chosen: null, eye: null }),
      );

      // Развилка: each option a look, the first column ringed on both views but from behind.
      await hinted(5, ["view-ben"]);
      for (const [option, rings] of [2, 2, 0].entries()) {
        await view({ step: 5, option });
        expect((await last()).state.eye).toBe(looks[option]);
        expect(await drawn("rect.ring"), String(option)).toBe(rings);
      }

      // Шкатулка: the riddle's building again, its options hidden while a stack is tapped.
      await hinted(6, ["arrow"]);
      expect((await boxes()).has("box-b")).toBe(false);
    },
  );
});
