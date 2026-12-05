// The lesson of ordering on line, in the engines, as the platform's host plays it: its stages laid
// by view, each hint of its data a call of highlight, the states its fourth step of the key and its
// last stage expect the very JSON the lesson writes, the fork's options played out as queues tried,
// the solver's showings of a queue — a step of the derivation and the answer, two queues that fit
// where the clues cannot tell — and the marks of the best path of the changes; and a task of the
// stage solved alone a task's scene. Every state is held to what the kind's rules give in Node, and
// every message the widget sends to the protocol. A file apart from the other scenarios of line, so
// that Vitest's workers play it beside them.
import { describe, expect, test } from "vitest";
import { line } from "../kinds/line/index.ts";
import type { Move, Scene } from "../kinds/line/kind.ts";
import { engines, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(line, given);

// The lesson of ordering, as its brief lays it: the riddle's race, the key's four steps on one
// queue, the fork's lines tried and its answer circled on a second scene of the same line, and the
// race played again; and a task of the stage solved alone.
const riddle = vectorScene("line", "ordering-riddle");
const key = vectorScene("line", "ordering-key");
const fork = vectorScene("line", "ordering-fork");
const answer = vectorScene("line", "ordering-fork-answer");
const box = vectorScene("line", "ordering-box");
const drum = vectorScene("line", "ordering-drum-not-first");
// The states the key's fourth step and the last stage expect, as the lesson writes them.
const filled = '{"posts":[],"filled":{"1":"ben","2":"nia","3":"rio"}}';
const raced = '{"posts":[],"queue":["fox","rabbit","frog","owl"]}';

const fill = (at: number, thing: string): Move => ({ fill: { at, thing } });
const pass = (name: string): Move => ({ change: { passes: name } });
const tried = (...queue: string[]): Move => ({ suppose: { queue } });

describe.each(engines())("the lesson of ordering on line in %s", (engine) => {
  const { open, reply, states, view, mode, hint, drawn, tapOn, words } = scenarios("line", engine);
  /** The solver's line of the widget's bar. */
  const said = () => words(".bar .solver");

  test(
    "lays the stages of the lesson by view, its hints as highlights, the solver's steps and answers, and the states as the lesson writes them",
    slow,
    async () => {
      const lines = [
        ["ema", "jon", "kai"],
        ["jon", "ema", "kai"],
        ["kai", "ema", "jon"],
      ];
      const options = lines.map((queue, option) => ({ option, move: tried(...queue) }));
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork, answer, box },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "fork", moves: [], fork: options },
            { scene: "answer", moves: [] },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "line", version: 0 });

      // Загадка: the learner guesses by a tap on an animal of the box.
      await tapOn("box-frog");

      // Ключ, steps 1 to 3: the box outlined, places 1 to 3 one outline, the bell's place ringed.
      await view({ step: 1 });
      expect(await hint(["box"], 2, 1)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("path.mark-outline.highlight")).toBe(1);
      await view({ step: 2 });
      expect(await hint(["1", "2", "3"], 2, 2)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("path.mark-outline.highlight")).toBe(1);
      await view({ step: 3 });
      expect(await hint(["0"], 2, 3)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("circle.mark.highlight")).toBe(1);
      // In the lesson's segment the tutor may show a step of the derivation: Nia crossed off places
      // 1 and 3, place 2 ringed, her thing framed in the box, the bar saying the clues' numbers.
      const [step] = await reply({ version: 2, batch: 4 }, [
        { handle: "show_step", arguments: { n: 2 } },
      ]);
      expect(step?.result).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("g.thing.told")).toBe(2);
      expect(await drawn("line.crossed")).toBe(4);
      expect(await drawn("circle.told-ring")).toBe(1);
      expect(await drawn("path.answer")).toBe(1);
      expect(await said()).toBe("Step 2: by clues 1 and 2.");
      // A step past the last is refused, its reply taking away what the last one showed; the
      // answer lays the whole queue.
      const shown = await reply({ version: 2, batch: 5 }, [
        { handle: "show_step", arguments: { n: 9 } },
      ]);
      expect(shown[0]?.result).toEqual({ outcome: "refused", version: 2, reason: "no-step" });
      expect(await drawn("line.crossed")).toBe(0);
      const [whole] = await reply({ version: 2, batch: 6 }, [{ handle: "show_answer" }]);
      expect(whole?.result).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("g.thing.told")).toBe(3);
      expect(await drawn("line.crossed")).toBe(0);
      expect(await said()).toBe("");

      // Ключ, step 4: places 1 to 3 one outline; the option goes on no place, which the bar says;
      // the learner fills the three "?" by taps, a place then a name.
      await view({ step: 4 });
      expect(await hint(["1", "2", "3"], 2, 7)).toEqual({ outcome: "done", version: 2 });
      await tapOn("1", "box-untold");
      expect(await words(".bar .status")).toBe("That answer goes on no place.");
      await tapOn("1", "box-ben", "2", "box-nia", "3", "box-rio");
      const last = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(JSON.stringify(last?.state)).toBe(filled);

      // Развилка: the hint rings place 1; each option tries a line on the "?", the third ringed
      // where it breaks the first clue, places 1 and 2.
      await view({ step: 5 });
      expect(await hint(["1"], 6, 8)).toEqual({ outcome: "done", version: 6 });
      for (const [option, breaks] of [
        [0, 0],
        [1, 0],
        [2, 2],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn("g.thing.tried"), String(option)).toBe(3);
        expect(await drawn("circle.break"), String(option)).toBe(breaks);
      }
      // The answer circled on the same line with its goal: two lines fit, so the tutor's answer
      // frames the option, lays the first line and rings where the second differs; no step shows.
      await view({ step: 6 });
      const fit = await reply({ version: 10, batch: 9 }, [
        { handle: "show_step", arguments: { n: 1 } },
      ]);
      expect(fit[0]?.result).toEqual({ outcome: "refused", version: 10, reason: "no-steps" });
      const [open2] = await reply({ version: 10, batch: 10 }, [{ handle: "show_answer" }]);
      expect(open2?.result).toEqual({ outcome: "done", version: 10 });
      expect(await drawn("g.thing.told")).toBe(3);
      expect(await drawn("circle.told-ring")).toBe(2);
      expect(await drawn("path.answer")).toBe(1);
      await tapOn("box-untold");

      // Шкатулка: the hint rings the rabbit's place; the tutor's best path marks both passes, the
      // rabbit's place and each place it passes to; the learner plays the two passes by taps.
      await view({ step: 7 });
      expect(await hint(["4"], 12, 11)).toEqual({ outcome: "done", version: 12 });
      const [path] = await reply({ version: 12, batch: 12 }, [{ handle: "show_best_path" }]);
      expect(path?.result).toEqual({ outcome: "done", version: 12 });
      expect(await drawn("circle.mark.path")).toBe(3);
      await tapOn("4", "3", "3", "2");
      const end = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(JSON.stringify(end?.state)).toBe(raced);

      const walk = (step: number) => ({ by: "walkthrough", step });
      const guess = read(riddle);
      const queue = read(key);
      const fills = [fill(1, "ben"), fill(2, "nia"), fill(3, "rio")];
      const line3 = read(fork);
      const circle = read(answer);
      const race = read(box);
      let state = line.start(queue);
      const keyStates = fills.map((move, i) => {
        state = played(line, queue, state, move, at(2 + i));
        return { version: 3 + i, state, event: { by: "learner", move } };
      });
      const once = played(line, race, line.start(race), pass("rabbit"), at(12));
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(line, guess, line.start(guess), { choose: "frog" }, at(0)),
          event: { by: "learner", move: { choose: "frog" } },
        },
        { version: 2, state: line.start(queue), event: walk(1) },
        ...keyStates,
        { version: 6, state: line.start(line3), event: walk(5) },
        ...lines.map((names, option) => ({
          version: 7 + option,
          state: played(line, line3, line.start(line3), tried(...names), at(6)),
          event: { ...walk(5), option },
        })),
        { version: 10, state: line.start(circle), event: walk(6) },
        {
          version: 11,
          state: played(line, circle, line.start(circle), { choose: "untold" }, at(10)),
          event: { by: "learner", move: { choose: "untold" } },
        },
        { version: 12, state: line.start(race), event: walk(7) },
        { version: 13, state: once, event: { by: "learner", move: pass("rabbit") } },
        {
          version: 14,
          state: played(line, race, once, pass("rabbit"), at(13)),
          event: { by: "learner", move: pass("rabbit") },
        },
      ]);
    },
  );

  test(
    "refuses the queue's showings in child mode on a task of the stage solved alone, and shows them once grown-up mode opens",
    slow,
    async () => {
      await open({ scene: drum, mode: "child" });
      expect(await hint(["1", "2"], 0, 1)).toEqual({ outcome: "done", version: 0 });
      for (const [i, call] of [
        { handle: "show_answer" },
        { handle: "show_step", arguments: { n: 3 } },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      expect(await drawn("g.thing.told")).toBe(0);
      // The learner puts Ida on place 1 by taps.
      await tapOn("1", "box-ida");

      await mode("grown_up");
      const [step] = await reply({ version: 1, batch: 4 }, [
        { handle: "show_step", arguments: { n: 3 } },
      ]);
      expect(step?.result).toEqual({ outcome: "done", version: 1 });
      // Max crossed off place 1, over the Ida the learner put there; place 2 ringed.
      expect(await drawn("line.crossed")).toBe(2);
      expect(await drawn("circle.told-ring")).toBe(1);
      expect(await said()).toBe("Step 3: by clue 1.");
      const [answered] = await reply({ version: 1, batch: 5 }, [{ handle: "show_answer" }]);
      expect(answered?.result).toEqual({ outcome: "done", version: 1 });
      // Ida stands where the clues put her already: Max alone is laid, on place 2.
      expect(await drawn("g.thing.told")).toBe(1);
      // Child mode brought back takes away what the tutor showed.
      await mode("child");
      expect(await drawn("g.thing.told")).toBe(0);
      const scene = read(drum);
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(line, scene, line.start(scene), fill(1, "ida"), at(0)),
          event: { by: "learner", move: fill(1, "ida") },
        },
      ]);
    },
  );
});
