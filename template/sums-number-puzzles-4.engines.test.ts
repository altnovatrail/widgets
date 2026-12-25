// Grade 4's lesson of number figures on the cross and the triangle of sums, in the engines, as the
// platform's host plays it: the lesson's stages laid by view, each hint of its data a call of
// highlight on its step's parts; the riddle's guess; the key's triangle with two cards laid by the
// last step's view, no part moved, its four empty circles filled by taps to the very state the step
// expects, by way of two corners the other way round; the fork's three cards played out as
// suppositions, each ringing the corner no card can fill; and the lesson's four tasks of Сам filled
// by taps on a phone's panel to a state that meets each one's goal, two of them crosses of nine
// circles. Every state is held to what the kind's rules give in Node, and every message the widget
// sends to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { sums } from "../kinds/sums/index.ts";
import type { Move, State } from "../kinds/sums/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import {
  longest,
  type Reported as Report,
  reports,
  scenarios,
  sceneOf,
  slow,
  statesOf,
  vectorScene,
} from "./scenarios.engines.ts";

// The lesson's scenes: the riddle, played again as Шкатулка, the key and the fork.
const given = {
  riddle: vectorScene("sums", "number-puzzles-4-riddle"),
  key: vectorScene("sums", "number-puzzles-4-key"),
  fork: vectorScene("sums", "number-puzzles-4-fork"),
};

type Name = keyof typeof given;

const fill = (slot: number, number: number): Move => ({ fill: { at: `slot-${slot}`, number } });
const choose = (number: number): Move => ({ choose: number });

// What the view of the key's step 5 lays, and what the child's taps make of it: 12 at the top and
// 10 on the right, 8 and 6 on the left, then 10 and 12 each in the other's circle.
const two = [fill(2, 2), fill(4, 4)];
const turned = [fill(1, 12), fill(3, 10), fill(5, 8), fill(6, 6)];
const swapped = [fill(1, 10), fill(3, 12)];
const options = [3, 4, 5].map((number) => ({ suppose: { at: "slot-1", number } }));

// The four tasks of Сам, each filled as a child works it out.
const own: readonly (readonly [string, readonly Move[]])[] = [
  ["number-puzzles-4-rows-of-plum-trees", [fill(5, 70), fill(3, 10), fill(7, 80), fill(9, 90)]],
  ["number-puzzles-4-goats-on-two-paths", [fill(5, 36), fill(3, 54), fill(1, 42), fill(9, 12)]],
  ["number-puzzles-4-flags-round-a-field", [fill(4, 350), fill(2, 50), fill(3, 450), fill(9, 400)]],
  [
    "number-puzzles-4-ten-boxes-of-buttons",
    [
      { fill: { at: "brick-1-2", number: 1450 } },
      { fill: { at: "brick-1-3", number: 1050 } },
      { fill: { at: "brick-1-4", number: 750 } },
    ],
  ],
];

type Reported = Report<State>;

/** The parts a tap on a place and then on a card makes a fill by. */
const tapsOf = (moves: readonly Move[]): string[] =>
  moves.flatMap((move) => ("fill" in move ? [move.fill.at, `box-${move.fill.number}`] : []));

