// The fourth year's lesson of two sticks moved at once on the panel of dots, in the engines, as the
// platform's host plays it, on an iPad's panel and on a phone's: the riddle guessed on a sum; the
// Key's text where it stands from its first step to its last, where two sticks go to their places by
// taps, after a stick of the equals and the last of the minus are refused in words, the plus's stick
// put on the wrong 3 is taken back by the widget's undo and 9 − 4 = 2 by its reset; the fork's three
// options laid as the sticks they move, one of them with a stick from nowhere, then its row over the
// text as given; the Box's sums hidden and then shown; each hint of the lesson a call of highlight;
// and the four tasks of the learner's own on a phone's panel, with no row of options over them.
// Every state is held to what the kind's rules give in Node.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { dots } from "../kinds/dots/index.ts";
import type { Move } from "../kinds/dots/kind.ts";
import { engines, parts, played, quiet, widgetFrame } from "./harness.ts";
import {
  at,
  longest,
  reports,
  scenarios,
  sceneOf,
  slow,
  vectorScene,
} from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("dots", "matchsticks-4-riddle"),
  key: vectorScene("dots", "matchsticks-4-key"),
  fork: vectorScene("dots", "matchsticks-4-fork"),
  box: vectorScene("dots", "matchsticks-4-box"),
};
const read = (name: keyof typeof given) => sceneOf(dots, given[name]);

const stick = (from: string, to: string): Move => ({ move: { from, to } });
const supposed = (...sticks: { from?: string; to: string }[]): Move =>
  ({ suppose: { sticks } }) as Move;
/** The fork's options, in the lesson's order: 3 + 3 = 6, 3 − 3 = 0, 3 + 3 = 5. */
const options: readonly Move[] = [
  supposed({ from: "s5:upper-right", to: "s5:upper-left" }, { to: "s5:lower-right" }),
  supposed(
    { from: "s2:upright", to: "s5:upper-left" },
    { from: "s5:middle", to: "s5:lower-right" },
  ),
  supposed(
    { from: "s5:upper-right", to: "s5:upper-left" },
    { from: "s5:lower-left", to: "s5:lower-right" },
  ),
];
const spare = stick("s2:upright", "s1:upper-left");
const wrong = stick("s2:upright", "s5:upper-left");
const two = stick("s5:lower-right", "s5:lower-left");
const five = stick("s5:upper-right", "s5:upper-left");
const hidden = ["box"];
const [KEY, HAND, FORK, SUM, BOX, LAST] = [1, 4, 5, 6, 7, 8];
const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "key", moves: [] },
    { scene: "key", moves: [] },
    { scene: "key", moves: [] },
    { scene: "key", moves: [] },
    { scene: "fork", moves: [], hidden, fork: options.map((move, option) => ({ option, move })) },
    { scene: "fork", moves: [] },
    { scene: "box", moves: [], hidden },
    { scene: "box", moves: [] },
  ],
};
const tasks = [
  "puppet-race-points",
  "toy-crane-at-work",
  "card-under-flowerpot",
  "puzzle-in-uncles-letter",
];

