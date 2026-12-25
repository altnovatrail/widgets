// Grade 4's lesson of digits on the number of digit cards of sums, in the engines, as the
// platform's host plays it: its stages laid by view, no place moving between them; the riddle's
// guess chosen and let go; the key's number for each card that may stand last, the 2 by the
// suppositions of a first card, the 8 filled by taps to the very state the step expects, by way of
// each wrong state it names, and the two numbers laid in turn in the same places; the fork's three
// last cards played out, the even one ringed; the last stage's number finished by way of its wrong
// ones, a 0 tapped into the first place refused with the widget's words; and the lesson's four
// tasks of Сам laid by taps on a phone's panel to a state that meets each one's goal. Every state
// is held to what the kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { sums } from "../kinds/sums/index.ts";
import type { Move, Scene, State } from "../kinds/sums/kind.ts";
import { engines, parts, played, quiet } from "./harness.ts";
import {
  at,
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
  riddle: vectorScene("sums", "digits-4-riddle"),
  key: vectorScene("sums", "digits-4-key"),
  fork: vectorScene("sums", "digits-4-fork"),
  box: vectorScene("sums", "digits-4-box"),
};
type Name = keyof typeof given;

const fill = (place: number, number: number): Move => ({ fill: { at: `place-${place}`, number } });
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
  { scene: "key", moves: [fill(1, 2)], options: [suppose(4, 5), suppose(4, 9), suppose(4, 8)] },
  { scene: "key", moves: [fill(1, 8)] },
  { scene: "key", moves: [], options: [suppose(1, 2), suppose(1, 8)] },
  { scene: "fork", moves: [], options: [suppose(1, 7), suppose(1, 2), suppose(1, 5)] },
  { scene: "fork", moves: [fill(1, 5)] },
  { scene: "box", moves: [] },
  { scene: "box", moves: [fill(1, 4)] },
];

/** The fills of a number, from its first place. */
const laid = (number: number): Move[] =>
  Array.from(String(number), (digit, i) => fill(4 - i, Number(digit)));

// The wrong states of the key's third step and of Шкатулка's second, each a whole number, laid over
// the one before it card by card; then the number the step expects.
const eight = [2589, 2958, 5298, 5928, 5892, 2598];
const four = [3470, 3047, 3704, 7034, 7304, 3074];

// The four tasks of Сам, each laid as a child works it out: its last card first.
const own: readonly (readonly [string, number])[] = [
  ["digits-4-robot-beeps", 2685],
  ["digits-4-candle-boxes", 3780],
  ["digits-4-game-box", 8334],
  ["digits-4-kite", 8650],
];

/** The parts a tap on a place and then on a card of the box makes a fill by. */
const tapsOf = (moves: readonly Move[]): string[] =>
  moves.flatMap((move) => ("fill" in move ? [move.fill.at, `box-${move.fill.number}`] : []));

/**
 * The fills that make of the cards a state holds another number, from its first place, a card
 * already in its place left there, as a tap on it again would take it off.
 */
const toward = (read: Scene, from: State, number: number): Move[] => {
  let state = from;
  return laid(number).filter((move) => {
    const { at: place, number: digit } = (move as { fill: { at: string; number: number } }).fill;
    if (state.filled?.[place] === digit) return false;
    state = played(sums, read, state, move, at(0));
    return true;
  });
};

describe.each(engines())("grade 4's lesson of digits on sums in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn } = scenarios("sums", engine, "keys");
  const places = async () => {
    const all = await parts(tab());
    return ["place-4", "place-3", "place-2", "place-1"].map((id) => all.get(id));
  };

  test(
    "lays the lesson's stages by view, its numbers by suppositions, and the states its steps expect",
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
        const read = sceneOf(sums, given[name]);
        const now = reports(sums, read, state, version(), moves);
        told.push(...now);
        state = now.at(-1)?.state ?? state;
      };
      const filled = async (number: number) => {
        const moves = toward(sceneOf(sums, given[name]), state, number);
        await taps(tapsOf(moves), moves);
        expect([4, 3, 2, 1].map((n) => state.filled?.[`place-${n}`]).join("")).toBe(String(number));
      };
      let hints = 0;
      const hinted = async (part: string) => {
        hints += 1;
        expect(await hint([part], version(), hints)).toEqual({
          outcome: "done",
          version: version(),
        });
      };

      // Загадка: the guess 0 chosen and let go, then 4 in its place.
      await hinted("place-1");
      await taps(["box-0", "box-0", "box-4"], [choose(0), choose(0), choose(4)]);
      const laidAt = await places();

      // Ключ, step 1: the marks are the sheet's; a card with no place plays nothing, and says so.
      await go(1);
      await hinted("place-1");
      await taps(["box-2"], []);
      expect(await words(".bar-said")).toBe("Tap a place first, then a card.");
      expect(await places()).toEqual(laidAt);

      // Step 2: round the 2 laid last, each first card with the two cards left, faded.
      await go(2);
      await hinted("place-4");
      for (const option of [0, 1, 2]) {
        await go(2, option);
        expect(await drawn("text.number.supposed"), String(option)).toBe(3);
        expect(await drawn("rect.mark.break"), String(option)).toBe(0);
      }

      // Step 3: the 8 last, each wrong number laid, then 2598.
      await go(3);
      await hinted("place-4");
      for (const number of eight) {
        await filled(number);
      }
      expect(state.chosen).toBeNull();

      // Step 4: the two numbers in the same places, neither ringed.
      await go(4);
      await hinted("place-4");
      for (const option of [0, 1]) {
        await go(4, option);
        expect(await drawn("text.number.supposed"), String(option)).toBe(4);
        expect(await drawn("rect.mark.break"), String(option)).toBe(0);
      }
      expect(await places()).toEqual(laidAt);

      // Развилка: 8527 and 8725 odd, 8752 with its last place ringed; then the 5 laid.
      await go(5);
      await hinted("box");
      for (const [option, rings] of [0, 1, 0].entries()) {
        await go(5, option);
        expect(await drawn("text.number.supposed"), String(option)).toBe(4);
        expect(await drawn("rect.mark.break"), String(option)).toBe(rings);
      }
      await go(6);
      expect(await drawn("text.number.supposed")).toBe(0);
      await hinted("place-3");

      // Шкатулка: the cards again, then the number round the 4, a 0 refused in the first place.
      await go(7);
      await hinted("place-1");
      await go(8);
      await hinted("place-4");
      await taps(["place-4", "box-0"], []);
      expect(await words(".bar-said")).toBe("A number does not start with 0.");
      await tapOn("place-4");
      for (const number of four) {
        await filled(number);
      }
      expect(await places()).toEqual(laidAt);

      expect((await states()).map((m) => m.params)).toEqual(told);
    },
  );

  test(
    "lays each task of Сам by taps on a phone's panel to a state that meets its goal",
    slow,
    async () => {
      for (const [name, number] of own) {
        const scene = vectorScene("sums", name);
        await open({ scene, mode: "child" });
        await frameWidth(tab(), "298px");
        await quiet(tab());
        const [first, second, third, last] = laid(number) as [Move, Move, Move, Move];
        const moves = [last, first, second, third];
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
