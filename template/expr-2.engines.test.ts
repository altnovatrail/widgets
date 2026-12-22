// The second year's lesson of rules on the panel of expr, in the engines, as the platform's host
// plays it, in Russian, so its boxes write «удвоить» and «пополам»: the riddle guessed by a tap; the
// key's four steps on one scene, each hiding what a later step takes and the panel as tall on the
// first as on the last, no part shown moving; the wrong states its steps answer with words of their
// own, put by taps, and the states they expect, the very JSON the lesson writes; a card a place does not
// take told on the line under the panel; the fork's three
// numbers run through a box that doubles, and the step after it on the one that fits; the four tasks
// of Сам, answered by a tap; and the riddle again as Шкатулка, its numbers hidden on its first step.
// Every state is held to what the kind's rules give in Node, and every message the widget sends to
// the protocol.
import { describe, expect, test } from "vitest";
import { expr } from "../kinds/expr/index.ts";
import type { Move, State } from "../kinds/expr/kind.ts";
import { engines, parts, played, widgetFrame } from "./harness.ts";
import { at, reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("expr", "expr-lesson-2-riddle"),
  key: vectorScene("expr", "expr-lesson-2-key"),
  fork: vectorScene("expr", "expr-lesson-2-fork"),
  ducks: vectorScene("expr", "expr-lesson-2-own-ducks"),
  covered: vectorScene("expr", "expr-lesson-2-own-covered"),
  uma: vectorScene("expr", "expr-lesson-2-own-uma"),
  shells: vectorScene("expr", "expr-lesson-2-own-shells"),
};
type Name = keyof typeof given;

// What the steps hide: the key's first three the turned boxes and the operations, its first the
// numbers too, and the first of Шкатулка its numbers.
const turning = ["turn-op-1", "turn-op-2", "box-take-18", "box-halve", "box-double"];
const numbers = ["box-12", "box-21", "box-30", "box-42"];
const guesses = ["box-40", "box-42", "box-44", "box-84"];

const fill = (place: string, card: number | string): Move => ({ fill: { at: place, card } });
const choose = (card: number): Move => ({ choose: card });
const suppose = (number: number): Move => ({ suppose: { number } });
const middle = [fill("tile-2", 30)];
const picks = [14, 40, 20].map(suppose);

// The states steps 2 and 4 of the key expect, as the lesson writes them.
const second = '{"filled":{"tile-2":30},"chosen":null}';
const fourth = '{"filled":{"tile-2":30,"turn-op-1":"-18","turn-op-2":"halve"},"chosen":null}';

