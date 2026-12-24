// Grade 3's lesson of clock times on the panel of cycle, in the engines, as the platform's host
// plays it: its stages laid by view — the riddle's three clocks, the key's one scene for its four
// steps, each on the state the step before left, the fork from the hour taken back and its second
// step on the clock turned further, the riddle's ride on a clock that turns for Шкатулка —, each
// hint of its data a call of highlight on its step's part; the hours, the way to the whole hour and
// the minutes left by taps of the four buttons to the states the lesson writes, the hours' count
// apart from the minutes' numbers and no part of the clock moved; the hour of 7:10 supposed kept,
// its rim and tag, gone with the next option; the numbers of the second step a finger's targets on a
// phone; and the four tasks of Сам as tasks' scenes, the child's own turns taken. Every state is held
// to what the kind's rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { five, hourMinutes } from "../kinds/cycle/dial.ts";
import { cycle } from "../kinds/cycle/index.ts";
import type { Move, Scene, State } from "../kinds/cycle/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import {
  longest,
  reports,
  scenarios,
  sceneOf,
  slow,
  statesOf,
  vectorScene,
} from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("cycle", "cycle-both-riddle"),
  key: vectorScene("cycle", "cycle-both-key"),
  fork: vectorScene("cycle", "cycle-both-fork"),
  box: vectorScene("cycle", "cycle-both-box"),
};
const read = (name: keyof typeof given): Scene => sceneOf(cycle, given[name]);

const hour = (clock: string, by: number): Move => ({ hop: { clock, by, minutes: hourMinutes } });
const fives = (clock: string, by: number): Move => ({ hop: { clock, by, minutes: five } });
const kept: Move = { suppose: { clock: "T", by: -8, hour: "kept" } };
/** So many taps of a button, each one hop. */
const taps = (count: number, id: string) => Array.from({ length: count }, () => id);
const gone = (clock: string, hours: number, hops: number) => ({
  hops: { [clock]: { "60": hours, "5": hops } },
});
/** Where a scene's moves take it from its start. */
const after = (scene: Scene, ...moves: Move[]): State =>
  statesOf(cycle, scene, moves).at(-1) ?? cycle.start(scene);

const hours = (clock: string) => Array.from({ length: 12 }, (_, i) => `${clock}-${i + 1}`);

