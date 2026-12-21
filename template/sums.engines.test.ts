// The handles and the lesson of number puzzles on the panel of sums, in the engines, as the
// platform's host plays them: the lesson's stages laid by view, each hint of its data a call of
// highlight on its step's part, the solver's showings — the steps with their badges and rings, the
// answer framed —, each gone at the next state; the try of step 2 and the fill of step 4 by taps to
// the very states the steps expect, no part moving; the fork's three options played out as
// suppositions; and the task of Сам as a task's scene, its handles refused in child mode and played
// in grown-up mode, a batch taken back by one undo and a reply stopped at its first stale call. Узнай
// is a stage of cards. The topic's targets too: a total two darts cannot make, its darts thrown by a
// tap and by the tutor's throw, the totals shown in rows under all with nothing moving, gone at the
// next state, a dart past the two refused; and the board that scores the most, which takes a
// highlight and no move. Every state is held to what the kind's rules give in Node, and every
// message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { sums } from "../kinds/sums/index.ts";
import type { Move, Scene, State } from "../kinds/sums/kind.ts";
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

// The lesson's scenes, as its brief lays them: the riddle, played again as Шкатулка; the key's wall
// for its steps 1 and 3, with the goal of step 2's try and of step 4's fill; the fork's triangle;
// the task of Сам the brief names.
const given = {
  riddle: vectorScene("sums", "sums-riddle"),
  key: vectorScene("sums", "sums-key"),
  try: vectorScene("sums", "sums-key-try"),
  fill: vectorScene("sums", "sums-key-fill"),
  fork: vectorScene("sums", "sums-fork"),
  own: vectorScene("sums", "number-puzzles-priya-wall"),
};

// The topic's targets: which total two darts on Nadia's board cannot make, and whose darts score
// the most.
const nadia = vectorScene("sums", "number-puzzles-nadia-two-darts");
const most = vectorScene("sums", "number-puzzles-most-points");

const fill = (place: string, number: number): Move => ({ fill: { at: place, number } });
const choose = (number: number): Move => ({ choose: number });
const throwAt = (ring: number): Move => ({ throw: { board: "nadia", ring } });
// Step 2's try of 5 under the sticker, the middle row filled from it, and step 4's fill with 3.
const tried = [fill("brick-1-2", 5), fill("brick-2-1", 7), fill("brick-2-2", 12)];
const filled = [fill("brick-1-2", 3), fill("brick-2-1", 5), fill("brick-2-2", 10)];
// The fork's options: 4, which breaks the bottom side; 6, which leaves no card for the bottom right
// circle; 3, which fits.
const options: readonly Move[] = [4, 6, 3].map((number) => ({ suppose: { at: "slot-2", number } }));

type Reported = Report<State>;

/** What the widget must report as moves are played in turn by the kind's rules in Node. */
const reports = (
  scene: Scene,
  from: State,
  version: number,
  moves: readonly Move[],
  by?: "learner" | "tutor",
): Reported[] => reportsOf(sums, scene, from, version, moves, by);

/** The parts a tap on a place and then on a card of its number makes a fill by. */
const tapsOf = (moves: readonly Move[]): string[] =>
  moves.flatMap((move) => ("fill" in move ? [move.fill.at, `box-${move.fill.number}`] : []));

