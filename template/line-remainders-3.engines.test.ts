// Grade 3's lesson of remainders on line, in the engines, as the platform's host plays it: its
// stages laid by view — the riddle's stickers, the key's row of fruit with its options hidden until
// the last step, the fork's options a place supposed each and its second step, the last stage's two
// steps —, the sign that the row goes on standing on each, and no place moving between the steps.
// The program puts the steps' marks, so the learner's one move on the widget is the riddle's guess.
// Every message the widget sends is held to the protocol. A file apart from the other scenarios of
// line, so that Vitest's workers play it beside them.
import { describe, expect, test } from "vitest";
import { line } from "../kinds/line/index.ts";
import type { Move, Scene } from "../kinds/line/kind.ts";
import { engines, type Placed, parts, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(line, given);
const vector = (name: string) => vectorScene("line", `remainders-3-${name}`);
const scenes = {
  riddle: vector("riddle"),
  key: vector("key"),
  fork: vector("fork"),
  fork_next: vector("fork-next"),
  box: vector("box"),
};
const hidden = ["box"];
const suppose = (place: number): Move => ({ suppose: { at: place } });

describe.each(engines())("grade 3's lesson of remainders on line in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, learnerMoves } = scenarios("line", engine);
  const boxesOf = (laid: ReadonlyMap<string, Placed>, ids: readonly string[]) =>
    ids.map((id) => {
      const part = laid.get(id);
      if (part === undefined) throw new Error(`no part ${id}`);
      return part;
    });
  const row = Array.from({ length: 10 }, (_, i) => String(i + 1));

  test(
    "lays its stages by view, the row still and going on from the key to the fork",
    slow,
    async () => {
      const tried = [1, 3, 5];
      const ready = await open({
        mode: "child",
        segment: {
          scenes,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden },
            { scene: "key", moves: [] },
            {
              scene: "fork",
              moves: [],
              hidden,
              fork: tried.map((place, option) => ({ option, move: suppose(place) })),
            },
            { scene: "fork_next", moves: [] },
            { scene: "box", moves: [], hidden },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "line", version: 0 });

      // Загадка: the guess is a tap on a number.
      expect(await drawn("circle.onward")).toBe(3);
      await tapOn("box-n37");

      // Ключ: the row alone, then the options under it, and nothing over them moves.
      await learnerMoves(false);
      await view({ step: 1 });
      const first = await parts(tab());
      expect(first.has("box-lemon")).toBe(false);
      for (const { width, height } of boxesOf(first, row)) {
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
      expect(await hint(row.slice(0, 5), 2, 1)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("path.mark-outline.highlight")).toBe(1);
      await view({ step: 2 });
      const second = await parts(tab());
      expect(boxesOf(second, row)).toEqual(boxesOf(first, row));
      boxesOf(second, ["box-apple", "box-banana", "box-kiwi", "box-lemon", "box-pear"]);

      // Развилка: the row goes on with no goal to say it, and each option rings its place.
      await view({ step: 3 });
      expect(await drawn("circle.onward")).toBe(3);
      expect(boxesOf(await parts(tab()), row)).toEqual(boxesOf(first, row));
      for (const option of tried.keys()) {
        await view({ step: 3, option });
        expect(await drawn("circle.supposed-ring"), String(option)).toBe(1);
        expect(await drawn("g.thing.tried"), String(option)).toBe(0);
      }
      await view({ step: 4 });
      expect(await drawn("circle.supposed-ring")).toBe(0);
      expect(boxesOf(await parts(tab()), row)).toEqual(boxesOf(first, row));

      // Шкатулка: the stickers alone, then the numbers.
      await view({ step: 5 });
      const stickers = await parts(tab());
      expect(stickers.has("box-n38")).toBe(false);
      await view({ step: 6 });
      const counted = await parts(tab());
      expect(boxesOf(counted, row.slice(0, 8))).toEqual(boxesOf(stickers, row.slice(0, 8)));
      boxesOf(counted, ["box-n2", "box-n37", "box-n38", "box-n39", "box-n50"]);

      const guess = read(scenes.riddle);
      const strip = read(scenes.fork);
      const reported = (await states()).map((m) => m.params as { state: unknown; event: unknown });
      expect(reported[0]).toEqual({
        version: 1,
        state: played(line, guess, line.start(guess), { choose: "n37" }, at(0)),
        event: { by: "learner", move: { choose: "n37" } },
      });
      const supposed = tried.map((place) =>
        played(line, strip, line.start(strip), suppose(place), at(0)),
      );
      const laid = reported.filter(({ event }) => (event as { step?: number }).step === 3);
      expect(laid.map(({ state }) => state)).toEqual([line.start(strip), ...supposed]);
    },
  );
});
