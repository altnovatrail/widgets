// Grade 5's lesson of signs on the circles of cards, in the engines, as the platform's host plays it:
// the riddle's two circles; how many are outside each of three circles, written by a tap on its name,
// by a hint first and one of them tapped twice; the key's two scenes after it, the middle told and
// then every part, no part of the circles having moved; the fork's three ways and the totals each
// breaks; the four tasks of Recognize, which take no tap of the widget's; two circles whose counts
// outside a step writes and whose example the next fills, by way of each wrong filling; and the four
// tasks of Сам. The mode's own scene, an example of three circles filled beside those counts, is
// played on its own. Every state is held to what the kind's rules give in Node, and every message the
// widget sends to the protocol; on a phone's panel and on a page's, each step stands in a lesson's
// sheet.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { things as cards } from "../kinds/cards/index.ts";
import type { Move, State } from "../kinds/cards/kind.ts";
import type { CircleId, RegionId, Scene } from "../kinds/cards/scene.ts";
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
  riddle: vectorScene("cards", "attributes-5-riddle"),
  key: vectorScene("cards", "attributes-5-key"),
  key_where: vectorScene("cards", "attributes-5-key-where"),
  key_example: vectorScene("cards", "attributes-5-key-example"),
  fork: vectorScene("cards", "attributes-5-fork"),
  recog: vectorScene("cards", "attributes-5-recog"),
  box_cannot: vectorScene("cards", "attributes-5-box-cannot"),
  box: vectorScene("cards", "attributes-5-box"),
};
type Name = keyof typeof given;

const miss = (...circles: readonly (1 | 2 | 3)[]): Move[] =>
  circles.map((n) => ({ miss: `circle-${n}` as CircleId }));
const fill = (slot: RegionId, number: number): Move => ({ fill: { at: slot, number } });
/** The ways the fork's options lay: 9, 18 and 33 in the middle. */
const ways = ((sceneOf(cards, given.fork) as Scene).circles?.suppose ?? []).map(
  (suppose): Move => ({ suppose }),
);

const cannot = miss(1, 2, 3);
const both = miss(1, 2);
// The box's example by way of 7, those who lack something, and of the two numbers changed about.
const birds = [
  fill("in-1", 4),
  fill("in-1", 3),
  fill("in-2", 3),
  fill("in-2", 4),
  fill("in-1-2", 7),
  fill("in-1-2", 8),
  fill("in-1-2", 5),
];
const filled = [fill("in-1", 3), fill("in-2", 4), fill("in-1-2", 5)];
const tasks = ["clay-pots", "railway-wagons", "camp-tents", "wooden-dragons"].map(
  (name) => `attributes-5-${name}`,
);

