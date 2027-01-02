// Grade 6's lesson of the unknown with a name on the panel of expr, in the engines, as the
// platform's host plays it at the width of a phone's panel: the riddle's letter named and a number
// tried; the key's row built by taps from step to step, no box moving, a wrong sum among them taken
// back by undo, and the numbers put once the row stands; the fork's three numbers over the two
// machines it is told with, the line silent of taps while they are not the learner's; and the tasks
// of Сам, a wall and two machines. The states themselves are the kind's in Node, its scene vectors;
// every message the widget sends is held to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import type { LetterMove } from "../kinds/expr/letterKind.ts";
import { engines, parts, quiet, widgetFrame } from "./harness.ts";
import { longest, scenarios, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("expr", `name-the-unknown-6-${name}`);

const built: readonly LetterMove[] = [
  { name: "tile-2" },
  { add: ["tile-1", "tile-2"] },
  { add: ["tile-2", "tile-3"] },
  { add: ["tile-3", "tile-4"] },
  { add: ["tile-4", "tile-5"] },
];
const ends: readonly LetterMove[] = [
  { build: "tile-1-2" },
  { build: "tile-1-3" },
  { build: "tile-2-2" },
];

describe.each(engines())("grade 6's lesson of the unknown on expr in %s", (engine) => {
  const { tab, open, states, view, learnerMoves, undo, hint, drawn, tapOn, words } = scenarios(
    "expr",
    engine,
  );
  const last = async () =>
    ((await states()).at(-1)?.params ?? { version: 0 }) as { version: number; state?: unknown };
  const state = async () => (await last()).state;
  const written = async (selector: string) =>
    (await widgetFrame(tab())).locator(selector).allTextContents();

  test(
    "names the letter, builds the row, tries the fork's numbers and the walls and machines of Сам",
    longest,
    async () => {
      const key = { scene: "key" };
      await open({
        mode: "child",
        segment: {
          scenes: {
            riddle: scene("riddle"),
            key: scene("key"),
            fork: scene("fork"),
            wall: scene("own-wall"),
            packs: scene("own-packs"),
          },
          steps: [
            { scene: "riddle", moves: [] },
            { ...key, moves: [] },
            { ...key, moves: built.slice(0, 2) },
            { ...key, moves: built },
            {
              scene: "fork",
              moves: ends,
              fork: [4, 22, 12].map((number, option) => ({ option, move: { put: { number } } })),
            },
            { scene: "wall", moves: [] },
            { scene: "packs", moves: [] },
          ],
        },
      });
      await frameWidth(tab(), "288px");
      await quiet(tab());
      const line = () => words("text.line");

      // Загадка: a card before the letter has a box does nothing, and the line says what comes first.
      await tapOn("box-4");
      expect((await last()).version).toBe(0);
      expect(await line()).toBe("First name a box x.");
      await tapOn("tile-2", "box-4");
      expect(await line()).toBe("4 for x, everywhere.");
      expect(await written("text.filled")).toEqual(["4"]);

      // Ключ: the letter, 5 + x and the two together, a wrong sum taken back before.
      await view({ step: 1 });
      const first = new Map(await parts(tab()));
      await tapOn("tile-2");
      expect(await state()).toEqual({ named: "tile-2", built: {}, put: null });
      await view({ step: 2 });
      await tapOn("tile-1");
      expect(await drawn("rect.mark.picked")).toBe(1);
      expect(await line()).toBe("5 and which other?");
      await tapOn("tile-3");
      expect(await written("text.held.letters")).toEqual(["x", "x", "x"]);
      await undo();
      expect(await drawn("rect.mark.picked")).toBe(0);
      await tapOn("tile-2", "tile-3");
      expect(await state()).toMatchObject({ built: { "tile-4": { ones: 5, letters: 2 } } });
      await tapOn("tile-3", "tile-4", "tile-4", "tile-5");
      expect(await line()).toBe("Last box: 15 + 5x. Told: 50.");
      for (const [id, { x, y }] of first) {
        const now = (await parts(tab())).get(id);
        expect(now?.x, id).toBeCloseTo(x, 0);
        expect(now?.y, id).toBeCloseTo(y, 0);
      }
      await view({ step: 3 });
      const { version } = await last();
      expect(await hint(["tile-6"], version, 1)).toMatchObject({ outcome: "done" });
      expect(await drawn("rect.mark.highlight")).toBe(1);

      // Развилка: 4 and 22 part the two ends, 12 makes them one.
      await learnerMoves(false);
      for (const [option, said, sign] of [
        [0, "With 4 for x: 13 and 21, not the same.", "≠"],
        [1, "With 22 for x: 49 and 39, not the same.", "≠"],
        [2, "With 12 for x: 29 and 29, the same.", "="],
      ] as const) {
        await view({ step: 4, option });
        expect(await line()).toBe(said);
        expect(await words("text.sign")).toBe(sign);
      }

      // Сам: a wall, two bricks that do not touch tapped before, and the two machines of the packs.
      await learnerMoves(true);
      await view({ step: 5 });
      await tapOn("brick-1-2", "brick-1-1", "brick-1-3", "brick-1-2");
      await tapOn("brick-1-1", "brick-1-2", "brick-2-1", "brick-2-2", "box-11");
      expect(await line()).toBe("With 11 for x the top brick is 30, as told.");
      expect(await written("text.same")).toEqual(["30"]);
      await view({ step: 6 });
      await tapOn("tile-1-2", "tile-1-3", "tile-2-2", "tile-2-3", "box-5");
      expect(await written("text.filled.unlike")).toEqual(["29", "33"]);
      await tapOn("box-7");
      expect(await written("text.filled.same")).toEqual(["39", "39"]);
    },
  );
});
