// The lesson of mirrors, folds and layers of grade 3 on the flat panel of cells, in the engines, as
// the platform's host plays it: its stages laid by view — the riddle's paper, only shown, folded
// twice and a corner snipped off; the key's sheet folded and punched, its pictures hidden while it
// is half open, each fold opened by a tap on the button to the very JSON the lesson writes, and
// taken back by the arrow no further than the step laid it; the fork's paper opened by an option
// alone, one fold or both in one move; the riddle again as Шкатулка —, each hint of its data a call
// of highlight on a cell or the button; and a task of the stage solved alone, folded, punched
// and opened by the learner; and the key's sheet resumed with both folds open, which the arrow lays
// as the step did. Every state is held to what the kind's rules give in Node,
// and every message the widget sends to the protocol. A file apart from the other scenarios of
// cells, so that Vitest's workers play it beside them.
import { describe, expect, test } from "vitest";
import { cells } from "../kinds/cells/index.ts";
import type { Move, Scene } from "../kinds/cells/kind.ts";
import type { State } from "../kinds/cells/sheet.ts";
import { engines, parts } from "./harness.ts";
import { reports, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const riddle = vectorScene("cells", "mirror-and-turn-3-riddle");
const key = vectorScene("cells", "mirror-and-turn-3-key");
const fork = vectorScene("cells", "mirror-and-turn-3-fork");
const box = vectorScene("cells", "mirror-and-turn-3-box");
const task = vectorScene("cells", "mirror-and-turn-cells-puppet-curtain-holes");

const read = (given: unknown): Scene => sceneOf(cells, given);
const fold = (line: string, lay: string): Move => ({ paper: { fold: { line, lay } } });
const punch = (cell: string): Move => ({ paper: { punch: { cell } } });
const OPEN: Move = { paper: { unfold: {} } };
const BOTH: Move = { paper: { unfold: { folds: 2 } } };
const pick = (id: string): Move => ({ option: id });

const packet = [fold("h2", "top"), fold("v3", "left"), punch("C5")];
const corner = [fold("h2", "top"), fold("v3", "left"), punch("D6")];
const snip = [fold("h2", "top"), fold("v2", "left"), punch("C3")];
const pictures = ["option-a", "option-b", "option-c", "option-d"];

const last = (scene: unknown, moves: readonly Move[]): State =>
  statesOf(cells, read(scene), moves).at(-1) as State;

describe.each(engines())("the lesson of mirrors, folds and layers on cells in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words, learnerMoves } = scenarios(
    "cells",
    engine,
  );
  const done = (version: number) => ({ outcome: "done", version });
  const ids = async () => [...(await parts(tab())).keys()];

  test(
    "lays the stages of the lesson by view, opens the key's folds by taps to the states the lesson writes, takes them back as far as the step, and opens the fork's sheet by its options",
    slow,
    async () => {
      const options = [OPEN, BOTH];
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork, box },
          steps: [
            { scene: "riddle", moves: snip },
            { scene: "key", moves: packet, hidden: pictures },
            { scene: "key", moves: [...packet, OPEN] },
            { scene: "key", moves: [...packet, OPEN, OPEN] },
            {
              scene: "fork",
              moves: corner,
              hidden: pictures,
              fork: options.map((move, option) => ({ option, move })),
            },
            { scene: "fork", moves: [...corner, BOTH] },
            { scene: "box", moves: snip },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });

      // Загадка: the paper is only shown, with no button; a tap on it does nothing, one on a
      // picture chooses it.
      expect(await ids()).not.toEqual(expect.arrayContaining(["unfold"]));
      await tapOn("C3", "option-a");
      expect(await drawn("rect.flat-chosen")).toBe(1);

      // Ключ, step 2: the hint is the button; the last fold opened is the state the lesson writes.
      await view({ step: 1 });
      expect(await ids()).not.toEqual(expect.arrayContaining(["option-a"]));
      expect(await hint(["unfold"], 2, 1)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      expect(await drawn(".flat-undo.off")).toBe(1);
      await tapOn("unfold");
      const half = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(half?.state).toEqual({
        marks: {},
        paper: {
          folds: [
            { line: "h2", lay: "top" },
            { line: "v3", lay: "left" },
          ],
          punches: ["C5"],
          opened: 1,
        },
        option: null,
      });
      expect(await drawn(".flat-undo:not(.off)")).toBe(1);
      // One fold too many is taken back; at the step's own sheet the arrow says why it does nothing.
      await tapOn("unfold", "undo", "undo");
      expect(await drawn(".flat-undo.off")).toBe(1);
      const before = (await states()).length;
      await tapOn("undo");
      expect((await states()).length).toBe(before);
      expect(await words(".status")).toBe("There is nothing to take back here.");

      // Step 4: a picture takes no tap; the first fold opened, the sheet lies open.
      await view({ step: 2 });
      expect(await hint(["C2", "C5"], 7, 2)).toEqual(done(7));
      await tapOn("option-b");
      expect((await states()).length).toBe(before + 1);
      await tapOn("unfold");
      // Step 5: the learner makes no move, and the button, unseen, keeps its room.
      const room = (await parts(tab())).get("option-a")?.y;
      await learnerMoves(false);
      await view({ step: 3 });
      expect((await parts(tab())).get("option-a")?.y).toBe(room);
      await learnerMoves(true);

      // Развилка: one fold opened by the first option, both by the second, from the step's packet.
      await view({ step: 4 });
      expect(await drawn(".flat-hole")).toBe(1);
      await view({ step: 4, option: 0 });
      expect(await drawn(".flat-hole")).toBe(2);
      await view({ step: 4, option: 1 });
      expect(await drawn(".flat-hole")).toBe(4);
      await view({ step: 5 });
      expect(await drawn("rect.flat-chosen")).toBe(0);

      // Шкатулка: the riddle's paper again, its pictures no buttons.
      await view({ step: 6 });
      const laid = (await states()).length;
      await tapOn("option-c");
      expect((await states()).length).toBe(laid);

      const by = (await states()).map((m) => (m.params as { state: State }).state);
      const punched = last(key, packet);
      const opened = last(key, [...packet, OPEN]);
      const flat = last(key, [...packet, OPEN, OPEN]);
      expect(by).toEqual([
        last(riddle, [...snip, pick("a")]),
        // A view that lays the state already there, as step 5 does, changes nothing.
        ...[punched, opened, flat, opened, punched, opened, flat],
        last(fork, corner),
        last(fork, [...corner, OPEN]),
        last(fork, [...corner, BOTH]),
        last(box, snip),
      ]);
    },
  );

  test(
    "lets the learner fold, punch, open and go back on a task of the stage solved alone, whose pictures take no tap",
    slow,
    async () => {
      await open({ scene: task, mode: "child" });
      const scene = read(task);
      const moves = [fold("v3", "right"), fold("h2", "top"), punch("D3"), punch("C1"), OPEN];
      const laid = statesOf(cells, scene, moves);
      // A line's middle may be another's: its own quarter is tapped, as a finger would.
      for (const id of ["v3", "h2"]) {
        const line = (await parts(tab())).get(id);
        if (line === undefined) throw new Error(`no line ${id}`);
        const tall = line.height > line.width;
        await tab().mouse.click(
          line.x + line.width * (tall ? 0.5 : 0.25),
          line.y + line.height * (tall ? 0.25 : 0.5),
        );
      }
      await tapOn("D3", "C1", "unfold", "undo", "unfold", "option-e");
      const sent = (await states()).map((m) => m.params);
      expect(sent.slice(0, 5)).toEqual(reports(cells, scene, cells.start(scene), 0, moves));
      expect(sent.slice(5).map((params) => (params as { state: State }).state)).toEqual([
        laid[3],
        laid[4],
      ]);
      expect(await words(".status")).toBe("The options are pictures: they take no tap.");
    },
  );

  test(
    "lays a sheet resumed with both folds open as the step laid it by a tap on the arrow",
    slow,
    async () => {
      const view = { step: 0 };
      await open({
        mode: "child",
        segment: { scenes: { key }, steps: [{ scene: "key", moves: packet, hidden: pictures }] },
        resume: { state: last(key, [...packet, OPEN, OPEN]), version: 3, view },
      });
      expect(await drawn(".flat-undo:not(.off)")).toBe(1);
      await tapOn("undo");
      const [laid, ...more] = (await states()).map((m) => m.params as { state: State });
      expect(more).toEqual([]);
      expect(laid?.state).toEqual(last(key, packet));
      expect(await drawn(".flat-undo.off")).toBe(1);
    },
  );
});
