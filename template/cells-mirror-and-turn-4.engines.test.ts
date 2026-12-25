// The lesson of mirrors and turns of grade 4 on the flat panel of cells, in the engines, as the
// platform's host plays it: its stages laid by view — the riddle's napkin, only shown, folded corner
// onto corner; the key's sheet folded along both slanting lines and punched, the last fold ringed by
// its own part, each fold opened by a tap to the very JSON the lesson writes; and the fork's paper,
// on which each option lays the open sheet it supposes, the hole where none comes ringed —; and a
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
const straight = vectorScene("cells", "paper-slant-straight");

const read = (given: unknown): Scene => sceneOf(cells, given);
const fold = (line: string, lay = "top"): Move => ({ paper: { fold: { line, lay } } });
const punch = (cell: string): Move => ({ paper: { punch: { cell } } });
const suppose = (...holes: string[]): Move => ({ paper: { suppose: { holes } } });
const OPEN: Move = { paper: { unfold: {} } };

const napkin = [fold("d1"), punch("E2")];
const packet = [fold("d1"), fold("d2"), punch("F3")];
const single = [fold("d1"), punch("D1")];
const pictures = ["option-a", "option-b", "option-c"];
const options = [suppose("D1", "D6"), suppose("A4", "D1")];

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
          scenes: { riddle, key, fork },
          steps: [
            { scene: "riddle", moves: napkin },
            { scene: "key", moves: packet },
            { scene: "key", moves: [...packet, OPEN] },
            {
              scene: "fork",
              moves: single,
              hidden: pictures,
              fork: options.map((move, option) => ({ option, move })),
            },
          ],
        },
      });
      // The riddle: half of each cell on the fold is there, and the paper takes no tap.
      expect(await drawn(".flat-paper-half")).toBe(6);
      expect(await creases()).toEqual([1, 0]);

      // The key: the last fold ringed, then opened by the button; the first by a tap after it.
      await view({ step: 1 });
      expect(await hint(["d2"], 1, 1)).toEqual({ outcome: "done", version: 1 });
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
      await view({ step: 3, option: 0 });
      expect([await drawn(".flat-hole"), await drawn(".flat-stop")]).toEqual([2, 1]);
      await view({ step: 3, option: 1 });
      expect([await drawn(".flat-hole"), await drawn(".flat-stop")]).toEqual([2, 0]);

      const by = (await states()).map((m) => (m.params as { state: State }).state);
      expect(by).toEqual([
        last(key, packet),
        last(key, [...packet, OPEN]),
        last(key, [...packet, OPEN, OPEN]),
        last(fork, single),
        ...options.map((move) => last(fork, [...single, move])),
      ]);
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
