// Grade 4's lesson of motion on the panel of moves, in the engines, as the platform's host plays it:
// the riddle's train past a post with a guess among its row; the key's train of 90 metres over a
// bridge of 180, all four steps on one scene — the flags, two of them hidden past the first step, and
// the run second by second to the ninth, the front past the bridge while its last carriages are
// still on it, an undo and a second past the last; the fork's options as the seconds they are, and
// the box's; and the pictures of the tasks of Сам, a tree, letters and a tunnel. The states
// themselves are the kind's in Node, `kinds/moves/train.test.ts`; every message the widget sends is
// held to the protocol.
import { describe, expect, test } from "vitest";
import type { Move } from "../kinds/moves/kind.ts";
import { engines, parts, widgetFrame } from "./harness.ts";
import { longest, scenarios, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("moves", `moves-train-${name}`);
const second = (n: number): Move => ({ second: n });
const nine = Array.from({ length: 9 }, () => "second");

describe.each(engines())("grade 4's train on moves in %s", (engine) => {
  const { tab, open, states, view, learnerMoves, undo, hint, drawn, tapOn, words } = scenarios(
    "moves",
    engine,
  );
  const last = async () => (await states()).at(-1)?.params as { state: unknown };
  const said = () => words("p.bar-said");
  const numbers = async () => (await widgetFrame(tab())).locator("text.num").allTextContents();
  const train = async () => (await parts(tab())).get("train") ?? { x: 0, width: 0 };
  const right = async (id: string) => {
    const { x, width } = (await parts(tab())).get(id) ?? { x: 0, width: 0 };
    return x + width;
  };

  test("goes from the guess through the key and the fork to the box", longest, async () => {
    const pick = (seconds: readonly number[]) =>
      seconds.map((n, option) => ({ option, move: second(n) }));
    const run = { scene: "key", moves: [], hidden: ["place-1", "place-2"] };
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
          run,
          { scene: "fork", moves: [], fork: pick([8, 12, 16]) },
          { scene: "fork", moves: [second(16)] },
          { scene: "box", moves: [], fork: pick([1, 4]) },
        ],
      },
    });

    // Загадка: a guess, then another; nothing to undo and no log.
    await tapOn("number-20", "number-4");
    expect((await last()).state).toEqual({ chosen: 4 });
    expect(await drawn("rect.option-chosen")).toBe(1);
    expect(await drawn(".bar:not([hidden])")).toBe(0);
    expect(await hint(["train-length"], 2, 1)).toMatchObject({ outcome: "done" });

    // Ключ: three flags, then the one picked alone, in its place.
    await view({ step: 1 });
    expect(await drawn("path.flag")).toBe(3);
    const flag = (await parts(tab())).get("place-3");
    await view({ step: 2 });
    expect(await drawn("path.flag")).toBe(1);
    expect((await parts(tab())).get("place-3")).toEqual(flag);
    expect(await hint(["second"], 3, 2)).toMatchObject({ outcome: "done" });
    await tapOn(...nine.slice(0, 6));
    // The front has left the bridge, and all the train is still on it.
    expect((await last()).state).toEqual({ second: 6 });
    expect(await right("train")).toBeCloseTo(await right("bridge"), 0);
    expect((await numbers()).slice(-2)).toEqual(["180", "90"]);
    await tapOn(...nine.slice(0, 3));
    expect((await last()).state).toEqual({ second: 9 });
    expect((await train()).x).toBeCloseTo(await right("bridge"), 0);
    // It has come to the flag, which stands clear of its nose.
    expect(flag?.x ?? 0).toBeGreaterThan(await right("train"));
    expect(await numbers()).toEqual(["210", "60", "240", "30", "270", "0"]);
    await tapOn("second");
    expect(await said()).toBe("The whole train is off the bridge.");
    expect((await last()).state).toEqual({ second: 9 });
    await undo();
    expect((await last()).state).toEqual({ second: 8 });

    // Развилка: each option from the bridge's start; then the last four seconds of the run.
    await learnerMoves(false);
    for (const [option, line] of [
      ["200", "100"],
      ["300", "100"],
      ["400", "0"],
    ].entries()) {
      await view({ step: 3, option });
      expect((await numbers()).slice(-2), String(option)).toEqual(line);
    }
    await view({ step: 4 });
    expect((await last()).state).toEqual({ second: 16 });

    // Шкатулка: the riddle's train, run by each option.
    await view({ step: 5, option: 0 });
    expect((await numbers()).slice(-2)).toEqual(["20", "60"]);
    await view({ step: 5, option: 1 });
    expect((await last()).state).toEqual({ second: 4 });
    expect((await numbers()).slice(-2)).toEqual(["80", "0"]);
  });

  test("shows the tasks of Сам as their words say", longest, async () => {
    const letters = async () => (await widgetFrame(tab())).locator("text.letter").allTextContents();
    const heads = async () => (await widgetFrame(tab())).locator("text.log-head").allTextContents();
    await open({ mode: "child", scene: scene("past-tree") });
    expect([await letters(), await drawn("path.tree-line")]).toEqual([["A"], 1]);
    await open({ mode: "child", scene: scene("park-bridge") });
    expect(await letters()).toEqual(["A", "B"]);
    await open({ mode: "child", scene: scene("new-tunnel") });
    expect(await words("text.asked")).toBe("? m");
    expect([(await heads()).at(-1), await drawn("rect.tunnel-in")]).toEqual(["not out yet", 1]);
    await open({ mode: "child", scene: scene("driver-forgot") });
    expect((await numbers()).at(-1)).toBe("?");
  });
});
