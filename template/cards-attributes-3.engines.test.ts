// Grade 3's lesson of signs on two circles of cards, in the engines, as the platform's host plays
// it: the stages laid by view, each hint of its data a call of highlight on its step's part; the
// key's box of numbers hidden until the step that fills a part, a number picked in the tutor's panel
// written by the view though the box is hidden, the part left filled by taps by way of each wrong
// state, and the whole circle's total written last, the circles never moving; the fork's three ways,
// of which two break the box alone; the last stage's two parts filled by way of the wrong ones; and
// the four tasks of Сам laid on a phone's panel, where a tap makes no move. Every state is held to
// what the kind's rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { things as cards } from "../kinds/cards/index.ts";
import type { Move, State } from "../kinds/cards/kind.ts";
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
  riddle: vectorScene("cards", "attributes-3-riddle"),
  key: vectorScene("cards", "attributes-3-key"),
  key_total: vectorScene("cards", "attributes-3-key-total"),
  fork: vectorScene("cards", "attributes-3-fork"),
  recog: vectorScene("cards", "attributes-3-recog"),
  box: vectorScene("cards", "attributes-3-box"),
};
type Name = keyof typeof given;
type Slot = "in-1" | "in-1-2" | "in-2" | "circle-2";

const fill = (slot: Slot, number: number): Move => ({ fill: { at: slot, number } });
const way = (a: number, both: number, b: number): Move => ({
  suppose: { "in-1": a, "in-1-2": both, "in-2": b },
});

// The numbers the tutor's panel offers on the key's steps 3 and 5, and the fork's three ways.
const own = [16, 22, 30].map((n) => fill("in-2", n));
const total = [10, 16, 26, 32].map((n) => fill("circle-2", n));
const ways = [way(22, 6, 12), way(20, 8, 10), way(28, 0, 18)];
// What the views of the key's steps 4 and 5 and of the fork's second step lay.
const skate = [fill("in-2", 16)];
const both = [fill("in-1", 14), ...skate];
const fits = [way(20, 8, 10)];
// Step 4: each number its wrong states write, then the right one; the last stage's alike.
const ski = [24, 34, 22, 16, 14].map((n) => fill("in-1", n));
const boats = [
  fill("in-1-2", 2),
  fill("in-1", 20),
  fill("in-1-2", 7),
  fill("in-1", 22),
  fill("in-1", 9),
  fill("in-1", 15),
];
const tasks = ["glue-or-paint", "hood-pocket", "van-only-one", "lamb-duck-most"].map(
  (name) => `attributes-3-${name}`,
);

/** The options of a fork, each its move by its place. */
const picks = (moves: readonly Move[]) => moves.map((move, option) => ({ option, move }));

