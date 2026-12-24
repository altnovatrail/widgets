// Grade 3's lesson of motion on the panel of moves, in the engines, as the platform's host plays it:
// the riddle guessed by a tap on a number, which another tap moves; the key on one road, whose
// steps of an option take no tap and keep the panel where it stands, whose first run takes two
// minutes and whose last goes on to the meeting, the undo beside the button; the fork's options
// played as minutes at once from the road's start; and the riddle's road again, run by the right
// option. Every state is held to what the kind's rules give in Node, and every message the widget
// sends to the protocol.
import { describe, expect, test } from "vitest";
import { moves as rules } from "../kinds/moves/index.ts";
import type { Move } from "../kinds/moves/kind.ts";
import { engines, parts, played, widgetFrame } from "./harness.ts";
import { longest, scenarios, sceneOf, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("moves", `moves-motion-${name}`);
const [riddle, key, fork, box] = [scene("riddle"), scene("key"), scene("fork"), scene("box")];
const minute = (n: number): Move => ({ minute: n });

describe.each(engines())("grade 3's lesson of motion on moves in %s", (engine) => {
  const { tab, open, states, view, learnerMoves, undo, hint, drawn, tapOn, words } = scenarios(
    "moves",
    engine,
  );
  const last = async () => (await states()).at(-1)?.params as { state: unknown; event: unknown };
  const lines = "text.log-n";

  test(
    "takes a guess, runs the minutes by taps, plays the fork's options and meets",
    longest,
    async () => {
      const pick = (minutes: readonly number[]) =>
        minutes.map((n, option) => ({ option, move: minute(n) }));
      await open({
        mode: "child",
        segment: {
          scenes: { riddle, key, fork, box },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [] },
            { scene: "key", moves: [minute(2)] },
            { scene: "key", moves: [minute(2)] },
            { scene: "fork", moves: [], fork: pick([4, 2, 1]) },
            { scene: "fork", moves: [], fork: pick([4, 13, 14]) },
            { scene: "box", moves: [], fork: pick([4]) },
          ],
        },
      });

      // Загадка: a guess, then another; no undo stands over a road with no minute to take back.
      await tapOn("number-6", "number-4");
      expect((await last()).state).toEqual({ chosen: 4 });
      expect(await drawn("rect.option-chosen")).toBe(1);
      expect(await drawn(".bar:not([hidden])")).toBe(0);
      expect(await hint(["gap"], 2, 1)).toMatchObject({ outcome: "done" });

      // Ключ, step 1, an option of the host's: the button is unseen, its room kept.
      await learnerMoves(false);
      await view({ step: 1 });
      const frame = await widgetFrame(tab());
      const button = frame.locator("rect.button");
      const undoing = frame.locator(".bar button.undo");
      expect([await button.isVisible(), await undoing.isVisible()]).toEqual([false, false]);
      const stood = await parts(tab());

      // Step 2: two minutes by the button, a third taken back by the undo beside it.
      await view({ step: 2 });
      await learnerMoves(true);
      expect([await button.isVisible(), await undoing.isVisible()]).toEqual([true, true]);
      const [minuteAt, undoAt, resetAt] = [
        await button.boundingBox(),
        await undoing.boundingBox(),
        await frame.locator(".bar button.reset").boundingBox(),
      ];
      if (minuteAt === null || undoAt === null || resetAt === null) throw new Error("a box");
      const middle = (b: { y: number; height: number }) => b.y + b.height / 2;
      expect(middle(undoAt)).toBeCloseTo(middle(minuteAt), 0);
      expect(undoAt.x).toBeGreaterThan(minuteAt.x + minuteAt.width);
      expect(resetAt.x).toBeGreaterThan(undoAt.x + undoAt.width);
      await tapOn("minute", "minute", "minute");
      await undo();
      expect((await last()).state).toEqual({ minute: 2 });
      expect(await words("text.gap")).toBe("60 m");
      for (const id of ["gap", "minute", "log", "log.3"]) {
        expect((await parts(tab())).get(id)?.y, id).toBeCloseTo(stood.get(id)?.y ?? 0, 0);
      }

      // Step 4: on from two minutes to the meeting, past which no minute runs.
      await view({ step: 4 });
      await tapOn("minute", "minute", "minute", "minute", "minute");
      const road = sceneOf(rules, key);
      const met = played(rules, road, rules.start(road), minute(7), { version: 0, seed: "0" });
      expect((await last()).state).toEqual(met);
      expect(rules.meets(road, met)).toBe(true);
      await tapOn("minute");
      expect(await words("p.bar-said")).toBe("They are together already.");

      // Развилка: each option from the road's start, the log its last lines.
      await learnerMoves(false);
      for (const [option, gap] of ["40 m", "48 m", "52 m"].entries()) {
        await view({ step: 5, option });
        expect(await words("text.gap"), String(option)).toBe(gap);
      }
      expect(await drawn(lines)).toBe(2);
      for (const [option, gap] of ["40 m", "4 m", "0 m"].entries()) {
        await view({ step: 6, option });
        expect(await words("text.gap"), String(option)).toBe(gap);
      }
      expect(await drawn(lines)).toBe(4);

      // Шкатулка: the riddle's road, run by the right option.
      await view({ step: 7 });
      await view({ step: 7, option: 0 });
      const again = sceneOf(rules, box);
      expect((await last()).state).toEqual({ minute: 4 });
      expect(rules.meets(again, { minute: 4 })).toBe(true);
    },
  );
});
