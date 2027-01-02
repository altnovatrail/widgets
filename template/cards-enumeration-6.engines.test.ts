// The lesson of enumeration, grade 6, on the panel of digits picked with no order, in the engines,
// as the platform's host plays it at a phone's width: the riddle's six numbers found by taps; three
// digits that stand up by themselves whatever the order of the taps, a digit let go and a fourth
// refused in words; the numbers that begin with 3 written down with nothing moved; and the fork's
// three thoughts, a digit forgotten, one picking in every order, and the whole list. Every state is
// held to what the kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { cards } from "../kinds/cards/index.ts";
import type { SetMove, SetState } from "../kinds/cards/set.ts";
import { engines } from "./harness.ts";
import { phone, solved } from "./lessons.engines.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("cards", `enumeration-6-${name}`);
const given = {
  riddle: lesson("riddle"),
  orders: lesson("key-orders"),
  key: lesson("key"),
  first: lesson("key-first"),
  fork: lesson("fork"),
};

const digits = [1, 2, 3, 4, 5, 6].map((n) => `digit-${n}`);
const thoughts: SetMove[] = [{ without: 0 }, { orders: [5, 3, 0] }, { keep: "all" }];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [], hidden: ["list"] },
    { scene: "orders", moves: [] },
    { scene: "orders", moves: [{ orders: [1, 3, 5] }] },
    { scene: "first", moves: [] },
    { scene: "fork", moves: [], fork: thoughts.map((move, option) => ({ option, move })) },
  ],
};

describe.each(engines())("the lesson of enumeration, grade 6, in %s", (engine) => {
  const host = scenarios("cards", engine, "keys");
  const { states, view, drawn, tapOn, words } = host;
  const { last, hinted, opened, places, none, fingers } = phone<SetState>(host, segment);

  test("stands the digits up by themselves, and lets one go", slow, async () => {
    await opened();
    expect(await places(["list", "keep"])).toEqual(none(["list", "keep"]));
    await view({ step: 1 });
    await fingers(digits);
    const stood = await places([...digits, "slot-1", "slot-2", "slot-3"]);
    for (const [n, picked] of [
      [5, [5]],
      [1, [1, 5]],
      [3, [1, 3, 5]],
    ] as const) {
      await tapOn(`digit-${n}`);
      expect(await last()).toEqual({ kept: [], picked });
    }
    expect(await places([...digits, "slot-1", "slot-2", "slot-3"])).toEqual(stood);
    const { length } = await states();
    await tapOn("digit-6");
    expect((await states()).length).toBe(length);
    await tapOn("digit-1");
    expect(await last()).toEqual({ kept: [], picked: [3, 5] });
    await view({ step: 2 });
    expect(await drawn(".play-number.off")).toBe(5);
    await hinted("order-1", "order-6");
  });

  test("writes the numbers that begin with 3 down", slow, async () => {
    await opened();
    await view({ step: 3 });
    const stood = await places(["list", "keep", "kept-356"]);
    await fingers(["keep"]);
    for (const [i, number] of ["345", "346", "356"].entries()) {
      await tapOn(...[...number].map((n) => `digit-${n}`), "keep");
      expect((await last())?.kept).toHaveLength(i + 1);
    }
    expect(await places(["list", "keep", "kept-356"])).toEqual(stood);
    expect(await drawn(".play-entry")).toBe(3);
    await hinted("first-3");
  });

  test("supposes each thought of the fork", slow, async () => {
    await opened();
    await view({ step: 4 });
    const shown = [
      [10, "Without 0: 10. With 0: 10 more"],
      [0, "In the list: 0"],
      [0, "In the list: 20"],
    ] as const;
    for (const [option, [missed, said]] of shown.entries()) {
      await view({ step: 4, option });
      expect(await drawn(".play-missed")).toBe(missed);
      expect(await words("text.play-words >> nth=-1")).toBe(said);
    }
    expect((await last())?.kept).toHaveLength(20);
    await hinted("list");
  });

  test("finds the riddle's numbers whole", slow, async () => {
    const all = ["12", "13", "14", "23", "24", "34"];
    const ids = all.flatMap((number) => [...[...number].map((n) => `digit-${n}`), "keep"]);
    const moves = all.flatMap((number): SetMove[] => [
      ...[...number].map((n) => ({ pick: Number(n) })),
      { keep: "one" },
    ]);
    await solved(cards, host, given.riddle, ids, moves, true, "riddle");
  });
});
