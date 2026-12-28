// Grade 5's lesson of divisibility on the number with digits to find of sums, in the engines, as
// the platform's host plays it: its stages laid by view, no place or digit moving between the steps
// of one; the riddle's guess chosen and let go; the key's digit filled by taps to the very state the
// step expects, by way of each digit that fails a test, no test answered; a 0 supposed there, the
// test by 11 alone ringed; the fork's three digits supposed, the test ringed where the end read is
// too short, and its key laid; the riddle's number again with its 2; a hint on every part a step
// names; and the lesson's four tasks of Сам laid by taps on a phone's panel, in Russian, to a state
// that meets each one's goal. Every state is held to what the kind's rules give in Node, and every
// message to the protocol.
import { describe, expect, test } from "vitest";
import { sums } from "../kinds/sums/index.ts";
import type { Move } from "../kinds/sums/kind.ts";
import { engines, parts } from "./harness.ts";
import { type Step, solved, walked } from "./lessons.engines.ts";
import { longest, scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("sums", "divisibility-5-riddle"),
  key: vectorScene("sums", "divisibility-5-key"),
  fork: vectorScene("sums", "divisibility-5-fork"),
  box: vectorScene("sums", "divisibility-5-box"),
};
type Name = keyof typeof given;
type Fill = { readonly fill: { readonly at: string; readonly number: number } };

const fill = (place: number, number: number): Fill => ({ fill: { at: `place-${place}`, number } });
const suppose = (place: number, number: number): Move => ({
  suppose: { at: `place-${place}`, number },
});
const choose = (number: number): Move => ({ choose: number });

const steps: readonly Step<Name, Move>[] = [
  { scene: "riddle", moves: [] },
  { scene: "key", moves: [] },
  { scene: "key", moves: [suppose(1, 0)] },
  { scene: "fork", moves: [], options: [suppose(1, 8), suppose(1, 2), suppose(1, 6)] },
  { scene: "fork", moves: [fill(1, 6)] },
  { scene: "box", moves: [] },
  { scene: "box", moves: [fill(1, 2)] },
];

// The digits the key's third step answers as wrong, each laid over the one before it: 0 and 4 pass
// the test by 4 and fail that by 11; then those 4 does not share, and the 8 it expects.
const tried = [0, 4, 1, 2, 3, 5, 6, 7, 9, 8];

// The four tasks of Сам, each laid as a child works it out, the end first where a test reads it.
const own: readonly (readonly [string, readonly Fill[]])[] = [
  ["divisibility-5-three-cards", [fill(3, 9), fill(1, 2), fill(2, 5)]],
  ["divisibility-5-boat-counter", [fill(2, 6)]],
  ["divisibility-5-robot-cave", [fill(1, 0), fill(2, 5), fill(4, 8), fill(3, 2)]],
  ["divisibility-5-mosaic-stones", [fill(1, 4), fill(2, 0), fill(4, 5), fill(3, 9)]],
];

/** The parts a tap on a place and then on a digit of the box makes a fill by. */
const tapsOf = (moves: readonly Fill[]): string[] =>
  moves.flatMap(({ fill: { at, number } }) => [at, `box-${number}`]);

describe.each(engines())("grade 5's lesson of divisibility on sums in %s", (engine) => {
  const host = scenarios("sums", engine, "keys");
  const { tab, states, drawn, words } = host;
  const placed = async () => {
    const all = [...(await parts(tab()))];
    return all.filter(([id]) => /^(place|box|alternating|test)-/.test(id));
  };

  test(
    "lays the lesson's stages by view, its number by taps and its suppositions",
    longest,
    async () => {
      const lesson = await walked(sums, "sums", host, given, steps);
      const { told, held, met, go, taps, hinted } = lesson;

      // Загадка: the guess 4 chosen and let go, then 2.
      await hinted("test-4");
      await taps(["box-4", "box-4", "box-2"], [choose(4), choose(4), choose(2)]);

      // Ключ, steps 1 and 2: the crosses and the pick are the sheet's; a digit with no place plays
      // nothing, and says so.
      await go(1);
      const key = await placed();
      await hinted("place-2", "place-1");
      await hinted("alternating");
      await taps(["box-8"], []);
      expect(await words(".bar-said")).toBe("Tap a place first, then a digit.");

      // Step 3: each digit that fails a test laid, then 8, no test answered and none ringed.
      for (const number of tried) {
        const move = fill(1, number);
        await taps(tapsOf([move]), [move]);
        expect(held().filled).toEqual({ "place-1": number });
        expect(await drawn("rect.mark.break"), String(number)).toBe(0);
      }
      expect(met()).toBe(true);

      // Step 4: 520 supposed, which 4 shares and 11 does not: one test ringed, no part moved.
      await go(2);
      expect(await drawn("text.number.supposed")).toBe(1);
      expect(await drawn("rect.mark.break")).toBe(1);
      expect((await placed()).map(([id, { x, y }]) => [id, x, y])).toEqual(
        key.map(([id, { x, y }]) => [id, x, y]),
      );

      // Развилка: 7538 and 7532, the test by 8 ringed, and 7536; then the 6 laid.
      await go(3);
      await hinted("test-8");
      for (const [option, rings] of [1, 1, 0].entries()) {
        await go(3, option);
        expect(await drawn("text.number.supposed"), String(option)).toBe(1);
        expect(await drawn("rect.mark.break"), String(option)).toBe(rings);
      }
      await go(4);
      expect(await drawn("text.number.supposed")).toBe(0);
      await hinted("test-8");

      // Шкатулка: the riddle's number again; the 2 laid.
      await go(5);
      await hinted("place-2", "place-1");
      await go(6);
      await hinted("test-4");
      expect(met()).toBe(true);

      expect((await states()).map((m) => m.params)).toEqual(told);
    },
  );

  test(
    "lays each task of Сам by taps on a phone's panel to a state that meets its goal",
    slow,
    async () => {
      for (const [name, moves] of own) {
        await solved(sums, host, vectorScene("sums", name), tapsOf(moves), moves, true, name);
      }
    },
  );
});
