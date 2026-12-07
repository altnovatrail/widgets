// The handles and the lesson «Sure to get» on the panel of boxes, in the engines, as the platform's
// host plays them: the lesson's stages laid by view — the riddle's jar and its numbers, the key's
// box for its first three steps and the box played by the bag for the fourth, the fork's jar, the
// riddle again as Шкатулка —, each hint of its data a call of highlight on its step's part; step 2
// by six taps to the unluckiest handful the lesson expects, step 4 by taps on the button until the
// bag gives the blue ball; the solver's showings — the ball to come faded, every ball numbered, the
// slot that must help and the option of the number ringed, the fork's ball that had to match —,
// each gone at the next view or a clear, no part moved by them; the fork's three options, played
// by view; and the task of Сам as a task's scene, the kind's handles refused in child mode and laid
// once grown-up mode opens, child mode brought back taking the showing away. Узнай is a stage of
// cards, as the lessons of tree play it. Every state is held to what the kind's rules give in Node,
// and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { boxes } from "../kinds/boxes/index.ts";
import type { Move, Scene } from "../kinds/boxes/kind.ts";
import { engines, parts, played } from "./harness.ts";
import { at, reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

// The lesson's scenes, as its brief lays them, and the task of Сам it names.
const given = {
  riddle: vectorScene("boxes", "boxes-sure-riddle"),
  key: vectorScene("boxes", "boxes-sure-lucky"),
  bag: vectorScene("boxes", "boxes-sure-key"),
  fork: vectorScene("boxes", "boxes-sure-fork"),
  box: vectorScene("boxes", "boxes-sure-riddle"),
};
const pumpkin = vectorScene("boxes", "sure-to-get-jar-orange-pumpkin");
const read = (name: keyof typeof given): Scene => sceneOf(boxes, given[name]);

const out = (color: string): Move => ({ out: color });
const choose = (option: string): Move => ({ choose: option });
const draw = (n: number): Move => ({ draw: n });
// The unluckiest handful as step 2 expects it: every red ball, then both yellow ones.
const handful: readonly Move[] = ["red", "red", "red", "red", "yellow", "yellow"].map(out);
// The fork's options: Pip takes two, three or four balls, each a draw the bag plays out.
const options: readonly Move[] = [draw(2), draw(3), draw(4)];

const badge = "text.shown-way";
const answer = "rect.mark.answer";
const faded = "g.thing.faded";

describe.each(engines())("the lesson «Sure to get» on boxes in %s", (engine) => {
  const { open, reply, states, view, mode, hint, drawn, tapOn, shows, tab } = scenarios(
    "boxes",
    engine,
    "keys",
  );
  const done = (version: number) => ({ outcome: "done", version });
  const walk = (step: number) => ({ by: "walkthrough", step });
  const boxesOf = async (ids: readonly string[]) => {
    const laid = await parts(tab());
    return ids.map((id) => laid.get(id));
  };

  test(
    "lays the stages by view, its hints as highlights, steps 2 and 4 by taps to the states the lesson expects, the solver's worst luck and answer, and the fork's options",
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
            { scene: "key", moves: handful },
            { scene: "bag", moves: [] },
            { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
            { scene: "box", moves: [] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "boxes", version: 0 });

      // Загадка: the learner guesses a number by a tap.
      await tapOn("option-5");
      expect(await drawn("rect.option-chosen")).toBe(1);

      // Ключ, step 1: the hint the blue box; step 2: the hint the red row, then every red and
      // yellow ball out by taps to the handful the step expects.
      await view({ step: 1 });
      expect(await hint(["box-blue"], 2, 1)).toEqual(done(2));
      expect(await drawn("rect.mark.highlight")).toBe(1);
      await view({ step: 2 });
      expect(await hint(["in-red"], 2, 2)).toEqual(done(2));
      await tapOn("in-red", "in-red", "in-red", "in-red", "in-yellow", "in-yellow");
      const table = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(table?.state).toEqual({ out: { red: 4, yellow: 2 } });

      // Step 3, the handful laid by view: the hint the blue row; the tutor's worst luck and answer,
      // the blue ball to come faded, the seven balls numbered, its slot and the option 7 ringed;
      // nothing moved.
      await view({ step: 3 });
      expect(await hint(["in-blue"], 8, 3)).toEqual(done(8));
      const kept = ["box-blue", "box-blue.1", "in-blue", "option-7"];
      const before = await boxesOf(kept);
      expect(
        await shows(
          8,
          4,
          [{ handle: "show_unlucky" }, { handle: "show_answer" }],
          [faded, badge, answer],
        ),
      ).toEqual([1, 7, 2]);
      expect(await boxesOf(kept)).toEqual(before);

      // Step 4, the box played by the bag: the showings gone; the hint the button; seven taps on
      // it, the bag giving 4 red, 2 yellow, then the blue ball.
      await view({ step: 4 });
      expect(await drawn(`${badge}, ${answer}, ${faded}`)).toBe(0);
      expect(await hint(["draw"], 9, 5)).toEqual(done(9));
      await tapOn(...Array<string>(7).fill("draw"));
      const drawn7 = (await states()).at(-1)?.params as { state?: unknown } | undefined;
      expect(drawn7?.state).toEqual({ out: { red: 4, blue: 1, yellow: 2 } });

      // Развилка: the hint the red row; the option 4 by view, its answer the second red slot, the
      // ball that had to match, and the option 4 ringed; the option 2, the bag's white and red
      // balls still to come faded.
      await view({ step: 5 });
      expect(await hint(["in-red"], 17, 6)).toEqual(done(17));
      await view({ step: 5, option: 2 });
      expect(await shows(18, 7, [{ handle: "show_answer" }], [badge, answer, faded])).toEqual([
        4, 2, 0,
      ]);
      await view({ step: 5, option: 0 });
      expect(await shows(19, 8, [{ handle: "show_unlucky" }], [faded, answer])).toEqual([2, 1]);

      // Шкатулка: the riddle's jar again, the hint the green row; every green ball out by taps, the
      // yellow ball to come faded and its slot ringed, gone at clear.
      await view({ step: 6 });
      expect(await hint(["in-green"], 20, 9)).toEqual(done(20));
      await tapOn("in-green", "in-green", "in-green", "in-green");
      expect(await shows(24, 10, [{ handle: "show_unlucky" }], [faded, answer])).toEqual([1, 1]);
      await reply({ version: 24, batch: 11 }, [{ handle: "clear" }]);
      expect(await drawn(`${faded}, ${answer}`)).toBe(0);

      const [riddle, key, bag, fork, box] = (["riddle", "key", "bag", "fork", "box"] as const).map(
        read,
      ) as [Scene, Scene, Scene, Scene, Scene];
      const forked = [2, 0].map((option, i) =>
        played(boxes, fork, boxes.start(fork), options[option] as Move, at(17 + i)),
      );
      expect(forked).toEqual([
        { out: { red: 2, green: 1, white: 1 }, chosen: null },
        { out: { red: 1, green: 1 }, chosen: null },
      ]);
      const taps = Array<Move>(7).fill(draw(1));
      expect((await states()).map((m) => m.params)).toEqual([
        {
          version: 1,
          state: played(boxes, riddle, boxes.start(riddle), choose("5"), at(0)),
          event: { by: "learner", move: choose("5") },
        },
        { version: 2, state: boxes.start(key), event: walk(1) },
        ...reports(boxes, key, boxes.start(key), 2, handful),
        { version: 9, state: boxes.start(bag), event: walk(4) },
        ...reports(boxes, bag, boxes.start(bag), 9, taps),
        { version: 17, state: boxes.start(fork), event: walk(5) },
        { version: 18, state: forked[0], event: { ...walk(5), option: 2 } },
        { version: 19, state: forked[1], event: { ...walk(5), option: 0 } },
        { version: 20, state: boxes.start(box), event: walk(6) },
        ...reports(boxes, box, boxes.start(box), 20, ["green", "green", "green", "green"].map(out)),
      ]);
    },
  );

  test(
    "refuses the kind's handles in child mode on the task of Сам, takes the learner's taps, lays the answer once grown-up mode opens, and takes it away when child mode comes back",
    slow,
    async () => {
      await open({ scene: pumpkin, mode: "child" });
      expect(await hint(["in-green"], 0, 1)).toEqual(done(0));
      for (const [i, call] of [
        { handle: "show_unlucky" },
        { handle: "show_answer" },
        { handle: "out", arguments: { color: "green" } },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 2 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      // The learner takes two green balls out and chooses 9, which no answer checks here.
      await tapOn("in-green", "in-green", "option-9");
      await mode("grown_up");
      // The six green balls still to come and the orange one faded, nine numbered, the orange
      // slot and the option 9 ringed.
      const kept = await boxesOf(["box-orange", "option-9"]);
      expect(await shows(3, 5, [{ handle: "show_answer" }], [faded, badge, answer])).toEqual([
        7, 9, 2,
      ]);
      expect(await boxesOf(["box-orange", "option-9"])).toEqual(kept);
      await mode("child");
      expect(await drawn(`${badge}, ${answer}, ${faded}`)).toBe(0);
      const scene = sceneOf(boxes, pumpkin);
      const taps = [out("green"), out("green"), choose("9")];
      expect((await states()).map((m) => m.params)).toEqual(
        reports(boxes, scene, boxes.start(scene), 0, taps),
      );
    },
  );
});
