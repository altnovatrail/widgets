// The lessons of grade 6 on logic's pictures of their own, played by touch in the platform's host:
// the ties between tellers set and their groups coloured, either colour for either; the cases a
// sentence heard crosses out, one sentence after another; each lesson's fork tried; the solver's
// answer shown; and a lesson that goes from a match to a picture and back. Every scene stands still
// while its state changes.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { logic } from "../kinds/logic/index.ts";
import type { Move } from "../kinds/logic/kind.ts";
import { type Box, engines, parts, quiet, widgetFrame } from "./harness.ts";
import { scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const scene = (name: string) => vectorScene("logic", name);
const tie = (by: string, as: string): Move => ({ ties: { tie: { by, as } } });
const group = (who: string, as: string): Move => ({ ties: { group: { who, as } } });
const cross = (at: string): Move => ({ heard: { cross: at } });

describe.each(engines())("the lessons of grade 6 on logic's own pictures in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, shows, tapOn, undo, words } = scenarios(
    "logic",
    engine,
    "keys",
  );
  const last = (given: unknown, moves: readonly Move[]) =>
    statesOf(logic, sceneOf(logic, given), moves).at(-1);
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
  /** Holds every part that stood before to its place. */
  const still = async (before: ReadonlyMap<string, Box>) => {
    const after = await parts(tab());
    for (const [id, box] of before) expect(after.get(id), id).toEqual(box);
  };

  test(
    "sets the ties, colours the groups, and says which sentence an option breaks",
    slow,
    async () => {
      await lesson("true-and-false-6-key", "true-and-false-6-fork", [
        { ties: { suppose: { liars: ["ben", "dot"] } } },
        { ties: { suppose: { from: "ada" } } },
      ]);
      expect(await hint(["tie:ada", "teller:ben"], 0, 1)).toEqual({ outcome: "done", version: 0 });
      const before = await parts(tab());
      await tapOn("tie:ada", "tie:ben", "tie:ben", "teller:ada", "teller:ben", "teller:ben");
      const marked = [
        tie("ada", "different"),
        tie("ben", "alike"),
        group("ada", "first"),
        group("ben", "second"),
      ];
      expect(await sent()).toEqual(last(scene("true-and-false-6-key"), marked));
      expect(await drawn(".pic-group.second")).toBe(1);
      await tapOn("teller:ben");
      expect(await drawn(".pic-group.second")).toBe(0);
      await undo();
      expect(await sent()).toEqual(last(scene("true-and-false-6-key"), marked));
      await still(before);
      await view({ step: 1, option: 0 });
      expect(await lines()).toEqual([
        "Eli and Ada come out alike here,",
        "but the words make them different.",
      ]);
      expect(await drawn(".pic-is.lies")).toBe(2);
      await view({ step: 1, option: 1 });
      expect(await drawn(".pic-is")).toBe(0);
      expect(await drawn(".pic-arrow.breaks")).toBe(1);
    },
  );

  test(
    "crosses the cases of one sentence after another, and says what an option gets wrong",
    slow,
    async () => {
      await lesson("who-knows-what-6-key", "who-knows-what-6-fork", [
        { heard: { suppose: { left: ["1:6"] } } },
        { heard: { suppose: { left: ["1:5", "1:6", "1:7"] } } },
      ]);
      const before = await parts(tab());
      expect(await drawn(".pic-case.later")).toBe(6);
      await tapOn("next");
      expect(await words("p.bar-said")).toBe("First cross out what cannot be.");
      await tapOn("case:1:1", "case:1:6", "next");
      expect(await words("p.bar-said")).toBe("");
      expect(await drawn(".pic-case.later")).toBe(0);
      await tapOn("case:2:1", "case:2:6", "case:2:2", "case:2:5");
      expect(await sent()).toEqual(
        last(scene("who-knows-what-6-key"), [
          cross("1:1"),
          cross("1:6"),
          { heard: { next: true } },
          ...["2:1", "2:6", "2:2", "2:5"].map(cross),
        ]),
      );
      await still(before);
      await undo();
      expect(await drawn(".pic-cross")).toBe(5);
      await view({ step: 1, option: 0 });
      expect((await lines())[0]).toContain("1 + 4, 2 + 3");
      expect(await drawn(".pic-case.wrong")).toBe(2);
      await view({ step: 1, option: 1 });
      expect(await lines()).toEqual(["Just the cases that fit are left."]);
    },
  );

  test("shows the solver's answer in its green, the parts that answer framed", slow, async () => {
    await open({ scene: scene("who-knows-what-6-key"), mode: "grown_up" });
    const laid = await shows(
      0,
      1,
      [{ handle: "show_answer" }],
      [".pic-cross.shown", ".mark.answer"],
    );
    expect(laid).toEqual([6, 2]);
  });

  test("goes from a match to a picture and back, one drawing at a time", slow, async () => {
    const match = scene("logic-lesson-key");
    const caps = scene("who-knows-what-6-own-caps");
    await open({
      mode: "child",
      segment: {
        scenes: { match, caps },
        steps: [
          { scene: "match", moves: [] },
          { scene: "caps", moves: [], hidden: ["next"] },
          { scene: "caps", moves: [] },
          { scene: "match", moves: [] },
        ],
      },
    });
    const stood = [...(await parts(tab())).keys()];
    await view({ step: 1 });
    expect(await drawn("svg")).toBe(1);
    expect(await drawn(".pic-button")).toBe(0);
    await view({ step: 2 });
    expect(await drawn(".pic-button")).toBe(1);
    await tapOn("case:1:blue-blue");
    expect(await sent()).toEqual(last(caps, [cross("1:blue-blue")]));
    await view({ step: 3 });
    expect(await drawn(".pic-case")).toBe(0);
    expect([...(await parts(tab())).keys()]).toEqual(stood);
  });
});
