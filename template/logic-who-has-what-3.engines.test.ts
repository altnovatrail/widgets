// Grade 3's lesson of who has what on the panel of logic, in the engines, as the platform's host
// plays it, in Russian: its stages laid by view — the riddle's names to choose, the key's two tables
// for its five steps, the pets to choose hidden until the last, the fork's three suppositions, each
// wrong one with a faded tick under the ring and the bar's line, the question on the same tables,
// the riddle again for Шкатулка —, each hint of its data a call of highlight on its step's part, a
// name's row lit through both tables, no cell of a table moved as the options come; and the four
// tasks of Сам as tasks' scenes, a cell of either table left to the pen. Every state is held to what
// the kind's rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { logic } from "../kinds/logic/index.ts";
import type { Move, Scene, State } from "../kinds/logic/kind.ts";
import { type Box, engines, parts, played } from "./harness.ts";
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
  riddle: vectorScene("logic", "who-has-what-3-riddle"),
  key: vectorScene("logic", "who-has-what-3-key"),
  fork: vectorScene("logic", "who-has-what-3-fork"),
  answer: vectorScene("logic", "who-has-what-3-fork-answer"),
};
const read = (name: keyof typeof given): Scene => sceneOf(logic, given[name]);
const start = (name: keyof typeof given): State => logic.start(read(name));

const choose = (item: string): Move => ({ choose: item });
// The fork's options: the star can be Sara's; the moon is Sara's; the sun is.
const options: readonly Move[] = ["star", "moon", "sun"].map((sara) => ({
  suppose: { pairs: { sara } },
}));

