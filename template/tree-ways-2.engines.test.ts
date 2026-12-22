// The second year's lesson of ways on the panel of tree, in the engines, as the platform's host plays
// it: its stages laid by view — the riddle's pairs alone, the third group's column empty, the key's
// one tree for its four steps, its numbers hidden until the last, the fork's four pairs and the one
// its right option grows, Шкатулка's twelve ends —, each hint of its data a call of highlight, the
// ends of one pair one outline; the key's tree of three levels grown by taps out of order to the
// very state the lesson expects; no part moved as a branch grows or a step opens, and a pair the
// scene leaves closed played by no tap and refused to the tutor. A tree laid by what its scene may
// draw is laid whole under the solver's showing and low again once it is gone; and a task of Сам
// keeps the room of its whole tree, the pen's.
// Every state is held to what the kind's rules give in Node, and every message the widget sends to
// the protocol. A file apart from the first year's lesson, so that Vitest's workers play it beside it.
import { describe, expect, test } from "vitest";
import { tree } from "../kinds/tree/index.ts";
import type { Move } from "../kinds/tree/kind.ts";
import { type Box, engines, parts } from "./harness.ts";
import { reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("tree", "enumeration-2-riddle"),
  key: vectorScene("tree", "enumeration-2-key"),
  fork: vectorScene("tree", "enumeration-2-fork"),
  box: vectorScene("tree", "enumeration-2-box"),
};
const read = (name: keyof typeof given) => sceneOf(tree, given[name]);

const grow = (node: string): Move => ({ grow: node });
// The key's tree, grown out of order: the bear first, its places from the lower.
const taps = ["bear", "bear.island", "fox", "fox.castle", "bear.castle", "fox.island"];
const pair: Move = grow("cat.rocket");
const ends = (at: string, ...finds: readonly string[]) => finds.map((find) => `${at}.${find}`);
const finds = ["drum", "lantern"];
const four = ends("cat.rocket", "key", "crown", "shell", "bell");

const way = "text.shown-way";
const strike = "path.shown-strike";
const answer = "rect.mark.answer";
const highlight = "rect.mark.highlight";

