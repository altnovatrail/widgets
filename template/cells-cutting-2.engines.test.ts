// The lesson of cutting of grade 2 on the flat panel of cells, in the engines, as the platform's
// host plays it: its stages laid by view — the riddle's garden bed under three ways, the key's cake
// for its four steps, the cuts hidden on the first, the fork's mat, the riddle again as Шкатулка —,
// each hint of its data a call of highlight; no cell and no cut moved from step to step; the fourth step cut by twelve taps to the very JSON the lesson
// writes, a double tap on a side cutting it once; and the fork's options played as lays of the
// mat's parts, a square over and one bare ringed or none.
// Every state is held to what the kind's rules give in Node, and every message the widget sends to
// the protocol. A file apart from the other scenarios of cells, so that Vitest's workers play it
// beside them.
import { describe, expect, test } from "vitest";
import { SIDE_REST } from "../drawing/cells/flatCuts.ts";
import { cells } from "../kinds/cells/index.ts";
import type { Move } from "../kinds/cells/kind.ts";
import type { State } from "../kinds/cells/sheet.ts";
import { type Box, engines, parts } from "./harness.ts";
import { scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const riddle = vectorScene("cells", "cutting-2-riddle");
const key = vectorScene("cells", "cutting-2-key-cut");
const fork = vectorScene("cells", "cutting-2-fork");

const pick = (id: string): Move => ({ option: id });
const cut = (side: string): Move => ({ cut: { side } });
const lay = (part: string): Move => ({ lay_on: { part, on: "b" } });
/** The sides of C's cut in the order a finger follows its line. */
const TAPS = ["v3:A", "h1:3", "v2:B", "h2:3", "v3:C", "h3:4"].concat([
  "v1:B",
  "h1:1",
  "v2:C",
  "h2:2",
  "v1:D",
  "h3:2",
]);
const OPTIONS = ["option-a", "option-b", "option-c", "option-d"];
const cake = ["A", "B", "C", "D"].flatMap((row) => [1, 2, 3, 4].map((n) => `${row}${n}`));

describe.each(engines())("the lesson of cutting of grade 2 on cells in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("cells", engine);
  const done = (version: number) => ({ outcome: "done", version });

  test(
    "lays the stages of the lesson by view, its hints as highlights, the cake cut as C by taps to the state the lesson writes, and the fork's lays of the mat's parts",
    slow,
    async () => {
      const options = [lay("d"), lay("a")];
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: OPTIONS },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });

      // Загадка: the learner guesses by a tap on a way, A.
      await tapOn("option-a");
      expect(await drawn("rect.flat-chosen")).toBe(1);

      // Ключ, step 1: the cake alone, its cuts hidden; steps 2 to 4 show them, and nothing moves.
      await view({ step: 1 });
      expect(await drawn("rect.flat-copy")).toBe(0);
      const first = await parts(tab());
      expect(OPTIONS.filter((id) => first.has(id))).toEqual([]);
      const hints = [
        { ids: ["option-c"], outlines: 1 },
        // B1 and B2, side by side, are outlined as one.
        { ids: ["B1", "B2", "C4", "D2"], outlines: 3 },
        { ids: ["option-c"], outlines: 1 },
      ];
      const seen: ReadonlyMap<string, Box>[] = [];
      for (const [i, { ids, outlines }] of hints.entries()) {
        await view({ step: 2 + i });
        expect(await hint(ids, 2, 1 + i)).toEqual(done(2));
        expect(await drawn("rect.mark.highlight")).toBe(outlines);
        seen.push(await parts(tab()));
      }
      for (const now of seen) {
        for (const id of cake) expect(now.get(id), id).toEqual(first.get(id));
        for (const id of OPTIONS) expect(now.get(id), id).toEqual(seen[0]?.get(id));
      }

      // Ключ, step 4: a double tap cuts its side once; the other eleven follow C's line.
      const { x, y, width, height } = first.get(TAPS[0] as string) as Box;
      await tab().mouse.dblclick(x + width / 2, y + height / 2);
      await tab().waitForTimeout(SIDE_REST);
      await tapOn(...TAPS.slice(1));
      expect(await drawn("rect.flat-slit")).toBe(12);
      const last = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(last?.state).toEqual({
        marks: {},
        cut: [
          ...["v1:B", "v1:D", "v2:B", "v2:C", "v3:A", "v3:C"],
          ...["h1:1", "h1:3", "h2:2", "h2:3", "h3:2", "h3:4"],
        ],
        option: null,
      });

      // Развилка: the hint the letters of B and A, side by side in one outline; D covers B, and A
      // leaves a square over and one bare.
      await view({ step: 5 });
      expect(await hint(["thing-b", "thing-a"], 15, 4)).toEqual(done(15));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      for (const [option, left] of [
        [0, 0],
        [1, 2],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn("rect.flat-over")).toBe(4);
        expect(await drawn("rect.flat-left")).toBe(left);
      }

      // Шкатулка: the riddle again, nothing chosen.
      await view({ step: 6 });
      expect(await drawn("rect.flat-chosen")).toBe(0);

      const [bed, cakeScene, mat] = [riddle, key, fork].map((given) => sceneOf(cells, given));
      if (bed === undefined || cakeScene === undefined || mat === undefined) throw new Error();
      const sent = (await states()).map((m) => (m.params as { state: State }).state);
      expect(sent).toEqual([
        ...statesOf(cells, bed, [pick("a")]),
        cells.start(cakeScene),
        ...statesOf(cells, cakeScene, TAPS.map(cut)),
        cells.start(mat),
        ...options.map((move) => statesOf(cells, mat, [move])[0]),
        cells.start(bed),
      ]);
    },
  );
});