describe.each(engines())("the second year's lesson of rules on expr in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("expr", engine, "keys");
  const seen = async () => (await states()).map((m) => m.params as { state: State });
  const last = async () => JSON.stringify((await seen()).at(-1)?.state);
  const done = (version: number) => ({ outcome: "done", version });
  const tall = async () =>
    (await tab().locator("#widget iframe").boundingBox())?.height ?? Number.NaN;
  const line = () => written("p.bar-said:visible");
  const written = async (selector: string) =>
    (await widgetFrame(tab())).locator(selector).allTextContents();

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
      await open({
        mode: "child",
        language: "ru",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: [...turning, ...numbers] },
            { scene: "key", moves: [], hidden: turning },
            { scene: "key", moves: middle, hidden: turning },
            { scene: "key", moves: middle },
          ],
        },
      });
      await tapOn("box-42");
      // A row of numbers alone is refused by no place, so its panel keeps no line for the words.
      expect(await line()).toEqual([]);

      // Step 1 lays the chain alone, its words in Russian, and the room of all it hides.
      await view({ step: 1 });
      const chain = await parts(tab());
      expect([...chain.keys()]).toEqual(["tile-1", "op-1", "tile-2", "op-2", "tile-3"]);
      expect(await written("text.given")).toEqual(["+18", "удвоить", "60"]);
      expect(await hint(["tile-3"], 2, 1)).toEqual(done(2));
      const height = await tall();

      // Step 2: each number of its wrong states put in place of the one before, then 30.
      await view({ step: 2 });
      await tapOn("tile-2", "box-42", "tile-2", "box-12", "tile-2", "box-21", "tile-2", "box-30");
      expect(await last()).toBe(second);
      // A card chosen with no place chosen stands beside the 30, and tapped again goes.
      await tapOn("box-12");
      expect(await drawn("rect.mark.chosen")).toBe(1);
      await tapOn("box-12");
      expect(await last()).toBe(second);

      // Step 3 lays the state shown, so no version grows. Step 4 shows what the steps before hid, and
      // nothing shown has moved, nor has the panel grown: "double" under "double", the trap, then the
      // two operations under each other's box, then each under its own.
      await view({ step: 3 });
      expect(await hint(["op-1"], 8, 2)).toEqual(done(8));
      await view({ step: 4 });
      expect(await tall()).toBe(height);
      const whole = await parts(tab());
      for (const [id, part] of chain)
        expect(whole.get(id), id).toMatchObject({ x: part.x, y: part.y });
      for (const id of [...turning, ...numbers]) expect(whole.has(id), id).toBe(true);
      await tapOn("turn-op-2", "box-30");
      expect(await line()).toEqual(["В блок ставят действие: нажми на действие."]);
      expect(await tall()).toBe(height);
      await tapOn("box-double", "turn-op-2", "box-take-18", "turn-op-1", "box-halve");
      await tapOn("turn-op-1", "box-take-18", "turn-op-2", "box-halve");
      expect(await last()).toBe(fourth);
      expect(await written("text.filled")).toEqual(["30", "−18", "пополам"]);

      const scene = sceneOf(expr, given.key);
      const put = played(expr, scene, expr.start(scene), fill("tile-2", 30), at(0));
      expect(await seen()).toEqual([
        ...from("riddle", 0, [choose(42)]),
        laid("key", 2, 1),
        ...from("key", 2, [
          ...[42, 12, 21, 30].map((n) => fill("tile-2", n)),
          choose(12),
          choose(12),
        ]),
        ...from(
          "key",
          8,
          [
            fill("turn-op-2", "double"),
            fill("turn-op-2", "-18"),
            fill("turn-op-1", "halve"),
            fill("turn-op-1", "-18"),
            fill("turn-op-2", "halve"),
          ],
          put,
        ),
      ]);
    },
  );

  test(
    "runs the fork's numbers through a double, takes the answers of Сам by a tap and hides the numbers of Шкатулка",
    slow,
    async () => {
      await open({
        mode: "child",
        language: "ru",
        segment: {
          scenes: given,
          steps: [
            { scene: "fork", moves: [], fork: picks.map((move, option) => ({ option, move })) },
            { scene: "fork", moves: [suppose(20)] },
            { scene: "ducks", moves: [] },
            { scene: "covered", moves: [] },
            { scene: "uma", moves: [] },
            { scene: "shells", moves: [] },
            { scene: "riddle", moves: [], hidden: guesses },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      // 14 comes out as 40 and 40 as 92, the tile out ringed; 20 fits, and stands on the step after.
      for (const [option, run, breaks] of [
        [0, ["14", "28"], 1],
        [1, ["40", "80"], 1],
        [2, ["20", "40"], 0],
      ] as const) {
        await view({ step: 0, option });
        expect(await written("text.supposed"), String(option)).toEqual(run);
        expect(await drawn("rect.mark.break"), String(option)).toBe(breaks);
      }
      await view({ step: 1 });
      expect(await written("text.supposed")).toEqual(["20", "40"]);
      expect(await hint(["tile-3"], 3, 1)).toEqual(done(3));

      for (const [step, card] of [
        [2, "box-65"],
        [3, "box-50"],
        [4, "box-24"],
        [5, "box-35"],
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
        laid("ducks", 4, 2),
        ...from("ducks", 4, [choose(65)]),
        laid("covered", 6, 3),
        ...from("covered", 6, [choose(50)]),
        laid("uma", 8, 4),
        ...from("uma", 8, [choose(24)]),
        laid("shells", 10, 5),
        ...from("shells", 10, [choose(35)]),
        laid("riddle", 12, 6),
      ]);
    },
  );
});
