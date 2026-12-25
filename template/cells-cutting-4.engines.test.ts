// The lesson of cutting of grade 4 on the flat panel of cells, in the engines, as the platform's
// host plays it at a phone's width: its stages laid by view — the riddle's wall over four pieces in
// one line; the key's one floor and set of four for its five steps, the third lays a piece over both
// stars by taps, the fourth and the fifth begin with it laid by their view's move, the fifth lays
// the other beside it, turned over; the fork's roof, each option a piece laid over its gap; the
// riddle again as Шкатулка and its last question's wall —, each hint of its data a call of
// highlight, and no cell and no slot moved from step to step. Every state is held to what the kind's
// rules give in Node, and every message the widget sends to the protocol. A file apart from the
// other scenarios of cells, so that Vitest's workers play it beside them.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { cells } from "../kinds/cells/index.ts";
import type { Move } from "../kinds/cells/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const riddle = vectorScene("cells", "cutting-4-riddle");
const key = vectorScene("cells", "cutting-4-key");
const fork = vectorScene("cells", "cutting-4-fork");
const box = vectorScene("cells", "cutting-4-box");

/** A over both stars, and C on the squares it leaves. */
const A = ["A1", "A2", "A3", "A4", "B1", "B2", "C1"];
const C = ["B3", "B4", "C2", "C3", "C4", "D1", "D2", "D3", "D4"];
const lay = (named: readonly string[]): Move => ({ polyomino: { lay: { cells: [...named] } } });
const over = (piece: string): Move => ({ lay_on: { piece } });
const pick = (id: string): Move => ({ option: id });
const four = ["figure-a", "figure-b", "figure-c", "figure-d"];

describe.each(engines())("the lesson of cutting of grade 4 on cells in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios("cells", engine);
  const done = (version: number) => ({ outcome: "done", version });

  test(
    "lays the stages of the lesson by view, its hints as highlights, the first piece laid by taps on the third step and the other, turned over, on the fifth, refused before its turn, and the fork's lays",
    slow,
    async () => {
      const options = [over("a"), over("b")];
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork, box },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [lay(A)] },
            { scene: "key", moves: [lay(A)] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
      await frameWidth(tab(), "298px");
      await quiet(tab());

      // Загадка: the learner guesses A, whose legs leave a gap.
      await tapOn("option-a");
      expect(await drawn("rect.flat-chosen")).toBe(1);

      // Ключ, steps 1 and 2: the floor with its stars over the whole set; a line of the floor lit.
      await view({ step: 1 });
      expect(await hint(["A1", "A2", "A3", "A4"], 2, 1)).toEqual(done(2));
      const before = await parts(tab());
      expect([...A, ...C, ...four].filter((id) => !before.has(id))).toEqual([]);
      const lies = four.map((id) => before.get(id)?.y ?? 0);
      expect(Math.max(...lies) - Math.min(...lies)).toBeLessThan(64);
      await view({ step: 2 });
      expect(await hint(["figure-a"], 2, 2)).toEqual(done(2));

      // Ключ, step 3: A, turned a quarter, laid over both stars.
      await view({ step: 3 });
      expect(await hint(["A4", "B1"], 2, 3)).toEqual(done(2));
      await tapOn("figure-a", "figure-a", "A1");
      expect(await drawn("text.flat-piece-letter")).toBe(1);
      expect(await drawn("path.flat-piece-gone")).toBe(1);

      // Ключ, step 4: A stands as the step before left it.
      await view({ step: 4 });
      expect(await drawn("text.flat-piece-letter")).toBe(1);
      expect(await hint(["figure-b"], 3, 4)).toEqual(done(3));

      // Ключ, step 5: C as it is drawn passes the floor's side; four taps more turn it over and round.
      await view({ step: 5 });
      expect(await hint(["figure-c"], 3, 5)).toEqual(done(3));
      await tapOn("figure-c", "B3");
      expect(await words("p.bar-said")).not.toBe("");
      await tapOn("figure-c", "figure-c", "figure-c", "figure-c", "B3");
      expect(await drawn("text.flat-piece-letter")).toBe(2);
      // No cell and no slot has moved; A and C lie turned in theirs, so their own boxes are another.
      const after = await parts(tab());
      for (const id of [...A, ...C, "figure-b", "figure-d"]) {
        expect(after.get(id), id).toEqual(before.get(id));
      }

      // Развилка: A leaves a square of the gap bare, B covers it.
      await view({ step: 6 });
      expect(await hint(["figure-a", "figure-b"], 5, 6)).toEqual(done(5));
      for (const [option, squares, left] of [
        [0, 8, 1],
        [1, 9, 0],
      ] as const) {
        await view({ step: 6, option });
        expect(await drawn("rect.flat-over")).toBe(squares);
        expect(await drawn("rect.flat-left")).toBe(left);
      }

      // Шкатулка: the last question's wall with nothing chosen.
      await view({ step: 7 });
      expect(await drawn("rect.flat-chosen")).toBe(0);
      await tapOn("option-b");

      const [wall, floor, roof, last] = [riddle, key, fork, box].map((s) => sceneOf(cells, s));
      if (!wall || !floor || !roof || !last) throw new Error("a scene does not read");
      const sent = (await states()).map((m) => (m.params as { state: unknown }).state);
      expect(sent).toEqual([
        ...statesOf(cells, wall, [pick("a")]),
        cells.start(floor),
        // The views of steps 4 and 5 find A laid by the learner, and lay nothing anew.
        ...statesOf(cells, floor, [lay(A), lay(C)]),
        cells.start(roof),
        ...options.flatMap((move) => statesOf(cells, roof, [move])),
        cells.start(last),
        ...statesOf(cells, last, [pick("b")]),
      ]);
    },
  );
});
