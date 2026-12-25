// Grade 4's lesson of rows and columns on the grid of equal lines of sums, in the engines, as the
// platform's host plays it: the lesson's stages laid by view, each hint of its data a call of
// highlight on its step's parts; the riddle's guess by one tap; the key's two scenes, the square
// standing still through its six steps, each "?" filled by taps to the very state its step expects,
// by way of a wrong number and of a box the step does not ask; the fork's three cards played out as
// suppositions, the two lines' sums written out; and the lesson's four tasks of Сам filled by taps
// on a phone's panel, three to a state that meets the goal and the sum of nine cards, which none
// does. Every state is held to what the kind's rules give in Node, and every message the widget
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

// The lesson's scenes: the riddle, played again as Шкатулка, the key's two and the fork.
const given = {
  riddle: vectorScene("sums", "rows-and-columns-4-lesson-riddle"),
  key: vectorScene("sums", "rows-and-columns-4-lesson-key"),
  key2: vectorScene("sums", "rows-and-columns-4-lesson-key2"),
  fork: vectorScene("sums", "rows-and-columns-4-lesson-fork"),
};

type Name = keyof typeof given;

const fill = (slot: number, number: number): Move => ({ fill: { at: `slot-${slot}`, number } });
const take = (slot: number, number: number): Move => ({ take: { at: `slot-${slot}`, number } });
const choose = (number: number): Move => ({ choose: number });

// What the child's taps make of steps 3 and 5, what the view of step 6 lays, and the fork's cards.
const first = [fill(7, 22), fill(9, 14), take(9, 14), fill(7, 14)];
const second = [fill(6, 26), fill(6, 18)];
const clean = [fill(6, 18), fill(8, 16)];
const options = [8, 20, 22].map((number) => ({ suppose: { at: "slot-7", number } }));
const found = [fill(7, 8)];

const hidden = ["box"];
const corner = ["line-row-1", "line-column-1"];
const squares = Array.from({ length: 9 }, (_, i) => `slot-${i + 1}`);

// The four tasks of Сам, each filled as a child works it out, and whether that meets its goal.
const own: readonly (readonly [string, readonly Move[], boolean])[] = [
  ["lost-locker-numbers", [fill(5, 21), fill(1, 23)], true],
  [
    "nine-marble-bags",
    [
      fill(5, 32),
      fill(1, 20),
      fill(9, 44),
      fill(2, 40),
      fill(8, 24),
      fill(3, 36),
      fill(7, 28),
      fill(4, 48),
      fill(6, 16),
    ],
    false,
  ],
  ["sheep-in-nine-fields", [fill(5, 43), fill(2, 64), fill(1, 31)], true],
  ["trays-of-strawberries", [fill(5, 36), fill(7, 31), fill(3, 41)], true],
];

type Reported = Report<State>;

/** The parts the taps of moves act on: a place, then a card, which a number is taken out by too. */
const tapsOf = (moves: readonly Move[]): string[] =>
  moves.flatMap((move) => {
    const put = "fill" in move ? move.fill : "take" in move ? move.take : null;
    return put === null ? [] : [put.at, `box-${put.number}`];
  });

