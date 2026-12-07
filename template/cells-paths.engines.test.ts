// The lesson of paths on the flat panel of cells, in the engines, as the platform's host plays it:
// its stages laid by view — the riddle's three strips, the key's board under its strip only shown
// for the three steps drawn by pen, the same strip played for the fourth, the fork's board, the
// riddle again as Шкатулка —, each hint of its data a call of highlight on an arrow, on ▶ or on a
// rock; the tutor's way and end of the strip; the fourth step walked by taps on ▶ to the very JSON
// the lesson writes, no cell and no arrow moved by the ▶ that comes; the fork's options played out
// as steps of the walker, the solver's best path numbered from where it then stands; an option's
// strip tried and the answer's row ringed; and a task of the stage solved alone a task's scene.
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
// task's options; the key's board over the snail's strip of five arrows — only shown for the steps
// drawn by pen, then played —; the fork's board of 3 by 3 with the hedgehog; and the task of the
// stage solved alone that the brief names.
const riddle = vectorScene("cells", "paths-riddle");
const shown = vectorScene("cells", "paths-key-shown");
const key = vectorScene("cells", "paths-key");
const fork = vectorScene("cells", "paths-fork");
const duck = vectorScene("cells", "paths-duck-bread-strip");
// The state the key's fourth step expects, as the lesson writes it.
const walked = '{"marks":{},"strip_at":5}';

const pick = (id: string): Move => ({ option: id });
const step = (to: string): Move => ({ step: { to } });
const next: Move = { strip: {} };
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
    "lays the stages of the lesson by view, its hints as highlights, the strip shown and then played, the fork's steps with the best path left, an option tried, and the state as the lesson writes it",
    slow,
    async () => {
      const options = [step("C1"), step("A1")];
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, shown, key, fork },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "shown", moves: [] },
            { scene: "shown", moves: [] },
            { scene: "shown", moves: [] },
            { scene: "key", moves: [] },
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

      // Ключ, steps 1 to 3: the strip is shown with no ▶; the hints its first, third and fifth
      // arrows; the tutor may show the snail's way, a square for each arrow, and the tulip.
      await view({ step: 1 });
      expect(await drawn("g.strip-play")).toBe(0);
      expect((await parts(tab())).has("strip-play")).toBe(false);
      for (const [i, arrow] of ["arrow-1", "arrow-3", "arrow-5"].entries()) {
        await view({ step: 1 + i });
        expect(await hint([arrow], 2, 1 + i)).toEqual(done(2));
        expect(await drawn("rect.mark.highlight")).toBe(1);
      }
      expect(await shows(2, 4, [{ handle: "show_way" }, { handle: "show_answer" }], way)).toEqual([
        5, 5, 0, 1,
      ]);
      expect(await drawn("rect.mark.highlight")).toBe(0);
      const [refused] = await reply({ version: 2, batch: 5 }, [{ handle: "strip" }]);
      expect(refused?.result).toEqual({ outcome: "refused", version: 2, reason: "shown" });

      // Ключ, step 4: ▶ comes in the room the strip kept and moves no cell and no arrow; the hint
      // is ▶; the learner plays the strip, an arrow a tap, to its end.
      const before = await parts(tab());
      await view({ step: 4 });
      const after = await parts(tab());
      for (const id of [...board, ...arrows]) expect(after.get(id), id).toEqual(before.get(id));
      expect(await drawn("g.strip-play")).toBe(1);
      expect(await drawn("rect.mark.way")).toBe(0);
      expect(await hint(["strip-play"], 3, 6)).toEqual(done(3));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await tapOn("strip-play", "strip-play", "strip-play", "strip-play", "strip-play");
      const last = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(JSON.stringify(last?.state)).toBe(walked);
      expect(await drawn("g.strip-play.off")).toBe(1);
      // The snail stands on the tulip, in the corner the thing leaves it.
      const stood = await parts(tab());
      const [snail, tulip] = [stood.get("figure") as Box, stood.get("C2") as Box];
      expect(snail.x).toBeGreaterThanOrEqual(tulip.x);
      expect(snail.y).toBeGreaterThanOrEqual(tulip.y);
      expect(snail.x + snail.width).toBeLessThanOrEqual(tulip.x + tulip.width + 1);

      // Развилка: the hint the rock in the way; each option steps the hedgehog from its start, and
      // the solver numbers the fewest steps left from there — five after the step down, three
      // after the step up.
      await view({ step: 5 });
      expect(await hint(["B2"], 9, 7)).toEqual(done(9));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      for (const [option, left] of [
        [0, 5],
        [1, 3],
      ] as const) {
        await view({ step: 5, option });
        const version = 10 + option;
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
      expect(await hint(["B2"], 12, 10)).toEqual(done(12));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      const tryB = [{ handle: "show_way", arguments: { option: "b" } }];
      expect(await shows(12, 11, tryB, way)).toEqual([1, 1, 1, 0]);
      const tryC = [{ handle: "show_way", arguments: { option: "c" } }, { handle: "show_answer" }];
      expect(await shows(12, 12, tryC, way)).toEqual([4, 4, 1, 1]);

      const walk = (at: number) => ({ by: "walkthrough", step: at });
      const [strips, pen, strip, forked] = [read(riddle), read(shown), read(key), read(fork)];
      let state = cells.start(strip);
      const taps = [0, 1, 2, 3, 4].map((i) => {
        state = played(cells, strip, state, next, at(3 + i));
        return { version: 4 + i, state, event: { by: "learner", move: next } };
      });
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(cells, strips, cells.start(strips), pick("b"), at(0)),
          event: { by: "learner", move: pick("b") },
        },
        { version: 2, state: cells.start(pen), event: walk(1) },
        { version: 3, state: cells.start(strip), event: walk(4) },
        ...taps,
        { version: 9, state: cells.start(forked), event: walk(5) },
        ...options.map((move, option) => ({
          version: 10 + option,
          state: played(cells, forked, cells.start(forked), move, at(9)),
          event: { ...walk(5), option },
        })),
        { version: 12, state: cells.start(strips), event: walk(6) },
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
