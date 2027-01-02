// The lesson of counting figures, grade 6, on the panel of cases by their middle one, in the engines,
// as the platform's host plays it at a phone's width: the case of 5 opened and folded; the number of
// choices written at each other case, a wrong one multiplied as it stands and written again; the
// cases added by the view that follows; the fork's towns, each way to count their roads supposed;
// and the walks of a map counted town by town. Every state is held to what the kind's rules give in
// Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { tree } from "../kinds/tree/index.ts";
import type { Move, State } from "../kinds/tree/kind.ts";
import { engines } from "./harness.ts";
import { phone, solved } from "./lessons.engines.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("tree", `figure-counting-6-${name}`);
const given = {
  riddle: lesson("riddle"),
  key: lesson("key"),
  ends: lesson("key-ends"),
  sum: lesson("key-sum"),
  fork: lesson("fork"),
};
const counts = ["cases", "twice", "roads"] as const;

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "key", moves: [] },
    { scene: "ends", moves: [{ case: "5" }, { ends: 4 }] },
    { scene: "sum", moves: [] },
    {
      scene: "fork",
      moves: [],
      fork: counts.map((suppose, option) => ({ option, move: { suppose } })),
    },
  ],
};

describe.each(engines())("the lesson of counting figures, grade 6, in %s", (engine) => {
  const host = scenarios("tree", engine, "keys");
  const { states, view, drawn, words, tapOn } = host;
  const { last, hinted, opened, places, fingers } = phone<State>(host, segment);

  test("opens the case of 5, and no other", slow, async () => {
    await opened();
    await fingers(["case-2", "case-3"]);
    await view({ step: 1 });
    const cases = [1, 2, 3, 4, 5].map((n) => `case-${n}`);
    await fingers(cases);
    const stood = await places(cases);
    await tapOn("case-5");
    expect(await last()).toMatchObject({ opened: ["5"] });
    expect(await drawn(".case-digit")).toBe(8);
    const { length } = await states();
    await tapOn("case-4");
    expect((await states()).length).toBe(length);
    await tapOn("case-5");
    expect(await last()).toMatchObject({ opened: [] });
    expect(await places(cases)).toEqual(stood);
    await hinted("case-5");
  });

  test("writes the choices of each case, a wrong number too", slow, async () => {
    await opened();
    await view({ step: 2 });
    await fingers([0, 1, 2, 3, 4].map((n) => `count-${n}`));
    await tapOn("case-4", "count-4");
    expect(await words(".claim")).toBe("16 + 16");
    await tapOn("case-4");
    expect(await drawn(".case-waits")).toBe(1);
    await tapOn("count-3");
    expect(await words(".claim")).toBe("16 + 9");
    await tapOn("case-3", "count-2", "case-2", "count-1", "case-1", "count-0");
    expect(await last()).toMatchObject({ ends: { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4 } });
  });

  test("supposes each count of the roads over the map", slow, async () => {
    await opened();
    await view({ step: 4 });
    for (const [option, suppose] of counts.entries()) {
      await view({ step: 4, option });
      expect(await last()).toMatchObject({ supposed: suppose });
      expect(await drawn(".case-road.on")).toBe(8);
    }
    await tapOn("case-ash");
    expect(await last()).toMatchObject({ opened: ["ash"], supposed: null });
  });

  test("counts the walks of a map, town by town", slow, async () => {
    const scene = vectorScene("tree", "tree-middle-walks");
    const towns = Object.entries({ ash: 4, brook: 1, cliff: 1, dale: 1, elm: 1 });
    const ids = towns.flatMap(([town, n]) => [`case-${town}`, `count-${n}`]);
    const moves = towns.flatMap(([town, n]): Move[] => [{ case: town }, { ends: n }]);
    await solved(tree, host, scene, ids, moves, true, "walks");
  });
});