describe.each(engines())("grade 4's lesson of rows and columns on sums in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn } = scenarios("sums", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  const last = async () =>
    JSON.stringify(((await states()).at(-1)?.params as { state?: unknown } | undefined)?.state);
  /** Where the square's boxes stand. */
  const boxes = async () => {
    const at = await parts(tab());
    return squares.map((id) => at.get(id));
  };

  test(
    "lays the lesson's stages by view, its hints as highlights, the fork's suppositions, and the states steps 3 and 5 expect",
    longest,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden },
            { scene: "key", moves: [], hidden },
            { scene: "key", moves: [] },
            { scene: "key2", moves: [], hidden },
            { scene: "key2", moves: [] },
            { scene: "key2", moves: clean, hidden },
            {
              scene: "fork",
              moves: [],
              hidden,
              fork: options.map((move, option) => ({ option, move })),
            },
            { scene: "fork", moves: found, hidden },
            { scene: "riddle", moves: [], hidden },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "sums", version: 0 });
      // A view that lays the state shown, its cards alone hidden or back, is no new version.
      let batch = 0;
      /** A step's hint: one frame on each part it names. */
      const hinted = async (ids: readonly string[], version: number) => {
        batch += 1;
        expect(await hint(ids, version, batch)).toEqual(done(version));
        expect(await drawn(".mark.highlight"), ids.join(" ")).toBe(ids.length);
      };

      // Загадка: its hint on both lines; the learner guesses 15 by one tap.
      await hinted(corner, 0);
      await tapOn("box-15");

      // Ключ, steps 1 and 2 with no cards: the two lines, then the two numbers left of the row.
      await view({ step: 1 });
      const square = await boxes();
      await hinted(corner, 2);
      await view({ step: 2 });
      await hinted(["slot-2", "slot-3"], 2);

      // Step 3: a card before a box says what to tap first; 22, 14 in another box and out, then 14.
      await view({ step: 3 });
      expect(await boxes()).toEqual(square);
      await hinted(["slot-7"], 2);
      await tapOn("box-14");
      expect(await words(".bar-said")).toBe("Tap a place first, then a card.");
      await tapOn(...tapsOf(first));
      expect(await last()).toBe('{"filled":{"slot-7":14},"chosen":null}');

      // Steps 4 to 6 on the second scene, no box moved: the diagonal and the row, 26 and then 18,
      // and the six clean tiles with the dusty diagonal.
      await view({ step: 4 });
      expect(await boxes()).toEqual(square);
      await hinted(["line-row-2", "line-diagonal-2"], 7);
      await view({ step: 5 });
      expect(await boxes()).toEqual(square);
      await hinted(["slot-6"], 7);
      await tapOn(...tapsOf(second));
      expect(await last()).toBe('{"filled":{"slot-6":18},"chosen":null}');
      await view({ step: 6 });
      expect(await boxes()).toEqual(square);
      await hinted(["line-diagonal-1"], 10);

      // Развилка: 8 makes both lines 35; 20 and 22 ring both, the column 47 and 49.
      await view({ step: 7 });
      const floor = await boxes();
      await hinted(corner, 11);
      for (const [option, rings] of [
        [0, 0],
        [1, 2],
        [2, 2],
      ] as const) {
        await view({ step: 7, option });
        expect(await drawn("text.number.supposed"), String(option)).toBe(1);
        expect(await drawn(".mark.break"), String(option)).toBe(rings);
        expect(await boxes()).toEqual(floor);
      }
      await view({ step: 8 });
      expect(await boxes()).toEqual(floor);
      expect(await drawn(".mark.break")).toBe(0);
      await hinted(corner, 15);

      // Шкатулка: the riddle again, its cards hidden and then shown; the learner taps 11.
      await view({ step: 9 });
      const again = await boxes();
      await hinted(corner, 16);
      await view({ step: 10 });
      expect(await boxes()).toEqual(again);
      await hinted(["slot-2", "slot-3"], 16);
      await tapOn("box-11");

      const read = (name: Name) => sceneOf(sums, given[name]);
      const standing = (name: Name, moves: readonly Move[]): State =>
        statesOf(sums, read(name), moves).at(-1) ?? sums.start(read(name));
      const step = (name: Name, version: number, n: number, moves: readonly Move[]) => ({
        version,
        state: standing(name, moves),
        event: { by: "walkthrough", step: n },
      });
      const from = (name: Name, version: number, moves: readonly Move[]): Reported[] =>
        reports(sums, read(name), standing(name, []), version, moves);
      expect((await states()).map((m) => m.params)).toEqual([
        ...from("riddle", 0, [choose(15)]),
        step("key", 2, 1, []),
        ...from("key", 2, first),
        step("key2", 7, 4, []),
        ...from("key2", 7, second),
        step("key2", 10, 6, clean),
        step("fork", 11, 7, []),
        ...options.map((move, option) => ({
          version: 12 + option,
          state: standing("fork", [move]),
          event: { by: "walkthrough", step: 7, option },
        })),
        step("fork", 15, 8, found),
        step("riddle", 16, 9, []),
        ...from("riddle", 16, [choose(11)]),
      ]);
    },
  );

  test(
    "fills each task of Сам by taps on a phone's panel, to a state that meets its goal where one does",
    slow,
    async () => {
      for (const [name, moves, meets] of own) {
        const scene = vectorScene("sums", `rows-and-columns-4-${name}`);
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
        expect(sums.meets(read, (expected.at(-1) as Reported).state), name).toBe(meets);
      }
    },
  );
});
