// Grade 6's lessons on the panel of moves, in the engines, as the platform's host plays them: the
// beads of three colours, a change by two taps, what is left of each gap written and two ways laid
// by a fork; the night river with a time for each rider, an undo and the tutor's crossing; the road
// of a usual day over today's, the meeting moved by the arrows and refused past the home; and the
// river with its stream, run by the button and seen from the water. The states themselves are the
// kind's in Node, `kinds/moves/`; every message the widget sends is held to the protocol.
import { describe, expect, test } from "vitest";
import { engines, parts, widgetFrame } from "./harness.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("moves", name);
const times = (n: number, id: string) => Array.from({ length: n }, () => id);

describe.each(engines())("grade 6 on moves in %s", (engine) => {
  const { tab, open, states, view, undo, moved, shows, tapOn, words, hint, drawn } = scenarios(
    "moves",
    engine,
  );
  const last = async () => (await states()).at(-1)?.params as { state: unknown };
  const texts = async (look: string) =>
    (await widgetFrame(tab())).locator(`text.${look}`).allTextContents();
  const said = () => words("p.bar-said");
  const middle = async (id: string) => {
    const { x, width } = (await parts(tab())).get(id) ?? { x: 0, width: 0 };
    return Math.round(x + width / 2);
  };

  test("changes beads by two taps, writes the rests and lays two ways", slow, async () => {
    await open({
      mode: "child",
      segment: {
        scenes: {
          key: scene("invariants-6-key"),
          rests: scene("invariants-6-key-rests"),
          fork: scene("invariants-6-fork-ways"),
        },
        steps: [
          { scene: "key", moves: [], hidden: ["gap-1", "gap-2", "gap-3"] },
          { scene: "rests", moves: [] },
          {
            scene: "fork",
            moves: [],
            fork: [
              { option: 0, move: { lay: "red" } },
              { option: 1, move: { lay: "blue" } },
            ],
          },
        ],
      },
    });
    expect((await texts("asked")).slice(0, 3)).toEqual(["?", "?", "?"]);
    await tapOn("color-red");
    expect(await said()).toBe("Which colour goes with it? Tap it.");
    await tapOn("color-yellow");
    expect((await last()).state).toEqual({ beads: { red: 1, yellow: 3, blue: 11 } });
    const tray = (await parts(tab())).get("color-blue");
    await tapOn("color-red", "color-blue");
    expect((await last()).state).toEqual({ beads: { red: 0, yellow: 5, blue: 10 } });
    await tapOn("color-red");
    expect(await said()).toBe("There are none of this colour left.");
    expect((await parts(tab())).get("color-blue")).toEqual(tray);
    await undo();
    expect((await last()).state).toEqual({ beads: { red: 1, yellow: 3, blue: 11 } });
    expect(await hint(["rest-2", "log.1.blue"], 3, 1)).toMatchObject({ outcome: "done" });

    await view({ step: 1 });
    await tapOn(...times(3, "rest-1"));
    expect((await texts("num:not(.asked)")).at(-1)).toBe("2");
    expect(await texts("asked")).toHaveLength(2);

    await view({ step: 2, option: 0 });
    expect((await texts("num")).slice(0, 3)).toEqual(["11", "0", "0"]);
    await view({ step: 2, option: 1 });
    expect((await texts("log-n")).slice(0, 2)).toEqual(["0", "0"]);
  });

  test("counts the minutes of a river and shows the quickest plan", slow, async () => {
    await open({ language: "ru", mode: "grown_up", scene: scene("pouring-6-key") });
    expect(await texts("tag")).toEqual(["2 мин", "4 мин", "9 мин", "12 мин"]);
    await tapOn("rider-mia-1", "rider-dog-1", "cross");
    await tapOn("rider-mia-1", "cross");
    expect((await texts("num")).slice(-2)).toEqual(["2", "14"]);
    await undo();
    expect((await texts("num")).slice(-2)).toEqual(["12", "12"]);
    const calls = [{ handle: "show_answer", arguments: {} }];
    await undo();
    await shows(4, 1, calls, ["rect.row-answer"]);
    expect((await texts("answer")).at(-1)).toBe("26");
    await moved(4, 2, "cross", { riders: { mia: 1 } });
  });

  test("moves the meeting along today's road", slow, async () => {
    await open({ mode: "child", scene: scene("motion-6-key") });
    const [car, usual] = [await middle("car"), (await parts(tab())).get("usual")];
    await tapOn("nearer");
    expect(await said()).toBe("The car turns here on a usual day.");
    await tapOn(...times(6, "farther"));
    expect((await last()).state).toEqual({ meet: 6 });
    expect(await middle("car")).toBeLessThan(car);
    expect((await parts(tab())).get("usual")).toEqual(usual);
    expect((await texts("caption")).slice(-3)).toEqual(["13:54", "home 12 min sooner", "6 min"]);
    await undo();
    expect((await last()).state).toEqual({ meet: 5 });
  });

  test("turns back in the stream and looks from the water", slow, async () => {
    await open({ mode: "child", scene: scene("chases-6-key") });
    const [bridge, hat] = [await middle("bridge"), await middle("floats")];
    await tapOn(...times(3, "minute"));
    expect((await last()).state).toEqual({ minute: 15, view: "bank" });
    expect(await middle("bridge")).toBe(bridge);
    expect(await middle("floats")).toBeGreaterThan(hat);
    await tapOn("view");
    expect(await texts("view-on")).toEqual(["From the water"]);
    expect(await middle("floats")).toBe(hat);
    expect(await middle("bridge")).toBeLessThan(bridge);
    await tapOn(...times(3, "minute"));
    expect(await middle("boat-boat")).toBe(hat);
    expect((await texts("caption")).slice(-3)).toEqual(["out 15", "back 15", "in all 30 min"]);
    await tapOn("minute");
    expect(await said()).toBe("They are together again.");
  });

  test("draws no button where the host takes the touches", slow, async () => {
    for (const name of ["motion-6-key", "chases-6-key", "pouring-6-key"]) {
      await open({ learner_moves: false, mode: "child", scene: scene(name) });
      expect(await drawn("rect.button"), name).toBe(0);
    }
  });
});
