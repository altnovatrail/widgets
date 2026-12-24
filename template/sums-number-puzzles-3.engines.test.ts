// Grade 3's lesson of number figures on the cross and the wall of sums, in the engines, as the
// platform's host plays it: the lesson's stages laid by view, each hint of its data a call of
// highlight on its step's parts; the riddle's guess; the key's cross with three cards laid by the
// last step's view, no part moved, its two empty circles filled by taps to the very state the step
// expects, by way of the two cards the other way round; the fork's three numbers played out as
// suppositions, the top ringed where the two bricks under it make too much, and the wall filled by
// its second step's view, no brick moved; and the lesson's four tasks of Сам filled by taps on a
// phone's panel to a state that meets each one's goal, three of them with numbers past 100. Every
// state is held to what the kind's rules give in Node, and every message the widget sends to the
// protocol.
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
  riddle: vectorScene("sums", "number-puzzles-3-riddle"),
  key: vectorScene("sums", "number-puzzles-3-key"),
  fork: vectorScene("sums", "number-puzzles-3-fork"),
};

type Name = keyof typeof given;

const fill = (at: string, number: number): Move => ({ fill: { at, number } });
const choose = (number: number): Move => ({ choose: number });

// What the view of the key's step 5 lays, and what the child's taps make of it: 5 on the right and
// 7 at the bottom, then each moved to the other's circle.
const three = [fill("slot-3", 9), fill("slot-2", 1), fill("slot-1", 3)];
const rest = [fill("slot-4", 5), fill("slot-5", 7), fill("slot-4", 7), fill("slot-5", 5)];
// The fork's options: 10, which fits, 20, the shared brick counted once, and 29.
const options: readonly Move[] = [10, 20, 29].map((number) => ({
  suppose: { at: "brick-1-2", number },
}));
const wall = [fill("brick-1-2", 10), fill("brick-2-1", 22), fill("brick-2-2", 19)];

// The four tasks of Сам, each filled as a child works it out.
const own: readonly (readonly [string, readonly Move[]])[] = [
  ["number-puzzles-3-two-lines-of-tiles", [fill("slot-2", 75)]],
  [
    "number-puzzles-3-toy-wall-rubbed-off",
    [fill("brick-2-2", 330), fill("brick-1-2", 140), fill("brick-1-1", 90)],
  ],
  ["number-puzzles-3-flag-with-three-sides", [fill("slot-7", 25), fill("slot-5", 80)]],
  [
    "number-puzzles-3-tulips-where-paths-cross",
    [
      fill("slot-3", 18),
      fill("slot-1", 12),
      fill("slot-5", 24),
      fill("slot-2", 14),
      fill("slot-4", 22),
    ],
  ],
];

type Reported = Report<State>;

/** The parts a tap on a place and then on a card makes a fill by. */
const tapsOf = (moves: readonly Move[]): string[] =>
  moves.flatMap((move) => ("fill" in move ? [move.fill.at, `box-${move.fill.number}`] : []));

describe.each(engines())("grade 3's lesson of number figures on sums in %s", (engine) => {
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
            { scene: "key", moves: three },
            {
              scene: "fork",
              moves: [],
              hidden: ["box"],
              fork: options.map((move, option) => ({ option, move })),
            },
            { scene: "fork", moves: wall, hidden: ["box"] },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "sums", version: 0 });

      // Загадка: its hint on the "?"; the learner guesses 30, the middle card of the row.
      expect(await hint(["slot-3"], 0, 1)).toEqual(done(0));
      await tapOn("box-30");

      // Ключ, steps 1 to 4 on the empty cross: the row, the cards, both lines, the "?".
      await view({ step: 1 });
      const cross = await boxes();
      const hints: readonly (readonly [readonly string[], number])[] = [
        [["line-row"], 1],
        [["box"], 1],
        [["line-row", "line-column"], 2],
        [["slot-3"], 1],
      ];
      for (const [i, [ids, marks]] of hints.entries()) {
        expect(await hint(ids, 2, 2 + i)).toEqual(done(2));
        expect(await drawn(".mark.highlight"), ids.join(" ")).toBe(marks);
      }

      // Step 5: three cards laid, nothing moved; a card before a circle plays nothing and says what
      // to tap first; then the two cards the other way round, and right.
      await view({ step: 2 });
      expect(await boxes()).toEqual(cross);
      expect(await hint(["slot-4"], 3, 6)).toEqual(done(3));
      await tapOn("box-7");
      expect(await words(".bar-said")).toBe("Tap a place first, then a card.");
      await tapOn(...tapsOf(rest.slice(0, 2)));
      expect(await last()).toBe(
        '{"filled":{"slot-1":3,"slot-2":1,"slot-3":9,"slot-4":5,"slot-5":7},"chosen":null}',
      );
      await tapOn(...tapsOf(rest.slice(2)));
      expect(await last()).toBe(
        '{"filled":{"slot-1":3,"slot-2":1,"slot-3":9,"slot-4":7,"slot-5":5},"chosen":null}',
      );

      // Развилка: each option lays its number and the two bricks above, and 20 and 29 ring the top;
      // the second step's wall, filled, stands where it stood.
      await view({ step: 3 });
      const bricks = await boxes();
      expect(bricks.some(([id]) => id === "box")).toBe(false);
      expect(await hint(["brick-1-2"], 8, 7)).toEqual(done(8));
      for (const [option, rings] of [
        [0, 0],
        [1, 1],
        [2, 1],
      ] as const) {
        await view({ step: 3, option });
        expect(await drawn("text.number.supposed"), String(option)).toBe(3);
        expect(await drawn(".mark.break"), String(option)).toBe(rings);
      }
      await view({ step: 4 });
      expect(await boxes()).toEqual(bricks);
      expect(await drawn("text.number.supposed")).toBe(0);
      expect(await hint(["brick-2-1", "brick-2-2"], 12, 8)).toEqual(done(12));

      // Шкатулка: the riddle again; its hints on the row and on the cards; the learner taps 20.
      await view({ step: 5 });
      expect(await hint(["line-row"], 13, 9)).toEqual(done(13));
      expect(await hint(["box"], 13, 10)).toEqual(done(13));
      await tapOn("box-20");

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
        ...from("riddle", 0, [], [choose(30)]),
        step("key", 2, 1, []),
        step("key", 3, 2, three),
        ...from("key", 3, three, rest),
        step("fork", 8, 3, []),
        ...options.map((move, option) => ({
          version: 9 + option,
          state: standing("fork", [move]),
          event: { by: "walkthrough", step: 3, option },
        })),
        step("fork", 12, 4, wall),
        step("riddle", 13, 5, []),
        ...from("riddle", 13, [], [choose(20)]),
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
