// The lesson of pieces on the flat panel of cells, in the engines, as the platform's host plays it:
// its stages laid by view — the riddle's mat over four pieces, a task's options; the key's floor and
// set for the three steps drawn by pen and the fourth laid by taps; the fork's four pieces alone;
// the riddle again as Шкатулка —, each hint of its data a call of highlight on a cell or a piece,
// round its slot; the tutor's answer ringed and a piece laid faded over the hole, the squares it
// leaves over and bare ringed; the piece chosen let go by the next step; the fourth step laid by
// taps to the very JSON the lesson writes, lifted and laid again by the tutor's handles; the fork's
// options each a piece laid over A, the solver answering there as with none laid, and the tutor's
// own lay; and a task of the stage solved alone. Every state is held to what the kind's rules give
// in Node, and every message the widget sends to the protocol. A file apart from the other
// scenarios of cells, so that Vitest's workers play it beside them.
import { describe, expect, test } from "vitest";
import { cells } from "../kinds/cells/index.ts";
import type { Move, Scene } from "../kinds/cells/kind.ts";
import { engines, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(cells, given);

// The lesson's scenes, as its brief lays them: Tom's mat of 3 by 3 over four pieces, a task's
// options; the floor of 3 by 4 with its hole and the set of four to choose; the fork's four pieces of four
// squares; and the task of the stage solved alone that the brief names.
const riddle = vectorScene("cells", "pieces-riddle");
const key = vectorScene("cells", "pieces-key");
const fork = vectorScene("cells", "pieces-fork");
const garden = vectorScene("cells", "pieces-garden-path-hole");

/** The hole of the floor, which the piece C turned a quarter fills. */
const HOLE = ["B2", "C2", "C3", "C4"];
const lay = (cells: readonly string[]): Move => ({ polyomino: { lay: { cells: [...cells] } } });
const lift = (cell: string): Move => ({ polyomino: { lift: { cell } } });
const over = (piece: string): Move => ({ lay_on: { piece, on: "a" } });
const pick = (id: string): Move => ({ option: id });

describe.each(engines())("the lesson of pieces on cells in %s", (engine) => {
  const { open, reply, states, view, mode, hint, drawn, tapOn, words } = scenarios("cells", engine);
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
  /** A move of the tutor's, one reply of its own; done at the next version. */
  const moved = async (version: number, batch: number, handle: string, args: object) => {
    const [answer] = await reply({ version, batch }, [{ handle, arguments: { ...args } }]);
    expect(answer?.result, handle).toEqual(done(version + 1));
  };
  const showings = ["rect.mark.answer", "rect.flat-cover", "rect.flat-left.shown"];

  test(
    "lays the stages of the lesson by view, its hints as highlights, the answer and a piece over the hole shown, step 4 laid by taps, the fork's lays and the state as the lesson writes it",
    slow,
    async () => {
      const options = [over("b"), over("c"), over("d")];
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

      // Загадка: the learner guesses by a tap on a piece, A.
      await tapOn("option-a");
      expect(await drawn("rect.flat-chosen")).toBe(1);

      // Ключ, steps 1 to 3: the hints an empty square, then A, then B and C, each outlined round
      // its slot; the learner chooses C in its slot on the third.
      for (const [i, parts] of [["B2"], ["figure-a"], ["figure-b", "figure-c"]].entries()) {
        await view({ step: 1 + i });
        expect(await hint(parts, 2, 1 + i)).toEqual(done(2));
        expect(await drawn("rect.mark.highlight")).toBe(parts.length);
      }
      await tapOn("figure-c");
      expect(await drawn("rect.mark.picked")).toBe(1);
      // The tutor rings C, the answer, lays it faded in the hole as it fills it, then tries B
      // there, its showing in place of the last: a square left over and one bare.
      const answer = [{ handle: "show_answer" }, { handle: "show_cover" }];
      expect(await shows(2, 4, answer, showings)).toEqual([1, 4, 0]);
      const tryB = [{ handle: "show_cover", arguments: { piece: "b" } }];
      expect(await shows(2, 5, tryB, showings)).toEqual([0, 4, 2]);

      // Ключ, step 4: the step lets the piece chosen go; the hint is C; the learner taps C,
      // turns it a quarter and lays it on the hole's first square.
      await view({ step: 4 });
      expect(await drawn("rect.mark.picked")).toBe(0);
      expect(await hint(["figure-c"], 2, 6)).toEqual(done(2));
      await tapOn("figure-c", "figure-c", "B2");
      const last = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      const marks = (key as { sheet: { marks: unknown } }).sheet.marks;
      expect(last?.state).toEqual({ marks, polyomino: [HOLE] });
      expect(await drawn("text.flat-piece-letter")).toBe(1);
      // The tutor lifts it by a cell it covers and lays it again by its cells.
      await moved(3, 7, "polyomino_lift", { cell: "C3" });
      expect(await drawn("text.flat-piece-letter")).toBe(0);
      await moved(4, 8, "polyomino_lay", { cells: HOLE });
      expect(await drawn("text.flat-piece-letter")).toBe(1);

      // Развилка: the hint A; each option lays a piece over A, the T leaving a square over and
      // one bare, the L turned none; the solver answers at the lay as with none, and the tutor
      // lays the T itself and rings it, the odd one.
      await view({ step: 5 });
      expect(await hint(["option-a"], 6, 9)).toEqual(done(6));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await view({ step: 5, option: 2 });
      expect(await drawn("rect.flat-left")).toBe(2);
      expect(await shows(7, 10, [{ handle: "show_distance" }], [])).toEqual([]);
      expect(await words("p.solver")).toContain("1");
      await view({ step: 5, option: 0 });
      expect(await drawn("rect.flat-left")).toBe(0);
      expect(await drawn("rect.flat-over")).toBe(4);
      await moved(8, 11, "lay_on", { piece: "d", on: "a" });
      expect(await drawn("rect.flat-left")).toBe(2);
      expect(await shows(9, 12, [{ handle: "show_answer" }], showings)).toEqual([1, 0, 0]);

      // Шкатулка: the riddle again, the hint an empty square; the tutor tries A on the corner —
      // three squares, one over and one bare — and rings B, the answer.
      await view({ step: 6 });
      expect(await drawn("rect.flat-chosen")).toBe(0);
      expect(await hint(["B2"], 10, 13)).toEqual(done(10));
      const tryA = [{ handle: "show_cover", arguments: { piece: "a" } }, { handle: "show_answer" }];
      expect(await shows(10, 14, tryA, showings)).toEqual([1, 3, 2]);

      const walk = (step: number) => ({ by: "walkthrough", step });
      const [mat, floor, pieces] = [read(riddle), read(key), read(fork)];
      const laid = played(cells, floor, cells.start(floor), lay(HOLE), at(2));
      const lifted = played(cells, floor, laid, lift("C3"), at(3));
      const forked = options.map((move) => played(cells, pieces, cells.start(pieces), move, at(6)));
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(cells, mat, cells.start(mat), pick("a"), at(0)),
          event: { by: "learner", move: pick("a") },
        },
        { version: 2, state: cells.start(floor), event: walk(1) },
        { version: 3, state: laid, event: { by: "learner", move: lay(HOLE) } },
        { version: 4, state: lifted, event: { by: "tutor", move: lift("C3") } },
        {
          version: 5,
          state: played(cells, floor, lifted, lay(HOLE), at(4)),
          event: { by: "tutor", move: lay(HOLE) },
        },
        { version: 6, state: cells.start(pieces), event: walk(5) },
        { version: 7, state: forked[2], event: { ...walk(5), option: 2 } },
        { version: 8, state: forked[0], event: { ...walk(5), option: 0 } },
        {
          version: 9,
          state: played(cells, pieces, forked[0] ?? cells.start(pieces), over("d"), at(8)),
          event: { by: "tutor", move: over("d") },
        },
        { version: 10, state: cells.start(mat), event: walk(6) },
      ]);
    },
  );

  test(
    "refuses the answer, the cover and the lay in child mode on a task of the stage solved alone, and lays them once grown-up mode opens",
    slow,
    async () => {
      await open({ scene: garden, mode: "child" });
      // A hint names a piece, outlined round its slot.
      expect(await hint(["figure-c"], 0, 1)).toEqual(done(0));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      for (const [i, call] of [
        { handle: "show_answer" },
        { handle: "show_cover", arguments: { piece: "a" } },
        { handle: "polyomino_lay", arguments: { cells: ["B2", "B3", "B4"] } },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      expect(await drawn(showings.join(", "))).toBe(0);
      // The learner lays B, two in a row, on the path's first empty square: one left bare.
      await tapOn("figure-b", "B2");

      await mode("grown_up");
      // The answer, C, which the learner did not lay, and C laid faded where it fills the path.
      const both = [{ handle: "show_answer" }, { handle: "show_cover" }];
      expect(await shows(1, 5, both, showings)).toEqual([1, 3, 0]);
      // Child mode brought back takes away what the tutor showed.
      await mode("child");
      expect(await drawn(showings.join(", "))).toBe(0);
      await mode("grown_up");
      await moved(1, 6, "polyomino_lift", { cell: "B3" });
      await moved(2, 7, "polyomino_lay", { cells: ["B2", "B3", "B4"] });
      const scene = read(garden);
      const moves = [lay(["B2", "B3"]), lift("B3"), lay(["B2", "B3", "B4"])];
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
