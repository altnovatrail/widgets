// Grade 6's lesson of averages on the beam of balance, in the engines, as the platform's host plays
// it: the riddle's two groups with no number told; the key's distances written by taps, a wrong one
// taken back, then the groups moved till the beam is level, no part moving from step to step; the
// fork's three amounts, each set at once; the box's one group growing beside the other; and a task of
// Сам, where nothing is tapped. The states themselves are the kind's in Node, its scene vectors;
// every message the widget sends is held to the protocol.
import { describe, expect, test } from "vitest";
import type { Box } from "../drawing/frame.ts";
import type { Move } from "../kinds/balance/kind.ts";
import { engines, parts } from "./harness.ts";
import { longest, scenarios, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("balance", `averages-6-${name}`);
const written: Move[] = [
  { distance: { group: "left", number: 2 } },
  { distance: { group: "right", number: 4 } },
];
const sides = ["left", "right"];
const counts = sides.flatMap((end) => [`size-${end}`, `turning-${end}`]);
const buttons = sides.flatMap((end) => [`to-${end}-1`, `to-${end}-5`]);
const numbers = [2, 3, 4, 6].map((n) => `number-${n}`);

describe.each(engines())("grade 6's lesson of averages on balance in %s", (engine) => {
  const { tab, open, states, view, learnerMoves, undo, hint, drawn, tapOn, words } = scenarios(
    "balance",
    engine,
    "keys",
  );
  // Before the first change the widget has sent no state: it stands at version 0.
  const last = async () =>
    ((await states()).at(-1)?.params ?? { version: 0 }) as { version: number; state?: unknown };
  const state = async () => (await last()).state;
  // What the left side says, its spaces plain.
  const left = async (look: string) =>
    (await words(`text.${look} >> nth=0`))?.replaceAll("\u00a0", " ");
  const boxes = async () => new Map(await parts(tab()));

  test(
    "writes the distances, levels the beam by both groups, and sets the fork's amounts",
    longest,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: {
            riddle: scene("riddle"),
            key: scene("key"),
            first: scene("key-distances"),
            fork: scene("fork"),
            box: scene("box"),
            nuts: scene("own-nuts"),
          },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "first", moves: [], hidden: [...counts, ...buttons] },
            { scene: "key", moves: written, hidden: numbers },
            {
              scene: "fork",
              moves: [],
              fork: [12, 10, 8].map((to, option) => ({
                option,
                move: { shift: { group: "right", to } },
              })),
            },
            { scene: "box", moves: [] },
            { scene: "nuts", moves: [] },
          ],
        },
      });
      let batch = 0;
      const hinted = async (...ids: readonly string[]) => {
        const { version } = await last();
        batch += 1;
        expect(await hint(ids, version, batch)).toMatchObject({ outcome: "done" });
      };

      // Загадка: no number of a group and nothing to tap.
      expect(await left("group-size")).toBe("?");
      expect(await drawn(".button")).toBe(0);
      expect(await drawn(".arm")).toBe(2);

      // Ключ: the distances by two taps, a wrong one taken back by the same number.
      await view({ step: 1 });
      expect(await left("group-size")).toBe("?");
      expect(await drawn(".turning")).toBe(0);
      await hinted("pivot", "distance-left");
      await tapOn("number-6");
      expect(await left("chip-words")).toBe("6 below");
      await tapOn("distance-left", "number-6", "number-2", "number-4");
      expect(await state()).toMatchObject({ distances: { left: 2, right: 4 } });
      const first = await boxes();

      // The groups: the beam leans till 20 and 10 turn it alike, and nothing else has moved.
      await view({ step: 2 });
      const then = await boxes();
      for (const id of ["pivot", "distance-left", "distance-right", "total"]) {
        expect(then.get(id)?.x, id).toBeCloseTo(first.get(id)?.x as number, 0);
        expect(then.get(id)?.y, id).toBeCloseTo(first.get(id)?.y as number, 0);
      }
      expect(await left("turning")).toBe("15 × 2 = 30");
      await hinted("to-left-5");
      await tapOn("to-right-5");
      expect(await left("turning")).toBe("10 × 2 = 20");
      await undo();
      await tapOn("to-left-5");
      expect(await left("turning")).toBe("20 × 2 = 40");
      expect(await state()).toMatchObject({ groups: { left: 20, right: 10 } });
      const level = await boxes();
      const feet = sides.map((end) => level.get(`group-${end}`) as Box);
      const [low, high] = feet.map(({ y, height }) => y + height);
      expect(low).toBeCloseTo(high as number, 0);

      // Развилка: 12, 10 and 8 litres of the strong one, and the last alone is level.
      await learnerMoves(false);
      for (const [option, weak, turning] of [
        [0, "8 l", "8 × 10 = 80"],
        [1, "10 l", "10 × 10 = 100"],
        [2, "12 l", "12 × 10 = 120"],
      ] as const) {
        await view({ step: 3, option });
        expect(await left("group-size")).toBe(weak);
        expect(await left("turning")).toBe(turning);
      }

      // Коробка: the small ones grow beside the one large one, four to it.
      await learnerMoves(true);
      await view({ step: 4 });
      await tapOn("number-2", "number-8", "to-right-1", "to-right-1", "to-right-1", "to-right-1");
      expect(await state()).toEqual({
        distances: { left: 2, right: 8 },
        groups: { left: 4, right: 1 },
      });

      // Сам: the two means and how many there are in all, and no button.
      await view({ step: 5 });
      expect(await drawn(".button")).toBe(0);
    },
  );
});
