// The lesson of mirrors and turns of grade 4 on the flat panel of cells, in the engines, as the
// platform's host plays it: its stages laid by view — the riddle's sheet, only shown, folded corner
// onto corner, a tap on a picture choosing it; the key's sheet folded along both slanting lines and punched, the last fold ringed by
// its own part, each fold opened by a tap to the very JSON the lesson writes; and the fork's paper,
// on which each of the three options lays the open sheet it supposes, the hole where none comes
// ringed; and the riddle's sheet again, its pictures no buttons —; a task of the stage solved alone,
// folded and punched from the start; and a
// sheet the learner folds along its slanting lines by taps, where a punch on the fold is refused in
// words. Every state is held to what the kind's rules give in Node. A file apart from the other
// scenarios of cells, so that Vitest's workers play it beside them.
import { describe, expect, test } from "vitest";
import { cells } from "../kinds/cells/index.ts";
import type { Move, Scene } from "../kinds/cells/kind.ts";
import type { State } from "../kinds/cells/sheet.ts";
import { engines, parts } from "./harness.ts";
import { reports, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const riddle = vectorScene("cells", "mirror-and-turn-4-riddle");
const key = vectorScene("cells", "mirror-and-turn-4-key");
const fork = vectorScene("cells", "mirror-and-turn-4-fork");
const box = vectorScene("cells", "mirror-and-turn-4-box");
const task = vectorScene("cells", "mirror-and-turn-cells-lantern-side");
const straight = vectorScene("cells", "paper-slant-straight");

const read = (given: unknown): Scene => sceneOf(cells, given);
const fold = (line: string, lay = "top"): Move => ({ paper: { fold: { line, lay } } });
const punch = (cell: string): Move => ({ paper: { punch: { cell } } });
const suppose = (...holes: string[]): Move => ({ paper: { suppose: { holes } } });
const OPEN: Move = { paper: { unfold: {} } };

const napkin = [fold("d1"), punch("C1")];
const packet = [fold("d1"), fold("d2"), punch("F3")];
const single = [fold("d2"), punch("E6")];
const options = [suppose("E1", "E6"), suppose("A2", "E6"), suppose("B1", "E6")];

const last = (scene: unknown, moves: readonly Move[]): State =>
  statesOf(cells, read(scene), moves).at(-1) as State;

describe.each(engines())("the lesson of mirrors and turns of grade 4 on cells in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios("cells", engine);
  /** How many slanting folds the paper shows closed, and how many opened. */
  const creases = async () => [
    await drawn(".flat-crease:not(.opened)"),
    await drawn(".flat-crease.opened"),
  ];

  test(
    "lays the stages by view, rings the last fold by its part, opens both by taps, and lays each option's supposed sheet",
    slow,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork, box },
          steps: [
            { scene: "riddle", moves: napkin },
            { scene: "key", moves: packet },
            { scene: "key", moves: [...packet, OPEN] },
            {
              scene: "fork",
              moves: single,
              fork: options.map((move, option) => ({ option, move })),
            },
            { scene: "box", moves: napkin },
          ],
        },
      });
      // The riddle: half of each cell on the fold is there; the paper takes no tap, a picture does.
      expect(await drawn(".flat-paper-half")).toBe(4);
      expect(await creases()).toEqual([1, 0]);
      await tapOn("B1", "option-a");
      expect(await drawn("rect.flat-chosen")).toBe(1);

      // The key: the last fold ringed, then opened by the button; the first by a tap after it.
      await view({ step: 1 });
      expect(await hint(["d2"], 2, 1)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("rect.mark.highlight")).toBe(1);
      expect(await creases()).toEqual([2, 0]);
      await tapOn("unfold");
      expect(await creases()).toEqual([1, 1]);
      expect(await drawn(".flat-hole")).toBe(2);
      await view({ step: 2 });
      await tapOn("unfold");
      expect(await drawn(".flat-hole")).toBe(4);
      expect(await creases()).toEqual([0, 2]);

      // The fork: each option's open sheet, the wrong hole of the first ringed.
      await view({ step: 3 });
      expect(await drawn(".flat-hole")).toBe(1);
      for (const [option, wrong] of [1, 0, 1].entries()) {
        await view({ step: 3, option });
        expect([await drawn(".flat-hole"), await drawn(".flat-stop")]).toEqual([2, wrong]);
      }

      // Шкатулка: the riddle's paper again, its pictures no buttons.
      await view({ step: 4 });
      const laid = (await states()).length;
      await tapOn("option-b");
      expect((await states()).length).toBe(laid);

      const by = (await states()).map((m) => (m.params as { state: State }).state);
      expect(by).toEqual([
        last(riddle, [...napkin, { option: "a" }]),
        last(key, packet),
        last(key, [...packet, OPEN]),
        last(key, [...packet, OPEN, OPEN]),
        last(fork, single),
        ...options.map((move) => last(fork, [...single, move])),
        last(box, napkin),
      ]);
    },
  );

  test(
    "lays a task's paper folded and punched from the start, with no button and no tap",
    slow,
    async () => {
      await open({ scene: task, mode: "child" });
      expect(await creases()).toEqual([2, 0]);
      const ids = [...(await parts(tab())).keys()];
      expect(ids).toEqual(expect.arrayContaining(["B1", "C1", "option-e"]));
      expect(ids).not.toContain("unfold");
      await tapOn("B1", "C1", "option-a");
      expect(await states()).toEqual([]);
    },
  );

  test(
    "lets the learner fold along the slanting lines by taps, and says why a punch on the fold goes through nothing",
    slow,
    async () => {
      await open({ scene: key, mode: "child" });
      await tapOn("d1", "d2", "E5");
      expect(await words(".status")).toBe(
        "The fold runs through that square: only half of it is there.",
      );
      await tapOn("F3", "unfold", "unfold");
      const scene = read(key);
      expect((await states()).map((m) => m.params)).toEqual(
        reports(cells, scene, cells.start(scene), 0, [...packet, OPEN, OPEN]),
      );
    },
  );

  test(
    "shows a slanting line once the straight fold leaves a square, and folds along it",
    slow,
    async () => {
      await open({ scene: straight, mode: "child" });
      expect((await parts(tab())).has("d1")).toBe(false);
      await tapOn("v3", "d1", "C4", "unfold", "unfold");
      const scene = read(straight);
      const moves = [fold("v3", "left"), fold("d1"), punch("C4"), OPEN, OPEN];
      expect((await states()).map((m) => m.params)).toEqual(
        reports(cells, scene, cells.start(scene), 0, moves),
      );
    },
  );
});
