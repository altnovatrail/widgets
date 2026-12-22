// Grade 2's lesson of who has what on the panel of logic, in the engines, as the platform's host
// plays it, in Russian: its stages laid by view — the riddle's names to choose, the key's one table
// for its five steps, the names hidden until the last, the fork's three suppositions with their
// rings and the bar's line, which bends no name, the question on the same table, the riddle again
// for Шкатулка —, each hint of its data a call of highlight on its step's part, no cell of the
// table moved as the names come; and the four tasks of Сам as tasks' scenes, a cell left to the
// pen. Every state is held to what the kind's rules give in Node, and every message the widget
// sends to the protocol.
import { describe, expect, test } from "vitest";
import { logic } from "../kinds/logic/index.ts";
import type { Move, Scene, State } from "../kinds/logic/kind.ts";
import { engines, parts, played } from "./harness.ts";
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
  riddle: vectorScene("logic", "who-has-what-2-riddle"),
  key: vectorScene("logic", "who-has-what-2-key"),
  fork: vectorScene("logic", "who-has-what-2-fork"),
  answer: vectorScene("logic", "who-has-what-2-fork-answer"),
};
const read = (name: keyof typeof given): Scene => sceneOf(logic, given[name]);
const start = (name: keyof typeof given): State => logic.start(read(name));

const choose = (item: string): Move => ({ choose: item });
// The fork's options: the fish is Amara's; the dog can be Ilse's; the fish is not Amara's.
const supposed: readonly Readonly<Record<string, string>>[] = [
  { amara: "fish" },
  { ilse: "dog" },
  { amara: "dog" },
];
const options: readonly Move[] = supposed.map((pairs) => ({ suppose: { pairs } }));

describe.each(engines())("grade 2's lesson of who has what on logic in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn } = scenarios("logic", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  const table = async () => {
    const laid = await parts(tab());
    return [...laid].filter(([id]) => !id.startsWith("box"));
  };
  const names = async () => [...(await parts(tab())).keys()].filter((id) => /^box-/.test(id));

  test(
    "lays the stages by view, its hints as highlights, the fork's options as suppositions, and no part of the table moved",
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

      // Загадка: the hint the bus's column; the learner guesses Jonah by a tap.
      expect(await hint(["col:bus"], 0, 1)).toEqual(done(0));
      await tapOn("box-jonah");
      expect(await drawn("rect.mark.chosen")).toBe(1);

      // Ключ: step 1 marks a word of the statement, so the table stands alone; steps 2 to 4 are
      // the canvas's marks on its cells; a tap on a cell plays nothing here.
      await view({ step: 1 });
      expect(await names()).toEqual([]);
      const stood = await table();
      for (const [step, part] of [
        [2, "row:olga"],
        [3, "col:drum"],
        [4, "row:dan"],
      ] as const) {
        await view({ step });
        expect(await hint([part], 2, step)).toEqual(done(2));
        expect(await drawn("rect.mark.highlight")).toBe(1);
      }
      await tapOn("cell:dan:book");
      // Step 5: the names come under the table, and no part of it moves.
      await view({ step: 5 });
      expect(await names()).toEqual(["box-olga", "box-dan", "box-chloe", "box-finn"]);
      expect(await table()).toEqual(stood);
      expect(await hint(["col:kite"], 2, 5)).toEqual(done(2));

      // Развилка: her clue broken, Amara left with nothing, said with her name as it stands, and
      // the option that holds with the three pairs that follow.
      await view({ step: 6 });
      expect(await names()).toEqual([]);
      for (const [option, ticks, rings, said] of [
        [0, 1, 1, null],
        [1, 1, 1, "Amara: ничего не осталось."],
        [2, 4, 0, null],
      ] as const) {
        await view({ step: 6, option });
        expect(await drawn("path.tick.supposed"), String(option)).toBe(ticks);
        expect(await drawn("rect.mark.break"), String(option)).toBe(rings);
        expect(await drawn("text.bar-said"), String(option)).toBe(said === null ? 0 : 1);
        if (said !== null) expect(await words("text.bar-said")).toBe(said);
      }
      // The question itself, on the table clear again: the fish, the trap, then the dog.
      await view({ step: 7 });
      expect(await drawn("path.tick.supposed")).toBe(0);
      expect(await hint(["row:mateo"], 7, 6)).toEqual(done(7));
      await tapOn("box-fish", "box-dog");

      // Шкатулка: the riddle again, its names hidden until the clues are in the table.
      await view({ step: 8 });
      expect(await names()).toEqual([]);
      expect(await hint(["col:tractor"], 10, 7)).toEqual(done(10));
      await view({ step: 9 });
      expect(await names()).toHaveLength(4);

      const walk = (step: number) => ({ by: "walkthrough", step });
      const forked = options.map((move) => played(logic, read("fork"), start("fork"), move, at(3)));
      expect((await states()).map((m) => m.params)).toEqual([
        ...reports(logic, read("riddle"), start("riddle"), 0, [choose("jonah")]),
        { version: 2, state: start("key"), event: walk(1) },
        { version: 3, state: start("fork"), event: walk(6) },
        ...forked.map((state, option) => ({
          version: 4 + option,
          state,
          event: { ...walk(6), option },
        })),
        { version: 7, state: start("answer"), event: walk(7) },
        ...reports(logic, read("answer"), start("answer"), 7, [choose("fish"), choose("dog")]),
        { version: 10, state: start("riddle"), event: walk(8) },
      ]);
    },
  );

  test(
    "lays the tasks of Сам with their options, takes the learner's answer and leaves a cell or a slot to the pen",
    slow,
    async () => {
      for (const [name, pen, wrong, right] of [
        ["who-has-what-farm-leila-feeds", "cell:leila:goat", "pig", "goat"],
        ["who-has-what-dress-up-lucia", "cell:lucia:scarf", "untold", "scarf"],
        ["who-has-what-pie-two-cakes", "cell:suri:pie", "liv", "suri"],
        ["who-has-what-houses-felix-left-end", "1", "rita", "felix"],
      ] as const) {
        await open({ scene: vectorScene("logic", name), mode: "child" });
        const scene = sceneOf(logic, vectorScene("logic", name));
        await tapOn(pen, `box-${wrong}`, `box-${right}`);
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
