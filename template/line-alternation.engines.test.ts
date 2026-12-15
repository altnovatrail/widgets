// The lesson of alternation on line's gears, in the engines, as the platform's host plays it: its
// stages laid by view, each hint of its data a call of highlight — a run of gears split where a
// gear stands apart —, the state its fourth step of the key expects the very JSON the lesson
// writes, the fork's options played out as the ways supposed, the solver's answer of gears — every
// gear's way faded on its hub, the gears that turn like the first ringed, the way of the panel
// that answers framed —; and a task of the stage solved alone a task's scene. Every state is held
// to what the kind's rules give in Node, and every message the widget sends to the protocol. A
// file apart from the other scenarios of line, so that Vitest's workers play it beside them.
import { describe, expect, test } from "vitest";
import { line } from "../kinds/line/index.ts";
import type { Move, Scene } from "../kinds/line/kind.ts";
import { engines, played } from "./harness.ts";
import { at, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(line, given);

// The lesson of alternation, as its brief lays it: the riddle's seven gears, the key's four steps
// on one chain of six, the fork's ways supposed and its answer ringed on a second scene of the
// same gears, and the riddle's gears again as Шкатулка's two steps; and a task of the stage solved
// alone.
const riddle = vectorScene("line", "line-lesson-alternation-riddle");
const key = vectorScene("line", "line-lesson-alternation-key");
const fork = vectorScene("line", "line-lesson-alternation-fork");
const answer = vectorScene("line", "line-lesson-alternation-fork-answer");
const apart = vectorScene("line", "alternation-gear-stands-apart");
// The state the key's fourth step expects, as the lesson writes it.
const marked =
  '{"posts":[],"turns":{"2":"anticlockwise","3":"clockwise","4":"anticlockwise","5":"clockwise","6":"still"}}';

const turn = (at: number, way: string): Move => ({ turn: { at, way } });
const supposed = (...ways: string[]): Move => ({ suppose: { ways } });

describe.each(engines())("the lesson of alternation on line in %s", (engine) => {
  const { open, reply, states, view, mode, hint, drawn, tapOn, words } = scenarios("line", engine);

  test(
    "lays the stages of the lesson by view, its hints as highlights, the solver's answers, and the state as the lesson writes it",
    slow,
    async () => {
      const options = [
        supposed("clockwise", "clockwise", "clockwise", "clockwise", "clockwise", "clockwise"),
        supposed(
          "clockwise",
          "anticlockwise",
          "clockwise",
          "anticlockwise",
          "clockwise",
          "anticlockwise",
        ),
        supposed("clockwise", "anticlockwise", "clockwise", "still", "still", "still"),
      ];
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork, answer },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            {
              scene: "fork",
              moves: [],
              fork: options.map((move, option) => ({ option, move })),
            },
            { scene: "answer", moves: [] },
            { scene: "riddle", moves: [] },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "line", version: 0 });

      // Загадка: the hint gears 1 and 2, one outline; the learner guesses by a tap on gear 7 and
      // then on a way.
      expect(await hint(["1", "2"], 0, 1)).toEqual({ outcome: "done", version: 0 });
      expect(await drawn("path.mark-outline.highlight")).toBe(1);
      expect(await drawn("circle.mark.highlight")).toBe(0);
      await tapOn("7", "way-clockwise");

      // Ключ, steps 1 to 3: gear 2 ringed; gears 4 to 6 split where gear 6 stands apart, gears 4
      // and 5 one outline and gear 6 ringed; gears 1 to 5 one outline.
      await view({ step: 1 });
      expect(await hint(["2"], 2, 2)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("circle.mark.highlight")).toBe(1);
      await view({ step: 2 });
      expect(await hint(["4", "5", "6"], 2, 3)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("path.mark-outline.highlight")).toBe(1);
      expect(await drawn("circle.mark.highlight")).toBe(1);
      await view({ step: 3 });
      expect(await hint(["1", "2", "3", "4", "5"], 2, 4)).toEqual({
        outcome: "done",
        version: 2,
      });
      expect(await drawn("path.mark-outline.highlight")).toBe(1);
      expect(await drawn("circle.mark.highlight")).toBe(0);
      // In the lesson's segment the tutor may show the answer: a way on every gear, gear 6 still,
      // and gears 3 and 5 ringed as turning like gear 1.
      const [shown] = await reply({ version: 2, batch: 5 }, [{ handle: "show_answer" }]);
      expect(shown?.result).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("path.turn-answer")).toBe(5);
      expect(await drawn("rect.turn-answer-head")).toBe(2);
      expect(await drawn("circle.answer")).toBe(2);

      // Ключ, step 4: gear 2 ringed, where the learner starts; the next reply takes the answer
      // away. The driver's way is given, which the bar says; the learner marks the five gears by
      // taps, gear 2 put right by a second mark, gear 6 before gear 5.
      await view({ step: 4 });
      expect(await hint(["2"], 2, 6)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("path.mark-outline.highlight")).toBe(0);
      expect(await drawn("circle.mark.highlight")).toBe(1);
      expect(await drawn("circle.answer")).toBe(0);
      await tapOn("1", "way-anticlockwise");
      expect(await words(".bar .status")).toBe("The way this gear turns is given.");
      await tapOn("2", "way-clockwise", "2", "way-anticlockwise", "3", "way-clockwise");
      await tapOn("4", "way-anticlockwise", "6", "way-still", "5", "way-clockwise");
      const last = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(JSON.stringify(last?.state)).toBe(marked);
      expect(await drawn("path.turn-mark")).toBe(4);

      // Развилка: the hint rings gear 1; each option lays its ways faded on the hubs, the first
      // gear that breaks the rule ringed — gear 2, gear 4, none.
      await view({ step: 5 });
      expect(await hint(["1"], 9, 7)).toEqual({ outcome: "done", version: 9 });
      for (const [option, arrows, breaks] of [
        [0, 6, 1],
        [1, 6, 1],
        [2, 3, 0],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn("path.turn-supposed"), String(option)).toBe(arrows);
        expect(await drawn("circle.break"), String(option)).toBe(breaks);
      }
      // The rings on the same gears with their goal: the hint gears 3 and 4, a ring each, since
      // gear 3 does not touch gear 4; the answer gear 3 alone, turning like gear 1.
      await view({ step: 6 });
      expect(await hint(["3", "4"], 13, 8)).toEqual({ outcome: "done", version: 13 });
      expect(await drawn("path.mark-outline.highlight")).toBe(0);
      expect(await drawn("circle.mark.highlight")).toBe(2);
      const [circled] = await reply({ version: 13, batch: 9 }, [{ handle: "show_answer" }]);
      expect(circled?.result).toEqual({ outcome: "done", version: 13 });
      expect(await drawn("circle.answer")).toBe(1);
      expect(await drawn("path.turn-answer")).toBe(3);

      // Шкатулка: the riddle's gears again. Its rings: the hint gears 1 to 3, one outline, the
      // tutor's answer the way clockwise framed in the panel, a way on each of the seven gears.
      await view({ step: 7 });
      expect(await hint(["1", "2", "3"], 14, 10)).toEqual({ outcome: "done", version: 14 });
      expect(await drawn("path.mark-outline.highlight")).toBe(1);
      expect(await drawn("circle.mark.highlight")).toBe(0);
      const [box] = await reply({ version: 14, batch: 11 }, [{ handle: "show_answer" }]);
      expect(box?.result).toEqual({ outcome: "done", version: 14 });
      expect(await drawn("path.answer.right")).toBe(1);
      expect(await drawn("circle.answer")).toBe(0);
      expect(await drawn("path.turn-answer")).toBe(7);
      // Its way of gear 7, on the same scene, so its view changes no version: the hint gear 7
      // ringed, and the next reply takes the answer away.
      await view({ step: 8 });
      expect(await hint(["7"], 14, 12)).toEqual({ outcome: "done", version: 14 });
      expect(await drawn("path.mark-outline.highlight")).toBe(0);
      expect(await drawn("circle.mark.highlight")).toBe(1);
      expect(await drawn("path.answer.right")).toBe(0);
      expect(await drawn("path.turn-answer")).toBe(0);

      const walk = (step: number) => ({ by: "walkthrough", step });
      const seven = read(riddle);
      const chain = read(key);
      const gears = read(fork);
      const circle = read(answer);
      const marks = [
        turn(2, "clockwise"),
        turn(2, "anticlockwise"),
        turn(3, "clockwise"),
        turn(4, "anticlockwise"),
        turn(6, "still"),
        turn(5, "clockwise"),
      ];
      let state = line.start(chain);
      const keyStates = marks.map((move, i) => {
        state = played(line, chain, state, move, at(2 + i));
        return { version: 3 + i, state, event: { by: "learner", move } };
      });
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(line, seven, line.start(seven), turn(7, "clockwise"), at(0)),
          event: { by: "learner", move: turn(7, "clockwise") },
        },
        { version: 2, state: line.start(chain), event: walk(1) },
        ...keyStates,
        { version: 9, state: line.start(gears), event: walk(5) },
        ...options.map((move, option) => ({
          version: 10 + option,
          state: played(line, gears, line.start(gears), move, at(9)),
          event: { ...walk(5), option },
        })),
        { version: 13, state: line.start(circle), event: walk(6) },
        { version: 14, state: line.start(seven), event: walk(7) },
      ]);
    },
  );

  test(
    "refuses the marks and the answer in child mode on a task of the stage solved alone, and lays them once grown-up mode opens",
    slow,
    async () => {
      await open({ scene: apart, mode: "child" });
      expect(await hint(["1"], 0, 1)).toEqual({ outcome: "done", version: 0 });
      for (const [i, call] of [
        { handle: "turn", arguments: { at: 2, way: "anticlockwise" } },
        { handle: "show_answer" },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      expect(await drawn("path.answer")).toBe(0);
      // The learner marks gear D still by taps.
      await tapOn("4", "way-still");

      await mode("grown_up");
      const [answered] = await reply({ version: 1, batch: 4 }, [{ handle: "show_answer" }]);
      expect(answered?.result).toEqual({ outcome: "done", version: 1 });
      // The way still framed in the panel; D keeps the learner's mark, A to C their ways laid.
      expect(await drawn("path.answer.right")).toBe(1);
      expect(await drawn("path.turn-answer")).toBe(3);
      // Child mode brought back takes away what the tutor showed.
      await mode("child");
      expect(await drawn("path.answer.right")).toBe(0);
      expect(await drawn("path.turn-answer")).toBe(0);
      await mode("grown_up");
      const [marked2] = await reply({ version: 1, batch: 5 }, [
        { handle: "turn", arguments: { at: 2, way: "anticlockwise" } },
      ]);
      expect(marked2?.result).toEqual({ outcome: "done", version: 2 });
      const scene = read(apart);
      const own = played(line, scene, line.start(scene), turn(4, "still"), at(0));
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: own, event: { by: "learner", move: turn(4, "still") } },
        {
          version: 2,
          state: played(line, scene, own, turn(2, "anticlockwise"), at(1)),
          event: { by: "tutor", move: turn(2, "anticlockwise") },
        },
      ]);
    },
  );
});
