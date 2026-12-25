// Grade 4's lesson of true and false on the panel of logic, in the engines, as the platform's host
// plays it, in Russian and at a phone's width: its stages laid by view — the riddle's names to
// choose, the key's one scene for its five steps, a tap on a cell or a head left to the canvas, the
// names to choose hidden until the last, the fork's two cases supposed with their signs, the pair
// alike ringed and named in the bar and its option in words that lays nothing, the child on the same
// scene clear again, the riddle with its table for Шкатулка —, each hint of its data a call of
// highlight on its step's part, no part moved as the options come; and the four tasks of Сам as
// tasks' scenes, their options in order, a cell or a sentence left to the pen. Every state is held to
// what the kind's rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { logic } from "../kinds/logic/index.ts";
import type { Move, Scene, State } from "../kinds/logic/kind.ts";
import { engines, parts, played, quiet } from "./harness.ts";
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
  riddle: vectorScene("logic", "true-and-false-4-riddle"),
  key: vectorScene("logic", "true-and-false-4-key"),
  fork: vectorScene("logic", "true-and-false-4-fork"),
  cases: vectorScene("logic", "true-and-false-4-cases"),
};
const read = (name: keyof typeof given): Scene => sceneOf(logic, given[name]);
const start = (name: keyof typeof given): State => logic.start(read(name));

const choose = (item: string): Move => ({ choose: item });
// The fork's options that play, the first and the third: Lena believed twice, Finn believed once.
const options: readonly { option: number; move: Move }[] = [
  { option: 0, move: { suppose: { case: "in-tess" } } },
  { option: 2, move: { suppose: { case: "in-finn" } } },
];

