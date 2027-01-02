// The lessons of grade 6 on line's pictures of their own, played by touch in the platform's host: a
// row through zero whose pairs go out, steps sorted onto two lines and turned, a strip cut in a
// stack, and cards joined by a rule and laid in a row; each lesson's fork tried; and a lesson that
// goes from a line with its places to a picture and back. Every scene stands still while its state
// changes.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { line } from "../kinds/line/index.ts";
import type { Move } from "../kinds/line/kind.ts";
import { type Box, engines, parts, quiet, widgetFrame } from "./harness.ts";
import { scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("line", name);

const counted = (places: number, count: string): Move => ({ zero: { suppose: { places, count } } });
const cut: Move = { stack: { cut: "halves" } };
const ends = (...suppose: number[]): Move => ({ beside: { suppose } });

describe.each(engines())("the lessons of grade 6 on line's own pictures in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, shows, tapOn, undo, words } = scenarios(
    "line",
    engine,
  );
  const done = (version: number) => ({ outcome: "done", version });
  const last = (given: unknown, moves: readonly Move[]) =>
    statesOf(line, sceneOf(line, given), moves).at(-1);
  const lines = async () => {
    await quiet(tab());
    return (await widgetFrame(tab())).locator(".alone-line").allTextContents();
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
  /** Holds every part that stood before to its place. */
  const still = async (before: ReadonlyMap<string, Box>) => {
    const after = await parts(tab());
    for (const [id, box] of before) expect(after.get(id) ?? box, id).toEqual(box);
  };

  test(
    "takes the pairs out of a row through zero, and counts what an option counts",
    slow,
    async () => {
      await lesson("below-zero-6-key", "below-zero-6-fork", [
        counted(8, "tail"),
        counted(8, "no-zero"),
        counted(8, "all"),
      ]);
      expect(await hint(["minus-3", "3"], 0, 1)).toEqual(done(0));
      const before = await parts(tab());
      await tapOn("3", "minus-2", "1");
      expect(await drawn(".alone-card.out")).toBe(6);
      await tapOn("0");
      expect(await words("p.bar-said")).toBe("No number below zero makes 0 with this one.");
      await tapOn("more", "more", "more");
      expect(await lines()).toEqual(["Sum: 15"]);
      await still(before);
      expect(await sent()).toEqual(
        last(scene("below-zero-6-key"), [
          ...[3, 2, 1].map((pair): Move => ({ zero: { pair } })),
          ...[1, 2, 3].map((): Move => ({ zero: { end: "more" } })),
        ]),
      );
      const said: string[][] = [];
      for (const option of [0, 1, 2]) {
        await view({ step: 1, option });
        said.push(await lines());
      }
      expect(said).toEqual([
        ["Numbers counted: 3"],
        ["Numbers counted: 7"],
        ["Numbers counted: 8"],
      ]);
    },
  );

  test("turns steps round on the squares, and tries the ends of the fork", slow, async () => {
    await lesson("coordinates-6-key-across", "coordinates-6-fork", [
      { axes: { suppose: [4, 3] } },
      { axes: { suppose: [3, 4] } },
    ]);
    const before = await parts(tab());
    await tapOn("step-3", "step-5");
    await still(before);
    expect(await drawn(".alone-card.below")).toBe(2);
    await tapOn("step-2");
    expect(await words("p.bar-said")).toBe("The task tells which way this step goes.");
    expect(await sent()).toEqual(
      last(scene("coordinates-6-key-across"), [{ axes: { turn: 3 } }, { axes: { turn: 5 } }]),
    );
    await view({ step: 1, option: 1 });
    expect(await drawn(".alone-supposed")).toBe(1);
    expect(await sent()).toEqual(
      last(scene("coordinates-6-fork"), [{ axes: { suppose: [3, 4] } }]),
    );
  });

  test(
    "cuts a strip in a stack, takes a cut back by the undo, and tries the fork",
    slow,
    async () => {
      await lesson("weighings-6-key", "weighings-6-fork", [
        { stack: { suppose: { cuts: 4, each: "half" } } },
        { stack: { suppose: { cuts: 24, each: "one" } } },
      ]);
      const before = await parts(tab());
      await tapOn("cut", "cut", "cut", "cut");
      expect(await lines()).toEqual(["Cuts: 4 · Pieces: 12", "At most: 2 → 4 → 8 → 16"]);
      expect(await drawn(".alone-piece")).toBe(12);
      await tapOn("cut");
      expect(await words("p.bar-said")).toBe("Nothing is left to part.");
      await undo();
      expect(await lines()).toEqual(["Cuts: 3 · Pieces: 8", "At most: 2 → 4 → 8"]);
      expect(await sent()).toEqual(last(scene("weighings-6-key"), [cut, cut, cut]));
      await still(before);
      await view({ step: 1, option: 0 });
      expect(await lines()).toEqual(["Questions: 4 · Numbers left: 2"]);
      await view({ step: 1, option: 1 });
      expect(await lines()).toEqual(["Questions: 24 · Numbers left: 1"]);
    },
  );

  test(
    "joins cards by two taps or by a button, and rings the ends an option supposes",
    slow,
    async () => {
      await lesson("paths-6-key", "paths-6-fork", [ends(2, 12), ends(9, 8)]);
      const before = await parts(tab());
      await tapOn("all");
      expect(await words("p.bar-said")).toBe("Tap a card first.");
      await tapOn("card-1");
      expect(await drawn(".alone-card.picked")).toBe(1);
      await tapOn("all");
      expect(await drawn(".alone-card.picked")).toBe(0);
      expect(await drawn(".alone-join")).toBe(3);
      await tapOn("card-3", "card-8");
      expect(await words("p.bar-said")).toBe("These two cannot stand beside each other.");
      // The card chosen lets go at a tap of its own.
      await tapOn("card-3");
      expect(await drawn(".alone-card.picked")).toBe(0);
      await tapOn("card-6", "card-3");
      expect(await sent()).toEqual(
        last(scene("paths-6-key"), [{ beside: { all: 1 } }, { beside: { link: [6, 3] } }]),
      );
      await still(before);
      await view({ step: 1, option: 0 });
      expect(await drawn(".alone-card.end")).toBe(2);
      expect(await drawn(".alone-card.stuck")).toBe(2);
      await view({ step: 1, option: 1 });
      expect(await drawn(".alone-card.stuck")).toBe(0);
    },
  );

  test("numbers the tutor's best path on the cards, in the order they are laid", slow, async () => {
    await open({ scene: scene("line-beside-row"), mode: "grown_up" });
    const laid = await shows(0, 1, [{ handle: "show_best_path" }], [".mark.path", ".step-pill"]);
    expect(laid).toEqual([4, 4]);
    const frame = await widgetFrame(tab());
    expect((await frame.locator(".step-number").allTextContents()).sort()).toEqual([
      ...["1", "2", "3", "4"],
    ]);
  });

  test(
    "goes from a line with its places to a picture and back, one drawing at a time",
    slow,
    async () => {
      const posts = scene("line-lesson-posts-key");
      const row = scene("paths-6-key-middle");
      await open({
        mode: "child",
        segment: {
          scenes: { posts, row },
          steps: [
            { scene: "posts", moves: [] },
            { scene: "row", moves: [] },
            { scene: "posts", moves: [] },
          ],
        },
      });
      expect(await drawn(".alone-card")).toBe(0);
      const stood = [...(await parts(tab())).keys()];
      await view({ step: 1 });
      expect(await drawn("svg")).toBe(1);
      expect(await drawn(".alone-slot")).toBe(7);
      await tapOn("card-8", "card-1");
      expect(await sent()).toEqual(last(row, [{ beside: { lay: 8 } }, { beside: { lay: 1 } }]));
      await view({ step: 2 });
      expect(await drawn("svg")).toBe(1);
      expect(await drawn(".alone-card")).toBe(0);
      expect([...(await parts(tab())).keys()]).toEqual(stood);
      await tapOn("6");
      expect(await sent()).toEqual(last(posts, [{ post: { at: 6 } }]));
      // One undo takes one move back: the drawing taken away hears no key any more.
      await tapOn("7");
      await (await widgetFrame(tab()))
        .locator("body")
        .dispatchEvent("keydown", { key: "z", code: "KeyZ", ctrlKey: true });
      await quiet(tab());
      expect(await sent()).toEqual(last(posts, [{ post: { at: 6 } }]));
    },
  );
});
