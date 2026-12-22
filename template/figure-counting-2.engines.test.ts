// The second year's lesson of counting figures on the panel of dots, in the engines, as the
// platform's host plays it: rectangles listed by the line they start at. The window's riddle
// answered by a tap; the key's steps on the strip, each view laying again the copies the steps
// before it kept, the hints the line a rectangle starts at, and the copies kept by taps to the very
// JSON the lesson writes; the fork's four options, a check each; the step of the band that is no
// square; and the window again as Шкатулка. Every state is held to what the kind's rules give in
// Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { dots } from "../kinds/dots/index.ts";
import type { Move, State } from "../kinds/dots/kind.ts";
import { engines, played } from "./harness.ts";
import {
  at,
  longest,
  reports,
  scenarios,
  sceneOf,
  slow,
  vectorScene,
} from "./scenarios.engines.ts";

const vector = (name: string) => vectorScene("dots", `figure-counting-2-${name}`);
const given = {
  riddle: vector("riddle"),
  key: vector("key"),
  fork: vector("fork"),
  box: vector("box"),
};

const check = (...bands: string[]): Move => ({ check: bands });
/** The taps that keep copies: each of a copy's pieces, then the empty copy, a copy after another. */
const kept = (...copies: readonly (readonly number[])[]): Move[] =>
  copies.flatMap((copy): Move[] => [...copy.map((pick) => ({ pick })), { keep: {} }]);

const LEFT = [[1], [1, 2], [1, 2, 3], [1, 2, 3, 4]];
const SECOND = [[2], [2, 3], [2, 3, 4]];
const REST = [[3], [3, 4], [4]];
const WINDOW = [[1], [1, 2], [1, 2, 3, 4], [1, 3], [2], [2, 4]];
const options: readonly Move[] = [check("b", "c"), check("c"), check("a", "b", "c"), check("d")];

describe.each(engines())("the lesson of rectangles on dots in %s", (engine) => {
  const { open, states, view, hint, drawn, shows, tapOn } = scenarios("dots", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  const last = async () =>
    ((await states()).at(-1)?.params as { state?: State } | undefined)?.state;
  const tapped = (moves: readonly Move[]) =>
    tapOn(...moves.map((move) => ("pick" in move ? `piece-${move.pick}` : "copy-new")));
  const version = async () =>
    ((await states()).at(-1)?.params as { version: number } | undefined)?.version ?? 0;

  test(
    "answers the riddle and keeps the strip's rectangles line by line, by taps, to the lesson's states",
    longest,
    async () => {
      const seven = kept(...LEFT, ...SECOND);
      await open({
        mode: "child",
        segment: {
          scenes: { riddle: given.riddle, key: given.key },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: ["box"] },
            { scene: "key", moves: kept(...LEFT), hidden: ["box"] },
            { scene: "key", moves: seven },
            { scene: "key", moves: seven },
          ],
        },
      });
      await tapOn("box-6");
      expect(await last()).toEqual({ chosen: 6 });

      // Ключ, step 1: the hint the left side; the four from it, kept by taps.
      await view({ step: 1 });
      expect(await hint(["seg:A-F"], await version(), 1)).toEqual(done(await version()));
      const key = sceneOf(dots, given.key);
      const before = (await states()).length;
      await tapped(kept(...LEFT));
      expect((await states()).slice(before).map((m) => m.params)).toEqual(
        reports(dots, key, dots.start(key), 2, kept(...LEFT)),
      );
      expect(await last()).toEqual({ picked: [], kept: LEFT });

      // Step 2: the second line, over the copies of step 1.
      await view({ step: 2 });
      expect(await hint(["seg:B-G"], await version(), 2)).toEqual(done(await version()));
      await tapped(kept(...SECOND));
      expect(await last()).toEqual({ picked: [], kept: [...LEFT, ...SECOND] });

      // Step 3 marks a number: a tap on the options changes no copy, and the solver shows the ten.
      await view({ step: 3 });
      const seen = (await states()).length;
      await tapOn("box-10");
      expect(await states()).toHaveLength(seen);
      expect(
        await shows(
          await version(),
          3,
          [{ handle: "show_answer" }],
          ["rect.copy.shown", "rect.mark.answer"],
        ),
      ).toEqual([10, 1]);

      // Step 4: the rest, ten copies beside the empty one.
      await view({ step: 4 });
      await tapped(kept(...REST));
      expect(await last()).toEqual({ picked: [], kept: [...LEFT, ...SECOND, ...REST] });
      expect(await drawn("rect.copy:not(.empty)")).toBe(10);
    },
  );

  test(
    "lays the fork's options, its leaning band alone rung, and lists the window's rectangles from its left side",
    slow,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: { fork: given.fork, box: given.box },
          steps: [
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "fork", moves: [check("a", "b", "c")] },
            { scene: "box", moves: [], hidden: ["box"] },
            { scene: "box", moves: kept(...WINDOW) },
          ],
        },
      });
      // Развилка: each option checks its bands, square corners laid; the leaning band alone rung.
      const corners: number[] = [];
      const rung: number[] = [];
      for (const option of options.keys()) {
        await view({ step: 0, option });
        corners.push(await drawn(".square-corner"));
        rung.push(await drawn(".breaks"));
      }
      expect(corners).toEqual([8, 4, 12, 0]);
      expect(rung).toEqual([0, 0, 0, 1]);
      const fork = sceneOf(dots, given.fork);
      expect(await last()).toEqual(played(dots, fork, dots.start(fork), options[3] as Move, at(0)));
      await view({ step: 1 });
      expect(await drawn(".square-corner")).toBe(12);

      // Шкатулка: the left side is two stretches, a row kept by taps; then the six laid by the view for the number.
      await view({ step: 2 });
      expect(await hint(["seg:A-N", "seg:N-D"], await version(), 1)).toEqual(done(await version()));
      await tapped(kept([1, 3]));
      expect(await last()).toEqual({ picked: [], kept: [[1, 3]] });
      await view({ step: 3 });
      expect(await last()).toEqual({ picked: [], kept: WINDOW });
      expect(await hint(["seg:M-O", "seg:O-Q"], await version(), 2)).toEqual(done(await version()));
    },
  );
});
