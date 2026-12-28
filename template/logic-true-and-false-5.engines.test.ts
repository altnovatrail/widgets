// Grade 5's lesson of tellers who count their liars on the panel of logic, in the engines, as the
// platform's host plays it, in Russian and at a phone's width: the riddle of two; the key's five, a
// square by each for the learner's mark, the counts supposed by the step's view with the signs of
// each sentence and the line of what comes of it, no part moved; the fork's four, whose three options
// are counts; and a scene of five over the table of one teller's cases. Every state is held to what
// the kind's rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { logic } from "../kinds/logic/index.ts";
import type { Move, Scene, State } from "../kinds/logic/kind.ts";
import { engines, parts, played, quiet } from "./harness.ts";
import { at, longest, reports, scenarios, sceneOf, vectorScene } from "./scenarios.engines.ts";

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
});
