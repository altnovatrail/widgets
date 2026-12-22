// Grade 2's lesson of true and false on the panel of logic, in the engines, as the platform's host
// plays it, in Russian: its stages laid by view — the riddle's options to choose, the key's one
// table for its five steps, the options hidden until the last, the fork's three cases supposed with
// their signs, their ring and the bar's line, the riddle again with its table for Шкатулка —, each
// hint of its data a call of highlight on its step's part, no part moved as the options come; and
// the four tasks of Сам as tasks' scenes, a cell left to the pen. Every state is held to what the
// kind's rules give in Node, and every message the widget sends to the protocol.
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
  riddle: vectorScene("logic", "true-and-false-2-riddle"),
  key: vectorScene("logic", "true-and-false-2-key"),
  fork: vectorScene("logic", "true-and-false-2-fork"),
  cases: vectorScene("logic", "true-and-false-2-cases"),
};
const read = (name: keyof typeof given): Scene => sceneOf(logic, given[name]);
const start = (name: keyof typeof given): State => logic.start(read(name));

const choose = (item: string): Move => ({ choose: item });
// The fork's options: the bell with Romy, whom Lulu names; with Toni; with Lulu.
const options: readonly Move[] = ["in-romy", "in-toni", "in-lulu"].map((id) => ({
  suppose: { case: id },
}));

describe.each(engines())("grade 2's lesson of true and false on logic in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn } = scenarios("logic", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  const panel = async () => {
    const laid = await parts(tab());
    return [...laid].filter(([id]) => !id.startsWith("box"));
  };
  const items = async () => [...(await parts(tab())).keys()].filter((id) => /^box-/.test(id));

  test(
    "lays the stages by view, its hints as highlights, the fork's options as cases supposed, and no part moved",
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
            { scene: "cases", moves: [], hidden },
            { scene: "cases", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "logic", version: 0 });

      // Загадка: the hint what Nico says; the learner guesses Emi and Hugo by a tap.
      expect(await hint(["says:nico"], 0, 1)).toEqual(done(0));
      await tapOn("box-emi-hugo");
      expect(await drawn("rect.mark.chosen")).toBe(1);

      // Ключ: steps 1 to 4 are the canvas's marks on the sentences, the cells and the heads; a tap
      // on them plays nothing here.
      await view({ step: 1 });
      expect(await items()).toEqual([]);
      const stood = await panel();
      await tapOn("rule", "says:c3");
      for (const [step, part] of [
        [2, "row:in-c1"],
        [3, "row:in-c2"],
        [4, "row:in-c1"],
      ] as const) {
        await view({ step });
        expect(await hint([part], 2, step)).toEqual(done(2));
        expect(await drawn("rect.mark.highlight")).toBe(1);
      }
      await tapOn("cell:in-c1:c1", "head:in-c3");
      // Step 5: the chests come under the table, and no part moves.
      await view({ step: 5 });
      expect(await items()).toEqual(["box-c1", "box-c2", "box-c3", "box-untold"]);
      expect(await panel()).toEqual(stood);

      // Развилка: the bell with Romy and with Toni leaves two who lie, the rule ringed; with Lulu
      // one, and all fits.
      await view({ step: 6 });
      expect(await items()).toEqual([]);
      for (const [option, truths, rings, bar, said] of [
        [0, 2, 1, "text.bar-said", "Правда: 2, ложь: 2. Правило нарушено."],
        [1, 2, 1, "text.bar-said", "Правда: 2, ложь: 2. Правило нарушено."],
        [2, 3, 0, "text.bar-held", "Правда: 3, ложь: 1. Всё сходится."],
      ] as const) {
        await view({ step: 6, option });
        expect(await drawn("path.tick.supposed"), String(option)).toBe(truths);
        expect(await drawn("path.cross.supposed"), String(option)).toBe(4 - truths);
        expect(await drawn("rect.mark.break"), String(option)).toBe(rings);
        expect(await words(bar), String(option)).toBe(said);
      }

      // Шкатулка: the riddle with the table of Nico's two cases, its options on the second step.
      await view({ step: 7 });
      expect(await items()).toEqual([]);
      const tried = await panel();
      expect(await hint(["row:true-nico"], 7, 7)).toEqual(done(7));
      await view({ step: 8 });
      expect(await items()).toHaveLength(5);
      expect(await panel()).toEqual(tried);
      expect(await hint(["row:false-nico"], 7, 8)).toEqual(done(7));
      await tapOn("box-none", "box-nico");

      const walk = (step: number) => ({ by: "walkthrough", step });
      const forked = options.map((move) => played(logic, read("fork"), start("fork"), move, at(3)));
      expect((await states()).map((m) => m.params)).toEqual([
        ...reports(logic, read("riddle"), start("riddle"), 0, [choose("emi-hugo")]),
        { version: 2, state: start("key"), event: walk(1) },
        { version: 3, state: start("fork"), event: walk(6) },
        ...forked.map((state, option) => ({
          version: 4 + option,
          state,
          event: { ...walk(6), option },
        })),
        { version: 7, state: start("cases"), event: walk(7) },
        ...reports(logic, read("cases"), start("cases"), 7, [choose("none"), choose("nico")]),
      ]);
    },
  );

  test(
    "lays the tasks of Сам with their options, takes the learner's answer and leaves a cell to the pen",
    slow,
    async () => {
      for (const [name, pen, wrong, right] of [
        ["true-and-false-robot-doors", "cell:in-d1:d1", "d1", "d3"],
        ["true-and-false-drum-one-lying", "cell:in-lea:olu", "lea", "ren"],
        ["true-and-false-nobody-lies-ken", "cell:true-ken:fay", "ken", "set-k-r"],
        ["true-and-false-rocket-two-fit", "cell:in-d1:d2", "d1", "untold"],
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
