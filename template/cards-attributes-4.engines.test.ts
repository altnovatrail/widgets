// Grade 4's lesson of signs on three circles of cards, in the engines, as the platform's host plays
// it: the stages laid by view, each hint of its data a call of highlight on its step's part; the
// key's parts filled from the middle outwards by taps, by way of each wrong state, the numbers its
// forks try written by the view while the row of numbers is hidden, and no part of the circles
// moving between its two scenes; the fork's three ways, each with the totals it breaks; the three
// tasks of Recognize, which take no tap of the widget's; the last stage's two parts filled by way of
// the wrong ones; and the riddle's options in sight on a page's panel and the four tasks of Сам laid
// on a phone's, where a tap makes no move. Every state is held to what the kind's rules give in
// Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { things as cards } from "../kinds/cards/index.ts";
import type { Move, State } from "../kinds/cards/kind.ts";
import type { Scene } from "../kinds/cards/scene.ts";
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

const given = {
  riddle: vectorScene("cards", "attributes-4-riddle"),
  key: vectorScene("cards", "attributes-4-key"),
  key_own: vectorScene("cards", "attributes-4-key-own"),
  fork: vectorScene("cards", "attributes-4-fork"),
  recog: vectorScene("cards", "attributes-4-recog"),
  box: vectorScene("cards", "attributes-4-box"),
};
type Name = keyof typeof given;

const middle = "in-1-2-3";
const fill = (slot: "in-1" | "in-1-2" | "in-1-3" | typeof middle, number: number): Move => ({
  fill: { at: slot, number },
});
/** The ways the fork's options lay: 27, 32 and 44 children. */
const ways = ((sceneOf(cards, given.fork) as Scene).circles?.suppose ?? []).map(
  (suppose): Move => ({ suppose }),
);

// What the views of the key's steps lay, and the numbers the tutor's panel offers on steps 3 and 5;
// 19 of step 3 has words alone, as the row of numbers has none.
const six = [fill(middle, 6)];
const seven = [...six, fill("in-1-2", 7)];
const four = [...seven, fill("in-1-3", 4)];
const pair = [fill("in-1-2", 7), fill("in-1-2", 13)];
const own = [6, 12, 18].map((n) => fill("in-1", n));
// The taps' numbers: each its wrong states write, then the right one.
const first = [13, 10, 6].map((n) => fill(middle, n));
const last4 = [10, 13, 6, 7, 4].map((n) => fill("in-1-3", n));
const kites = [fill(middle, 14), fill(middle, 6), ...[14, 20, 8].map((n) => fill("in-1-2", n))];
const tasks = ["one-thing-each", "honey-and-seeds", "roll-over", "castle-boat-bird"].map(
  (name) => `attributes-4-${name}`,
);

/** The options of a fork, each its move by its place. */
const picks = (moves: readonly Move[]) => moves.map((move, option) => ({ option, move }));

