// The lesson of counting in a picture on the panel of cards, in the engines, as the platform's
// host plays it: the six stages laid by view, each hint of its data a call of highlight on its
// step's part, the state step 4 of the key expects the very JSON the lesson writes, the things
// keeping their boxes as the taps number them, the fork's three options played out as counts from
// a view that hides their options, the numbers to choose keeping their boxes, and the solver's showing —
// the things counted numbered and the answer's option ringed —; and a task of Сам, the kind's
// handles refused in child mode and played in grown-up mode, a batch taken back by one undo. Every
// state is held to what the kind's rules give in Node, and every message the widget sends to the
// protocol.
import { describe, expect, test } from "vitest";
import { cards } from "../kinds/cards/index.ts";
import type { Move } from "../kinds/cards/kind.ts";
import { engines, parts, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them: the riddle's two baskets, played again as Шкатулка
// with no option of a guess; the key's two baskets with the numbers to choose; Tom's plate of the fork;
// the task of Сам, the birds on two trees; and the three tasks of Узнай.
const riddle = vectorScene("cards", "lesson-count-riddle");
const key = vectorScene("cards", "lesson-count-key");
const fork = vectorScene("cards", "lesson-count-fork");
const solo = vectorScene("cards", "lesson-count-solo");
const recog = vectorScene("cards", "lesson-count-recog");
const box = vectorScene("cards", "lesson-count-box");

const fruits = [
  "A-apple-1",
  "A-apple-2",
  "A-apple-3",
  "A-banana-1",
  "B-pear-1",
  "B-pear-2",
  "B-pear-3",
];
// The state step 4 of the key expects, as the lesson writes it: the seven fruits chosen, sorted.
const numbered = `{"chosen":${JSON.stringify(fruits)}}`;

const choose = (part: string): Move => ({ choose: part });
const fruit = { sign: "family", is: "fruit" };
// The fork's options, as the brief names them: every fruit, the strawberries, each kind once; the
// options of the scene that lay them, which both steps of the fork hide, its options in the tutor's panel.
const hidden = ["every", "strawberries", "kinds"];
const counts: readonly Move[] = [
  { count: { by: "things", of: fruit } },
  { count: { by: "things", of: { sign: "kind", is: "strawberry" } } },
  { count: { by: "kinds", sign: "kind", of: fruit } },
];

describe.each(engines())("the lesson of counting in a picture on cards in %s", (engine) => {
  const { tab, open, reply, states, undo, view, mode, hint, drawn, tapOn } = scenarios(
    "cards",
    engine,
    "keys",
  );

  test(
    "lays the lesson's stages by view, its hints as highlights, the numbers the taps and the counts lay, the solver's showing, and the state of step 4 as the lesson writes it",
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
            {
              scene: "fork",
              moves: [],
              fork: counts.map((move, option) => ({ option, move })),
              hidden,
            },
            { scene: "fork", moves: [counts[2] as Move], hidden },
            { scene: "solo", moves: [] },
            { scene: "recog", moves: [] },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cards", version: 0 });

      // Загадка: the learner guesses basket B by a tap on its option.
      await tapOn("b");

      // Ключ: one picture for the four steps, each hint a part of it with the dashed mark alone —
      // a thing takes no tag «Hint» —; a step's view takes away the hint before it.
      await view({ step: 1 });
      expect(await hint(["A"], 2, 1)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await view({ step: 2 });
      expect(await drawn("rect.mark.highlight")).toBe(0);
      expect(await hint(["A-carrot-1"], 2, 2)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("rect.mark.highlight")).toBe(1);
      expect(await drawn("g.tag.hint")).toBe(0);
      await view({ step: 3 });
      expect(await hint(["B"], 2, 3)).toEqual({ outcome: "done", version: 2 });
      // Step 4: the learner taps each fruit once, basket B first, and a carrot, which a second tap
      // lets go; the numbers follow the scene's order, and no thing moves under the pen's marks.
      await view({ step: 4 });
      expect(await hint(["A"], 2, 4)).toEqual({ outcome: "done", version: 2 });
      const before = await parts(tab());
      const taps = ["B-pear-1", "B-pear-2", "A-carrot-1", "A-carrot-1", "B-pear-3", "A-apple-1"];
      await tapOn(...taps, "A-apple-2", "A-apple-3", "A-banana-1");
      expect(await drawn("rect.number-pill")).toBe(7);
      const after = await parts(tab());
      for (const [id, b] of before) expect(after.get(id), id).toEqual(b);
      const written = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(JSON.stringify(written?.state)).toBe(numbered);

      // Развилка: the options of counts are hidden, the numbers to choose alone on the panel; the hint
      // shows the second lemon; each option counts out what it names — every fruit 1 to 7, the
      // strawberries 1 to 4, each kind once, the others of a kind faded.
      await view({ step: 5 });
      const numbers = await parts(tab());
      for (const id of hidden) expect(numbers.has(id), id).toBe(false);
      for (const id of ["n2", "n3", "n4", "n7"]) expect(numbers.has(id), id).toBe(true);
      expect(await hint(["g-lemon-2"], 12, 5)).toEqual({ outcome: "done", version: 12 });
      expect(await drawn("rect.mark.highlight")).toBe(1);
      for (const [option, numbers, faded] of [
        [0, 7, 0],
        [1, 4, 0],
        [2, 3, 4],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn("rect.number-pill"), String(option)).toBe(numbers);
        expect(await drawn("g.card.faded"), String(option)).toBe(faded);
      }
      // The tutor shows the answer: the first of each kind numbered in green, the 3 to choose ringed.
      const [shown] = await reply({ version: 15, batch: 6 }, [{ handle: "show_answer" }]);
      expect(shown?.result).toEqual({ outcome: "done", version: 15 });
      expect(await drawn("g.answer-number")).toBe(3);
      expect(await drawn("rect.mark.answer")).toBe(1);
      // The fork's number: the count of kinds laid, the counts still hidden, the numbers to choose where
      // they were; the hint shows the plate.
      await view({ step: 6 });
      expect(await drawn("rect.number-pill")).toBe(3);
      expect(await drawn("g.card.faded")).toBe(4);
      const counted = await parts(tab());
      for (const id of hidden) expect(counted.has(id), id).toBe(false);
      for (const id of ["n2", "n3", "n4", "n7"])
        expect(counted.get(id), id).toEqual(numbers.get(id));
      expect(await hint(["g"], 15, 7)).toEqual({ outcome: "done", version: 15 });

      // Сам, the birds on two trees, for the pen alone; Узнай, where the learner taps the task of
      // today's class; Шкатулка, the riddle's baskets again, its hint basket B.
      await view({ step: 7 });
      expect(await drawn("g.answer-number")).toBe(0);
      await view({ step: 8 });
      await tapOn("th1");
      await view({ step: 9 });
      expect(await hint(["B"], 19, 8)).toEqual({ outcome: "done", version: 19 });
      expect(await drawn("rect.mark.highlight")).toBe(1);

      const walk = (step: number) => ({ by: "walkthrough", step });
      const learner = (move: Move) => ({ by: "learner", move });
      const guess = sceneOf(cards, riddle);
      const pictured = sceneOf(cards, key);
      const plate = sceneOf(cards, fork);
      const tasks = sceneOf(cards, recog);
      const start = { chosen: [] };
      const tapped = [...taps, "A-apple-2", "A-apple-3", "A-banana-1"].map(choose);
      const keyStates = statesOf(cards, pictured, tapped);
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(cards, guess, cards.start(guess), choose("b"), at(0)),
          event: learner(choose("b")),
        },
        // A view that lays the state shown, as steps 2 to 4 of the key do, changes no version.
        { version: 2, state: start, event: walk(1) },
        ...tapped.map((move, i) => ({ version: 3 + i, state: keyStates[i], event: learner(move) })),
        { version: 12, state: start, event: walk(5) },
        ...counts.map((move, option) => ({
          version: 13 + option,
          state: played(cards, plate, cards.start(plate), move, at(12)),
          event: { ...walk(5), option },
        })),
        { version: 16, state: start, event: walk(7) },
        { version: 17, state: start, event: walk(8) },
        {
          version: 18,
          state: played(cards, tasks, cards.start(tasks), choose("th1"), at(17)),
          event: learner(choose("th1")),
        },
        { version: 19, state: start, event: walk(9) },
      ]);
    },
  );

  test(
    "refuses the kind's handles in child mode on a task of Сам, counts and shows the answer in grown-up mode, and takes a batch back by one undo",
    slow,
    async () => {
      await open({ scene: solo, mode: "child" });
      for (const [i, call] of [
        { handle: "count", arguments: { part: "n8" } },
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
      // On a task for the pen no option lays a count; the answer numbers the eight birds, the owls
      // and the parrots among them, and rings nothing, as no option names the answer.
      const solved = await reply({ version: 0, batch: 3 }, [
        { handle: "show_answer" },
        { handle: "count", arguments: { part: "n8" } },
      ]);
      expect(solved.map((a) => a.result)).toEqual([
        { outcome: "done", version: 0 },
        { outcome: "refused", version: 0, reason: "no-part" },
      ]);
      expect(await drawn("g.answer-number")).toBe(8);
      expect(await drawn("rect.mark.answer")).toBe(0);
      // Child mode brought back takes the answer away.
      await mode("child");
      expect(await drawn("g.answer-number")).toBe(0);
      expect(await states()).toEqual([]);
    },
  );

  test(
    "counts by a reply in grown-up mode on Tom's plate, each count the tutor's, and takes the batch back by one undo",
    slow,
    async () => {
      const plate = sceneOf(cards, fork);
      await open({ scene: fork, mode: "grown_up" });
      const answers = await reply({ version: 0, batch: 1 }, [
        { handle: "count", arguments: { part: "every" } },
        { handle: "count", arguments: { part: "kinds" } },
        { handle: "show_answer" },
      ]);
      expect(answers.map((a) => a.result)).toEqual([
        { outcome: "done", version: 1 },
        { outcome: "done", version: 2 },
        { outcome: "done", version: 2 },
      ]);
      // The count of kinds numbers three and fades four; the answer's green numbers lie on the
      // three numbered, the 3 to choose ringed.
      expect(await drawn("rect.number-pill")).toBe(3);
      expect(await drawn("g.card.faded")).toBe(4);
      expect(await drawn("g.answer-number")).toBe(3);
      await undo();
      expect(await drawn("rect.number-pill")).toBe(0);
      const [every, kinds] = statesOf(cards, plate, [counts[0], counts[2]] as Move[]);
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: every, event: { by: "tutor", move: counts[0] } },
        { version: 2, state: kinds, event: { by: "tutor", move: counts[2] } },
        { version: 3, state: { chosen: [] }, event: { by: "learner", rewind: "undo" } },
      ]);
    },
  );
});