describe.each(engines())("grade 5's lesson of signs on cards in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn } = scenarios("cards", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  /** The parts of the circles: the row of numbers and the options left out. */
  const circles = async () =>
    new Map([...(await parts(tab()))].filter(([id]) => !/^(box|number-|option-)/.test(id)));

  test(
    "lays the lesson's stages by view, writes those outside each circle by taps, and fills the example",
    longest,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: cannot },
            { scene: "key_where", moves: cannot },
            { scene: "key_example", moves: cannot },
            { scene: "fork", moves: [], fork: ways.map((move, option) => ({ option, move })) },
            { scene: "recog", moves: [] },
            { scene: "box_cannot", moves: [] },
            { scene: "box", moves: both },
            { scene: "box", moves: [...both, ...filled], hidden: ["box"] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cards", version: 0 });
      await tapOn("option-7", "option-5");

      // Those outside: a hint on one, a second tap on a count written.
      await view({ step: 1 });
      const stood = await circles();
      expect(await drawn("g.miss")).toBe(3);
      expect(await words("g.miss[data-part=miss-1] text")).toBe("cannot: ?");
      expect(await hint(["miss-1"], 3, 1)).toEqual(done(3));
      await tapOn("miss-3", "miss-1", "miss-1", "miss-2");
      expect(await drawn("g.miss.written")).toBe(3);
      for (const [n, count] of [6, 8, 11].entries()) {
        const text = await words(`g.miss[data-part=miss-${n + 1}] text`);
        expect(text).toBe(`cannot: ${count}`);
      }

      // The two choices, the part of the 11 and the example stand on the same circles.
      for (const step of [2, 3, 4]) {
        await view({ step });
        expect([...(await circles())].filter(([id]) => stood.has(id))).toEqual([...stood]);
        expect(await drawn("g.miss.written")).toBe(3);
      }

      // The fork: 9 breaks nothing, 18, the most, nothing either, and 33 every total.
      await view({ step: 5 });
      for (const [option, broken] of [0, 0, 4].entries()) {
        await view({ step: 5, option });
        expect(await drawn("g.supposed"), String(option)).toBe(8);
        expect(await drawn("g.broken"), String(option)).toBe(broken);
      }

      // Recognize takes no tap of the widget's: the lesson's marks ring its cards.
      await view({ step: 6 });
      const before = (await states()).length;
      await tapOn("th0", "th3");
      expect((await states()).length).toBe(before);

      // The riddle's circles again: who cannot, then the example, then its reason, the row hidden.
      await view({ step: 7 });
      const two = await circles();
      await tapOn("miss-1", "miss-2");
      await view({ step: 8 });
      const same = async () => [...(await circles())].filter(([id]) => /^(circle|miss)/.test(id));
      const kept = [...two].filter(([id]) => /^(circle|miss)/.test(id));
      expect(await same()).toEqual(kept);
      await tapOn("in-1", "number-4", "number-3", "in-2", "number-3", "number-4");
      await tapOn("in-1-2", "number-7", "number-8", "number-5");
      expect(await words("g.slot[data-part=in-1-2] text")).toBe("5");
      await view({ step: 9 });
      expect(await same()).toEqual(kept);

      const read = (name: Name) => sceneOf(cards, given[name]);
      const standing = (name: Name, moves: readonly Move[]) =>
        moves.reduce<State>(
          (state, move, i) => played(cards, read(name), state, move, at(i)),
          cards.start(read(name)),
        );
      const reported: Report<State>[] = [];
      const version = () => reported.at(-1)?.version ?? 0;
      const viewed = (name: Name, n: number, moves: readonly Move[], option?: number) => {
        const event = { by: "walkthrough", step: n, ...(option === undefined ? {} : { option }) };
        reported.push({ version: version() + 1, state: standing(name, moves), event });
      };
      const tapped = (name: Name, shown: readonly Move[], moves: readonly Move[]) =>
        reported.push(...reports(cards, read(name), standing(name, shown), version(), moves));
      tapped("riddle", [], [{ choose: "option-7" }, { choose: "option-5" }]);
      viewed("key", 1, []);
      tapped("key", [], miss(3, 1, 1, 2));
      // A step that opens on the state that stands reports none.
      viewed("key_where", 3, cannot);
      viewed("key_example", 4, cannot);
      viewed("fork", 5, []);
      ways.forEach((way, option) => {
        viewed("fork", 5, [way], option);
      });
      viewed("recog", 6, []);
      viewed("box_cannot", 7, []);
      tapped("box_cannot", [], both);
      viewed("box", 8, both);
      tapped("box", both, birds);
      expect((await states()).map((m) => m.params)).toEqual(reported);
    },
  );

  test(
    "fills an example of three circles beside the counts outside them, by way of those who lack something",
    slow,
    async () => {
      await open({ scene: vectorScene("cards", "circles-three-miss-fill"), mode: "child" });
      const stood = await circles();
      await tapOn("miss-1", "miss-2", "miss-3");
      await tapOn("in-1-2", "number-11", "in-1-3", "number-8", "in-2-3", "number-6");
      await tapOn("in-1-2-3", "number-25", "number-20");
      expect(await words("g.slot[data-part=in-1-2-3] text")).toBe("20");
      expect(await drawn("g.miss.written")).toBe(3);
      expect(await circles()).toEqual(stood);
      expect((await states()).at(-1)?.params).toMatchObject({
        state: {
          filled: { "in-1-2": 11, "in-1-3": 8, "in-1-2-3": 20, "in-2-3": 6 },
          missed: ["circle-1", "circle-2", "circle-3"],
        },
      });
    },
  );

  test("lays each task of Сам on a phone's panel, where a tap makes no move", slow, async () => {
    for (const name of tasks) {
      await open({ scene: vectorScene("cards", name), mode: "child" });
      await frameWidth(tab(), "298px");
      await quiet(tab());
      const laid = await parts(tab());
      const ids = ["circle-1", "circle-2", "circle-3"];
      expect([...laid.keys()].slice(0, 3), name).toEqual(ids);
      const foot = Math.max(...[...laid.values()].map((b) => b.y + b.height));
      expect(foot, name).toBeLessThanOrEqual(320);
      await tapOn(...ids, "in-1-2", "out");
      expect(await states(), name).toEqual([]);
    }
  });

  test(
    "lays each scene on a phone's panel and on a page's no higher than its step",
    slow,
    async () => {
      // The room a lesson leaves each step's panel, on a phone's sheet and on an iPad's.
      const most: Readonly<Record<Name, readonly [number, number]>> = {
        riddle: [370, 400],
        key: [350, 510],
        key_where: [350, 510],
        key_example: [350, 510],
        fork: [350, 470],
        recog: [380, 480],
        box_cannot: [350, 400],
        box: [350, 400],
      };
      for (const [name, heights] of Object.entries(most) as [Name, readonly [number, number]][]) {
        await open({ scene: given[name], mode: "grown_up" });
        for (const [i, width] of ["298px", "630px"].entries()) {
          await frameWidth(tab(), width);
          await quiet(tab());
          const foot = Math.max(...[...(await parts(tab())).values()].map((b) => b.y + b.height));
          expect(foot, `${name} ${width}`).toBeLessThanOrEqual(heights[i] as number);
        }
      }
    },
  );
});
