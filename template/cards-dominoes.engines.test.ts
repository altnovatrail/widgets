// The lesson on dominoes on the panel of cards, in the engines, as the platform's host plays it:
// the six stages laid by view, each hint of its data a call of highlight on its step's part, the
// state step 4 of the key expects the very JSON the lesson writes, the snake keeping its boxes as
// the taps lay and turn a tile, the fork's three tries played out with the joints they break, and
// the solver's showing — the tile that fills the gap laid there in green the right way round and
// ringed among the tiles to choose —; and a task of Сам, the kind's handles refused in child mode and played in
// grown-up mode, the tutor's tries taken back by one undo. Every state is held to what the kind's
// rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { cards } from "../kinds/cards/index.ts";
import type { Move } from "../kinds/cards/kind.ts";
import { engines, parts, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them: the riddle's snake 1|4, ?|?, 3|6 and the three
// tiles to choose, played again as Шкатулка for the pen; the key's snake and the five tiles to choose; the fork's
// snake and its three tries; the task of Сам, a gap of three; and the three tasks of Узнай.
const riddle = vectorScene("cards", "lesson-dominoes-riddle");
const key = vectorScene("cards", "lesson-dominoes-key");
const fork = vectorScene("cards", "lesson-dominoes-fork");
const solo = vectorScene("cards", "lesson-dominoes-solo");
const recog = vectorScene("cards", "lesson-dominoes-recog");
const box = vectorScene("cards", "lesson-dominoes-box");

// The state step 4 of the key expects, as the lesson writes it: C laid in the gap, turned round.
const turnedC = `{"chosen":[],"laid":{"gap":{"card":"C","turned":true}}}`;

const choose = (part: string): Move => ({ choose: part });
const tries: readonly Move[] = ["A", "B", "C"].map((card) => ({ try: { card } }));

describe.each(engines())("the lesson on dominoes on cards in %s", (engine) => {
  const { tab, open, reply, states, undo, view, mode, hint, drawn, tapOn, words } = scenarios(
    "cards",
    engine,
    "keys",
  );

  test(
    "lays the lesson's stages by view, its hints as highlights, the tile the taps lay and turn, the fork's tries, the solver's showing, and the state of step 4 as the lesson writes it",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork, solo, recog, box },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "fork", moves: [], fork: tries.map((move, option) => ({ option, move })) },
            { scene: "solo", moves: [] },
            { scene: "recog", moves: [] },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cards", version: 0 });

      // Загадка: the learner guesses B, which fits only turned round.
      await tapOn("B");

      // Ключ: one snake for the four steps, each hint a part of it with the dashed mark alone — a
      // tile takes no tag «Hint» —; a step's view takes away the hint before it.
      await view({ step: 1 });
      expect(await hint(["gap"], 2, 1)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await view({ step: 2 });
      expect(await drawn("rect.mark.highlight")).toBe(0);
      expect(await hint(["A"], 2, 2)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("g.tag.hint")).toBe(0);
      await view({ step: 3 });
      expect(await hint(["B"], 2, 3)).toEqual({ outcome: "done", version: 2 });
      // Step 4: the learner taps the gap, then C, which lies in it as 2|5, then the gap again,
      // which turns it to 5|2; the snake and the tiles to choose keep their boxes under the pen's marks.
      await view({ step: 4 });
      expect(await hint(["join:t1:gap"], 2, 4)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("rect.mark.highlight")).toBe(1);
      const before = await parts(tab());
      // The key chooses no tile: C tapped before the gap plays nothing, so the state the step
      // expects holds no choice, and the line under the panel says to tap the gap first.
      await tapOn("C");
      expect(await words("p.bar-said")).toBe("Tap the gap first.");
      await tapOn("gap", "C", "gap");
      expect(await words("p.bar-said")).toBe("");
      expect(await drawn("g.card.tile.faded")).toBe(1);
      const after = await parts(tab());
      for (const [id, b] of before) expect(after.get(id), id).toEqual(b);
      const written = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(JSON.stringify(written?.state)).toBe(turnedC);

      // Развилка: the hint shows the gap; A tried breaks the joint on its right, 1 against 3, B
      // tried as 3|4 breaks it too, 4 against 3, and C, the double, breaks none.
      await view({ step: 5 });
      expect(await hint(["gap"], 5, 5)).toEqual({ outcome: "done", version: 5 });
      for (const [option, breaks] of [
        [0, 1],
        [1, 1],
        [2, 0],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn("g.body.tried"), String(option)).toBe(1);
        expect(await drawn("rect.break"), String(option)).toBe(breaks);
      }
      // The tutor shows the answer: C laid in the gap in green, and ringed among the tiles to choose.
      const [shown] = await reply({ version: 8, batch: 6 }, [{ handle: "show_answer" }]);
      expect(shown?.result).toEqual({ outcome: "done", version: 8 });
      expect(await drawn("g.answer-tile")).toBe(1);
      expect(await drawn("rect.mark.answer")).toBe(1);

      // Сам, a gap of three, for the pen and the taps that lay a tile; Узнай, where the learner
      // taps the task of today's class; Шкатулка, the riddle's snake again, its hint the gap.
      await view({ step: 6 });
      expect(await drawn("g.answer-tile")).toBe(0);
      await view({ step: 7 });
      await tapOn("th1");
      await view({ step: 8 });
      expect(await hint(["gap"], 12, 7)).toEqual({ outcome: "done", version: 12 });
      expect(await drawn("rect.mark.highlight")).toBe(1);

      const walk = (step: number) => ({ by: "walkthrough", step });
      const learner = (move: Move) => ({ by: "learner", move });
      const guess = sceneOf(cards, riddle);
      const snake = sceneOf(cards, key);
      const trial = sceneOf(cards, fork);
      const tasks = sceneOf(cards, recog);
      const start = { chosen: [] };
      const laid: readonly Move[] = [{ place: { at: "gap", card: "C" } }, { turn: { at: "gap" } }];
      const keyStates = statesOf(cards, snake, laid);
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(cards, guess, cards.start(guess), choose("B"), at(0)),
          event: learner(choose("B")),
        },
        // A view that lays the state shown, as steps 2 to 4 of the key do, changes no version.
        { version: 2, state: start, event: walk(1) },
        ...laid.map((move, i) => ({ version: 3 + i, state: keyStates[i], event: learner(move) })),
        { version: 5, state: start, event: walk(5) },
        ...tries.map((move, option) => ({
          version: 6 + option,
          state: played(cards, trial, cards.start(trial), move, at(5)),
          event: { ...walk(5), option },
        })),
        { version: 9, state: start, event: walk(6) },
        { version: 10, state: start, event: walk(7) },
        {
          version: 11,
          state: played(cards, tasks, cards.start(tasks), choose("th1"), at(10)),
          event: learner(choose("th1")),
        },
        { version: 12, state: start, event: walk(8) },
      ]);
    },
  );

  test(
    "refuses the kind's handles in child mode on a task of Сам, lays, turns and shows the answer in grown-up mode",
    slow,
    async () => {
      await open({ scene: solo, mode: "child" });
      for (const [i, call] of [
        { handle: "place", arguments: { at: "gap", card: "D" } },
        { handle: "show_answer" },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 1 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      await mode("grown_up");
      // The tutor lays B, which is no fit, turns it, then lays D in its place; the answer lays D
      // in green over the gap as it lies, 3|2, and rings D among the tiles; a turn where no gap
      // is stops the reply.
      const solved = await reply({ version: 0, batch: 3 }, [
        { handle: "place", arguments: { at: "gap", card: "B" } },
        { handle: "turn", arguments: { at: "gap" } },
        { handle: "place", arguments: { at: "gap", card: "D" } },
        { handle: "show_answer" },
        { handle: "turn", arguments: { at: "t1" } },
        { handle: "show_answer" },
      ]);
      expect(solved.map((a) => a.result)).toEqual([
        { outcome: "done", version: 1 },
        { outcome: "done", version: 2 },
        { outcome: "done", version: 3 },
        { outcome: "done", version: 3 },
        { outcome: "refused", version: 3, reason: "not-a-gap" },
      ]);
      expect(await drawn("g.answer-tile")).toBe(1);
      expect(await drawn("rect.mark.answer")).toBe(1);
      expect(await drawn("g.card.tile.faded")).toBe(1);
      // Child mode brought back takes the answer away.
      await mode("child");
      expect(await drawn("g.answer-tile")).toBe(0);
      const task = sceneOf(cards, solo);
      const moves: readonly Move[] = [
        { place: { at: "gap", card: "B" } },
        { turn: { at: "gap" } },
        { place: { at: "gap", card: "D" } },
      ];
      const tutor = (move: Move) => ({ by: "tutor", move });
      expect((await states()).map((m) => m.params)).toEqual(
        statesOf(cards, task, moves).map((state, i) => ({
          version: 1 + i,
          state,
          event: tutor(moves[i] as Move),
        })),
      );
    },
  );

  test(
    "tries each tile by a reply in grown-up mode on the fork, the joints each breaks ringed, and takes the batch back by one undo",
    slow,
    async () => {
      const trial = sceneOf(cards, fork);
      await open({ scene: fork, mode: "grown_up" });
      const answers = await reply({ version: 0, batch: 1 }, [
        { handle: "try", arguments: { card: "A" } },
        { handle: "try", arguments: { card: "B" } },
      ]);
      expect(answers.map((a) => a.result)).toEqual([
        { outcome: "done", version: 1 },
        { outcome: "done", version: 2 },
      ]);
      // B tried, 3|4, faded over the gap, its right joint ringed.
      expect(await drawn("g.body.tried")).toBe(1);
      expect(await drawn("rect.break")).toBe(1);
      // The answer's C laid over it in green hides the try and its ring, and is ringed among
      // the tiles to choose.
      const [shown] = await reply({ version: 2, batch: 2 }, [{ handle: "show_answer" }]);
      expect(shown?.result).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("g.answer-tile")).toBe(1);
      expect(await drawn("rect.break")).toBe(0);
      expect(await drawn("rect.mark.answer")).toBe(1);
      await undo();
      expect(await drawn("g.body.tried")).toBe(0);
      expect(await drawn("rect.break")).toBe(0);
      const [a, b] = statesOf(cards, trial, tries.slice(0, 2));
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: a, event: { by: "tutor", move: tries[0] } },
        { version: 2, state: b, event: { by: "tutor", move: tries[1] } },
        { version: 3, state: { chosen: [] }, event: { by: "learner", rewind: "undo" } },
      ]);
    },
  );
});
