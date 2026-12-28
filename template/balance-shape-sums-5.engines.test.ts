// Grade 5's lesson of shape sums on the panel of balance, in the engines, as the platform's host plays
// it: the key's four rows of letters tapped into the new row, shared by its button, which the step
// before hides, and a row taken off the share, no part of the task's moving, then a letter's number
// with no row taken off; the fork's options, what one of each comes to supposed at the "?" and held
// against the new row, and one thing's number; the riddle's rows again, added; and the panel within a
// phone's sheet, every target of a finger's size, in both languages. Every state is held to what the
// kind's rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { balance } from "../kinds/balance/index.ts";
import type { Move } from "../kinds/balance/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { longest, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("balance", `shape-sums-5-${name}`);
const [riddle, sum, key, letter, last, fork, pencil, both3, box] = [
  scene("riddle"),
  scene("key-three-of-each"),
  scene("key"),
  scene("key-one-letter"),
  scene("key-x-alone"),
  scene("fork"),
  scene("fork-pencil"),
  scene("box-three-of-each"),
  scene("box"),
];
const own = [
  "buttons-in-three-jars",
  "honey-on-both-pans",
  "two-long-paper-strips",
  "three-bills-at-toy-stall",
].map((name) => scene(`box-${name}`));

const numbers = (of: unknown) =>
  (of as { readonly box: readonly number[] }).box.map((n) => `number-${n}`);
const join = (row: number): Move => ({ join: row });
const every = [1, 2, 3, 4].map(join);
const both = [join(1), join(2)];
const share: Move = { share: true };
const supposed = (together: number): Move => ({ suppose: { together } });

