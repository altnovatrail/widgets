// Grade 3's lesson of digits on the number of digit cards of sums, in the engines, as the
// platform's host plays it: the lesson's stages laid by view, each hint of its data a call of
// highlight on its step's part; the riddle's guess chosen and let go; the key's cards hidden on its
// first step and laid again with no place moving, its last place filled by taps to the very state
// the step expects, by way of each wrong state it names, a 0 tapped into the first place refused
// with the widget's words; the fork's three first cards played out as suppositions, the rest of the
// number laid with each, the 0 first ringed; the last stage's number finished by way of its wrong
// ones; and the lesson's four tasks of Сам laid by taps on a phone's panel to a state that meets
// each one's goal, two cards alike among them. Every state is held to what the kind's rules give in
// Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { sums } from "../kinds/sums/index.ts";
import type { Move, State } from "../kinds/sums/kind.ts";
import { engines, parts, played, quiet } from "./harness.ts";
import {
  at,
  longest,
  type Reported as Report,
  reports,
  scenarios,
  sceneOf,
  slow,
  vectorScene,
} from "./scenarios.engines.ts";

// The lesson's scenes: the riddle, the same cards with no choice of a card for Шкатулка, the key
// and the fork.
const given = {
  riddle: vectorScene("sums", "digits-3-riddle"),
  key: vectorScene("sums", "digits-3-key"),
  fork: vectorScene("sums", "digits-3-fork"),
  box: vectorScene("sums", "digits-3-box"),
};

const fill = (place: 1 | 2 | 3, number: number): Move => ({
  fill: { at: `place-${place}`, number },
});
const choose = (number: number): Move => ({ choose: number });

// What the views of the key's steps 3 and 4 lay, and of the second steps of the fork and Шкатулка.
const hundreds = [fill(3, 1)];
const tens = [...hundreds, fill(2, 0)];
const five = [fill(3, 5)];
// Step 4: 7 in the ones, 107; the 0 moved there, the tens left empty, and back; then 4.
const ones = [fill(1, 7), fill(1, 0), fill(2, 0), fill(1, 4)];
// Шкатулка: the 2 last with no tens; 9 in the tens, 592; the 2 there, the ones empty; 7 last, 527;
// 7 in the tens, the ones empty; then the 2.
const rest = [fill(1, 2), fill(2, 9), fill(2, 2), fill(1, 7), fill(2, 7), fill(1, 2)];
// The fork's options: 6 lays 605, 5 lays 509, which is the answer, and 0 lays 059.
const options: readonly Move[] = [6, 5, 0].map((number) => ({
  suppose: { at: "place-3", number },
}));

// The four tasks of Сам, each laid as a child works it out, from the first place; the twin card of
// the toy car's 6 stays in the box.
const own: readonly (readonly [string, readonly Move[]])[] = [
  ["digits-3-game-score", [fill(3, 8), fill(2, 6), fill(1, 5)]],
  ["digits-3-tree-house", [fill(3, 4), fill(2, 0), fill(1, 7)]],
  ["digits-3-toy-street", [fill(3, 8), fill(2, 4), fill(1, 7)]],
  ["digits-3-toy-car", [fill(3, 6), fill(2, 0), fill(1, 1)]],
];

type Reported = Report<State>;

/** The parts a tap on a place and then on a card of the box makes a fill by. */
const tapsOf = (moves: readonly Move[]): string[] =>
  moves.flatMap((move) => ("fill" in move ? [move.fill.at, `box-${move.fill.number}`] : []));

