// The lesson of positions on the flat panel of cells, in the engines, as the platform's host plays
// it: its stages laid by view — the riddle's row, the cupboard of the key's first three steps, the
// same cupboard over its strip for the fourth, the tower of the fork, the row again as Шкатулка —,
// each hint of its data a call of highlight, a run of cells one outline; the tutor's way and answer
// of each goal; the fourth step written and walked by taps to the very JSON the lesson writes, no
// cell moved by the strip that comes; the fork's options played out as counts from either end, the
// solver answering at a state that counts; and a task of the stage solved alone a task's scene.
// Every state is held to what the kind's rules give in Node, and every message the widget sends to
// the protocol. A file apart from the other scenarios of cells, so that Vitest's workers play it
// beside them.
import { describe, expect, test } from "vitest";
import { cells } from "../kinds/cells/index.ts";
import type { Move, Scene } from "../kinds/cells/kind.ts";
import { type Box, engines, parts, played, widgetFrame } from "./harness.ts";
import { at, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(cells, given);

// The lesson's scenes, as its brief lays them: the riddle's row of six friends, the cupboard of
// 3 by 4 — bare for the steps drawn by pen, then over its strip of two arrows to fill —, the tower
// of five boxes; and the task of the stage solved alone that the brief names, seen flat as the
// lesson's task lays it.
const riddle = vectorScene("cells", "positions-riddle");
const key = vectorScene("cells", "positions-key") as Record<string, unknown>;
const cupboard = { ...key, operations: {} };
const fork = vectorScene("cells", "positions-fork");
const box = {
  ...(vectorScene("cells", "positions-toy-box-up-right") as Record<string, unknown>),
  view: "flat",
};
// The state the key's fourth step expects, as the lesson writes it.
const walked = '{"marks":{},"strip_at":2,"strip_filled":{"1":"down","2":"left"}}';

const choose = (cell: string): Move => ({ choose: { cell } });
const fill = (place: number, arrow: string): Move => ({ strip: { fill: { at: place, arrow } } });
const count = (end: string): Move => ({ count_from: { end } });
const shelves = ["A", "B", "C"].flatMap((row) => [1, 2, 3, 4].map((col) => `${row}${col}`));

describe.each(engines())("the lesson of positions on cells in %s", (engine) => {
  const { tab, open, reply, states, view, mode, hint, drawn, tapOn, words } = scenarios(
    "cells",
    engine,
  );
  const done = (version: number) => ({ outcome: "done", version });
  /** The tutor's way and answer of the scene's goal, one reply; how many cells each marks. */
  const shown = async (version: number, batch: number) => {
    const answers = await reply({ version, batch }, [
      { handle: "show_way" },
      { handle: "show_answer" },
    ]);
    expect(answers.map((a) => a.result)).toEqual([done(version), done(version)]);
    return {
      way: await drawn("rect.mark.way"),
      numbers: await drawn("text.way-number"),
      answer: await drawn("rect.mark.answer"),
    };
  };

  test(
    "lays the stages of the lesson by view, its hints as highlights, the tutor's way and answer, the fork's counts, and the state as the lesson writes it",
    slow,
    async () => {
      const options = [count("top"), count("bottom")];
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, cupboard, key, fork },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "cupboard", moves: [] },
            { scene: "cupboard", moves: [] },
            { scene: "cupboard", moves: [] },
            { scene: "key", moves: [] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
      expect(await drawn("main.flat > svg")).toBe(1);

      // Загадка: the learner guesses by a tap on the owl.
      await tapOn("A3");
      expect(await drawn("rect.flat-chosen")).toBe(1);

      // Ключ, steps 1 to 3: the top shelf one outline, then the drum, then the boat.
      await view({ step: 1 });
      expect(await hint(["A1", "A2", "A3", "A4"], 2, 1)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await view({ step: 2 });
      expect(await hint(["A3"], 2, 2)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await view({ step: 3 });
      expect(await hint(["B3"], 2, 3)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      // In the lesson's segment the tutor may show the way — the drum, then the boat, numbered —
      // and ring the answer, the teddy bear.
      expect(await shown(2, 4)).toEqual({ way: 2, numbers: 2, answer: 1 });
      expect(await drawn("rect.mark.highlight")).toBe(0);

      // Ключ, step 4: the strip comes under the cupboard and moves no shelf; the hint its first
      // arrow; the learner writes the way as arrows and walks it.
      const before = await parts(tab());
      await view({ step: 4 });
      const after = await parts(tab());
      for (const cell of shelves) expect(after.get(cell), cell).toEqual(before.get(cell));
      expect(await drawn("rect.mark.way")).toBe(0);
      expect(await hint(["arrow-1"], 3, 5)).toEqual(done(3));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await tapOn("arrow-1", "box-down", "arrow-2", "box-left", "strip-play", "strip-play");
      const last = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(JSON.stringify(last?.state)).toBe(walked);
      // The arrow written is no longer the arrow the hint showed, and its highlight is gone.
      expect(await drawn("rect.mark.highlight")).toBe(0);

      // Развилка: the hint the box at the bottom; each option numbers the five toys from its end,
      // in place of the count before it. At a state that counts the solver still answers, and the
      // tutor shows the nesting doll counted before the bell, and the bell.
      await view({ step: 5 });
      expect(await hint(["E1"], 8, 6)).toEqual(done(8));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      expect(await drawn("rect.count-pill")).toBe(0);
      for (const [option, first] of [
        [0, "A1"],
        [1, "E1"],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn("rect.count-pill"), String(option)).toBe(5);
        // The toy counted first carries 1 in its own cell.
        const frame = await widgetFrame(tab());
        const pill = (await frame.locator("rect.count-pill").first().boundingBox()) as Box;
        const cell = (await parts(tab())).get(first) as Box;
        expect(pill.x, String(option)).toBeGreaterThanOrEqual(cell.x - 1);
        expect(pill.y, String(option)).toBeGreaterThanOrEqual(cell.y - 1);
        expect(pill.y + pill.height, String(option)).toBeLessThanOrEqual(cell.y + cell.height + 1);
        expect(await frame.locator("text.count-number").first().textContent()).toBe("1");
      }
      const [said] = await reply({ version: 10, batch: 7 }, [{ handle: "show_distance" }]);
      expect(said?.result).toEqual(done(10));
      expect(await words("p.solver")).toBe(
        "No move here gives the answer: it is read off the sheet.",
      );
      expect(await shown(10, 8)).toEqual({ way: 1, numbers: 1, answer: 1 });
      expect(await drawn("rect.count-pill")).toBe(5);

      // Шкатулка: the riddle's row again, the hint its right end; the tutor's way the mouse, the
      // rabbit and the hedgehog, numbered from the right, and its answer the owl.
      await view({ step: 6 });
      expect(await drawn("rect.count-pill")).toBe(0);
      expect(await hint(["A6"], 11, 9)).toEqual(done(11));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      expect(await shown(11, 10)).toEqual({ way: 3, numbers: 3, answer: 1 });

      const walk = (step: number) => ({ by: "walkthrough", step });
      const [row, shelf, strip, tower] = [read(riddle), read(cupboard), read(key), read(fork)];
      const moves = [fill(1, "down"), fill(2, "left"), { strip: {} }, { strip: {} }];
      let state = cells.start(strip);
      const written = moves.map((move, i) => {
        state = played(cells, strip, state, move, at(3 + i));
        return { version: 4 + i, state, event: { by: "learner", move } };
      });
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(cells, row, cells.start(row), choose("A3"), at(0)),
          event: { by: "learner", move: choose("A3") },
        },
        { version: 2, state: cells.start(shelf), event: walk(1) },
        { version: 3, state: cells.start(strip), event: walk(4) },
        ...written,
        { version: 8, state: cells.start(tower), event: walk(5) },
        ...options.map((move, option) => ({
          version: 9 + option,
          state: played(cells, tower, cells.start(tower), move, at(8)),
          event: { ...walk(5), option },
        })),
        { version: 11, state: cells.start(row), event: walk(6) },
      ]);
    },
  );

  test(
    "refuses the tap, the way and the answer in child mode on a task of the stage solved alone, and lays them once grown-up mode opens",
    slow,
    async () => {
      await open({ scene: box, mode: "child" });
      // A hint names the toy the question starts at, and outlines its cell.
      expect(await hint(["thing-teddy-bear"], 0, 1)).toEqual(done(0));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      for (const [i, call] of [
        { handle: "choose", arguments: { cell: "B3" } },
        { handle: "show_way" },
        { handle: "show_answer" },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      expect(await drawn("rect.mark.way, rect.mark.answer")).toBe(0);
      // The learner taps the football, then the bell.
      await tapOn("B2", "B3");

      await mode("grown_up");
      // The way the teddy bear, then the football; the answer the bell, which the learner chose.
      expect(await shown(2, 5)).toEqual({ way: 2, numbers: 2, answer: 1 });
      expect(await drawn("rect.flat-chosen")).toBe(1);
      // Child mode brought back takes away what the tutor showed.
      await mode("child");
      expect(await drawn("rect.mark.way, rect.mark.answer, text.way-number")).toBe(0);
      await mode("grown_up");
      const [tapped] = await reply({ version: 2, batch: 6 }, [
        { handle: "choose", arguments: { cell: "B2" } },
      ]);
      expect(tapped?.result).toEqual(done(3));
      const scene = read(box);
      const moves = [choose("B2"), choose("B3"), choose("B2")];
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
