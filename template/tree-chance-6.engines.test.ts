// The lesson of chance, grade 6, on the panel of a table of throws, in the engines, as the
// platform's host plays it at a phone's width: the lucky cells marked by taps, one marked wrong and
// let go; the throws played as dots; the cells of a share; the fork's balls, each way to count them
// supposed; and the cells between two sums marked whole. Every state is held to what the kind's
// rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { tree } from "../kinds/tree/index.ts";
import type { Move, State } from "../kinds/tree/kind.ts";
import { engines } from "./harness.ts";
import { phone, solved } from "./lessons.engines.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("tree", `chance-6-${name}`);
const given = {
  riddle: lesson("riddle"),
  cases: lesson("key-cases"),
  key: lesson("key"),
  share: lesson("key-share"),
  played: lesson("key-throws"),
  fork: lesson("fork"),
};
const right = ["cell-4-6", "cell-5-5", "cell-5-6", "cell-6-4", "cell-6-5", "cell-6-6"];
const counts = ["cases", "either", "others"] as const;

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "cases", moves: [] },
    { scene: "key", moves: [] },
    { scene: "share", moves: [{ sum: 10 }, { sum: 11 }, { sum: 12 }] },
    { scene: "played", moves: right.map((cell) => ({ lucky: cell })) },
    {
      scene: "fork",
      moves: [],
      fork: counts.map((suppose, option) => ({ option, move: { suppose } })),
    },
  ],
};

describe.each(engines())("the lesson of chance, grade 6, in %s", (engine) => {
  const host = scenarios("tree", engine, "keys");
  const { view, drawn, words, tapOn } = host;
  const { last, hinted, opened, places, fingers } = phone<State>(host, segment);

  test("marks the lucky cells, and lets a wrong one go", slow, async () => {
    await opened();
    await fingers(["cell-1-1", "cell-2-1"]);
    await view({ step: 1 });
    expect(await drawn(".case-card")).toBe(36);
    await view({ step: 2 });
    await fingers(right);
    const stood = await places(right);
    await tapOn(...right, "cell-1-1");
    expect(await words(".claim")).toBe("7 of 36");
    await tapOn("cell-1-1");
    expect(await last()).toMatchObject({ lucky: right });
    expect(await drawn(".case-card.lucky")).toBe(6);
    expect(await places(right)).toEqual(stood);
    await hinted("cell-4-6");
  });

  test("lays the share by the sums, and the throws played", slow, async () => {
    await opened();
    await view({ step: 3 });
    expect(await words(".claim")).toBe("6 of 36 = 1/6");
    await view({ step: 4 });
    expect(await drawn(".case-dot")).toBe(12);
    expect(await drawn(".case-card.lucky")).toBe(6);
  });

  test("supposes each count of the fork's balls", slow, async () => {
    await opened();
    await view({ step: 5 });
    for (const [option, suppose] of counts.entries()) {
      await view({ step: 5, option });
      expect(await last()).toMatchObject({ supposed: suppose });
    }
    expect(await drawn(".case-out")).toBe(10);
  });

  test("marks every cell between two sums", slow, async () => {
    const cells = ["1-2", "1-3", "1-4", "2-1", "2-2", "2-3", "3-1", "3-2", "4-1"].map(
      (at) => `cell-${at}`,
    );
    const scene = vectorScene("tree", "tree-throws-seven");
    const moves = cells.map((cell): Move => ({ lucky: cell }));
    await solved(tree, host, scene, cells, moves, true, "seven");
  });
});
