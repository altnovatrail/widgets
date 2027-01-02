// The handles and the lesson of legs and ears on the panel of bars, in the engines, as the
// platform's host plays them: the lesson's stages laid by view — the riddle's cat and hens, the key
// with no button for its first three steps and with the ducks' button for the fourth, the fork's
// six heads, the riddle again as Шкатулка —, each hint of its data a call of highlight on its
// step's part; the solver's showings — the count in steps at the things and under the bar, the
// answer's things faded behind the fence, its heads and its option ringed —, each gone at the next
// view or the next state; the key's cells and options where they were once its button comes and
// while the riddle's fence widens for the hens; step 4 laid by five taps to the very state the
// lesson writes; the fork's options played by view; the task of Сам as a task's scene, its handles
// refused in child mode and played in grown-up mode, child mode brought back taking the showing
// away; and Узнай, the lesson's one stage of another kind, on the panel of cards. Every state is
// held to what the kind's rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { things as bars } from "../kinds/bars/index.ts";
import type { Move, Scene, State } from "../kinds/bars/kind.ts";
import { things as cards } from "../kinds/cards/index.ts";
import { engines, parts, played } from "./harness.ts";
import { at, reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them, and the task of Сам it names.
const given = {
  riddle: vectorScene("bars", "bars-lesson-riddle"),
  key: vectorScene("bars", "bars-lesson-key"),
  notebook: vectorScene("bars", "bars-lesson-notebook"),
  fork: vectorScene("bars", "bars-lesson-fork"),
  own: vectorScene("bars", "legs-and-ears-ducks-and-hidden-cows"),
};
const read = (name: keyof typeof given): Scene => sceneOf(bars, given[name]);

// Узнай: three cards of tasks, the first of today's class — things that each have the same number
// of legs, told by the statement.
const recog = {
  signs: [
    {
      id: "class",
      label: "class",
      values: [
        { id: "legs-and-ears", label: "Legs, ears and wheels" },
        { id: "compare-groups", label: "Comparing groups" },
        { id: "count-objects", label: "Counting things" },
      ],
    },
  ],
  groups: [
    {
      id: "tasks",
      cards: [
        {
          id: "le0",
          text: "A hen has 2 legs and a cat has 4. How many legs do 3 hens and 1 cat have?",
          signs: { class: "legs-and-ears" },
        },
        {
          id: "le1",
          text: "Are there more cats or more dogs in the garden?",
          signs: { class: "compare-groups" },
        },
        {
          id: "le2",
          text: "How many apples are on the tree?",
          signs: { class: "count-objects" },
        },
      ],
    },
  ],
  choose: {},
  goal: { signs: { sign: "class", is: "legs-and-ears" } },
};

const choose = (option: string): Move => ({ choose: option });
const add = (thing: string, count = 1): Move => ({ add: { to: "fence", thing, count } });
const take = (thing: string): Move => ({ take: { from: "fence", thing, count: 1 } });
const grow = (count: number): Move => ({ grow: { in: "fence", count } });
// The fork's options: 1 cat, 3 cats, 2 cats.
const options: readonly Move[] = [grow(1), grow(3), grow(2)];

const count = "text.shown-count";
const step = "text.shown-step";
const faded = "rect.strip.faded";
const answer = "rect.mark.answer";

describe.each(engines())("the lesson of legs and ears on bars in %s", (engine) => {
  const { tab, open, reply, states, view, mode, hint, drawn, tapOn, shows, moved } = scenarios(
    "bars",
    engine,
    "keys",
  );
  const done = (version: number) => ({ outcome: "done", version });
  const walk = (step: number) => ({ by: "walkthrough", step });
  const last = async () =>
    ((await states()).at(-1)?.params as { state?: State } | undefined)?.state;
  const boxesOf = async (ids: readonly string[]) => {
    const laid = await parts(tab());
    return ids.map((id) => laid.get(id));
  };

  test(
    "lays the stages by view, its hints as highlights, the solver's count in steps and answer, step 4 by taps to the lesson's state and the fork's options",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "notebook", moves: [] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "bars", version: 0 });

      // Загадка: the learner guesses 6 hens by a tap.
      await tapOn("option-6");
      expect(await drawn("rect.option-chosen")).toBe(1);

      // Ключ, steps 1 to 3: the hint of each — the dog, the sock 5, the gap 5-6 — and the tutor's
      // showings: the dog's 4 and the ducks' 2 to 6 under the bar, then three ducks faded behind
      // the fence and the option 3 ringed.
      await view({ step: 1 });
      expect(await hint(["yard-1"], 2, 1)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      expect(await drawn("rect.button")).toBe(0);
      expect(await shows(2, 2, [{ handle: "show_steps" }], [count, step])).toEqual([1, 3]);
      await view({ step: 2 });
      expect(await hint(["5"], 2, 3)).toEqual(done(2));
      expect(await drawn(`${count}, ${step}`)).toBe(0);
      await view({ step: 3 });
      expect(await hint(["5-6"], 2, 4)).toEqual(done(2));
      expect(await shows(2, 5, [{ handle: "show_answer" }], [faded, answer])).toEqual([6, 1]);
      const kept = ["1", "10", "5-6", "option-3", "yard"];
      const laid = await boxesOf(kept);

      // Ключ, step 4, the notebook: the ducks' button comes and nothing moves; the hint the button;
      // four taps, the fourth duck taken back by a tap on a duck, to the lesson's state, the count
      // in steps written by the state; the answer the option alone, the tutor's steps none where
      // the state writes its own.
      await view({ step: 4 });
      expect(await drawn(`${faded}, ${answer}`)).toBe(0);
      expect(await drawn("rect.button")).toBe(1);
      expect(await boxesOf(kept)).toEqual(laid);
      expect(await hint(["add-fence-duck"], 3, 6)).toEqual(done(3));
      await tapOn(...Array.from({ length: 4 }, () => "add-fence-duck"), "fence-4");
      expect(await last()).toEqual({
        counts: { yard: { dog: 1 }, fence: { duck: 3 } },
        chosen: null,
      });
      expect(await drawn("text.step")).toBe(3);
      expect(
        await shows(
          8,
          7,
          [{ handle: "show_steps" }, { handle: "show_answer" }],
          [count, step, faded, answer],
        ),
      ).toEqual([1, 0, 0, 1]);

      // Развилка: the hint the first head; every head counted at a hen's two and the cats' two more
      // under the bar, the two heads grown ringed; the options by view, the showings gone.
      await view({ step: 5 });
      expect(await hint(["fence-1"], 9, 8)).toEqual(done(9));
      expect(
        await shows(
          9,
          9,
          [{ handle: "show_steps" }, { handle: "show_answer" }],
          [count, step, answer],
        ),
      ).toEqual([6, 2, 2]);
      for (const option of [0, 1, 2]) await view({ step: 5, option });
      expect(await drawn(`${count}, ${step}, ${answer}`)).toBe(0);

      // Шкатулка: the riddle again, the hint the cat; the count in steps and the answer together,
      // the fence widened for four hens and nothing of the bar or the options moved, all gone at
      // the learner's tap on 4.
      await view({ step: 6 });
      expect(await hint(["yard-1"], 13, 10)).toEqual(done(13));
      const bar = ["1", "12", "11-12", "option-4", "option-8"];
      const before = await boxesOf(bar);
      expect(
        await shows(
          13,
          11,
          [{ handle: "show_steps" }, { handle: "show_answer" }],
          [count, step, faded, answer],
        ),
      ).toEqual([1, 4, 8, 1]);
      expect(await boxesOf(bar)).toEqual(before);
      await tapOn("option-4");
      expect(await drawn(`${count}, ${step}, ${faded}, ${answer}`)).toBe(0);

      const [riddle, key, notebook, fork] = [
        read("riddle"),
        read("key"),
        read("notebook"),
        read("fork"),
      ];
      const forked = options.map((move) => played(bars, fork, bars.start(fork), move, at(9)));
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(bars, riddle, bars.start(riddle), choose("6"), at(0)),
          event: { by: "learner", move: choose("6") },
        },
        { version: 2, state: bars.start(key), event: walk(1) },
        { version: 3, state: bars.start(notebook), event: walk(4) },
        ...reports(bars, notebook, bars.start(notebook), 3, [
          ...[1, 2, 3, 4].map(() => add("duck")),
          take("duck"),
        ]),
        { version: 9, state: bars.start(fork), event: walk(5) },
        ...forked.map((state, option) => ({
          version: 10 + option,
          state,
          event: { ...walk(5), option },
        })),
        { version: 13, state: bars.start(riddle), event: walk(6) },
        {
          version: 14,
          state: played(bars, riddle, bars.start(riddle), choose("4"), at(13)),
          event: { by: "learner", move: choose("4") },
        },
      ]);
    },
  );

  test(
    "refuses the moves and the showings in child mode on the task of Сам, lays them once grown-up mode opens, and takes the showing away when child mode comes back",
    slow,
    async () => {
      await open({ scene: given.own, mode: "child" });
      expect(await hint(["pond-1"], 0, 1)).toEqual(done(0));
      for (const [i, call] of [
        { handle: "show_answer" },
        { handle: "show_steps" },
        { handle: "add", arguments: { to: "fence", thing: "cow", count: 1 } },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      expect(await drawn(`${count}, ${faded}`)).toBe(0);
      // The learner adds a cow, which no answer checks.
      await tapOn("add-fence-cow");

      await mode("grown_up");
      // The answer: two cows more faded behind the fence; the ducks' 2, 4, 6 and the cows' 4, 8,
      // 12 under the bar.
      expect(
        await shows(
          1,
          5,
          [{ handle: "show_answer" }, { handle: "show_steps" }],
          [faded, count, step],
        ),
      ).toEqual([8, 3, 3]);
      await mode("child");
      expect(await drawn(`${faded}, ${count}, ${step}`)).toBe(0);
      await mode("grown_up");
      await moved(1, 6, "add", { to: "fence", thing: "cow", count: 2 });
      const own = read("own");
      const first = played(bars, own, bars.start(own), add("cow"), at(0));
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: first, event: { by: "learner", move: add("cow") } },
        ...reports(bars, own, first, 1, [add("cow", 2)], "tutor"),
      ]);
    },
  );
});

describe.each(engines())("Узнай of the lesson of legs and ears on cards in %s", (engine) => {
  const { tab, open, states, tapOn } = scenarios("cards", engine, "keys");

  test(
    "lays the three tasks, and takes the learner's tap on one, then on the task of the class",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: { scenes: { recog }, steps: [{ scene: "recog", moves: [] }] },
      });
      expect(ready.result).toMatchObject({ kind: "cards", version: 0 });
      const laid = await parts(tab());
      for (const id of ["le0", "le1", "le2"]) expect(laid.get(id), id).toBeDefined();
      await tapOn("le1", "le0");
      const tasks = sceneOf(cards, recog);
      const taps = [{ choose: "le1" }, { choose: "le0" }];
      const reported = reports(cards, tasks, cards.start(tasks), 0, taps);
      expect((await states()).map((m) => m.params)).toEqual(reported);
      expect(reported.map(({ state }) => cards.meets(tasks, state))).toEqual([false, true]);
    },
  );
});
