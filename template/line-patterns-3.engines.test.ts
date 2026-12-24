// Grade 3's lesson of patterns on line, in the engines, as the platform's host plays it: its stages
// laid by view — the riddle's letter that grows, the key's two figures whose squares are parts, then
// the row whose gaps take the hops and its two rows of options, the fork's options a place supposed
// each, the last stage's options —, each part a step's marks stand on where the drawing in Node lays
// it, and the hint on a gap drawn as the hop over it. The program puts the steps' marks, so the
// learner's one move on the widget is the riddle's guess. Every message the widget sends is held to
// the protocol. A file apart from the other scenarios of line, so that Vitest's workers play it
// beside them.
import { describe, expect, test } from "vitest";
import { line } from "../kinds/line/index.ts";
import type { Move, Scene } from "../kinds/line/kind.ts";
import { engines, type Placed, parts, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(line, given);
const vector = (name: string) => vectorScene("line", `patterns-3-${name}`);
const scenes = {
  riddle: vector("riddle"),
  key_squares: vector("key-squares"),
  key_times: vector("key-times"),
  key: vector("key"),
  fork: vector("fork"),
  box_times: vector("box-times"),
  box: vector("box"),
};
const hidden = ["box"];
const gaps = ["1-2", "2-3", "3-4", "4-5"];
const suppose = (place: number): Move => ({ suppose: { at: place } });

describe.each(engines())("grade 3's lesson of patterns on line in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, learnerMoves } = scenarios("line", engine);
  const boxesOf = (laid: ReadonlyMap<string, Placed>, ids: readonly string[]) =>
    ids.map((id) => {
      const part = laid.get(id);
      if (part === undefined) throw new Error(`no part ${id}`);
      return part;
    });

  test(
    "lays its stages by view, the row still from the key's second step to its last",
    slow,
    async () => {
      const tried = [2, 1, 10];
      const ready = await open({
        mode: "child",
        segment: {
          scenes,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key_squares", moves: [] },
            { scene: "key_times", moves: [], hidden },
            { scene: "key_times", moves: [] },
            { scene: "key", moves: [] },
            {
              scene: "fork",
              moves: [],
              hidden,
              fork: tried.map((place, option) => ({ option, move: suppose(place) })),
            },
            { scene: "fork", moves: [suppose(10)] },
            { scene: "box_times", moves: [] },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "line", version: 0 });

      // Загадка: the letter goes on past stage 3; the guess is a tap on a card of the options.
      expect(await drawn("circle.onward")).toBe(3);
      await tapOn("box-c164");

      // Ключ, step 1: every square of stage 2 a finger wide, none marked as added.
      await learnerMoves(false);
      await view({ step: 1 });
      const squares = [...(await parts(tab()))].filter(([id]) => id.startsWith("square-2-"));
      expect(squares).toHaveLength(7);
      for (const [id, { width }] of squares) expect(width, id).toBeGreaterThanOrEqual(24);
      expect(await drawn(".p-orange")).toBe(0);

      // Step 2: each gap from the middle of a place to the middle of the next, edge to edge, half its
      // width free over it for the hop; the hint is the hop over the first.
      await view({ step: 2 });
      const second = await parts(tab());
      const row = ["1", "2", "3", "4", "5", ...gaps];
      const steps = boxesOf(second, gaps);
      const [first, last] = boxesOf(second, ["1", "5"]) as [Placed, Placed];
      expect(steps[0]?.x).toBeCloseTo(first.x + first.width / 2, 0);
      expect((steps[3]?.x ?? 0) + (steps[3]?.width ?? 0)).toBeCloseTo(last.x + last.width / 2, 0);
      for (const [i, step] of steps.slice(1).entries()) {
        const before = steps[i] as Placed;
        expect(step.x).toBeCloseTo(before.x + before.width, 0);
      }
      expect(second.has("box-c14")).toBe(false);
      expect(await hint(["1-2"], 3, 1)).toEqual({ outcome: "done", version: 3 });
      expect(await drawn("path.mark-outline.highlight")).toBe(1);

      // Steps 3 and 4: the options come under the row, and nothing over them moves.
      await view({ step: 3 });
      const third = await parts(tab());
      expect(boxesOf(third, row)).toEqual(boxesOf(second, row));
      boxesOf(third, ["box-c14", "box-c15", "box-c45"]);
      await view({ step: 4 });
      const fourth = await parts(tab());
      expect(boxesOf(fourth, row)).toEqual(boxesOf(second, row));
      boxesOf(fourth, ["box-c43", "box-c45", "box-c46", "box-c49"]);

      // Развилка: a given place is only ringed; place 10 has the four numbers before it laid.
      await view({ step: 5 });
      expect(await drawn("circle.supposed-ring")).toBe(0);
      for (const [option, things] of [0, 0, 4].entries()) {
        await view({ step: 5, option });
        expect(await drawn("circle.supposed-ring"), String(option)).toBe(1);
        expect(await drawn("g.thing.tried"), String(option)).toBe(things);
      }
      await view({ step: 6 });
      expect(await drawn("g.thing.tried")).toBe(4);
      boxesOf(await parts(tab()), ["box-c31", "box-c32", "box-c34"]);

      // Шкатулка: the letter again, the steps among the options, then its squares.
      await view({ step: 7 });
      boxesOf(await parts(tab()), ["box-c4", "box-c40", "box-c41"]);
      await view({ step: 8 });
      boxesOf(await parts(tab()), ["box-c164", "box-c167", "box-c171"]);

      const guess = read(scenes.riddle);
      const strip = read(scenes.fork);
      const reported = (await states()).map((m) => m.params as { state: unknown; event: unknown });
      expect(reported[0]).toEqual({
        version: 1,
        state: played(line, guess, line.start(guess), { choose: "c164" }, at(0)),
        event: { by: "learner", move: { choose: "c164" } },
      });
      expect(
        reported.slice(1).every(({ event }) => (event as { by: string }).by === "walkthrough"),
      ).toBe(true);
      const supposed = tried.map((place) =>
        played(line, strip, line.start(strip), suppose(place), at(0)),
      );
      const laid = reported.filter(({ event }) => (event as { step?: number }).step === 5);
      expect(laid.map(({ state }) => state)).toEqual([line.start(strip), ...supposed]);
    },
  );
});
