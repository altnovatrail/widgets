// The lesson of pieces of grade 3 on the flat panel of cells, in the engines, as the platform's host
// plays it at a phone's width: its stages laid by view — the riddle's flag over five patches; the
// key's one boat and set of six for its four steps, the second lays one piece by taps, the third and
// the fourth begin with it laid by their view's move, the fourth lays the other beside it, refused in
// words while it is not turned; the fork's boat painted where that piece lies, each option another
// piece laid over the squares left; the riddle again as Шкатулка —, each hint of its data a call of
// highlight, and no cell and no slot moved from step to step. Every state is held to what the kind's
// rules give in Node, and every message the widget sends to the protocol. A file apart from the other
// scenarios of cells, so that Vitest's workers play it beside them.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { cells } from "../kinds/cells/index.ts";
import type { Move } from "../kinds/cells/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const riddle = vectorScene("cells", "pieces-3-riddle");
const key = vectorScene("cells", "pieces-3-key");
const fork = vectorScene("cells", "pieces-3-fork");

/** E at the mast, and B on the squares it leaves. */
const E = ["A1", "B1", "C1", "C2", "C3"];
const B = ["A4", "B3", "B4", "C4", "C5"];
const lay = (named: readonly string[]): Move => ({ polyomino: { lay: { cells: [...named] } } });
const over = (piece: string): Move => ({ lay_on: { piece } });
const pick = (id: string): Move => ({ option: id });
const six = ["a", "b", "c", "d", "e", "f"].map((id) => `figure-${id}`);

describe.each(engines())("the lesson of pieces of grade 3 on cells in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios("cells", engine);
  const done = (version: number) => ({ outcome: "done", version });

  test(
    "lays the stages of the lesson by view, its hints as highlights, one piece laid by taps on the second step and the other on the fourth, refused before its turn, and the fork's lays",
    slow,
    async () => {
      const options = [over("a"), over("c")];
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [lay(E)] },
            { scene: "key", moves: [lay(E)] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
      await frameWidth(tab(), "298px");
      await quiet(tab());

      // Загадка: the learner guesses A, the hole's mirror image.
      await tapOn("option-a");
      expect(await drawn("rect.flat-chosen")).toBe(1);

      // Ключ, step 1: the whole set under the boat; the hint two squares to count from.
      await view({ step: 1 });
      expect(await hint(["A1", "A4"], 2, 1)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(2);
      const before = await parts(tab());
      expect([...E, ...B, ...six].filter((id) => !before.has(id))).toEqual([]);

      // Ключ, step 2: E, turned a quarter, laid at the mast's top.
      await view({ step: 2 });
      expect(await hint(["A1", "B1"], 2, 2)).toEqual(done(2));
      await tapOn("figure-e", "figure-e", "A1");
      expect(await drawn("text.flat-piece-letter")).toBe(1);
      expect(await drawn("path.flat-piece-gone")).toBe(1);

      // Ключ, step 3: E stands as the step before left it; the hint three squares of those left.
      await view({ step: 3 });
      expect(await drawn("text.flat-piece-letter")).toBe(1);
      expect(await hint(["A4", "B3", "C5"], 3, 3)).toEqual(done(3));

      // Ключ, step 4: B as it is drawn passes the boat, and turned half round it lies.
      await view({ step: 4 });
      expect(await hint(["figure-b"], 3, 4)).toEqual(done(3));
      await tapOn("figure-b", "A4");
      expect(await words("p.bar-said")).toBe("The piece does not fit on the board there.");
      await tapOn("figure-b", "figure-b", "A4");
      expect(await drawn("text.flat-piece-letter")).toBe(2);
      // No cell and no slot has moved; E and B lie turned in theirs, so their own boxes are another.
      const after = await parts(tab());
      for (const id of [...E, ...B, "figure-a", "figure-c", "figure-d", "figure-f"]) {
        expect(after.get(id), id).toEqual(before.get(id));
      }

      // Развилка: each option lays its piece over the squares left, one square bare and one outside.
      await view({ step: 5 });
      expect(await drawn("rect.flat-tile.yellow")).toBe(E.length);
      expect(await hint(["figure-a"], 5, 5)).toEqual(done(5));
      for (const option of [0, 1]) {
        await view({ step: 5, option });
        expect(await drawn("rect.flat-over")).toBe(B.length);
        expect(await drawn("rect.flat-left")).toBe(2);
      }

      // Шкатулка: the riddle again with nothing chosen; the learner taps D.
      await view({ step: 6 });
      expect(await drawn("rect.flat-chosen")).toBe(0);
      await tapOn("option-d");

      const [flag, boat, forked] = [riddle, key, fork].map((scene) => sceneOf(cells, scene));
      if (flag === undefined || boat === undefined || forked === undefined) throw new Error();
      const sent = (await states()).map((m) => (m.params as { state: unknown }).state);
      expect(sent).toEqual([
        ...statesOf(cells, flag, [pick("a")]),
        cells.start(boat),
        // The views of steps 3 and 4 find E laid by the learner, and lay nothing anew.
        ...statesOf(cells, boat, [lay(E), lay(B)]),
        cells.start(forked),
        ...options.flatMap((move) => statesOf(cells, forked, [move])),
        cells.start(flag),
        ...statesOf(cells, flag, [pick("d")]),
      ]);
    },
  );
});
