// The lesson of counting in groups, grade 6, on the panel of partners, in the engines, as the
// platform's host plays it at a phone's width: a card tapped, which joins its partner and lets it go
// by either; every pair and every four joined by the button; the fork's counts of the throws, each
// supposed over them; the throws of two alike that join nothing, said why in words; and the cards of
// a small table joined whole. Every state is held to what the kind's rules give in Node, and every
// message to the protocol.
import { describe, expect, test } from "vitest";
import { tree } from "../kinds/tree/index.ts";
import type { State } from "../kinds/tree/kind.ts";
import { engines } from "./harness.ts";
import { phone, solved } from "./lessons.engines.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("tree", `count-in-groups-6-${name}`);
const given = {
  riddle: lesson("riddle"),
  key: lesson("key"),
  half: lesson("key-half"),
  fours: lesson("key-fours"),
  fork: lesson("fork"),
};
const counts = ["pairs", "half", "every"] as const;

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "key", moves: [] },
    { scene: "half", moves: [] },
    { scene: "fours", moves: [] },
    {
      scene: "fork",
      moves: [],
      fork: counts.map((suppose, option) => ({ option, move: { suppose } })),
    },
  ],
};

describe.each(engines())("the lesson of counting in groups, grade 6, in %s", (engine) => {
  const host = scenarios("tree", engine, "keys");
  const { states, view, drawn, words, tapOn } = host;
  const { last, hinted, opened, places, fingers } = phone<State>(host, segment);

  test("joins a card with its partner, and lets it go by either", slow, async () => {
    await opened();
    await fingers(["ann.bo.cy", "bo.ann.cy"]);
    await view({ step: 1 });
    const cards = ["ana.ben.cem.dot", "ben.ana.cem.dot", "dot.cem.ben.ana"];
    await fingers(cards);
    const stood = await places(cards);
    await tapOn("ben.ana.cem.dot");
    expect(await last()).toMatchObject({ joined: ["ana.ben.cem.dot"] });
    expect(await drawn(".case-join")).toBe(1);
    expect(await places(cards)).toEqual(stood);
    await tapOn("ana.ben.cem.dot");
    expect(await last()).toMatchObject({ joined: [] });
    await hinted("ana.ben.cem.dot", "ben.ana.cem.dot");
  });

  test("joins every pair, and every four, by the button", slow, async () => {
    await opened();
    await view({ step: 2 });
    await fingers(["all"]);
    await tapOn("all");
    expect(await drawn(".case-join")).toBe(12);
    await tapOn("all");
    expect(await last()).toMatchObject({ joined: [] });
    await view({ step: 3 });
    await tapOn("all");
    expect(await drawn(".case-join")).toBe(6);
    expect(await drawn(".case-tile.two")).toBe(48);
  });

  test("supposes each count of the fork, and says why two alike join nothing", slow, async () => {
    await opened();
    await view({ step: 4 });
    for (const [option, suppose] of counts.entries()) {
      await view({ step: 4, option });
      expect(await last()).toMatchObject({ supposed: suppose });
    }
    await tapOn("throw-5-3");
    expect(await last()).toMatchObject({ joined: ["throw-5-3"], supposed: null });
    expect(await drawn(".case-stroke")).toBe(1);
    const { length } = await states();
    await tapOn("throw-4-4");
    expect((await states()).length).toBe(length);
    expect(await words(".bar-said")).toBe("Two alike: its own partner.");
  });

  test("joins every card of a small table", slow, async () => {
    const scene = vectorScene("tree", "tree-partners-two-faces");
    await solved(tree, host, scene, ["throw-2-1"], [{ swap: "throw-2-1" }], true, "two faces");
  });
});
