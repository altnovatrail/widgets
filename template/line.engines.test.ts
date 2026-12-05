// The handles and lessons on line, in the engines, as the platform's host plays them: a reply's
// calls in order, stopped at the first not done, in child mode and in grown-up mode; a batch taken
// back by one undo; the steps of a lesson on counting gaps, a fence on the open line and a
// flowerbed on the ring, laid by view; and the stages of the lesson of patterns, each hint of its
// data a call of highlight, the state its fourth step expects the very JSON the lesson writes with
// the notebook's letters under the row, the fork's options played out as suppositions, and its task
// of the stage solved alone a task's scene. Every state is held to what the kind's rules
// give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { line } from "../kinds/line/index.ts";
import type { Move, Scene } from "../kinds/line/kind.ts";
import { type Call, engines, messages, parts, played, quiet, tap, widgetFrame } from "./harness.ts";
import {
  at,
  scenarios,
  sceneOf,
  slow,
  statesOf as statesFrom,
  vectorScene,
} from "./scenarios.engines.ts";

const read = (given: unknown): Scene => sceneOf(line, given);

// A fence of eight posts two metres apart, and eight bushes round a flowerbed: the course's tasks
// of the open row and of the closed line.
const fence = vectorScene("line", "gaps-12-d2-1");
const flowerbed = vectorScene("line", "gaps-12-d3-2");
// A line that takes each operation's move, with no goal.
const every = {
  line: { places: 8, first: 1 },
  operations: { post: {}, cut: {}, jump: { from: 1, step: 2 } },
};

const post = (place: number): Move => ({ post: { at: place } });
const fill = (at: number, thing: string): Move => ({ fill: { at, thing } });
const suppose = (...part: string[]): Move => ({ suppose: { part } });

// The lesson of patterns, as its brief lays it: the riddle, the key's first three steps and its
// fourth in the notebook with its letters, the fork on a necklace whose options are suppositions,
// the box; and the task of the stage solved alone.
const riddle = vectorScene("line", "patterns-riddle");
const key = vectorScene("line", "patterns-key");
const notebook = vectorScene("line", "patterns-key-notebook");
const necklace = vectorScene("line", "patterns-fork");
const box = vectorScene("line", "patterns-box");
const sam = vectorScene("line", "patterns-sam");
// The state the fourth step of the key expects, as the lesson writes it.
const expected = '{"posts":[],"filled":{"9":"blue","10":"red","11":"red","12":"blue"}}';

/** The states the rules give from a scene's start by the moves in turn, each at its version. */
const statesOf = (scene: Scene, moves: readonly Move[]) => statesFrom(line, scene, moves);

