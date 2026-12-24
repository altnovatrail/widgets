// Grade 3's lesson of missing digits on the column of sums, in the engines, as the platform's host
// plays it: the lesson's stages laid by view, each hint of its data a call of highlight on its
// step's parts; the riddle's guess chosen and let go; steps 2 and 4 of the key filled by taps to
// the very states the steps expect, by way of the wrong ones they name, the letter's digit put into
// its three places and taken out of them by the same two taps; the box of digits hidden where a
// step asks for a column, no place moved as it comes; the fork's three digits played out as
// suppositions, the tens column ringed under 3, the ones under 9, none under 8; and the lesson's
// four tasks of Сам filled by taps on a phone's panel, in Russian, to a state that meets each one's
// goal. Every state is held to what the kind's rules give in Node, and every message the widget
// sends to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { sums } from "../kinds/sums/index.ts";
import type { Move, State } from "../kinds/sums/kind.ts";
import { engines, parts, played, quiet, widgetFrame } from "./harness.ts";
import {
  at,
  longest,
  type Reported as Report,
  reports,
  scenarios,
  sceneOf,
  slow,
  vectorScene,
} from "./scenarios.engines.ts";

// The lesson's scenes: the riddle, played again as Шкатулка; the key's column for its steps 1 and
// 3, with the goal of step 2, the ones column, and of step 4, the whole; and the fork.
const given = {
  riddle: vectorScene("sums", "missing-digits-3-riddle"),
  key: vectorScene("sums", "missing-digits-3-key"),
  ones: vectorScene("sums", "missing-digits-3-key-ones"),
  fill: vectorScene("sums", "missing-digits-3-key-fill"),
  fork: vectorScene("sums", "missing-digits-3-fork"),
};

const fill = (place: string, number: number): Move => ({ fill: { at: place, number } });
const take = (place: string, number: number): Move => ({ take: { at: place, number } });
const choose = (number: number): Move => ({ choose: number });

// What the views of steps 3 and 4 lay: 7 under the letter, the ten of 13 over the tens.
const ones = [fill("cell-1-1", 7), fill("carry-2", 1)];
// Step 2 by way of its wrong states: the 7 put on one A and taken out on another; 3, 6 less 3; 1
// under the letter and 7 over the tens; the ones right with the 5 on the "?" too early.
const onesTried = [
  fill("cell-1-1", 7),
  take("cell-2-2", 7),
  fill("cell-1-2", 3),
  fill("cell-1-2", 1),
  fill("carry-2", 7),
  fill("cell-2-2", 7),
  fill("carry-2", 1),
  fill("cell-3-2", 5),
  take("cell-3-2", 5),
];
// Step 4 by way of its own: 4, the ten forgotten; 1 on the "?" and 5 over the hundreds.
const tensTried = [
  fill("cell-3-2", 4),
  fill("cell-3-2", 1),
  fill("carry-3", 5),
  fill("cell-3-2", 5),
  fill("carry-3", 1),
];
// The fork's options: 3 fits the ones alone, 8 every column, 9 the tens with the ten forgotten.
const options: readonly Move[] = [3, 8, 9].map((number) => ({
  suppose: { at: "cell-1-1", number },
}));

// The four tasks of Сам, each filled as a child works it out, from the ones, a letter by one cell.
const own: readonly (readonly [string, readonly Move[]])[] = [
  ["tile-under-sofa", [fill("carry-3", 1), fill("cell-2-3", 4)]],
  [
    "robot-steps-walked",
    [
      fill("cell-1-1", 7),
      fill("carry-2", 1),
      fill("cell-1-2", 4),
      fill("carry-3", 1),
      fill("cell-1-3", 3),
    ],
  ],
  ["turtle-stickers", [fill("cell-2-1", 3), fill("carry-2", 1), fill("carry-3", 1)]],
  [
    "diary-two-letters",
    [fill("cell-2-2", 7), fill("cell-2-1", 5), fill("carry-2", 1), fill("carry-3", 1)],
  ],
];

