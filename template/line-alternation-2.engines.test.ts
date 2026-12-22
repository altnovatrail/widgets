// Grade 2's lesson of alternation on line, in the engines, as the platform's host plays it: its
// stages laid by view — the riddle's rope that goes on, the key's path ten tiles a line with its
// options hidden till the count, the fork's options a place supposed each, the rope again —, the
// hints on a gap and on a line, and the hopscotch solved alone while the host takes every touch.
// Every state is held to what the kind's rules give in Node, and every message the widget sends to
// the protocol. A file apart from the other scenarios of line, so that Vitest's workers play it
// beside them.
import { describe, expect, test } from "vitest";
import { line } from "../kinds/line/index.ts";
import type { Move, Scene } from "../kinds/line/kind.ts";
import { engines, parts, played, widgetFrame } from "./harness.ts";
import { at, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(line, given);

const riddle = vectorScene("line", "alternation-2-riddle");
const key = vectorScene("line", "alternation-2-key");
const fork = vectorScene("line", "alternation-2-fork");
const box = vectorScene("line", "alternation-2-box");
const hopscotch = vectorScene("line", "alternation-2-hopscotch");
const hidden = ["box"];

const suppose = (place: number): Move => ({ suppose: { at: place } });

describe.each(engines())("grade 2's lesson of alternation on line in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, learnerMoves } = scenarios("line", engine);

  test(
    "lays its stages by view, the hints on a gap and on a line, and the fork's options as places supposed",
    slow,
    async () => {
      const tried = [48, 49, 2];
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork, box },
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
            { scene: "fork", moves: [suppose(49)] },
            { scene: "box", moves: [], hidden },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "line", version: 0 });

      // Загадка: the rope goes on past its last ball; the guess is a tap on a number.
      expect(await drawn("circle.onward")).toBe(3);
      await tapOn("box-n13");

      // Ключ, steps 1 to 3: the path in lines, every tile and every gap of a line a part, the
      // options none; the hints outline a gap and the last line.
      await view({ step: 1 });
      expect(await drawn("circle.onward")).toBe(0);
      const laid = await parts(tab());
      for (const id of ["1", "2", "23", "1-2", "9-10", "line-1-10", "line-21-23"]) {
        expect(laid.has(id), id).toBe(true);
      }
      expect(laid.has("box-n12")).toBe(false);
      expect(await hint(["2-3"], 2, 1)).toEqual({ outcome: "done", version: 2 });
      expect(await hint(["line-21-23"], 2, 2)).toEqual({ outcome: "done", version: 2 });

      // Step 4: the options show, and the tiles the child's marks stand on have not moved.
      await view({ step: 2 });
      const count = await parts(tab());
      expect(count.has("box-n12")).toBe(true);
      for (const id of ["1", "2", "2-3", "8-9", "23"]) {
        expect(count.get(id), id).toEqual(laid.get(id));
      }

      // Развилка: each option rings its place and lays the lamps on the empty places before it.
      await view({ step: 3 });
      expect(await drawn("circle.supposed-ring")).toBe(0);
      for (const [option, things] of [7, 8, 0].entries()) {
        await view({ step: 3, option });
        expect(await drawn("circle.supposed-ring"), String(option)).toBe(1);
        expect(await drawn("g.thing.tried"), String(option)).toBe(things);
      }
      // The count is asked with place 49 supposed still, its lamp left to the learner.
      await view({ step: 4 });
      expect(await drawn("g.thing.tried")).toBe(8);
      expect((await parts(tab())).has("box-n25")).toBe(true);

      // Шкатулка: the riddle's rope again.
      await view({ step: 5 });
      expect(await drawn("circle.supposed-ring")).toBe(0);
      expect(await drawn("circle.onward")).toBe(3);

      const [rope, path, lamps, last] = [read(riddle), read(key), read(fork), read(box)];
      const walk = (step: number) => ({ by: "walkthrough", step });
      const placed = (place: number) =>
        played(line, lamps, line.start(lamps), suppose(place), at(0));
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(line, rope, line.start(rope), { choose: "n13" }, at(0)),
          event: { by: "learner", move: { choose: "n13" } },
        },
        { version: 2, state: line.start(path), event: walk(1) },
        // Step 4 lays the position of step 1 with its options shown: no new state.
        { version: 3, state: line.start(lamps), event: walk(3) },
        ...tried.map((place, option) => ({
          version: 4 + option,
          state: placed(place),
          event: { ...walk(3), option },
        })),
        { version: 7, state: placed(49), event: walk(4) },
        { version: 8, state: line.start(last), event: walk(5) },
      ]);
    },
  );

  test(
    "shows the hopscotch with no counter, and no button of a hop while the host takes every touch",
    slow,
    async () => {
      await open({ mode: "child", scene: hopscotch });
      const jump = (await widgetFrame(tab())).locator(".jumps button");
      expect(await jump.isVisible()).toBe(true);
      await learnerMoves(false);
      expect(await jump.isVisible()).toBe(false);
      expect(await drawn(".counter")).toBe(0);
      expect(await drawn("g.thing")).toBe(9);
    },
  );
});
