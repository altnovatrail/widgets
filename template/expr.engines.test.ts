// The handles and the lesson of rules on the panel of expr, in the engines, as the platform's host
// plays them: the lesson's stages laid by view, each hint of its data a call of highlight on its
// step's part, the solver's showings — the run, the machine turned round and the answer —, the
// key on one scene whose steps 1 to 3 hide the turned boxes and the operations, the state step 4
// expects the very JSON the lesson writes with no part shown moving, a step that shows what the one
// before hid taking the tutor's showings away, and the
// fork's three options played out as suppositions; and the task of Сам as a task's scene, its
// handles refused in child mode and played in grown-up mode, a batch taken back by one undo and a
// reply stopped at its first stale call. Every state is held to what the kind's rules give in Node,
// and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { expr } from "../kinds/expr/index.ts";
import type { Move, Scene, State } from "../kinds/expr/kind.ts";
import { engines, parts, played } from "./harness.ts";
import {
  at,
  type Reported as Report,
  reports as reportsOf,
  scenarios,
  sceneOf,
  slow,
  vectorScene,
} from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them: the riddle, played again as Шкатулка; the key's
// machine with its turned row for its four steps; the fork; the task of Сам.
const given = {
  riddle: vectorScene("expr", "expr-lesson-riddle"),
  key: vectorScene("expr", "expr-lesson-key"),
  fork: vectorScene("expr", "expr-lesson-fork"),
  own: vectorScene("expr", "rules-machine-what-went-in-take-four"),
};
// What the key's steps 1 to 3 hide: the turned boxes and the operations of the row of options.
const hidden = ["turn-op-1", "turn-op-2", "box-add-3", "box-take-3", "box-take-5"];
// The state step 4 of the key expects, as the lesson writes it.
const undone = '{"filled":{"tile-2":15,"turn-op-1":"-5","turn-op-2":"+3"},"chosen":null}';

const fill = (place: string, card: number | string): Move => ({ fill: { at: place, card } });
const choose = (card: number): Move => ({ choose: card });
// The fork's options: 3, which "-4" cannot take 4 from; 15, which comes out at 17; 11, which fits.
const options: readonly Move[] = [3, 15, 11].map((number) => ({ suppose: { number } }));

type Reported = Report<State>;

/** What the widget must report as moves are played in turn by the kind's rules in Node. */
const reports = (
  scene: Scene,
  from: State,
  version: number,
  moves: readonly Move[],
  by?: "learner" | "tutor",
): Reported[] => reportsOf(expr, scene, from, version, moves, by);

