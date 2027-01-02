// The lessons of grade 6 on sums' pictures of their own, played by touch in the platform's host:
// digits by what one of each is worth, a frame slid along a row and its numbers carried a frame on,
// and the sums of hidden numbers counted together; each lesson's fork tried; and a lesson that goes
// from a wall to a picture and back. Every scene stands still while its state changes.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { sums } from "../kinds/sums/index.ts";
import type { Move } from "../kinds/sums/kind.ts";
import { type Box, engines, parts, quiet, widgetFrame } from "./harness.ts";
import { scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("sums", name);
const lay = (letter: string, digit: number): Move => ({ weights: { lay: { letter, digit } } });
const count = (sum: number): Move => ({ tally: { count: sum } });
const on: Move = { window: { slide: "on" } };

describe.each(engines())("the lessons of grade 6 on sums' own pictures in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, shows, tapOn, undo, words } = scenarios(
    "sums",
    engine,
    "keys",
  );
  const last = (given: unknown, moves: readonly Move[]) =>
    statesOf(sums, sceneOf(sums, given), moves).at(-1);
  const lines = async () => {
    await quiet(tab());
    return (await widgetFrame(tab())).locator(".pic-line").allTextContents();
  };
  const sent = async () =>
    (await states()).map((m) => (m.params as { state: unknown }).state).at(-1);
  /** Opens a step of a scene and a fork of another beside it, at a phone's narrowest panel. */
  const lesson = async (key: string, fork: string, options: readonly Move[]) => {
    await open({
      mode: "child",
      segment: {
        scenes: { key: scene(key), fork: scene(fork) },
        steps: [
          { scene: "key", moves: [] },
          { scene: "fork", moves: [], fork: options.map((move, option) => ({ option, move })) },
        ],
      },
    });
    await frameWidth(tab(), "288px");
    await quiet(tab());
  };
  /** Holds every part that stood before, but those that go by their nature, to its place. */
  const still = async (before: ReadonlyMap<string, Box>, ...moving: readonly string[]) => {
    const after = await parts(tab());
    for (const [id, box] of before) {
      if (!moving.includes(id)) expect(after.get(id) ?? box, id).toEqual(box);
    }
  };

  test(
    "lays digits by what one of each is worth, and adds up what an option supposes",
    slow,
    async () => {
      await lesson("digits-6-key", "digits-6-fork", [
        { weights: { suppose: 169 } },
        { weights: { suppose: 142 } },
      ]);
      expect(await hint(["digit-A", "box-6"], 0, 1)).toEqual({ outcome: "done", version: 0 });
      const before = await parts(tab());
      await tapOn("box-6");
      expect(await words("p.bar-said")).toBe("Tap a place first, then a card.");
      await tapOn("digit-A", "box-0");
      expect(await words("p.bar-said")).toBe("A number does not begin with 0.");
      await tapOn("box-6", "digit-B", "box-7", "digit-C", "box-3");
      expect((await lines()).some((line) => line.includes("746"))).toBe(true);
      await undo();
      await tapOn("digit-C", "box-2");
      await still(before);
      expect(await sent()).toEqual(
        last(scene("digits-6-key"), [lay("A", 6), lay("B", 7), lay("C", 2)]),
      );
      await view({ step: 1, option: 0 });
      expect((await lines()).some((line) => line.includes("247"))).toBe(true);
      await view({ step: 1, option: 1 });
      expect((await lines()).some((line) => line.includes("186"))).toBe(true);
    },
  );

  test(
    "slides the frame, carries a number a frame on, and lays an option's number in the row",
    slow,
    async () => {
      await lesson("number-puzzles-6-key", "number-puzzles-6-fork", [
        { window: { suppose: { cell: 10, number: 3 } } },
        { window: { suppose: { cell: 10, number: 8 } } },
      ]);
      const before = await parts(tab());
      const marked = async () =>
        (await widgetFrame(tab()))
          .locator(".pic-swapped")
          .evaluateAll((bars) => bars.map((bar) => bar.getAttribute("x")));
      await tapOn("on", "on");
      // Cells 2 and 5 change places in the frame as it goes on, and the same two as it comes back.
      const swapped = await marked();
      expect(swapped).toHaveLength(2);
      await tapOn("back");
      await quiet(tab());
      expect(await marked()).toEqual(swapped);
      await tapOn("on");
      await tapOn("cell-2", "cell-5");
      expect(await sent()).toEqual(
        last(scene("number-puzzles-6-key"), [on, on, { window: { carry: { from: 2, to: 5 } } }]),
      );
      await tapOn("cell-2", "cell-7");
      expect(await words("p.bar-said")).toBe("The frame does not swap these two cells.");
      await tapOn("cell-2");
      await still(before, "frame");
      await undo();
      expect(await sent()).toEqual(last(scene("number-puzzles-6-key"), [on, on]));
      await view({ step: 1, option: 0 });
      const wrong = await sent();
      expect(wrong).toEqual(
        last(scene("number-puzzles-6-fork"), [{ window: { suppose: { cell: 10, number: 3 } } }]),
      );
      await view({ step: 1, option: 1 });
      expect(await sent()).not.toEqual(wrong);
    },
  );

  test(
    "counts sums together, a mark under each number a sum adds, and shares them by an option",
    slow,
    async () => {
      await lesson("impossible-6-key", "impossible-6-fork", [
        { tally: { suppose: { share: 2 } } },
        { tally: { suppose: { share: 3 } } },
      ]);
      const before = await parts(tab());
      await tapOn("sum-1", "sum-2", "sum-3");
      expect(await drawn(".pic-tick")).toBe(4);
      expect((await lines()).some((line) => line.includes("28"))).toBe(true);
      await tapOn("sum-3");
      expect(await drawn(".pic-tick")).toBe(3);
      await tapOn("sum-3", "sum-4", "sum-5", "never");
      expect(await drawn(".pic-button-words.chosen")).toBe(1);
      await still(before);
      expect(await sent()).toEqual(
        last(scene("impossible-6-key"), [
          ...[1, 2, 3, 4, 5].map(count),
          { tally: { say: "never" } },
        ]),
      );
      await view({ step: 1, option: 0 });
      expect((await lines()).some((line) => line.includes("94"))).toBe(true);
      const shared = await lines();
      await view({ step: 1, option: 1 });
      expect(await lines()).not.toEqual(shared);
    },
  );

  test("shows the solver's numbers in the order it finds them", slow, async () => {
    await open({ scene: scene("digits-6-key"), mode: "grown_up" });
    const laid = await shows(
      0,
      1,
      [{ handle: "show_steps" }],
      [".pic-number.shown", "rect.shown-badge"],
    );
    expect(laid).toEqual([9, 3]);
  });

  test(
    "goes from a wall to a picture and back, one drawing at a time, a tray hidden at the first step",
    slow,
    async () => {
      const wall = scene("sums-key");
      const tray = scene("sums-tally-tray-refusals");
      await open({
        mode: "child",
        segment: {
          scenes: { wall, tray },
          steps: [
            { scene: "wall", moves: [] },
            { scene: "tray", moves: [], hidden: ["box"] },
            { scene: "tray", moves: [] },
            { scene: "wall", moves: [] },
          ],
        },
      });
      const stood = [...(await parts(tab())).keys()];
      await view({ step: 1 });
      expect(await drawn("svg")).toBe(1);
      expect(await drawn(".pic-card")).toBe(0);
      await view({ step: 2 });
      expect(await drawn(".pic-card")).toBe(3);
      await tapOn("card-1", "box-3");
      expect(await sent()).toEqual(last(tray, [{ tally: { lay: { at: 1, number: 3 } } }]));
      await view({ step: 3 });
      expect(await drawn("svg")).toBe(1);
      expect(await drawn(".pic-card")).toBe(0);
      expect([...(await parts(tab())).keys()]).toEqual(stood);
    },
  );
});
