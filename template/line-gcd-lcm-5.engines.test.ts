// Grade 5's lesson of what two numbers share on line, in the engines, as the platform's host plays
// it: its stages laid by view — the riddle's ribbons, the key's planks with a card each, their
// divisors laid by the learner from the largest, full to ring a number in, then with the options of
// two questions under them, the fork's lighthouses with a number held against both lists, and the
// ribbons again —, no card moving from step to step, and every card and option a finger wide; and the
// four tasks solved alone as they open. A file apart from the other scenarios of line, so that
// Vitest's workers play it beside them.
import { describe, expect, test } from "vitest";
import type { Move } from "../kinds/line/kind.ts";
import { engines, type Placed, parts } from "./harness.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const scenesOf = (...names: readonly string[]) =>
  Object.fromEntries(
    names.map((name) => [name.replaceAll("-", "_"), vectorScene("line", `gcd-lcm-5-${name}`)]),
  );
const tried = [240, 4];
const suppose = (number: number): Move => ({ suppose: { number } });

describe.each(engines())("grade 5's lesson of what two numbers share in %s", (engine) => {
  const { tab, open, states, view, drawn, tapOn, learnerMoves } = scenarios("line", engine);
  /** The boxes of a step's cards, its options as named, each a finger's target. */
  const stepOf = async (places: number, options: readonly string[] = []): Promise<Placed[]> => {
    const laid = await parts(tab());
    expect([...laid.keys()].filter((id) => id.startsWith("box-"))).toEqual(options);
    const ids = Array.from({ length: places }, (_, i) => String(i + 1));
    return [...ids, ...options]
      .map((id) => {
        const part = laid.get(id);
        if (part === undefined) throw new Error(`no part ${id}`);
        expect(Math.min(part.width, part.height), id).toBeGreaterThanOrEqual(24);
        return part;
      })
      .slice(0, places);
  };
  const lastState = async (): Promise<unknown> =>
    ((await states()).at(-1)?.params as { state?: unknown } | undefined)?.state;

  test(
    "plays its stages, the learner laying both lists, every card where the next step has it",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: scenesOf(
            ...["riddle", "key-first", "key-lists", "key-ring", "key-plank", "key"],
            ...["fork", "fork-next", "box-lists", "box"],
          ),
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key_first", moves: [] },
            { scene: "key_lists", moves: [] },
            { scene: "key_ring", moves: [] },
            { scene: "key_plank", moves: [] },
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

      // The riddle: a guess is a tap on a number, one card given in each list.
      const guesses = ["box-n2", "box-n4", "box-n24"];
      await stepOf(8, guesses);
      await tapOn("box-n24");
      expect(await lastState()).toMatchObject({ chosen: "n24" });

      // The key: a card in each list, then the lists laid as far as each has room, and no farther.
      await learnerMoves(false);
      await view({ step: 1 });
      const first = await stepOf(8);
      expect(await drawn("g.thing")).toBe(2);
      await learnerMoves(true);
      await view({ step: 2 });
      expect(await stepOf(8)).toEqual(first);
      // A tap past a list's last number lays the next, on the tile or behind it.
      for (const place of ["2", "8", "3", "4", "7", "8"]) await tapOn(place);
      await tapOn("4");
      expect(await drawn("g.thing")).toBe(8);
      expect(await lastState()).toEqual({ posts: [], lengths: [4, 4] });
      expect(await stepOf(8)).toEqual(first);

      // Full to ring 24 in, then with the options of each question under the same cards.
      await learnerMoves(false);
      await view({ step: 3 });
      expect(await stepOf(8)).toEqual(first);
      await view({ step: 4 });
      expect(await stepOf(8, ["box-p3", "box-p4", "box-p48"])).toEqual(first);
      await view({ step: 5 });
      expect(await stepOf(8, ["box-n2", "box-n3", "box-n5", "box-n24"])).toEqual(first);

      // The fork: 240 stands in both lists, 4 before the first of both.
      await view({ step: 6 });
      const bare = await stepOf(12);
      for (const [option, [out, ringed]] of (
        [
          [0, 2],
          [2, 0],
        ] as const
      ).entries()) {
        await view({ step: 6, option });
        expect(await drawn("circle.break"), String(option)).toBe(out);
        expect(await drawn("circle.supposed-ring"), String(option)).toBe(ringed);
        expect(await stepOf(12)).toEqual(bare);
      }
      await view({ step: 7 });
      expect(await stepOf(12, ["box-n4", "box-n40", "box-n60", "box-n240"])).toEqual(bare);

      // The last stage: the ribbons' lists laid to their ends, then the riddle's options.
      await learnerMoves(true);
      await view({ step: 8 });
      const ribbons = await stepOf(8);
      for (const place of ["6", "7", "8", "2", "3", "4"]) await tapOn(place);
      expect(await lastState()).toEqual({ posts: [], lengths: [4, 4] });
      await learnerMoves(false);
      await view({ step: 9 });
      expect(await stepOf(8, guesses)).toEqual(ribbons);
    },
  );

  test("opens the four tasks solved alone, a card in each list", slow, async () => {
    const tasks = ["two-box-towers", "discs-and-ribbons", "vegetable-beds", "wall-of-posters"];
    const ready = await open({
      mode: "child",
      segment: {
        scenes: scenesOf(...tasks),
        steps: tasks.map((name) => ({ scene: name.replaceAll("-", "_"), moves: [] })),
      },
    });
    expect(ready.result).toMatchObject({ kind: "line", version: 0 });
    for (const [step, [places, lists]] of (
      [
        [10, 2],
        [10, 2],
        [15, 3],
        [14, 2],
      ] as const
    ).entries()) {
      await view({ step });
      await stepOf(places);
      expect(await drawn("g.thing"), tasks[step]).toBe(lists);
    }
  });
});
