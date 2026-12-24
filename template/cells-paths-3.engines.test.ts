// The lesson of paths of grade 3 on the flat panel of cells, in the engines, as the platform's host
// plays it: its stages laid by view — the riddle's three programs of steps and turns, the key's one
// board for its four steps, the robot walked by ▶ to the end of each run of the frame, the fork's
// programs of one, two and four runs, the same board with six runs only shown, the riddle again as
// Шкатулка —, each hint of its data a call of highlight; ▶ and the widget's own buttons gone where
// the host takes the taps, with no cell and no command moved; and the thing under the robot brought
// to its cell's corner.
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

const riddle = vectorScene("cells", "paths-3-riddle");
const key = vectorScene("cells", "paths-3-key");
const fork = vectorScene("cells", "paths-3-fork");
const forkEnd = vectorScene("cells", "paths-3-fork-end");

const pick = (id: string): Move => ({ option: id });
const walk = (option: string): Move => ({ walk_option: { option } });
/** So many commands of the key's program done. */
const commands = (n: number): Move[] => Array.from({ length: n }, () => ({ strip: {} }));
const board = ["A", "B", "C", "D"].flatMap((row) => [1, 2, 3, 4, 5].map((n) => `${row}${n}`));
const program = ["arrow-1", "arrow-1-1", "arrow-1-2", "arrow-1-3", "arrow-2"];

/** The state a scene's moves lead to. */
const reached = (scene: Scene, moves: readonly Move[]): State =>
  (moves.length === 0 ? cells.start(scene) : statesOf(cells, scene, moves).at(-1)) as State;

describe.each(engines())("the lesson of paths of grade 3 on cells in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words, undo, learnerMoves } = scenarios(
    "cells",
    engine,
  );
  const done = (version: number) => ({ outcome: "done", version });
  const buttons = "g.strip-play:visible, button.undo:visible, button.reset:visible";

  test(
    "lays the stages of the lesson by view, its hints as highlights, the program run command by command and stopped after each run, and the fork's programs walked home",
    slow,
    async () => {
      const options = [walk("a"), walk("b"), walk("c")];
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork, fork_end: forkEnd },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: commands(3) },
            { scene: "key", moves: commands(3) },
            { scene: "key", moves: commands(6) },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "fork_end", moves: [] },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });

      // Загадка: the learner guesses by a tap on a program, B; each command is drawn by its colour.
      expect(await drawn("path.command.step")).toBe(6);
      expect(await drawn("path.command.turn")).toBe(4);
      await tapOn("option-b");
      expect(await drawn("rect.flat-chosen")).toBe(1);

      // Ключ, step 1: hinted by ▶, three taps on it run the frame once; one more is taken back.
      await view({ step: 1 });
      expect(await hint(["strip-play"], 2, 1)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      const before = await parts(tab());
      expect(program.filter((id) => !before.has(id))).toEqual([]);
      await tapOn("strip-play", "strip-play", "strip-play", "strip-play");
      await undo();

      // Step 2: the host takes the taps on the cells, so ▶ and the widget's buttons go, their room
      // kept; the hint is the robot itself.
      await view({ step: 2 });
      await learnerMoves(false);
      expect(await drawn(buttons)).toBe(0);
      expect(await hint(["figure"], 7, 2)).toEqual(done(7));
      const marked = await parts(tab());
      for (const id of [...board, ...program]) {
        expect(marked.get(id), id).toEqual(before.get(id));
      }

      // Step 3: ▶ again; the second run ends on the cup, which gives way to the robot.
      await view({ step: 3 });
      await learnerMoves(true);
      expect(await hint(["arrow-1-1"], 7, 3)).toEqual(done(7));
      await tapOn("strip-play", "strip-play", "strip-play");

      // Step 4: the thing it stops on is tapped by the host; the hint is the last command.
      await view({ step: 4 });
      await learnerMoves(false);
      expect(await hint(["arrow-2"], 10, 4)).toEqual(done(10));
      const last = await parts(tab());
      for (const id of [...board, ...program]) expect(last.get(id), id).toEqual(before.get(id));
      for (const id of ["thing-ball", "thing-cup", "thing-umbrella", "thing-book"]) {
        expect(last.get(id)?.width ?? 0, id).toBeGreaterThanOrEqual(24);
      }

      // Развилка: one run ends on the cup, two on the star, four at home, the house in sight.
      await view({ step: 5 });
      expect(await hint(["option-a"], 11, 5)).toEqual(done(11));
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
      for (const [option, end] of [
        [0, "thing-cup"],
        [1, "thing-star"],
        [2, "thing-house"],
      ] as const) {
        await view({ step: 5, option });
        expect(await inside(end), end).toBe(true);
        expect(await drawn("rect.flat-walked"), end).toBe(1);
        expect(await drawn("rect.flat-stop"), end).toBe(0);
      }

      // The six runs, only shown: no ▶, the robot at home, and the hint the house.
      await view({ step: 6 });
      expect(await drawn("g.strip-play")).toBe(0);
      expect(await hint(["thing-house"], 15, 6)).toEqual(done(15));
      expect(await inside("thing-house")).toBe(true);

      // Шкатулка: the riddle again, nothing chosen; its options are the host's to cross out.
      await view({ step: 7 });
      expect(await drawn("rect.flat-chosen, rect.flat-walked")).toBe(0);
      await learnerMoves(true);
      await tapOn("option-c");

      const [programs, keyed, forked, ended] = [read(riddle), read(key), read(fork), read(forkEnd)];
      const sent = (await states()).map((m) => m.params as { state: State; event: unknown });
      expect(sent.map((m) => m.state)).toEqual([
        reached(programs, [pick("b")]),
        ...[0, 1, 2, 3, 4, 3, 4, 5, 6].map((n) => reached(keyed, commands(n))),
        cells.start(forked),
        ...options.map((move) => reached(forked, [move])),
        cells.start(ended),
        cells.start(programs),
        reached(programs, [pick("c")]),
      ]);
      expect(await words("p.bar-said")).toBe("");
    },
  );
});
