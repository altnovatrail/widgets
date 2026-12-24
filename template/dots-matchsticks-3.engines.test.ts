// Grade 3's lesson of one stick that decides on the panel of dots, in the engines, as the platform's
// host plays it: the riddle guessed on a sum; the key's text where it stands from its first step,
// the row of sums hidden, to its last, where a stick goes from the 9 to the minus by two taps, after
// a stick lifted off the equals and off the minus is refused in words, a stick moved inside the 9 is
// taken back by the widget's undo and a wrong sum by its reset; the fork's three options laid as the
// sticks they move, then its row of sums over the text as given; the riddle's sums again; each hint
// of the lesson's data a call of highlight; and the four tasks of Сам on a phone's panel, whose
// touches the host takes, with no row of options and no undo over it. Every state is held to what
// the kind's rules give in Node, and every message the widget sends to the protocol.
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
  riddle: vectorScene("dots", "matchsticks-3-riddle"),
  key: vectorScene("dots", "matchsticks-3-key"),
  fork: vectorScene("dots", "matchsticks-3-fork"),
  box: vectorScene("dots", "matchsticks-3-box"),
};
const read = (name: keyof typeof given) => sceneOf(dots, given[name]);

const stick = (from: string, to: string): Move => ({ move: { from, to } });
const supposed = (...sticks: { from: string; to: string }[]): Move => ({ suppose: { sticks } });
/** The fork's options, in the lesson's order: 5 + 2 = 7, 9 − 2 = 7, 6 − 2 = 7. */
const options: readonly Move[] = [
  supposed(
    { from: "s1:upper-right", to: "s1:middle" },
    { from: "s1:lower-left", to: "s2:upright" },
  ),
  supposed({ from: "s1:lower-left", to: "s1:middle" }),
  supposed({ from: "s1:upper-right", to: "s1:middle" }),
];
const within = stick("s1:upper-right", "s1:lower-left");
const wrong = stick("s1:upper-right", "s2:upright");
const right = stick("s1:upper-left", "s2:upright");
const hidden = ["box"];
const tasks = ["robot-chest-sum", "riddle-for-grandpa", "treasure-chest-lid", "fence-day-by-day"];

describe.each(engines())("grade 3's lesson of matchsticks on dots in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn, undo, reset, learnerMoves } =
    scenarios("dots", engine);
  const done = (version: number) => ({ outcome: "done", version });

  /** Every symbol of the text with its box. */
  const text = async () => [...(await parts(tab()))].filter(([id]) => /^s\d$/.test(id));
  const sums = async () =>
    [...(await parts(tab())).keys()].filter((id) => id.startsWith("box-")).length;

  test(
    "lays the stages by view, the text of the key standing still, its stick moved by taps to the lesson's state, and the fork's options as the sticks they move",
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
            { scene: "key", moves: [] },
            {
              scene: "fork",
              moves: [],
              hidden,
              fork: options.map((move, option) => ({ option, move })),
            },
            { scene: "fork", moves: [] },
            { scene: "box", moves: [] },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "dots", version: 0 });

      // Загадка: the hint its plus; a sum guessed on the row of options.
      expect(await hint(["s3"], 0, 1)).toEqual(done(0));
      await tapOn("box-six");
      expect(await drawn("rect.mark.chosen")).toBe(1);

      // Ключ, steps 1 to 3, the learner's marks the host's: the row hidden, then shown under the
      // text, which stands where it stood.
      await learnerMoves(false);
      await view({ step: 1 });
      const stood = await text();
      expect(await sums()).toBe(0);
      expect(await hint(["s5"], 2, 2)).toEqual(done(2));
      await view({ step: 2 });
      expect(await hint(["s3"], 2, 3)).toEqual(done(2));
      await view({ step: 3 });
      expect(await sums()).toBe(4);
      expect(await text()).toEqual(stood);
      expect(await hint(["s1"], 2, 4)).toEqual(done(2));

      // Step 4: the stick by hand. The equals and the minus keep theirs, each in words and with no
      // state; a stick inside the 9 undone; 5 + 4 = 7 taken back by reset; then 3 + 4 = 7.
      await learnerMoves(true);
      await view({ step: 4 });
      expect(await text()).toEqual(stood);
      expect(await hint(["s1"], 2, 5)).toEqual(done(2));
      await tapOn("s4");
      expect(await words("p.bar-said")).toBe("The equals sign keeps both its sticks.");
      await tapOn("s2");
      expect(await words("p.bar-said")).toBe("Leave this stick: it is the last one here.");
      await tapOn("s1:upper-right", "s1:lower-left");
      await undo();
      await tapOn("s1:upper-right", "s2");
      await reset();
      await tapOn("s1:upper-left", "s2");
      expect(await text()).toEqual(stood);

      // Развилка: each option its sticks in violet over the ghosts of where they lay, one more for
      // 5 + 2 = 7; then the text as given again and its three sums.
      await learnerMoves(false);
      await view({ step: 5 });
      expect(await sums()).toBe(0);
      expect(await hint(["s1"], 8, 6)).toEqual(done(8));
      const moved: number[] = [];
      for (const option of [0, 1, 2]) {
        await view({ step: 5, option });
        moved.push(await drawn("rect.stick.supposed"));
      }
      expect(moved).toEqual([2, 1, 1]);
      await view({ step: 6 });
      expect(await drawn(".supposed")).toBe(0);
      expect(await sums()).toBe(3);
      expect(await hint(["s2"], 12, 7)).toEqual(done(12));

      // Шкатулка: the riddle's sums, crossed and ringed by the host's marks alone.
      await view({ step: 7 });
      expect(await hint(["box"], 13, 8)).toEqual(done(13));
      await view({ step: 8 });
      expect(await hint(["s3"], 13, 9)).toEqual(done(13));

      const [riddle, key, fork] = [read("riddle"), read("key"), read("fork")];
      const start = dots.start(key);
      const walk = (step: number) => ({ by: "walkthrough", step });
      const back = (version: number, rewind: "undo" | "reset") => ({
        version,
        state: start,
        event: { by: "learner", rewind },
      });
      expect((await states()).map((m) => m.params)).toEqual([
        ...reports(dots, riddle, dots.start(riddle), 0, [{ choose: "six" }]),
        { version: 2, state: start, event: walk(1) },
        // Steps 2, 3 and 4 open on the text that stands: no state is sent.
        ...reports(dots, key, start, 2, [within]),
        back(4, "undo"),
        ...reports(dots, key, start, 4, [wrong]),
        back(6, "reset"),
        ...reports(dots, key, start, 6, [right]),
        { version: 8, state: dots.start(fork), event: walk(5) },
        ...options.map((move, option) => ({
          version: 9 + option,
          state: played(dots, fork, dots.start(fork), move, at(8)),
          event: { ...walk(5), option },
        })),
        { version: 12, state: dots.start(fork), event: walk(6) },
        { version: 13, state: dots.start(read("box")), event: walk(7) },
      ]);
    },
  );

  test(
    "lays each task of Сам on a phone's panel whose touches the host takes, with no options and no undo over it",
    slow,
    async () => {
      for (const name of tasks) {
        const scene = vectorScene("dots", `matchsticks-${name}`);
        await open({ scene, mode: "child", learner_moves: false });
        await frameWidth(tab(), "298px");
        await quiet(tab());
        expect(await sums(), name).toBe(0);
        expect(await drawn("rect.stick"), name).toBeGreaterThan(12);
        const bar = (await widgetFrame(tab())).locator(".bar button.undo");
        expect(await bar.isVisible(), name).toBe(false);
        expect(await states(), name).toEqual([]);
      }
    },
  );
});
