// Grade 4's lesson of three lists at once on the panel of logic, in the engines, as the platform's
// host plays it, in Russian and at a phone's width: its stages laid by view — the riddle's names to
// choose, the key's three tables for its five steps, the names to choose hidden until the last, the
// fork's three suppositions, the wrong ones ringed two tables away and one away with the bar's line,
// the question on the same tables, the riddle again for Шкатулка —, each hint of its data a call of
// highlight on its step's part, no part of a table moved as the options come; and the four tasks of
// Сам as tasks' scenes, their options in order, a cell of any table left to the pen. Every state is
// held to what the kind's rules give in Node, and every message the widget sends to the protocol.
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
  riddle: vectorScene("logic", "ordering-4-riddle"),
  key: vectorScene("logic", "ordering-4-key"),
  fork: vectorScene("logic", "ordering-4-fork"),
  answer: vectorScene("logic", "ordering-4-fork-answer"),
};
const read = (name: keyof typeof given): Scene => sceneOf(logic, given[name]);
const start = (name: keyof typeof given): State => logic.start(read(name));

const choose = (item: string): Move => ({ choose: item });
// The fork's options: the mouse can be Eva's; it is Leo's; it is Sam's.
const options: readonly Move[] = ["eva", "leo", "sam"].map((name) => ({
  suppose: { pairs: { [name]: "mouse" } },
}));

describe.each(engines())("grade 4's lesson of three lists on logic in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn } = scenarios("logic", engine, "keys");
  const tables = async () => [...(await parts(tab()))].filter(([id]) => !id.startsWith("box"));
  const items = async () => [...(await parts(tab())).keys()].filter((id) => /^box-/.test(id));
  // The panel of a phone, 298 CSS px wide.
  const narrowed = async () => {
    await frameWidth(tab(), "298px");
    await quiet(tab());
  };
  // A row of a phone's two bands is ringed in each, any other part once.
  const hinted = async (part: string, version: number, step: number) => {
    expect(await hint([part], version, step), part).toEqual({ outcome: "done", version });
    expect(await drawn("rect.mark.highlight"), part).toBe(part.startsWith("row:") ? 2 : 1);
  };

  test(
    "lays the stages by view, its hints as highlights, the fork's options as suppositions, and no part of the tables moved",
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
      await narrowed();

      // Загадка: the hint the kite's column; the learner guesses Tom by a tap.
      await hinted("col:kite", 0, 1);
      await tapOn("box-tom");
      expect(await drawn("rect.mark.chosen")).toBe(1);

      // Ключ: steps 1 to 4 are the canvas's marks on heads and cells, which play nothing here; a
      // head a finger taps in step 1 is a target of its own.
      await view({ step: 1 });
      expect(await items()).toEqual([]);
      const stood = await tables();
      const targets = stood.filter(([id]) => /^(cell|head):/.test(id));
      expect(targets).toHaveLength(27 + 12);
      for (const [id, box] of targets) {
        expect(Math.min(box.width, box.height), id).toBeGreaterThanOrEqual(24);
      }
      await tapOn("head:red");
      for (const [step, part] of [
        [2, "row:ida"],
        [3, "col:third"],
        [4, "row:ida"],
      ] as const) {
        await view({ step });
        await hinted(part, 2, step);
      }
      await tapOn("cell:jo:third", "cell:kai:owl");
      // Step 5: the names come under the tables, and no part of them moves.
      await view({ step: 5 });
      expect(await items()).toEqual(["box-ida", "box-jo", "box-kai"]);
      expect(await tables()).toEqual(stood);
      await hinted("col:first", 2, 5);

      // Развилка: Eva's mouse rings her two places, Sam's his purple ball, and Leo's lays the four
      // pairs that follow.
      await view({ step: 6 });
      expect(await items()).toEqual([]);
      await hinted("row:eva", 3, 6);
      for (const [option, derived, rings, said] of [
        [0, null, 2, "Eva: ничего не осталось."],
        [1, 4, 0, null],
        [2, null, 1, "Sam: ничего не осталось."],
      ] as const) {
        await view({ step: 6, option });
        expect(await drawn("rect.mark.break"), String(option)).toBe(rings);
        if (derived !== null) expect(await drawn("path.tick.derived")).toBe(derived);
        expect(await drawn("text.bar-said"), String(option)).toBe(said === null ? 0 : 1);
        if (said !== null) expect(await words("text.bar-said")).toBe(said);
      }
      // The question itself, on the tables clear again: the traps, then the orange ball.
      await view({ step: 7 });
      expect(await drawn("path.tick.supposed")).toBe(0);
      expect(await items()).toEqual(["box-green", "box-orange", "box-purple", "box-untold"]);
      await hinted("row:eva", 7, 7);
      await tapOn("box-untold", "box-orange");

      // Шкатулка: the riddle again, its names hidden until the three columns are told.
      await view({ step: 8 });
      expect(await items()).toEqual([]);
      await hinted("row:pia", 10, 8);
      await view({ step: 9 });
      expect(await items()).toEqual(["box-pia", "box-nils", "box-tom"]);
      await hinted("col:kite", 10, 9);

      const walk = (step: number) => ({ by: "walkthrough", step });
      const forked = options.map((move) => played(logic, read("fork"), start("fork"), move, at(3)));
      expect((await states()).map((m) => m.params)).toEqual([
        ...reports(logic, read("riddle"), start("riddle"), 0, [choose("tom")]),
        { version: 2, state: start("key"), event: walk(1) },
        { version: 3, state: start("fork"), event: walk(6) },
        ...forked.map((state, option) => ({
          version: 4 + option,
          state,
          event: { ...walk(6), option },
        })),
        { version: 7, state: start("answer"), event: walk(7) },
        ...reports(logic, read("answer"), start("answer"), 7, [choose("untold"), choose("orange")]),
        { version: 10, state: start("riddle"), event: walk(8) },
      ]);
    },
  );

  test(
    "lays the tasks of Сам with their options, takes the learner's answer and leaves a cell of any table to the pen",
    slow,
    async () => {
      for (const [name, pens, box, right] of [
        [
          "toy-wheels-race-gate",
          ["cell:joel:scooter", "cell:remy:first"],
          ["scooter", "none", "tractor", "untold", "bicycle"],
          "tractor",
        ],
        [
          "toy-boats-ivo-sail",
          ["cell:ivo:white", "cell:mina:owl", "cell:hana:second"],
          ["owl", "untold", "whale", "fox", "none"],
          "fox",
        ],
        [
          "football-shoes-drinks",
          ["cell:lucia:football", "cell:yan:milk", "cell:arjun:blue"],
          ["yan", "none", "arjun", "untold", "lucia"],
          "lucia",
        ],
        [
          "trip-home-magnet-open",
          ["cell:rio:train", "cell:kwame:shell", "cell:freya:green"],
          ["kwame", "freya", "none", "untold", "rio"],
          "untold",
        ],
      ] as const) {
        const given = vectorScene("logic", `ordering-${name}`);
        await open({ scene: given, mode: "child" });
        await narrowed();
        expect(await items(), name).toEqual(box.map((item) => `box-${item}`));
        const scene = sceneOf(logic, given);
        const wrong = box[0];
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
