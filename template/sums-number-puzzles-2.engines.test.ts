// The lesson of number figures of grade 2 on the grid of sums, in the engines, as the platform's
// host plays it: the lesson's stages laid by view, each hint of its data a call of highlight on its
// step's part; step 2 of the key filled by taps on a box and then on a card to the very state the
// step expects, a number put into the "?" too taken out by the same two taps; the fork's three
// options played out as suppositions, the line that does not add up ringed; and the lesson's four
// tasks of Сам filled by taps on a phone's panel, a grid's cards beside it, to a state that meets
// each one's goal. Every state is held to what the kind's rules give in Node, and every message
// the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { sums } from "../kinds/sums/index.ts";
import type { Move, Scene, State } from "../kinds/sums/kind.ts";
import { type Box, engines, parts, played, quiet } from "./harness.ts";
import {
  at,
  type Reported as Report,
  reports as reportsOf,
  scenarios,
  sceneOf,
  slow,
  vectorScene,
} from "./scenarios.engines.ts";

// The lesson's scenes: the riddle, played again as Шкатулка; the key's grid for its steps 1, 3 and
// 4, and with the goal of step 2, its second row; and the fork's grid of two rows.
const given = {
  riddle: vectorScene("sums", "number-puzzles-2-riddle"),
  key: vectorScene("sums", "number-puzzles-2-key"),
  line: vectorScene("sums", "number-puzzles-2-key-line"),
  fork: vectorScene("sums", "number-puzzles-2-fork"),
};

const fill = (place: string, number: number): Move => ({ fill: { at: place, number } });
const take = (place: string, number: number): Move => ({ take: { at: place, number } });
const choose = (number: number): Move => ({ choose: number });
// Step 2: 16, 25 and 38 make 79; first 39 put into the "?" too, then taken out.
const middle = [fill("slot-5", 25)];
const past = [...middle, fill("slot-8", 39), take("slot-8", 39)];
// The fork's options: 23, the number of column 1, 46, a ten too many, and 36, which fits.
const options: readonly Move[] = [23, 46, 36].map((number) => ({
  suppose: { at: "slot-2", number },
}));

// The four tasks of Сам, each filled as a child works it out, and whether its cards stand beside it.
const own: readonly (readonly [string, readonly Move[], boolean])[] = [
  ["number-puzzles-table-two-by-two", [fill("slot-2", 22)], true],
  ["number-puzzles-wall-down-from-top", [fill("brick-2-1", 28)], false],
  [
    "number-puzzles-jamal-four-rows",
    [
      fill("brick-2-1", 23),
      fill("brick-2-2", 20),
      fill("brick-2-3", 19),
      fill("brick-3-1", 43),
      fill("brick-3-2", 39),
      fill("brick-4-1", 82),
    ],
    false,
  ],
  ["number-puzzles-table-three-by-three", [fill("slot-2", 25), fill("slot-5", 7)], true],
];

type Reported = Report<State>;

/** What the widget must report as moves are played in turn by the kind's rules in Node. */
const reports = (scene: Scene, from: State, version: number, moves: readonly Move[]): Reported[] =>
  reportsOf(sums, scene, from, version, moves);

/** The parts a tap on a place and then on a card makes a fill or a take by. */
const tapsOf = (moves: readonly Move[]): string[] =>
  moves.flatMap((move) => {
    const put = "fill" in move ? move.fill : "take" in move ? move.take : undefined;
    return put === undefined ? [] : [put.at, `box-${put.number}`];
  });

const right = (b: Box | undefined): number => (b?.x ?? 0) + (b?.width ?? 0);

