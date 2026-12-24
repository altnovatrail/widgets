// The third year's lesson of rules on the panel of expr, in the engines, as the platform's host
// plays it at a phone's width, in Russian: the riddle guessed by a tap; the key's four steps on one
// scene of boxes that multiply and take away, each hiding what a later step takes, no part shown
// moving and the panel as tall on each; the wrong states its steps answer with words of their own,
// put by taps, and the states they expect, the very JSON the lesson writes; the fork's three
// numbers, which the scene names, run through a box that divides, and the step after it on the one
// that fits; the four tasks of Сам, answered by a tap, their numbers of three digits whole in the
// smallest tiles; and the riddle again as Шкатулка, its numbers hidden on its first step. Every
// state is held to what the kind's rules give in Node, and every message the widget sends to the
// protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { expr } from "../kinds/expr/index.ts";
import type { Move, State } from "../kinds/expr/kind.ts";
import { engines, parts, played, quiet, widgetFrame } from "./harness.ts";
import { at, reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("expr", "expr-lesson-3-riddle"),
  key: vectorScene("expr", "expr-lesson-3-key"),
  fork: vectorScene("expr", "expr-lesson-3-fork"),
  kwame: vectorScene("expr", "expr-lesson-3-own-kwame"),
  hamid: vectorScene("expr", "expr-lesson-3-own-hamid"),
  lucia: vectorScene("expr", "expr-lesson-3-own-lucia"),
  boats: vectorScene("expr", "expr-lesson-3-own-boats"),
};
type Name = keyof typeof given;

// What the steps hide: the key's first three the turned boxes and the operations, its first the
// numbers too, and the first of Шкатулка its numbers.
const turning = ["turn-op-1", "turn-op-2", "box-add-14", "box-divide-3", "box-times-3"];
const numbers = ["box-18", "box-26", "box-54", "box-162"];
const guesses = ["box-60", "box-70", "box-110", "box-350"];

const fill = (place: string, card: number | string): Move => ({ fill: { at: place, card } });
const choose = (card: number | string): Move => ({ choose: card });
const suppose = (number: number): Move => ({ suppose: { number } });
const middle = [fill("tile-2", 54)];
const picks = [200, 80, 400].map(suppose);

// The states steps 2 and 4 of the key expect, as the lesson writes them.
const second = '{"filled":{"tile-2":54},"chosen":null}';
const fourth = '{"filled":{"tile-2":54,"turn-op-1":"÷3","turn-op-2":"+14"},"chosen":null}';

