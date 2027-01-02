// The handles and the lesson who has what on the panel of logic, in the engines, as the platform's
// host plays them: the lesson's stages laid by view, each hint of its data a call of highlight on
// its step's part, the solver's showings — a step of the derivation with its line under the panel
// and the answer —, the state step 4 of the key expects the very JSON the lesson writes with no
// part moving, the fork's three options played out as suppositions and its answer on the scene
// that asks it; the task of Сам as a task's scene, its handles refused in child mode and played in
// grown-up mode, a batch taken back by one undo and a reply stopped at its first stale call; and
// Узнай, the lesson's one stage of another kind, on the panel of cards. Every state is held to
// what the kind's rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { things as cards } from "../kinds/cards/index.ts";
import { logic } from "../kinds/logic/index.ts";
import type { Move, Scene, State } from "../kinds/logic/kind.ts";
import { engines, parts, played } from "./harness.ts";
import {
  at,
  longest,
  type Reported,
  reports,
  scenarios,
  sceneOf,
  slow,
  vectorScene,
} from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them: the riddle, played again as Шкатулка; the key's
// table for its four steps; the fork's row of houses, and the same row with the question of its
// answer; the task of Сам.
const given = {
  riddle: vectorScene("logic", "logic-lesson-riddle"),
  key: vectorScene("logic", "logic-lesson-key"),
  fork: vectorScene("logic", "logic-lesson-fork"),
  answer: vectorScene("logic", "logic-lesson-fork-answer"),
  own: vectorScene("logic", "who-has-what-hat-scarf-umbrella"),
};
const recog = vectorScene("cards", "lesson-who-has-what-recog");
// The state step 4 of the key expects, as the lesson writes it.
const written = '{"pairs":{"kit":"drum","remy":"robot","zuri":"kite"},"chosen":null}';

const fill = (slot: string, thing: string): Move => ({ fill: { at: slot, thing } });
const choose = (thing: string): Move => ({ choose: thing });
// The fork's options: house 3, next to Una; house 2, which leaves Teo no house; house 1, which fits.
const options: readonly Move[] = ["3", "2", "1"].map((house) => ({
  suppose: { pairs: { mae: house } },
}));

const read = (name: keyof typeof given): Scene => sceneOf(logic, given[name]);
const from = (name: keyof typeof given, version: number, moves: readonly Move[]) =>
  reports(logic, read(name), logic.start(read(name)), version, moves);

