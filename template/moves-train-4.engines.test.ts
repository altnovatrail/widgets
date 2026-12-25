// Grade 4's lesson of a train with its own length on the panel of moves, in the engines, as the
// platform's host plays it: the key's train of 90 metres over a bridge of 180, run second by second
// to the ninth, the front past the bridge while its last carriages are still on it, an undo and a
// second past the last; a step that hides a length and a place; the fork's two answers as the
// seconds they are; and the riddle's train past a post. The states themselves are the kind's in
// Node, `kinds/moves/train.test.ts`; every message the widget sends is held to the protocol.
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

  test("runs a train of 90 metres off a bridge of 180 in nine seconds", longest, async () => {
    await open({
      mode: "child",
      segment: {
        scenes: { places: scene("places"), key: scene("key"), fork: scene("fork") },
        steps: [
          { scene: "places", moves: [], hidden: ["place-3"] },
          { scene: "key", moves: [], hidden: ["bridge-length"] },
          { scene: "key", moves: [] },
          {
            scene: "fork",
            moves: [],
            fork: [
              { option: 0, move: second(15) },
              { option: 1, move: second(20) },
            ],
          },
        ],
      },
    });
    expect(await drawn("circle.flag")).toBe(2);
    await view({ step: 1 });
    expect(await words("text.asked")).toBe("? m");

    await view({ step: 2 });
    expect(await hint(["second"], 1, 1)).toMatchObject({ outcome: "done" });
    await tapOn(...nine.slice(0, 6));
    // The front has left the bridge, and all the train is still on it.
    expect((await last()).state).toEqual({ second: 6 });
    expect(await right("train")).toBeCloseTo(await right("bridge"), 0);
    expect((await numbers()).slice(-2)).toEqual(["180", "90"]);
    await tapOn(...nine.slice(0, 3));
    expect((await last()).state).toEqual({ second: 9 });
    expect((await train()).x).toBeCloseTo(await right("bridge"), 0);
    expect((await numbers()).slice(-2)).toEqual(["270", "0"]);
    await tapOn("second");
    expect(await said()).toBe("The whole train is off the bridge.");
    expect((await last()).state).toEqual({ second: 9 });
    await undo();
    expect((await last()).state).toEqual({ second: 8 });

    await learnerMoves(false);
    await view({ step: 3, option: 0 });
    expect((await numbers()).slice(-2)).toEqual(["300", "100"]);
    await view({ step: 3, option: 1 });
    expect((await numbers()).slice(-2)).toEqual(["400", "0"]);
    expect((await last()).state).toEqual({ second: 20 });
  });

  test("runs a train of 80 metres past a post in four", longest, async () => {
    await open({ mode: "child", scene: scene("riddle") });
    await tapOn(...nine.slice(0, 5));
    expect((await last()).state).toEqual({ second: 4 });
    expect(await said()).toBe("The whole train is past the post.");
    expect((await numbers()).slice(-2)).toEqual(["80", "0"]);
  });
});
