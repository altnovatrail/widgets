// The lesson of where to start, grade 6, on the panel of digits laid in a date or a time, in the
// engines, as the platform's host plays it at a phone's width: the months the cards make, a month
// that is none refused in words; the days beside a month that lies already; the whole list of dates
// laid by the view that follows; the fork's orders of the clock, each wrong one ringed; and the days
// found whole. Every state is held to what the kind's rules give in Node, and every message to the
// protocol.
import { describe, expect, test } from "vitest";
import { cards } from "../kinds/cards/index.ts";
import type { PlacesMove, PlacesState } from "../kinds/cards/places.ts";
import { engines } from "./harness.ts";
import { phone, solved } from "./lessons.engines.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("cards", `where-to-start-6-${name}`);
const given = {
  months: lesson("key-months"),
  days: lesson("key-days"),
  key: lesson("key"),
  fork: lesson("fork"),
};

const digits = [0, 1, 2, 3].map((n) => `digit-${n}`);
const slots = ["day-1", "day-2", "month-1", "month-2"];
const thoughts: PlacesMove[] = [{ guess: [6, 3, 2, 1] }, { guess: [2, 1, 6, 3] }, { keep: "all" }];

const segment = {
  scenes: given,
  steps: [
    { scene: "key", moves: [], hidden: ["list"] },
    { scene: "months", moves: [] },
    { scene: "days", moves: [] },
    { scene: "key", moves: [{ keep: "all" }] },
    { scene: "fork", moves: [], fork: thoughts.map((move, option) => ({ option, move })) },
  ],
};

describe.each(engines())("the lesson of where to start, grade 6, in %s", (engine) => {
  const host = scenarios("cards", engine, "keys");
  const { states, view, drawn, tapOn } = host;
  const { last, hinted, opened, places, none, fingers } = phone<PlacesState>(host, segment);

  test("lays the months, and refuses what is none", slow, async () => {
    await opened();
    expect(await places(["list", "keep"])).toEqual(none(["list", "keep"]));
    await view({ step: 1 });
    await fingers([...digits, "month-1", "month-2", "keep"]);
    const stood = await places([...digits, ...slots, "list"]);
    await tapOn("digit-1", "month-1");
    const { length } = await states();
    await tapOn("digit-3", "month-2");
    expect((await states()).length).toBe(length);
    expect(await last()).toEqual({ kept: [], stands: { "month-1": 1 } });
    await tapOn("digit-2", "month-2", "keep");
    expect(await last()).toEqual({ kept: ["12"] });
    expect(await places([...digits, ...slots, "list"])).toEqual(stood);
    await hinted("month-1", "month-2");
  });

  test("lays the days beside a month, and the dates whole", slow, async () => {
    await opened();
    await view({ step: 2 });
    await tapOn("digit-1", "day-1", "digit-2", "day-2");
    expect(await last()).toEqual({ kept: [], stands: { "day-1": 1, "day-2": 2 } });
    await tapOn("day-2");
    expect(await last()).toEqual({ kept: [], stands: { "day-1": 1 } });
    await view({ step: 3 });
    expect((await last())?.kept).toHaveLength(7);
    expect(await drawn(".play-entry")).toBe(7);
    await hinted("kept-12.03", "kept-21.03");
  });

  test("supposes each order of the fork's cards, the wrong ringed", slow, async () => {
    await opened();
    await view({ step: 4 });
    for (const [option, wrong] of [1, 1, 0].entries()) {
      await view({ step: 4, option });
      expect(await drawn(".play-wrong")).toBe(wrong);
    }
    expect((await last())?.kept).toHaveLength(6);
    await hinted("pair-hours");
  });

  test("finds the days beside the month whole", slow, async () => {
    const all = ["12", "21"];
    const ids = all.flatMap(([a, b]) => [`digit-${a}`, "day-1", `digit-${b}`, "day-2", "keep"]);
    const moves = all.flatMap(([a, b]): PlacesMove[] => [
      { lay: { digit: Number(a), at: "day-1" } },
      { lay: { digit: Number(b), at: "day-2" } },
      { keep: "one" },
    ]);
    await solved(cards, host, given.days, ids, moves, true, "days");
  });
});
