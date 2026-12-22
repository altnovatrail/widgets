// Grade 2's lesson of shape sums on the panel of balance, in the engines, as the platform's host
// plays it: the riddle guessed by a tap on a number; the key, its first step hiding the row of
// options, no row moving once it shows, its steps' states written by taps on a shape taken away as
// on one added, a wrong number written over; the fork's three numbers supposed while the row of
// options is hidden, each row that one breaks ringed at its "=" with the words that it does not fit;
// a task of Сам; and the riddle's rows again. Every state is held to what the kind's rules give in
// Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { balance } from "../kinds/balance/index.ts";
import type { Move } from "../kinds/balance/kind.ts";
import { engines, parts, played } from "./harness.ts";
import {
  at,
  longest,
  scenarios,
  sceneOf,
  slow,
  statesOf,
  vectorScene,
} from "./scenarios.engines.ts";

const riddle = vectorScene("balance", "shape-sums-2-riddle");
const key = vectorScene("balance", "shape-sums-2-key");
const fork = vectorScene("balance", "shape-sums-2-fork");
const own = vectorScene("balance", "shape-sums-2-box-triangle-on-both-sides");
// The states steps 2 and 4 of the key expect, as the lesson writes them.
const circle = '{"chosen":null,"values":{"circle":15},"taken":{}}';
const both = '{"chosen":null,"values":{"circle":15,"square":23},"taken":{}}';

const numbers = (scene: unknown) =>
  (scene as { readonly box: readonly number[] }).box.map((n) => `number-${n}`);
const swap = (shape: string, number: number): Move => ({ swap: { shape, number } });
// The fork's options, in the order the lesson shows them, and the rows each breaks.
const options: readonly Move[] = [11, 21, 5].map((number) => ({
  suppose: { shape: "circle", number },
}));
const broken = [1, 0, 1];