describe.each(engines())("grade 3's lesson of digits on sums in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn } = scenarios("sums", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  const last = async () =>
    JSON.stringify(((await states()).at(-1)?.params as { state?: unknown } | undefined)?.state);
  const laid = async () => {
    const all = await parts(tab());
    return ["place-3", "place-2", "place-1"].map((id) => all.get(id));
  };

  test(
    "lays the lesson's stages by view, its hints as highlights, the fork's numbers, and the states its steps expect",
    longest,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: ["box"] },
            { scene: "key", moves: [] },
            { scene: "key", moves: hundreds },
            { scene: "key", moves: tens },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "fork", moves: five },
            { scene: "box", moves: [] },
            { scene: "box", moves: five },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "sums", version: 0 });

      // Загадка: its hint on the ones; the learner guesses 2, the one even card, and lets it go.
      expect(await hint(["place-1"], 0, 1)).toEqual(done(0));
      await tapOn("box-2", "box-2");

      // Ключ, step 1: the three places alone, the first on the left; its hint rings the ones.
      await view({ step: 1 });
      const places = await laid();
      expect((await parts(tab())).has("box")).toBe(false);
      expect(places[0]?.x).toBeLessThan(places[1]?.x as number);
      expect(await hint(["place-1"], 3, 2)).toEqual(done(3));
      expect(await drawn("rect.mark.highlight")).toBe(1);

      // Steps 2 and 3: the cards under the places, none of which moved; the 1 laid by view.
      await view({ step: 2 });
      expect((await parts(tab())).has("box-4")).toBe(true);
      expect(await laid()).toEqual(places);
      expect(await hint(["place-3"], 3, 3)).toEqual(done(3));
      await view({ step: 3 });
      expect(await hint(["place-2"], 4, 4)).toEqual(done(4));
      expect(await laid()).toEqual(places);

      // Step 4: a card before a place plays nothing and says what to tap first, and a 0 goes into no
      // first place; then the ones, by way of each wrong state.
      await view({ step: 4 });
      expect(await hint(["place-1"], 5, 5)).toEqual(done(5));
      await tapOn("box-4");
      expect(await words(".bar-said")).toBe("Tap a place first, then a card.");
      await tapOn("place-3", "box-0");
      expect(await words(".bar-said")).toBe("A number does not start with 0.");
      await tapOn("place-3");
      await tapOn(...tapsOf(ones));
      expect(await last()).toBe('{"filled":{"place-3":1,"place-2":0,"place-1":4},"chosen":null}');
      expect(await laid()).toEqual(places);

      // Развилка: each option lays its card and the rest of its number, faded; the 0 rings its place.
      await view({ step: 5 });
      expect(await hint(["box"], 10, 6)).toEqual(done(10));
      for (const [option, rings] of [
        [0, 0],
        [1, 0],
        [2, 1],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn("text.number.supposed"), String(option)).toBe(3);
        expect(await drawn("rect.mark.break"), String(option)).toBe(rings);
      }
      await view({ step: 6 });
      expect(await drawn("text.number.supposed")).toBe(0);
      expect(await hint(["place-1"], 14, 7)).toEqual(done(14));

      // Шкатулка: the cards again, then the number finished round the 5.
      await view({ step: 7 });
      expect(await hint(["place-1"], 15, 8)).toEqual(done(15));
      await view({ step: 8 });
      await tapOn(...tapsOf(rest));
      expect(await last()).toBe('{"filled":{"place-3":5,"place-2":7,"place-1":2},"chosen":null}');

      const read = (name: keyof typeof given) => sceneOf(sums, given[name]);
      const standing = (name: keyof typeof given, moves: readonly Move[]) =>
        moves.reduce<State>(
          (state, move, i) => played(sums, read(name), state, move, at(i)),
          sums.start(read(name)),
        );
      const step = (
        name: keyof typeof given,
        version: number,
        n: number,
        moves: readonly Move[],
      ) => ({
        version,
        state: standing(name, moves),
        event: { by: "walkthrough", step: n },
      });
      const from = (
        name: keyof typeof given,
        version: number,
        shown: readonly Move[],
        moves: readonly Move[],
      ): Reported[] => reports(sums, read(name), standing(name, shown), version, moves);
      expect((await states()).map((m) => m.params)).toEqual([
        ...from("riddle", 0, [], [choose(2), choose(2)]),
        step("key", 3, 1, []),
        // Step 2 lays the state that stands, so its version stays.
        step("key", 4, 3, hundreds),
        step("key", 5, 4, tens),
        ...from("key", 5, tens, ones),
        step("fork", 10, 5, []),
        ...options.map((move, option) => ({
          version: 11 + option,
          state: standing("fork", [move]),
          event: { by: "walkthrough", step: 5, option },
        })),
        step("fork", 14, 6, five),
        step("box", 15, 7, []),
        step("box", 16, 8, five),
        ...from("box", 16, five, rest),
      ]);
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
        expect(sums.meets(read, (expected.at(-1) as Reported).state), name).toBe(true);
      }
      // The toy car's other 6 is a card of its own, still to lay.
      expect((await parts(tab())).get("box-6-2")).toBeDefined();
    },
  );
});
