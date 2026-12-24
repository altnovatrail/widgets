// The third year's lesson of ways on the panel of tree, in the engines, as the platform's host plays
// it: its stages laid by view — the riddle's three guests, the key's one tree for its four steps, its
// numbers coming in two parts, the fork's six pairs with the forbidden one grown by a wrong option
// and an allowed one by the right, each from the step's own position, Шкатулка's nine pairs and its
// numbers —, each hint of its data a call of highlight; the branch of the 2 grown by taps out of
// order, by way of each state the step calls wrong, to the one it expects, a tap on any other card
// making no move; and no part moved as a branch grows or a step opens. Then the four tasks of Сам on
// a phone's panel, the first column alone laid, the rest the pen's, and no tap a move.
// Every state is held to what the kind's rules give in Node, and every message the widget sends to
// the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { tree } from "../kinds/tree/index.ts";
import type { Move } from "../kinds/tree/kind.ts";
import { type Box, engines, parts, quiet } from "./harness.ts";
import { reports, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("tree", "enumeration-3-riddle"),
  key: vectorScene("tree", "enumeration-3-key"),
  fork: vectorScene("tree", "enumeration-3-fork"),
  box: vectorScene("tree", "enumeration-3-box"),
};
const read = (name: keyof typeof given) => sceneOf(tree, given[name]);

const grow = (node: string): Move => ({ grow: node });
// The 2 first, then the cards after it from the lowest.
const taps = ["two", "two.eight", "two.zero", "two.four"];
const allowed = grow("cap.umbrella");
const forbidden = grow("hat.umbrella");
const rides = (pair: string) => [`${pair}.bicycle`, `${pair}.scooter`];
const pairsOf = (guest: string) => ["car", "boat", "aeroplane"].map((ride) => `${guest}.${ride}`);

/** The tasks of Сам, each with the first column its panel lays. */
const tasks = [
  ["four-cards-new-number", ["one", "four", "six", "seven"]],
  ["fridge-magnets-with-zero", ["zero", "four", "seven"]],
  ["block-tower-small-green", ["red", "blue", "yellow", "green"]],
  ["poster-owl-and-sun", ["owl", "butterfly"]],
] as const;

const highlight = "rect.mark.highlight";