describe.each(engines())("grade 2's lesson of number figures on sums in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("sums", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  const last = async () =>
    JSON.stringify(((await states()).at(-1)?.params as { state?: unknown } | undefined)?.state);

  test(
    "lays the lesson's stages by view, its hints as highlights, the fork's suppositions, and the state step 2 expects",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "line", moves: [] },
            { scene: "key", moves: middle },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "sums", version: 0 });

      // Загадка: the learner guesses 52, the middle box left out.
      await tapOn("box-52");

      // Ключ, step 1: the hint rings row 1 through its total; a mark goes on a line by its total.
      await view({ step: 1 });
      const grid = await parts(tab());
      expect(right(grid.get("line-row-2"))).toBe(right(grid.get("sum-row-2")));
      expect(await hint(["line-row-1"], 2, 1)).toEqual(done(2));
      expect(await drawn("polygon.mark.highlight")).toBe(1);

      // Step 2: a card before a box plays nothing; 25, then 39 in the "?" too, which the same two
      // taps take out: the very state the step expects.
      await view({ step: 2 });
      expect(await hint(["slot-5"], 3, 2)).toEqual(done(3));
      await tapOn("box-25");
      await tapOn(...tapsOf(past.slice(0, 2)));
      expect(await last()).toBe('{"filled":{"slot-5":25,"slot-8":39},"chosen":null}');
      expect(await drawn("text.asked-sign")).toBe(0);
      await tapOn(...tapsOf(past.slice(2)));
      expect(await last()).toBe('{"filled":{"slot-5":25},"chosen":null}');
      expect(await drawn("text.asked-sign")).toBe(1);

      // Steps 3 and 4 lay the state shown in the scene of the "?", the panel where it stood.
      await view({ step: 3 });
      expect(await parts(tab())).toEqual(grid);
      expect(await hint(["slot-8"], 7, 3)).toEqual(done(7));

      // Развилка: 23 and 46 lay two numbers more and ring column 2, 36 rings nothing.
      await view({ step: 4 });
      expect(await hint(["slot-2"], 8, 4)).toEqual(done(8));
      for (const [option, rings] of [
        [0, 1],
        [1, 1],
        [2, 0],
      ] as const) {
        await view({ step: 4, option });
        expect(await drawn("text.number.supposed"), String(option)).toBe(3);
        expect(await drawn("polygon.mark.break"), String(option)).toBe(rings);
      }

      // Шкатулка: the riddle again; the learner taps 34.
      await view({ step: 5 });
      await tapOn("box-34");

      const read = (name: keyof typeof given) => sceneOf(sums, given[name]);
      const step = (name: keyof typeof given, version: number, n: number, state?: State) => ({
        version,
        state: state ?? sums.start(read(name)),
        event: { by: "walkthrough", step: n },
      });
      const from = (name: keyof typeof given, version: number, moves: readonly Move[]) =>
        reports(read(name), sums.start(read(name)), version, moves);
      const filled = (from("line", 3, middle).at(-1) as Reported).state;
      expect((await states()).map((m) => m.params)).toEqual([
        ...from("riddle", 0, [choose(52)]),
        step("key", 2, 1),
        step("line", 3, 2),
        ...from("line", 3, past),
        step("key", 7, 3, filled),
        step("fork", 8, 4),
        ...options.map((move, option) => ({
          version: 9 + option,
          state: played(sums, read("fork"), sums.start(read("fork")), move, at(8)),
          event: { by: "walkthrough", step: 4, option },
        })),
        step("riddle", 12, 5),
        ...from("riddle", 12, [choose(34)]),
      ]);
    },
  );

  test(
    "fills each task of Сам by taps on a phone's panel to a state that meets its goal",
    slow,
    async () => {
      for (const [name, moves, beside] of own) {
        const scene = vectorScene("sums", name);
        await open({ scene, mode: "child" });
        await frameWidth(tab(), "298px");
        await quiet(tab());
        const laid = await parts(tab());
        const box = laid.get("box") as Box;
        const places = [...laid].filter(([id]) => /^(slot|brick)-/.test(id)).map(([, b]) => b);
        expect(box.x > Math.max(...places.map(right)), name).toBe(beside);
        await tapOn(...tapsOf(moves));
        const read = sceneOf(sums, scene);
        const expected = reports(read, sums.start(read), 0, moves);
        expect(
          (await states()).map((m) => m.params),
          name,
        ).toEqual(expected);
        expect(sums.meets(read, (expected.at(-1) as Reported).state), name).toBe(true);
      }
    },
  );
});