describe.each(engines())("grade 4's lesson of true and false on logic in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn } = scenarios("logic", engine, "keys");
  const panel = async () => [...(await parts(tab()))].filter(([id]) => !id.startsWith("box"));
  const items = async () => [...(await parts(tab())).keys()].filter((id) => /^box-/.test(id));
  // The panel of a phone, 298 CSS px wide.
  const narrowed = async () => {
    await frameWidth(tab(), "298px");
    await quiet(tab());
  };
  const hinted = async (part: string, version: number, step: number) => {
    expect(await hint([part], version, step), part).toEqual({ outcome: "done", version });
    expect(await drawn("rect.mark.highlight"), part).toBe(1);
  };

  test(
    "lays the stages by view, its hints as highlights, the fork's options as cases supposed, and no part moved",
    longest,
    async () => {
      const hidden = ["box"];
      await open({
        language: "ru",
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            ...[1, 2, 3, 4].map(() => ({ scene: "key", moves: [], hidden })),
            { scene: "key", moves: [] },
            { scene: "fork", moves: [], hidden, fork: options },
            { scene: "fork", moves: [] },
            { scene: "cases", moves: [], hidden },
          ],
        },
      });
      await narrowed();

      // Загадка: the hint what Nora says; the learner guesses Tim, of whom nobody speaks.
      await hinted("says:nora", 0, 1);
      await tapOn("box-tim");
      expect(await drawn("rect.mark.chosen")).toBe(1);

      // Ключ: steps 1 to 4 are the canvas's marks on cells and heads, which play nothing here.
      await view({ step: 1 });
      expect(await items()).toEqual([]);
      const stood = await panel();
      const targets = stood.filter(([id]) => /^(cell|head):/.test(id));
      expect(targets).toHaveLength(3 * 6 + 3);
      for (const [id, box] of targets) {
        expect(Math.min(box.width, box.height), id).toBeGreaterThanOrEqual(24);
      }
      await tapOn("cell:in-eli:nora:1", "cell:in-eli:eli:2");
      for (const [step, part] of [
        [2, "row:in-tim"],
        [3, "rule"],
        [4, "row:in-nora"],
      ] as const) {
        await view({ step });
        await hinted(part, 2, step);
      }
      await tapOn("head:in-tim", "cell:in-nora:tim:2");
      // Step 5: the names come under the table, and no part moves.
      await view({ step: 5 });
      expect(await items()).toEqual(["box-nora", "box-eli", "box-tim", "box-untold"]);
      expect(await panel()).toEqual(stood);
      await hinted("rule", 2, 5);

      // Развилка: with Tess both of Lena's are true, with Finn both of his own.
      await view({ step: 6 });
      expect(await items()).toEqual([]);
      const forkStood = await panel();
      await hinted("says:lena", 3, 6);
      for (const [option, said] of [
        [0, "Lena: обе фразы верны."],
        [2, "Finn: обе фразы верны."],
      ] as const) {
        await view({ step: 6, option });
        expect(await drawn("path.tick.supposed"), said).toBe(3);
        expect(await drawn("path.cross.supposed"), said).toBe(3);
        expect(await drawn("rect.mark.break"), said).toBe(1);
        expect(await words("text.bar-said")).toBe(said);
        expect(await panel(), said).toEqual(forkStood);
      }
      // The child, on the same scene clear again: Finn, the trap, then Lena.
      await view({ step: 7 });
      expect(await drawn("path.tick.supposed")).toBe(0);
      expect(await drawn("rect.mark.break")).toBe(0);
      expect(await items()).toEqual(["box-lena", "box-finn", "box-tess", "box-untold"]);
      expect(await panel()).toEqual(forkStood);
      await hinted("says:finn", 6, 7);
      await tapOn("box-finn", "box-lena");

      // Шкатулка: the riddle with the table of its three cases, a row of it the answer.
      await view({ step: 8 });
      expect(await items()).toEqual([]);
      const rows = (await panel()).filter(([id]) => id.startsWith("row:"));
      expect(rows.map(([id]) => id)).toEqual(["row:in-nora", "row:in-eli", "row:in-tim"]);
      await hinted("row:in-nora", 9, 8);
      await tapOn("cell:in-tim:nora:2");

      const walk = (step: number) => ({ by: "walkthrough", step });
      const forked = options.map(({ move }) =>
        played(logic, read("fork"), start("fork"), move, at(3)),
      );
      expect((await states()).map((m) => m.params)).toEqual([
        ...reports(logic, read("riddle"), start("riddle"), 0, [choose("tim")]),
        { version: 2, state: start("key"), event: walk(1) },
        { version: 3, state: start("fork"), event: walk(6) },
        ...forked.map((state, i) => ({
          version: 4 + i,
          state,
          event: { ...walk(6), option: options[i]?.option },
        })),
        { version: 6, state: start("fork"), event: walk(7) },
        ...reports(logic, read("fork"), start("fork"), 6, [choose("finn"), choose("lena")]),
        { version: 9, state: start("cases"), event: walk(8) },
      ]);
    },
  );

  test(
    "lays the tasks of Сам with their options, takes the learner's answer and leaves a cell or a sentence to the pen",
    slow,
    async () => {
      for (const [name, pen, box, right] of [
        ["guitar-doors-one-with-or", "says:d1", ["d1", "d2", "d3", "d4", "untold"], "d4"],
        [
          "parrots-and-the-spoon",
          "cell:in-bop:tup:2",
          ["mip", "tup", "bop", "fip", "untold"],
          "tup",
        ],
        [
          "raj-trusts-two-friends",
          "cell:true-raj:cem",
          ["cem", "eda", "raj-cem", "raj-tia-cem", "tia-eda"],
          "tia-eda",
        ],
        [
          "uma-speaks-about-herself",
          "cell:false-uma:uma",
          ["uma", "kai", "ada-teo", "uma-ada-teo", "uma-kai"],
          "uma-kai",
        ],
      ] as const) {
        const given = vectorScene("logic", `true-and-false-${name}`);
        await open({ scene: given, mode: "child" });
        await narrowed();
        expect(await items(), name).toEqual(box.map((item) => `box-${item}`));
        const scene = sceneOf(logic, given);
        const wrong = box[2];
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