describe.each(engines())("the third year's lesson of ways on tree in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("tree", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  const walk = (step: number) => ({ by: "walkthrough", step });
  const laid = async () => parts(tab());
  /** Every part of a step stands where it stood before it. */
  const kept = (before: ReadonlyMap<string, Box>, now: ReadonlyMap<string, Box>) => {
    for (const [id, box] of before) expect(now.get(id), id).toEqual(box);
  };
  const numbersIn = (now: ReadonlyMap<string, Box>) =>
    [...now.keys()].filter((id) => id.startsWith("option-"));

  test(
    "lays the stages by view, its hints as highlights, the key's branch grown by taps by way of each wrong state, and the fork's two branches by its options",
    slow,
    async () => {
      const numbers = (name: "key" | "fork" | "box") =>
        (read(name).options ?? []).map((option) => `option-${option.id}`);
      const branch = taps.map(grow);
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: numbers("key") },
            { scene: "key", moves: [], hidden: numbers("key") },
            { scene: "key", moves: branch, hidden: ["option-18", "option-24"] },
            { scene: "key", moves: branch },
            {
              scene: "fork",
              moves: [],
              hidden: numbers("fork"),
              fork: [
                { option: 0, move: allowed },
                { option: 1, move: forbidden },
              ],
            },
            { scene: "fork", moves: [allowed] },
            { scene: "box", moves: [], hidden: numbers("box") },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "tree", version: 0 });

      // Загадка: the three guests alone; the hint the one with no rule; a guess by a tap.
      const riddle = await laid();
      expect([...riddle.keys()].filter((id) => /^(giraffe|cat|penguin)\./.test(id))).toEqual([]);
      expect(await hint(["penguin"], 0, 1)).toEqual(done(0));
      await tapOn("option-16");

      // Ключ, step 1: the four cards as first places and no number; the hint the group of cards.
      await view({ step: 1 });
      const start = await laid();
      for (const id of ["zero", "two", "four", "eight"]) expect(start.has(id), id).toBe(true);
      expect(numbersIn(start)).toEqual([]);
      expect(await hint(["group"], 2, 2)).toEqual(done(2));

      // Step 2: a tap on a card that stays closed plays nothing; the branch of the 2 grown, no part
      // moved, and the last state alone, of those the step tells apart, meets its goal.
      await view({ step: 2 });
      expect(await hint(["two"], 2, 3)).toEqual(done(2));
      await tapOn("zero", "eight", "four", ...taps);
      const step2 = sceneOf(tree, vectorScene("tree", "enumeration-3-key-grown"));
      const grown = (await states())
        .slice(-taps.length)
        .map((m) => (m.params as { state: never }).state);
      expect(grown.map((state) => tree.meets(step2, state))).toEqual([false, false, false, true]);
      const whole = await laid();
      kept(start, whole);

      // Step 3: 3, 6 and 9 come under the tree; step 4: 18 and 24 beside them, nothing moved.
      await view({ step: 3 });
      const third = await laid();
      kept(whole, third);
      expect(numbersIn(third)).toEqual(["option-3", "option-6", "option-9"]);
      expect(await hint(["two.zero.four", "two.zero.eight"], 6, 4)).toEqual(done(6));
      expect(await drawn(highlight)).toBe(1);
      await view({ step: 4 });
      const fourth = await laid();
      kept(third, fourth);
      expect(numbersIn(fourth)).toEqual(numbers("key"));
      expect(await hint(["four", "eight"], 6, 5)).toEqual(done(6));

      // Развилка: the forbidden pair grown by the wrong option, the allowed one alone by the right,
      // where nothing laid moves.
      await view({ step: 5 });
      expect(await hint(["hat.umbrella"], 7, 6)).toEqual(done(7));
      const pairs = await laid();
      await view({ step: 5, option: 1 });
      const wrong = await laid();
      kept(pairs, wrong);
      for (const id of rides("hat.umbrella")) expect(wrong.has(id), id).toBe(true);
      await view({ step: 5, option: 0 });
      const right = await laid();
      kept(pairs, right);
      for (const id of rides("cap.umbrella")) expect(right.has(id), id).toBe(true);
      for (const id of rides("hat.umbrella")) expect(right.has(id), id).toBe(false);
      await view({ step: 6 });
      const counted = await laid();
      kept(right, counted);
      expect(numbersIn(counted)).toEqual(numbers("fork"));

      // Шкатулка: the nine pairs and no end; its numbers under them, the hint the penguin's three.
      await view({ step: 7 });
      const box = await laid();
      const ridden = ["giraffe", "cat", "penguin"].flatMap(pairsOf);
      for (const id of ridden) expect(box.has(id), id).toBe(true);
      expect([...box.keys()].filter((id) => /\..*\./.test(id))).toEqual([]);
      expect(await hint(["giraffe"], 10, 7)).toEqual(done(10));
      await view({ step: 8 });
      const last = await laid();
      kept(box, last);
      expect(numbersIn(last)).toEqual(numbers("box"));
      expect(await hint(pairsOf("penguin"), 10, 8)).toEqual(done(10));

      const [guessed, key, fork] = [read("riddle"), read("key"), read("fork")];
      const optioned = (version: number, option: number, move: Move) => ({
        version,
        state: statesOf(tree, fork, [move])[0],
        event: { ...walk(5), option },
      });
      expect((await states()).map((m) => m.params)).toEqual([
        ...reports(tree, guessed, tree.start(guessed), 0, [{ choose: "16" }]),
        { version: 2, state: tree.start(key), event: walk(1) },
        ...reports(tree, key, tree.start(key), 2, branch),
        { version: 7, state: tree.start(fork), event: walk(5) },
        optioned(8, 1, forbidden),
        optioned(9, 0, allowed),
        { version: 10, state: tree.start(read("box")), event: walk(7) },
      ]);
    },
  );

  test(
    "lays the first column of each task of Сам on a phone's panel, where a tap makes no move",
    slow,
    async () => {
      for (const [name, first] of tasks) {
        await open({ scene: vectorScene("tree", `enumeration-3-${name}`), mode: "child" });
        await frameWidth(tab(), "298px");
        await quiet(tab());
        const now = [...(await laid()).keys()];
        for (const id of first) expect(now, name).toContain(id);
        // The things at the top, the first column, and no node after it nor any number.
        const top = now.filter((id) => id === "group" || /^(group|level)[-.]/.test(id));
        expect(now.filter((id) => !top.includes(id)).sort(), name).toEqual(
          ["root", ...first].sort(),
        );
        await tapOn(...first);
        expect(await states(), name).toEqual([]);
      }
    },
  );
});
