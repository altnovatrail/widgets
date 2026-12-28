// Grade 5's lesson of tellers who count their liars on the panel of logic, in the engines, as the
// platform's host plays it, in Russian and at a phone's width: the riddle of two; the key's five, a
// square by each for the learner's mark, the counts supposed by the step's view with the signs of
// each sentence and the line of what comes of it, no part moved; the fork's four, whose three options
// are counts; and a scene of five over the table of one teller's cases. The lesson as it was built
// supposes no count in its Key, whose squares the learner fills: its four scenes, alike but for their
// tellers' IDs, are laid one after another, no part moved but as the squares come and go, and the four
// tasks of Сам are answered by their options. Every state is held to what the kind's rules give in
// Node, and every message the widget sends to the protocol.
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
  riddle: vectorScene("logic", "true-and-false-5-riddle"),
  key: vectorScene("logic", "true-and-false-5-key"),
  fork: vectorScene("logic", "true-and-false-5-fork"),
  least: vectorScene("logic", "true-and-false-5-at-least"),
};
const read = (name: keyof typeof given): Scene => sceneOf(logic, given[name]);
const start = (name: keyof typeof given): State => logic.start(read(name));

const choose = (item: string): Move => ({ choose: item });
const lying = (count: number): Move => ({ suppose: { case: `lie-${count}` } });
const forks = [3, 4, 2].map(lying);

// The lesson lays its five again for each number supposed, under IDs of their own, so that a mark of
// the canvas on an earlier step's square stands on no later one.
type Laid = { truth: { tellers: readonly { id: string }[] } };
const again = (vector: string, more: string): Record<string, unknown> => {
  const scene = vectorScene("logic", vector) as Laid;
  const tellers = scene.truth.tellers.map((teller) => ({ ...teller, id: `${teller.id}${more}` }));
  return { ...scene, truth: { ...scene.truth, tellers } };
};
const five = {
  all: again("true-and-false-5-count", ""),
  two: again("true-and-false-5-squares", "-2"),
  three: again("true-and-false-5-squares", "-3"),
  rest: again("true-and-false-5-count", "-4"),
};

