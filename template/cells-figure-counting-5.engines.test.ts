// The lesson of counting figures of grade 5 on the flat panel of cells, played by touch in the
// platform's host: the four lines round the yellow part chosen by their ends, the pairs stood by the
// steps' views, the tables under the same grid, the fork's three ways, and the box with its reasons.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { cells } from "../kinds/cells/index.ts";
import type { Move } from "../kinds/cells/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { longest, scenarios, sceneOf, statesOf, vectorScene } from "./scenarios.engines.ts";

const vector = (name: string) => vectorScene("cells", `figure-counting-5-${name}`);
const [yellow, upright, level] = [vector("key-yellow"), vector("key-upright"), vector("key-level")];
const [key, fork, box, why] = [vector("key"), vector("fork"), vector("box"), vector("box-why")];

const suppose = (...lines: readonly string[]): Move => ({ lines: { suppose: [...lines] } });
const line = (named: string): Move => ({ lines: { line: named } });
const SMALL = suppose("v0", "v1", "h0", "h1");
const WHOLE = suppose("v0", "v3", "h0", "h3");
const TWICE = suppose("v2", "v0", "h1", "h0");

describe.each(engines())("the lesson of counting figures of grade 5 on cells in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("cells", engine);
  const done = (version: number) => ({ outcome: "done", version });

  test(
    "takes the four lines by taps on their ends, lays the pairs of each step and the tables under one grid, and the lines each option of the fork reckons with",
    longest,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { yellow, upright, level, key, fork, box, why },
          steps: [
            { scene: "yellow", moves: [] },
            { scene: "upright", moves: [] },
            { scene: "upright", moves: [suppose("v0", "v1")] },
            { scene: "level", moves: [suppose("h0", "h1")] },
            { scene: "key", moves: [suppose("v1", "v3", "h0", "h2")] },
            {
              scene: "fork",
              moves: [],
              fork: [SMALL, WHOLE, TWICE].map((move, option) => ({ option, move })),
            },
            { scene: "fork", moves: [suppose("v0", "v2", "h0", "h1")] },
            { scene: "box", moves: [] },
            { scene: "why", moves: [suppose("v0", "v3", "h0", "h1")] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
      await frameWidth(tab(), "298px");
      await quiet(tab());

      // Ключ, step 1: the right edge left out, then tapped in place of the line beside it.
      expect(await hint(["B2", "B3", "B4"], 0, 1)).toEqual(done(0));
      const before = await parts(tab());
      await tapOn("v1", "v3", "h1", "h2");
      expect(await drawn(".flat-between")).toBe(1);
      await tapOn("v4");
      expect(await drawn(".flat-line.chosen")).toBe(4);

      // Steps 2 to 5: the grid and the ends of its lines stay where they stood.
      const still = async () => {
        const after = await parts(tab());
        for (const id of ["A1", "B4", "v0", "v4", "h0", "h2"]) {
          expect(after.get(id), id).toEqual(before.get(id));
        }
        return after;
      };
      await view({ step: 1 });
      expect(await drawn(".flat-line.chosen")).toBe(0);
      expect((await still()).has("pairs-upright")).toBe(false);
      await view({ step: 2 });
      expect(await drawn(".flat-line.chosen")).toBe(2);
      await still();
      await view({ step: 3 });
      expect(await drawn(".flat-line.chosen")).toBe(2);
      await still();
      await view({ step: 4 });
      expect((await still()).has("pairs-level")).toBe(true);
      expect(await drawn(".flat-pair-lines.chosen")).toBe(2);

      // Развилка: each pick lays its lines in place of the pick's before.
      await view({ step: 5 });
      for (const option of [0, 2, 1]) {
        await view({ step: 5, option });
        expect(await drawn(".flat-between")).toBe(1);
      }
      await view({ step: 6 });

      // Шкатулка: the grid of three squares, then the same with its tables.
      await view({ step: 7 });
      expect(await drawn(".flat-between")).toBe(0);
      await view({ step: 8 });
      expect(await drawn(".flat-pair-lines.chosen")).toBe(2);

      const at = (given: unknown, moves: readonly Move[]) =>
        statesOf(cells, sceneOf(cells, given), moves).at(-1);
      const sent = (await states()).map((m) => (m.params as { state: unknown }).state);
      const tapped = ["v1", "v3", "h1", "h2", "v4"].map(line);
      expect(sent.slice(0, 5)).toEqual(tapped.map((_, i) => at(yellow, tapped.slice(0, i + 1))));
      expect(sent[4]).toMatchObject({ lines: ["v1", "v4", "h1", "h2"] });
      expect(sent.at(-1)).toEqual(at(why, [suppose("v0", "v3", "h0", "h1")]));
      expect(sent).toContainEqual(at(fork, [SMALL]));
      expect(sent).toContainEqual(at(fork, [WHOLE]));
      expect(sent).toContainEqual(at(fork, [TWICE]));
    },
  );
});