describe.each(engines())("grade 4's lesson of number figures on sums in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn } = scenarios("sums", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  const last = async () =>
    JSON.stringify(((await states()).at(-1)?.params as { state?: unknown } | undefined)?.state);
  /** Where the panel's parts stand, by their IDs. */
  const boxes = async () => [...(await parts(tab()))].map(([id, box]) => [id, box]);

  test(
    "lays the lesson's stages by view, its hints as highlights, the fork's suppositions, and the state step 5 expects",
    longest,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: two },
            {
              scene: "fork",
              moves: [],
              fork: options.map((move, option) => ({ option, move })),
            },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "sums", version: 0 });

      // Загадка: its hint on the "?"; the learner guesses 6, the middle card of the row.
      expect(await hint(["slot-3"], 0, 1)).toEqual(done(0));
      await tapOn("box-6");

      // Ключ, steps 1 to 4 on the empty triangle: the cards, the three sides, one side, the cards.
      await view({ step: 1 });
      const triangle = await boxes();
      const hints: readonly (readonly [readonly string[], number])[] = [
        [["box"], 1],
        [["line-right", "line-bottom", "line-left"], 3],
        [["line-right"], 1],
      ];
      for (const [i, [ids, marks]] of hints.entries()) {
        expect(await hint(ids, 2, 2 + i)).toEqual(done(2));
        expect(await drawn(".mark.highlight"), ids.join(" ")).toBe(marks);
      }

      // Step 5: two cards laid, nothing moved; a card before a circle plays nothing and says what
      // to tap first; then two corners the other way round, and right.
      await view({ step: 2 });
      expect(await boxes()).toEqual(triangle);
      expect(await hint(["line-right"], 3, 5)).toEqual(done(3));
      await tapOn("box-10");
      expect(await words(".bar-said")).toBe("Tap a place first, then a card.");
      await tapOn(...tapsOf(turned));
      expect(await last()).toBe(
        '{"filled":{"slot-1":12,"slot-2":2,"slot-3":10,"slot-4":4,"slot-5":8,"slot-6":6},"chosen":null}',
      );
      await tapOn(...tapsOf(swapped));
      expect(await last()).toBe(
        '{"filled":{"slot-1":10,"slot-2":2,"slot-3":12,"slot-4":4,"slot-5":8,"slot-6":6},"chosen":null}',
      );

      // Развилка: 3 lays the right corner and rings the left one, 4 lays every corner and side, 5
      // rings the right corner; the hints on the right side and on the three corners.
      await view({ step: 3 });
      expect(await hint(["line-right"], 10, 6)).toEqual(done(10));
      expect(await hint(["slot-1", "slot-3", "slot-5"], 10, 7)).toEqual(done(10));
      for (const [option, laid, rings] of [
        [0, 2, 1],
        [1, 4, 0],
        [2, 1, 1],
      ] as const) {
        await view({ step: 3, option });
        expect(await drawn("text.number.supposed"), String(option)).toBe(laid);
        expect(await drawn(".mark.break"), String(option)).toBe(rings);
      }

      // Шкатулка: the riddle again; its hint on both lines; the learner taps 4.
      await view({ step: 4 });
      expect(await hint(["line-row", "line-column"], 14, 8)).toEqual(done(14));
      await tapOn("box-4");

      const read = (name: Name) => sceneOf(sums, given[name]);
      const standing = (name: Name, moves: readonly Move[]): State =>
        statesOf(sums, read(name), moves).at(-1) ?? sums.start(read(name));
      const step = (name: Name, version: number, n: number, moves: readonly Move[]) => ({
        version,
        state: standing(name, moves),
        event: { by: "walkthrough", step: n },
      });
      const from = (
        name: Name,
        version: number,
        shown: readonly Move[],
        moves: readonly Move[],
      ): Reported[] => reports(sums, read(name), standing(name, shown), version, moves);
      expect((await states()).map((m) => m.params)).toEqual([
        ...from("riddle", 0, [], [choose(6)]),
        step("key", 2, 1, []),
        step("key", 3, 2, two),
        ...from("key", 3, two, [...turned, ...swapped]),
        step("fork", 10, 3, []),
        ...options.map((move, option) => ({
          version: 11 + option,
          state: standing("fork", [move]),
          event: { by: "walkthrough", step: 3, option },
        })),
        step("riddle", 14, 4, []),
        ...from("riddle", 14, [], [choose(4)]),
      ]);
    },
  );

  test(
    "fills each task of Сам by taps on a phone's panel to a state that meets its goal",
    slow,
    async () => {
      for (const [name, moves] of own) {
        const scene = vectorScene("sums", name);
        await open({ scene, mode: "child" });
        await frameWidth(tab(), "298px");
        await quiet(tab());
        await tapOn(...tapsOf(moves));
        const read = sceneOf(sums, scene);
        const expected = reports(sums, read, sums.start(read), 0, moves);
        expect(
          (await states()).map((m) => m.params),
          name,
        ).toEqual(expected);
        expect(sums.meets(read, (expected.at(-1) as Reported).state), name).toBe(true);
      }
    },
  );
});
