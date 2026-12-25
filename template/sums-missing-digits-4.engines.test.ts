// Grade 4's lesson of missing digits on a product in a column of sums, in the engines, as the
// platform's host plays it: its stages laid by view, no place of the key's column moving between
// its steps; the riddle's guess chosen; the 2 and the 1 it carries laid for the child to work out;
// the ones and then the whole product filled by taps to the very states the steps expect, by way of
// wrong ones they name; the fork's 1 supposed with the hundreds ringed and its 6 with nothing
// ringed, the box of digits hidden; the riddle again for the last stage; a hint on every part a
// step names; and the lesson's four tasks of Сам filled by taps on a phone's panel, in Russian,
// each to a state that meets its goal, but for the sum of the hidden digits, which the child says.
// Every state is held to what the kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { sums } from "../kinds/sums/index.ts";
import type { Move, State } from "../kinds/sums/kind.ts";
import { engines, parts, quiet, widgetFrame } from "./harness.ts";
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
  riddle: vectorScene("sums", "missing-digits-4-riddle"),
  key: vectorScene("sums", "missing-digits-4-key"),
  ones: vectorScene("sums", "missing-digits-4-key-ones"),
  fill: vectorScene("sums", "missing-digits-4-key-fill"),
  fork: vectorScene("sums", "missing-digits-4-fork"),
};
type Name = keyof typeof given;
type Put = { readonly at: string; readonly number: number };
type Tapped = { readonly fill: Put } | { readonly take: Put };

const fill = (at: string, number: number): Tapped => ({ fill: { at, number } });
const take = (at: string, number: number): Tapped => ({ take: { at, number } });
const suppose = (number: number): Move => ({ suppose: { at: "cell-1-1", number } });

/** The ones of 37 × 6 worked out, as the key's third step ends and its next two open. */
const ones = [fill("cell-1-1", 7), fill("carry-2", 4)];
// The third step by way of its wrong states: 2 with its 1, 7 with the 2 of 42; the 4 alone; the two
// swapped; a digit at the star too early, taken out.
const onesTried = [
  fill("cell-1-1", 2),
  fill("carry-2", 1),
  fill("cell-1-1", 7),
  fill("carry-2", 2),
  take("cell-1-1", 7),
  fill("carry-2", 4),
  fill("cell-1-1", 4),
  fill("carry-2", 7),
  ...ones,
  fill("cell-3-2", 2),
  take("cell-3-2", 2),
];
// The fifth by way of its own: the 0 of 20 at the star, then the hundreds, then the star right.
const wholeTried = [fill("cell-3-2", 0), fill("carry-3", 2), fill("cell-3-2", 2)];

interface Step {
  readonly scene: Name;
  readonly moves: readonly Move[];
  readonly hidden?: readonly string[];
  readonly options?: readonly Move[];
}

const steps: readonly Step[] = [
  { scene: "riddle", moves: [] },
  { scene: "key", moves: [] },
  { scene: "key", moves: [fill("cell-1-1", 2), fill("carry-2", 1)] },
  { scene: "ones", moves: [] },
  { scene: "key", moves: ones },
  { scene: "fill", moves: ones },
  { scene: "fork", moves: [], hidden: ["box"], options: [suppose(1), suppose(6)] },
  { scene: "fork", moves: [], hidden: ["box"] },
  { scene: "riddle", moves: [] },
];

// The four tasks of Сам, each filled as a child works it out, from the ones, a letter by one cell.
const own: readonly (readonly [string, readonly Tapped[]])[] = [
  [
    "worn-number-stamp",
    [fill("cell-2-1", 9), fill("carry-2", 5), fill("carry-3", 3), fill("carry-4", 2)],
  ],
  [
    "paint-on-bulb-label",
    [fill("cell-1-1", 8), fill("carry-2", 6), fill("cell-3-2", 2), fill("carry-3", 6)],
  ],
  [
    "toy-till-stuck-keys",
    [fill("carry-2", 1), fill("cell-2-2", 7), fill("cell-1-3", 1), fill("cell-3-4", 4)],
  ],
  [
    "letter-cards-over-sum",
    [fill("cell-2-1", 9), fill("carry-2", 1), fill("cell-2-2", 6), fill("cell-1-4", 2)],
  ],
];

/** The parts a tap on a place and then on a digit of the box makes a fill or a take by. */
const tapsOf = (moves: readonly Tapped[]): string[] =>
  moves.flatMap((move) => {
    const { at, number } = "fill" in move ? move.fill : move.take;
    return [at, `box-${number}`];
  });