describe.each(engines())("the handles and the lessons of line in %s", (engine) => {
  const { tab, open, reply, states, undo, view, mode } = scenarios("line", engine);

  /** How many of the stage's elements a selector matches, once the widget stands. */
  const drawn = async (selector: string) => {
    await quiet(tab());
    return (await widgetFrame(tab())).locator(selector).count();
  };
  /** A hint of the lesson's data: one call of highlight, a batch of its own, at the version now. */
  const hint = async (ids: readonly string[], version: number, batch: number) =>
    (await reply({ version, batch }, [{ handle: "highlight", arguments: { parts: ids } }]))[0]
      ?.result;
  /** The learner's taps on parts, in turn. */
  const tapOn = async (...ids: readonly string[]) => {
    for (const id of ids) {
      await tap(tab(), (await parts(tab())).get(id));
      await quiet(tab());
    }
  };

  test(
    "runs a reply's move of each operation in order, each the tutor's, and takes the batch back by one undo",
    slow,
    async () => {
      await open({ scene: every, mode: "grown_up" });
      const answers = await reply({ version: 0, batch: 1 }, [
        { handle: "highlight", arguments: { parts: ["3"] } },
        { handle: "post", arguments: { at: 3 } },
        { handle: "cut", arguments: { at: 4 } },
        { handle: "jump", arguments: { direction: "forward" } },
        { handle: "show_count", arguments: { of: "gaps" } },
      ]);
      expect(answers.map((a) => a.result)).toEqual([
        { outcome: "done", version: 0 },
        { outcome: "done", version: 1 },
        { outcome: "done", version: 2 },
        { outcome: "done", version: 3 },
        { outcome: "done", version: 3 },
      ]);
      const scene = read(every);
      const moves: Move[] = [post(3), { cut: { at: 4 } }, { jump: "forward" }];
      const laid = statesOf(scene, moves);
      await quiet(tab());
      expect((await states()).map((m) => m.params)).toEqual(
        moves.map((move, i) => ({
          version: i + 1,
          state: laid[i],
          event: { by: "tutor", move },
        })),
      );

      await undo();
      expect((await states()).at(-1)?.params).toEqual({
        version: 4,
        state: line.start(scene),
        event: { by: "learner", rewind: "undo" },
      });
    },
  );

  test(
    "lets only the shell's handles and the count pass in child mode on a task's scene, and solves once grown-up mode opens",
    slow,
    async () => {
      const scene = read(fence);
      await open({ scene: fence, mode: "child" });
      const shown = await reply({ version: 0, batch: 1 }, [
        { handle: "highlight", arguments: { parts: ["1"] } },
        { handle: "show_count", arguments: { of: "posts" } },
        { handle: "clear" },
        { handle: "post", arguments: { at: 1 } },
        { handle: "show_distance" },
      ]);
      expect(shown.map((a) => a.result)).toEqual([
        { outcome: "done", version: 0 },
        { outcome: "done", version: 0 },
        { outcome: "done", version: 0 },
        { outcome: "refused", version: 0, reason: "not-allowed" },
      ]);
      // Each other move and showing of the solver a reply of its own, as a refusal ends a reply:
      // the rights are the handle's class, whatever operations the scene allows.
      const solving: Call[] = [
        { handle: "cut", arguments: { at: 2 } },
        { handle: "jump", arguments: { direction: "forward" } },
        { handle: "show_best_path" },
        { handle: "show_outcomes" },
        { handle: "show_distance" },
        { handle: "show_graph" },
      ];
      for (const [i, call] of solving.entries()) {
        const [answer] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answer?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      await quiet(tab());
      expect(await states()).toEqual([]);

      await mode("grown_up");
      const solved = await reply({ version: 0, batch: 8 }, [
        { handle: "post", arguments: { at: 1 } },
        { handle: "show_best_path" },
        { handle: "post", arguments: { at: 8 } },
      ]);
      expect(solved.map((a) => a.result)).toEqual([
        { outcome: "done", version: 1 },
        { outcome: "done", version: 1 },
        { outcome: "done", version: 2 },
      ]);
      await quiet(tab());

      // The learner plants a post by touch: a reply to the version before it is stale at its move.
      await tap(tab(), (await parts(tab())).get("4"));
      await quiet(tab());
      const stale = await reply({ version: 2, batch: 9 }, [
        { handle: "highlight", arguments: { parts: ["4"] } },
        { handle: "post", arguments: { at: 5 } },
        { handle: "post", arguments: { at: 6 } },
      ]);
      expect(stale.map((a) => a.result)).toEqual([
        { outcome: "done", version: 3 },
        { outcome: "stale", version: 3 },
      ]);
      await quiet(tab());
      const laid = statesOf(scene, [post(1), post(8), post(4)]);
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: laid[0], event: { by: "tutor", move: post(1) } },
        { version: 2, state: laid[1], event: { by: "tutor", move: post(8) } },
        { version: 3, state: laid[2], event: { by: "learner", move: post(4) } },
      ]);
    },
  );

  test(
    "lays the steps of a lesson on a fence and a flowerbed by view, a fork's option from its step's position",
    slow,
    async () => {
      // Points or gaps: two posts with a gap between them, and the fork's option that plants a post
      // in it, which makes two gaps; its other option is a text, with no move. A line or a ring:
      // the same two posts round a flowerbed, where the gap past the last post closes the ring.
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { fence, flowerbed },
          steps: [
            { scene: "fence", moves: [] },
            {
              scene: "fence",
              moves: [post(1), post(3)],
              fork: [{ option: 1, move: post(2) }],
              solver: ["distance"],
              parts: ["1-3"],
            },
            { scene: "flowerbed", moves: [post(1), post(3)], parts: ["1-3", "3-1"] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "line", version: 0 });
      const row = read(fence);
      const ring = read(flowerbed);
      const [, position] = statesOf(row, [post(1), post(3)]);
      if (position === undefined) throw new Error("the step's position lays no state");
      const option = played(line, row, position, post(2), at(2));
      const [, round] = statesOf(ring, [post(1), post(3)]);

      // The parts a step highlights, as the stage marks a gap: a band along it.
      const bands = async () => (await widgetFrame(tab())).locator("path.mark-band.lesson").count();
      await view({ step: 1 });
      expect(await bands()).toBe(1);
      await view({ step: 1, option: 1 });
      // An option with no move in the step's fork is dropped.
      await view({ step: 1, option: 0 });
      // The history starts again at the view: the learner's undo reaches no further back.
      await undo();
      // In a lesson's segment the tutor may solve in child mode: its scenes are no task's.
      const answers = await reply({ version: 2, batch: 1 }, [
        { handle: "post", arguments: { at: 8 } },
      ]);
      expect(answers.map((a) => a.result)).toEqual([{ outcome: "done", version: 3 }]);
      await view({ step: 2 });
      // On another scene every part has changed at the view, the ring's gap past its last post too.
      const sent = await parts(tab());
      expect([...sent.keys()]).toEqual(expect.arrayContaining(["1-3", "3-1"]));
      expect(await bands()).toBe(2);
      const last = (await messages(tab()))
        .filter((m) => m.method === "parts" && Array.isArray(m.params?.parts))
        .at(-1);
      expect(last?.params?.version).toBe(4);
      for (const part of (last?.params?.parts ?? []) as readonly { changed: number }[]) {
        expect(part.changed).toBe(4);
      }
      await view({ step: 0 });
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: position, event: { by: "walkthrough", step: 1 } },
        { version: 2, state: option, event: { by: "walkthrough", step: 1, option: 1 } },
        {
          version: 3,
          state: played(line, row, option, post(8), at(2)),
          event: { by: "tutor", move: post(8) },
        },
        { version: 4, state: round, event: { by: "walkthrough", step: 2 } },
        { version: 5, state: line.start(row), event: { by: "walkthrough", step: 0 } },
      ]);
    },
  );

  test(
    "lays the stages of the lesson of patterns by view, each hint of its data a highlight, the fourth step's state as the lesson writes it and the fork's options as suppositions",
    slow,
    async () => {
      // The fork's three options of the brief, each a supposition of the part that repeats.
      const supposed = [
        ["red", "blue"],
        ["red", "blue", "yellow"],
        ["red", "blue", "yellow", "yellow"],
      ];
      const options = supposed.map((part, option) => ({ option, move: suppose(...part) }));
      const ready = await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, notebook, necklace, box },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "notebook", moves: [] },
            { scene: "necklace", moves: [], fork: options },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "line", version: 0 });

      // Загадка: the hint rings place 1, and the learner guesses by a tap on a bead of the box.
      expect(await hint(["1"], 0, 1)).toEqual({ outcome: "done", version: 0 });
      expect(await drawn("circle.mark.highlight")).toBe(1);
      await tapOn("box-yellow");

      // Ключ, steps 1 to 3: place 1, the gap 3-4 framed, place 7; each view takes the hint away.
      await view({ step: 1 });
      expect(await drawn("circle.mark.highlight")).toBe(0);
      expect(await hint(["1"], 2, 2)).toEqual({ outcome: "done", version: 2 });
      await view({ step: 2 });
      expect(await hint(["3-4"], 2, 3)).toEqual({ outcome: "done", version: 2 });
      expect(await drawn("path.mark-outline.highlight")).toBe(1);
      await view({ step: 3 });
      expect(await hint(["7"], 2, 4)).toEqual({ outcome: "done", version: 2 });
      // In the lesson's segment the tutor may show the rule: its copies, and the bead on the "?".
      const shown = await reply({ version: 2, batch: 5 }, [
        { handle: "show_period" },
        { handle: "show_answer" },
      ]);
      expect(shown.map((a) => a.result)).toEqual([
        { outcome: "done", version: 2 },
        { outcome: "done", version: 2 },
      ]);
      expect(await drawn("path.copy")).toBe(3);
      expect(await drawn("path.answer")).toBe(2);
      expect(await drawn("g.thing.shown")).toBe(1);

      // Ключ, step 4: the row grows to twelve with every place where it stood; the hint outlines
      // places 9 to 12 as one group; the learner fills them by taps, a place then a bead.
      const before = await parts(tab());
      expect(await drawn("text.letter")).toBe(0);
      await view({ step: 4 });
      expect(await drawn("path.copy")).toBe(0);
      // The notebook's letters under every place that holds a bead, split after each copy.
      expect(await drawn("text.letter")).toBe(8);
      expect(await drawn("line.letter-bar")).toBe(2);
      const after = await parts(tab());
      for (let place = 1; place <= 9; place++) {
        expect(after.get(String(place)), String(place)).toEqual(before.get(String(place)));
      }
      expect(await hint(["9", "10", "11", "12"], 3, 6)).toEqual({ outcome: "done", version: 3 });
      expect(await drawn("path.mark-outline.highlight")).toBe(1);
      expect(await drawn("circle.mark.highlight")).toBe(0);
      await tapOn("10", "box-blue", "9", "box-blue", "11", "box-red", "12", "box-blue");
      // A wrong bead is put right by another fill on its place.
      await tapOn("10", "box-red");
      const last = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(JSON.stringify(last?.state)).toBe(expected);
      expect(await drawn("text.letter")).toBe(12);
      expect(await drawn("line.letter-bar")).toBe(3);

      // Развилка on the necklace: its hint rings place 1; its part shows whole once, so no rule
      // reads off it, and the tutor's copies are refused.
      await view({ step: 5 });
      expect(await hint(["1"], 9, 7)).toEqual({ outcome: "done", version: 9 });
      const [period] = await reply({ version: 9, batch: 8 }, [{ handle: "show_period" }]);
      expect(period?.result).toEqual({ outcome: "refused", version: 9, reason: "no-rule" });
      // Each option played out from the top: red, blue breaks at place 3, red, blue, yellow at 4,
      // and the right one goes round to the "?" with no break, leaving it to the learner.
      for (const [option, laid, breaks] of [
        [0, 3, 1],
        [1, 4, 1],
        [2, 7, 0],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn("g.thing.supposed"), String(option)).toBe(laid);
        expect(await drawn("circle.break"), String(option)).toBe(breaks);
      }
      expect((await parts(tab())).get("8")).toBeDefined();

      // Шкатулка: the riddle's string again, its hint place 1, the tutor's answer the yellow bead.
      await view({ step: 6 });
      expect(await drawn("g.thing.supposed")).toBe(0);
      expect(await hint(["1"], 13, 9)).toEqual({ outcome: "done", version: 13 });
      const [answer] = await reply({ version: 13, batch: 10 }, [{ handle: "show_answer" }]);
      expect(answer?.result).toEqual({ outcome: "done", version: 13 });
      expect(await drawn("path.answer")).toBe(2);

      const row = read(notebook);
      const fills = [
        fill(10, "blue"),
        fill(9, "blue"),
        fill(11, "red"),
        fill(12, "blue"),
        fill(10, "red"),
      ];
      const filled = statesOf(row, fills);
      const walk = (step: number) => ({ by: "walkthrough", step });
      const guess = read(riddle);
      const ring = read(necklace);
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(line, guess, line.start(guess), { choose: "yellow" }, at(0)),
          event: { by: "learner", move: { choose: "yellow" } },
        },
        { version: 2, state: line.start(read(key)), event: walk(1) },
        { version: 3, state: line.start(row), event: walk(4) },
        ...fills.map((move, i) => ({
          version: 4 + i,
          state: filled[i],
          event: { by: "learner", move },
        })),
        { version: 9, state: line.start(read(necklace)), event: walk(5) },
        ...supposed.map((part, option) => ({
          version: 10 + option,
          state: played(line, ring, line.start(ring), suppose(...part), at(0)),
          event: { ...walk(5), option },
        })),
        { version: 13, state: line.start(read(box)), event: walk(6) },
      ]);
    },
  );

  test(
    "refuses the fills and the rule's showings in child mode on the task of the stage solved alone, and shows and fills once grown-up mode opens",
    slow,
    async () => {
      const scene = read(sam);
      await open({ scene: sam, mode: "child" });
      const shown = await reply({ version: 0, batch: 1 }, [
        { handle: "highlight", arguments: { parts: ["7", "8", "9", "box"] } },
        { handle: "fill", arguments: { at: 7, thing: "red" } },
      ]);
      expect(shown.map((a) => a.result)).toEqual([
        { outcome: "done", version: 0 },
        { outcome: "refused", version: 0, reason: "not-allowed" },
      ]);
      // Places 7 to 9 one group, and Pip's box, each outlined.
      expect(await drawn("path.mark-outline.highlight")).toBe(2);
      for (const [i, handle] of ["show_period", "show_answer"].entries()) {
        const [answer] = await reply({ version: 0, batch: 2 + i }, [{ handle }]);
        expect(answer?.result, handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      expect(await drawn("path.copy")).toBe(0);
      // The learner fills place 7 by taps.
      await tapOn("7", "box-red");

      await mode("grown_up");
      const solved = await reply({ version: 1, batch: 4 }, [
        { handle: "show_period" },
        { handle: "show_answer" },
        { handle: "fill", arguments: { at: 8, thing: "red" } },
        { handle: "fill", arguments: { at: 9, thing: "yellow" } },
      ]);
      expect(solved.map((a) => a.result)).toEqual([
        { outcome: "done", version: 1 },
        { outcome: "done", version: 1 },
        { outcome: "done", version: 2 },
        { outcome: "done", version: 3 },
      ]);
      // The copies stay as the state changes; the answer went with the version it was shown at.
      expect(await drawn("path.copy")).toBe(4);
      expect(await drawn("text.counted")).toBe(0);
      const [counted] = await reply({ version: 3, batch: 5 }, [{ handle: "show_answer" }]);
      expect(counted?.result).toEqual({ outcome: "done", version: 3 });
      expect(await drawn("text.counted")).toBe(4);
      // The tutor's fills are one step of the learner's undo; child mode brought back takes away
      // what the tutor showed.
      await undo();
      await mode("child");
      expect(await drawn("path.copy")).toBe(0);
      const moves = [fill(7, "red"), fill(8, "red"), fill(9, "yellow")];
      const laid = statesOf(scene, moves);
      expect((await states()).map((m) => m.params)).toEqual([
        { version: 1, state: laid[0], event: { by: "learner", move: moves[0] } },
        { version: 2, state: laid[1], event: { by: "tutor", move: moves[1] } },
        { version: 3, state: laid[2], event: { by: "tutor", move: moves[2] } },
        { version: 4, state: laid[0], event: { by: "learner", rewind: "undo" } },
      ]);
    },
  );
});
