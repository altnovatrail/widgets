// Grade 5's lesson of missing digits on a product in one line of sums, in the engines, as the
// platform's host plays it: its stages laid by view, no place of the key's product moving between
// its steps; the riddle's guess chosen and let go; the product taken apart by its button, by way of
// a digit laid too early; the letters filled by taps to the very state the last step expects, by
// way of wrong ones it names; the fork's three suppositions, each sharing the product, two of them
// ringed for what is left over, the box of digits hidden; the riddle again for the last stage, its
// 7 and 3 laid; a hint on every part a step names; and the lesson's four tasks of Сам filled by
// taps on a phone's panel, in Russian, each to a state that meets its goal, but for the sum of the
// hidden digits, which the child says. Every state is held to what the kind's rules give in Node,
// and every message to the protocol.
import { describe, expect, test } from "vitest";
import { sums } from "../kinds/sums/index.ts";
import type { Move } from "../kinds/sums/kind.ts";
import { engines, parts } from "./harness.ts";
import { type Step, solved, walked } from "./lessons.engines.ts";
import { longest, scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("sums", "missing-digits-5-riddle"),
  key: vectorScene("sums", "missing-digits-5-key"),
  fork: vectorScene("sums", "missing-digits-5-fork"),
  box: vectorScene("sums", "missing-digits-5-box"),
};
type Name = keyof typeof given;
type Put = { readonly at: string; readonly number: number };
type Tapped = { readonly fill: Put } | { readonly take: Put };

const fill = (at: string, number: number): Tapped => ({ fill: { at, number } });
const take = (at: string, number: number): Tapped => ({ take: { at, number } });
const suppose = (number: number): Move => ({ suppose: { at: "cell-2-1", number } });
const apart: Move = { "take-apart": true };

/** A cell of each letter of the key; B by its second. */
const [a, b, c, d] = ["cell-1-2", "cell-2-1", "cell-2-2", "cell-3-2"];
// Step 5 by way of its wrong states: 37 × 27 begun and whole; the two numbers right with no D, and
// with another; two letters right alone.
const tried = [
  fill(a, 3),
  fill(c, 2),
  fill(b, 7),
  fill(d, 9),
  take(d, 9),
  fill(a, 2),
  fill(c, 3),
  fill(d, 3),
  take(b, 7),
  take(d, 3),
  fill(b, 7),
  fill(d, 9),
];

const steps: readonly Step<Name, Move>[] = [
  { scene: "riddle", moves: [] },
  { scene: "key", moves: [] },
  { scene: "key", moves: [apart] },
  { scene: "fork", moves: [], hidden: ["box"], options: [3, 7, 9].map(suppose) },
  { scene: "fork", moves: [suppose(7)], hidden: ["box"] },
  { scene: "box", moves: [] },
  { scene: "box", moves: [fill("cell-1-1", 7), fill("cell-2-1", 3)] },
];

// The four tasks of Сам, each filled as a child works it out, a letter by one of its cells, and
// whether the last state meets the goal.
const own: readonly (readonly [string, readonly Tapped[], boolean])[] = [
  ["paintbrushes-for-seven-schools", [fill("cell-3-3", 4), fill("cell-1-2", 6)], true],
  ["orchard-three-same-digits", [fill("cell-3-2", 8), fill("cell-1-2", 7)], true],
  ["mosaic-sign-two-worn-digits", [fill("cell-2-1", 3), fill("cell-1-2", 4)], false],
  [
    "toy-robot-prints-letters",
    [fill("cell-2-2", 3), fill("cell-2-1", 7), fill("cell-1-1", 5)],
    true,
  ],
];

/** The parts a tap on a place and then on a digit of the box makes a fill or a take by. */
const tapsOf = (moves: readonly Tapped[]): string[] =>
  moves.flatMap((move) => {
    const { at, number } = "fill" in move ? move.fill : move.take;
    return [at, `box-${number}`];
  });

describe.each(engines())("grade 5's lesson of missing digits on sums in %s", (engine) => {
  const host = scenarios("sums", engine, "keys");
  const { tab, states, drawn, words } = host;
  /** Where each cell and number stands, the box of digits apart. */
  const product = async () =>
    [...(await parts(tab()))]
      .filter(([id]) => /^(cell|factor|result|smaller|working)/.test(id))
      .map(([id, { x, y }]) => [id, x, y]);

  test("lays the lesson's stages by view and its product by taps", longest, async () => {
    const lesson = await walked(sums, "sums", host, given, steps);
    const { told, held, met, go, taps, hinted } = lesson;

    // Загадка: the guess 3, let go, then 7.
    await hinted("factor-2");
    await taps(["box-3", "box-3", "box-7"], [{ choose: 3 }, { choose: 3 }, { choose: 7 }]);

    // Ключ, steps 1 and 2: a digit with no place plays nothing; one laid too early comes out again;
    // the button takes the product apart, once.
    await go(1);
    const laid = await product();
    await hinted("result");
    await taps(["box-8"], []);
    expect(await words(".bar-said")).toBe("Tap a place first, then a digit.");
    const early = [fill(b, 7), take(b, 7)];
    await taps(tapsOf(early), early);
    await taps(["working"], [apart]);
    expect(held()).toEqual({ filled: {}, chosen: null, apart: true });
    expect(await product()).toEqual(laid);
    await hinted("working");

    // Steps 3 to 5: the product apart; the letters filled by way of the wrong states.
    await go(2);
    expect(await product()).toEqual(laid);
    await hinted("smaller");
    await taps(tapsOf(tried), tried);
    expect(held()).toEqual({
      filled: {
        "cell-1-2": 2,
        "cell-1-1": 7,
        "cell-2-2": 3,
        "cell-2-1": 7,
        "cell-3-3": 9,
        "cell-3-2": 9,
        "cell-3-1": 9,
      },
      chosen: null,
      apart: true,
    });
    expect(met()).toBe(true);
    expect(await product()).toEqual(laid);

    // Развилка: 3 and 9 leave 1 over, ringed; 7 lays 337 at the stars.
    await go(3);
    const fork = await product();
    expect((await parts(tab())).has("box")).toBe(false);
    await hinted("result");
    for (const [option, digits, rings] of [
      [0, 1, 1],
      [1, 4, 0],
      [2, 1, 1],
    ] as const) {
      await go(3, option);
      expect(await drawn("text.number.supposed"), String(option)).toBe(digits);
      expect(await drawn(".mark.break"), String(option)).toBe(rings);
      expect(await product()).toEqual(fork);
    }
    await go(4);
    expect(await drawn("text.number.supposed")).toBe(4);
    expect(await product()).toEqual(fork);
    await hinted("working");

    // Шкатулка: the riddle again, then its 7 and 3.
    await go(5);
    await hinted("result");
    await go(6);
    await hinted("factor-1", "factor-2");
    expect(met()).toBe(true);

    expect((await states()).map((m) => m.params)).toEqual(told);
  });

  test("fills each task of Сам by taps on a phone's panel, in Russian", slow, async () => {
    for (const [task, moves, meets] of own) {
      const scene = vectorScene("sums", `missing-digits-5-${task}`);
      await solved(sums, host, scene, tapsOf(moves), moves, meets, task);
    }
  });
});
