// The lesson of primes and factors, grade 6, on the panel of cards in heaps, in the engines, as the
// platform's host plays it at a phone's width: the riddle's card chosen by a tap; the primes of one
// card written under it, with the others there from the start; the card that goes chosen with nothing
// moved through the key's steps; the two heaps laid by two taps a card, either way round; the fork's
// cards supposed to go, each wrong one with the primes left alone; and a card taken back. Every
// state is held to what the kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import type { HeapsMove, HeapsState } from "../kinds/cards/heaps.ts";
import { cards } from "../kinds/cards/index.ts";
import { engines } from "./harness.ts";
import { phone, solved } from "./lessons.engines.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("cards", `primes-and-factors-6-${name}`);
const given = {
  riddle: lesson("riddle"),
  primes: lesson("key-primes"),
  key: lesson("key"),
  heaps: lesson("key-heaps"),
  fork: lesson("fork"),
};

const numbers = [2, 5, 8, 9, 10, 18, 22];
const tray = numbers.flatMap((n) => [`card-${n}`, `under-${n}`]);
const heaps = ["heap-1", "heap-2"];
const aside = [0, 6, 3];
/** The cards of a task like those of Сам, each with its heap: 360 and 360, and 21 stays. */
const laid = [
  [4, 1],
  [9, 1],
  [10, 1],
  [12, 2],
  [30, 2],
] as const;

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [], hidden: heaps },
    { scene: "primes", moves: [], hidden: heaps },
    { scene: "key", moves: [], hidden: heaps },
    { scene: "heaps", moves: [] },
    {
      scene: "fork",
      moves: [],
      fork: aside.map((card, option) => ({ option, move: { aside: card } })),
    },
  ],
};

describe.each(engines())("the lesson of primes and factors, grade 6, in %s", (engine) => {
  const host = scenarios("cards", engine, "keys");
  const { view, drawn, tapOn, undo, words } = host;
  const { last, hinted, opened, places, none, fingers } = phone<HeapsState>(host, segment);

  test("chooses the riddle's card by a tap, and another in its place", slow, async () => {
    await opened();
    expect(await places(heaps)).toEqual(none(heaps));
    await fingers(["card-3", "card-4", "card-11", "card-12"]);
    for (const id of ["card-12", "card-11"]) {
      await tapOn(id);
      expect(await last()).toEqual({ chosen: [id] });
    }
    await hinted("card-3", "card-12");
  });

  test(
    "writes the primes of a card under it, and lays the key with nothing moved",
    slow,
    async () => {
      await opened();
      await view({ step: 1 });
      expect(await drawn(".play-ask")).toBe(1);
      const before = await drawn(".play-chip");
      const stood = await places(tray);
      await fingers(["under-18"]);
      await tapOn("under-18");
      expect(await last()).toEqual({ chosen: [], written: [18] });
      expect(await drawn(".play-chip")).toBe(before + 3);
      expect(await places(tray)).toEqual(stood);
      await hinted("prime-22-11");
      await view({ step: 2 });
      expect(await places(tray)).toEqual(stood);
      await tapOn("card-22");
      expect(await last()).toEqual({ chosen: ["card-22"] });
    },
  );

  test("lays the two heaps by two taps a card, and takes one back", slow, async () => {
    await opened();
    await view({ step: 3 });
    const stood = await places([...tray, ...heaps]);
    for (const [card, to] of [
      [18, 1],
      [5, 2],
      [22, 2],
      [8, 2],
      [2, 1],
      [9, 2],
      [10, 1],
    ]) {
      await tapOn(`card-${card}`, `heap-${to}`);
    }
    await fingers(["laid-22"]);
    await tapOn("laid-22");
    expect(await last()).toEqual({
      chosen: [],
      heaps: [
        [2, 10, 18],
        [5, 8, 9],
      ],
    });
    expect(await places([...tray, ...heaps])).toEqual(stood);
    await hinted("made-1", "made-2");
    await undo();
    expect((await last())?.heaps?.[1]).toEqual([5, 8, 9, 22]);
  });

  test("says to take a card first, and lays nothing", slow, async () => {
    await opened();
    await view({ step: 3 });
    await tapOn("heap-1");
    expect(await words("p.bar-said")).toBe("First tap a card, then a heap.");
    expect(await last()).toEqual({ chosen: [] });
  });

  test("supposes each card of the fork to go, the lone primes ringed", slow, async () => {
    await opened();
    await view({ step: 4 });
    for (const [option, card] of aside.entries()) {
      await view({ step: 4, option });
      expect(await last()).toEqual({ chosen: [], aside: card });
      expect((await drawn(".play-chip.lone")) > 0).toBe(card !== 3);
    }
    await hinted("card-3", "heap-1");
  });

  test.each([
    ["primes-and-factors-6-box-ten", ["card-7"], [{ choose: "card-7" }]],
    [
      "heaps-pool-product",
      laid.flatMap(([n, to]) => [`card-${n}`, `heap-${to}`]),
      laid.map(([card, to]) => ({ put: { card, to } })),
    ],
  ] as const)("plays the task of Сам %s", slow, async (name, ids, moves) => {
    const scene = vectorScene("cards", name);
    await solved(cards, host, scene, ids, moves as readonly HeapsMove[], true, name);
  });
});