describe.each(engines())("grade 3's lesson of signs on cards in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn } = scenarios("cards", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  const last = async () =>
    JSON.stringify(((await states()).at(-1)?.params as { state?: unknown } | undefined)?.state);
  /** The parts the circles lay, the box of numbers, its numbers and the options left out. */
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
            { scene: "key", moves: [], hidden: ["box"], fork: picks(own) },
            { scene: "key", moves: skate },
            { scene: "key_total", moves: both, hidden: ["box"], fork: picks(total) },
            { scene: "fork", moves: [], fork: picks(ways) },
            { scene: "fork", moves: fits },
            { scene: "recog", moves: [] },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cards", version: 0 });

      // The riddle: its hint the part outside; the guess the whole circle.
      expect(await hint(["out"], 0, 1)).toEqual(done(0));
      await tapOn("option-22");

      // The key's first steps: the circles with no number to tap; the hint rings both circles.
      await view({ step: 1 });
      const stood = await circles();
      expect((await parts(tab())).size).toBe(stood.size);
      expect(await hint(["circle-1", "circle-2"], 2, 2)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(2);

      // Step 3: a number picked is written in the part, though the box that holds it is hidden.
      await view({ step: 2 });
      expect(await hint(["circle-1"], 2, 3)).toEqual(done(2));
      for (const option of [1, 2, 0]) await view({ step: 2, option });
      expect(await last()).toBe('{"chosen":[],"filled":{"in-2":16}}');
      expect(await circles()).toEqual(stood);

      // Step 4: the box comes under the circles; a number before a part says what to tap first.
      await view({ step: 3 });
      expect((await parts(tab())).has("number-14")).toBe(true);
      expect(await circles()).toEqual(stood);
      expect(await hint(["in-1-2"], 5, 4)).toEqual(done(5));
      await tapOn("number-24");
      expect(await words("p.bar-said")).toBe("Tap a part first.");
      // A wrong number stands, and its part tapped again is ready for the next one, never let go.
      await tapOn("in-1", "number-24", "in-1", "number-34", "number-22", "number-16");
      await tapOn("in-1", "number-14");
      expect(await last()).toBe('{"chosen":[],"filled":{"in-1":14,"in-2":16}}');

      // Step 5: the total of the whole circle, on a scene of its own whose circles stand the same.
      await view({ step: 4 });
      expect(await circles()).toEqual(stood);
      expect(await hint(["circle-2"], 11, 5)).toEqual(done(11));
      for (const option of [0, 1, 3, 2]) await view({ step: 4, option });
      expect(await last()).toBe('{"chosen":[],"filled":{"circle-2":26,"in-1":14,"in-2":16}}');

      // The fork: three counts laid by each way; two of the ways break the box, and no circle.
      await view({ step: 5 });
      expect(await hint(["out"], 16, 6)).toEqual(done(16));
      for (const [option, tag] of ["42, not 40", null, "48, not 40"].entries()) {
        await view({ step: 5, option });
        expect(await drawn("g.supposed"), String(option)).toBe(3);
        expect(await drawn("g.broken"), String(option)).toBe(tag === null ? 0 : 1);
        if (tag !== null) expect(await words("g.broken[data-part=outside] text")).toBe(tag);
      }
      await view({ step: 6 });
      expect(await drawn("g.supposed")).toBe(3);
      expect(await hint(["in-1-2"], 20, 7)).toEqual(done(20));

      // Recognize, then the riddle's circles again with two parts to fill, the middle first.
      await view({ step: 7 });
      await tapOn("th1", "th0");
      await view({ step: 8 });
      expect(await hint(["out"], 24, 8)).toEqual(done(24));
      await tapOn("in-1-2", "number-2", "in-1", "number-20", "in-1-2", "number-7");
      await tapOn("in-1", "number-22", "number-9", "number-15");
      expect(await last()).toBe('{"chosen":[],"filled":{"in-1":15,"in-1-2":7}}');

      const read = (name: Name) => sceneOf(cards, given[name]);
      const standing = (name: Name, moves: readonly Move[]) =>
        moves.reduce<State>(
          (state, move, i) => played(cards, read(name), state, move, at(i)),
          cards.start(read(name)),
        );
      const step = (
        name: Name,
        version: number,
        n: number,
        moves: readonly Move[],
        option?: number,
      ) => ({
        version,
        state: standing(name, moves),
        event: { by: "walkthrough", step: n, ...(option === undefined ? {} : { option }) },
      });
      const from = (
        name: Name,
        version: number,
        shown: readonly Move[],
        moves: readonly Move[],
      ): Report<State>[] => reports(cards, read(name), standing(name, shown), version, moves);
      const picked = (
        name: Name,
        version: number,
        n: number,
        shown: readonly Move[],
        moves: readonly Move[],
        order: readonly number[],
      ) => order.map((o, i) => step(name, version + i, n, [...shown, moves[o] as Move], o));
      expect((await states()).map((m) => m.params)).toEqual([
        ...from("riddle", 0, [], [{ choose: "option-22" }]),
        step("key", 2, 1, []),
        // Step 3 opens on the state that stands, and step 4 on the one its last pick laid.
        ...picked("key", 3, 2, [], own, [1, 2, 0]),
        ...from("key", 5, skate, ski),
        step("key_total", 11, 4, both),
        ...picked("key_total", 12, 4, both, total, [0, 1, 3, 2]),
        step("fork", 16, 5, []),
        ...picked("fork", 17, 5, [], ways, [0, 1, 2]),
        step("fork", 20, 6, fits),
        step("recog", 21, 7, []),
        ...from("recog", 21, [], [{ choose: "th1" }, { choose: "th0" }]),
        step("box", 24, 8, []),
        ...from("box", 24, [], boats),
      ]);
    },
  );

  test("lays each task of Сам on a phone's panel, where a tap makes no move", slow, async () => {
    for (const name of tasks) {
      await open({ scene: vectorScene("cards", name), mode: "child" });
      await frameWidth(tab(), "298px");
      await quiet(tab());
      const laid = [...(await parts(tab())).keys()];
      expect(laid, name).toEqual(["circle-1", "circle-2", "in-1", "in-1-2", "in-2", "out"]);
      await tapOn("in-1-2", "out");
      expect(await states(), name).toEqual([]);
    }
  });
});
