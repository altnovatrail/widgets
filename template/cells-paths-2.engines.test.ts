// The lesson of paths of grade 2 on the flat panel of cells, in the engines, as the platform's host
// plays it: its stages laid by view — the riddle's three programs, the key's one board for its four
// steps, the mouse a step with a bounded trail beside the strip only shown with its frame's runs,
// each step's view playing the walk of the steps before, the fork's two programs, the riddle again
// as Шкатулка —, each hint of its data a call of highlight; the mouse walked by taps on the cells
// and refused a step past its trail's end; a run and an arrow hinted by their parts; no cell and no
// arrow moved from step to step; the fork's options played as walks of their strips, B stopped
// before the rock, ringed.
// Every state is held to what the kind's rules give in Node, and every message the widget sends to
// the protocol. A file apart from the other scenarios of cells, so that Vitest's workers play it
// beside them.
import { describe, expect, test } from "vitest";
import { cells } from "../kinds/cells/index.ts";
import type { Move, Scene } from "../kinds/cells/kind.ts";
import type { State } from "../kinds/cells/sheet.ts";
import { type Box, engines, parts } from "./harness.ts";
import { scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(cells, given);

const riddle = vectorScene("cells", "paths-2-riddle");
const key = vectorScene("cells", "paths-2-key");
const fork = vectorScene("cells", "paths-2-fork");

const pick = (id: string): Move => ({ option: id });
const walk = (option: string): Move => ({ walk_option: { option } });
const steps = (...to: readonly string[]): Move[] => to.map((cell) => ({ step: { to: cell } }));
// The mouse's walk to where each step of the key begins: the scene's start, the end of the frame's
// first run, of its third, and of the strip.
const first = steps("E2", "D2", "D3");
const second = [...first, ...steps("C3", "C4", "B4", "B5")];
const whole = [...second, ...steps("A5")];
const board = ["A", "B", "C", "D", "E"].flatMap((row) => [1, 2, 3, 4, 5].map((n) => `${row}${n}`));
const strip = ["arrow-1", "arrow-2-1", "arrow-2-2", "arrow-3", "run-2-1", "run-2-2", "run-2-3"];

/** The state a scene's moves lead to. */
const reached = (scene: Scene, moves: readonly Move[]): State =>
  (moves.length === 0 ? cells.start(scene) : statesOf(cells, scene, moves).at(-1)) as State;

describe.each(engines())("the lesson of paths of grade 2 on cells in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios("cells", engine);
  const done = (version: number) => ({ outcome: "done", version });

  test(
    "lays the stages of the lesson by view, its hints as highlights, the mouse walked with its trail to the trail's end, and the fork's programs walked",
    slow,
    async () => {
      const options = [walk("a"), walk("b")];
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: first },
            { scene: "key", moves: second },
            { scene: "key", moves: whole },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });

      // Загадка: the learner guesses by a tap on a program, B.
      await tapOn("option-b");
      expect(await drawn("rect.flat-chosen")).toBe(1);

      // Ключ, step 1: the strip with its frame is shown with no ▶ and its three runs under it; the
      // hint the frame's first arrow; a jump is refused, and three taps walk the first run.
      await view({ step: 1 });
      expect(await drawn("g.strip-play")).toBe(0);
      const before = await parts(tab());
      expect(strip.filter((id) => !before.has(id))).toEqual([]);
      expect(await hint(["arrow-2-1"], 2, 1)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await tapOn("A5");
      expect(await words("p.bar-said")).toBe("The piece does not move there.");
      await tapOn("E2", "D2", "D3");
      expect(await drawn("path.flat-way")).toBe(1);

      // Ключ, step 2: the view lays the first run; the mouse walks the other two and the last arrow,
      // where its trail is full.
      await view({ step: 2 });
      expect(await hint(["run-2-2"], 5, 2)).toEqual(done(5));
      await tapOn("C3", "C4", "B4", "B5", "A5", "A4");
      expect(await words("p.bar-said")).toBe("The trail goes no farther: step back along it.");

      // Ключ, steps 3 and 4: each view lays the walk before it and moves no cell, arrow or run.
      await view({ step: 3 });
      await view({ step: 4 });
      // The whole way is laid and the trail full: a step on and a step back are told the same.
      for (const cell of ["A4", "B5"]) {
        await tapOn(cell);
        expect(await words("p.bar-said"), cell).toBe("The way is walked to its end.");
      }
      const last = await parts(tab());
      for (const id of [...board, ...strip]) expect(last.get(id), id).toEqual(before.get(id));

      // Развилка: A walks to the carrot; B in its place stops before the rock, ringed; each walk is
      // the scene's own state with the option walked.
      await view({ step: 5 });
      expect(await drawn("path.flat-way, rect.flat-walked, rect.flat-stop")).toBe(0);
      const inside = async (id: string) => {
        const now = await parts(tab());
        const [walker, cell] = [now.get("figure") as Box, now.get(id) as Box];
        return (
          walker.x >= cell.x - 1 &&
          walker.y >= cell.y - 1 &&
          walker.x + walker.width <= cell.x + cell.width + 1 &&
          walker.y + walker.height <= cell.y + cell.height + 1
        );
      };
      for (const [option, end, stopped] of [
        [0, "D4", 0],
        [1, "C3", 1],
      ] as const) {
        await view({ step: 5, option });
        expect(await inside(end), end).toBe(true);
        expect(await drawn("rect.flat-walked"), end).toBe(1);
        expect(await drawn("rect.flat-stop"), end).toBe(stopped);
      }

      // Шкатулка: the riddle again, nothing walked and nothing chosen; the learner taps A.
      await view({ step: 6 });
      expect(await drawn("path.flat-way, rect.flat-walked, rect.flat-stop, rect.flat-chosen")).toBe(
        0,
      );
      await tapOn("option-a");

      const [programs, keyed, forked] = [read(riddle), read(key), read(fork)];
      const sent = (await states()).map((m) => m.params as { state: State; event: unknown });
      expect(sent.map((m) => m.state)).toEqual([
        reached(programs, [pick("b")]),
        cells.start(keyed),
        // The view of step 2 finds the walk the taps of step 1 made, and lays nothing anew.
        ...[1, 2, 3].map((n) => reached(keyed, first.slice(0, n))),
        ...[4, 5, 6, 7, 8].map((n) => reached(keyed, whole.slice(0, n))),
        reached(keyed, second),
        reached(keyed, whole),
        cells.start(forked),
        ...options.map((move) => reached(forked, [move])),
        cells.start(programs),
        reached(programs, [pick("a")]),
      ]);
    },
  );
});
