// Grade 5's lesson of motion on the panel of moves, in the engines, as the platform's host plays it:
// the riddle's guess; the key, run to eight o'clock and then from nine to the meeting, what the last
// hour did to the gap said under the road, an undo and a tap past the meeting; the fork's options as
// the hours that show why; the box; and the pictures of the tasks of Сам, a camel, the letters of a
// road's ends and a train whose length is asked. The states themselves are the kind's in Node,
// `kinds/moves/motion-5.test.ts`; every message the widget sends is held to the protocol.
import { describe, expect, test } from "vitest";
import type { Move } from "../kinds/moves/kind.ts";
import { engines, parts, widgetFrame } from "./harness.ts";
import { longest, scenarios, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("moves", `motion-5-${name}`);
const hours = (n: number): Move => ({ minute: n });

describe.each(engines())("grade 5's motion on moves in %s", (engine) => {
  const { tab, open, states, view, learnerMoves, undo, hint, drawn, tapOn, words } = scenarios(
    "moves",
    engine,
  );
  const last = async () => (await states()).at(-1)?.params as { state: unknown };
  const texts = async (look: string) =>
    (await widgetFrame(tab())).locator(`text.${look}`).allTextContents();

  test("goes from the guess through the key and the fork to the box", longest, async () => {
    const pick = (played: readonly number[]) =>
      played.map((n, option) => ({ option, move: hours(n) }));
    await open({
      mode: "child",
      segment: {
        scenes: {
          riddle: scene("riddle"),
          key: scene("key"),
          fork: scene("fork"),
          box: scene("box"),
        },
        steps: [
          { scene: "riddle", moves: [] },
          { scene: "key", moves: [] },
          { scene: "key", moves: [hours(2)], fork: pick([1]) },
          { scene: "key", moves: [hours(3)] },
          { scene: "fork", moves: [], fork: pick([5, 3, 4]) },
          { scene: "box", moves: [], fork: pick([1]) },
          { scene: "box", moves: [hours(1)], fork: pick([1]) },
        ],
      },
    });

    // Загадка: a guess, then another, and no log.
    await tapOn("number-6", "number-1");
    expect((await last()).state).toEqual({ chosen: 1 });
    expect(await hint(["mover-walker"], 2, 1)).toMatchObject({ outcome: "done" });

    // Ключ: to eight o'clock, the two lines of the log the last two.
    await view({ step: 1 });
    await tapOn("minute", "minute");
    expect((await last()).state).toEqual({ minute: 2 });
    expect(await texts("log-n")).toEqual(["7:00", "8:00"]);
    expect(await words("text.change")).toBe("60 km more in an hour");
    await view({ step: 2, option: 0 });
    expect(await words("text.change")).toBe("30 km less in an hour");
    await view({ step: 3 });
    const at = (await parts(tab())).get("log.0.gap");
    expect(at?.width).toBeGreaterThan(24);
    await tapOn("minute", "minute", "minute");
    expect((await last()).state).toEqual({ minute: 6 });
    expect(await texts("log-n")).toEqual(["11:00", "12:00"]);
    await tapOn("minute");
    expect((await last()).state).toEqual({ minute: 6 });
    await undo();
    expect((await last()).state).toEqual({ minute: 5 });

    // Развилка and Шкатулка: an option plays its hours from where the step begins.
    await learnerMoves(false);
    for (const [option, gap] of ["0 km", "240 km", "120 km"].entries()) {
      await view({ step: 4, option });
      expect(await words("text.gap"), String(option)).toBe(gap);
    }
    await view({ step: 5, option: 0 });
    expect(await words("text.gap")).toBe("6 km");
    await view({ step: 6, option: 0 });
    expect(await words("text.gap")).toBe("0 km");
  });

  test("shows the tasks of Сам as their words say", longest, async () => {
    await open({ mode: "child", scene: scene("hat") });
    expect((await texts("pace")).map((said) => said.split(":")[0])).toEqual(["Juno", "Idris"]);
    await open({ mode: "child", scene: scene("tents") });
    expect((await texts("pace"))[1]).toMatch(/^Camel: 10 km each hour/);
    expect(await drawn("rect.button")).toBe(0);
    await open({ mode: "child", scene: scene("old-bus") });
    expect(await texts("letter")).toEqual(["A", "B"]);
    await open({ mode: "child", scene: scene("goods-train") });
    expect(await words("text.asked")).toBe("? m");
  });
});
