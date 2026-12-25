// Grade 4's lesson of patterns on line, in the engines, as the platform's host plays it: its stages
// laid by view — the riddle's row, the key's eight cards, what the ends make asked before the arc
// that says it, the cards that a learner joins in pairs by two taps each and the two last
// questions, the fork's options a count of pairs each and its sum, the last stage's row joined and
// asked —, no card moving as an arc is laid or between the steps, and every option a step's marks
// stand on a finger wide. Every message the widget sends is
// held to the protocol. A file apart from the other scenarios of line, so that Vitest's workers
// play it beside them.
import { describe, expect, test } from "vitest";
import { line } from "../kinds/line/index.ts";
import type { Move, Scene } from "../kinds/line/kind.ts";
import { engines, type Placed, parts, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(line, given);
const vector = (name: string) => vectorScene("line", `patterns-4-${name}`);
const scenes = {
  riddle: vector("riddle"),
  key_ends: vector("key-ends"),
  key_next: vector("key-next"),
  key_join: vector("key-join"),
  key_pairs: vector("key-pairs"),
  key: vector("key"),
  fork: vector("fork"),
  fork_next: vector("fork-next"),
  box_join: vector("box-join"),
  box: vector("box"),
};
const pairs = (...places: readonly (readonly [number, number])[]): Move[] =>
  places.map(([a, b]) => ({ pair: [a, b] }));
const keyPairs = pairs([1, 8], [2, 7], [3, 6], [4, 5]);
const tried: readonly Move[] = [
  { suppose: { pairs: 3 } },
  { suppose: { pairs: 2, alone: true } },
  { suppose: { pairs: 2 } },
];

describe.each(engines())("grade 4's lesson of patterns on line in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, learnerMoves } = scenarios("line", engine);
  const boxesOf = (laid: ReadonlyMap<string, Placed>, ids: readonly string[]) =>
    ids.map((id) => {
      const part = laid.get(id);
      if (part === undefined) throw new Error(`no part ${id}`);
      return part;
    });
  const row = (places: number) => Array.from({ length: places }, (_, i) => String(i + 1));

  const pairsDrawn = (laid: ReadonlyMap<string, Placed>) =>
    [...laid.keys()].filter((id) => id.startsWith("pair-")).sort();
  /** The options of a stage by their parts, each a finger's target. */
  const optionsOf = (laid: ReadonlyMap<string, Placed>, ids: readonly string[]) => {
    expect([...laid.keys()].filter((id) => id.startsWith("box-"))).toEqual(ids);
    for (const { width, height } of boxesOf(laid, ids)) {
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    }
  };

  test(
    "plays its stages, the learner joining cards by touch, the row still under the arcs",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key_ends", moves: [] },
            { scene: "key_next", moves: keyPairs.slice(0, 1) },
            { scene: "key_join", moves: keyPairs.slice(0, 2) },
            { scene: "key_pairs", moves: keyPairs },
            { scene: "key", moves: keyPairs },
            { scene: "fork", moves: [], fork: tried.map((move, option) => ({ option, move })) },
            { scene: "fork_next", moves: pairs([1, 5], [2, 4]) },
            { scene: "box_join", moves: [] },
            { scene: "box", moves: pairs([1, 6], [2, 5], [3, 4]) },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "line", version: 0 });

      // The riddle: the guess is a tap on a number, and nothing on the row hints at an arc.
      optionsOf(await parts(tab()), ["box-c64", "box-c96", "box-c192"]);
      await tapOn("box-c96");

      // The key's first two steps: the sum of the ends asked with no arc, which comes with the next.
      await learnerMoves(false);
      await view({ step: 1 });
      const first = await parts(tab());
      optionsOf(first, ["box-e21", "box-e28", "box-e29"]);
      expect(await drawn("path.arc")).toBe(0);
      for (const { width, height } of boxesOf(first, row(8))) {
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
      await view({ step: 2 });
      const second = await parts(tab());
      optionsOf(second, ["box-i26", "box-i29", "box-i32"]);
      expect(pairsDrawn(second)).toEqual(["pair-1-8"]);
      expect(boxesOf(second, row(8))).toEqual(boxesOf(first, row(8)));

      // The third: two taps join a pair, a tap on either parts it, and the row stays where it was.
      await learnerMoves(true);
      await view({ step: 3 });
      expect(pairsDrawn(await parts(tab()))).toEqual(["pair-1-8", "pair-2-7"]);
      await tapOn("3");
      await tapOn("4");
      expect(pairsDrawn(await parts(tab()))).toContain("pair-3-4");
      await tapOn("4");
      expect(pairsDrawn(await parts(tab()))).toEqual(["pair-1-8", "pair-2-7"]);
      for (const place of ["3", "6", "5", "4"]) await tapOn(place);
      const joined = await parts(tab());
      expect(pairsDrawn(joined)).toEqual(["pair-1-8", "pair-2-7", "pair-3-6", "pair-4-5"]);
      expect(boxesOf(joined, row(8))).toEqual(boxesOf(first, row(8)));
      const reported = (await states()).length;
      expect(await hint(["3", "6"], reported, 1)).toMatchObject({ outcome: "done" });

      // The fourth and the fifth: all four arcs by the view, over the options of each.
      await learnerMoves(false);
      for (const [step, ids] of [
        [4, ["box-p4", "box-p7", "box-p8"]],
        [5, ["box-c58", "box-c87", "box-c116", "box-c232"]],
      ] as const) {
        await view({ step });
        const laid = await parts(tab());
        optionsOf(laid, ids);
        expect(pairsDrawn(laid)).toHaveLength(4);
        expect(boxesOf(laid, row(8))).toEqual(boxesOf(first, row(8)));
      }

      // The fork: each option its count of pairs, dashed; the card doubled or left out ringed. Then
      // the sum, two arcs solid and nothing over the middle, on the same places.
      await view({ step: 6 });
      const bare = await parts(tab());
      optionsOf(bare, []);
      for (const [option, [arcs, rings]] of (
        [
          [3, 1],
          [3, 0],
          [2, 1],
        ] as const
      ).entries()) {
        await view({ step: 6, option });
        expect(await drawn("path.arc.supposed"), String(option)).toBe(arcs);
        expect(await drawn("circle.break"), String(option)).toBe(rings);
        expect(boxesOf(await parts(tab()), row(5))).toEqual(boxesOf(bare, row(5)));
      }
      await view({ step: 7 });
      const sum = await parts(tab());
      optionsOf(sum, ["box-c33", "box-c44", "box-c55", "box-c66"]);
      expect(pairsDrawn(sum)).toEqual(["pair-1-5", "pair-2-4"]);
      expect(await drawn("path.arc.supposed")).toBe(0);
      expect(boxesOf(sum, row(5))).toEqual(boxesOf(bare, row(5)));

      // The last stage: the riddle's cards joined from none, then the riddle's options under them.
      await learnerMoves(true);
      await view({ step: 8 });
      expect(await drawn("path.arc")).toBe(0);
      for (const place of ["1", "6", "2", "5", "3", "4"]) await tapOn(place);
      const own = await parts(tab());
      expect(pairsDrawn(own)).toEqual(["pair-1-6", "pair-2-5", "pair-3-4"]);
      const last = (await states()).at(-1)?.params as { state: unknown; event: unknown };
      expect(last).toMatchObject({
        state: {
          pairs: [
            [1, 6],
            [2, 5],
            [3, 4],
          ],
        },
        event: { by: "learner", move: { pair: [3, 4] } },
      });
      await learnerMoves(false);
      await view({ step: 9 });
      const asked = await parts(tab());
      optionsOf(asked, ["box-c64", "box-c96", "box-c192"]);
      expect(boxesOf(asked, row(6))).toEqual(boxesOf(own, row(6)));

      const key = read(scenes.key_join);
      const told = (await states()).map((m) => m.params as { state: unknown; event: unknown });
      const laid = keyPairs
        .slice(0, 3)
        .reduce((state, move) => played(line, key, state, move, at(0)), line.start(key));
      expect(told).toContainEqual(
        expect.objectContaining({
          state: laid,
          event: { by: "learner", move: { pair: [3, 6] } },
        }),
      );
    },
  );
});
