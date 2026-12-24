// The lesson of cutting of grade 3 on the flat panel of cells, in the engines, as the platform's
// host plays it at a phone's width: its stages laid by view — the riddle's lawn beside three ways,
// the key's cheese for its four steps, the cuts hidden on the first, the fork's carpet for both of
// its steps, the riddle again as Шкатулка —, each hint of its data a call of highlight; no cell and
// no cut moved from step to step; the fourth step cut by six taps to the very JSON the lesson
// writes, a side too many mended by a second tap; and the fork's options played as lays of the
// carpet's beds, a square over and one bare ringed or none.
// Every state is held to what the kind's rules give in Node, and every message the widget sends to
// the protocol. A file apart from the other scenarios of cells, so that Vitest's workers play it
// beside them.
import { describe, expect, test } from "vitest";
import { SIDE_REST } from "../drawing/cells/flatCuts.ts";
import { frameWidth } from "../drawing/play.engines.ts";
import { cells } from "../kinds/cells/index.ts";
import type { Move } from "../kinds/cells/kind.ts";
import type { State } from "../kinds/cells/sheet.ts";
import { type Box, engines, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const riddle = vectorScene("cells", "cutting-3-riddle");
const key = vectorScene("cells", "cutting-3-key-cut");
const fork = vectorScene("cells", "cutting-3-fork");

const pick = (id: string): Move => ({ option: id });
const cut = (side: string): Move => ({ cut: { side } });
const lay = (part: string): Move => ({ lay_on: { part, on: "a" } });
/** The sides of D's cut in the order a finger follows its line, one too many mended on the way. */
const TAPS = ["h2:3", "v3:C", "h3:4", "h3:3", "h3:2", "h3:2", "v2:D", "h4:2"];
const OPTIONS = ["option-a", "option-b", "option-c", "option-d"];
/** The cheese's fifteen squares. */
const CHEESE = [
  ...["A3", "A4", "B3", "B4"],
  ...["C1", "C2", "C3", "C4"],
  ...["D1", "D2", "D3", "D4"],
  ...["E2", "E3", "E4"],
];

describe.each(engines())("the lesson of cutting of grade 3 on cells in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("cells", engine);
  const done = (version: number) => ({ outcome: "done", version });

  test(
    "lays the stages of the lesson by view, its hints as highlights, the cheese cut as D by taps to the state the lesson writes, and the fork's lays of the carpet's beds",
    slow,
    async () => {
      const options = [lay("c"), lay("b")];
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
            { scene: "fork", moves: [] },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
      await frameWidth(tab(), "298px");
      await quiet(tab());

      // Загадка: the learner guesses by a tap on a way, B; the hint is the three mushrooms.
      expect(await hint(["A3", "C4", "E2"], 0, 1)).toEqual(done(0));
      expect(await drawn("rect.mark.highlight")).toBe(3);
      await tapOn("option-b");
      expect(await drawn("rect.flat-chosen")).toBe(1);

      // Ключ, step 1: the cheese alone, its cuts hidden; steps 2 to 4 show them, and nothing moves.
      await view({ step: 1 });
      expect(await drawn("rect.flat-copy")).toBe(0);
      const first = await parts(tab());
      expect(OPTIONS.filter((id) => first.has(id))).toEqual([]);
      expect(CHEESE.filter((id) => !first.has(id))).toEqual([]);
      const hints = [["option-c"], ["option-c", "option-d"], ["option-d"]];
      const seen: ReadonlyMap<string, Box>[] = [];
      for (const [i, ids] of hints.entries()) {
        await view({ step: 2 + i });
        expect(await hint(ids, 2, 2 + i)).toEqual(done(2));
        expect(await drawn("rect.mark.highlight")).toBe(ids.length);
        seen.push(await parts(tab()));
      }
      for (const now of seen) {
        for (const id of CHEESE) expect(now.get(id), id).toEqual(first.get(id));
        for (const id of OPTIONS) expect(now.get(id), id).toEqual(seen[0]?.get(id));
      }

      // Ключ, step 4: D's six sides, and one too many mended by a tap after the rest a side takes.
      for (const [i, side] of TAPS.entries()) {
        if (side === TAPS[i - 1]) await tab().waitForTimeout(SIDE_REST);
        await tapOn(side);
      }
      expect(await drawn("rect.flat-slit")).toBe(6);
      const last = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(last?.state).toEqual({
        marks: {},
        cut: ["v2:D", "v3:C", "h2:3", "h3:3", "h3:4", "h4:2"],
        option: null,
      });

      // Развилка: the hint the letters of A and C, corner to corner; C covers A, and B leaves a
      // square over and one bare. Its second step lays the carpet as it was.
      await view({ step: 5 });
      const at = 2 + TAPS.length + 1;
      expect(await hint(["thing-a", "thing-c"], at, 5)).toEqual(done(at));
      expect(await drawn("rect.mark.highlight")).toBe(2);
      for (const [option, left] of [
        [0, 0],
        [1, 2],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn("rect.flat-over")).toBe(5);
        expect(await drawn("rect.flat-left")).toBe(left);
      }
      await view({ step: 6 });
      expect(await drawn("rect.flat-over")).toBe(0);

      // Шкатулка: the riddle again, nothing chosen.
      await view({ step: 7 });
      expect(await drawn("rect.flat-chosen")).toBe(0);

      const [lawn, cheese, carpet] = [riddle, key, fork].map((given) => sceneOf(cells, given));
      if (lawn === undefined || cheese === undefined || carpet === undefined) throw new Error();
      const sent = (await states()).map((m) => (m.params as { state: State }).state);
      expect(sent).toEqual([
        ...statesOf(cells, lawn, [pick("b")]),
        cells.start(cheese),
        ...statesOf(cells, cheese, TAPS.map(cut)),
        cells.start(carpet),
        ...options.map((move) => statesOf(cells, carpet, [move])[0]),
        cells.start(carpet),
        cells.start(lawn),
      ]);
    },
  );
});