// The lesson's stages as `app` hands them to the widget, each step by its scene and what it lays.
const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "key", moves: [], hidden: ["box"] },
    { scene: "ones", moves: [] },
    { scene: "key", moves: ones },
    { scene: "fill", moves: ones },
    {
      scene: "fork",
      moves: [],
      hidden: ["box"],
      fork: options.map((move, option) => ({ option, move })),
    },
    { scene: "fork", moves: [], hidden: ["box"] },
    { scene: "riddle", moves: [], hidden: ["box"] },
    { scene: "riddle", moves: [] },
  ],
};

type Reported = Report<State>;

const read = (name: keyof typeof given) => sceneOf(sums, given[name]);
const standing = (name: keyof typeof given, moves: readonly Move[]) =>
  moves.reduce<State>(
    (state, move, i) => played(sums, read(name), state, move, at(i)),
    sums.start(read(name)),
  );
const step = (name: keyof typeof given, version: number, n: number, moves: readonly Move[]) => ({
  version,
  state: standing(name, moves),
  event: { by: "walkthrough", step: n },
});
const from = (
  name: keyof typeof given,
  version: number,
  shown: readonly Move[],
  moves: readonly Move[],
): Reported[] => reports(sums, read(name), standing(name, shown), version, moves);

/** The parts a tap on a place and then on a digit of the box makes a fill or a take by. */
const tapsOf = (moves: readonly Move[]): string[] =>
  moves.flatMap((move) => {
    const put = "fill" in move ? move.fill : "take" in move ? move.take : undefined;
    return put === undefined ? [] : [put.at, `box-${put.number}`];
  });

