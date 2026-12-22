// The lesson of tens and ones on the column of sums, in the engines, as the platform's host plays
// it: the lesson's stages laid by view, each hint of its data a call of highlight on its step's
// part; steps 2 and 4 of the key filled by taps on a place and then on a digit of the box to the
// very states the steps expect, no part moving, a digit before a place playing nothing; the fork's
// three options played out as suppositions, the carry the ones force laid with each; and the lesson's
// four tasks of Сам filled by taps on a phone's panel, whose box of digits stands beside the
// column, to a state that meets each one's goal. Every state is held to what the
// kind's rules give in Node, and every message the widget sends to the protocol.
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

// The lesson's scenes: the riddle, played again as Шкатулка; the key's column for its steps 1 and
// 3, with the goal of step 2, the ones column, and of step 4, the whole; and the fork's three rows.
const given = {
  riddle: vectorScene("sums", "digits-2-riddle"),
  key: vectorScene("sums", "digits-2-key"),
  ones: vectorScene("sums", "digits-2-key-ones"),
  fill: vectorScene("sums", "digits-2-key-fill"),
  fork: vectorScene("sums", "digits-2-fork"),
};

const fill = (place: string, number: number): Move => ({ fill: { at: place, number } });
const choose = (number: number): Move => ({ choose: number });
// Step 2: 9 and 4 make 13, 3 in the ones and the ten over the tens; step 4: the tens.
const ones = [fill("cell-3-1", 3), fill("carry-2", 1)];
const tens = [fill("cell-3-2", 7)];
// The fork's options: 5, the carry left out, 6, one ten carried, and 7, which fits.
const options: readonly Move[] = [5, 6, 7].map((number) => ({
  suppose: { at: "cell-4-2", number },
}));

// The four tasks of Сам, each filled as a child works it out.
const own: readonly (readonly [string, readonly Move[]])[] = [
  ["digits-column-sum-boxes", [fill("cell-3-1", 8), fill("cell-3-2", 6)]],
  ["digits-hidden-ones-after-carry", [fill("carry-2", 1), fill("cell-3-1", 2)]],
  ["digits-paper-boats-carry", [...ones, fill("cell-3-2", 8)]],
  ["digits-take-away-hidden-tens", [fill("carry-2", 1), fill("cell-3-2", 3)]],
];

type Reported = Report<State>;

/** What the widget must report as moves are played in turn by the kind's rules in Node. */
const reports = (scene: Scene, from: State, version: number, moves: readonly Move[]): Reported[] =>
  reportsOf(sums, scene, from, version, moves);

/** The parts a tap on a place and then on a digit of the box makes a fill by. */
const tapsOf = (moves: readonly Move[]): string[] =>
  moves.flatMap((move) => ("fill" in move ? [move.fill.at, `box-${move.fill.number}`] : []));

describe.each(engines())("the lesson of tens and ones on sums in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("sums", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  const last = async () =>
    JSON.stringify(((await states()).at(-1)?.params as { state?: unknown } | undefined)?.state);

  test(
    "lays the lesson's stages by view, its hints as highlights, the fork's suppositions, and the states steps 2 and 4 expect",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "ones", moves: [] },
            { scene: "key", moves: ones },
            { scene: "fill", moves: ones },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "sums", version: 0 });

      // Загадка: the learner guesses 7, the ten of the ones left out.
      await tapOn("box-7");

      // Ключ, step 1: the hint rings the "?"; the columns are the parts a mark goes on.
      await view({ step: 1 });
      const column = await parts(tab());
      expect(await hint(["cell-3-2"], 2, 1)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      const [left, right] = ["column-2", "column-1"].map((id) => column.get(id) as Box);
      expect(left?.x).toBeLessThan(right?.x as number);

      // Step 2: a digit before a place plays nothing; the ones 3, then the ten over the tens, the
      // very state the step expects.
      await view({ step: 2 });
      expect(await hint(["cell-3-1"], 3, 2)).toEqual(done(3));
      await tapOn("box-3");
      await tapOn(...tapsOf(ones));
      expect(await last()).toBe('{"filled":{"carry-2":1,"cell-3-1":3},"chosen":null}');
      expect(await drawn("text.asked-sign")).toBe(1);

      // Step 3 lays the state shown in the scene of the "?"; its hint rings the tens column's band.
      await view({ step: 3 });
      expect(await hint(["column-2"], 6, 3)).toEqual(done(6));
      expect(await drawn("polygon.mark.highlight")).toBe(1);

      // Step 4: the tens, the column whole, the panel where it stood.
      await view({ step: 4 });
      expect(await hint(["carry-2"], 7, 4)).toEqual(done(7));
      await tapOn(...tapsOf(tens));
      expect(await last()).toBe('{"filled":{"carry-2":1,"cell-3-2":7,"cell-3-1":3},"chosen":null}');
      expect(await drawn("text.asked-sign")).toBe(0);
      expect(await parts(tab())).toEqual(column);

      // Развилка: each option lays its digit and the 2 the ones force over the tens; 5 and 6 ring
      // the tens column, 7 rings nothing.
      await view({ step: 5 });
      expect(await hint(["column-1"], 9, 5)).toEqual(done(9));
      for (const [option, rings] of [
        [0, 1],
        [1, 1],
        [2, 0],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn("text.number.supposed"), String(option)).toBe(2);
        expect(await drawn("polygon.mark.break"), String(option)).toBe(rings);
      }

      // Шкатулка: the riddle again; the learner taps 8.
      await view({ step: 6 });
      await tapOn("box-8");

      const read = (name: keyof typeof given) => sceneOf(sums, given[name]);
      const step = (name: keyof typeof given, version: number, n: number, state?: State) => ({
        version,
        state: state ?? sums.start(read(name)),
        event: { by: "walkthrough", step: n },
      });
      const from = (name: keyof typeof given, version: number, moves: readonly Move[]) =>
        reports(read(name), sums.start(read(name)), version, moves);
      const afterOnes = (from("ones", 3, ones).at(-1) as Reported).state;
      expect((await states()).map((m) => m.params)).toEqual([
        ...from("riddle", 0, [choose(7)]),
        step("key", 2, 1),
        // Steps 2 to 4 each open in a scene of their own goal, the state shown laid as it stood.
        step("ones", 3, 2),
        ...from("ones", 3, ones),
        step("key", 6, 3, afterOnes),
        step("fill", 7, 4, afterOnes),
        ...reports(read("fill"), afterOnes, 7, tens),
        step("fork", 9, 5),
        ...options.map((move, option) => ({
          version: 10 + option,
          state: played(sums, read("fork"), sums.start(read("fork")), move, at(9)),
          event: { by: "walkthrough", step: 5, option },
        })),
        step("riddle", 13, 6),
        ...from("riddle", 13, [choose(8)]),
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
        const at = await parts(tab());
        expect(at.get("box-0")?.x, name).toBeGreaterThan(at.get("cell-1-1")?.x as number);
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