describe.each(engines())("grade 3's lesson of clock times on cycle in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn } = scenarios("cycle", engine, "keys");
  const done = (version: number) => ({ outcome: "done", version });
  const last = async () =>
    ((await states()).at(-1)?.params as { state?: State } | undefined)?.state;
  /** Where the face and the buttons of a clock stand. */
  const still = async (clock: string) => {
    const laid = await parts(tab());
    const ids = [...hours(clock), `${clock}-back-hour`, `${clock}-on-hour`, `${clock}-back`];
    return ids.map((id) => laid.get(id));
  };

  test(
    "lays the stages by view, its hints as highlights, each state by taps and the fork's options",
    longest,
    async () => {
      const way = [hour("A", -2), fives("A", -3)];
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: way.slice(0, 1) },
            { scene: "key", moves: way },
            { scene: "key", moves: way },
            // The second option, 6:70, is of words alone: no clock shows it, so it has no move.
            {
              scene: "fork",
              moves: [hour("T", -1)],
              fork: [
                { option: 0, move: fives("T", -8) },
                { option: 2, move: kept },
              ],
            },
            { scene: "fork", moves: [hour("T", -1), fives("T", -8)] },
            { scene: "box", moves: [] },
            { scene: "box", moves: [hour("R", -1), fives("R", -2)] },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "cycle", version: 0 });

      // Загадка: the learner guesses s by a tap; its hint shows no part.
      await tapOn("s");
      expect(await drawn("circle.chosen")).toBe(1);

      // Ключ, step 1: two taps of «◀ 1 h», counted by their button and by no number at the rim.
      await view({ step: 1 });
      const stood = await still("A");
      expect(await hint(["A-back-hour"], 2, 1)).toEqual(done(2));
      await tapOn(...taps(2, "A-back-hour"));
      expect(await last()).toEqual(gone("A", -2, 0));
      expect(await words("text.hours")).toBe("2 h");
      expect(await drawn("text.hop")).toBe(0);
      // Step 2, which opens where step 1 ended: three taps of «◀ 5» to the whole hour.
      await view({ step: 2 });
      expect(await hint(["A-12"], 4, 2)).toEqual(done(4));
      await tapOn(...taps(3, "A-back"));
      expect(await last()).toEqual(gone("A", -2, -3));
      // Step 3 is a pick in words on the same clock, and step 4 the four fives left.
      await view({ step: 3 });
      expect(await hint(["A-12"], 7, 3)).toEqual(done(7));
      await view({ step: 4 });
      expect(await hint(["A-back"], 7, 4)).toEqual(done(7));
      await tapOn(...taps(4, "A-back"));
      expect(await last()).toEqual(gone("A", -2, -7));
      expect(await drawn("text.hop")).toBe(7);
      expect(await words("text.hours")).toBe("2 h");
      expect(await still("A")).toEqual(stood);

      // Развилка from 7:10: eight fives back, or the hour of 7:10 kept, which shows no time.
      await view({ step: 5 });
      expect(await hint(["T-12"], 12, 5)).toEqual(done(12));
      expect(await hint(["T-short"], 12, 6)).toEqual(done(12));
      expect(await words("text.hours")).toBe("1 h");
      await view({ step: 5, option: 2 });
      expect(await drawn("circle.off-rim")).toBe(1);
      expect(await words("text.off-text")).toBe("doesn’t fit");
      await view({ step: 5, option: 0 });
      expect(await drawn("circle.off-rim, text.off-text")).toBe(0);
      expect(await drawn("text.hop")).toBe(8);
      // Its second step stands on the right option, as its own view lays it.
      await view({ step: 6 });
      expect(await drawn("text.hop")).toBe(8);

      // Шкатулка: to the whole hour, then to the start.
      await view({ step: 7 });
      const before = (await states()).length;
      expect(await drawn("text.hop, text.hours")).toBe(0);
      const at = ((await states()).at(-1)?.params as { version: number } | undefined)?.version ?? 0;
      expect(await hint(["R-12"], at, 7)).toEqual(done(at));
      await tapOn("R-back-hour", ...taps(2, "R-back"));
      expect(await last()).toEqual(gone("R", -1, -2));
      await view({ step: 8 });
      expect(await hint(["R-back"], at + 3, 8)).toEqual(done(at + 3));
      await tapOn(...taps(3, "R-back"));
      expect(await last()).toEqual(gone("R", -1, -5));

      const [key, box] = [read("key"), read("box")];
      const sent = (await states()).map((m) => m.params);
      const each = (count: number, move: Move) => Array.from({ length: count }, () => move);
      expect(sent.slice(1, 11)).toEqual([
        { version: 2, state: cycle.start(key), event: { by: "walkthrough", step: 1 } },
        ...reports(cycle, key, cycle.start(key), 2, [
          ...each(2, hour("A", -1)),
          ...each(3, fives("A", -1)),
          ...each(4, fives("A", -1)),
        ]),
      ]);
      expect(sent.slice(before)).toEqual(
        reports(cycle, box, cycle.start(box), at, [
          hour("R", -1),
          ...each(2, fives("R", -1)),
          ...each(3, fives("R", -1)),
        ]),
      );
      expect(sent.at(-1)).toMatchObject({
        state: after(box, hour("R", -1), fives("R", -5)),
      });
    },
  );

  test(
    "gives on a phone every number of the clock and every button a finger's target, inside the panel",
    slow,
    async () => {
      for (const [name, clock] of [
        ["key", "A"],
        ["fork", "T"],
        ["box", "R"],
      ] as const) {
        await open({ scene: given[name], mode: "child" });
        const wide = await frameWidth(tab(), "298px");
        try {
          await quiet(tab());
          const laid = await parts(tab());
          const frame = await tab().locator("#widget iframe").boundingBox();
          if (frame === null) throw new Error("the panel");
          const taken = [
            ...hours(clock),
            ...["back-hour", "on-hour", "back", "on"].map((b) => `${clock}-${b}`),
          ];
          for (const id of taken) {
            const box = laid.get(id);
            if (box === undefined) throw new Error(id);
            expect(Math.min(box.width, box.height), id).toBeGreaterThanOrEqual(24);
            expect(box.x, id).toBeGreaterThanOrEqual(frame.x);
            expect(box.x + box.width, id).toBeLessThanOrEqual(frame.x + frame.width);
            expect(box.y + box.height, id).toBeLessThanOrEqual(frame.y + frame.height);
          }
        } finally {
          await frameWidth(tab(), wide);
        }
      }
    },
  );

  test(
    "takes the child's turns on the tasks of Сам, by the hour and by five minutes, on and back",
    slow,
    async () => {
      const tasks = [
        ["clocks-cycle-rock-pool-sea", "on", 1],
        ["clocks-cycle-museum-rainy-day", "on", 1],
        ["clocks-cycle-chick-first-crack", "back", -1],
        ["clocks-cycle-hut-clock-slow", "on", 1],
      ] as const;
      for (const [name, button, by] of tasks) {
        await open({ scene: vectorScene("cycle", name), mode: "child" });
        expect(await drawn("rect.button"), name).toBe(4);
        await tapOn(`A-${button}-hour`, `A-${button}`, `A-${button}`);
        expect(await last(), name).toEqual(gone("A", by, 2 * by));
        expect(await drawn("text.hop"), name).toBe(2);
        expect(await words("text.hours"), name).toBe("1 h");
      }
    },
  );
});
