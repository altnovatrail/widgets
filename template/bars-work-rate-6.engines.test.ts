// The lesson of a store that is refilled, grade 6, on the panel of bars, in the engines, as the
// platform's host plays it at a phone's width: the riddle's guess by a tap; what comes in set by the
// buttons until both stories leave one store; the takers set apart who take what comes in, and the
// days the others take the store in; no button moved through the key's steps; the fork's three times
// supposed, the two wrong ones ringed; and the tasks of Сам, which take no tap. Every state is held
// to what the kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import type { StoreState } from "../kinds/bars/store.ts";
import { engines } from "./harness.ts";
import { phone } from "./lessons.engines.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("bars", `work-rate-6-${name}`);
const given = {
  riddle: lesson("riddle"),
  growth: lesson("key-growth"),
  store: lesson("key-store"),
  key: lesson("key"),
  fork: lesson("fork"),
};
const grows = ["growth-less", "growth-more"];
const parts = ["apart-less", "apart-more"];
const tries = [7, 4, 6];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "growth", moves: [] },
    { scene: "store", moves: [{ growth: 3 }] },
    { scene: "key", moves: [{ growth: 3 }], hidden: grows },
    {
      scene: "fork",
      moves: [],
      fork: tries.map((asked, option) => ({ option, move: { suppose: { asked } } })),
    },
  ],
};

describe.each(engines())("the lesson of a store that is refilled, grade 6, in %s", (engine) => {
  const host = scenarios("bars", engine, "keys");
  const { open, states, view, drawn, tapOn } = host;
  const { last, hinted, narrowed, opened, places, none, fingers } = phone<StoreState>(
    host,
    segment,
  );

  test("chooses the riddle's guess by a tap", slow, async () => {
    await opened();
    await hinted("last", "asked");
    for (const id of ["4", "6"]) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ chosen: id });
    }
  });

  test("sets what comes in until both stories leave one store", slow, async () => {
    await opened();
    await view({ step: 1 });
    const stay = ["story-1", "story-2", "taken-1", "taken-2"];
    const stood = await places([...stay, ...grows]);
    expect(stood).not.toContain(undefined);
    await fingers(grows);
    for (const growth of [1, 2, 3]) {
      await tapOn("growth-more");
      expect(await last()).toEqual({ growth });
      expect(await drawn("path.plan-even")).toBe(growth === 3 ? 2 : 0);
    }
    expect(await places([...stay, ...grows])).toEqual(stood);
    await hinted("store-1", "store-2");
    await view({ step: 2 });
    expect(await places(stay)).toEqual(stood.slice(0, 4));
    await tapOn("option-24");
    expect(await last()).toEqual({ growth: 3, chosen: "24" });
  });

  test("sets apart who takes what comes in, the others take the store", slow, async () => {
    await opened();
    await view({ step: 3 });
    expect(await places(grows)).toEqual(none(grows));
    await fingers(parts);
    const { length } = await states();
    await tapOn("apart-less");
    expect((await states()).length).toBe(length);
    for (const apart of [1, 2, 3]) {
      await tapOn("apart-more");
      expect(await last()).toEqual({ growth: 3, apart, chosen: null });
    }
    await hinted("last");
    await tapOn("option-3");
    expect(await last()).toEqual({ growth: 3, apart: 3, chosen: "3" });
  });

  test("supposes each time of the fork, the wrong ones ringed", slow, async () => {
    await opened();
    await view({ step: 4 });
    for (const [option, broken] of [1, 1, 0].entries()) {
      await view({ step: 4, option });
      expect(await last()).toEqual({ supposed: { asked: tries[option] } });
      expect(await drawn(".strip-broken")).toBe(broken);
    }
  });

  test.each(["own-people", "own-cows"])(
    "lays the task of Сам %s, which takes no tap",
    slow,
    async (name) => {
      await open({ scene: lesson(name), mode: "child" });
      await narrowed();
      const ids = ["story-1", "asked"];
      expect(await places(ids)).not.toContain(undefined);
      await tapOn(...ids);
      expect(await states()).toEqual([]);
    },
  );
});
