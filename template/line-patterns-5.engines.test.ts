// Three lessons of grade 5 on line, in the engines, as the platform's host plays them: patterns, the
// steps of a row written by taps between its cards and a fork's numbers held against the row; clever
// counting, a row with signs joined by neighbours and a fork's pairs with the last card left out,
// added or taken away; and the greatest shared divisor, two lists of divisors laid from the largest.
// No card moves between the steps of a stage, and every option a step's marks stand on is a finger
// wide. Every message the widget sends is held to the protocol. A file apart from the other
// scenarios of line, so that Vitest's workers play it beside them.
import { describe, expect, test } from "vitest";
import type { Move } from "../kinds/line/kind.ts";
import { engines, type Placed, parts } from "./harness.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const scenesOf = (lesson: string, ...names: readonly string[]) =>
  Object.fromEntries(
    names.map((name) => [name.replaceAll("-", "_"), vectorScene("line", `${lesson}-5-${name}`)]),
  );
const pairs = (count: number): Move[] =>
  Array.from({ length: count }, (_, i) => ({ pair: [2 * i + 1, 2 * i + 2] }));
const fork = (moves: readonly object[]) =>
  moves.map((suppose, option) => ({ option, move: { suppose } }));

describe.each(engines())("grade 5's lessons on line in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, learnerMoves } = scenarios("line", engine);
  /** The boxes of a step's cards, its options as named, each a finger's target. */
  const stepOf = async (places: number, options: readonly string[] = []): Promise<Placed[]> => {
    const laid = await parts(tab());
    expect([...laid.keys()].filter((id) => id.startsWith("box-"))).toEqual(options);
    const ids = Array.from({ length: places }, (_, i) => String(i + 1));
    const boxes = [...ids, ...options].map((id) => {
      const part = laid.get(id);
      if (part === undefined) throw new Error(`no part ${id}`);
      expect(Math.min(part.width, part.height), id).toBeGreaterThanOrEqual(24);
      return part;
    });
    return boxes.slice(0, places);
  };
  const lastState = async (): Promise<unknown> =>
    ((await states()).at(-1)?.params as { state?: unknown } | undefined)?.state;

  test(
    "patterns: writes the steps by taps, the row still, and holds each number against it",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: scenesOf(
            "patterns",
            ...["riddle", "key-steps", "key-next", "key-less", "key-square", "key"],
            ...["fork", "fork-sum", "box-steps", "box"],
          ),
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key_steps", moves: [] },
            { scene: "key_next", moves: [] },
            { scene: "key_less", moves: [] },
            { scene: "key_square", moves: [] },
            { scene: "key", moves: [] },
            {
              scene: "fork",
              moves: [],
              fork: fork([{ number: 24 }, { number: 47 }, { number: 32 }]),
            },
            { scene: "fork_sum", moves: [{ suppose: { number: 47 } }] },
            { scene: "box_steps", moves: [] },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "line", version: 0 });
      await stepOf(6, ["box-c17", "box-c18", "box-c22"]);
      await tapOn("box-c18");

      // The key: the tile of the next step alone and the one asked; a tap on the tile's gap or past
      // it writes the step, one before it nothing.
      await learnerMoves(true);
      await view({ step: 1 });
      const row = await stepOf(5);
      expect(await drawn("path.step.tile")).toBe(2);
      const before = (await states()).length;
      expect(await hint(["1-2"], before, 1)).toMatchObject({ outcome: "done" });
      await tapOn("1");
      await tapOn("5");
      expect(await lastState()).toMatchObject({ steps: 2 });
      const count = (await states()).length;
      await tapOn("1");
      expect((await states()).length).toBe(count);
      await tapOn("5");
      await tapOn("4");
      expect(await lastState()).toMatchObject({ steps: 4 });
      expect(await drawn("path.step.next")).toBe(0);
      expect(await stepOf(5)).toEqual(row);

      // What comes next, the row less 3, and the number far on: the cards stay in their places.
      await learnerMoves(false);
      await view({ step: 2 });
      expect(await stepOf(5, ["box-c9", "box-c10", "box-c11"])).toEqual(row);
      expect(await drawn("path.step.asked.tile")).toBe(1);
      await view({ step: 3 });
      expect(await stepOf(5)).toEqual(row);
      await view({ step: 4 });
      expect(await stepOf(5, ["box-q100", "box-q121", "box-q144"])).toEqual(row);
      await view({ step: 5 });
      expect(await stepOf(5, ["box-c103", "box-c121", "box-c124", "box-c147"])).toEqual(row);
      expect(await drawn("path.step.tile")).toBe(4);

      // The fork: 24 and 32 fall between two cards of the row gone on, 47 stands on the "?".
      await view({ step: 6 });
      const bare = await stepOf(10);
      for (const [option, [supposed, out, ringed]] of (
        [
          [2, 1, 0],
          [5, 0, 1],
          [3, 1, 0],
        ] as const
      ).entries()) {
        await view({ step: 6, option });
        expect(await drawn("path.step.supposed.tile"), String(option)).toBe(supposed);
        expect(await drawn("path.step.out.tile"), String(option)).toBe(out);
        expect(await drawn("circle.supposed-ring"), String(option)).toBe(ringed);
        expect(await stepOf(10)).toEqual(bare);
      }
      await view({ step: 7 });
      expect(await stepOf(10, ["box-c36", "box-c45", "box-c55"])).toEqual(bare);
      expect(await drawn("path.step.tile")).toBe(9);

      // The last stage: the riddle's steps written, then its number asked on the same row.
      await learnerMoves(true);
      await view({ step: 8 });
      const piles = await stepOf(6);
      for (const place of ["1", "2", "3", "4"]) await tapOn(place);
      expect(await lastState()).toMatchObject({ steps: 4 });
      await learnerMoves(false);
      await view({ step: 9 });
      expect(await stepOf(6, ["box-c17", "box-c18", "box-c22"])).toEqual(piles);
    },
  );

  test(
    "clever counting: joins neighbours with their signs, the last card alone in the fork",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: scenesOf(
            "clever-counting",
            ...["riddle", "key-first", "key-next", "key-join", "key-pairs", "key"],
            ...["fork", "fork-next", "box-join", "box"],
          ),
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key_first", moves: [] },
            { scene: "key_next", moves: pairs(1) },
            { scene: "key_join", moves: pairs(2) },
            { scene: "key_pairs", moves: pairs(5) },
            { scene: "key", moves: pairs(5) },
            {
              scene: "fork",
              moves: [],
              fork: fork([{ pairs: 4 }, { pairs: 4, alone: true }, { pairs: 4, off: true }]),
            },
            { scene: "fork_next", moves: pairs(4) },
            { scene: "box_join", moves: [] },
            { scene: "box", moves: pairs(3) },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "line", version: 0 });
      await stepOf(6, ["box-c3", "box-c6", "box-c39"]);
      await tapOn("box-c3");

      // The first pair's number asked with no arc, then the next pair's, the first's arc drawn.
      await learnerMoves(false);
      await view({ step: 1 });
      const row = await stepOf(10, ["box-e5", "box-e15", "box-e95"]);
      expect(await drawn("text.sign")).toBe(9);
      expect(await drawn("path.arc")).toBe(0);
      await view({ step: 2 });
      expect(await stepOf(10, ["box-i5", "box-i35", "box-i75"])).toEqual(row);
      expect(await drawn("path.arc")).toBe(1);

      // Two neighbours join; a card farther on is chosen instead, and joins none but its own.
      await learnerMoves(true);
      await view({ step: 3 });
      expect(await stepOf(10)).toEqual(row);
      await tapOn("5");
      await tapOn("8");
      expect(await drawn("path.arc")).toBe(2);
      await tapOn("7");
      expect(await lastState()).toMatchObject({ pairs: expect.arrayContaining([[7, 8]]) });
      await tapOn("8");
      expect(await drawn("path.arc")).toBe(2);
      for (const place of ["9", "10", "6", "5"]) await tapOn(place);
      const reported = (await states()).length;
      expect(await hint(["7", "8"], reported, 1)).toMatchObject({ outcome: "done" });
      for (const place of ["7", "8"]) await tapOn(place);
      expect(await drawn("path.arc")).toBe(5);
      await learnerMoves(false);
      await view({ step: 4 });
      expect(await stepOf(10, ["box-p4", "box-p5", "box-p10"])).toEqual(row);
      expect(await drawn("path.arc")).toBe(5);
      await view({ step: 5 });
      expect(await stepOf(10, ["box-c5", "box-c25", "box-c50", "box-c275"])).toEqual(row);
      expect(await drawn("path.arc")).toBe(5);

      await view({ step: 6 });
      const bare = await stepOf(9);
      for (const [option, [arcs, rings]] of (
        [
          [4, 1],
          [5, 0],
          [5, 1],
        ] as const
      ).entries()) {
        await view({ step: 6, option });
        expect(await drawn("path.arc.supposed"), String(option)).toBe(arcs);
        expect(await drawn("circle.break"), String(option)).toBe(rings);
        expect(await stepOf(9)).toEqual(bare);
      }
      await view({ step: 7 });
      expect(await stepOf(9, ["box-c3", "box-c8", "box-c13"])).toEqual(bare);
      expect(await drawn("path.arc")).toBe(4);

      // The last stage: the riddle's cards joined, then its value asked over the same three arcs.
      await learnerMoves(true);
      await view({ step: 8 });
      const floors = await stepOf(6);
      for (const place of ["1", "2", "3", "4", "5", "6"]) await tapOn(place);
      expect(await lastState()).toMatchObject({
        pairs: [
          [1, 2],
          [3, 4],
          [5, 6],
        ],
      });
      await learnerMoves(false);
      await view({ step: 9 });
      expect(await stepOf(6, ["box-c3", "box-c6", "box-c39"])).toEqual(floors);
      expect(await drawn("path.arc")).toBe(3);
    },
  );

  test(
    "the greatest shared divisor: lays both lists down to 24, and holds the fork's numbers",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: scenesOf(
            "gcd-lcm",
            ...["riddle", "key-lists", "key-ring", "key", "fork", "fork-next", "box"],
          ),
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key_lists", moves: [] },
            { scene: "key_ring", moves: [] },
            { scene: "key", moves: [] },
            {
              scene: "fork",
              moves: [],
              fork: fork([{ number: 4 }, { number: 240 }, { number: 60 }]),
            },
            { scene: "fork_next", moves: [] },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "line", version: 0 });
      await stepOf(12, ["box-n2", "box-n4", "box-n24"]);

      await learnerMoves(true);
      await view({ step: 1 });
      const first = await stepOf(12);
      for (const place of ["2", "3", "8"]) await tapOn(place);
      expect(await lastState()).toMatchObject({ lengths: [3, 2] });
      expect(await drawn("g.thing")).toBe(5);
      expect(await stepOf(12)).toEqual(first);
      await learnerMoves(false);
      await view({ step: 2 });
      expect(await stepOf(12)).toEqual(first);
      await view({ step: 3 });
      expect(await stepOf(12, ["box-n2", "box-n5", "box-n24"])).toEqual(first);

      await view({ step: 4 });
      const bare = await stepOf(12);
      for (const [option, [out, ringed]] of (
        [
          [2, 0],
          [0, 2],
          [0, 2],
        ] as const
      ).entries()) {
        await view({ step: 4, option });
        expect(await drawn("circle.break"), String(option)).toBe(out);
        expect(await drawn("circle.supposed-ring"), String(option)).toBe(ringed);
      }
      await view({ step: 5 });
      expect(await stepOf(12, ["box-n4", "box-n60", "box-n240"])).toEqual(bare);

      // Eight has four divisors: its list ends at 1 with room left, and a tap there lays nothing.
      await learnerMoves(true);
      await view({ step: 6 });
      for (const place of ["8", "9", "10"]) await tapOn(place);
      expect(await lastState()).toMatchObject({ lengths: [1, 4] });
      expect(await drawn("path.next-tile")).toBe(1);
      const count = (await states()).length;
      await tapOn("12");
      expect((await states()).length).toBe(count);
    },
  );
});
