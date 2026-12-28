// Grade 5's lesson of digits on a number in a column of sums, in the engines, as the platform's
// host plays it: its stages laid by view, no place of the key's column moving between its steps; the
// riddle's guess chosen and let go; the letters filled by taps to the very state the step expects,
// over the small numbers its view lays, by way of each wrong state the step names; the fork's
// two suppositions each worked out to the end with no ring, the box of digits hidden, and the whole
// difference written in; the riddle again for the last stage, its 6 laid; a hint on every part a
// step names; and the lesson's four tasks of Сам filled by taps on a phone's panel, in Russian, the
// two that ask for a number to a state that meets the goal, the two that ask how many to none, for
// the child says the count. Every state is held to what the kind's rules give in Node, and every
// message to the protocol.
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
  riddle: vectorScene("sums", "digits-5-riddle"),
  key: vectorScene("sums", "digits-5-key"),
  fork: vectorScene("sums", "digits-5-fork"),
  box: vectorScene("sums", "digits-5-box"),
};
type Name = keyof typeof given;
type Put = { readonly at: string; readonly number: number };
type Tapped = { readonly fill: Put } | { readonly take: Put };

const fill = (at: string, number: number): Tapped => ({ fill: { at, number } });
const take = (at: string, number: number): Tapped => ({ take: { at, number } });
const suppose = (number: number): Move => ({ suppose: { at: "cell-1-2", number } });

/** The 1 and the 2 that go over in 87 + 8 + 7 = 102, and the two places where nothing is lent. */
const over = [fill("carry-3", 1), fill("carry-2", 2)];
const none = [fill("carry-3", 0), fill("carry-2", 0)];
const [a, b] = ["cell-1-2", "cell-1-1"];
/** 87 as the child puts it in, each digit by the lower cell of its letter. */
const whole = [fill("cell-2-1", 8), fill("cell-3-1", 7)];
// Step 4 by way of its wrong states: 78; the 8 with every other digit for B; the 8 alone and the 7
// alone; the small numbers taken off, one, the other and both.
const tried = [
  fill(a, 7),
  fill(b, 8),
  fill(a, 8),
  ...[0, 1, 2, 3, 4, 5, 6, 9].map((digit) => fill(b, digit)),
  take(b, 9),
  fill(b, 7),
  take(a, 8),
  fill("cell-2-1", 8),
  take("carry-3", 1),
  take("carry-2", 2),
  fill("carry-3", 1),
  fill("carry-2", 2),
];
const difference = [
  ...none,
  fill(a, 5),
  fill("cell-3-3", 2),
  fill("cell-3-2", 3),
  fill("cell-3-1", 0),
];

interface Step {
  readonly scene: Name;
  readonly moves: readonly Move[];
  readonly hidden?: readonly string[];
  readonly options?: readonly Move[];
}

const steps: readonly Step[] = [
  { scene: "riddle", moves: [] },
  { scene: "key", moves: [] },
  { scene: "key", moves: over },
  { scene: "key", moves: [...over, ...whole] },
  { scene: "fork", moves: none, hidden: ["box"], options: [suppose(3), suppose(5)] },
  { scene: "fork", moves: difference, hidden: ["box"] },
  { scene: "box", moves: [] },
  { scene: "box", moves: [fill(a, 6)] },
];

// The four tasks of Сам, each filled as a child works it out, a letter by one of its cells, and
// whether the last state meets the goal.
const own: readonly (readonly [string, readonly Tapped[], boolean])[] = [
  ["pumpkins", [fill("cell-2-1", 7), fill("carry-2", 1), fill("cell-1-3", 4)], true],
  ["magnet", [fill("cell-2-2", 7), fill("cell-2-1", 3), fill("cell-1-1", 8)], true],
  ["party-stars", [fill("cell-2-2", 1), fill("cell-1-2", 5), fill("carry-2", 1)], false],
  ["board", [fill("cell-3-3", 1), fill("cell-1-2", 2), fill("cell-1-1", 0)], false],
];

/** The parts a tap on a place and then on a digit of the box makes a fill or a take by. */
const tapsOf = (moves: readonly Tapped[]): string[] =>
  moves.flatMap((move) => {
    const { at, number } = "fill" in move ? move.fill : move.take;
    return [at, `box-${number}`];
  });

describe.each(engines())("grade 5's lesson of digits on sums in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn } = scenarios("sums", engine, "keys");
  /** Where each place and column stands, the box of digits apart. */
  const column = async () =>
    [...(await parts(tab()))]
      .filter(([id]) => /^(cell|carry|column)-/.test(id))
      .map(([id, { x, y }]) => [id, x, y]);

  test("lays the lesson's stages by view and its number by taps", longest, async () => {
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

    // Загадка: the guess 4, let go, then 9.
    await hinted("cell-1-2");
    await taps(["box-4", "box-4", "box-9"], [{ choose: 4 }, { choose: 4 }, { choose: 9 }]);

    // Ключ, steps 1 to 3: picks and rings of the sheet's; a digit with no place plays nothing.
    await go(1);
    const laid = await column();
    await hinted("cell-1-2");
    await hinted("cell-3-1", "cell-1-1");
    await taps(["box-8"], []);
    expect(await words(".bar-said")).toBe("Tap a place first, then a digit.");

    // Step 4: the small numbers laid, the letters filled by way of the wrong states.
    await go(2);
    expect(await column()).toEqual(laid);
    await hinted("cell-3-1");
    expect(met()).toBe(false);
    await taps(tapsOf(tried), tried);
    expect(state.filled).toEqual({
      "carry-3": 1,
      "carry-2": 2,
      "cell-1-2": 8,
      "cell-1-1": 7,
      "cell-2-1": 8,
      "cell-3-1": 7,
    });
    expect(met()).toBe(true);

    // Step 5 keeps the number.
    await go(3);
    expect(await column()).toEqual(laid);
    await hinted("cell-1-2", "cell-1-1");

    // Развилка: 3 works out 212 and 5 230, the B in both rows and three digits under the line; the
    // scene has no goal, so nothing is ringed.
    await go(4);
    const fork = await column();
    expect((await parts(tab())).has("box")).toBe(false);
    await hinted("cell-1-3");
    for (const option of [0, 1]) {
      await go(4, option);
      expect(await drawn("text.number.supposed"), String(option)).toBe(5);
      expect(await drawn("polygon.mark.break"), String(option)).toBe(0);
      expect(await column()).toEqual(fork);
    }
    await go(5);
    expect(await drawn("text.number.supposed")).toBe(0);
    expect(await column()).toEqual(fork);
    await hinted("cell-1-3");

    // Шкатулка: the riddle again, and its 6 in both places of the letter.
    await go(6);
    await hinted("cell-1-2");
    await go(7);
    expect(state.filled).toEqual({ "cell-1-2": 6, "cell-2-1": 6 });
    expect(met()).toBe(true);

    expect((await states()).map((m) => m.params)).toEqual(told);
  });

  test("fills each task of Сам by taps on a phone's panel, in Russian", slow, async () => {
    for (const [task, moves, meets] of own) {
      const scene = vectorScene("sums", `digits-5-${task}`);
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
      expect(sums.meets(read, (expected.at(-1) as Reported<State>).state), task).toBe(meets);
    }
  });
});
