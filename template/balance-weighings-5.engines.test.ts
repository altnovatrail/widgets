// Grade 5's lesson of weighings on the panel of balance, in the engines, as the platform's host plays
// it: six rings, one of another weight and nobody knows which way; what each can still be written under
// it, which a step hides; the weighings a scene gives, a tilt and a level, each weighed on; the fork's
// options, each played as its first weighing; and the panel within a phone's sheet, every ring of a
// finger's size, in both languages. Every state is held to what the kind's rules give in Node, and
// every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { balance } from "../kinds/balance/index.ts";
import type { Move } from "../kinds/balance/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { longest, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("balance", `weighings-5-${name}`);
const [riddle, key, tilted, fork] = [
  scene("riddle"),
  scene("key"),
  scene("key-tilted"),
  scene("fork"),
];

const weigh: Move = { weigh: true };
const lay = (left: number[], right: number[]): Move => ({ weigh: { left, right } });
/** Rings put by taps, each on the pan with fewer, from empty pans or pans just weighed. */
const taps = (...ns: readonly number[]): Move[] =>
  ns.map((put, i) => ({ put, on: i % 2 === 0 ? "left" : "right" }));
const things = (...ns: readonly number[]) => ns.map((n) => `thing-${n}`);
const firsts = [lay([1, 2, 3], [4, 5, 6]), lay([1, 2, 3, 4, 5], [6, 7, 8, 9, 10]), lay([1], [2])];

describe.each(engines())("grade 5's lesson of weighings on balance in %s", (engine) => {
  const { tab, open, states, view, drawn, tapOn, words } = scenarios("balance", engine);
  const marks = (kind: string) => drawn(`text.mark-words.${kind}`);
  // What stands still whatever is weighed: the things' room, the balance and the log.
  const still = async () =>
    [...(await parts(tab()))].filter(([id]) => /^(beside|b1|log-\d)$/.test(id));

  test(
    "weighs rings that may be lighter or heavier by taps, each marked by what it can still be",
    longest,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: { key, tilted, fork },
          steps: [
            { scene: "key", moves: [] },
            { scene: "key", moves: [lay([1, 2], [3, 4])], hidden: ["marks"] },
            { scene: "tilted", moves: [] },
            {
              scene: "fork",
              moves: [],
              fork: firsts.map((move, option) => ({ option, move })),
            },
          ],
        },
      });
      // Two against two: level, and the two beside can still be either.
      expect(await marks("either")).toBe(6);
      const empty = new Map(await still());
      await tapOn(...things(1, 3, 2, 4), "weigh");
      expect(await words("text.log-words")).toBe("Level");
      expect([await marks("either"), await marks("cleared")]).toEqual([2, 4]);

      // The next step asks what can still be the one, its words hidden and their room kept.
      await view({ step: 1 });
      expect(await drawn("text.mark-words")).toBe(0);
      for (const [id, place] of await still()) expect(place, id).toEqual(empty.get(id));
      await tapOn(...things(5, 1, 6, 2), "weigh");
      expect(await drawn("text.log-words")).toBe(2);

      // The other answer, given: the two of the lower pan against each other stand level.
      await view({ step: 2 });
      expect([await marks("heavier"), await marks("lighter")]).toEqual([2, 2]);
      await tapOn(...things(1, 2), "weigh");
      expect(await words(".status")).toBe("Level.");
      expect([await marks("lighter"), await marks("cleared")]).toEqual([2, 4]);

      // The fork: three against three level, five against five tip, one against one level.
      await view({ step: 3 });
      for (const [option, answer] of ["Level", "The left pan is lower", "Level"].entries()) {
        await view({ step: 3, option });
        expect(await words("text.log-words"), String(option)).toBe(answer);
      }

      const [whole, given, tried] = [key, tilted, fork].map((s) => sceneOf(balance, s));
      if (!whole || !given || !tried) throw new Error("a scene is missing");
      const first = lay([1, 2], [3, 4]);
      const sent = (await states()).map((m) => (m.params as { state: unknown }).state);
      expect(sent).toEqual([
        ...statesOf(balance, whole, [...taps(1, 3, 2, 4), weigh]),
        // The step opens on the weighing the learner made: its state stands and is sent no more.
        ...statesOf(balance, whole, [first, ...taps(5, 1, 6, 2), weigh]).slice(1),
        balance.start(given),
        ...statesOf(balance, given, [...taps(1, 2), weigh]),
        balance.start(tried),
        ...firsts.map((move) => statesOf(balance, tried, [move])[0]),
      ]);
    },
  );

  const frame = async () =>
    (await tab().locator("#widget iframe").boundingBox()) ?? { x: 0, width: 0, height: 0 };

  test(
    "keeps a phone's sheet, every ring of a finger's size in it, in both languages",
    slow,
    async () => {
      for (const [given, most] of [
        [riddle, 350],
        [key, 400],
        [tilted, 400],
        [fork, 400],
      ] as const) {
        for (const language of ["en", "ru"]) {
          await open({ scene: given, mode: "child", language });
          const { width: laid } = await frame();
          await frameWidth(tab(), "298px");
          await quiet(tab());
          const { x: from, width: wide, height } = await frame();
          expect(wide).toBe(298);
          // The host lays the height at its own width, by the ratio of the size the widget sends.
          expect((height * wide) / laid).toBeLessThanOrEqual(most);
          for (const [id, { x, width, height: high }] of await parts(tab())) {
            expect(x, id).toBeGreaterThanOrEqual(from);
            expect(x + width, id).toBeLessThanOrEqual(from + wide);
            if (/^thing-|^weigh$/.test(id)) {
              expect(Math.min(width, high), id).toBeGreaterThanOrEqual(24);
            }
          }
        }
      }
    },
  );
});
