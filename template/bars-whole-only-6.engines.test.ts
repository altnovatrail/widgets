// The lesson of whole things alone, grade 6, on the panel of bars over the least there can be, in the
// engines, as the platform's host plays it at a phone's width: the riddle's guess by a tap; each
// strip made longer until it is more than so many times the one before, and the rest of all given to
// the only strip that takes it, with no button moved; a strip too short refused in words; the fork's
// strips laid whole; and the tasks of Сам, which take no tap. Every state is held to what the kind's
// rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import type { LeastState } from "../kinds/bars/least.ts";
import { engines } from "./harness.ts";
import { phone } from "./lessons.engines.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("bars", `whole-only-6-${name}`);
const given = {
  riddle: lesson("riddle"),
  crows: lesson("key-crows"),
  least: lesson("key-least"),
  key: lesson("key"),
  fork: lesson("fork"),
};
const steppers = [1, 2, 3].flatMap((n) => [`shorter-${n}`, `longer-${n}`]);
const tries = [
  [5, 21],
  [4, 25],
  [5, 24],
];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "crows", moves: [] },
    { scene: "least", moves: [] },
    { scene: "key", moves: [{ lay: [3, 7, 15] }] },
    {
      scene: "fork",
      moves: [],
      fork: tries.map((lay, option) => ({ option, move: { lay } })),
    },
  ],
};

describe.each(engines())("the lesson of whole things alone, grade 6, in %s", (engine) => {
  const host = scenarios("bars", engine, "keys");
  const { open, states, view, drawn, tapOn } = host;
  const { last, hinted, narrowed, opened, places, fingers } = phone<LeastState>(host, segment);

  test("chooses the riddle's guess and the key's first number by a tap", slow, async () => {
    await opened();
    await hinted("row-1", "row-2", "sum");
    await tapOn("option-6");
    expect(await last()).toEqual({ chosen: "6" });
    await view({ step: 1 });
    await tapOn("option-7");
    expect(await last()).toEqual({ chosen: "7" });
  });

  test("lays the fewest by the buttons, then the rest in the last strip", slow, async () => {
    await opened();
    await view({ step: 2 });
    const stood = await places(steppers);
    expect(stood).not.toContain(undefined);
    await fingers(steppers);
    expect(await drawn("rect.strip-gone")).toBe(2);
    await tapOn("longer-2");
    expect(await last()).toEqual({ lengths: [3, 7, 12] });
    for (const n of [13, 14, 15]) {
      await tapOn("longer-3");
      expect(await last()).toEqual({ lengths: [3, 7, n] });
    }
    expect(await drawn("rect.strip-gone")).toBe(0);
    expect(await places(steppers)).toEqual(stood);
    await hinted("sum", "left");
    await view({ step: 3 });
    expect(await places(steppers)).toEqual(stood);
    await tapOn("longer-3");
    expect(await last()).toEqual({ lengths: [3, 7, 16] });
    await tapOn("shorter-1");
    const { length } = await states();
    await tapOn("shorter-1");
    expect((await states()).length).toBe(length);
  });

  test("lays each pair of the fork, one of them short of its least", slow, async () => {
    await opened();
    await view({ step: 4 });
    for (const [option, gone] of [0, 1, 0].entries()) {
      await view({ step: 4, option });
      expect(await last()).toEqual({ lengths: tries[option] });
      expect(await drawn("rect.strip-gone")).toBe(gone);
    }
  });

  test.each(["own-three", "own-beads", "own-stamps"])(
    "lays the task of Сам %s, which takes no tap",
    slow,
    async (name) => {
      await open({ scene: lesson(name), mode: "child" });
      await narrowed();
      const ids = ["row-1", "row-2", "sum", "asked"];
      expect(await places(ids)).not.toContain(undefined);
      await tapOn(...ids);
      expect(await states()).toEqual([]);
    },
  );
});
