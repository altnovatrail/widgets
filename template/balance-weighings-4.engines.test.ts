// Grade 4's lesson of weighings on the panel of balance, in the engines, as the platform's host plays
// it: the riddle's one weighing of three rings; the key, whose nine rings the learner lays three
// against three, its button hidden till they lie there, weighs, and weighs one against one of those
// left, nothing on the panel moving but the rings; and the fork's options, each played as its first
// weighing at once. Every state is held to what the kind's rules give in Node, and every message the
// widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { balance } from "../kinds/balance/index.ts";
import type { Move } from "../kinds/balance/kind.ts";
import { engines, parts } from "./harness.ts";
import { longest, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("balance", `weighings-4-${name}`);
const [riddle, laying, weighing, key, fork] = [
  scene("riddle"),
  scene("key-laid"),
  scene("key-weighed"),
  scene("key"),
  scene("fork"),
];

const put = (n: number, on: "left" | "right" | "beside"): Move => ({ put: n, on });
const weigh: Move = { weigh: true };
const first = (left: number[], right: number[]): Move => ({ weigh: { left, right } });
const three = [
  put(1, "left"),
  put(4, "right"),
  put(2, "left"),
  put(5, "right"),
  put(3, "left"),
  put(6, "right"),
];
const things = (...ns: readonly number[]) => ns.map((n) => `thing-${n}`);

describe.each(engines())("grade 4's lesson of weighings on balance in %s", (engine) => {
  const { tab, open, reply, states, view, drawn, tapOn, words, undo, learnerMoves } = scenarios(
    "balance",
    engine,
  );

  // What stands still whatever is weighed: the things' room, the balance and the log.
  const still = async () =>
    [...(await parts(tab()))].filter(([id]) => /^(beside|b1|log-\d)$/.test(id));

  test(
    "lays rings on the pans by taps and weighs them by the button, the balance answering against the learner",
    longest,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: { riddle, laying, weighing, key, fork },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "laying", moves: [], hidden: ["weigh"] },
            { scene: "weighing", moves: three },
            { scene: "key", moves: [...three, weigh] },
            {
              scene: "fork",
              moves: [],
              fork: [
                { option: 0, move: first([1, 2, 3, 4], [5, 6, 7, 8]) },
                { option: 1, move: first([1], [2]) },
              ],
            },
          ],
        },
      });
      // Загадка: one against one, and the third ring is the light one.
      await tapOn(...things(1, 2), "weigh");
      expect(await words("text.log-words")).toBe("Level");

      // Ключ, step 1: three on each pan, one of them by a taking off and a second try.
      await view({ step: 1 });
      expect((await parts(tab())).has("weigh")).toBe(false);
      expect(await drawn("rect.pill")).toBe(0);
      const empty = new Map(await still());
      await tapOn(...things(1, 4, 7, 7, 2, 5, 3, 6));
      expect(await drawn("rect.place")).toBe(6);
      for (const [id, place] of await still()) expect(place, id).toEqual(empty.get(id));

      // Step 2: weighed, the button then dark, the rings still on the pans.
      await view({ step: 2 });
      expect(await drawn("rect.pill.halve:not(.cannot)")).toBe(1);
      await tapOn("weigh");
      expect(await words(".status")).toBe("Level.");
      expect(await drawn("rect.pill.halve.cannot")).toBe(1);
      expect(await drawn("rect.place")).toBe(6);

      // Step 4: the next ring empties the pans, and one against another finds the light one.
      await view({ step: 3 });
      await tapOn(...things(7, 8), "weigh");
      expect(await drawn("rect.place")).toBe(2);
      expect(await drawn("text.log-words")).toBe(2);

      // Развилка: four against four tips, one against one is level.
      await view({ step: 4 });
      await view({ step: 4, option: 0 });
      expect(await words("text.log-words")).toBe("The left pan is lower");
      await view({ step: 4, option: 1 });
      expect(await words("text.log-words")).toBe("Level");

      const [guess, lay, comparing, whole, tried] = [riddle, laying, weighing, key, fork].map((s) =>
        sceneOf(balance, s),
      );
      if (!guess || !lay || !comparing || !whole || !tried) throw new Error("a scene is missing");
      const [one, four, seven, back] = [
        put(1, "left"),
        put(4, "right"),
        put(7, "left"),
        put(7, "beside"),
      ];
      const laid = statesOf(balance, comparing, three).at(-1);
      const next = statesOf(balance, whole, [...three, weigh, seven, put(8, "right"), weigh]).slice(
        -4,
      );
      const sent = (await states()).map((m) => (m.params as { state: unknown }).state);
      expect(sent).toEqual([
        ...statesOf(balance, guess, [one, put(2, "right"), weigh]),
        balance.start(lay),
        ...statesOf(balance, lay, [one, four, seven, back, ...three.slice(2)]),
        laid,
        statesOf(balance, comparing, [...three, weigh]).at(-1),
        ...next,
        balance.start(tried),
        statesOf(balance, tried, [first([1, 2, 3, 4], [5, 6, 7, 8])]).at(-1),
        statesOf(balance, tried, [first([1], [2])]).at(-1),
      ]);
    },
  );

  test(
    "says in Russian why a weighing is refused, plays the tutor's handles, and gives the button up to the host",
    slow,
    async () => {
      await open({ mode: "grown_up", language: "ru", scene: key });
      expect(await words("text.halve-words")).toBe("Взвесить");
      const { height } = (await parts(tab())).get("b1") ?? { height: 0 };
      await tapOn("weigh");
      expect(await words(".bar-said")).toContain("Чаши пусты");
      await tapOn("thing-9", "weigh");
      expect(await words(".bar-said")).toContain("не поровну");
      await undo();
      const [laid, bad] = await reply({ version: 2, batch: 1 }, [
        { handle: "weigh", arguments: { left: [1, 2, 3], right: [4, 5, 6] } },
        { handle: "weigh" },
      ]);
      expect(laid?.result).toEqual({ outcome: "done", version: 3 });
      expect(bad?.result).toEqual({ outcome: "refused", version: 3, reason: "weighed-already" });
      expect(await words("text.log-words")).toBe("Поровну");
      expect((await parts(tab())).get("b1")?.height).toBe(height);
      await learnerMoves(false);
      const button = async () =>
        (await tab().frameLocator("#widget iframe").locator("rect.pill.halve")).isVisible();
      expect(await button()).toBe(false);
      await learnerMoves(true);
      expect(await button()).toBe(true);
    },
  );
});
