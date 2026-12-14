// The lesson of paths on the flat panel of cells, in the engines, as the platform's host plays it:
// its stages laid by view — the riddle's three strips, the key's one board for its four steps, the
// snail a step with its trail beside the strip only shown, each step's view playing the walk of
// the steps before, the fork's board, the riddle again as Шкатулка —, each hint of its data a call
// of highlight on an arrow or on a rock; the snail walked by taps on the cells, a jump and a step
// back past the walk the view laid refused on the line under the panel, a slip mended by a step
// back; the tutor's way and end of the strip; no cell and no arrow moved from step to step; the
// fork's options played out as steps of the walker, the solver's best path numbered from where it
// then stands; an option's strip tried and the answer's row ringed; and a task of the stage solved
// alone a task's scene.
// Every state is held to what the kind's rules give in Node, and every message the widget sends to
// the protocol. A file apart from the other scenarios of cells, so that Vitest's workers play it
// beside them.
import { describe, expect, test } from "vitest";
import { cells } from "../kinds/cells/index.ts";
import type { Move, Scene } from "../kinds/cells/kind.ts";
import { type Box, engines, parts, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(cells, given);

// The lesson's scenes, as its brief lays them: the riddle's board of 3 by 4 over three strips, a
// task's options; the key's board, the snail a step with its trail over its strip of five arrows
// only shown; the fork's board of 3 by 3 with the hedgehog; and the task of the stage solved alone
// that the brief names.
const riddle = vectorScene("cells", "paths-riddle");
const key = vectorScene("cells", "paths-key");
const fork = vectorScene("cells", "paths-fork");
const duck = vectorScene("cells", "paths-duck-bread-strip");

const pick = (id: string): Move => ({ option: id });
const step = (to: string): Move => ({ step: { to } });
// The snail's walk, as each step of the key's view plays the steps' before it.
const walk = (...cells: readonly string[]): Move[] => cells.map(step);
const [first, second, fourth] = [
  walk("A2"),
  walk("A2", "A3", "B3", "C3"),
  walk("A2", "A3", "B3", "C3", "C2"),
];
const board = ["A", "B", "C"].flatMap((row) => [1, 2, 3, 4].map((col) => `${row}${col}`));
const arrows = [1, 2, 3, 4, 5].map((n) => `arrow-${n}`);

describe.each(engines())("the lesson of paths on cells in %s", (engine) => {
  const { tab, open, reply, states, view, mode, hint, drawn, tapOn, words } = scenarios(
    "cells",
    engine,
  );
  const done = (version: number) => ({ outcome: "done", version });
  /** The calls of one reply, each done at the version; what the panel then lays of the selectors. */
  const shows = async (
    version: number,
    batch: number,
    calls: readonly { readonly handle: string; readonly arguments?: Record<string, unknown> }[],
    selectors: readonly string[],
  ) => {
    const answers = await reply({ version, batch }, calls);
    expect(answers.map((a) => a.result)).toEqual(calls.map(() => done(version)));
    const laid: number[] = [];
    for (const selector of selectors) laid.push(await drawn(selector));
    return laid;
  };
  const way = ["rect.mark.way", "text.way-number", "rect.mark.stop", "rect.mark.answer"];

  test(
    "lays the stages of the lesson by view, its hints as highlights, the snail walked with its trail, the fork's steps with the best path left, an option tried, and the state as the lesson writes it",
    slow,
    async () => {
      const options = [step("C1"), step("A1")];
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: first },
            { scene: "key", moves: second },
            { scene: "key", moves: fourth },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
      expect(await drawn("main.flat > svg")).toBe(1);

      // Загадка: the learner guesses by a tap on a strip, B.
      await tapOn("option-b");
      expect(await drawn("rect.flat-chosen")).toBe(1);

      // Ключ, step 1: the strip is shown with no ▶, the snail its one walker; the hint its first
      // arrow; a tap on the next cell steps it, its trail drawn, and a jump is refused under the
      // panel.
      await view({ step: 1 });
      expect(await drawn("g.strip-play")).toBe(0);
      const walkers = await parts(tab());
      expect([walkers.has("strip-play"), walkers.has("figure"), walkers.has("step")]).toEqual([
        false,
        true,
        false,
      ]);
      expect(await hint(["arrow-1"], 2, 1)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await tapOn("A2");
      expect(await drawn("path.flat-way")).toBe(1);
      await tapOn("B4");
      expect(await words("p.bar-said")).toBe("The piece does not move there.");

      // Ключ, step 2: the view lays the walk of step 1; a step on and back is the learner's, a step
      // back past it is refused, and the snail walks on to the rose.
      await view({ step: 2 });
      expect(await hint(["arrow-3"], 3, 2)).toEqual(done(3));
      await tapOn("A3", "A2", "A1");
      expect(await words("p.bar-said")).toBe("That step was made before: go on from here.");
      await tapOn("A3", "B3", "C3");

      // Ключ, step 3: the tutor may show the snail's way, a square for each arrow, and the tulip;
      // the strip's own move stays refused.
      await view({ step: 3 });
      expect(await hint(["arrow-5"], 8, 3)).toEqual(done(8));
      expect(await shows(8, 4, [{ handle: "show_way" }, { handle: "show_answer" }], way)).toEqual([
        5, 5, 0, 1,
      ]);
      expect(await drawn("rect.mark.highlight")).toBe(0);
      const [refused] = await reply({ version: 8, batch: 5 }, [{ handle: "strip" }]);
      expect(refused?.result).toEqual({ outcome: "refused", version: 8, reason: "shown" });

      // Ключ, step 4: the view lays the last step too, and moves no cell and no arrow; the snail
      // stands on the tulip, in the corner the thing leaves it.
      const before = await parts(tab());
      await view({ step: 4 });
      const after = await parts(tab());
      for (const id of [...board, ...arrows]) expect(after.get(id), id).toEqual(before.get(id));
      expect(await hint(["arrow-1"], 9, 6)).toEqual(done(9));
      const [snail, tulip] = [after.get("figure") as Box, after.get("C2") as Box];
      expect(snail.x).toBeGreaterThanOrEqual(tulip.x);
      expect(snail.y).toBeGreaterThanOrEqual(tulip.y);
      expect(snail.x + snail.width).toBeLessThanOrEqual(tulip.x + tulip.width + 1);

      // Развилка: the hint the rock in the way; each option steps the hedgehog from its start, and
      // the solver numbers the fewest steps left from there — five after the step down, three
      // after the step up.
      await view({ step: 5 });
      expect(await hint(["B2"], 10, 7)).toEqual(done(10));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      for (const [option, left] of [
        [0, 5],
        [1, 3],
      ] as const) {
        await view({ step: 5, option });
        const version = 11 + option;
        const stands = await parts(tab());
        const [walker, cell] = [
          stands.get("figure") as Box,
          stands.get(["C1", "A1"][option] ?? ""),
        ];
        expect(walker.x, String(option)).toBeGreaterThanOrEqual((cell as Box).x);
        expect(walker.y, String(option)).toBeGreaterThanOrEqual((cell as Box).y);
        expect(
          await shows(
            version,
            8 + option,
            [{ handle: "show_best_path" }, { handle: "show_distance" }],
            ["rect.mark.path", "text.step-number"],
          ),
          String(option),
        ).toEqual([left, left]);
        expect(await words("p.solver"), String(option)).toContain(String(left));
      }

      // Шкатулка: the riddle again, the hint the rock on B2; the tutor tries B, which stops before
      // the rock on its one square, then C, which ends a square short, each end ringed in red, and
      // rings A, the answer.
      await view({ step: 6 });
      expect(await drawn("rect.mark.path, rect.flat-chosen")).toBe(0);
      expect(await hint(["B2"], 13, 10)).toEqual(done(13));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      const tryB = [{ handle: "show_way", arguments: { option: "b" } }];
      expect(await shows(13, 11, tryB, way)).toEqual([1, 1, 1, 0]);
      const tryC = [{ handle: "show_way", arguments: { option: "c" } }, { handle: "show_answer" }];
      expect(await shows(13, 12, tryC, way)).toEqual([4, 4, 1, 1]);

      const by = (at: number) => ({ by: "walkthrough", step: at });
      const [strips, keyed, forked] = [read(riddle), read(key), read(fork)];
      // The learner's taps of steps 1 and 2: A1 refused, a step on and back, then on to the rose.
      let state = cells.start(keyed);
      const taps = walk("A2", "A3", "A2", "A3", "B3", "C3").map((move, i) => {
        state = played(cells, keyed, state, move, at(2 + i));
        return { version: 3 + i, state, event: { by: "learner", move } };
      });
      const laid = fourth.reduce(
        (s, move, i) => played(cells, keyed, s, move, at(i)),
        cells.start(keyed),
      );
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(cells, strips, cells.start(strips), pick("b"), at(0)),
          event: { by: "learner", move: pick("b") },
        },
        { version: 2, state: cells.start(keyed), event: by(1) },
        ...taps,
        { version: 9, state: laid, event: by(4) },
        { version: 10, state: cells.start(forked), event: by(5) },
        ...options.map((move, option) => ({
          version: 11 + option,
          state: played(cells, forked, cells.start(forked), move, at(10)),
          event: { ...by(5), option },
        })),
        { version: 13, state: cells.start(strips), event: by(6) },
      ]);
    },
  );

  test(
    "refuses the option's handle, the trying and the answer in child mode on a task of the stage solved alone, and lays them once grown-up mode opens",
    slow,
    async () => {
      await open({ scene: duck, mode: "child" });
      // A hint names a strip, and outlines its row.
      expect(await hint(["option-a"], 0, 1)).toEqual(done(0));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      for (const [i, call] of [
        { handle: "option", arguments: { id: "e" } },
        { handle: "show_way", arguments: { option: "a" } },
        { handle: "show_answer" },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      expect(await drawn(way.join(", "))).toBe(0);
      // The learner taps A, then B.
      await tapOn("option-a", "option-b");

      await mode("grown_up");
      // A tried: one square, then the rock; and the answer, E, which the learner did not choose.
      const tryA = [{ handle: "show_way", arguments: { option: "a" } }, { handle: "show_answer" }];
      expect(await shows(2, 5, tryA, way)).toEqual([1, 1, 1, 1]);
      expect(await drawn("rect.flat-chosen")).toBe(1);
      // Child mode brought back takes away what the tutor showed.
      await mode("child");
      expect(await drawn(way.join(", "))).toBe(0);
      await mode("grown_up");
      const [chosen] = await reply({ version: 2, batch: 6 }, [
        { handle: "option", arguments: { id: "e" } },
      ]);
      expect(chosen?.result).toEqual(done(3));
      const scene = read(duck);
      const moves = [pick("a"), pick("b"), pick("e")];
      expect((await states()).map((m) => m.params)).toEqual(
        statesOf(cells, scene, moves).map((state, i) => ({
          version: 1 + i,
          state,
          event: { by: i < 2 ? "learner" : "tutor", move: moves[i] },
        })),
      );
    },
  );
});
