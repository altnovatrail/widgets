// The lesson of cutting on the flat panel of cells, in the engines, as the platform's host plays it:
// its stages laid by view — the riddle's cake under three cuts, a task's options; the key's bar and
// four cuts for the three steps drawn by pen and the fourth cut by taps; the fork's mat, each option
// a part laid over A; the riddle again as Шкатулка —, each hint of its data a call of highlight on a
// copy, a cell or a part's letter; the tutor's answer ringed round its copy and the parts of the
// sheet tinted, as an option would cut it and as the learner cut it, refused while the bar is one
// part; the fourth step cut by taps to the very JSON the lesson writes; the fork's options and the
// tutor's own lay of a part; and a task of the stage solved alone. Every state is held to what the
// kind's rules give in Node, and every message the widget sends to the protocol. A file apart from
// the other scenarios of cells, so that Vitest's workers play it beside them.
import { describe, expect, test } from "vitest";
import { cells } from "../kinds/cells/index.ts";
import type { Move, Scene } from "../kinds/cells/kind.ts";
import { engines, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(cells, given);

// The lesson's scenes, as its brief lays them: Pip's cake of 2 by 3 under three cuts; the bar of 3
// by 4 under four, with a sketch; the mat of 3 by 3 cut into three parts by its walls, each with
// its letter; and the task of the stage solved alone that the brief names, seen flat with a sketch.
const riddle = vectorScene("cells", "cutting-riddle");
const key = vectorScene("cells", "cutting-key");
const fork = vectorScene("cells", "cutting-fork");
const arch = {
  ...(vectorScene("cells", "cutting-arch-biscuit-share") as Record<string, unknown>),
  view: "flat",
  operations: { cut: { sketch: true } },
};

/** The sides of the answer's cut, B, in the order the learner taps them. */
const TAPS = ["h2:2", "v2:B", "h1:4", "h2:1", "h1:3"];
const cut = (side: string): Move => ({ cut: { side } });
const over = (part: string): Move => ({ lay_on: { part, on: "a" } });
const pick = (id: string): Move => ({ option: id });

describe.each(engines())("the lesson of cutting on cells in %s", (engine) => {
  const { open, reply, states, view, mode, hint, drawn, tapOn, shows, moved } = scenarios(
    "cells",
    engine,
  );
  const done = (version: number) => ({ outcome: "done", version });
  const refused = (version: number, reason: string) => ({ outcome: "refused", version, reason });
  /** One call of the tutor's, a reply of its own; its result. */
  const called = async (version: number, batch: number, handle: string, args = {}) =>
    (await reply({ version, batch }, [{ handle, arguments: args }]))[0]?.result;
  const showings = ["rect.mark.answer", "rect.flat-tint"];

  test(
    "lays the stages of the lesson by view, its hints as highlights, the answer's copy ringed and the parts tinted, step 4 cut by taps to the state the lesson writes, and the fork's lays of the mat's parts",
    slow,
    async () => {
      const options = [over("b"), over("c")];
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

      // Загадка: the learner guesses by a tap on a cut, B.
      await tapOn("option-b");
      expect(await drawn("rect.flat-chosen")).toBe(1);

      // Ключ, steps 1 to 3: the hints C's copy, then D's, then the two nuts' cells.
      for (const [i, parts] of [["option-c"], ["option-d"], ["A2", "C2"]].entries()) {
        await view({ step: 1 + i });
        expect(await hint(parts, 2, 1 + i)).toEqual(done(2));
        expect(await drawn("rect.mark.highlight")).toBe(parts.length);
      }
      // The tutor rings B's copy, the answer, and tints the bar as B would cut it; the bar uncut
      // is one part, and nothing is tinted.
      const answer = [
        { handle: "show_answer" },
        { handle: "show_parts", arguments: { option: "b" } },
      ];
      expect(await shows(2, 4, answer, showings)).toEqual([1, 12]);
      expect(await called(2, 5, "show_parts")).toEqual(refused(2, "nothing-to-show"));

      // Ключ, step 4: the hint is B's copy; the learner cuts four of B's sides, the bar still one
      // part, then the fifth, the slits as the cut runs and the state as the lesson writes it.
      await view({ step: 4 });
      expect(await hint(["option-b"], 2, 6)).toEqual(done(2));
      await tapOn(...TAPS.slice(0, 4));
      expect(await called(6, 7, "show_parts")).toEqual(refused(6, "nothing-to-show"));
      await tapOn(TAPS[4] as string);
      const last = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      const sides = ["v2:B", "h1:3", "h1:4", "h2:1", "h2:2"];
      expect(last?.state).toEqual({ marks: {}, cut: sides, option: null });
      expect(await drawn("rect.flat-slit")).toBe(5);
      expect(await shows(7, 8, [{ handle: "show_parts" }], showings)).toEqual([0, 12]);

      // Развилка: the hint A's letter; each option lays a part of the mat over A, C leaving a
      // square over and one bare, B none; the tutor lays C itself and tints the mat's parts.
      await view({ step: 5 });
      expect(await hint(["thing-a"], 8, 9)).toEqual(done(8));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await view({ step: 5, option: 1 });
      expect(await drawn("rect.flat-left")).toBe(2);
      await view({ step: 5, option: 0 });
      expect(await drawn("rect.flat-left")).toBe(0);
      expect(await drawn("rect.flat-over")).toBe(3);
      await moved(10, 10, "lay_on", { part: "c", on: "a" });
      expect(await drawn("rect.flat-left")).toBe(2);
      expect(await shows(11, 11, [{ handle: "show_parts" }], showings)).toEqual([0, 9]);
      expect(await called(11, 12, "show_answer")).toEqual(refused(11, "no-goal"));

      // Шкатулка: the riddle again, the hint the two cherries; the tutor rings B and tints the
      // cake as B cuts it.
      await view({ step: 6 });
      expect(await drawn("rect.flat-chosen")).toBe(0);
      expect(await hint(["A1", "A3"], 12, 13)).toEqual(done(12));
      expect(await drawn("rect.mark.highlight")).toBe(2);
      const cake = [
        { handle: "show_answer" },
        { handle: "show_parts", arguments: { option: "b" } },
      ];
      expect(await shows(12, 14, cake, showings)).toEqual([1, 6]);

      const walk = (step: number) => ({ by: "walkthrough", step });
      const [cakeScene, bar, mat] = [read(riddle), read(key), read(fork)];
      const cuts = statesOf(cells, bar, TAPS.map(cut));
      const forked = options.map((move) => played(cells, mat, cells.start(mat), move, at(9)));
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(cells, cakeScene, cells.start(cakeScene), pick("b"), at(0)),
          event: { by: "learner", move: pick("b") },
        },
        { version: 2, state: cells.start(bar), event: walk(1) },
        ...cuts.map((state, i) => ({
          version: 3 + i,
          state,
          event: { by: "learner", move: cut(TAPS[i] as string) },
        })),
        { version: 8, state: cells.start(mat), event: walk(5) },
        { version: 9, state: forked[1], event: { ...walk(5), option: 1 } },
        { version: 10, state: forked[0], event: { ...walk(5), option: 0 } },
        {
          version: 11,
          state: played(cells, mat, forked[0] ?? cells.start(mat), over("c"), at(10)),
          event: { by: "tutor", move: over("c") },
        },
        { version: 12, state: cells.start(cakeScene), event: walk(6) },
      ]);
    },
  );

  test(
    "refuses the answer, the tints and a cut in child mode on a task of the stage solved alone, and lays them once grown-up mode opens",
    slow,
    async () => {
      await open({ scene: arch, mode: "child" });
      // A hint names a copy, outlined round its box.
      expect(await hint(["option-e"], 0, 1)).toEqual(done(0));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      for (const [i, call] of [
        { handle: "show_answer" },
        { handle: "show_parts", arguments: { option: "e" } },
        { handle: "cut", arguments: { side: "v1:A" } },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual(refused(0, "not-allowed"));
      }
      expect(await drawn(showings.join(", "))).toBe(0);
      // The learner breaks the biscuit as E does, by a tap on its one side.
      await tapOn("v2:A");

      await mode("grown_up");
      // The answer, E, and the biscuit's two parts as the learner broke it, six cells tinted.
      const both = [{ handle: "show_answer" }, { handle: "show_parts" }];
      expect(await shows(1, 5, both, showings)).toEqual([1, 6]);
      // Child mode brought back takes away what the tutor showed.
      await mode("child");
      expect(await drawn(showings.join(", "))).toBe(0);
      await mode("grown_up");
      await moved(1, 6, "cut", { side: "v1:A" });
      expect(await drawn("rect.flat-slit")).toBe(2);
      const scene = read(arch);
      const moves = [cut("v2:A"), cut("v1:A")];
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
