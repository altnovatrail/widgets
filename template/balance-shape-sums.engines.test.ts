// The lesson of shape sums on the panel of balance, in the engines, as the platform's host plays
// it: the stages laid by view, each hint of its data a call of highlight on its step's part, the
// states steps 2 and 4 of the key expect the very JSON the lesson writes, the rows keeping every
// item in its place, the fork's three options played out as a take and two suppositions, and the
// solver's showings — each shape's number and the number asked —; and a task of Сам, its handles
// refused in child mode and played in grown-up mode, a batch taken back by one undo. Every state is
// held to what the kind's rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { balance } from "../kinds/balance/index.ts";
import type { Move } from "../kinds/balance/kind.ts";
import { engines, parts, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them: the riddle, played again as Шкатулка; the key's
// three rows with the row of options; the fork's row with a square on both sides; the task of Сам.
const riddle = vectorScene("balance", "shape-sums-lesson-riddle");
const key = vectorScene("balance", "shape-sums-lesson-key");
const fork = vectorScene("balance", "shape-sums-lesson-fork");
const own = vectorScene("balance", "shape-sums-lesson-own");
// The states steps 2 and 4 of the key expect, as the lesson writes them.
const circle = '{"chosen":null,"values":{"circle":4},"taken":{}}';
const both = '{"chosen":null,"values":{"circle":4,"star":7},"taken":{}}';

const choose = (n: number): Move => ({ choose: n });
const swap = (shape: string, number: number): Move => ({ swap: { shape, number } });
// The fork's options: a square off the left side, a square off each side, the 10 off the right.
const options: readonly Move[] = [
  { suppose: { take: "square", from: "left", row: 1 } },
  { take: { thing: "square", row: 1 } },
  { suppose: { take: 10, from: "right", row: 1 } },
];

describe.each(engines())("the lesson of shape sums on balance in %s", (engine) => {
  const { tab, open, reply, states, undo, view, mode, hint, drawn, tapOn } = scenarios(
    "balance",
    engine,
    "keys",
  );

  test(
    "lays the lesson's stages by view, its hints as highlights, the solver's showings, and the states of steps 2 and 4 as the lesson writes them",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork, own },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [swap("circle", 4)] },
            { scene: "key", moves: [swap("circle", 4)] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "own", moves: [] },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "balance", version: 0 });

      // Загадка: the learner guesses 6, the star, by a tap on the box.
      await tapOn("number-6");

      // Ключ, step 1: the hint rings row 2.
      await view({ step: 1 });
      expect(await hint(["row-2"], 2, 1)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("rect.mark.highlight")).toBe(1);
      // Step 2: row 2 again; the tutor writes each shape's number and the answer in one reply, in
      // every copy and at the "?" — no number of the box ringed, since the key asks the numbers
      // written —; the learner's first number takes them away.
      await view({ step: 2 });
      expect(await hint(["row-2"], 2, 2)).toEqual({ outcome: "done", version: 2 });
      const shown = await reply({ version: 2, batch: 3 }, [
        { handle: "show_values" },
        { handle: "show_answer" },
      ]);
      expect(shown.map((a) => a.result)).toEqual([
        { outcome: "done", version: 2 },
        { outcome: "done", version: 2 },
      ]);
      expect(await drawn("g.thing.value")).toBe(6);
      expect(await drawn("rect.mark.answer")).toBe(0);
      expect(await drawn("rect.mark.highlight")).toBe(0);
      await tapOn("row-1-left-1", "number-4");
      expect(await drawn("g.thing.value")).toBe(0);
      const written = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(JSON.stringify(written?.state)).toBe(circle);

      // Step 3: row 1 with the circle's 4 in it. Step 4: the star of row 1; the learner writes 7
      // in every star by taps, and no item moves under the pen's marks.
      await view({ step: 3 });
      expect(await hint(["row-1"], 3, 4)).toEqual({ outcome: "done", version: 3 });
      await view({ step: 4 });
      expect(await hint(["row-1-left-2"], 3, 5)).toEqual({ outcome: "done", version: 3 });
      const before = await parts(tab());
      await tapOn("row-1-left-2", "number-7");
      const after = await parts(tab());
      for (const [id, box] of before) expect(after.get(id), id).toEqual(box);
      const filled = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(JSON.stringify(filled?.state)).toBe(both);

      // Развилка: the hint rings the "="; a square off the left tips the beam, the "=" ringed; a
      // square off each side strikes one on each, the row level; the 10 off the right tips it again.
      // The tutor writes the square's 7 at the "?".
      await view({ step: 5 });
      expect(await hint(["row-1-eq"], 5, 6)).toEqual({ outcome: "done", version: 5 });
      for (const [option, breaks, struck, off] of [
        [0, 1, 0, 1],
        [1, 0, 2, 0],
        [2, 1, 0, 1],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn("rect.mark.break"), String(option)).toBe(breaks);
        expect(await drawn("g.thing.struck"), String(option)).toBe(struck);
        expect(await drawn("g.thing.off"), String(option)).toBe(off);
      }
      const [seven] = await reply({ version: 8, batch: 7 }, [{ handle: "show_answer" }]);
      expect(seven?.result).toEqual({ outcome: "done", version: 8 });
      expect(await drawn("g.thing.value")).toBe(1);
      expect(await drawn("rect.mark.answer")).toBe(1);

      // Сам: the learner writes the triangle's 4 and answers 9 by a tap on the box.
      await view({ step: 6 });
      await tapOn("row-1-left-1", "number-4", "number-9");

      // Шкатулка: the riddle again, its hint row 1; the learner taps 4, the heart.
      await view({ step: 7 });
      expect(await hint(["row-1"], 12, 8)).toEqual({ outcome: "done", version: 12 });
      await tapOn("number-4");

      const walk = (step: number) => ({ by: "walkthrough", step });
      const learner = (move: Move) => ({ by: "learner", move });
      const guess = sceneOf(balance, riddle);
      const rows = sceneOf(balance, key);
      const tried = sceneOf(balance, fork);
      const alone = sceneOf(balance, own);
      const start = (scene: typeof guess) => balance.start(scene);
      const keyed = (state: ReturnType<typeof start>, move: Move, version: number) =>
        played(balance, rows, state, move, at(version));
      const step3 = keyed(start(rows), swap("circle", 4), 0);
      const ownStates = statesOf(balance, alone, [swap("triangle", 4), choose(9)]);
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(balance, guess, start(guess), choose(6), at(0)),
          event: learner(choose(6)),
        },
        // A view that lays the state shown, as steps 2 to 4 of the key do, changes no version.
        { version: 2, state: start(rows), event: walk(1) },
        { version: 3, state: step3, event: learner(swap("circle", 4)) },
        { version: 4, state: keyed(step3, swap("star", 7), 3), event: learner(swap("star", 7)) },
        { version: 5, state: start(tried), event: walk(5) },
        ...options.map((move, option) => ({
          version: 6 + option,
          state: played(balance, tried, start(tried), move, at(5)),
          event: { ...walk(5), option },
        })),
        { version: 9, state: start(alone), event: walk(6) },
        { version: 10, state: ownStates[0], event: learner(swap("triangle", 4)) },
        { version: 11, state: ownStates[1], event: learner(choose(9)) },
        { version: 12, state: start(guess), event: walk(7) },
        {
          version: 13,
          state: played(balance, guess, start(guess), choose(4), at(12)),
          event: learner(choose(4)),
        },
      ]);
    },
  );

  test(
    "refuses the box's handles in child mode on a task of Сам, plays and shows them in grown-up mode, and takes a batch back by one undo",
    slow,
    async () => {
      const scene = sceneOf(balance, own);
      await open({ scene: own, mode: "child" });
      for (const [i, call] of [
        { handle: "swap", arguments: { shape: "star", number: 9 } },
        { handle: "show_values" },
        { handle: "show_answer" },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 1 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      // The learner writes the triangle's 4 by taps.
      await tapOn("row-1-left-1", "number-4");

      await mode("grown_up");
      const moves = [swap("star", 9), choose(9)];
      const answers = await reply({ version: 1, batch: 4 }, [
        { handle: "swap", arguments: { shape: "star", number: 9 } },
        { handle: "choose", arguments: { number: 9 } },
        { handle: "show_values" },
        { handle: "show_answer" },
      ]);
      expect(answers.map((a) => a.result)).toEqual([
        { outcome: "done", version: 2 },
        { outcome: "done", version: 3 },
        { outcome: "done", version: 3 },
        { outcome: "done", version: 3 },
      ]);
      // Every shape holds its number already: only the "?" is written, and 9 ringed in the box.
      expect(await drawn("g.thing.value")).toBe(1);
      expect(await drawn("rect.mark.answer")).toBe(1);
      // Child mode brought back takes away what the tutor showed.
      await mode("child");
      expect(await drawn("g.thing.value")).toBe(0);
      expect(await drawn("rect.mark.answer")).toBe(0);
      await undo();

      const [first] = statesOf(balance, scene, [swap("triangle", 4)]);
      let state = first as NonNullable<typeof first>;
      const tutor = moves.map((move, i) => {
        state = played(balance, scene, state, move, at(1 + i));
        return { version: 2 + i, state, event: { by: "tutor", move } };
      });
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: first, event: { by: "learner", move: swap("triangle", 4) } },
        ...tutor,
        { version: 4, state: first, event: { by: "learner", rewind: "undo" } },
      ]);
    },
  );
});