describe.each(engines())("grade 5's lesson of shape sums on balance in %s", (engine) => {
  const { tab, open, reply, states, view, drawn, tapOn, words } = scenarios(
    "balance",
    engine,
    "keys",
  );

  // The task's rows and the place of the new one: what stands still, whatever is in it.
  const still = async () =>
    [...(await parts(tab()))].filter(([id]) => /^row-[1-4]\b|^sum$/.test(id));

  test(
    "adds every row, shares the sum and takes a row off it by taps, no part of the task's moving",
    longest,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: { riddle, sum, key, letter, last, fork, pencil, both: both3, box },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "sum", moves: [], hidden: [...numbers(sum), "share"] },
            { scene: "key", moves: every, hidden: numbers(key) },
            { scene: "key", moves: [...every, share], hidden: ["share"] },
            { scene: "letter", moves: [...every, share] },
            { scene: "last", moves: [...every, share], hidden: ["share"] },
            {
              scene: "fork",
              moves: both,
              hidden: numbers(fork),
              fork: [
                { option: 0, move: supposed(75) },
                { option: 1, move: supposed(50) },
                { option: 2, move: supposed(10) },
              ],
            },
            { scene: "pencil", moves: [...both, share], hidden: ["share"] },
            { scene: "both", moves: [], hidden: [...numbers(both3), "share"] },
            { scene: "box", moves: both, hidden: ["share"] },
          ],
        },
      });
      await tapOn("number-9");

      // Key, step 1: the four rows, one let go and tapped again.
      await view({ step: 1 });
      expect(await words("text.sum-words")).toBe("the added rows go here");
      const empty = new Map(await still());
      await tapOn("row-1", "row-2", "row-3", "row-2", "row-2", "row-4");
      expect(await drawn("circle.row-badge")).toBe(4);
      for (const [id, place] of await still()) expect(place, id).toEqual(empty.get(id));

      // Step 2: the share, given back and taken again; step 3, its number.
      await view({ step: 2 });
      await tapOn("share", "share", "share");
      expect(await drawn("rect.pill.halve.done")).toBe(1);
      const shared = await parts(tab());
      expect([shared.has("sum-left-4"), shared.has("sum-left-5")]).toEqual([true, false]);
      await view({ step: 3 });
      await tapOn("number-84");

      // Step 4: the first row off the share leaves k alone.
      await view({ step: 4 });
      await tapOn("row-1");
      expect(await drawn("circle.row-badge.off")).toBe(1);
      expect((await parts(tab())).has("sum-left-2")).toBe(false);
      await tapOn("number-24");
      for (const [id, place] of await still()) expect(place, id).toEqual(empty.get(id));

      // Step 5: x, by its number alone, no row taken off.
      await view({ step: 5 });
      await tapOn("number-24", "number-18");
      for (const [id, place] of await still()) expect(place, id).toEqual(empty.get(id));

      // The fork: 75 and 10 of one of each do not make the 150 of three; 50 does.
      await view({ step: 6 });
      for (const [option, broken] of [1, 0, 1].entries()) {
        await view({ step: 6, option });
        expect(await drawn("rect.mark.break"), String(option)).toBe(broken);
        expect(await drawn("rect.mark.supposed"), String(option)).toBe(1);
        expect(await drawn("text.row-note"), String(option)).toBe(1 + broken);
      }

      // Then a pencil's number; and the Box: the riddle's rows added, and x + y.
      await view({ step: 7 });
      await tapOn("number-50", "number-20");
      await view({ step: 8 });
      await tapOn("row-2", "row-1");
      expect(await drawn("circle.row-badge")).toBe(2);
      await view({ step: 9 });
      await tapOn("number-27", "number-9");

      const [guess, adds, shares, off, alone, tried, one, adds2, again] = [
        sceneOf(balance, riddle),
        sceneOf(balance, sum),
        sceneOf(balance, key),
        sceneOf(balance, letter),
        sceneOf(balance, last),
        sceneOf(balance, fork),
        sceneOf(balance, pencil),
        sceneOf(balance, both3),
        sceneOf(balance, box),
      ];
      const end = (of: typeof guess, moves: readonly Move[]) => statesOf(balance, of, moves).at(-1);
      const from = (of: typeof guess, moves: readonly Move[], count: number) =>
        statesOf(balance, of, moves).slice(-count);
      const sent = (await states()).map((m) => (m.params as { state: unknown }).state);
      expect(sent).toEqual([
        ...statesOf(balance, guess, [{ choose: 9 }]),
        balance.start(adds),
        ...statesOf(balance, adds, [1, 2, 3, 2, 2, 4].map(join)),
        ...from(shares, [...every, share, share, share], 4),
        // Step 3 opens on the state the taps left, which is sent no more.
        end(shares, [...every, share, { choose: 84 }]),
        ...from(off, [...every, share, join(1), { choose: 24 }], 3),
        ...from(alone, [...every, share, { choose: 24 }, { choose: 18 }], 3),
        end(tried, both),
        ...[75, 50, 10].map((n) => end(tried, [...both, supposed(n)])),
        ...from(one, [...both, share, { choose: 50 }, { choose: 20 }], 3),
        balance.start(adds2),
        ...statesOf(balance, adds2, [join(2), join(1)]),
        ...from(again, [...both, { choose: 27 }, { choose: 9 }], 3),
      ]);
    },
  );

  const frame = async () =>
    (await tab().locator("#widget iframe").boundingBox()) ?? { x: 0, width: 0, height: 0 };

  test(
    "keeps a phone's sheet and a finger's targets, and says in Russian why a tap is refused",
    slow,
    async () => {
      for (const [given, most] of [
        [key, 360],
        [last, 330],
        [fork, 260],
        [pencil, 260],
        [box, 260],
        [riddle, 260],
        ...own.map((task) => [task, 310] as const),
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
            if (/^number-|^share$|^row-\d+$/.test(id)) {
              expect(Math.min(width, high), id).toBeGreaterThanOrEqual(24);
            }
          }
        }
      }
      await open({ mode: "grown_up", language: "ru", scene: key });
      expect(await words("text.halve-words")).toBe("Поделить");
      await tapOn("row-1", "share");
      expect(await words(".status")).toContain("делить нечего");
      await tapOn("row-2", "share");
      expect(await words(".status")).toContain("не всех поровну");
      const [half] = await reply({ version: 2, batch: 1 }, [{ handle: "halve" }]);
      expect(half?.result).toEqual({ outcome: "refused", version: 2, reason: "op-not-in-scene" });
      const [told] = await reply({ version: 2, batch: 2 }, [{ handle: "show_answer" }]);
      expect(told?.result).toEqual({ outcome: "done", version: 2 });
    },
  );
});
