// Grade 3's lesson of pouring on the panel of moves, in the engines, as the platform's host plays
// it: the key on one scene, whose first step asks the big jug's number while the child pours by two
// taps a move, whose steps of an option take no tap, and whose third goes on from the two moves laid,
// round the ring and back out of it; the fork's two ways laid by its options into two logs, with no
// undo and its room given back; and the riddle's jugs poured to exactly 3 litres. Then a task of Сам,
// its bucket called no jug. The states themselves are the kind's in Node,
// `kinds/moves/pouring-3.test.ts`; every message the widget sends is held to the protocol.
import { describe, expect, test } from "vitest";
import type { Move } from "../kinds/moves/kind.ts";
import { engines, parts, widgetFrame } from "./harness.ts";
import { longest, scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("moves", `moves-pouring-${name}`);
const [key, fork, box, rain] = [scene("key"), scene("fork"), scene("box"), scene("rain-bucket")];
const over: Move = { pour: { from: "big", to: "small" } };
const two: readonly Move[] = [{ fill: "big" }, over];
const four: readonly Move[] = [...two, { empty: "small" }, over];
const hidden = ["level-big", "log.2.big"];

describe.each(engines())("grade 3's lesson of pouring on moves in %s", (engine) => {
  const { tab, open, states, view, learnerMoves, undo, reset, hint, drawn, tapOn, words } =
    scenarios("moves", engine);
  const last = async () => (await states()).at(-1)?.params as { version: number; state: unknown };
  const lines = "text.log-n";
  const asked = async () =>
    (await widgetFrame(tab())).locator("text.level, text.num").allTextContents();

  test(
    "pours to 5 litres with the number asked, round the ring to 2, lays the two ways and pours to 3",
    longest,
    async () => {
      await open({
        mode: "child",
        segment: {
          scenes: { key, fork, box },
          steps: [
            { scene: "key", moves: [], hidden },
            { scene: "key", moves: two, hidden },
            { scene: "key", moves: two },
            { scene: "key", moves: four },
            {
              scene: "fork",
              moves: [],
              fork: [
                { option: 0, move: { lay: "small-first" } },
                { option: 1, move: { lay: "big-first" } },
              ],
            },
            { scene: "fork", moves: [{ lay: "small-first" }, { lay: "big-first" }] },
            { scene: "box", moves: [] },
          ],
        },
      });

      // Ключ, step 1: a first tap says what the second is; the number asked is told by no text.
      expect(await hint(["tap", "jug-big"], 0, 1)).toMatchObject({ outcome: "done" });
      await tapOn("tap", "jug-big", "jug-big");
      expect(await words("p.bar-said")).toBe("Where to pour it? Tap a jug or the sink.");
      await tapOn("jug-small");
      expect((await last()).state).toEqual({ holds: { small: 3, big: 5 } });
      expect(await asked()).toEqual(["3 L", "?", "0", "0", "0", "8", "3", "?"]);

      // Step 2, an option of the host's: the same state, the number still asked, no undo in sight.
      const stood = await parts(tab());
      await learnerMoves(false);
      await view({ step: 1 });
      expect((await asked()).filter((text) => text === "?")).toHaveLength(2);
      expect(await (await widgetFrame(tab())).locator("button.undo").isVisible()).toBe(false);
      expect(await hint(["jug-small"], 2, 2)).toMatchObject({ outcome: "done" });

      // Step 3: the numbers are there, poured back is a ring, undone, and the way goes on to 2.
      await view({ step: 2 });
      await learnerMoves(true);
      expect(await asked()).toEqual(["3 L", "5 L", "0", "0", "0", "8", "3", "5"]);
      await tapOn("jug-small", "jug-big");
      expect((await last()).state).toEqual({ holds: { small: 0, big: 8 } });
      expect(await words("p.bar-said")).toBe("The log has this line already: #1.");
      expect(await drawn(".row-same")).toBe(2);
      await undo();
      expect((await last()).state).toEqual({ holds: { small: 3, big: 5 } });
      await tapOn("jug-small", "sink", "jug-big", "jug-small");
      expect((await last()).state).toEqual({ holds: { small: 3, big: 2 } });
      expect(await drawn(lines)).toBe(5);
      for (const [id, { y }] of await parts(tab())) {
        if (stood.has(id)) expect(y, id).toBeCloseTo(stood.get(id)?.y ?? 0, 0);
      }

      // Step 4: the author's four lines, whatever way the child came.
      await learnerMoves(false);
      await view({ step: 3 });
      expect(await drawn(lines)).toBe(5);
      const { version } = await last();
      expect(await hint(["log.0"], version, 3)).toMatchObject({ outcome: "done" });

      // Развилка: each option its way, the other log at line 0; then both logs. No undo stands over it.
      await view({ step: 4 });
      expect(await drawn(".bar:not([hidden])")).toBe(0);
      await view({ step: 4, option: 0 });
      expect(await drawn(lines)).toBe(9 + 1);
      await view({ step: 4, option: 1 });
      expect(await drawn(lines)).toBe(7 + 1);
      await view({ step: 5 });
      expect(await drawn(lines)).toBe(9 + 7);
      expect((await last()).state).toMatchObject({ holds: { three: 3, five: 4 } });

      // Шкатулка: the small jug first, taken back to the start; then the way to 3 litres.
      await view({ step: 6 });
      await learnerMoves(true);
      await tapOn("tap", "jug-small", "jug-small", "jug-big");
      expect((await last()).state).toEqual({ holds: { small: 0, big: 4 } });
      await reset();
      expect((await last()).state).toEqual({ holds: { small: 0, big: 0 } });
      await tapOn(...["tap", "jug-big", "jug-big", "jug-small"]);
      await tapOn(...["jug-small", "sink", "jug-big", "jug-small"]);
      expect((await last()).state).toEqual({ holds: { small: 4, big: 3 } });
    },
  );

  test("calls the bucket of a task no jug", slow, async () => {
    await open({ scene: rain, mode: "child" });
    await tapOn("tap", "jug-jug", "jug-jug");
    expect(await words("p.bar-said")).toBe("Where to pour it? Tap there.");
    await tapOn("jug-bucket");
    expect((await last()).state).toEqual({ holds: { jug: 0, bucket: 9 } });
    await tapOn("tap", "jug-bucket", "tap", "jug-bucket");
    expect(await words("p.bar-said")).toBe("It is full.");
  });
});
