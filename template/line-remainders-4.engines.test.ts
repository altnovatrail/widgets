// Grade 4's lesson of remainders on line, in the engines, as the platform's host plays it: its
// stages laid by view — the riddle's boats, the key's two lists with a card each, laid number by
// number by the learner, full to ring a number in, and with the options under them, the fork's
// options a number held against both lists, and the last stage's boats again —, no card moving as a
// list goes on or between the steps, and every card and option a finger wide. Every message the
// widget sends is held to the protocol. A file apart from the other scenarios of line, so that
// Vitest's workers play it beside them.
import { describe, expect, test } from "vitest";
import { line } from "../kinds/line/index.ts";
import type { Move, Scene } from "../kinds/line/kind.ts";
import { engines, type Placed, parts, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(line, given);
const vector = (name: string) => vectorScene("line", `remainders-4-${name}`);
const scenes = {
  riddle: vector("riddle"),
  key_pick: vector("key-pick"),
  key_lists: vector("key-lists"),
  key_ring: vector("key-ring"),
  key: vector("key"),
  fork: vector("fork"),
  fork_next: vector("fork-next"),
  box_lists: vector("box-lists"),
  box: vector("box"),
};
const tried = [15, 54];
const suppose = (number: number): Move => ({ suppose: { number } });

describe.each(engines())("grade 4's lesson of remainders on line in %s", (engine) => {
  const { tab, open, states, view, drawn, tapOn, learnerMoves } = scenarios("line", engine);
  const row = (places: number) => Array.from({ length: places }, (_, i) => String(i + 1));
  const boxesOf = (laid: ReadonlyMap<string, Placed>, ids: readonly string[]) =>
    ids.map((id) => {
      const part = laid.get(id);
      if (part === undefined) throw new Error(`no part ${id}`);
      return part;
    });
  /** The parts of a step: its cards and its options, no other, each a finger's target. */
  const stepOf = async (places: number, options: readonly string[] = []) => {
    const laid = await parts(tab());
    expect([...laid.keys()].filter((id) => id.startsWith("box-"))).toEqual(options);
    for (const { width, height } of boxesOf(laid, [...row(places), ...options])) {
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    }
    boxesOf(laid, ["list-1", "list-2"]);
    return boxesOf(laid, row(places));
  };

  test(
    "plays its stages, the learner laying the lists by touch, every card where the next step has it",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key_pick", moves: [] },
            { scene: "key_lists", moves: [] },
            { scene: "key_ring", moves: [] },
            { scene: "key", moves: [] },
            {
              scene: "fork",
              moves: [],
              fork: tried.map((number, option) => ({ option, move: suppose(number) })),
            },
            { scene: "fork_next", moves: [] },
            { scene: "box_lists", moves: [] },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "line", version: 0 });

      // The riddle: the guess is a tap on a number, two cards given in each list.
      const boats = ["box-n14", "box-n24", "box-n48"];
      const riddle = await stepOf(10, boats);
      await tapOn("box-n24");

      // The key: a card in each list, the next number picked beside the panel.
      await learnerMoves(false);
      await view({ step: 1 });
      const first = await stepOf(8);
      expect(await drawn("g.thing")).toBe(2);

      // Its lists laid: a tap past a list's last number lays the next, on the tile or behind it, and
      // one on a full list nothing more.
      await learnerMoves(true);
      await view({ step: 2 });
      expect(await stepOf(8)).toEqual(first);
      await tapOn("2");
      await tapOn("8");
      expect(await drawn("g.thing")).toBe(4);
      for (const place of ["3", "4", "7", "8"]) await tapOn(place);
      await tapOn("4");
      expect(await drawn("g.thing")).toBe(8);
      expect(await stepOf(8)).toEqual(first);
      const full = (await states()).at(-1)?.params as { state: unknown };
      expect(full.state).toEqual({ posts: [], lengths: [4, 4] });

      // The full lists to ring a number in, then with the options under the same cards.
      await learnerMoves(false);
      await view({ step: 3 });
      expect(await stepOf(8)).toEqual(first);
      expect(await drawn("g.thing")).toBe(8);
      await view({ step: 4 });
      expect(await stepOf(8, ["box-n8", "box-n13", "box-n30", "box-n43"])).toEqual(first);

      // The fork: its cards stay from option to option, and in the step that asks. 15 falls between
      // two numbers of each list, 54 stands in both.
      await view({ step: 5 });
      const bare = await stepOf(10);
      for (const [option, [out, ringed]] of (
        [
          [2, 0],
          [0, 2],
        ] as const
      ).entries()) {
        await view({ step: 5, option });
        expect(await drawn("circle.break"), String(option)).toBe(out);
        expect(await drawn("circle.supposed-ring"), String(option)).toBe(ringed);
        expect(await stepOf(10)).toEqual(bare);
      }
      await view({ step: 6 });
      expect(await drawn("circle.supposed-ring")).toBe(0);
      expect(await stepOf(10, ["box-n9", "box-n15", "box-n18", "box-n54"])).toEqual(bare);

      // The last stage: the riddle's lists laid to their ends, then its options under them.
      await learnerMoves(true);
      await view({ step: 7 });
      expect(await stepOf(10)).toEqual(riddle);
      for (const place of ["3", "4", "5", "10", "10", "10"]) await tapOn(place);
      const laid = (await states()).at(-1)?.params as { state: unknown; event: unknown };
      expect(laid).toMatchObject({
        state: { posts: [], lengths: [5, 5] },
        event: { by: "learner", move: { next: 2 } },
      });
      await learnerMoves(false);
      await view({ step: 8 });
      expect(await stepOf(10, boats)).toEqual(riddle);

      const key = read(scenes.key_lists);
      const told = (await states()).map((m) => m.params as { state: unknown; event: unknown });
      expect(told).toContainEqual(
        expect.objectContaining({
          state: played(line, key, line.start(key), { next: 1 }, at(0)),
          event: { by: "learner", move: { next: 1 } },
        }),
      );
    },
  );
});