describe.each(engines())("grade 5's lesson of counted liars on logic in %s", (engine) => {
  const { tab, open, states, view, drawn, words, tapOn } = scenarios("logic", engine, "keys");
  const panel = async () => [...(await parts(tab()))];

  test(
    "lays each count supposed as signs and a line, the squares left to the pen, and no part moved",
    longest,
    async () => {
      await open({
        language: "ru",
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [lying(5)] },
            { scene: "key", moves: [lying(3)] },
            { scene: "fork", moves: [], fork: forks.map((move, option) => ({ option, move })) },
            { scene: "least", moves: [] },
          ],
        },
      });
      await frameWidth(tab(), "298px");
      await quiet(tab());
      await tapOn("box-1");

      await view({ step: 1 });
      const stood = await panel();
      const squares = stood.filter(([id]) => id.startsWith("mark:"));
      expect(squares).toHaveLength(5);
      for (const [id, box] of squares) {
        expect(Math.min(box.width, box.height), id).toBeGreaterThanOrEqual(24);
      }
      for (const [step, ticks, said] of [
        [2, 1, "Лгут: 5? Правда: 1, ложь: 4. Не сходится."],
        [3, 2, "Лгут: 3? Правда: 2, ложь: 3. Всё сходится."],
      ] as const) {
        await view({ step });
        expect(await drawn("path.tick.supposed"), said).toBe(ticks);
        expect(await drawn("path.cross.supposed"), said).toBe(5 - ticks);
        expect(await words("text.bar-said, text.bar-held")).toBe(said);
        expect(await panel(), said).toEqual(stood);
      }
      await tapOn("mark:abi", "box-3");

      for (const [option, ticks] of [3, 4, 2].entries()) {
        await view({ step: 4, option });
        expect(await drawn("path.tick.supposed"), String(option)).toBe(ticks);
      }
      await view({ step: 5 });
      expect([...(await parts(tab())).keys()].filter((id) => id.startsWith("row:"))).toEqual([
        "row:true-abi",
        "row:false-abi",
      ]);
      await tapOn("cell:true-abi:cy", "box-3");

      const walk = (step: number) => ({ by: "walkthrough", step });
      const supposed = (name: "key" | "fork", move: Move) =>
        played(logic, read(name), start(name), move, at(0));
      const three = supposed("key", lying(3));
      expect((await states()).map((m) => m.params)).toEqual([
        ...reports(logic, read("riddle"), start("riddle"), 0, [choose("1")]),
        { version: 2, state: start("key"), event: walk(1) },
        { version: 3, state: supposed("key", lying(5)), event: walk(2) },
        { version: 4, state: three, event: walk(3) },
        ...reports(logic, read("key"), three, 4, [choose("3")]),
        ...forks.map((move, option) => ({
          version: 6 + option,
          state: supposed("fork", move),
          event: { ...walk(4), option },
        })),
        { version: 9, state: start("least"), event: walk(5) },
        ...reports(logic, read("least"), start("least"), 9, [choose("3")]),
      ]);
    },
  );

  test(
    "lays the Key's four scenes one after another, the sentences in their places and the squares empty",
    longest,
    async () => {
      const hidden = ["box"];
      await open({
        language: "ru",
        mode: "child",
        segment: {
          scenes: five,
          steps: [
            { scene: "all", moves: [], hidden },
            { scene: "two", moves: [], hidden },
            { scene: "three", moves: [], hidden },
            { scene: "rest", moves: [] },
          ],
        },
      });
      await frameWidth(tab(), "298px");
      await quiet(tab());
      // The parts of a set, by the teller alone, as the lesson's IDs differ from scene to scene.
      const set = async (of: string) =>
        (await panel())
          .filter(([id]) => id.startsWith(of))
          .map(([id, box]) => [of === "box-" ? id : id.replace(/-\d$/, ""), box]);
      const says = await set("says:");
      expect(says).toHaveLength(5);
      expect(await set("mark:")).toEqual([]);
      expect(await set("box-")).toEqual([]);

      await view({ step: 1 });
      const [rows, squares] = [await set("says:"), await set("mark:")];
      expect(squares).toHaveLength(5);
      await view({ step: 2 });
      expect(await set("says:")).toEqual(rows);
      expect(await set("mark:")).toEqual(squares);
      expect((await panel()).map(([id]) => id)).toContain("mark:cy-3");
      expect(await drawn("path.tick.supposed, path.cross.supposed")).toBe(0);

      await view({ step: 3 });
      expect(await set("says:")).toEqual(says);
      expect((await set("box-")).map(([id]) => id)).toEqual(
        ["1", "2", "3", "4", "5"].map((n) => `box-${n}`),
      );
      await tapOn("box-4", "box-3");
      const scene = sceneOf(logic, five.rest);
      const last = (await states()).slice(-2).map((m) => m.params?.state as State);
      expect(last.map((state) => logic.meets(scene, state))).toEqual([false, true]);
    },
  );

  test(
    "lays the tasks of Сам with their options, and takes the learner's answer",
    slow,
    async () => {
      for (const [name, wrong, right] of [
        ["foxes-and-the-bell", "zob", "bip"],
        ["two-quarrels-and-zak", "untold", "3"],
        ["puppets-opposite-in-other-words", "tia", "tia-yan"],
        ["statues-at-night", "oz-nia", "lin-nia"],
      ] as const) {
        const task = vectorScene("logic", `true-and-false-${name}`);
        await open({ scene: task, mode: "child" });
        await frameWidth(tab(), "298px");
        await quiet(tab());
        const scene = sceneOf(logic, task);
        const options = (await panel()).map(([id]) => id).filter((id) => id.startsWith("box-"));
        expect(options, name).toEqual(scene.box.map((item) => `box-${item}`));
        await tapOn(`box-${wrong}`, `box-${right}`);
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