describe.each(engines())("grade 3's lesson of missing digits on sums in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn } = scenarios("sums", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  const last = async () =>
    JSON.stringify(((await states()).at(-1)?.params as { state?: unknown } | undefined)?.state);
  /** The column's own parts, its box of digits apart. */
  const column = async () =>
    [...(await parts(tab()))].filter(([id]) => /^(cell|carry|column)-/.test(id));

  test(
    "lays the riddle and the key's steps by view, their hints as highlights, and the states steps 2 and 4 expect",
    longest,
    async () => {
      const ready = await open({ mode: "child", segment });
      expect(ready.result).toMatchObject({ kind: "sums", version: 0 });

      // Загадка: the letter in both columns; the learner guesses 7, by the tens alone, lets it go.
      expect(await drawn("text.letter-sign")).toBe(2);
      expect(await hint(["column-1"], 0, 1)).toEqual(done(0));
      await tapOn("box-7", "box-7");

      // Ключ, step 1: three columns from the left and no box; its hint rings both carry places.
      await view({ step: 1 });
      const laid = await column();
      expect(laid.filter(([id]) => id.startsWith("column-")).map(([id]) => id)).toEqual([
        "column-3",
        "column-2",
        "column-1",
      ]);
      expect((await parts(tab())).has("box")).toBe(false);
      expect(await hint(["carry-3", "carry-2"], 3, 2)).toEqual(done(3));
      expect(await drawn("rect.mark.highlight")).toBe(2);

      // Step 2: a digit before a place plays nothing; the digit put on one A goes
      // under all three; then the wrong states, and the very one the step expects.
      await view({ step: 2 });
      expect(await column()).toEqual(laid);
      expect(await hint(["cell-3-1"], 4, 3)).toEqual(done(4));
      await tapOn("box-4");
      expect(await words(".bar-said")).toBe("Tap a place first, then a digit.");
      await tapOn(...tapsOf(onesTried.slice(0, 1)));
      expect(await last()).toBe(
        '{"filled":{"cell-1-2":7,"cell-1-1":7,"cell-2-2":7},"chosen":null}',
      );
      await tapOn(...tapsOf(onesTried.slice(1, 2)));
      expect(await last()).toBe('{"filled":{},"chosen":null}');
      await tapOn(...tapsOf(onesTried.slice(2)));
      expect(await last()).toBe(
        '{"filled":{"carry-2":1,"cell-1-2":7,"cell-1-1":7,"cell-2-2":7},"chosen":null}',
      );

      // Step 3 lays the state shown in the scene of the "?"; its hint rings the tens column's band.
      const afterOnes = 4 + onesTried.length;
      await view({ step: 3 });
      expect(await hint(["column-2"], afterOnes + 1, 4)).toEqual(done(afterOnes + 1));
      expect(await drawn("polygon.mark.highlight")).toBe(1);

      // Step 4: the "?" and the hundred, the column whole, no place moved since step 1.
      await view({ step: 4 });
      expect(await hint(["column-2"], afterOnes + 2, 5)).toEqual(done(afterOnes + 2));
      await tapOn(...tapsOf(tensTried));
      expect(await last()).toBe(
        '{"filled":{"carry-3":1,"carry-2":1,"cell-1-2":7,"cell-1-1":7,"cell-2-2":7,"cell-3-2":5},"chosen":null}',
      );
      expect(await drawn("text.asked-sign")).toBe(0);
      expect(await column()).toEqual(laid);

      expect((await states()).map((m) => m.params)).toEqual([
        ...from("riddle", 0, [], [choose(7), choose(7)]),
        step("key", 3, 1, []),
        step("ones", 4, 2, []),
        ...from("ones", 4, [], onesTried),
        step("key", afterOnes + 1, 3, ones),
        step("fill", afterOnes + 2, 4, ones),
        ...from("fill", afterOnes + 2, ones, tensTried),
      ]);
    },
  );

  test(
    "lays the fork's suppositions, each one's ring on its column, and the last stage on the riddle's scene",
    slow,
    async () => {
      await open({ mode: "child", segment });
      const fork = 1;

      // Развилка: each option lays its digit under every A and both carries; 3 and 9 ring a column,
      // the tens and the ones, 8 rings none. Its second step, on the column as it opened, marks a
      // column.
      await view({ step: 5 });
      expect(await hint(["column-1"], fork, 1)).toEqual(done(fork));
      const bands = await parts(tab());
      for (const [option, ringed] of [
        [0, "column-2"],
        [1, null],
        [2, "column-1"],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn("text.number.supposed"), String(option)).toBe(5);
        expect(await drawn("polygon.mark.break"), String(option)).toBe(ringed === null ? 0 : 1);
        if (ringed === null) continue;
        const ring = await (await widgetFrame(tab())).locator("polygon.mark.break").boundingBox();
        const frame = await tab().locator("#widget iframe").boundingBox();
        const band = bands.get(ringed);
        const middle = (ring?.x ?? 0) + (ring?.width ?? 0) / 2 - (frame?.x ?? 0);
        expect(middle, ringed).toBeGreaterThan(band?.x as number);
        expect(middle, ringed).toBeLessThan((band?.x as number) + (band?.width as number));
      }
      await view({ step: 6 });
      expect(await drawn("text.number.supposed")).toBe(0);
      expect(await hint(["column-3"], fork + 4, 2)).toEqual(done(fork + 4));

      // Шкатулка: the riddle's column, then its digits; the learner taps 6.
      await view({ step: 7 });
      expect(await hint(["carry-3", "carry-2"], fork + 5, 3)).toEqual(done(fork + 5));
      await view({ step: 8 });
      expect(await hint(["cell-3-1"], fork + 5, 4)).toEqual(done(fork + 5));
      await tapOn("box-6");

      expect((await states()).map((m) => m.params)).toEqual([
        step("fork", fork, 5, []),
        ...options.map((move, option) => ({
          version: fork + 1 + option,
          state: standing("fork", [move]),
          event: { by: "walkthrough", step: 5, option },
        })),
        step("fork", fork + 4, 6, []),
        // Step 8 lays the state that stands, so its version stays.
        step("riddle", fork + 5, 7, []),
        ...from("riddle", fork + 5, [], [choose(6)]),
      ]);
    },
  );

  test(
    "fills each task of Сам by taps on a phone's panel, in Russian, to a state that meets its goal",
    slow,
    async () => {
      for (const [task, moves] of own) {
        const name = `missing-digits-3-${task}`;
        const scene = vectorScene("sums", name);
        await open({ scene, mode: "child", language: "ru" });
        await frameWidth(tab(), "298px");
        await quiet(tab());
        const laid = await parts(tab());
        expect(laid.get("box-0")?.x, name).toBeGreaterThan(laid.get("cell-1-1")?.x as number);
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