describe.each(engines())("the lesson of number puzzles on sums in %s", (engine) => {
  const { tab, open, reply, states, undo, view, mode, hint, drawn, tapOn } = scenarios(
    "sums",
    engine,
    "keys",
  );
  const done = (version: number) => ({ outcome: "done", version });
  // What a child's task answers a handle of the class solve.
  const barred = { outcome: "refused", version: 0, reason: "not-allowed" };
  const last = async () =>
    JSON.stringify(((await states()).at(-1)?.params as { state?: unknown } | undefined)?.state);
  // A showing's badges, its rings round bricks and circles and round lines, and its frame.
  const laid = async () => [
    await drawn("rect.shown-badge"),
    await drawn("rect.mark.step"),
    await drawn("polygon.mark.step"),
    await drawn("rect.mark.answer"),
    await drawn("text.number.shown"),
  ];

  test(
    "lays the lesson's stages by view, its hints as highlights, the solver's showings, the fork's suppositions, and the states steps 2 and 4 expect",
    slow,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "try", moves: [] },
            { scene: "try", moves: tried },
            { scene: "fill", moves: tried },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "own", moves: [] },
            { scene: "riddle", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "sums", version: 0 });

      // Загадка: the learner guesses 4, the trap, then 5, by taps on the row of options.
      await tapOn("box-4", "box-5");

      // Ключ, step 1: the hint rings the top brick.
      await view({ step: 1 });
      expect(await hint(["brick-3-1"], 3, 1)).toEqual(done(3));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      // Step 2: the hint rings the "?"; the learner tries 5 and fills the middle row from it, 7 and
      // 12, the very state the step expects, no part moving.
      await view({ step: 2 });
      const wall = await parts(tab());
      expect(await hint(["brick-1-2"], 4, 2)).toEqual(done(4));
      await tapOn(...tapsOf(tried));
      expect(await last()).toBe(
        '{"filled":{"brick-1-2":5,"brick-2-1":7,"brick-2-2":12},"chosen":null}',
      );
      expect(await drawn("text.number.asked")).toBe(1);
      expect(await drawn("text.number.filled")).toBe(2);

      // Step 3 lays the state shown, so no version grows; the hint rings the top brick. The tutor
      // shows the steps and the answer in one reply: 3 under the sticker, then the middle row 5 and
      // 10, each with its badge, the bottom row ringed by the pairs, and the "?" framed, over the
      // learner's numbers. The next state takes them away.
      await view({ step: 3 });
      expect(await hint(["brick-3-1"], 7, 3)).toEqual(done(7));
      const shown = await reply({ version: 7, batch: 4 }, [
        { handle: "show_steps" },
        { handle: "show_answer" },
      ]);
      expect(shown.map((a) => a.result)).toEqual([done(7), done(7)]);
      expect(await laid()).toEqual([3, 3, 0, 1, 3]);
      expect(await drawn("text.number.filled")).toBe(0);

      // Step 4: the learner fills the wall again with 3 under the sticker, each fill in place of the
      // try's, to the state the step expects, the panel where it stood.
      await view({ step: 4 });
      expect(await laid()).toEqual([0, 0, 0, 0, 0]);
      expect(await hint(["brick-2-2"], 8, 5)).toEqual(done(8));
      await tapOn(...tapsOf(filled));
      expect(await last()).toBe(
        '{"filled":{"brick-1-2":3,"brick-2-1":5,"brick-2-2":10},"chosen":null}',
      );
      expect(await parts(tab())).toEqual(wall);

      // Развилка: the hint rings the left side; 4 lays 3 and 6 faded and breaks at the bottom side,
      // 6 rings the bottom right circle no card can fill, 3 fits. The tutor shows the steps: the
      // left side first, then the bottom and the right, each side ringed, over the supposition.
      await view({ step: 5 });
      expect(await hint(["line-left"], 12, 6)).toEqual(done(12));
      expect(await drawn("polygon.mark.highlight")).toBe(1);
      for (const [option, faded, line, circle] of [
        [0, 3, 1, 0],
        [1, 1, 0, 1],
        [2, 3, 0, 0],
      ] as const) {
        await view({ step: 5, option });
        expect(await drawn("text.number.supposed"), String(option)).toBe(faded);
        expect(await drawn("polygon.mark.break"), String(option)).toBe(line);
        expect(await drawn("rect.mark.break"), String(option)).toBe(circle);
      }
      const [steps] = await reply({ version: 15, batch: 7 }, [{ handle: "show_steps" }]);
      expect(steps?.result).toEqual(done(15));
      expect(await laid()).toEqual([3, 0, 3, 0, 3]);
      expect(await drawn("text.number.supposed")).toBe(0);

      // Сам: the learner fills the middle row and answers 17 by a tap. Шкатулка: the riddle again,
      // its hint the top brick; the learner taps 5.
      await view({ step: 6 });
      await tapOn("brick-2-1", "box-8", "box-17");
      await view({ step: 7 });
      expect(await hint(["brick-3-1"], 19, 8)).toEqual(done(19));
      await tapOn("box-5");

      const read = (name: keyof typeof given) => sceneOf(sums, given[name]);
      const step = (name: keyof typeof given, version: number, n: number, state?: State) => ({
        version,
        state: state ?? sums.start(read(name)),
        event: { by: "walkthrough", step: n },
      });
      const from = (name: keyof typeof given, version: number, moves: readonly Move[]) =>
        reports(read(name), sums.start(read(name)), version, moves);
      const afterTry = (from("try", 4, tried).at(-1) as Reported).state;
      expect((await states()).map((m) => m.params)).toEqual([
        ...from("riddle", 0, [choose(4), choose(5)]),
        step("key", 3, 1),
        step("try", 4, 2),
        ...from("try", 4, tried),
        // A view that lays the state shown, as step 3 does, changes no version.
        step("fill", 8, 4, afterTry),
        ...reports(read("fill"), afterTry, 8, filled),
        step("fork", 12, 5),
        ...options.map((move, option) => ({
          version: 13 + option,
          state: played(sums, read("fork"), sums.start(read("fork")), move, at(12)),
          event: { by: "walkthrough", step: 5, option },
        })),
        step("own", 16, 6),
        ...from("own", 16, [fill("brick-2-1", 8), choose(17)]),
        step("riddle", 19, 7),
        ...from("riddle", 19, [choose(5)]),
      ]);
    },
  );

  test(
    "refuses the kind's handles in child mode on the task of Сам, plays and shows them in grown-up mode, takes a batch back by one undo and stops a reply at its first stale call",
    slow,
    async () => {
      const scene = sceneOf(sums, given.own);
      await open({ scene: given.own, mode: "child" });
      expect(await hint(["brick-2-1", "brick-2-2"], 0, 1)).toEqual(done(0));
      for (const [i, call] of [
        { handle: "fill", arguments: { at: "brick-2-1", number: 8 } },
        { handle: "choose", arguments: { number: 17 } },
        { handle: "suppose", arguments: { at: "brick-3-1", number: 17 } },
        { handle: "show_steps" },
        { handle: "show_answer" },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual(barred);
      }
      // The learner chooses 12, the trap.
      await tapOn("box-12");

      // Grown-up mode: the tutor fills the middle row and shows the steps and the answer, the top
      // framed.
      await mode("grown_up");
      const moves = [fill("brick-2-1", 8), fill("brick-2-2", 9)];
      const answers = await reply({ version: 1, batch: 8 }, [
        { handle: "fill", arguments: { at: "brick-2-1", number: 8 } },
        { handle: "fill", arguments: { at: "brick-2-2", number: 9 } },
        { handle: "show_steps" },
        { handle: "show_answer" },
      ]);
      expect(answers.map((a) => a.result)).toEqual([done(2), done(3), done(3), done(3)]);
      expect(await laid()).toEqual([3, 5, 0, 1, 3]);
      // Child mode brought back takes away what the tutor showed.
      await mode("child");
      expect(await laid()).toEqual([0, 0, 0, 0, 0]);
      await undo();
      // The learner chooses 17: a reply to the version before it is stale at its move.
      await mode("grown_up");
      await tapOn("box-17");
      const stale = await reply({ version: 4, batch: 9 }, [
        { handle: "highlight", arguments: { parts: ["brick-3-1"] } },
        { handle: "fill", arguments: { at: "brick-2-1", number: 8 } },
      ]);
      expect(stale.map((a) => a.result)).toEqual([done(5), { outcome: "stale", version: 5 }]);

      const [first] = reports(scene, sums.start(scene), 0, [choose(12)]);
      const guessed = (first as Reported).state;
      expect((await states()).map((m) => m.params)).toEqual([
        first,
        ...reports(scene, guessed, 1, moves, "tutor"),
        { version: 4, state: guessed, event: { by: "learner", rewind: "undo" } },
        ...reports(scene, guessed, 4, [choose(17)]),
      ]);
    },
  );

  test(
    "plays a total two darts cannot make: a dart by a tap and one by the tutor's throw, the totals shown under all with nothing moving, gone at the next state, a third dart refused",
    slow,
    async () => {
      const scene = sceneOf(sums, nadia);
      await open({ scene: nadia, mode: "child" });
      expect(await hint(["board-nadia-ring-1"], 0, 1)).toEqual(done(0));
      for (const [i, call] of [
        { handle: "throw", arguments: { board: "nadia", ring: 1 } },
        { handle: "show_totals" },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual(barred);
      }
      // The learner throws into the centre; in grown-up mode the tutor throws into the outer ring
      // and shows the totals: six rows, small ones first, under the options, which stay where they
      // stood.
      await tapOn("board-nadia-ring-1");
      await mode("grown_up");
      const before = await parts(tab());
      const shown = await reply({ version: 1, batch: 4 }, [
        { handle: "throw", arguments: { board: "nadia", ring: 3 } },
        { handle: "show_totals" },
      ]);
      expect(shown.map((a) => a.result)).toEqual([done(2), done(2)]);
      expect(await drawn("text.total-row")).toBe(6);
      const after = await parts(tab());
      for (const id of ["board-nadia", "board-nadia-ring-3", "option-2", "option-12"]) {
        expect(after.get(id), id).toEqual(before.get(id));
      }
      // The learner chooses 9: the rows go with the state they were shown at. A third dart is
      // refused, and one undo takes the choice back.
      await tapOn("option-9");
      expect(await drawn("text.total-row")).toBe(0);
      const [third] = await reply({ version: 3, batch: 5 }, [
        { handle: "throw", arguments: { board: "nadia", ring: 2 } },
      ]);
      expect(third?.result).toEqual({ outcome: "refused", version: 3, reason: "no-dart" });
      await undo();

      const [first] = reports(scene, sums.start(scene), 0, [throwAt(1)]);
      const one = (first as Reported).state;
      const [second] = reports(scene, one, 1, [throwAt(3)], "tutor");
      const two = (second as Reported).state;
      expect((await states()).map((m) => m.params)).toEqual([
        first,
        second,
        ...reports(scene, two, 2, [choose(9)]),
        { version: 4, state: two, event: { by: "learner", rewind: "undo" } },
      ]);
    },
  );

  test(
    "highlights the board that scores the most, and refuses every move and showing of the kind there",
    slow,
    async () => {
      await open({ scene: most, mode: "grown_up" });
      expect(await hint(["board-bram"], 0, 1)).toEqual(done(0));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      for (const [i, [call, reason]] of (
        [
          [{ handle: "throw", arguments: { board: "aiko", ring: 1 } }, "op-not-in-scene"],
          [{ handle: "choose", arguments: { number: 4 } }, "op-not-in-scene"],
          [{ handle: "show_totals" }, "no-darts"],
          [{ handle: "show_steps" }, "no-figure"],
          [{ handle: "show_answer" }, "no-figure"],
        ] as const
      ).entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({ outcome: "refused", version: 0, reason });
      }
      // A board takes no tap: which scores the most is the task's option, outside the widget.
      await tapOn("board-bram");
      expect(await states()).toEqual([]);
    },
  );
});
