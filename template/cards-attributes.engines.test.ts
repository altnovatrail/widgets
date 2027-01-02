// The lesson of the second year on signs, two circles of cards, in the engines, as the platform's
// host plays it: the stages laid by view, each hint of its data a call of highlight on its step's
// part, the key's box of numbers hidden until its last step and the circles keeping their boxes as
// the options give way to it, the state that step expects the very JSON the lesson writes, and the
// fork's two ways played out with the circles the first breaks. Every state is held to what the
// kind's rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { things as cards } from "../kinds/cards/index.ts";
import type { Move } from "../kinds/cards/kind.ts";
import { engines, parts, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const riddle = vectorScene("cards", "attributes-2-riddle");
const key = vectorScene("cards", "attributes-2-key");
const fork = vectorScene("cards", "attributes-2-fork");
const recog = vectorScene("cards", "attributes-2-recog");

const option = (n: number) => `option-${n}`;
const keyOptions = [3, 4, 7, 14, 17].map(option);
const forkOptions = [6, 11, 17, 23].map(option);
const ways: readonly Move[] = [
  { suppose: { "in-1": 14, "in-2": 9 } },
  { suppose: { "in-1": 8, "in-2": 3 } },
];
// The state the key's last step expects, as the lesson writes it.
const written = `{"chosen":[],"filled":{"in-1":7,"in-1-2":3,"in-2":4}}`;

describe.each(engines())("the lesson of the second year on signs on cards in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words, reply } = scenarios(
    "cards",
    engine,
    "keys",
  );

  test(
    "lays the stages by view, fills the key's parts from the box, and plays the fork's two ways",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork, recog },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: [...keyOptions, "box"] },
            { scene: "key", moves: [], hidden: ["box"] },
            { scene: "key", moves: [], hidden: keyOptions },
            {
              scene: "fork",
              moves: [],
              hidden: forkOptions,
              fork: ways.map((move, i) => ({ option: i, move })),
            },
            { scene: "fork", moves: [] },
            { scene: "recog", moves: [] },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cards", version: 0 });

      // The riddle's guess, the own part alone.
      await tapOn("option-3");

      // The key: the hint a round mark on a circle; the options come under the circles, then give
      // way to the box, and no part of the circles moves.
      await view({ step: 1 });
      expect(await hint(["circle-1"], 2, 1)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("rect.mark.highlight")).toBe(1);
      const before = await parts(tab());
      expect([...before.keys()].filter((id) => /^(box|number-|option-)/.test(id))).toEqual([]);
      await view({ step: 2 });
      expect(await hint(["out"], 2, 2)).toEqual({ outcome: "done", version: 2 });
      expect((await parts(tab())).has("option-14")).toBe(true);
      await view({ step: 3 });
      const after = await parts(tab());
      for (const [id, b] of before) expect(after.get(id), id).toEqual(b);
      expect(after.has("option-14")).toBe(false);
      await tapOn("number-3");
      expect(await words("p.bar-said")).toBe("Tap a part first.");
      await tapOn("in-1-2", "number-3", "in-1", "number-7", "in-2", "number-4");
      const last = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(JSON.stringify(last?.state)).toBe(written);

      // The fork: the totals in the own parts break both circles; the middle first breaks none.
      await view({ step: 4 });
      for (const [i, broken] of [2, 0].entries()) {
        await view({ step: 4, option: i });
        expect(await drawn("g.supposed"), String(i)).toBe(2);
        expect(await drawn("circle.break"), String(i)).toBe(broken);
      }
      await view({ step: 4, option: 0 });
      expect(await words("g.broken[data-part=circle-1] text")).toBe("20, not 14");
      await view({ step: 5 });
      expect(await drawn("g.supposed")).toBe(0);
      await tapOn("option-17");
      await view({ step: 6 });
      await tapOn("th0");
      await view({ step: 7 });
      expect((await parts(tab())).has("in-1-2")).toBe(true);

      const seen = (await states()).map((m) => m.params as { state: unknown; event: unknown });
      const guess = sceneOf(cards, riddle);
      const circles = sceneOf(cards, key);
      const trial = sceneOf(cards, fork);
      const first: Move = { choose: "option-3" };
      expect(seen[0]).toMatchObject({
        state: played(cards, guess, cards.start(guess), first, at(0)),
        event: { by: "learner", move: first },
      });
      const fills: readonly Move[] = [
        { fill: { at: "in-1-2", number: 3 } },
        { fill: { at: "in-1", number: 7 } },
        { fill: { at: "in-2", number: 4 } },
      ];
      expect(seen.slice(2, 5).map((s) => s.state)).toEqual(statesOf(cards, circles, fills));
      expect(seen.slice(6, 8).map((s) => s.state)).toEqual(
        ways.map((move) => played(cards, trial, cards.start(trial), move, at(6))),
      );
    },
  );

  test(
    "takes a way supposed by its handle in grown-up mode, and draws neither it nor what it breaks under the tutor's answer",
    slow,
    async () => {
      await open({ scene: fork, mode: "grown_up" });
      const add = { handle: "suppose", arguments: { counts: { "in-1": 14, "in-2": 9 } } };
      const [supposed] = await reply({ version: 0, batch: 1 }, [add]);
      expect(supposed?.result).toMatchObject({ outcome: "done", version: 1 });
      expect(await drawn("g.supposed")).toBe(2);
      expect(await drawn("g.broken")).toBe(2);
      const [answered] = await reply({ version: 1, batch: 2 }, [{ handle: "show_answer" }]);
      expect(answered?.result).toMatchObject({ outcome: "done" });
      expect(await drawn("g.answer-number")).toBeGreaterThan(0);
      expect(await drawn("g.supposed")).toBe(0);
      expect(await drawn("g.broken")).toBe(0);
    },
  );
});
