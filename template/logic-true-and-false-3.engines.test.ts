// Grade 3's lesson of true and false on the panel of logic, in the engines, as the platform's host
// plays it, in Russian: its stages laid by view — the riddle's options to choose, the key's one
// scene for its four steps, a square for each child's tick, the options hidden until the last, the
// fork's two cases supposed with their signs, their ring and the bar's line and its option in words
// that lays nothing, the child on the same scene, the riddle again with its table for Шкатулка —,
// each hint of its data a call of highlight on its step's part, no part moved as the options come;
// and the four tasks of Сам as tasks' scenes, a cell or a teller left to the pen. Every state is
// held to what the kind's rules give in Node, and every message the widget sends to the protocol.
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
  riddle: vectorScene("logic", "true-and-false-3-riddle"),
  key: vectorScene("logic", "true-and-false-3-key"),
  fork: vectorScene("logic", "true-and-false-3-fork"),
  cases: vectorScene("logic", "true-and-false-3-cases"),
};
const read = (name: keyof typeof given): Scene => sceneOf(logic, given[name]);
const start = (name: keyof typeof given): State => logic.start(read(name));

const choose = (item: string): Move => ({ choose: item });
// The fork's options that play: the crown with Hugo, whom Lulu names; with Enzo.
const options: readonly Move[] = ["in-hugo", "in-enzo"].map((id) => ({ suppose: { case: id } }));

describe.each(engines())("grade 3's lesson of true and false on logic in %s", (engine) => {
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
            ...[1, 2, 3].map(() => ({ scene: "key", moves: [], hidden })),
            { scene: "key", moves: [] },
            {
              scene: "fork",
              moves: [],
              hidden,
              fork: options.map((move, option) => ({ option, move })),
            },
            { scene: "fork", moves: [] },
            { scene: "cases", moves: [], hidden },
            { scene: "cases", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "logic", version: 0 });

      // Загадка: the hint what Nico says; the learner guesses Nico and Yumi by a tap.
      expect(await hint(["says:nico"], 0, 1)).toEqual(done(0));
      await tapOn("box-nico-yumi");
      expect(await drawn("rect.mark.chosen")).toBe(1);

      // Ключ: steps 1 and 3 are the canvas's marks on the sentences and the squares, step 2 words;
      // a tap on them plays nothing here.
      await view({ step: 1 });
      expect(await items()).toEqual([]);
      expect(await drawn("rect.mark-square")).toBe(4);
      const stood = await panel();
      const boxes = new Map<string, Box>(stood);
      for (const id of ["otto", "ines", "rudi", "mimi"]) {
        const { width, height } = boxes.get(`mark:${id}`) as Box;
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
      await tapOn("says:rudi", "says:mimi");
      for (const step of [2, 3]) {
        await view({ step });
        expect(await hint(["rule"], 2, step)).toEqual(done(2));
        expect(await drawn("rect.mark.highlight")).toBe(1);
      }
      await tapOn("mark:otto", "teller:ines");
      // Step 4: the children come under the panel, and no part moves.
      await view({ step: 4 });
      expect(await items()).toEqual(["box-otto", "box-ines", "box-rudi", "box-mimi", "box-untold"]);
      expect(await panel()).toEqual(stood);
      expect(await hint(["says:ines"], 2, 4)).toEqual(done(2));

      // Развилка: the crown with Hugo and with Enzo leaves two who tell the truth, the rule ringed.
      await view({ step: 5 });
      expect(await items()).toEqual([]);
      const forkStood = await panel();
      expect(await hint(["rule"], 3, 5)).toEqual(done(3));
      for (const option of [0, 1]) {
        await view({ step: 5, option });
        expect(await drawn("path.tick.supposed"), String(option)).toBe(2);
        expect(await drawn("path.cross.supposed"), String(option)).toBe(2);
        expect(await drawn("rect.mark.break"), String(option)).toBe(1);
        expect(await words("text.bar-said"), String(option)).toBe(
          "Правда: 2, ложь: 2. Правило нарушено.",
        );
      }
      // The child, on the same scene clear again: Lulu, the trap, then Romy.
      await view({ step: 6 });
      expect(await drawn("path.tick.supposed")).toBe(0);
      expect(await items()).toHaveLength(5);
      expect(await panel()).toEqual(forkStood);
      expect(await hint(["says:romy"], 6, 6)).toEqual(done(6));
      await tapOn("box-lulu", "box-romy");

      // Шкатулка: the riddle with the table of Nico's two cases, its options on the second step.
      await view({ step: 7 });
      expect(await items()).toEqual([]);
      const tried = await panel();
      expect(await hint(["row:true-nico"], 9, 7)).toEqual(done(9));
      await view({ step: 8 });
      expect(await items()).toHaveLength(4);
      expect(await panel()).toEqual(tried);
      await tapOn("box-all", "box-emi-toni");

      const walk = (step: number) => ({ by: "walkthrough", step });
      const forked = options.map((move) => played(logic, read("fork"), start("fork"), move, at(3)));
      expect((await states()).map((m) => m.params)).toEqual([
        ...reports(logic, read("riddle"), start("riddle"), 0, [choose("nico-yumi")]),
        { version: 2, state: start("key"), event: walk(1) },
        { version: 3, state: start("fork"), event: walk(5) },
        ...forked.map((state, option) => ({
          version: 4 + option,
          state,
          event: { ...walk(5), option },
        })),
        { version: 6, state: start("fork"), event: walk(6) },
        ...reports(logic, read("fork"), start("fork"), 6, [choose("lulu"), choose("romy")]),
        { version: 9, state: start("cases"), event: walk(7) },
        ...reports(logic, read("cases"), start("cases"), 9, [choose("all"), choose("emi-toni")]),
      ]);
    },
  );

  test(
    "lays the tasks of Сам with their options, takes the learner's answer and leaves a cell or a teller to the pen",
    slow,
    async () => {
      for (const [name, pen, wrong, right] of [
        ["umbrella-two-signs-agree", "teller:d2", "d2", "d4"],
        ["bell-in-a-row-of-boxes", "says:b1", "b3", "b2"],
        ["zak-says-all-three-lie", "cell:true-zak:mei", "zak", "set-m-k"],
        ["four-robots-and-one-count", "cell:true-bop:tup", "set-m-t", "set-b-f"],
      ] as const) {
        const given = vectorScene("logic", `true-and-false-${name}`);
        await open({ scene: given, mode: "child" });
        const scene = sceneOf(logic, given);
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