describe.each(engines())("the second year's lesson of ways on tree in %s", (engine) => {
  const { tab, open, reply, states, view, hint, drawn, tapOn, shows } = scenarios(
    "tree",
    engine,
    "keys",
  );
  const done = (version: number) => ({ outcome: "done", version });
  const walk = (step: number) => ({ by: "walkthrough", step });
  const laid = async () => parts(tab());
  /** Every part of a step stands where it stood before it, but those named. */
  const kept = (before: ReadonlyMap<string, Box>, now: ReadonlyMap<string, Box>) => {
    for (const [id, box] of before) expect(now.get(id), id).toEqual(box);
  };
  /** The foot of the lowest part: the panel's height but its margin. */
  const foot = (now: ReadonlyMap<string, Box>) =>
    Math.max(...[...now.values()].map((box) => box.y + box.height));

  test(
    "lays the stages by view, its hints as highlights, the key's tree grown by taps out of order to the lesson's state, and the fork's last pair by its option",
    slow,
    async () => {
      const numbers = (name: "key" | "fork" | "box") =>
        (read(name).options ?? []).map((option) => `option-${option.id}`);
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: numbers("key") },
            { scene: "key", moves: [], hidden: numbers("key") },
            { scene: "key", moves: taps.map(grow), hidden: numbers("key") },
            { scene: "key", moves: taps.map(grow) },
            {
              scene: "fork",
              moves: [],
              hidden: numbers("fork"),
              fork: [{ option: 1, move: pair }],
            },
            { scene: "fork", moves: [pair] },
            { scene: "box", moves: [], hidden: numbers("box") },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "tree", version: 0 });

      // Загадка: the pairs alone, no end of theirs laid; the hint one of them; a guess by a tap.
      const riddle = await laid();
      expect(riddle.has("rabbit.bus")).toBe(true);
      expect([...riddle.keys()].filter((id) => /^(rabbit|hedgehog)\..*\./.test(id))).toEqual([]);
      expect(await hint(["rabbit.bus"], 0, 1)).toEqual(done(0));
      expect(await drawn(highlight)).toBe(1);
      await tapOn("option-6");

      // Ключ, step 1: the numbers hidden, the hint the two heroes, one under another.
      await view({ step: 1 });
      const start = await laid();
      expect(numbers("key").filter((id) => start.has(id))).toEqual([]);
      expect(await hint(["fox", "bear"], 2, 2)).toEqual(done(2));

      // Step 2: the tree grown whole out of order, no part moved, the state the step expects.
      await view({ step: 2 });
      expect(await hint(["fox"], 2, 3)).toEqual(done(2));
      await tapOn(...taps);
      const grown = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      const step2 = sceneOf(tree, vectorScene("tree", "enumeration-2-key-grown"));
      expect(tree.meets(step2, grown?.state as never)).toBe(true);
      const whole = await laid();
      kept(start, whole);

      // Steps 3 and 4 find the tree grown; the numbers come under it, and nothing moves.
      await view({ step: 3 });
      expect(await hint(["bear"], 8, 4)).toEqual(done(8));
      await view({ step: 4 });
      const last = await laid();
      kept(whole, last);
      expect(numbers("key").filter((id) => !last.has(id))).toEqual([]);
      const foxes = [...ends("fox.castle", ...finds), ...ends("fox.island", ...finds)];
      expect(await hint(foxes, 8, 5)).toEqual(done(8));
      expect(await drawn(highlight)).toBe(1);

      // Развилка: a pair the scene leaves closed is no target, and its grow is refused; the right
      // option grows the last pair's four ends, where nothing laid moves.
      await view({ step: 5 });
      expect(await hint(["cat.rocket"], 9, 6)).toEqual(done(9));
      await tapOn("owl.boat");
      const pairs = await laid();
      await view({ step: 5, option: 1 });
      const forked = await laid();
      kept(pairs, forked);
      expect(four.filter((id) => !forked.has(id))).toEqual([]);

      // Its number, a step of its own on the same tree: the hint the pair's four ends, one outline.
      await view({ step: 6 });
      kept(forked, await laid());
      expect(await hint(four, 10, 7)).toEqual(done(10));
      expect(await drawn(highlight)).toBe(1);

      // Шкатулка: the twelve ends, then the numbers under them; the hints the rabbit's rocket and
      // the hedgehog's six ends.
      await view({ step: 7 });
      const box = await laid();
      expect([...box.keys()].filter((id) => /^(rabbit|hedgehog)\..*\./.test(id))).toHaveLength(12);
      expect(await hint(["rabbit.rocket"], 11, 8)).toEqual(done(11));
      await view({ step: 8 });
      kept(box, await laid());
      const six = ["rocket", "bus", "boat"].flatMap((ride) =>
        ends(`hedgehog.${ride}`, "umbrella", "drum"),
      );
      expect(await hint(six, 11, 9)).toEqual(done(11));
      expect(await drawn(highlight)).toBe(1);

      const [guessed, key, fork] = [read("riddle"), read("key"), read("fork")];
      expect((await states()).map((m) => m.params)).toEqual([
        ...reports(tree, guessed, tree.start(guessed), 0, [{ choose: "6" }]),
        { version: 2, state: tree.start(key), event: walk(1) },
        ...reports(tree, key, tree.start(key), 2, taps.map(grow)),
        { version: 9, state: tree.start(fork), event: walk(5) },
        {
          version: 10,
          state: { grown: ["cat", "cat.rocket", "owl", "root"] },
          event: { ...walk(5), option: 1 },
        },
        { version: 11, state: tree.start(read("box")), event: walk(7) },
      ]);
    },
  );

  test(
    "lays the riddle's tree whole under the solver's showing, and low again once it is cleared or the learner taps",
    slow,
    async () => {
      await open({ scene: given.riddle, mode: "grown_up" });
      const low = await laid();
      // Ten ways numbered at their ends, the two the rule takes struck out, the option 10 ringed.
      const showing = [{ handle: "show_ways" }, { handle: "show_answer" }];
      expect(await shows(0, 1, showing, [way, strike, answer])).toEqual([10, 2, 1]);
      expect(foot(await laid())).toBeGreaterThan(foot(low));
      expect((await reply({ version: 0, batch: 2 }, [{ handle: "clear" }]))[0]?.result).toEqual(
        done(0),
      );
      expect(await laid()).toEqual(low);
      await shows(0, 3, showing, [way]);
      await tapOn("option-10");
      expect(await drawn(`${way}, ${strike}, ${answer}`)).toBe(0);
      expect(await laid()).toEqual(low);
    },
  );

  test("refuses the tutor a pair the fork leaves closed, and grows the one it names", async () => {
    await open({ scene: given.fork, mode: "grown_up" });
    const act = async (version: number, batch: number, node: string) =>
      (await reply({ version, batch }, [{ handle: "grow", arguments: { node } }]))[0]?.result;
    expect(await act(0, 1, "owl.boat")).toEqual({
      outcome: "refused",
      version: 0,
      reason: "closed",
    });
    expect(await act(0, 2, "cat.rocket")).toEqual(done(1));
  });

  test("keeps the room of the whole tree on a task of Сам, for the pen", slow, async () => {
    const height = async () => (await tab().locator("iframe").boundingBox())?.height ?? 0;
    // The riddle keeps rows for its six pairs alone, not for their twelve ends.
    await open({ scene: given.riddle, mode: "child" });
    expect(await height()).toBeLessThan(12 * 32 + 110);
    await open({ scene: vectorScene("tree", "enumeration-2-day-out"), mode: "child" });
    const day = sceneOf(tree, vectorScene("tree", "enumeration-2-day-out"));
    // Eighteen ends, a row of 32 at the least each, below the choices.
    expect(day.count).toBe(18);
    expect(await height()).toBeGreaterThan(18 * 32);
  });
});
