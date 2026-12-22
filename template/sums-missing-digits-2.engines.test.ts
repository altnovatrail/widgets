// The lesson of missing digits on the column of sums, in the engines, as the platform's host plays
// it: the lesson's stages laid by view, each hint of its data a call of highlight on its step's
// part; steps 2 and 4 of the key filled by taps on a place and then on a digit of the box to the
// very states the steps expect, a digit put on the "?" too early taken out by the same two taps;
// the fork's three options played out as suppositions, the ten lent laid with each, the tens ringed
// where they break; and the lesson's four tasks of Сам filled by taps on a phone's panel to a state
// that meets each one's goal. Every state is held to what the kind's rules give in Node, and every
// message the widget sends to the protocol.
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
// 3, with the goal of step 2, the ones column, and of step 4, the whole; and the fork's take-away.
const given = {
  riddle: vectorScene("sums", "missing-digits-2-riddle"),
  key: vectorScene("sums", "missing-digits-2-key"),
  ones: vectorScene("sums", "missing-digits-2-key-ones"),
  fill: vectorScene("sums", "missing-digits-2-key-fill"),
  fork: vectorScene("sums", "missing-digits-2-fork"),
};

const fill = (place: string, number: number): Move => ({ fill: { at: place, number } });
const take = (place: string, number: number): Move => ({ take: { at: place, number } });
const choose = (number: number): Move => ({ choose: number });
// Step 2: 4 and 7 make 11, 4 in the ones and the ten over the tens; first with 2 put on the "?"
// too, then taken out; step 4: the tens.
const ones = [fill("cell-1-1", 4), fill("carry-2", 1)];
const early = [...ones, fill("cell-1-2", 2), take("cell-1-2", 2)];
const tens = [fill("cell-1-2", 2)];
// The fork's options: 1, 4 less 3, 7, the ten lent forgotten, and 8, which fits.
const options: readonly Move[] = [1, 7, 8].map((number) => ({
  suppose: { at: "cell-1-2", number },
}));

// The four tasks of Сам, each filled as a child works it out.
const own: readonly (readonly [string, readonly Move[]])[] = [
  ["missing-digits-take-away-tens-hidden", [fill("cell-1-2", 6)]],
  ["missing-digits-rubbed-off-tens-carry", [fill("carry-2", 1), fill("cell-2-2", 2)]],
  [
    "missing-digits-letters-a-five-b-one",
    [fill("cell-2-1", 6), fill("carry-2", 1), fill("cell-1-2", 6), fill("cell-3-2", 7)],
  ],
  [
    "missing-digits-stickers-given-away",
    [fill("cell-2-1", 7), fill("carry-2", 1), fill("cell-2-2", 2)],
  ],
];

type Reported = Report<State>;

/** What the widget must report as moves are played in turn by the kind's rules in Node. */
const reports = (scene: Scene, from: State, version: number, moves: readonly Move[]): Reported[] =>
  reportsOf(sums, scene, from, version, moves);

/** The parts a tap on a place and then on a digit of the box makes a fill or a take by. */
const tapsOf = (moves: readonly Move[]): string[] =>
  moves.flatMap((move) => {
    const put = "fill" in move ? move.fill : "take" in move ? move.take : undefined;
    return put === undefined ? [] : [put.at, `box-${put.number}`];
  });

describe.each(engines())("the lesson of missing digits on sums in %s", (engine) => {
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

      // Загадка: A stands in both columns; the learner guesses 7, by the tens alone.
      expect(await drawn("text.letter-sign")).toBe(2);
      await tapOn("box-7");

      // Ключ, step 1: the hint rings the carry place; the columns are the parts a mark goes on.
      await view({ step: 1 });
      const column = await parts(tab());
      expect(await hint(["carry-2"], 2, 1)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      const [left, right] = ["column-2", "column-1"].map((id) => column.get(id) as Box);
      expect(left?.x).toBeLessThan(right?.x as number);

      // Step 2: a digit before a place plays nothing; the ones 4, the ten over the tens, then 2 on
      // the "?" too, which the same two taps take out: the very state the step expects.
      await view({ step: 2 });
      expect(await hint(["cell-3-1"], 3, 2)).toEqual(done(3));
      await tapOn("box-4");
      await tapOn(...tapsOf(early.slice(0, 3)));
      expect(await last()).toBe('{"filled":{"carry-2":1,"cell-1-2":2,"cell-1-1":4},"chosen":null}');
      expect(await drawn("text.asked-sign")).toBe(0);
      await tapOn(...tapsOf(early.slice(3)));
      expect(await last()).toBe('{"filled":{"carry-2":1,"cell-1-1":4},"chosen":null}');
      expect(await drawn("text.asked-sign")).toBe(1);

      // Step 3 lays the state shown in the scene of the "?"; its hint rings the tens column's band.
      await view({ step: 3 });
      expect(await hint(["column-2"], 8, 3)).toEqual(done(8));
      expect(await drawn("polygon.mark.highlight")).toBe(1);

      // Step 4: the tens, the column whole, the panel where it stood.
      await view({ step: 4 });
      expect(await hint(["carry-2"], 9, 4)).toEqual(done(9));
      await tapOn(...tapsOf(tens));
      expect(await last()).toBe('{"filled":{"carry-2":1,"cell-1-2":2,"cell-1-1":4},"chosen":null}');
      expect(await drawn("text.asked-sign")).toBe(0);
      expect(await parts(tab())).toEqual(column);

      // Развилка: each option lays its digit and the ten lent over the tens; 1 and 7 ring the tens
      // column, 8 rings nothing. Its second step marks a digit given, a part as any.
      await view({ step: 5 });
      expect(await hint(["column-1"], 11, 5)).toEqual(done(11));
      expect(await hint(["cell-1-1"], 11, 6)).toEqual(done(11));
      for (const [option, rings] of [
        [0, 1],
        [1, 1],
        [2, 0],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn("text.number.supposed"), String(option)).toBe(2);
        expect(await drawn("polygon.mark.break"), String(option)).toBe(rings);
      }

      // Шкатулка: the riddle again; the learner taps 6.
      await view({ step: 6 });
      await tapOn("box-6");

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
        ...from("ones", 3, early),
        step("key", 8, 3, afterOnes),
        step("fill", 9, 4, afterOnes),
        ...reports(read("fill"), afterOnes, 9, tens),
        step("fork", 11, 5),
        ...options.map((move, option) => ({
          version: 12 + option,
          state: played(sums, read("fork"), sums.start(read("fork")), move, at(11)),
          event: { by: "walkthrough", step: 5, option },
        })),
        step("riddle", 15, 6),
        ...from("riddle", 15, [choose(6)]),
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
        const laid = await parts(tab());
        expect(laid.get("box-0")?.x, name).toBeGreaterThan(laid.get("cell-1-1")?.x as number);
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