describe.each(engines())("the lesson of rules on expr in %s", (engine) => {
  const { tab, open, reply, states, undo, view, mode, hint, drawn, tapOn } = scenarios(
    "expr",
    engine,
    "keys",
  );
  const done = (version: number) => ({ outcome: "done", version });
  // What a child's task answers a handle of the class solve.
  const barred = { outcome: "refused", version: 0, reason: "not-allowed" };
  const last = async () =>
    JSON.stringify(((await states()).at(-1)?.params as { state?: unknown } | undefined)?.state);

  test(
    "lays the lesson's stages by view, its hints as highlights, the solver's showings, the fork's suppositions, and the state of step 4 as the lesson writes it",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden },
            { scene: "key", moves: [], hidden },
            { scene: "key", moves: [fill("tile-2", 15)], hidden },
            { scene: "key", moves: [fill("tile-2", 15)] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "own", moves: [] },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "expr", version: 0 });

      // Загадка: the learner guesses 7 by a tap on the row of options.
      await tapOn("box-7");

      // Ключ, step 1: the hint rings the tile out; neither the turned boxes nor the operations are
      // parts yet.
      await view({ step: 1 });
      const first = await parts(tab());
      for (const id of hidden) expect(first.has(id), id).toBe(false);
      expect(await hint(["tile-3"], 2, 1)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      // Step 2: the box "-3"; the learner puts 9, the trap, on the middle tile; the tutor's run
      // covers it with 15, and goes once the learner puts 15 there.
      await view({ step: 2 });
      expect(await hint(["op-2"], 2, 2)).toEqual(done(2));
      await tapOn("tile-2", "box-9");
      const [run] = await reply({ version: 3, batch: 3 }, [{ handle: "show_run" }]);
      expect(run?.result).toEqual(done(3));
      expect(await drawn("text.shown.run")).toBe(1);
      expect(await drawn("text.filled")).toBe(0);
      expect(await drawn("rect.mark.highlight")).toBe(0);
      await tapOn("tile-2", "box-15");
      expect(await drawn("text.shown")).toBe(0);
      expect(await drawn("text.filled")).toBe(1);

      // Step 3 lays the state shown, so no version grows; the hint rings the box "+5". The tutor
      // shows the run, the machine turned round and the answer in one reply: the middle tile holds
      // its number already, the turned machine lies in the room its hidden boxes keep, and 10 is written
      // at the "?" and marked in the row of options. The learner's tap on 10 takes them away.
      await view({ step: 3 });
      expect(await hint(["op-1"], 4, 4)).toEqual(done(4));
      const chain = await parts(tab());
      const shown = await reply({ version: 4, batch: 5 }, [
        { handle: "show_run" },
        { handle: "show_turned" },
        { handle: "show_answer" },
      ]);
      expect(shown.map((a) => a.result)).toEqual([done(4), done(4), done(4)]);
      expect(await drawn("text.shown.run")).toBe(0);
      expect(await drawn("rect.op.laid")).toBe(2);
      expect(await drawn("text.shown.turned")).toBe(2);
      expect(await drawn("text.shown.answer")).toBe(1);
      expect(await drawn("rect.mark.answer")).toBe(1);
      await tapOn("box-10");
      expect(await drawn("text.shown")).toBe(0);
      expect(await drawn("rect.op.laid")).toBe(0);
      expect(await drawn("rect.mark.answer")).toBe(0);

      // Step 4 shows the machine turned round and the operations on the same scene, no tile, box or
      // number card moving, and lets the 10 chosen go; the hint rings the turned box under "-3",
      // and the tutor's showing writes each opposite in its box. The learner puts "-3" under "-3",
      // the trap, then "+3", and "-5" under "+5": the state is the lesson's, and no part has moved
      // under the pen's marks.
      await view({ step: 4 });
      const turned = await parts(tab());
      for (const id of ["tile-1", "op-1", "tile-2", "op-2", "tile-3", "box-9", "box-20"]) {
        expect(turned.get(id), id).toEqual(chain.get(id));
      }
      for (const id of hidden) expect(turned.has(id), id).toBe(true);
      expect(await hint(["turn-op-2"], 6, 6)).toEqual(done(6));
      const [opposite] = await reply({ version: 6, batch: 7 }, [{ handle: "show_turned" }]);
      expect(opposite?.result).toEqual(done(6));
      expect(await drawn("text.shown.turned")).toBe(2);
      expect(await drawn("rect.op.laid")).toBe(0);
      await tapOn("turn-op-2", "box-take-3", "turn-op-2", "box-add-3", "turn-op-1", "box-take-5");
      expect(await last()).toBe(undone);
      expect(await drawn("text.shown")).toBe(0);
      expect(await parts(tab())).toEqual(turned);

      // Развилка: the hint rings the tile out; 3 breaks at the box "-4", 15 runs to 11 and breaks
      // at the tile out, 11 runs to 7 and breaks nowhere. The tutor writes 11 at the "?".
      await view({ step: 5 });
      expect(await hint(["tile-3"], 10, 8)).toEqual(done(10));
      for (const [option, faded, breaks] of [
        [0, 1, 1],
        [1, 2, 1],
        [2, 2, 0],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn("text.supposed"), String(option)).toBe(faded);
        expect(await drawn("rect.mark.break"), String(option)).toBe(breaks);
      }
      const [eleven] = await reply({ version: 13, batch: 9 }, [{ handle: "show_answer" }]);
      expect(eleven?.result).toEqual(done(13));
      expect(await drawn("text.shown.answer")).toBe(1);
      expect(await drawn("text.supposed")).toBe(1);
      expect(await drawn("rect.mark.answer")).toBe(0);

      // Сам: the learner answers 15 by a tap. Шкатулка: the riddle again, its hint the tile out;
      // the learner taps 11.
      await view({ step: 6 });
      await tapOn("box-15");
      await view({ step: 7 });
      expect(await hint(["tile-3"], 16, 10)).toEqual(done(16));
      await tapOn("box-11");

      const read = (name: keyof typeof given) => sceneOf(expr, given[name]);
      const laid = (name: keyof typeof given, version: number, step: number): Reported => ({
        version,
        state: expr.start(read(name)),
        event: { by: "walkthrough", step },
      });
      const from = (name: keyof typeof given, version: number, moves: readonly Move[]) =>
        reports(read(name), expr.start(read(name)), version, moves);
      // The state the views of steps 3 and 4 lay: the 15 put on the middle tile.
      const middle = played(expr, read("key"), expr.start(read("key")), fill("tile-2", 15), at(0));
      expect((await states()).map((m) => m.params)).toEqual([
        ...from("riddle", 0, [choose(7)]),
        // A view that lays the state shown, as steps 2 and 3 of the key do, changes no version.
        laid("key", 2, 1),
        ...from("key", 2, [fill("tile-2", 9), fill("tile-2", 15), choose(10)]),
        { version: 6, state: middle, event: { by: "walkthrough", step: 4 } },
        ...reports(read("key"), middle, 6, [
          fill("turn-op-2", "-3"),
          fill("turn-op-2", "+3"),
          fill("turn-op-1", "-5"),
        ]),
        laid("fork", 10, 5),
        ...options.map((move, option) => ({
          version: 11 + option,
          state: played(expr, read("fork"), expr.start(read("fork")), move, at(10)),
          event: { by: "walkthrough", step: 5, option },
        })),
        laid("own", 14, 6),
        ...from("own", 14, [choose(15)]),
        laid("riddle", 16, 7),
        ...from("riddle", 16, [choose(11)]),
      ]);
    },
  );

  test(
    "takes the tutor's showings away at a step that shows what the step before hid, the state standing",
    slow,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: { key: given.key },
          steps: [
            { scene: "key", moves: [fill("tile-2", 15)], hidden },
            { scene: "key", moves: [fill("tile-2", 15)] },
          ],
        },
      });
      const [shown] = await reply({ version: 0, batch: 1 }, [{ handle: "show_turned" }]);
      expect(shown?.result).toEqual(done(0));
      expect(await drawn("rect.op.laid")).toBe(2);
      expect(await drawn("text.shown.turned")).toBe(2);
      await view({ step: 1 });
      expect(await drawn("rect.op.laid")).toBe(0);
      expect(await drawn("text.shown.turned")).toBe(0);
      expect(await states()).toEqual([]);
    },
  );

  test(
    "refuses the kind's handles in child mode on the task of Сам, plays and shows them in grown-up mode, takes a batch back by one undo and stops a reply at its first stale call",
    slow,
    async () => {
      const scene = sceneOf(expr, given.own);
      await open({ scene: given.own, mode: "child" });
      expect(await hint(["op-1"], 0, 1)).toEqual(done(0));
      for (const [i, call] of [
        { handle: "fill", arguments: { at: "tile-1", card: 15 } },
        { handle: "choose", arguments: { card: 15 } },
        { handle: "suppose", arguments: { number: 15 } },
        { handle: "show_run" },
        { handle: "show_turned" },
        { handle: "show_answer" },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual(barred);
      }
      // The learner chooses 7, the trap.
      await tapOn("box-7");

      // Grown-up mode: the tutor chooses 15 and puts it on the tile in, then shows the machine
      // turned round, laid under its one box, and the answer, which the tile holds already, so
      // only its card is marked.
      await mode("grown_up");
      const moves = [choose(15), fill("tile-1", 15)];
      const answers = await reply({ version: 1, batch: 8 }, [
        { handle: "choose", arguments: { card: 15 } },
        { handle: "fill", arguments: { at: "tile-1", card: 15 } },
        { handle: "show_turned" },
        { handle: "show_answer" },
      ]);
      expect(answers.map((a) => a.result)).toEqual([done(2), done(3), done(3), done(3)]);
      expect(await drawn("rect.op.laid")).toBe(1);
      expect(await drawn("text.shown.turned")).toBe(1);
      expect(await drawn("text.shown.answer")).toBe(0);
      expect(await drawn("rect.mark.answer")).toBe(1);
      // Child mode brought back takes away what the tutor showed.
      await mode("child");
      expect(await drawn("rect.op.laid")).toBe(0);
      expect(await drawn("rect.mark.answer")).toBe(0);
      await undo();
      // The learner chooses 11: a reply to the version before it is stale at its move.
      await mode("grown_up");
      await tapOn("box-11");
      const stale = await reply({ version: 4, batch: 9 }, [
        { handle: "highlight", arguments: { parts: ["tile-2"] } },
        { handle: "fill", arguments: { at: "tile-1", card: 15 } },
      ]);
      expect(stale.map((a) => a.result)).toEqual([done(5), { outcome: "stale", version: 5 }]);

      const [first] = reports(scene, expr.start(scene), 0, [choose(7)]);
      const guessed = (first as Reported).state;
      expect((await states()).map((m) => m.params)).toEqual([
        first,
        ...reports(scene, guessed, 1, moves, "tutor"),
        { version: 4, state: guessed, event: { by: "learner", rewind: "undo" } },
        ...reports(scene, guessed, 4, [choose(11)]),
      ]);
    },
  );
});