describe.each(engines())("grade 3's lesson of who has what on logic in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn } = scenarios("logic", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  const tables = async () => {
    const laid = await parts(tab());
    return [...laid].filter(([id]) => !id.startsWith("box"));
  };
  const items = async () => [...(await parts(tab())).keys()].filter((id) => /^box-/.test(id));

  test(
    "lays the stages by view, its hints as highlights, the fork's options as suppositions, and no part of the tables moved",
    longest,
    async () => {
      const hidden = ["box"];
      const ready = await open({
        language: "ru",
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            ...[1, 2, 3, 4].map(() => ({ scene: "key", moves: [], hidden })),
            { scene: "key", moves: [] },
            {
              scene: "fork",
              moves: [],
              hidden,
              fork: options.map((move, option) => ({ option, move })),
            },
            { scene: "answer", moves: [] },
            { scene: "riddle", moves: [], hidden },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "logic", version: 0 });

      // Загадка: the hint the red cap's column; the learner guesses Priya by a tap.
      expect(await hint(["col:red"], 0, 1)).toEqual(done(0));
      await tapOn("box-priya");
      expect(await drawn("rect.mark.chosen")).toBe(1);

      // Ключ: step 1 asks of the clues in words, so the tables stand alone; steps 2 to 4 are the
      // canvas's marks on their cells; a tap on a cell of either table plays nothing here.
      await view({ step: 1 });
      expect(await items()).toEqual([]);
      const stood = await tables();
      const boxes = new Map<string, Box>(stood);
      const row = boxes.get("row:rita") as Box;
      for (const cell of ["cell:rita:parrot", "cell:rita:white"]) {
        const { x, y, width } = boxes.get(cell) as Box;
        expect([y >= row.y, x >= row.x, x + width <= row.x + row.width + 0.5]).toEqual([
          true,
          true,
          true,
        ]);
      }
      for (const [step, part] of [
        [2, "row:rita"],
        [3, "row:rita"],
        [4, "col:turtle"],
      ] as const) {
        await view({ step });
        expect(await hint([part], 2, step)).toEqual(done(2));
        expect(await drawn("rect.mark.highlight")).toBe(1);
      }
      await tapOn("cell:omid:turtle", "cell:omid:green");
      // Step 5: the pets come under the tables, and no part of them moves.
      await view({ step: 5 });
      expect(await items()).toEqual(["box-parrot", "box-cat", "box-turtle"]);
      expect(await tables()).toEqual(stood);
      expect(await hint(["col:white"], 2, 5)).toEqual(done(2));

      // Развилка: each wrong option breaks in a cell a clue's tick stands faded in — Sara's green
      // notebook, Arjun's moon —, and the right one lays the three pairs that follow.
      await view({ step: 6 });
      expect(await items()).toEqual([]);
      expect(await hint(["row:sara"], 3, 6)).toEqual(done(3));
      for (const [option, ticks, derived, rings, said] of [
        [0, 2, 1, 1, "Sara: ничего не осталось."],
        [1, 2, 1, 1, "Arjun: ничего не осталось."],
        [2, 4, 3, 0, null],
      ] as const) {
        await view({ step: 6, option });
        expect(await drawn("path.tick.supposed"), String(option)).toBe(ticks);
        expect(await drawn("path.tick.derived"), String(option)).toBe(derived);
        expect(await drawn("rect.mark.break"), String(option)).toBe(rings);
        expect(await drawn("text.bar-said"), String(option)).toBe(said === null ? 0 : 1);
        if (said !== null) expect(await words("text.bar-said")).toBe(said);
      }
      // The question itself, on the tables clear again: the moon, the trap, then the star.
      await view({ step: 7 });
      expect(await drawn("path.tick.supposed")).toBe(0);
      expect(await hint(["row:arjun"], 7, 7)).toEqual(done(7));
      await tapOn("box-moon", "box-star");

      // Шкатулка: the riddle again, its names hidden until the two columns are told.
      await view({ step: 8 });
      expect(await items()).toEqual([]);
      expect(await hint(["row:priya"], 10, 8)).toEqual(done(10));
      await view({ step: 9 });
      expect(await items()).toEqual(["box-malik", "box-priya", "box-bruno"]);
      expect(await hint(["col:red"], 10, 9)).toEqual(done(10));

      const walk = (step: number) => ({ by: "walkthrough", step });
      const forked = options.map((move) => played(logic, read("fork"), start("fork"), move, at(3)));
      expect((await states()).map((m) => m.params)).toEqual([
        ...reports(logic, read("riddle"), start("riddle"), 0, [choose("priya")]),
        { version: 2, state: start("key"), event: walk(1) },
        { version: 3, state: start("fork"), event: walk(6) },
        ...forked.map((state, option) => ({
          version: 4 + option,
          state,
          event: { ...walk(6), option },
        })),
        { version: 7, state: start("answer"), event: walk(7) },
        ...reports(logic, read("answer"), start("answer"), 7, [choose("moon"), choose("star")]),
        { version: 10, state: start("riddle"), event: walk(8) },
      ]);
    },
  );

  test(
    "lays the tasks of Сам with their options, takes the learner's answer and leaves a cell of either table to the pen",
    slow,
    async () => {
      for (const [name, pens, wrong, right] of [
        ["park-toy-bags", ["cell:ravi:kite", "cell:asha:yellow"], "yo-yo", "kite"],
        ["fruit-green-bowl", ["cell:sana:apple", "cell:sana:blue"], "pear", "banana"],
        ["cherry-cake-candle", ["cell:mina:cherry", "cell:mina:red"], "arlo", "mina"],
        ["book-about-horses", ["cell:hamid:ship", "cell:leo:red"], "leo", "untold"],
      ] as const) {
        const given = vectorScene("logic", `who-has-what-${name}`);
        await open({ scene: given, mode: "child" });
        const scene = sceneOf(logic, given);
        await tapOn(...pens, `box-${wrong}`, `box-${right}`);
        const reported = reports(logic, scene, logic.start(scene), 0, [
          choose(wrong),
          choose(right),
        ]);
        expect(
          (await states()).map((m) => m.params),
          name,
        ).toEqual(reported);
        expect(reported.map(({ state }) => logic.meets(scene, state))).toEqual([false, true]);
      }
    },
  );
});
