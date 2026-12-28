// Grade 5's lesson on what can be left on a board, on the panel of moves in the engines, as the
// platform's host plays it, in Russian and at a phone's width: the key's first move and the two
// threes by taps, each slip a step has words for made and taken back, the sum hidden while it is
// asked, then on to the last number; the fork's ways laid by its options; the box played to two;
// each hint of its data a call of highlight on its step's parts; and the tasks of Сам as tasks'
// scenes whose numbers the pen has, each under heads of its own. The states themselves are the
// kind's in Node, `kinds/moves/alternation-5.test.ts`; every message the widget sends is held to the
// protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import type { Move } from "../kinds/moves/kind.ts";
import { engines, parts, quiet, widgetFrame } from "./harness.ts";
import { longest, scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("moves", `alternation-5-${name}`);
const wipe = (a: number, b: number): Move => ({ wipe: [a, b] });
const [nine, threes] = [wipe(9, 6), wipe(3, 3)];
const tiles = (n: number) => Array.from({ length: n }, (_, i) => `tile-${i + 1}`);

describe.each(engines())("grade 5's lesson on what can be left on a board in %s", (engine) => {
  const { tab, open, states, view, learnerMoves, undo, hint, drawn, tapOn, words } = scenarios(
    "moves",
    engine,
  );
  const last = async () =>
    (await states()).at(-1)?.params as { version: number; state: unknown } | undefined;
  const texts = async (look: string) =>
    (await widgetFrame(tab())).locator(`text.${look}`).allTextContents();
  // The sums of the log: the last cell of each line, before the next line's two and what they become.
  const sums = async () => {
    const cells = await texts("num");
    return cells.filter((_, i) => cells[i + 1]?.includes("=") ?? true).map(Number);
  };
  // The panel of a phone, 298 CSS px wide.
  const narrowed = async () => {
    await frameWidth(tab(), "298px");
    await quiet(tab());
  };
  const hinted = async (ids: readonly string[], step: number) => {
    // The widget tells a state once one is made, and the first hints come before any.
    const version = (await last())?.version ?? 0;
    expect(await hint(ids, version, step), ids.join()).toEqual({ outcome: "done", version });
    expect(await drawn("rect.mark.highlight"), ids.join()).toBe(ids.length);
  };

  test("plays the stages by view, taps and the fork's options", longest, async () => {
    await open({
      language: "ru",
      mode: "child",
      segment: {
        scenes: {
          key: scene("key"),
          fork: scene("fork"),
          more: scene("fork-more"),
          box: scene("box"),
        },
        steps: [
          { scene: "key", moves: [], hidden: ["log.0.sum"] },
          { scene: "key", moves: [] },
          { scene: "key", moves: [nine] },
          { scene: "key", moves: [nine, threes] },
          {
            scene: "fork",
            moves: [],
            fork: [
              { option: 0, move: { lay: "tried" } },
              { option: 2, move: { lay: "zero" } },
            ],
          },
          {
            scene: "more",
            moves: [{ lay: "zero" }],
            fork: [{ option: 1, move: { lay: "two" } }],
          },
          { scene: "box", moves: [] },
          { scene: "box", moves: [wipe(2, 1), wipe(3, 1)] },
        ],
      },
    });
    await narrowed();

    // Ключ, step 1: the sum is asked, so the log does not tell it.
    await learnerMoves(false);
    expect(await texts("asked")).toEqual(["?"]);
    await hinted(["log.0.left"], 0);

    // Step 2: nine and five make four, taken back; then nine and six.
    await view({ step: 1 });
    await learnerMoves(true);
    expect(await texts("asked")).toEqual([]);
    await hinted(["tile-5", "tile-4"], 1);
    await tapOn("tile-5");
    expect(await words("p.bar-said")).toBe("Какое число стереть вместе с ним? Нажми на него.");
    await tapOn("tile-3");
    expect((await last())?.state).toEqual({ board: [2, 3, 4, 6] });
    await undo();
    await tapOn("tile-5", "tile-4");
    expect((await last())?.state).toEqual({ board: [2, 3, 3, 5] });

    // Step 3: a three wiped with five leaves a three; then the two threes, which bring nought.
    await view({ step: 2 });
    await hinted(["tile-2", "tile-4"], 2);
    await tapOn("tile-3", "tile-2");
    expect((await last())?.state).toEqual({ board: [2, 2, 3] });
    await undo();
    await tapOn("tile-2", "tile-4");
    expect((await last())?.state).toEqual({ board: [0, 2, 5] });
    expect(await sums()).toEqual([25, 13, 7]);

    // Steps 4 to 6 stand on both moves; the last is played to its end.
    await view({ step: 3 });
    await hinted(["log.0.sum", "log.1.sum", "log.2.sum"], 3);
    await tapOn("tile-1", "tile-3");
    expect((await last())?.state).toEqual({ board: [0, 3] });
    await tapOn("tile-3", "tile-4");
    expect((await last())?.state).toEqual({ board: [3] });
    expect((await sums()).at(-1)).toBe(3);

    // Развилка: a pick lays its way, and the board stands where it ends.
    await learnerMoves(false);
    for (const [option, end] of [
      [0, 4],
      [2, 0],
    ] as const) {
      await view({ step: 4, option });
      expect(await texts("option-face"), String(option)).toEqual([String(end)]);
    }
    await view({ step: 5 });
    await hinted(["way-zero"], 5);
    await view({ step: 5, option: 1 });
    expect(await texts("option-face")).toEqual(["2"]);

    // Шкатулка: two is left, and the reason is read off the sums.
    await view({ step: 6 });
    await learnerMoves(true);
    await hinted(tiles(3), 6);
    await tapOn("tile-2", "tile-1", "tile-3", "tile-1");
    expect((await last())?.state).toEqual({ board: [2] });
    await learnerMoves(false);
    await view({ step: 7 });
    expect(await sums()).toEqual([6, 4, 2]);
    await hinted(["log.0.sum", "log.1.sum", "log.2.sum"], 7);
  });

  test("lays the tasks of Сам whole, under heads of their own", slow, async () => {
    for (const [name, count, heads, sum] of [
      ["robot-cards", 5, ["взяли", "карточки"], 42],
      ["chalk", 5, ["стёрли", "на асфальте"], 25],
      ["machine", 6, ["взяли", "карточки"], 34],
      ["clouds", 5, ["встретились", "облака"], 62],
    ] as const) {
      await open({ language: "ru", mode: "child", scene: scene(name) });
      await narrowed();
      const at = await parts(tab());
      for (const id of tiles(count)) {
        const box = at.get(id);
        const least = Math.min(box?.width ?? 0, box?.height ?? 0);
        expect(least, `${name}: ${id}`).toBeGreaterThanOrEqual(24);
      }
      expect(at.has(`tile-${count + 1}`), name).toBe(false);
      expect((await texts("log-head")).slice(1, 3), name).toEqual([...heads]);
      expect(await sums(), name).toEqual([sum]);
    }
  });
});
