// Grade 4's lesson of views on the panel of solids, in the engines, as the platform's host plays it:
// its stages laid by view with the row of numbers and the button of the saw hidden where a step
// hides them, each hint of its data a call of highlight on its step's parts, no part of the key
// moving from step to step and nothing left to tap where the button stood, the block sawn by a tap to
// the very state the lesson writes, and the options of the key and the fork tinting the cubes they
// count. Every message the widget sends is held to the protocol.
import { describe, expect, test } from "vitest";
import type { Move, State } from "../kinds/solids/kind.ts";
import { engines, type Placed, parts, quiet, tap } from "./harness.ts";
import { longest, scenarios, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("solids", `views-4-${name}`);
const saw: Move = { saw: true };
const suppose = (painted: readonly number[], all?: true): Move => ({
  suppose: all === undefined ? { painted } : { painted, all },
});
const rest = { painted: {}, chosen: null, eye: null };

describe.each(engines())("grade 4's lesson of views on solids in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios(
    "solids",
    engine,
    "keys",
  );
  const last = async () => (await states()).at(-1)?.params as { version: number; state: State };
  const boxes = async () => new Map(await parts(tab()));

  test(
    "lays the stages by view, no part of the key moving, saws the block on one step alone and tints what an option counts",
    longest,
    async () => {
      const row = ["box"];
      const hidden = ["box", "saw"];
      await open({
        mode: "child",
        segment: {
          scenes: {
            riddle: lesson("riddle"),
            key: lesson("key"),
            none: lesson("key-none"),
            fork: lesson("fork"),
            box: lesson("box"),
          },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden, parts: ["cube-1-3-3"] },
            { scene: "key", moves: [], hidden },
            {
              scene: "key",
              moves: [],
              hidden,
              fork: [
                { option: 2, move: suppose([2]) },
                { option: 3, move: suppose([2, 3]) },
              ],
            },
            { scene: "key", moves: [], hidden: row },
            { scene: "none", moves: [saw], hidden },
            {
              scene: "fork",
              moves: [saw],
              hidden,
              fork: [
                { option: 0, move: suppose([1], true) },
                { option: 1, move: suppose([1]) },
              ],
            },
            { scene: "fork", moves: [saw], hidden },
            { scene: "box", moves: [], hidden },
            { scene: "box", moves: [saw], hidden },
          ],
        },
      });
      let batch = 0;
      const hinted = async (step: number, ...ids: readonly string[]) => {
        await view({ step });
        const { version } = await last();
        batch += 1;
        expect(await hint(ids, version, batch), `step ${step}`).toEqual({
          outcome: "done",
          version,
        });
        expect(await drawn(".mark.highlight"), `step ${step}`).toBeGreaterThan(0);
      };

      // Загадка: the cube whole with no button, a guess among four numbers.
      expect((await boxes()).has("saw")).toBe(false);
      await tapOn("box-8");
      expect((await last()).state).toEqual({ ...rest, chosen: "8" });

      // Ключ: the corner framed, then every part where it stood, the numbers and the button hidden.
      await hinted(1, "cube-1-3-3");
      // The frame runs along the cube's own faces, on one ground with the hint's mark, whose dashes
      // lie in the frame's gaps.
      expect(await drawn("path.mark.lesson")).toBe(1);
      expect(await drawn("path.mark.highlight.between")).toBe(1);
      expect(await drawn("path.mark-ground")).toBe(1);
      const first = await boxes();
      expect([first.has("box"), first.has("saw")]).toEqual([false, false]);
      expect(await drawn(".button")).toBe(0);
      await hinted(2, "cube-4-3-3");
      await hinted(3, "cube-4-3-2");
      await view({ step: 3, option: 2 });
      // The corners a learner adds, tinted beside the cubes between them.
      const two = await drawn(".cube-top.tinted, .cube-front.tinted, .cube-right.tinted");
      await view({ step: 3, option: 3 });
      expect(
        await drawn(".cube-top.tinted, .cube-front.tinted, .cube-right.tinted"),
      ).toBeGreaterThan(two);
      expect((await last()).state).toEqual({
        ...rest,
        supposed: { painted: [2, 3] },
        sawn: false,
      });

      await hinted(4, "saw");
      const fourth = await boxes();
      for (const [id, part] of first) expect(fourth.get(id), id).toEqual(part);
      const button = fourth.get("saw") as Placed;
      await tapOn("saw");
      expect((await last()).state).toEqual({ ...rest, supposed: null, sawn: true });
      expect(await words(".button-face")).toBe("Put together");
      expect((await boxes()).has("cube-2-2-2")).toBe(true);

      await hinted(5, "layer-2");
      const { version } = await last();
      expect(await drawn(".button")).toBe(0);
      await tap(tab(), button);
      await quiet(tab());
      expect((await last()).version).toBe(version);
      expect((await last()).state).toEqual({ ...rest, sawn: true });

      // Развилка: sawn from the start, the six a learner counts and the nine there are.
      await hinted(6, "layer-1");
      expect(await drawn(".tint-edge")).toBe(0);
      await view({ step: 6, option: 0 });
      expect(await drawn(".tint-edge")).toBe(6);
      await view({ step: 6, option: 1 });
      expect(await drawn(".tint-edge")).toBe(9);
      await hinted(7, "layer-3", "layer-2", "layer-1");
      expect(await drawn(".tint-edge")).toBe(0);

      // Шкатулка: the riddle's cube whole, then sawn, in one room.
      await hinted(8, "layer-2");
      expect((await last()).state).toEqual({ ...rest, sawn: false });
      const whole = await tab().locator("#widget iframe").boundingBox();
      await hinted(9, "layer-2");
      expect((await last()).state).toEqual({ ...rest, sawn: true });
      expect(await tab().locator("#widget iframe").boundingBox()).toEqual(whole);
    },
  );
});