describe.each(engines())("grade 4's lesson of missing digits on sums in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn } = scenarios("sums", engine, "keys");
  /** Where each place and column stands, the box of digits apart. */
  const column = async () =>
    [...(await parts(tab()))]
      .filter(([id]) => /^(cell|carry|column)-/.test(id))
      .map(([id, { x, y }]) => [id, x, y]);

  test(
    "lays the lesson's stages by view, its product by taps and its suppositions",
    longest,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: steps.map(({ options, ...step }) => ({
            ...step,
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
      const taps = async (ids: readonly string[], moves: readonly Move[]) => {
        await tapOn(...ids);
        const now = reports(sums, sceneOf(sums, given[name]), state, version(), moves);
        told.push(...now);
        state = now.at(-1)?.state ?? state;
      };
      let hints = 0;
      const hinted = async (...at: string[]) => {
        hints += 1;
        expect(await hint(at, version(), hints)).toEqual({ outcome: "done", version: version() });
      };
      const met = () => sums.meets(sceneOf(sums, given[name]), state);

      // Загадка: the guess 4.
      await hinted("column-1");
      await taps(["box-4"], [{ choose: 4 }]);

      // Ключ, step 1: its rings are the sheet's; a digit with no place plays nothing, and says so.
      await go(1);
      const laid = await column();
      await hinted("cell-3-1");
      await taps(["box-2"], []);
      expect(await words(".bar-said")).toBe("Tap a place first, then a digit.");

      // Step 2: the 2 and the 1 it carries laid, the front not told.
      await go(2);
      expect(await column()).toEqual(laid);
      await hinted("column-2");
      expect(await drawn("polygon.mark.break")).toBe(0);
      expect(met()).toBe(false);

      // Step 3: the ones, by way of the wrong states.
      await go(3);
      expect(await column()).toEqual(laid);
      await hinted("column-1");
      await taps(tapsOf(onesTried), onesTried);
      expect(state.filled).toEqual({ "carry-2": 4, "cell-1-1": 7 });
      expect(met()).toBe(true);

      // Step 4 keeps them; step 5 fills the product whole.
      await go(4);
      await hinted("column-2");
      await go(5);
      await hinted("column-2");
      await taps(tapsOf(wholeTried), wholeTried);
      expect(state.filled).toEqual({
        "carry-3": 2,
        "carry-2": 4,
        "cell-1-1": 7,
        "cell-3-2": 2,
      });
      expect(met()).toBe(true);
      expect(await column()).toEqual(laid);

      // Развилка: 1 lays 284, the hundreds ringed; 6 lays 304, nothing ringed.
      await go(6);
      const fork = await column();
      expect((await parts(tab())).has("box")).toBe(false);
      await hinted("cell-3-3");
      for (const [option, rings] of [1, 0].entries()) {
        await go(6, option);
        expect(await drawn("text.number.supposed"), String(option)).toBe(4);
        expect(await drawn("polygon.mark.break"), String(option)).toBe(rings);
        expect(await column()).toEqual(fork);
        if (rings === 0) continue;
        const ring = await (await widgetFrame(tab())).locator("polygon.mark.break").boundingBox();
        const frame = await tab().locator("#widget iframe").boundingBox();
        const band = (await parts(tab())).get("column-3");
        const middle = (ring?.x ?? 0) + (ring?.width ?? 0) / 2 - (frame?.x ?? 0);
        expect(middle).toBeGreaterThan(band?.x as number);
        expect(middle).toBeLessThan((band?.x as number) + (band?.width as number));
      }
      await go(7);
      expect(await drawn("text.number.supposed")).toBe(0);
      await hinted("cell-3-3", "cell-3-2", "cell-3-1");

      // Шкатулка: the riddle again, its 3.
      await go(8);
      await hinted("column-1");
      await taps(["box-3"], [{ choose: 3 }]);
      expect(met()).toBe(true);

      expect((await states()).map((m) => m.params)).toEqual(told);
    },
  );

  test("fills each task of Сам by taps on a phone's panel, in Russian", slow, async () => {
    for (const [task, moves] of own) {
      const scene = vectorScene("sums", `missing-digits-4-${task}`);
      await open({ scene, mode: "child", language: "ru" });
      await frameWidth(tab(), "298px");
      await quiet(tab());
      await tapOn(...tapsOf(moves));
      const read = sceneOf(sums, scene);
      const expected = reports(sums, read, sums.start(read), 0, moves);
      expect(
        (await states()).map((m) => m.params),
        task,
      ).toEqual(expected);
      expect(sums.meets(read, (expected.at(-1) as Reported<State>).state), task).toBe(
        task !== "toy-till-stuck-keys",
      );
    }
  });
});