describe.each(engines())("grade 4's lesson of matchsticks on dots in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn, undo, reset, learnerMoves } =
    scenarios("dots", engine);
  const done = (version: number) => ({ outcome: "done", version });

  /** Every symbol of the text with its box. */
  const text = async () => [...(await parts(tab()))].filter(([id]) => /^s\d$/.test(id));
  const sums = async () =>
    [...(await parts(tab())).keys()].filter((id) => id.startsWith("box-")).length;

  test.each([
    ["an iPad's panel", "640px"],
    ["a phone's panel", "298px"],
  ])(
    "lays the stages by view, both sticks moved by taps to the lesson's state, on %s",
    longest,
    async (_, width) => {
      await open({ mode: "child", segment });
      await frameWidth(tab(), width);
      await quiet(tab());

      // Загадка: its hint the first 1; a sum guessed.
      expect(await hint(["s1"], 0, 1)).toEqual(done(0));
      await tapOn("box-nine");
      expect(await drawn("rect.mark.chosen")).toBe(1);

      // Ключ, steps 1 to 3, the learner's marks the host's: the text stands still.
      await learnerMoves(false);
      await view({ step: KEY });
      const stood = await text();
      for (const [step, part] of [
        [KEY, "s1"],
        [KEY + 1, "s2"],
        [KEY + 2, "s5"],
      ] as const) {
        if (step > KEY) await view({ step });
        expect(await text()).toEqual(stood);
        expect(await hint([part], 2, 1 + step)).toEqual(done(2));
      }

      // Step 4, by hand: what no tap lifts, in words and with no state; 3 − 4 = 9 undone; 9 − 4 = 2
      // taken back whole; then 9 − 4 = 5.
      await learnerMoves(true);
      await view({ step: HAND });
      expect(await text()).toEqual(stood);
      expect(await hint(["s5"], 2, 5)).toEqual(done(2));
      await tapOn("s4");
      expect(await words("p.bar-said")).toBe("The equals sign keeps both its sticks.");
      await tapOn("s2", "s5:upper-left");
      await undo();
      await tapOn("s2", "s1:upper-left");
      await tapOn("s2");
      expect(await words("p.bar-said")).toBe("Leave this stick: it is the last one here.");
      await tapOn("s5:lower-right", "s5:lower-left");
      await reset();
      await tapOn("s2", "s1:upper-left", "s5:upper-right", "s5:upper-left");
      expect(await text()).toEqual(stood);

      // Развилка: the sticks each option moves in violet, 3 + 3 = 6 with one place left behind and
      // the others with two; then the text as given again under its three sums.
      await learnerMoves(false);
      await view({ step: FORK });
      expect(await sums()).toBe(0);
      expect(await hint(["s2"], 10, 6)).toEqual(done(10));
      const moved: number[][] = [];
      for (const option of options.keys()) {
        await view({ step: FORK, option });
        moved.push([await drawn("rect.stick.supposed"), await drawn(".empty-place.supposed")]);
      }
      expect(moved).toEqual([
        [2, 1],
        [2, 2],
        [2, 2],
      ]);
      await view({ step: SUM });
      expect(await drawn(".supposed")).toBe(0);
      expect(await sums()).toBe(3);
      expect(await hint(["s5"], 14, 7)).toEqual(done(14));

      // Шкатулка: the row hidden while the spare stick is asked, then its four sums.
      await view({ step: BOX });
      const boxed = await text();
      expect(await sums()).toBe(0);
      expect(await hint(["s5"], 15, 8)).toEqual(done(15));
      await view({ step: LAST });
      expect(await sums()).toBe(4);
      expect(await text()).toEqual(boxed);

      const [riddle, key, fork] = [read("riddle"), read("key"), read("fork")];
      const start = dots.start(key);
      const walk = (step: number) => ({ by: "walkthrough", step });
      const back = (version: number, rewind: "undo" | "reset") => ({
        version,
        state: start,
        event: { by: "learner", rewind },
      });
      expect((await states()).map((m) => m.params)).toEqual([
        ...reports(dots, riddle, dots.start(riddle), 0, [{ choose: "nine" }]),
        { version: 2, state: start, event: walk(KEY) },
        ...reports(dots, key, start, 2, [wrong]),
        back(4, "undo"),
        ...reports(dots, key, start, 4, [spare, two]),
        back(7, "reset"),
        ...reports(dots, key, start, 7, [spare, five]),
        { version: 10, state: dots.start(fork), event: walk(FORK) },
        ...options.map((move, option) => ({
          version: 11 + option,
          state: played(dots, fork, dots.start(fork), move, at(10)),
          event: { ...walk(FORK), option },
        })),
        { version: 14, state: dots.start(fork), event: walk(SUM) },
        { version: 15, state: dots.start(read("box")), event: walk(BOX) },
      ]);
    },
  );

  test(
    "lays each task of the learner's own on a phone's panel with no options and no undo over it",
    slow,
    async () => {
      for (const name of tasks) {
        const scene = vectorScene("dots", `matchsticks-${name}`);
        await open({ scene, mode: "child", learner_moves: false });
        await frameWidth(tab(), "298px");
        await quiet(tab());
        expect(await sums(), name).toBe(0);
        const laid = (await parts(tab())).get("s1");
        expect(laid?.height, name).toBeGreaterThanOrEqual(40);
        const bar = (await widgetFrame(tab())).locator(".bar button.undo");
        expect(await bar.isVisible(), name).toBe(false);
        expect(await states(), name).toEqual([]);
      }
    },
  );
});
