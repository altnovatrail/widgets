// The lesson of rows and columns on the flat panel of cells, in the engines, as the platform's host
// plays it: its stages laid by view — the riddle's square of stars, circles and hearts, guessed by a
// fill of the "?"; the key's square of an owl, a fox and a rabbit for the three steps drawn by pen
// and the fourth filled by taps; the fork's square of 4 by 4, each option the candidates of a cell;
// the riddle again as Шкатулка —, each hint of its data a call of highlight on a cell or a run of
// cells; the tutor's lines of the "?", the candidates of every bare cell and the answer's filling;
// the fourth step filled by taps to the very JSON the lesson writes; and a task of the stage solved
// alone, refused the showings and the square's moves in child mode. Every state is held to what the
// kind's rules give in Node, and every message the widget sends to the protocol. A file apart from
// the other scenarios of cells, so that Vitest's workers play it beside them.
import { describe, expect, test } from "vitest";
import { cells } from "../kinds/cells/index.ts";
import type { Move, Scene } from "../kinds/cells/kind.ts";
import { engines, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(cells, given);

// The lesson's scenes, as its brief lays them, and the task of the stage solved alone it names.
const riddle = vectorScene("cells", "rows-and-columns-riddle");
const key = vectorScene("cells", "rows-and-columns-key");
const fork = vectorScene("cells", "rows-and-columns-fork");
const task = vectorScene("cells", "rows-and-columns-fruit-fill-first");

const fill = (at: string, thing: string): Move => ({ fill: { at, thing } });
const lay = (cell: string): Move => ({ candidates: { cell } });

/** The brief's step 4 of the key: each empty cell and the thing put there, in the learner's order. */
const FILLS = [
  fill("A3", "rabbit"),
  fill("B1", "fox"),
  fill("B2", "rabbit"),
  fill("C2", "owl"),
  fill("C3", "fox"),
];

describe.each(engines())("the lesson of rows and columns on cells in %s", (engine) => {
  const { open, reply, states, view, mode, hint, drawn, tapOn, shows, moved } = scenarios(
    "cells",
    engine,
  );
  const done = (version: number) => ({ outcome: "done", version });
  const refused = (version: number, reason: string) => ({ outcome: "refused", version, reason });
  const [LINES, CANDIDATES, FILLING, ANSWER] = [
    "rect.flat-tint.lines",
    "g.flat-candidate",
    "g.flat-filling",
    "rect.mark.answer",
  ];
  const call = (handle: string) => ({ handle });

  test(
    "lays the stages of the lesson by view, its hints as highlights, the tutor's lines, candidates and filling, step 4 filled by taps to the state the lesson writes, and the fork's options as candidates",
    slow,
    async () => {
      const options = ["B3", "B2", "C3"].map(lay);
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
      expect(await drawn("main.flat > svg")).toBe(1);

      // Загадка: the learner guesses by a fill of the "?", the star.
      await tapOn("B2", "box-star");

      // Ключ, steps 1 to 3: the hints the "?", its row, then its column, each run one outline.
      for (const [i, parts] of [["B2"], ["B1", "B2", "B3"], ["A2", "B2", "C2"]].entries()) {
        await view({ step: 1 + i });
        expect(await hint(parts, 2, 1 + i)).toEqual(done(2));
        expect(await drawn("rect.mark.highlight")).toBe(1);
      }
      // The tutor shades the row and the column of the "?" and lays every bare cell's things.
      expect(
        await shows(2, 4, [call("show_lines"), call("show_candidates")], [LINES, CANDIDATES]),
      ).toEqual([5, 5]);

      // Ключ, step 4: the hint is row C; the tutor lays the filling, the "?" and the rabbit of the
      // box ringed, then the learner fills every bare cell by taps, and the showings go.
      await view({ step: 4 });
      expect(await hint(["C1", "C2", "C3"], 2, 5)).toEqual(done(2));
      expect(await shows(2, 6, [call("show_answer")], [FILLING, ANSWER])).toEqual([5, 2]);
      for (const move of FILLS) {
        const { at: cell, thing } = (move as { fill: { at: string; thing: string } }).fill;
        await tapOn(cell, `box-${thing}`);
      }
      const last = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(last?.state).toEqual({
        marks: {},
        filled: { A3: "rabbit", B1: "fox", B2: "rabbit", C2: "owl", C3: "fox" },
        candidates_at: null,
      });
      expect(await drawn([LINES, CANDIDATES, FILLING, ANSWER].join(", "))).toBe(0);

      // Развилка: the hint row C; each option the candidates of a cell, the bell faded alone under
      // the "?"; the tutor's filling then lies there in their place, the ring kept.
      await view({ step: 5 });
      expect(await hint(["C1", "C2", "C3", "C4"], 8, 7)).toEqual(done(8));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      for (const option of [0, 1, 2]) await view({ step: 5, option });
      expect(await drawn("g.flat-candidate.one")).toBe(1);
      expect(await shows(11, 8, [call("show_answer")], [FILLING, ANSWER])).toEqual([3, 2]);
      expect(await drawn("g.flat-candidate.one, rect.flat-candidates")).toBe(1);

      // Шкатулка: the riddle again, nothing filled, the hint the "?"; the tutor shades its lines
      // and lays the filling.
      await view({ step: 6 });
      expect(await hint(["B2"], 12, 9)).toEqual(done(12));
      expect(
        await shows(12, 10, [call("show_lines"), call("show_answer")], [LINES, FILLING, ANSWER]),
      ).toEqual([5, 4, 2]);

      const walk = (step: number) => ({ by: "walkthrough", step });
      const [stars, owls, toys] = [read(riddle), read(key), read(fork)];
      const keyed = statesOf(cells, owls, FILLS);
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(cells, stars, cells.start(stars), fill("B2", "star"), at(0)),
          event: { by: "learner", move: fill("B2", "star") },
        },
        { version: 2, state: cells.start(owls), event: walk(1) },
        ...keyed.map((state, i) => ({
          version: 3 + i,
          state,
          event: { by: "learner", move: FILLS[i] },
        })),
        { version: 8, state: cells.start(toys), event: walk(5) },
        ...options.map((move, option) => ({
          version: 9 + option,
          state: played(cells, toys, cells.start(toys), move, at(8)),
          event: { ...walk(5), option },
        })),
        { version: 12, state: cells.start(stars), event: walk(6) },
      ]);
    },
  );

  test(
    "refuses the showings and the square's moves in child mode on a task of the stage solved alone, plays the learner's fills, and lays them once grown-up mode opens",
    slow,
    async () => {
      await open({ scene: task, mode: "child" });
      expect(await hint(["A1"], 0, 1)).toEqual(done(0));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      const calls = [
        call("show_lines"),
        call("show_candidates"),
        call("show_answer"),
        { handle: "fill", arguments: { at: "A2", thing: "kiwi" } },
        { handle: "candidates", arguments: { cell: "A2" } },
      ];
      for (const [i, one] of calls.entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [one]);
        expect(answered?.result, one.handle).toEqual(refused(0, "not-allowed"));
      }
      expect(await drawn([LINES, CANDIDATES, FILLING, ANSWER].join(", "))).toBe(0);
      // The learner fills the "?" by taps, as the brief lets a child do.
      await tapOn("A1", "box-peach");

      await mode("grown_up");
      expect(await shows(1, 7, [call("show_lines"), call("show_answer")], [LINES, ANSWER])).toEqual(
        [5, 2],
      );
      // Child mode brought back takes away what the tutor showed.
      await mode("child");
      expect(await drawn([LINES, ANSWER].join(", "))).toBe(0);
      await mode("grown_up");
      await moved(1, 8, "fill", { at: "A2", thing: "kiwi" });
      const scene = read(task);
      const moves = [fill("A1", "peach"), fill("A2", "kiwi")];
      expect((await states()).map((m) => m.params)).toEqual(
        statesOf(cells, scene, moves).map((state, i) => ({
          version: 1 + i,
          state,
          event: { by: i < 1 ? "learner" : "tutor", move: moves[i] },
        })),
      );
    },
  );
});