describe.each(engines())("grade 2's lesson of shape sums on balance in %s", (engine) => {
  const { tab, open, reply, states, view, hint, drawn, tapOn, words } = scenarios(
    "balance",
    engine,
    "keys",
  );

  test(
    "lays the stages by view, writes the key's states by taps and plays the fork with the row of options hidden",
    longest,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork, own },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: numbers(key) },
            { scene: "key", moves: [] },
            { scene: "key", moves: [swap("circle", 15)] },
            { scene: "key", moves: [swap("circle", 15)] },
            {
              scene: "fork",
              moves: [],
              hidden: numbers(fork),
              fork: options.map((move, option) => ({ option, move })),
            },
            { scene: "fork", moves: [] },
            { scene: "own", moves: [] },
            { scene: "riddle", moves: [], hidden: numbers(riddle) },
          ],
        },
      });
      // Загадка: the star's 20 guessed for the heart.
      await tapOn("number-20");
      expect(await drawn("rect.mark.chosen")).toBe(1);

      // Ключ, step 1: the rows alone; step 2 shows the row of options under them and moves none.
      await view({ step: 1 });
      const rows = await parts(tab());
      expect([...rows.keys()].filter((id) => id.startsWith("number-"))).toEqual([]);
      expect((await hint(["row-3"], 2, 1))?.outcome).toBe("done");
      await view({ step: 2 });
      const shown = await parts(tab());
      expect([...shown.keys()]).toEqual(expect.arrayContaining(numbers(key)));
      for (const [id, place] of rows) expect(shown.get(id), id).toEqual(place);

      // Step 2: the circle chosen on the copy taken away; the total written, then its half over it.
      await tapOn("row-2-left-2");
      expect(await drawn("rect.mark.picked")).toBe(3);
      await tapOn("number-30", "row-1-left-1", "number-15");
      expect(await drawn("text.written")).toBe(3);
      const last = async () =>
        JSON.stringify(((await states()).at(-1)?.params as { state?: unknown })?.state);
      expect(await last()).toBe(circle);

      // Step 3 opens on the circles step 2 left; step 4 writes the square, the "?" row's too.
      const left = (await states()).length;
      await view({ step: 3 });
      expect((await hint(["row-2-right-1"], 4, 2))?.outcome).toBe("done");
      await view({ step: 4 });
      expect(await states()).toHaveLength(left);
      await tapOn("row-3-left-1", "number-23");
      expect(await last()).toBe(both);
      expect(await drawn("text.written")).toBe(5);
      const written = await parts(tab());
      for (const [id, place] of rows) expect(written.get(id), id).toEqual(place);

      // Развилка: each number supposed lies in the circle and in the "?" row's, its row judged.
      await view({ step: 5 });
      const before = await parts(tab());
      expect([...before.keys()].filter((id) => id.startsWith("number-"))).toEqual([]);
      for (const [option, breaks] of broken.entries()) {
        await view({ step: 5, option });
        expect(await drawn("rect.mark.supposed"), String(option)).toBe(2);
        expect(await drawn("rect.mark.break"), String(option)).toBe(breaks);
        expect(await drawn("text.row-note"), String(option)).toBe(breaks);
        const now = await parts(tab());
        for (const [id, place] of before) expect(now.get(id), id).toEqual(place);
      }
      expect(await words("text.row-note")).toBe("doesn't fit");
      // Its question stands on the scene's first state, nothing supposed.
      await view({ step: 6 });
      expect(await drawn("rect.mark.supposed, rect.mark.break, text.row-note")).toBe(0);
      const asked = await parts(tab());
      for (const [id, place] of before) expect(asked.get(id), id).toEqual(place);

      // Сам: the circle's 25 and the triangle's 36 written, then the answer.
      await view({ step: 7 });
      await tapOn("row-2-left-1", "number-25", "row-3-left-1", "number-36", "number-36");
      // Шкатулка: the riddle's rows with no row of options.
      await view({ step: 8 });
      expect((await hint(["row-3"], 14, 3))?.outcome).toBe("done");

      const [guess, laid, tried, alone] = [riddle, key, fork, own].map((s) => sceneOf(balance, s));
      if (!guess || !laid || !tried || !alone) throw new Error("a scene is missing");
      const learnt = [swap("circle", 30), swap("circle", 15), swap("square", 23)];
      const done = [swap("circle", 25), swap("triangle", 36), { choose: 36 } as Move];
      const learner = (move: Move) => ({ by: "learner", move });
      const walk = (step: number) => ({ by: "walkthrough", step });
      const start = balance.start(tried);
      const sent = (await states()).map((m) => m.params) as { state: unknown; event: unknown }[];
      expect(sent.map((m) => m.state)).toEqual([
        played(balance, guess, balance.start(guess), { choose: 20 }, at(0)),
        balance.start(laid),
        ...statesOf(balance, laid, learnt),
        start,
        ...options.map((move) => played(balance, tried, start, move, at(0))),
        start,
        balance.start(alone),
        ...statesOf(balance, alone, done),
        balance.start(guess),
      ]);
      expect(sent.map((m) => m.event)).toEqual([
        learner({ choose: 20 }),
        walk(1),
        ...learnt.map(learner),
        walk(5),
        ...options.map((_, option) => ({ ...walk(5), option })),
        walk(6),
        walk(7),
        ...done.map(learner),
        walk(8),
      ]);
    },
  );

  test(
    "supposes a number by the tutor's handle while the step hides the row of options, and says in Russian that the row does not fit",
    slow,
    async () => {
      await open({
        mode: "child",
        language: "ru",
        segment: {
          scenes: { fork },
          steps: [{ scene: "fork", moves: [], hidden: numbers(fork) }],
        },
      });
      const suppose = (number: number) => [
        { handle: "suppose", arguments: { shape: "circle", number } },
      ];
      const [other] = await reply({ version: 0, batch: 1 }, suppose(12));
      expect(other?.result).toEqual({ outcome: "refused", version: 0, reason: "not-in-box" });
      const [five] = await reply({ version: 0, batch: 2 }, suppose(5));
      expect(five?.result).toEqual({ outcome: "done", version: 1 });
      expect(await words("text.row-note")).toBe("не сходится");
      // The solver's numbers written over the supposed one leave a level row, with nothing said.
      const [told] = await reply({ version: 1, batch: 3 }, [{ handle: "show_values" }]);
      expect(told?.result).toEqual({ outcome: "done", version: 1 });
      expect(await drawn("rect.mark.break, rect.mark.supposed, text.row-note")).toBe(0);
      const [fits] = await reply({ version: 1, batch: 4 }, suppose(21));
      expect(fits?.result).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("text.row-note")).toBe(0);
    },
  );
});
