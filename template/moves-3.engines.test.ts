// The handles and the lessons on the panel of moves, in the engines, as the platform's host plays
// them. On jugs: the key's jugs laid by view for its steps, the log written of the step's moves,
// not of the moves the learner made before them, and a step that lays the state the step before it
// left keeping the version; the learner's own taps between two views, one taken back by the
// widget's undo; the solver's answer under the log, gone at the next view; the fork's two ways,
// laid by view into two logs one after the other's option. On a road: the minutes laid by view, one
// tapped, the fork's options as minutes at once, each a line of its own in the log, and what a
// minute does shown and cleared. And the task of Сам as a task's scene, the kind's handles refused
// in child mode and laid once grown-up mode opens, child mode brought back taking the showing away.
// Every state is held to what the kind's rules give in Node, and every message the widget sends to
// the protocol.
import { describe, expect, test } from "vitest";
import { moves as rules } from "../kinds/moves/index.ts";
import type { Move, State } from "../kinds/moves/kind.ts";
import { engines, widgetFrame } from "./harness.ts";
import { reports, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const key = vectorScene("moves", "moves-pouring-key");
const fork = vectorScene("moves", "moves-pouring-fork");
const chase = vectorScene("moves", "moves-motion-fork");
const small = vectorScene("moves", "moves-pouring-small-first");

const fill = (jug: string): Move => ({ fill: jug });
const empty = (jug: string): Move => ({ empty: jug });
const pour = (from: string, to: string): Move => ({ pour: { from, to } });
const minute = (n: number): Move => ({ minute: n });

const first: readonly Move[] = [fill("big"), pour("big", "small")];
const whole: readonly Move[] = [...first, empty("small"), pour("big", "small")];

const answer = "text.num.answer";
const line = "text.log-n:not(.answer)";

describe.each(engines())("the lessons on moves in %s", (engine) => {
  const { open, reply, states, view, mode, learnerMoves, undo, hint, drawn, tapOn, shows, tab } =
    scenarios("moves", engine);
  const done = (version: number) => ({ outcome: "done", version });
  const walk = (step: number) => ({ by: "walkthrough", step });
  const sent = async () => (await states()).map((m) => m.params);
  const last = <T>(given: readonly T[]): T => given.at(-1) as T;

  test(
    "lay the jugs by view with the log of each step's moves, take the learner's own between them, and play the fork's two ways into two logs",
    slow,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: { key, fork },
          steps: [
            { scene: "key", moves: [] },
            { scene: "key", moves: first },
            { scene: "key", moves: first },
            { scene: "key", moves: whole },
            {
              scene: "fork",
              moves: [],
              fork: [
                { option: 0, move: { lay: "small-first" } },
                { option: 1, move: { lay: "big-first" } },
              ],
            },
          ],
        },
      });
      const scene = sceneOf(rules, key);
      const start = rules.start(scene);
      const made = statesOf(rules, scene, whole) as State[];

      // The learner fills the small jug, and takes it back; then fills it again: a line of the log.
      expect(await hint(["tap", "jug-big"], 0, 1)).toEqual(done(0));
      await tapOn("tap", "jug-small");
      await undo();
      expect(await drawn(line)).toBe(1);
      await tapOn("tap", "jug-small");
      expect(await drawn(line)).toBe(2);

      // Step 1 lays its own two moves, and none of the learner's; step 2 the same state, the host
      // taking every touch: the version and the log stay.
      await view({ step: 1 });
      expect(await drawn(line)).toBe(3);
      await learnerMoves(false);
      await view({ step: 2 });
      expect(await drawn(line)).toBe(3);
      expect(await hint(["log.2", "level-big"], 4, 2)).toEqual(done(4));
      expect(await shows(4, 3, [{ handle: "show_answer" }], [answer])).toEqual([4]);
      await view({ step: 3 });
      expect([await drawn(answer), await drawn(line)]).toEqual([0, 5]);

      // The fork: each option its own way from the scene's start, its log laid whole, the other's
      // at its first line.
      await view({ step: 4 });
      await view({ step: 4, option: 0 });
      expect(await drawn(line)).toBe(9 + 1);
      await view({ step: 4, option: 1 });
      expect(await drawn(line)).toBe(7 + 1);

      const forks = sceneOf(rules, fork);
      const lay = (way: string) => last(statesOf(rules, forks, [{ lay: way }]));
      expect(await sent()).toEqual([
        ...reports(rules, scene, start, 0, [fill("small")]),
        { version: 2, state: start, event: { by: "learner", rewind: "undo" } },
        ...reports(rules, scene, start, 2, [fill("small")]),
        { version: 4, state: made[1], event: walk(1) },
        { version: 5, state: made[3], event: walk(3) },
        { version: 6, state: rules.start(forks), event: walk(4) },
        { version: 7, state: lay("small-first"), event: { ...walk(4), option: 0 } },
        { version: 8, state: lay("big-first"), event: { ...walk(4), option: 1 } },
      ]);
    },
  );

  test(
    "lay the minutes of a road by view, take one by a tap, and play the fork's minutes at once, a line for each",
    slow,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: { chase },
          steps: [
            { scene: "chase", moves: [] },
            { scene: "chase", moves: [minute(1), minute(1)] },
            {
              scene: "chase",
              moves: [],
              fork: [
                { option: 0, move: minute(4) },
                { option: 1, move: minute(14) },
              ],
            },
          ],
        },
      });
      await tapOn("minute");
      expect(await drawn(line)).toBe(2);
      await view({ step: 1 });
      expect(await drawn(line)).toBe(3);
      expect(await shows(2, 1, [{ handle: "show_minute" }], ["text.minute-said"])).toEqual([1]);
      expect(await (await widgetFrame(tab())).locator("text.minute-said").textContent()).toBe(
        "Closer by 9 − 5 = 4 m a minute",
      );
      await reply({ version: 2, batch: 2 }, [{ handle: "clear" }]);
      expect(await drawn("text.minute-said")).toBe(0);
      await view({ step: 2 });
      // The log keeps four lines beside the start's: the four of the first option, and the last of
      // the fourteen.
      await view({ step: 2, option: 0 });
      expect(await drawn(line)).toBe(5);
      await view({ step: 2, option: 1 });
      const scene = sceneOf(rules, chase);
      const at = (n: number) => ({ minute: n });
      expect(await sent()).toEqual([
        ...reports(rules, scene, rules.start(scene), 0, [minute(1)]),
        { version: 2, state: at(2), event: walk(1) },
        { version: 3, state: at(0), event: walk(2) },
        { version: 4, state: at(4), event: { ...walk(2), option: 0 } },
        { version: 5, state: at(14), event: { ...walk(2), option: 1 } },
      ]);
    },
  );

  test(
    "refuse the kind's handles in child mode on the task of Сам, take the learner's taps, lay the answer once grown-up mode opens, and take it away when child mode comes back",
    slow,
    async () => {
      await open({ scene: small, mode: "child" });
      for (const [i, call] of [
        { handle: "show_next" },
        { handle: "show_answer" },
        { handle: "fill", arguments: { jug: "six" } },
      ].entries()) {
        const [answered] = await reply({ version: 0, batch: 1 + i }, [call]);
        expect(answered?.result, call.handle).toEqual({
          outcome: "refused",
          version: 0,
          reason: "not-allowed",
        });
      }
      await tapOn("tap", "jug-six");
      await mode("grown_up");
      const [shown] = await shows(1, 4, [{ handle: "show_answer" }], [answer]);
      expect(shown).toBeGreaterThan(0);
      await mode("child");
      expect(await drawn(answer)).toBe(0);
      const scene = sceneOf(rules, small);
      expect(await sent()).toEqual(reports(rules, scene, rules.start(scene), 0, [fill("six")]));
    },
  );
});