describe.each(engines())("the third year's lesson of rules on expr in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("expr", engine, "keys");
  const seen = async () => (await states()).map((m) => m.params as { state: State });
  const last = async () => JSON.stringify((await seen()).at(-1)?.state);
  const done = (version: number) => ({ outcome: "done", version });
  const tall = async () =>
    (await tab().locator("#widget iframe").boundingBox())?.height ?? Number.NaN;
  const written = async (selector: string) =>
    (await widgetFrame(tab())).locator(selector).allTextContents();
  const line = () => written("p.bar-said:visible");

  /** Opens the lesson's steps on the panel of a phone, 298 CSS px wide. */
  const opened = async (steps: readonly unknown[]) => {
    await open({ mode: "child", language: "ru", segment: { scenes: given, steps } });
    await frameWidth(tab(), "298px");
    await quiet(tab());
  };

  const start = (name: Name) => expr.start(sceneOf(expr, given[name]));
  const from = (name: Name, version: number, moves: readonly Move[], state = start(name)) =>
    reports(expr, sceneOf(expr, given[name]), state, version, moves);
  const laid = (name: Name, version: number, step: number) => ({
    version,
    state: start(name),
    event: { by: "walkthrough", step },
  });

  test(
    "plays its riddle and its key, each step judged by the state the lesson writes",
    slow,
    async () => {
      await opened([
        { scene: "riddle", moves: [] },
        { scene: "key", moves: [], hidden: [...turning, ...numbers] },
        { scene: "key", moves: [], hidden: turning },
        { scene: "key", moves: middle, hidden: turning },
        { scene: "key", moves: middle },
      ]);
      expect(await hint(["op-1", "op-2"], 0, 1)).toEqual(done(0));
      expect(await drawn("rect.mark.highlight")).toBe(2);
      await tapOn("box-70");

      // Step 1 lays the chain alone and the room of all it hides.
      await view({ step: 1 });
      const chain = await parts(tab());
      expect([...chain.keys()]).toEqual(["tile-1", "op-1", "tile-2", "op-2", "tile-3"]);
      expect(await written("text.given")).toEqual(["×3", "−14", "40"]);
      expect(await hint(["tile-3"], 2, 2)).toEqual(done(2));
      const height = await tall();

      // Step 2: each number of its wrong states put in place of the one before, then 54.
      await view({ step: 2 });
      expect(await tall()).toBe(height);
      await tapOn("tile-2", "box-26", "tile-2", "box-18", "tile-2", "box-162", "tile-2", "box-54");
      expect(await last()).toBe(second);

      // Step 3 lays the state shown, so no version grows. Step 4 shows what the steps before hid, and
      // nothing shown has moved, nor has the panel grown: "×3" under "×3", the trap, then the two
      // operations under each other's box, then each under its own.
      await view({ step: 3 });
      expect(await tall()).toBe(height);
      expect(await hint(["op-1"], 6, 3)).toEqual(done(6));
      await view({ step: 4 });
      expect(await tall()).toBe(height);
      const whole = await parts(tab());
      for (const [id, part] of chain)
        expect(whole.get(id), id).toMatchObject({ x: part.x, y: part.y });
      for (const id of [...turning, ...numbers]) {
        const part = whole.get(id);
        expect(part?.width, id).toBeGreaterThanOrEqual(24);
        expect(part?.height, id).toBeGreaterThanOrEqual(24);
      }
      await tapOn("turn-op-1", "box-54");
      expect(await line()).toEqual(["В блок ставят действие: нажми на действие."]);
      expect(await tall()).toBe(height);
      await tapOn("box-times-3", "turn-op-2", "box-add-14");
      await tapOn("turn-op-1", "box-add-14", "turn-op-2", "box-divide-3");
      await tapOn("turn-op-1", "box-divide-3", "turn-op-2", "box-add-14");
      expect(await last()).toBe(fourth);
      expect(await written("text.filled")).toEqual(["54", "÷3", "+14"]);

      const scene = sceneOf(expr, given.key);
      const put = played(expr, scene, expr.start(scene), fill("tile-2", 54), at(0));
      expect(await seen()).toEqual([
        ...from("riddle", 0, [choose(70)]),
        laid("key", 2, 1),
        ...from(
          "key",
          2,
          [26, 18, 162, 54].map((n) => fill("tile-2", n)),
        ),
        ...from(
          "key",
          6,
          [
            fill("turn-op-1", "×3"),
            fill("turn-op-2", "+14"),
            fill("turn-op-1", "+14"),
            fill("turn-op-2", "÷3"),
            fill("turn-op-1", "÷3"),
            fill("turn-op-2", "+14"),
          ],
          put,
        ),
      ]);
    },
  );

  test(
    "runs the fork's numbers through a division, takes the answers of Сам by a tap and hides the numbers of Шкатулка",
    slow,
    async () => {
      await opened([
        { scene: "fork", moves: [], fork: picks.map((move, option) => ({ option, move })) },
        { scene: "fork", moves: [suppose(80)] },
        { scene: "kwame", moves: [] },
        { scene: "hamid", moves: [] },
        { scene: "lucia", moves: [] },
        { scene: "boats", moves: [] },
        { scene: "riddle", moves: [], hidden: guesses },
        { scene: "riddle", moves: [] },
      ]);
      // 200 comes out as 90 and 400 as 140, the tile out ringed; 80 fits, and stands on the step after.
      for (const [option, run, breaks] of [
        [0, ["200", "50"], 1],
        [1, ["80", "20"], 0],
        [2, ["400", "100"], 1],
      ] as const) {
        await view({ step: 0, option });
        expect(await written("text.supposed"), String(option)).toEqual(run);
        expect(await drawn("rect.mark.break"), String(option)).toBe(breaks);
      }
      await view({ step: 1 });
      expect(await written("text.supposed")).toEqual(["80", "20"]);
      expect(await drawn("rect.mark.break")).toBe(0);
      expect(await hint(["tile-3"], 4, 1)).toEqual(done(4));

      for (const [step, card] of [
        [2, "box-take-17"],
        [3, "box-63"],
        [4, "box-420"],
        [5, "box-34"],
      ] as const) {
        await view({ step });
        await tapOn(card);
        expect(await drawn("rect.mark.chosen"), card).toBe(1);
      }

      // Шкатулка: the numbers come at its second step, where the panel is as tall as at its first.
      await view({ step: 6 });
      const first = await parts(tab());
      for (const id of guesses) expect(first.has(id), id).toBe(false);
      const height = await tall();
      await view({ step: 7 });
      expect(await tall()).toBe(height);
      const both = await parts(tab());
      for (const id of guesses) expect(both.has(id), id).toBe(true);

      const fork = sceneOf(expr, given.fork);
      expect(await seen()).toEqual([
        ...picks.map((move, option) => ({
          version: option + 1,
          state: played(expr, fork, expr.start(fork), move, at(option)),
          event: { by: "walkthrough", step: 0, option },
        })),
        {
          version: 4,
          state: played(expr, fork, expr.start(fork), suppose(80), at(3)),
          event: { by: "walkthrough", step: 1 },
        },
        laid("kwame", 5, 2),
        ...from("kwame", 5, [choose("-17")]),
        laid("hamid", 7, 3),
        ...from("hamid", 7, [choose(63)]),
        laid("lucia", 9, 4),
        ...from("lucia", 9, [choose(420)]),
        laid("boats", 11, 5),
        ...from("boats", 11, [choose(34)]),
        laid("riddle", 13, 6),
      ]);
    },
  );
});
