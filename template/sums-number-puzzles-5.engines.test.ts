// Grade 5's lesson of number figures on lines of sums said only to be equal, in the engines, as the
// platform's host plays it: its stages laid by view, no circle of the key's triangle moving between
// its two scenes; the riddle's guess; the largest cards laid in the corners by the view and the
// circles between them filled by taps to the one state the step expects, by way of each wrong state
// the step names, the sum of each full side written at its end; the fork's three suppositions, two
// of them ringed for no way to share; the riddle again; a hint on every part a step names; and the
// lesson's four tasks of Сам filled by taps on a phone's panel, in Russian, the star to no goal, for
// the child says what a line makes. Every state is held to what the kind's rules give in Node, and
// every message to the protocol.
import { describe, expect, test } from "vitest";
import { sums } from "../kinds/sums/index.ts";
import type { Move } from "../kinds/sums/kind.ts";
import { engines, parts, quiet, widgetFrame } from "./harness.ts";
import { type Step, solved, walked } from "./lessons.engines.ts";
import { longest, scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("sums", "number-puzzles-5-riddle"),
  key: vectorScene("sums", "number-puzzles-5-key"),
  fit: vectorScene("sums", "number-puzzles-5-fit"),
  fork: vectorScene("sums", "sums-number-puzzles-5-fork"),
};
type Name = keyof typeof given;
type Tapped = { readonly fill: { readonly at: string; readonly number: number } };

/** The cards laid in the circles, by the number of each circle. */
const lay = (cards: Readonly<Record<number, number>>): Tapped[] =>
  Object.entries(cards).map(([slot, number]) => ({ fill: { at: `slot-${slot}`, number } }));
const suppose = (number: number): Move => ({ suppose: { at: "slot-3", number } });

const steps: readonly Step<Name, Move>[] = [
  { scene: "riddle" },
  { scene: "key" },
  { scene: "key", hidden: ["box"] },
  { scene: "key" },
  { scene: "fit" },
  { scene: "fork", options: [4, 5, 7].map(suppose) },
  { scene: "fork" },
  { scene: "riddle" },
];

// Step 6 by way of its wrong states: the cards of the right, the bottom and the left side in each
// of the five wrong orders, with the sums the child reads there; and then the right one.
const orders: readonly (readonly [readonly [number, number, number], readonly number[]])[] = [
  [
    [4, 3, 2],
    [15, 16, 14],
  ],
  [
    [2, 4, 3],
    [13, 17, 15],
  ],
  [
    [3, 2, 4],
    [14, 15, 16],
  ],
  [
    [2, 3, 4],
    [13, 16, 16],
  ],
  [
    [3, 4, 2],
    [14, 17, 14],
  ],
  [
    [4, 2, 3],
    [15, 15, 15],
  ],
];

// The four tasks of Сам, each filled as a child works it out, and whether the last state meets the
// goal.
const own: readonly (readonly [string, readonly Tapped[], boolean])[] = [
  ["crabs-on-a-sand-star", lay({ 2: 16, 4: 12, 6: 23, 8: 10, 10: 11 }), false],
  ["cups-of-a-garden-cafe", lay({ 1: 8, 3: 12, 5: 13, 2: 21, 4: 16, 6: 20 }), true],
  [
    "jets-of-nine-fountains",
    lay({ 5: 19, 1: 20, 2: 12, 3: 22, 4: 15, 6: 8, 7: 5, 8: 11, 9: 7 }),
    true,
  ],
  ["lamps-of-the-market-stalls", lay({ 4: 8, 7: 7, 3: 5, 5: 6, 6: 13, 9: 11 }), true],
];

/** The parts a tap on a circle and then on a card makes a fill by. */
const tapsOf = (moves: readonly Tapped[]): string[] =>
  moves.flatMap(({ fill }) => [fill.at, `box-${fill.number}`]);

describe.each(engines())("grade 5's lesson of number figures on sums in %s", (engine) => {
  const host = scenarios("sums", engine, "keys");
  const { tab, states, drawn, words } = host;
  /** Where each circle stands. */
  const circles = async () =>
    [...(await parts(tab()))]
      .filter(([id]) => id.startsWith("slot-"))
      .map(([id, { x, y }]) => [id, x, y]);

  /** The sums the panel writes at the ends of its full lines, by the sides' order. */
  const written = async () => {
    await quiet(tab());
    return (await widgetFrame(tab())).locator("text.tag-sum").allTextContents();
  };

  test("lays the lesson's stages by view and its triangle by taps", longest, async () => {
    const lesson = await walked(sums, "sums", host, given, steps);
    const { told, held, met, go, taps, hinted } = lesson;

    // Загадка: the guess 4, then 6.
    await hinted("slot-1", "slot-3");
    await taps(["box-4", "box-6"], [{ choose: 4 }, { choose: 6 }]);

    // Ключ, steps 1 to 3 on the empty triangle: a card with no circle plays nothing.
    await go(1);
    const laid = await circles();
    await hinted("box");
    await taps(["box-7"], []);
    expect(await words(".bar-said")).toBe("Tap a place first, then a card.");
    await go(2);
    expect((await parts(tab())).has("box")).toBe(false);
    expect(await circles()).toEqual(laid);
    await hinted("line-right");
    await go(3);
    expect(await circles()).toEqual(laid);
    await hinted("box");

    // Steps 4 to 6: 5, 6 and 7 in the corners, no circle moved; then the wrong orders and 15 a side.
    await go(4);
    expect(await circles()).toEqual(laid);
    await hinted("slot-1", "slot-3", "slot-5");
    await hinted("line-right", "line-bottom", "line-left");
    for (const [[right, bottom, left], sides] of orders) {
      const moves = lay({ 2: right, 4: bottom, 6: left }).filter(
        ({ fill }) => held().filled?.[fill.at] !== fill.number,
      );
      await taps(tapsOf(moves), moves);
      expect(held().filled).toEqual({ "slot-2": right, "slot-4": bottom, "slot-6": left });
      expect(await written()).toEqual(sides.map(String));
      expect(met(), String(sides)).toBe(sides.every((side) => side === 15));
    }

    // Развилка: 4 lays the whole cross, 5 and 7 stand alone, ringed.
    await go(5);
    const fork = await circles();
    await hinted("slot-3");
    for (const [option, cards, rings] of [
      [0, 5, 0],
      [1, 1, 1],
      [2, 1, 1],
    ] as const) {
      await go(5, option);
      expect(await drawn("text.number.supposed"), String(option)).toBe(cards);
      expect(await drawn(".mark.break"), String(option)).toBe(rings);
      expect(await circles()).toEqual(fork);
    }
    await go(6);
    expect(await drawn("text.number.supposed")).toBe(0);
    await hinted("slot-3");

    // Шкатулка: the riddle again; its last question lays nothing.
    await go(7);
    await hinted("slot-1", "slot-3", "slot-5");
    expect((await states()).map((m) => m.params)).toEqual(told);
  });

  test("fills each task of Сам by taps on a phone's panel, in Russian", slow, async () => {
    for (const [task, moves, meets] of own) {
      const scene = vectorScene("sums", `number-puzzles-5-${task}`);
      await solved(sums, host, scene, tapsOf(moves), moves, meets, task);
    }
  });
});