describe.each(engines())("the lesson who has what on logic in %s", (engine) => {
  const { tab, open, reply, states, undo, view, mode, hint, drawn, words, tapOn } = scenarios(
    "logic",
    engine,
    "keys",
  );
  const done = (version: number) => ({ outcome: "done", version });
  // What a child's task answers a handle of the class solve.
  const barred = { outcome: "refused", version: 0, reason: "not-allowed" };
  const last = async () =>
    JSON.stringify(((await states()).at(-1)?.params as { state?: unknown } | undefined)?.state);
  /** The line of a step under the panel, or null while the panel says none. */
  const line = async () =>
    (await drawn("p.solver:not([hidden])")) === 0 ? null : await words("p.solver");

  test(
    "lays the lesson's stages by view, its hints as highlights, the solver's steps and answers, the fork's suppositions, and the state of step 4 as the lesson writes it",
    longest,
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
            { scene: "key", moves: [] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "answer", moves: [] },
            { scene: "own", moves: [] },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "logic", version: 0 });

      // Загадка: the learner guesses Nia by a tap on the row of options.
      await tapOn("box-nia");

      // Ключ, steps 1 and 2: the hints ring Zuri's row and the kite's column.
      await view({ step: 1 });
      const table = await parts(tab());
      expect(await hint(["row:zuri"], 2, 1)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await view({ step: 2 });
      expect(await hint(["col:kite"], 2, 2)).toEqual(done(2));
      // The tutor shows the second step of the derivation: Zuri's row crossed but for the kite,
      // ticked, and why, under the panel; the reply takes the hint away.
      const [second] = await reply({ version: 2, batch: 3 }, [
        { handle: "show_step", arguments: { n: 2 } },
      ]);
      expect(second?.result).toEqual(done(2));
      expect(await drawn("path.cross.shown")).toBe(2);
      expect(await drawn("path.tick.shown")).toBe(1);
      expect(await line()).toBe("Step 2: by clue 1.");
      expect(await drawn("rect.mark.highlight")).toBe(0);

      // Step 3 lays the state shown, so no version grows; the hint rings Kit's row. The tutor
      // shows the last step and the answer in one reply: the later stands alone — every cell
      // ticked or crossed, each name under its toy in the solver's green, Remy framed in the box.
      await view({ step: 3 });
      expect(await hint(["row:kit"], 2, 4)).toEqual(done(2));
      expect(await line()).toBeNull();
      const shown = await reply({ version: 2, batch: 5 }, [
        { handle: "show_step", arguments: { n: 4 } },
        { handle: "show_answer" },
      ]);
      expect(shown.map((a) => a.result)).toEqual([done(2), done(2)]);
      expect(await drawn("path.tick.shown")).toBe(3);
      expect(await drawn("path.cross.shown")).toBe(6);
      expect(await drawn("text.held.shown")).toBe(3);
      expect(await drawn("rect.mark.answer")).toBe(1);
      expect(await line()).toBeNull();

      // Step 4: the hint rings the drum's column, and its reply takes the answer away. The learner
      // puts Remy under the drum, the trap, then Kit, Zuri under the kite and Remy under the
      // robot: the state is the lesson's, and no part has moved under the pen's marks.
      await view({ step: 4 });
      expect(await hint(["col:drum"], 2, 6)).toEqual(done(2));
      expect(await drawn("path.shown")).toBe(0);
      expect(await drawn("rect.mark.answer")).toBe(0);
      await tapOn("slot:drum", "box-remy", "slot:drum", "box-kit");
      await tapOn("slot:kite", "box-zuri", "slot:robot", "box-remy");
      expect(await last()).toBe(written);
      expect(await drawn("text.held.filled")).toBe(3);
      expect(await parts(tab())).toEqual(table);

      // Развилка: the hint rings house 3. Mae in house 3 breaks the first clue, houses 3 and 4
      // ringed; in house 2 she leaves Teo no house, houses 1 and 3 ringed and the bar saying so;
      // in house 1 every clue holds, and Lio and Teo follow, faded.
      await view({ step: 5 });
      expect(await hint(["3"], 7, 7)).toEqual(done(7));
      for (const [option, faded, rings, said] of [
        [0, 1, 2, 0],
        [1, 1, 2, 1],
        [2, 3, 0, 0],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn("text.held.supposed"), String(option)).toBe(faded);
        expect(await drawn("rect.mark.break"), String(option)).toBe(rings);
        expect(await drawn("text.bar-said"), String(option)).toBe(said);
      }
      // The fork's scene asks nothing, so the solver has nothing to show on it.
      const [none] = await reply({ version: 10, batch: 8 }, [{ handle: "show_answer" }]);
      expect(none?.result).toEqual({ outcome: "refused", version: 10, reason: "no-goal" });

      // The fork's answer, on the same row with its question: the tutor shows the try of the
      // derivation — Mae crossed under house 2 and laid under house 1, and the line of why —,
      // then the answer, each name under its house and Teo framed. The learner's tap on Lio, the
      // trap, takes the showing away; the tap on Teo answers.
      await view({ step: 6 });
      const row = await parts(tab());
      const [tried] = await reply({ version: 11, batch: 9 }, [
        { handle: "show_step", arguments: { n: 5 } },
      ]);
      expect(tried?.result).toEqual(done(11));
      expect(await drawn("text.held.shown")).toBe(2);
      expect(await drawn("path.cross.shown")).toBe(1);
      expect(await line()).toBe("Step 5: a try, which leaves Teo no place.");
      expect(await parts(tab())).toEqual(row);
      const [told] = await reply({ version: 11, batch: 10 }, [{ handle: "show_answer" }]);
      expect(told?.result).toEqual(done(11));
      expect(await drawn("text.held.shown")).toBe(3);
      expect(await drawn("path.cross.shown")).toBe(0);
      expect(await drawn("rect.mark.answer")).toBe(1);
      expect(await line()).toBeNull();
      await tapOn("box-lio");
      expect(await drawn("text.held.shown")).toBe(0);
      expect(await drawn("rect.mark.answer")).toBe(0);
      await tapOn("box-teo");

      // Сам: a tap on Umbrella before a slot plays nothing, as the scene plays fill; the learner
      // puts it in Priya's slot. Шкатулка: the riddle again, its hint Otto's row; the tutor shows
      // the step of Otto's clue, and the learner taps Suri.
      await view({ step: 7 });
      await tapOn("box-umbrella", "slot:priya", "box-umbrella");
      await view({ step: 8 });
      expect(await hint(["row:otto"], 16, 11)).toEqual(done(16));
      const [otto] = await reply({ version: 16, batch: 12 }, [
        { handle: "show_step", arguments: { n: 2 } },
      ]);
      expect(otto?.result).toEqual(done(16));
      expect(await drawn("path.cross.shown")).toBe(2);
      expect(await drawn("path.tick.shown")).toBe(1);
      await tapOn("box-suri");
      expect(await drawn("path.shown")).toBe(0);
      expect(await line()).toBeNull();

      const laid = (name: keyof typeof given, version: number, step: number): Reported<State> => ({
        version,
        state: logic.start(read(name)),
        event: { by: "walkthrough", step },
      });
      expect((await states()).map((m) => m.params)).toEqual([
        ...from("riddle", 0, [choose("nia")]),
        // A view that lays the state shown, as steps 2 to 4 of the key do, changes no version.
        laid("key", 2, 1),
        ...from("key", 2, [
          fill("drum", "remy"),
          fill("drum", "kit"),
          fill("kite", "zuri"),
          fill("robot", "remy"),
        ]),
        laid("fork", 7, 5),
        ...options.map((move, option) => ({
          version: 8 + option,
          state: played(logic, read("fork"), logic.start(read("fork")), move, at(7)),
          event: { by: "walkthrough", step: 5, option },
        })),
        laid("answer", 11, 6),
        ...from("answer", 11, [choose("lio"), choose("teo")]),
        laid("own", 14, 7),
        ...from("own", 14, [fill("priya", "umbrella")]),
        laid("riddle", 16, 8),
        ...from("riddle", 16, [choose("suri")]),
      ]);
    },
  );

  test(
    "refuses the kind's handles in child mode on the task of Сам, plays and shows them in grown-up mode, takes a batch back by one undo and stops a reply at its first stale call",
    slow,
    async () => {
      const scene = read("own");
      await open({ scene: given.own, mode: "child" });
      expect(await hint(["row:oskar"], 0, 1)).toEqual(done(0));
      for (const [i, call] of [
        { handle: "choose", arguments: { thing: "umbrella" } },
        { handle: "fill", arguments: { at: "priya", thing: "umbrella" } },
        { handle: "suppose", arguments: { pairs: { priya: "umbrella" } } },
        { handle: "show_step", arguments: { n: 1 } },
        { handle: "show_answer" },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual(barred);
      }
      // The learner puts the hat in Priya's slot, the trap.
      await tapOn("slot:priya", "box-hat");

      // Grown-up mode: the tutor chooses the umbrella and puts it in Priya's slot, then shows a
      // step and the answer: the table ticked and crossed, the hat and the scarf laid in their
      // names' slots, Priya's left as the tutor filled it, and the umbrella framed in the box.
      await mode("grown_up");
      const moves = [choose("umbrella"), fill("priya", "umbrella")];
      const answers = await reply({ version: 1, batch: 7 }, [
        { handle: "choose", arguments: { thing: "umbrella" } },
        { handle: "fill", arguments: { at: "priya", thing: "umbrella" } },
        { handle: "show_step", arguments: { n: 2 } },
        { handle: "show_answer" },
      ]);
      expect(answers.map((a) => a.result)).toEqual([done(2), done(3), done(3), done(3)]);
      expect(await drawn("path.tick.shown")).toBe(3);
      expect(await drawn("path.cross.shown")).toBe(6);
      expect(await drawn("g.thing.shown")).toBe(2);
      expect(await drawn("g.thing.filled")).toBe(1);
      expect(await drawn("rect.mark.answer")).toBe(1);
      expect(await line()).toBeNull();
      // Child mode brought back takes away what the tutor showed.
      await mode("child");
      expect(await drawn("path.shown")).toBe(0);
      expect(await drawn("rect.mark.answer")).toBe(0);
      await undo();
      // The learner puts the scarf there: a reply to the version before it is stale at its move.
      await mode("grown_up");
      await tapOn("slot:priya", "box-scarf");
      const stale = await reply({ version: 4, batch: 8 }, [
        { handle: "highlight", arguments: { parts: ["col:scarf"] } },
        { handle: "fill", arguments: { at: "priya", thing: "umbrella" } },
      ]);
      expect(stale.map((a) => a.result)).toEqual([done(5), { outcome: "stale", version: 5 }]);

      const [first] = reports(logic, scene, logic.start(scene), 0, [fill("priya", "hat")]);
      const guessed = (first as Reported<State>).state;
      expect((await states()).map((m) => m.params)).toEqual([
        first,
        ...reports(logic, scene, guessed, 1, moves, "tutor"),
        { version: 4, state: guessed, event: { by: "learner", rewind: "undo" } },
        ...reports(logic, scene, guessed, 4, [fill("priya", "scarf")]),
      ]);
    },
  );
});

describe.each(engines())("Узнай of the lesson who has what on cards in %s", (engine) => {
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
      for (const id of ["th0", "th1", "th2"]) expect(laid.get(id), id).toBeDefined();
      await tapOn("th1", "th0");
      const tasks = sceneOf(cards, recog);
      const taps = [{ choose: "th1" }, { choose: "th0" }];
      const reported = reports(cards, tasks, cards.start(tasks), 0, taps);
      expect((await states()).map((m) => m.params)).toEqual(reported);
      expect(reported.map(({ state }) => cards.meets(tasks, state))).toEqual([false, true]);
    },
  );
});
