// Grade 4's lesson on what never changes on the panel of moves, in the engines, as the platform's
// host plays it, in Russian and at a phone's width: the key's cups turned by taps to two and, from
// the step's one move, to four, each wrong number a step has words for reached on the way, the four
// moves then laid for the steps told in words; the fork's two ways laid by its options, each alone,
// and side by side for its second question; the riddle's cups as many as can stand; each hint of its
// data a call of highlight on its step's parts; and the tasks of Сам as tasks' scenes whose things
// the pen has. The states themselves are the kind's in Node, `kinds/moves/alternation-4.test.ts`;
// every message the widget sends is held to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import type { Move } from "../kinds/moves/kind.ts";
import { engines, parts, quiet, widgetFrame } from "./harness.ts";
import { longest, scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("moves", name);
const turn = (up: number, down: number): Move => ({ turn: { up, down } });
const four: readonly Move[] = [turn(0, 2), turn(0, 2), turn(1, 1), turn(2, 0)];
const cups = (n: number) => Array.from({ length: n }, (_, i) => `thing-${i + 1}`);

describe.each(engines())("grade 4's lesson on what never changes on moves in %s", (engine) => {
  const { tab, open, states, view, learnerMoves, undo, hint, drawn, tapOn, words } = scenarios(
    "moves",
    engine,
  );
  const last = async () => (await states()).at(-1)?.params as { version: number; state: unknown };
  const numbers = async () => (await widgetFrame(tab())).locator("text.num").allTextContents();
  // The panel of a phone, 298 CSS px wide.
  const narrowed = async () => {
    await frameWidth(tab(), "298px");
    await quiet(tab());
  };
  const hinted = async (ids: readonly string[], step: number) => {
    const { version } = await last();
    expect(await hint(ids, version, step), ids.join()).toEqual({ outcome: "done", version });
    expect(await drawn("rect.mark.highlight"), ids.join()).toBe(ids.length);
  };

  test("plays the stages by view, taps and the fork's options", longest, async () => {
    await open({
      language: "ru",
      mode: "child",
      segment: {
        scenes: {
          two: scene("moves-turned-two-stand"),
          four: scene("alternation-4-key-four"),
          key: scene("moves-turned-key"),
          fork: scene("moves-turned-fork"),
          box: scene("alternation-4-box-two"),
        },
        steps: [
          { scene: "two", moves: [] },
          { scene: "four", moves: [turn(0, 2)] },
          { scene: "key", moves: four },
          {
            scene: "fork",
            moves: [],
            fork: [
              { option: 0, move: { lay: "tries" } },
              { option: 1, move: { lay: "four" } },
            ],
          },
          { scene: "fork", moves: [{ lay: "tries" }, { lay: "four" }] },
          { scene: "box", moves: [] },
          { scene: "box", moves: [turn(0, 2)] },
        ],
      },
    });
    await narrowed();

    // Ключ, step 1: one cup alone is no move; a move on is four, and undone two.
    expect(await hint(["turn"], 0, 0)).toMatchObject({ outcome: "done" });
    await tapOn("thing-2", "turn");
    expect(await words("p.bar-said")).toBe("За ход переворачивают ровно 2.");
    await tapOn("thing-4", "turn", "thing-1", "thing-3", "turn");
    expect((await last()).state).toEqual({ up: 4 });
    await undo();
    expect((await last()).state).toEqual({ up: 2 });
    expect(await numbers()).toEqual(["0", "2"]);

    // Step 2 goes on from two: two that stand turned back, taken back, then two that do not.
    await view({ step: 1 });
    expect(await numbers()).toEqual(["0", "2"]);
    await hinted(["log.1.up"], 1);
    await tapOn("thing-1", "thing-2", "turn");
    expect((await last()).state).toEqual({ up: 0 });
    await undo();
    await tapOn("thing-3", "thing-5", "turn");
    expect((await last()).state).toEqual({ up: 4 });
    expect(await numbers()).toEqual(["0", "2", "4"]);

    // Steps 3 and 4 are told in words over the four moves.
    await learnerMoves(false);
    await view({ step: 2 });
    expect(await numbers()).toEqual(["0", "2", "4", "4", "2"]);
    await hinted(["log.3", "log.4"], 2);
    await hinted(["log.2"], 3);

    // Развилка: each option its own way alone, then both for the question why.
    await view({ step: 3 });
    await hinted(cups(4), 4);
    await view({ step: 3, option: 0 });
    expect((await last()).state).toEqual({ up: 2, laid: ["tries"] });
    expect(await numbers()).toEqual(["0", "3", "2", "0"]);
    await view({ step: 3, option: 1 });
    expect((await last()).state).toEqual({ up: 4, laid: ["four"] });
    await view({ step: 4 });
    expect(await numbers()).toEqual(["0", "3", "2", "0", "3", "2", "1", "4"]);
    await hinted(["way-four"], 5);

    // Шкатулка: two stand, and the reason is asked over that move.
    await view({ step: 5 });
    await learnerMoves(true);
    await hinted(cups(3), 6);
    await tapOn("thing-1", "thing-3", "turn");
    expect((await last()).state).toEqual({ up: 2 });
    await learnerMoves(false);
    await view({ step: 6 });
    expect(await numbers()).toEqual(["0", "2"]);
    await hinted(["log.1"], 7);
  });

  test("lays the tasks of Сам whole, their things 24 by 24", slow, async () => {
    for (const [name, count, start] of [
      ["four-lamps", 9, "1"],
      ["plates", 10, "3"],
      ["felix-cups", 8, "3"],
      ["seven-cups", 8, "5"],
    ] as const) {
      await open({ language: "ru", mode: "child", scene: scene(`alternation-4-${name}`) });
      await narrowed();
      const at = await parts(tab());
      for (const id of cups(count)) {
        const box = at.get(id);
        expect(
          Math.min(box?.width ?? 0, box?.height ?? 0),
          `${name}: ${id}`,
        ).toBeGreaterThanOrEqual(24);
      }
      expect(at.has(`thing-${count + 1}`), name).toBe(false);
      expect(await numbers(), name).toEqual([start]);
    }
  });
});
