// The lesson of cutting of grade 5 on the flat panel of cells, played by touch in the platform's
// host: the key's stickers laid step by step on one lid, the fork's corner lifted and two laid in
// its place, and the box's fourth.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { cells } from "../kinds/cells/index.ts";
import type { Move } from "../kinds/cells/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { longest, scenarios, sceneOf, statesOf, vectorScene } from "./scenarios.engines.ts";

const key = vectorScene("cells", "cutting-5-key");
const two = vectorScene("cells", "cutting-5-key-two");
const fork = vectorScene("cells", "cutting-5-fork-corner");
const box = vectorScene("cells", "cutting-5-box");

const lay = (named: string): Move => ({ polyomino: { lay: { cells: named.split(" ") } } });
const [MAYA, SECOND, THIRD, FOURTH] = [
  ...["A1 A2 A3 B1 B2 B3", "A4 A5 B4 B5 C4 C5", "D3 D4 D5 E3 E4 E5", "C1 C2 D1 D2 E1 E2"].map(lay),
] as [Move, Move, Move, Move];
const LEO = ["A1 A2 B1", "A3 B3 B4", "C1 C2 D2", "C4 D3 D4"].map(lay);
const TWO = ["B2 C2 C3", "C1 D1 D2"].map(lay);
const OFF: Move = { polyomino: { lift: { cell: "C1" } } };
const ROWS = ["A1 A2", "B1 B2", "C1 C2"].map(lay);

describe.each(engines())("the lesson of cutting of grade 5 on cells in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios("cells", engine);
  const done = (version: number) => ({ outcome: "done", version });

  test(
    "lays the stages of the lesson by view, its hints as highlights, and by taps the second sticker, the last two, the corner lifted and the two in its place, and the box's fourth",
    longest,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { key, key_two: two, fork, box },
          steps: [
            { scene: "key", moves: [] },
            { scene: "key_two", moves: [MAYA] },
            { scene: "key", moves: [MAYA, SECOND] },
            { scene: "key", moves: [MAYA, SECOND, THIRD, FOURTH] },
            { scene: "fork", moves: LEO, fork: [{ option: 1, move: OFF }] },
            { scene: "fork", moves: [...LEO, OFF] },
            { scene: "box", moves: ROWS },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
      await frameWidth(tab(), "298px");
      await quiet(tab());

      // Ключ, steps 1 and 2: the bare lid; its top row lit.
      expect(await hint(["A1", "A2", "A3", "A4", "A5"], 0, 1)).toEqual(done(0));
      const before = await parts(tab());

      // Step 3, on the lid that takes two: Maya's lies there, the learner turns the sticker a quarter
      // and lays it in the corner; a third is refused, and the panel says so.
      await view({ step: 1 });
      // The sticker laid and the one under the lid.
      expect(await drawn("path.flat-piece-edge")).toBe(2);
      expect(await hint(["A4", "A5"], 1, 2)).toEqual(done(1));
      await tapOn("shape-1", "shape-1", "A4");
      expect(await words("p.bar-said")).toBe("");
      await tapOn("D1");
      expect(await words("p.bar-said")).not.toBe("");

      // Step 4: the two stand as the step before left them, and the learner covers the lower corners;
      // a sticker laid lets the one under the lid go, which keeps its turn.
      await view({ step: 2 });
      expect(await hint(["E5"], 3, 3)).toEqual(done(3));
      await tapOn("shape-1", "D3", "shape-1", "shape-1", "C1");

      // Step 5: the four lie; no cell of the lid has moved.
      await view({ step: 3 });
      const after = await parts(tab());
      for (const row of "ABCDE") {
        for (const col of "12345") expect(after.get(row + col)).toEqual(before.get(row + col));
      }

      // Развилка: the pick lifts one sticker, and two go in where it lay.
      await view({ step: 4 });
      expect(await hint(["A4", "B2", "C3", "D1"], 6, 4)).toEqual(done(6));
      await view({ step: 4, option: 1 });
      await view({ step: 5 });
      // Three quarters round, the sticker fits the middle, and then the corner the same way.
      await tapOn("shape-1", "shape-1", "shape-1", "shape-1", "B2", "shape-1", "C1");

      // Шкатулка: Omar's three, and the fourth upright in the column left.
      await view({ step: 6 });
      expect(await hint(["A3", "B3", "C3"], 10, 5)).toEqual(done(10));
      await tapOn("shape-1", "shape-1", "A3");

      const at = (given: unknown, moves: readonly Move[]) =>
        statesOf(cells, sceneOf(cells, given), moves).at(-1);
      const sent = (await states()).map((m) => (m.params as { state: unknown }).state);
      expect(sent).toEqual([
        at(two, [MAYA]),
        at(two, [MAYA, SECOND]),
        at(key, [MAYA, SECOND]),
        at(key, [MAYA, SECOND, THIRD]),
        // The view of step 5 finds the four as the learner laid them, and that of the fork's second
        // step the corner lifted by the pick: neither lays anything anew.
        at(key, [MAYA, SECOND, THIRD, FOURTH]),
        at(fork, LEO),
        at(fork, [...LEO, OFF]),
        at(fork, [...LEO, OFF, ...TWO.slice(0, 1)]),
        at(fork, [...LEO, OFF, ...TWO]),
        at(box, ROWS),
        at(box, [...ROWS, lay("A3 B3")]),
      ]);
    },
  );
});
