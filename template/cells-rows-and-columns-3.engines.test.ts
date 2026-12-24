// The lesson of rows and columns of grade 3 on the flat panel of cells, in the engines, as the
// platform's host plays it at a phone's width: its stages laid by view — the riddle's mosaic of four
// shapes, guessed by a fill of the "?"; the key's one square with a frame of a sum for its four
// steps, the row of options hidden on the first two, the number of the second laid by the third's
// view and the whole square filled by taps on the fourth; the fork's square, whose options lay each
// a number on top of the frame, and the step after it with the frame filled; the riddle again as
// Шкатулка, its triangle laid by the second step's view —, each hint of its data a call of
// highlight on a place, a row, a column or the frame, and no place moved from step to step. Every
// state is held to what the kind's rules give in Node, and every message the widget sends to the
// protocol. A file apart from the other scenarios of cells, so that Vitest's workers play it beside
// them.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { cells } from "../kinds/cells/index.ts";
import type { Move } from "../kinds/cells/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { longest, scenarios, sceneOf, statesOf, vectorScene } from "./scenarios.engines.ts";

const riddle = vectorScene("cells", "rows-and-columns-3-riddle");
const key = vectorScene("cells", "rows-and-columns-3-key");
const fork = vectorScene("cells", "rows-and-columns-3-fork");

const fill = (at: string, thing: string): Move => ({ fill: { at, thing } });

/** The number of the key's second step, the one of its third, and the fourth step's fills in turn. */
const SURE = fill("B4", "three");
const ASKED = fill("C4", "two");
const REST: readonly (readonly [string, string])[] = [
  ["D4", "four"],
  ["C2", "three"],
  ["D1", "two"],
  ["B1", "four"],
  ["B2", "two"],
  ["A1", "three"],
  ["A2", "four"],
];
const TOPS = [fill("C3", "three"), fill("C3", "four")];
const FRAME = [fill("C3", "four"), fill("D3", "three")];
const CORNER = fill("D4", "triangle");

describe.each(engines())("the lesson of rows and columns of grade 3 on cells in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios("cells", engine);
  const done = (version: number) => ({ outcome: "done", version });
  /** A hint's parts, each ringed by one outline, at the version that stands. */
  const hinted = async (batch: number, ...ids: string[]) => {
    const last = (await states()).at(-1)?.params as { version: number } | undefined;
    const now = last?.version ?? 0;
    expect(await hint(ids, now, batch)).toEqual(done(now));
    expect(await drawn("rect.mark.highlight")).toBe(ids.length);
  };
  /** The IDs of the parts of the row of options that the panel reports. */
  const options = async () =>
    [...(await parts(tab())).keys()].filter((id) => id === "box" || id.startsWith("box-"));

  test(
    "lays the stages of the lesson by view, its hints as highlights, the row of options hidden and shown with no place moved, the key's square filled by taps and the fork's numbers laid in the frame",
    longest,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: ["box"] },
            { scene: "key", moves: [], hidden: ["box"] },
            { scene: "key", moves: [SURE] },
            { scene: "key", moves: [SURE, ASKED] },
            {
              scene: "fork",
              moves: [],
              hidden: ["box"],
              fork: TOPS.map((move, option) => ({ option, move })),
            },
            { scene: "fork", moves: FRAME },
            { scene: "riddle", moves: [], hidden: ["box"] },
            { scene: "riddle", moves: [CORNER] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
      await frameWidth(tab(), "298px");
      await quiet(tab());

      // Загадка: the learner guesses the triangle; a thing tapped with no place chosen says so.
      expect(await hint(["A4"], 0, 1)).toEqual(done(0));
      await tapOn("A4", "box-triangle");
      expect((await parts(tab())).get("A4")?.width).toBeCloseTo(48);

      // Ключ, steps 1 and 2: no row of options; the hints the frame, then the row of the sure place.
      await view({ step: 1 });
      await hinted(2, "frame-f1");
      expect(await options()).toEqual([]);
      expect(await words("text.sum-number")).toBe("6");
      const before = await parts(tab());
      await view({ step: 2 });
      await hinted(3, "row-B");

      // Ключ, step 3: the 3 laid by the view, the row of options under the square; the hint two lines.
      await view({ step: 3 });
      await hinted(4, "row-C", "column-4");
      expect(await options()).toEqual(["box", "box-one", "box-two", "box-three", "box-four"]);
      const shown = await parts(tab());
      for (const [id, box] of before) expect(shown.get(id), id).toEqual(box);
      for (const [id, box] of shown) {
        expect(Math.min(box.width, box.height), id).toBeGreaterThanOrEqual(24);
      }

      // Ключ, step 4: the 2 laid too; every place left filled by taps, to the state the step expects.
      await view({ step: 4 });
      await hinted(5, "column-4");
      for (const [cell, thing] of REST) await tapOn(cell, `box-${thing}`);
      const last = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(last?.state).toEqual({
        marks: {},
        filled: {
          ...{ A1: "three", A2: "four", B1: "four", B2: "two", B4: "three" },
          ...{ C2: "three", C4: "two", D1: "two", D4: "four" },
        },
      });

      // Развилка: each option lays its number on top of the frame, in place of the one before.
      await view({ step: 5 });
      await hinted(6, "row-C");
      expect(await options()).toEqual([]);
      for (const option of [0, 1]) await view({ step: 5, option });
      expect(await words("text.sum-number")).toBe("7");

      // The number after it: the frame filled by the view, the row of options back.
      await view({ step: 6 });
      await hinted(7, "row-C");
      expect(await options()).toHaveLength(5);

      // Шкатулка: the mosaic with nothing filled, then the triangle in its corner; the learner taps
      // the circle in.
      await view({ step: 7 });
      await hinted(8, "A4");
      await view({ step: 8 });
      await hinted(9, "row-A", "column-4");
      await tapOn("A4", "box-circle");

      const [mosaic, square, framed] = [riddle, key, fork].map((scene) => sceneOf(cells, scene));
      if (mosaic === undefined || square === undefined || framed === undefined) throw new Error();
      const filled = statesOf(cells, square, [SURE, ASKED, ...REST.map((r) => fill(...r))]);
      const tops = TOPS.map((move) => statesOf(cells, framed, [move])[0]);
      const corner = statesOf(cells, mosaic, [CORNER, fill("A4", "circle")]);
      const seen: unknown[] = (await states()).map((m) => (m.params as { state: unknown }).state);
      expect(seen).toEqual([
        ...statesOf(cells, mosaic, [fill("A4", "triangle")]),
        cells.start(square),
        ...filled,
        cells.start(framed),
        ...tops,
        statesOf(cells, framed, FRAME)[1],
        cells.start(mosaic),
        ...corner,
      ]);
    },
  );
});