describe.each(engines())("grade 4's lesson of signs on cards in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn } = scenarios("cards", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  const last = async () =>
    JSON.stringify(((await states()).at(-1)?.params as { state?: unknown } | undefined)?.state);
  /** The parts of the circles and their totals: the row of numbers and the options left out. */
  const circles = async () =>
    new Map([...(await parts(tab()))].filter(([id]) => !/^(box|number-|option-)/.test(id)));

  test(
    "lays the lesson's stages by view, its hints as highlights, the numbers its forks try, and the states its steps expect",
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
            { scene: "key", moves: six, hidden: ["box"], fork: picks(pair) },
            { scene: "key", moves: seven },
            { scene: "key_own", moves: four, hidden: ["box"], fork: picks(own) },
            { scene: "fork", moves: [], fork: picks(ways) },
            { scene: "fork", moves: ways.slice(0, 1) },
            { scene: "recog", moves: [] },
            { scene: "box", moves: [] },
            { scene: "box", moves: [fill(middle, 6), fill("in-1-2", 8)], hidden: ["box"] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cards", version: 0 });

      // The riddle: its hint the total of the two; the guess the whole pair.
      expect(await hint(["total-1"], 0, 1)).toEqual(done(0));
      await tapOn("option-14");

      // Step 1: the circles with no number to tap; the hint rings the three circles.
      await view({ step: 1 });
      const stood = await circles();
      expect((await parts(tab())).size).toBe(stood.size);
      expect(await hint(["circle-1", "circle-2", "circle-3"], 2, 2)).toEqual(done(2));

      // Step 2: the row of numbers comes under the circles; the middle filled by way of the wrong.
      await view({ step: 2 });
      expect(await circles()).toEqual(stood);
      expect(await hint(["total-3"], 2, 3)).toEqual(done(2));
      await tapOn("number-6");
      expect(await words("p.bar-said")).toBe("Tap a part first.");
      await tapOn(middle, "number-13", middle, "number-10", "number-6");
      expect(await last()).toBe('{"chosen":[],"filled":{"in-1-2-3":6}}');

      // Step 3: a number picked is written above the middle, though the row that holds it is hidden.
      await view({ step: 3 });
      expect(await circles()).toEqual(stood);
      for (const option of [1, 0]) await view({ step: 3, option });
      expect(await last()).toBe('{"chosen":[],"filled":{"in-1-2":7,"in-1-2-3":6}}');

      // Step 4: the last part, each number its wrong states name, then the right one.
      await view({ step: 4 });
      const at4 = (await states()).length;
      await tapOn("in-1-3", "number-10", "number-13", "number-6", "number-7", "number-4");
      expect((await states()).length).toBe(at4 + last4.length);
      expect(await last()).toBe('{"chosen":[],"filled":{"in-1-2":7,"in-1-3":4,"in-1-2-3":6}}');

      // Step 5: the circle's own part, on a scene of its own whose circles stand the same.
      await view({ step: 5 });
      expect(await circles()).toEqual(stood);
      for (const option of [0, 2, 1]) await view({ step: 5, option });
      expect(await last()).toBe(
        '{"chosen":[],"filled":{"in-1":12,"in-1-2":7,"in-1-3":4,"in-1-2-3":6}}',
      );

      // The fork: six counts laid by each way, and the totals it breaks: none, one list, all four.
      await view({ step: 6 });
      const tags = [[], ["23, not 18"], ["23, not 18", "20, not 15", "16, not 11", "0, not 7"]];
      for (const [option, said] of tags.entries()) {
        await view({ step: 6, option });
        expect(await drawn("g.supposed"), String(option)).toBe(6);
        expect(await drawn("g.broken"), String(option)).toBe(said.length);
        for (const [i, tag] of said.entries()) {
          const part =
            i < 3
              ? `g.broken[data-part=circle-${i + 1}]`
              : "g.parts-total[data-part=total-1] g.broken";
          expect(await words(`${part} text`), part).toBe(tag);
        }
      }
      await view({ step: 7 });
      expect(await drawn("g.supposed")).toBe(6);
      expect(await drawn("g.broken")).toBe(0);

      // Recognize takes no tap of the widget's: the lesson's marks ring its cards.
      await view({ step: 8 });
      const before = (await states()).length;
      await tapOn("th0", "th1");
      expect((await states()).length).toBe(before);

      // The riddle's circles again, the middle to fill first; then the reason, the row hidden.
      await view({ step: 9 });
      await tapOn(middle, "number-14", "number-6", "in-1-2", "number-14", "number-20", "number-8");
      expect(await last()).toBe('{"chosen":[],"filled":{"in-1-2":8,"in-1-2-3":6}}');
      const filled = await circles();
      await view({ step: 10 });
      expect(await circles()).toEqual(filled);

      const read = (name: Name) => sceneOf(cards, given[name]);
      const standing = (name: Name, moves: readonly Move[]) =>
        moves.reduce<State>(
          (state, move, i) => played(cards, read(name), state, move, at(i)),
          cards.start(read(name)),
        );
      // What the widget reports, its versions counted as they come: a view's state, but for a view
      // that opens on the state its scene stands in, each option of a fork from the view's moves
      // again, and each tap from the state that stands.
      const reported: Report<State>[] = [];
      let on: Name = "riddle";
      const version = () => (reported.at(-1)?.version ?? 0) + 1;
      const viewed = (name: Name, n: number, moves: readonly Move[], option?: number) => {
        const state = standing(name, moves);
        const stands =
          name === on && JSON.stringify(state) === JSON.stringify(reported.at(-1)?.state);
        on = name;
        if (stands) return;
        const event = { by: "walkthrough", step: n, ...(option === undefined ? {} : { option }) };
        reported.push({ version: version(), state, event });
      };
      const tapped = (name: Name, shown: readonly Move[], moves: readonly Move[]) =>
        reported.push(...reports(cards, read(name), standing(name, shown), version() - 1, moves));
      const picked = (
        name: Name,
        n: number,
        shown: readonly Move[],
        moves: readonly Move[],
        order: readonly number[],
      ) => {
        for (const o of order) viewed(name, n, [...shown, moves[o] as Move], o);
      };
      tapped("riddle", [], [{ choose: "option-14" }]);
      viewed("key", 1, []);
      viewed("key", 2, []);
      tapped("key", [], first);
      viewed("key", 3, six);
      picked("key", 3, six, pair, [1, 0]);
      viewed("key", 4, seven);
      tapped("key", seven, last4);
      viewed("key_own", 5, four);
      picked("key_own", 5, four, own, [0, 2, 1]);
      viewed("fork", 6, []);
      picked("fork", 6, [], ways, [0, 1, 2]);
      viewed("fork", 7, ways.slice(0, 1));
      viewed("recog", 8, []);
      viewed("box", 9, []);
      tapped("box", [], kites);
      viewed("box", 10, [fill(middle, 6), fill("in-1-2", 8)]);
      expect((await states()).map((m) => m.params)).toEqual(reported);
    },
  );

  test("lays the riddle on a page no higher than its stage, its options in it", slow, async () => {
    await open({ scene: given.riddle, mode: "child" });
    await frameWidth(tab(), "630px");
    await quiet(tab());
    const laid = await parts(tab());
    for (const id of ["option-6", "option-20", "total-1", "circle-3"]) {
      const box = laid.get(id);
      expect((box?.y ?? 999) + (box?.height ?? 999), id).toBeLessThanOrEqual(400);
    }
  });

  test("lays each task of Сам on a phone's panel, where a tap makes no move", slow, async () => {
    for (const name of tasks) {
      await open({ scene: vectorScene("cards", name), mode: "child" });
      await frameWidth(tab(), "298px");
      await quiet(tab());
      const laid = [...(await parts(tab())).keys()];
      expect(laid.slice(0, 3), name).toEqual(["circle-1", "circle-2", "circle-3"]);
      expect(laid, name).toContain(middle);
      await tapOn("in-1-2", middle);
      expect(await states(), name).toEqual([]);
    }
  });
});
