// The lesson of primes and factors of grade 5 on the flat panel of cells, played by touch in the
// platform's host: 546 split by the learner in an order of their own, what its options lay beside
// 13, the four primes put together, the fork's trap crossed, and the box's three ages.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { cells } from "../kinds/cells/index.ts";
import type { Move } from "../kinds/cells/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { longest, scenarios, sceneOf, statesOf, vectorScene } from "./scenarios.engines.ts";

const key = vectorScene("cells", "primes-and-factors-5-key");
const fork = vectorScene("cells", "primes-and-factors-5-fork");
const box = vectorScene("cells", "primes-and-factors-5-box");

const split = (...primes: number[]): Move[] =>
  primes.map((prime) => ({ factors: { split: prime } }));
const suppose = (...numbers: number[]): Move => ({ factors: { suppose: numbers } });
const into = (prime: number, ...to: number[]): Move => ({ factors: { gather: { prime, to } } });
const TREE = split(2, 3, 7);
const WHOLE = split(2, 2, 2, 2, 5);

describe.each(engines())("the lesson of primes and factors of grade 5 on cells in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios("cells", engine);
  const done = (version: number) => ({ outcome: "done", version });

  test(
    "lays the stages of the lesson by view, its hints as highlights, and by taps the tree in an order of the learner's, the two numbers and the three ages",
    longest,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { key, fork, box },
          steps: [
            { scene: "key", moves: [] },
            {
              scene: "key",
              moves: TREE,
              fork: [
                { option: 0, move: suppose(26) },
                { option: 1, move: suppose(39) },
                { option: 2, move: suppose(13, 42) },
              ],
            },
            { scene: "key", moves: TREE },
            { scene: "key", moves: [...TREE, suppose(21, 26)] },
            { scene: "fork", moves: WHOLE, fork: [{ option: 0, move: suppose(80, 5) }] },
            { scene: "fork", moves: [...WHOLE, suppose(16, 25)] },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cells", version: 0 });
      await frameWidth(tab(), "298px");
      await quiet(tab());

      // Ключ, step 1: 5 does not go in, and the panel says so; 13, 7 and 3 split off leave 2.
      expect(await hint(["number"], 0, 1)).toEqual(done(0));
      const before = await parts(tab());
      await tapOn("split-5");
      expect(await words("p.bar-said")).toBe("That does not divide it.");
      await tapOn("split-13", "split-7", "split-3");
      expect(await drawn(".flat-prime")).toBe(4);

      // Step 2: the tree laid from the least, and the pick beside 13; 39 is crossed.
      await view({ step: 1 });
      expect(await hint(["factor-13"], 3, 2)).toEqual(done(3));
      await view({ step: 1, option: 1 });
      expect(await drawn(".flat-tray-broken")).toBe(1);
      await view({ step: 1, option: 0 });
      expect(await drawn(".flat-tray-broken")).toBe(0);

      // Step 3: the trays empty again, the four primes put into them by taps.
      await view({ step: 2 });
      expect(await drawn(".flat-tray-number")).toBe(0);
      await tapOn("factor-13", "A1", "factor-2", "A1", "factor-3", "A2", "factor-7", "A2");
      expect(await drawn(".flat-tray-number")).toBe(2);

      // Step 4: what the learner put together stays; nothing of the panel has moved.
      await view({ step: 3 });
      const after = await parts(tab());
      for (const id of ["number", "split-2", "split-13", "A1", "A2"]) {
        expect(after.get(id)).toEqual(before.get(id));
      }

      // Развилка: 80 ends in 0 and is crossed; the second step lays 16 and 25.
      await view({ step: 4 });
      await view({ step: 4, option: 0 });
      expect(await drawn(".flat-tray-broken")).toBe(1);
      await view({ step: 5 });
      expect(await drawn(".flat-tray-broken")).toBe(0);

      // Шкатулка: the tree of 110 and an age for each brother.
      await view({ step: 6 });
      await tapOn("split-11", "split-5");
      await tapOn("factor-11", "A1", "factor-2", "A2", "factor-5", "A3");
      expect(await drawn(".flat-tray-number")).toBe(3);

      const at = (given: unknown, moves: readonly Move[]) =>
        statesOf(cells, sceneOf(cells, given), moves).at(-1);
      const sent = (await states()).map((m) => (m.params as { state: unknown }).state);
      const last = (moves: readonly Move[], given: unknown) =>
        moves.map((_, i) => at(given, moves.slice(0, i + 1)));
      expect(sent).toEqual([
        ...last(split(13, 7, 3), key),
        at(key, [...TREE, suppose(39)]),
        at(key, [...TREE, suppose(26)]),
        at(key, TREE),
        ...last([...TREE, into(13), into(2, 13), into(3), into(7, 3)], key).slice(3),
        at(fork, WHOLE),
        at(fork, [...WHOLE, suppose(80, 5)]),
        at(fork, [...WHOLE, suppose(16, 25)]),
        // The box opens on its number whole, which its view lays anew.
        cells.start(sceneOf(cells, box)),
        ...last([...split(11, 5), into(11), into(2), into(5)], box),
      ]);
    },
  );
});
