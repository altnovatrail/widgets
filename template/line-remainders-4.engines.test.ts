// Grade 4's lesson of remainders on line, in the engines, as the platform's host plays it: its
// stages laid by view — the riddle's boats, the key's two lists that a learner lays number by number
// with the options hidden and then with them, the fork's options a number held against both lists
// —, no card moving as a list goes on or between the steps. Every message the widget sends is held
// to the protocol. A file apart from the other scenarios of line, so that Vitest's workers play it
// beside them.
import { describe, expect, test } from "vitest";
import { line } from "../kinds/line/index.ts";
import type { Move, Scene } from "../kinds/line/kind.ts";
import { engines, type Placed, parts, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(line, given);
const vector = (name: string) => vectorScene("line", `remainders-4-${name}`);
const scenes = {
  riddle: vector("riddle"),
  key: vector("key"),
  fork: vector("fork"),
  fork_next: vector("fork-next"),
};
const hidden = ["box"];
const tried = [15, 18, 54];
const suppose = (number: number): Move => ({ suppose: { number } });

describe.each(engines())("grade 4's lesson of remainders on line in %s", (engine) => {
  const { tab, open, states, view, drawn, tapOn, learnerMoves } = scenarios("line", engine);
  const cards = Array.from({ length: 10 }, (_, i) => String(i + 1));
  const boxesOf = (laid: ReadonlyMap<string, Placed>, ids: readonly string[] = cards) =>
    ids.map((id) => {
      const part = laid.get(id);
      if (part === undefined) throw new Error(`no part ${id}`);
      return part;
    });

  test("lays the two lists by touch, every card where the next step has it", slow, async () => {
    const ready = await open({
      mode: "child",
      segment: {
        scenes,
        steps: [
          { scene: "riddle", moves: [] },
          { scene: "key", moves: [], hidden },
          { scene: "key", moves: [{ next: 1 }, { next: 1 }, { next: 2 }, { next: 2 }] },
          {
            scene: "fork",
            moves: [],
            fork: tried.map((number, option) => ({ option, move: suppose(number) })),
          },
          { scene: "fork_next", moves: [] },
        ],
      },
    });
    expect(ready.result).toMatchObject({ kind: "line", version: 0 });

    // The riddle: the guess is a tap on a number.
    await tapOn("box-n24");

    // The key: a tap past a list's last number lays the next, on the tile or behind it.
    await view({ step: 1 });
    const first = await parts(tab());
    expect(first.has("box-n13")).toBe(false);
    for (const { width, height } of boxesOf(first)) {
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    }
    expect(await drawn("g.thing")).toBe(2);
    await tapOn("2");
    await tapOn("10");
    expect(await drawn("g.thing")).toBe(4);
    expect(boxesOf(await parts(tab()))).toEqual(boxesOf(first));

    // Both lists as far as 13, and the options under the same cards.
    await learnerMoves(false);
    await view({ step: 2 });
    const second = await parts(tab());
    expect(boxesOf(second)).toEqual(boxesOf(first));
    boxesOf(second, ["box-n8", "box-n13", "box-n30", "box-n43", "list-1", "list-2"]);

    // The fork: its cards stay from option to option, and in the step that asks. 15 falls between two numbers of each list, 18 and 54 stand in both.
    for (const [option, [out, ringed]] of (
      [
        [2, 0],
        [0, 2],
        [0, 2],
      ] as const
    ).entries()) {
      await view({ step: 3, option });
      expect(await drawn("circle.break"), String(option)).toBe(out);
      expect(await drawn("circle.supposed-ring"), String(option)).toBe(ringed);
    }

    const supposed = await parts(tab());
    await view({ step: 4 });
    expect(await drawn("circle.supposed-ring")).toBe(0);
    expect(boxesOf(await parts(tab()))).toEqual(boxesOf(supposed));

    const key = read(scenes.key);
    const told = (await states()).map((m) => m.params as { state: unknown; event: unknown });
    expect(told).toContainEqual(
      expect.objectContaining({
        state: played(line, key, line.start(key), { next: 1 }, at(0)),
        event: { by: "learner", move: { next: 1 } },
      }),
    );
  });
});
