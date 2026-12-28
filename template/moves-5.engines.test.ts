// Grade 5's scenes on the panel of moves, in the engines, as the platform's host plays them: the
// board of the key, two numbers wiped by a tap each, one of two alike staying where it is, an undo
// and the tutor's move, the fork's two ways as options, and the last number shown; the road by the
// clock, the car two hours after the lorry, with the gap drawn and said; and two trains that pass
// each other. The states themselves are the kind's in Node, `kinds/moves/`; every message the widget
// sends is held to the protocol.
import { describe, expect, test } from "vitest";
import { engines, parts, widgetFrame } from "./harness.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("moves", `moves-${name}`);

describe.each(engines())("grade 5 on moves in %s", (engine) => {
  const { tab, open, states, view, undo, moved, shows, drawn, tapOn, words, hint } = scenarios(
    "moves",
    engine,
  );
  const last = async () => (await states()).at(-1)?.params as { state: unknown };
  const texts = async (look: string) =>
    (await widgetFrame(tab())).locator(`text.${look}`).allTextContents();
  const said = () => words("p.bar-said");

  test("wipes the numbers of a board by two taps", slow, async () => {
    const lay = (way: string) => ({ lay: way });
    await open({
      mode: "child",
      segment: {
        scenes: { key: scene("board-key"), fork: scene("board-fork") },
        steps: [
          { scene: "key", moves: [] },
          {
            scene: "fork",
            moves: [],
            fork: [
              { option: 0, move: lay("one") },
              { option: 1, move: lay("other") },
            ],
          },
        ],
      },
    });
    await tapOn("tile-5");
    expect(await said()).toBe("Which number to wipe with it? Tap it.");
    expect(await drawn("rect.option-chosen")).toBe(1);
    await tapOn("tile-4");
    expect((await last()).state).toEqual({ board: [2, 3, 3, 5] });
    expect(await texts("option-face")).toEqual(["2", "3", "5", "3"]);
    // The three made just now, and not the one that stood there from the first.
    await tapOn("tile-4", "tile-3");
    expect(await texts("option-face")).toEqual(["2", "3", "2"]);
    const at = (await parts(tab())).get("tile-2");
    await undo();
    expect((await last()).state).toEqual({ board: [2, 3, 3, 5] });
    expect((await parts(tab())).get("tile-2")).toEqual(at);
    expect(await hint(["log.1.sum"], 3, 1)).toMatchObject({ outcome: "done" });

    await view({ step: 1, option: 0 });
    expect((await texts("num")).at(-1)).toBe("28");
    expect(await texts("option-face")).toEqual(["0"]);
    await view({ step: 1, option: 1 });
    expect(await texts("option-face")).toEqual(["2"]);
  });

  test("shows the moves to a last number, and plays the tutor's", slow, async () => {
    await open({ mode: "grown_up", scene: scene("board-key") });
    const calls = [{ handle: "show_answer", arguments: {} }];
    expect(await shows(0, 1, calls, ["rect.row-answer", "rect.mark.answer"])).toEqual([4, 1]);
    await moved(0, 2, "wipe", { numbers: [6, 9] });
    expect((await last()).state).toEqual({ board: [2, 3, 3, 5] });
  });

  test("tells a road by the clock and what each hour does to the gap", slow, async () => {
    await open({ mode: "child", scene: scene("motion-clock") });
    await tapOn("minute", "minute", "minute");
    expect(await texts("log-n")).toEqual(["6:00", "7:00", "8:00", "9:00"]);
    expect(await words("text.change")).toBe("30 km less in an hour");
    expect(await drawn("rect.gap-bar")).toBe(3);
    await tapOn("minute", "minute", "minute");
    expect((await last()).state).toEqual({ minute: 6 });
    await tapOn("minute");
    expect((await last()).state).toEqual({ minute: 6 });
  });

  test("runs two trains till they have passed each other", slow, async () => {
    await open({ mode: "child", scene: scene("train-passes-train") });
    await tapOn(...Array.from({ length: 6 }, () => "second"));
    const at = await parts(tab());
    const [first, other] = [at.get("train"), at.get("other")];
    expect(first?.x).toBeCloseTo((other?.x ?? 0) + (other?.width ?? 0), 0);
    expect((await texts("num")).slice(-3)).toEqual(["120", "180", "300"]);
    await tapOn("second");
    expect(await said()).toBe("The trains have passed each other.");
  });
});
