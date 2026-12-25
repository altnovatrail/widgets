// Grade 4's lesson of divisibility on the number with digits to find of sums, in the engines, as
// the platform's host plays it: its stages laid by view, no place or digit moving between the steps
// of one; the riddle's guess chosen and let go; the key's digit filled by taps to the very state the
// step expects, by way of each digit that fails a test, the sum written and no test answered; the
// fork's three digits supposed, the test each fails ringed, and its key laid; the riddle's number
// again with its 8 and the sum; a hint on every part a step names; and the lesson's four tasks of
// Сам laid by taps on a phone's panel to a state that meets each one's goal. Every state is held to
// what the kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { sums } from "../kinds/sums/index.ts";
import type { Move, State } from "../kinds/sums/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import {
  longest,
  type Reported,
  reports,
  scenarios,
  sceneOf,
  slow,
  statesOf,
  vectorScene,
} from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("sums", "divisibility-4-riddle"),
  key: vectorScene("sums", "divisibility-4-key"),
  fork: vectorScene("sums", "divisibility-4-fork"),
  box: vectorScene("sums", "divisibility-4-box"),
};
type Name = keyof typeof given;
type Fill = { readonly fill: { readonly at: string; readonly number: number } };

const fill = (place: number, number: number): Fill => ({ fill: { at: `place-${place}`, number } });
const suppose = (place: number, number: number): Move => ({
  suppose: { at: `place-${place}`, number },
});
const choose = (number: number): Move => ({ choose: number });

interface Step {
  readonly scene: Name;
  readonly moves: readonly Move[];
  readonly options?: readonly Move[];
}

const steps: readonly Step[] = [
  { scene: "riddle", moves: [] },
  { scene: "key", moves: [] },
  { scene: "fork", moves: [], options: [suppose(2, 5), suppose(2, 6), suppose(2, 2)] },
  { scene: "fork", moves: [fill(2, 2)] },
  { scene: "box", moves: [] },
  { scene: "box", moves: [fill(2, 8)] },
];

// The digits the key's last step answers as wrong, each laid over the one before it: 6 fails the
// test by 3, 1 and 7 that by 2; then the others, and the 4 it expects.
const last = [6, 1, 7, 0, 2, 3, 5, 8, 9, 4];

// The four tasks of Сам, each laid as a child works it out.
const own: readonly (readonly [string, readonly Fill[]])[] = [
  ["divisibility-4-balloon", [fill(1, 7)]],
  ["divisibility-4-bike-lock", [fill(2, 9), fill(1, 4)]],
  ["divisibility-4-six-divers", [fill(1, 4), fill(3, 1), fill(2, 7)]],
  ["divisibility-4-kart", [fill(1, 5), fill(4, 2)]],
];

/** The parts a tap on a place and then on a digit of the box makes a fill by. */
const tapsOf = (moves: readonly Fill[]): string[] =>
  moves.flatMap(({ fill: { at, number } }) => [at, `box-${number}`]);

describe.each(engines())("grade 4's lesson of divisibility on sums in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn } = scenarios("sums", engine, "keys");
  const placed = async () => {
    const all = [...(await parts(tab()))];
    return all.filter(([id]) => /^(place|box|digit|test)-/.test(id));
  };

  test(
    "lays the lesson's stages by view, its number by taps and its suppositions",
    longest,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: steps.map(({ scene, moves, options }) => ({
            scene,
            moves,
            ...(options === undefined
              ? {}
              : { fork: options.map((move, option) => ({ option, move })) }),
          })),
        },
      });
      expect(ready.result).toMatchObject({ kind: "sums", version: 0 });

      // What the widget must report, and where it stands: a view that changes nothing reports nothing.
      const told: Reported<State>[] = [];
      let name: Name = "riddle";
      let state = sums.start(sceneOf(sums, given.riddle));
      const version = () => told.at(-1)?.version ?? 0;
      const go = async (step: number, option?: number) => {
        const { scene, moves, options } = steps[step] as Step;
        const read = sceneOf(sums, given[scene]);
        const all = [...moves, ...(option === undefined ? [] : [options?.[option] as Move])];
        const next = statesOf(sums, read, all).at(-1) ?? sums.start(read);
        const event = { by: "walkthrough", step, ...(option === undefined ? {} : { option }) };
        if (scene !== name || JSON.stringify(next) !== JSON.stringify(state)) {
          told.push({ version: version() + 1, state: next, event });
        }
        [name, state] = [scene, next];
        await view(option === undefined ? { step } : { step, option });
      };
      const taps = async (parts: readonly string[], moves: readonly Move[]) => {
        await tapOn(...parts);
        const now = reports(sums, sceneOf(sums, given[name]), state, version(), moves);
        told.push(...now);
        state = now.at(-1)?.state ?? state;
      };
      let hints = 0;
      const hinted = async (...at: string[]) => {
        hints += 1;
        expect(await hint(at, version(), hints)).toEqual({ outcome: "done", version: version() });
      };

      // Загадка: the guess 3 chosen and let go, then 8 in its place.
      await hinted("test-3");
      await taps(["box-3", "box-3", "box-8"], [choose(3), choose(3), choose(8)]);

      // Ключ: the marks of its steps are the sheet's; a digit with no place plays nothing, and says so.
      await go(1);
      const key = await placed();
      await hinted("place-1");
      await hinted("place-3", "place-2");
      await hinted("digit-sum");
      await taps(["box-4"], []);
      expect(await words(".bar-said")).toBe("Tap a place first, then a digit.");

      // Its last step: each digit that fails a test laid, then 4, no test answered and none ringed.
      for (const number of last) {
        const move = fill(1, number);
        await taps(tapsOf([move]), [move]);
        expect(state.filled).toEqual({ "place-1": number });
        expect(await drawn("rect.mark.break"), String(number)).toBe(0);
      }
      expect(sums.meets(sceneOf(sums, given.key), state)).toBe(true);
      expect((await placed()).map(([id, { x, y }]) => [id, x, y])).toEqual(
        key.map(([id, { x, y }]) => [id, x, y]),
      );

      // Развилка: 453 and 463, the test by 9 ringed, and 423; then the 2 laid.
      await go(2);
      await hinted("digit-sum");
      for (const [option, rings] of [1, 1, 0].entries()) {
        await go(2, option);
        expect(await drawn("text.number.supposed"), String(option)).toBe(1);
        expect(await drawn("rect.mark.break"), String(option)).toBe(rings);
      }
      await go(3);
      expect(await drawn("text.number.supposed")).toBe(0);
      await hinted("place-2");

      // Шкатулка: the riddle's number again, with its sum; the 8 laid.
      await go(4);
      await hinted("digit-sum");
      await go(5);
      await hinted("digit-sum");
      expect(sums.meets(sceneOf(sums, given.box), state)).toBe(true);

      expect((await states()).map((m) => m.params)).toEqual(told);
    },
  );

  test(
    "lays each task of Сам by taps on a phone's panel to a state that meets its goal",
    slow,
    async () => {
      for (const [name, moves] of own) {
        const scene = vectorScene("sums", name);
        await open({ scene, mode: "child" });
        await frameWidth(tab(), "298px");
        await quiet(tab());
        await tapOn(...tapsOf(moves));
        const read = sceneOf(sums, scene);
        const expected = reports(sums, read, sums.start(read), 0, moves);
        expect(
          (await states()).map((m) => m.params),
          name,
        ).toEqual(expected);
        expect(sums.meets(read, (expected.at(-1) as Reported<State>).state), name).toBe(true);
      }
    },
  );
});
