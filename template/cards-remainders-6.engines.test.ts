// The lesson of remainders, grade 6, on the panel of cards in heaps by their sums, in the engines,
// as the platform's host plays it at a phone's width: the riddle's bag chosen; what is left over by
// three written under every crate, one tap each; the crate that stayed chosen with nothing moved;
// the two shares laid, one twice the other, with what each makes; and the fork's three crates
// supposed to stay, the sum of the rest with what is left of it, or the shares it falls into. Every
// state is held to what the kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import type { HeapsMove, HeapsState } from "../kinds/cards/heaps.ts";
import { cards } from "../kinds/cards/index.ts";
import { engines } from "./harness.ts";
import { phone, solved } from "./lessons.engines.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("cards", `remainders-6-${name}`);
const given = {
  riddle: lesson("riddle"),
  rests: lesson("key-rests"),
  key: lesson("key"),
  heaps: lesson("key-heaps"),
  fork: lesson("fork"),
};

const numbers = [9, 14, 16, 20, 21, 26];
const tray = numbers.flatMap((n) => [`card-${n}`, `under-${n}`]);
const heaps = ["heap-1", "heap-2"];
const aside = [23, 28, 12];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [], hidden: heaps },
    { scene: "rests", moves: [], hidden: heaps },
    { scene: "key", moves: [], hidden: heaps },
    { scene: "heaps", moves: [] },
    {
      scene: "fork",
      moves: [],
      fork: aside.map((card, option) => ({ option, move: { aside: card } })),
    },
  ],
};

describe.each(engines())("the lesson of remainders, grade 6, in %s", (engine) => {
  const host = scenarios("cards", engine, "keys");
  const { view, drawn, tapOn, words } = host;
  const { last, hinted, opened, places, fingers } = phone<HeapsState>(host, segment);

  test("writes what is left over under every crate, with nothing moved", slow, async () => {
    await opened();
    await tapOn("card-9");
    expect(await last()).toEqual({ chosen: ["card-9"] });
    await view({ step: 1 });
    expect(await drawn(".play-ask")).toBe(6);
    const stood = await places(tray);
    await fingers(tray);
    for (const [i, n] of numbers.entries()) {
      await tapOn(i % 2 === 0 ? `card-${n}` : `under-${n}`);
      expect(await last()).toEqual({ chosen: [], written: numbers.slice(0, i + 1) });
    }
    expect(await drawn(".play-ask")).toBe(0);
    expect(await places(tray)).toEqual(stood);
    await view({ step: 2 });
    expect(await places(tray)).toEqual(stood);
    await hinted("under-14", "under-16");
    await tapOn("card-16");
    expect(await last()).toEqual({ chosen: ["card-16"] });
  });

  test("lays the two shares, one twice the other", slow, async () => {
    await opened();
    await view({ step: 3 });
    for (const [card, to] of [
      [9, 1],
      [21, 1],
      [14, 2],
      [20, 2],
      [26, 2],
    ]) {
      await tapOn(`card-${card}`, `heap-${to}`);
    }
    const { heaps: laid } = (await last()) as HeapsState;
    expect(laid).toEqual([
      [9, 21],
      [14, 20, 26],
    ]);
    expect(await drawn(".play-made")).toBe(2);
    await hinted("made-1", "made-2");
  });

  test("supposes each crate of the fork to stay", slow, async () => {
    await opened();
    await view({ step: 4 });
    const sums = ["84 = 5 × 16 +", "79 = 5 × 15 +", null];
    for (const [option, card] of aside.entries()) {
      await view({ step: 4, option });
      expect(await last()).toEqual({ chosen: [], aside: card });
      const sum = sums[option] ?? null;
      expect(await drawn(".play-sum")).toBe(sum === null ? 0 : 1);
      if (sum !== null) expect(await words(".play-sum")).toBe(sum);
    }
    await hinted("card-12", "heap-2");
  });

  test.each([
    [
      "box-three",
      [
        [7, 1],
        [20, 1],
        [8, 2],
        [19, 2],
        [11, 3],
        [16, 3],
      ],
    ],
    ["box-times", []],
  ] as const)("plays the task of Сам %s whole", slow, async (name, puts) => {
    const ids =
      puts.length === 0 ? ["card-17"] : puts.flatMap(([n, to]) => [`card-${n}`, `heap-${to}`]);
    const moves: HeapsMove[] =
      puts.length === 0
        ? [{ choose: "card-17" }]
        : puts.map(([card, to]) => ({ put: { card, to } }));
    await solved(cards, host, lesson(name), ids, moves, true, name);
  });
});
