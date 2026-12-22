// The balances asked a count as the panel lays them: the room of each pan, which no move outgrows, so
// that a swap changes no size and moves no balance; the balances in lines; the numbers and the "?"
// under them, at a phone's widths and an iPad's; what a fork supposes, faded or laid on a tipped
// balance; the number chosen and the answer ringed; and what a lesson's step hides, its room kept.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import type { Move, Scene, State } from "../../kinds/balance/kind.ts";
import { answerShown, stepsShown } from "./answer.ts";
import { tapOn, targets } from "./gesture.ts";
import { type LaidBalance, type Layout, layout, panelParts, placed, SIZES } from "./layout.ts";
import { heldOf, panelMarks, shownParts } from "./showing.ts";
import { said } from "./text.ts";
import { arrange, askedRoom, roomsOf } from "./weighRoom.ts";

const folder = new URL("../../kinds/balance/vectors/", import.meta.url);
const read = (name: string): Scene => {
  const v = JSON.parse(readFileSync(new URL(`${name}.json`, folder), "utf8")) as { scene: unknown };
  const r = balance.read(v.scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const [riddle, key, fork, box] = ["riddle", "key", "fork", "box"].map((n) =>
  read(`balance-2-${n}`),
) as [Scene, Scene, Scene, Scene];
const lorry = read("balance-2-own-lorry-buses-cars");
const trophies = read("balance-2-own-trophies-medals");

const play = (scene: Scene, moves: readonly Move[]): State =>
  moves.reduce((state, move, version) => {
    const r = balance.play(scene, state, move, { version, seed: "0" });
    if (!r.ok) throw new Error(r.reason);
    return r.state;
  }, balance.start(scene));
const swap = (thing: string, by: number): Move => ({ swap: thing, balance: "?", by });

const widths = [298, 306, 390, 640, 1024, 1194];
const asked = (l: Layout): LaidBalance => l.balances.find((b) => b.asked) as LaidBalance;

describe("the room of a pan", () => {
  test('is what its things turn into: 18 oranges on the "?", what is laid on balances that stay', () => {
    expect(askedRoom(key)).toBe(18);
    expect(roomsOf(key)).toEqual([
      { left: 1, right: 4 },
      { left: 1, right: 6 },
    ]);
    expect(askedRoom(lorry)).toBe(10);
  });

  test("of balances that move is the most the moves the rules take leave there", () => {
    const melons = read("balance-melons-pears");
    expect(roomsOf(melons)[0]).toEqual({ left: 1, right: 12 });
    // A balance never turns its own thing.
    expect(roomsOf(melons)[1]).toEqual({ left: 1, right: 6 });
    const many = balance.read({
      things: { a: { bead: "red" }, b: { bead: "blue" }, c: { bead: "pink" } },
      balances: [
        { left: [{ thing: "a" }], right: [{ thing: "b", count: 3 }], tilt: "right" },
        { left: [{ thing: "b" }], right: [{ thing: "c", count: 7 }], tilt: "level" },
      ],
      moves: ["swap"],
    });
    if (!many.ok) throw new Error(JSON.stringify(many.errors));
    // Two of b turn into 14 of c; the third would lay the 21st.
    expect(roomsOf(many.scene)[0]?.right).toBe(15);
  });

  test("foresees a thing that a share leaves alone, and a pan of two things past twenty", () => {
    // The cucumber lies alone once balance 1 is shared, and then turns into four onions.
    const potato = read("balance-potato-onions");
    expect(askedRoom(potato)).toBe(5);
    const steps: Move[] = [
      { share: 2, balance: 1 },
      { swap: "potato", balance: "?", by: 2 },
      { swap: "cucumber", balance: "?", by: 1 },
    ];
    for (const width of widths) {
      const heights = steps.map(
        (_, i) => layout(potato, width, "en", [], play(potato, steps.slice(0, i + 1))).height,
      );
      expect(new Set(heights), String(width)).toEqual(
        new Set([layout(potato, width, "en").height]),
      );
    }
    const mixed = balance.read({
      things: {
        apple: { picture: "apple" },
        melon: { picture: "melon" },
        kiwi: { picture: "kiwi" },
        pear: { picture: "pear" },
      },
      balances: [
        {
          left: [{ thing: "apple", count: 3 }],
          right: [
            { thing: "melon", count: 3 },
            { thing: "kiwi", count: 12 },
          ],
          tilt: "level",
        },
        { left: [{ thing: "melon" }], right: [{ thing: "pear", count: 5 }], tilt: "level" },
      ],
      moves: ["swap"],
    });
    if (!mixed.ok) throw new Error(JSON.stringify(mixed.errors));
    expect(roomsOf(mixed.scene)[0]?.right).toBe(27);
  });

  test("where a fork supposes holds as many more as the other pan does", () => {
    expect(roomsOf(fork)).toEqual([{ left: 18, right: 18 }]);
  });
});

describe("the balances asked a count", () => {
  test("stand in one line where no pan is a stack, else in two and one, four two and two", () => {
    const room = (right: number) => ({ left: 1, right });
    expect(arrange(SIZES.phone, [room(4), room(6)], 298)).toEqual({ inLine: 2, perLine: 2 });
    expect(arrange(SIZES.phone, [room(2), room(3), room(3)], 298).inLine).toBe(2);
    expect(arrange(SIZES.phone, [room(18)], 298).inLine).toBe(1);
    expect(arrange(SIZES.phone, [room(12), room(6)], 298).inLine).toBe(1);
    expect(arrange(SIZES.ipad, [room(2), room(2), room(2), room(2)], 1160).inLine).toBe(2);
    expect(layout(lorry, 640, "en").beside).toBe(true);
  });

  test.each([
    ["riddle", riddle, []],
    ["key", key, [swap("watermelon", 1), swap("watermelon", 1), swap("pineapple", 2)]],
    ["box", box, [swap("melon", 1), swap("pear", 2)]],
    ["lorry", lorry, [swap("lorry", 1), swap("bus", 2), swap("bus", 2), swap("tractor", 3)]],
    ["trophies", trophies, [swap("trophy", 1), swap("trophy", 1), swap("trophy", 1)]],
  ] as const)(
    "keep every size and place as the moves of %s change what lies there",
    (_, scene, moves) => {
      for (const width of widths) {
        const before = layout(scene, width, "en", [], balance.start(scene));
        const after = layout(scene, width, "en", [], play(scene, moves));
        expect(after.height).toBe(before.height);
        expect(after.numbers).toEqual(before.numbers);
        after.balances.forEach((b, i) => {
          expect(b.box).toEqual(before.balances[i]?.box);
          expect(b.pans.map((p) => p.box)).toEqual(before.balances[i]?.pans.map((p) => p.box));
        });
        for (const p of panelParts(scene, after, "en")) {
          expect(p.box.x, `${width}: ${p.id}`).toBeGreaterThanOrEqual(0);
          expect(p.box.x + p.box.width, `${width}: ${p.id}`).toBeLessThanOrEqual(width);
          expect(p.box.y + p.box.height, `${width}: ${p.id}`).toBeLessThanOrEqual(after.height);
        }
        for (const t of targets(scene, after)) {
          expect(Math.min(t.box.width, t.box.height), t.id).toBeGreaterThanOrEqual(24);
        }
      }
    },
  );

  test('lay the numbers under the balances and the "?" last, on the whole width', () => {
    for (const width of widths) {
      const l = layout(key, width, "en");
      const own = asked(l);
      const number = l.numbers[0]?.box ?? { y: 0, height: 0 };
      for (const b of l.balances.filter((b) => !b.asked)) {
        expect(b.box.y + b.box.height).toBeLessThan(number.y);
      }
      expect(number.y + number.height).toBeLessThan(own.box.y);
      expect(own.pans[1].box.width).toBeGreaterThan(l.balances[0]?.pans[1].box.width as number);
    }
  });

  test('hide the "?" whole with its room kept, and keep the numbers\' room over it', () => {
    for (const width of widths) {
      const whole = layout(key, width, "en");
      const none = layout(key, width, "en", ["asked"]);
      expect(none.height).toBe(whole.height);
      expect(none.balances.some((b) => b.asked)).toBe(false);
      expect(none.numbers).toEqual(whole.numbers);
      const numberless = layout(
        key,
        width,
        "en",
        key.box.map((n) => `number-${n}`),
      );
      expect(numberless.numbers).toEqual([]);
      expect(asked(numberless).box).toEqual(asked(whole).box);
    }
    // With no "?" under them, numbers hidden whole take no room.
    const bare = layout(
      riddle,
      306,
      "en",
      riddle.box.map((n) => `number-${n}`),
    );
    expect(bare.height).toBeLessThan(layout(riddle, 306, "en").height);
  });

  test("lay a state past the room foreseen with every thing on its pan", () => {
    const some = read("balance-potato-onions");
    const start = balance.start(some) as { balances: { left: unknown; right: unknown }[] };
    const things = [...some.things.keys()];
    const full = {
      left: [{ thing: things[0], count: 20 }],
      right: [{ thing: things[0], count: 20 }],
    };
    const state = { ...start, balances: start.balances.map(() => full) } as unknown as State;
    const l = layout(some, 306, "en", [], state);
    for (const b of l.balances.filter((b) => !b.asked)) {
      for (const t of b.pans.flatMap((p) => p.things)) expect(t.box.y).toBeGreaterThan(b.box.y);
    }
  });
});

describe("what a fork supposes on a balance", () => {
  const taken = play(fork, [{ suppose: { take: "kiwi", from: "left", balance: 1, count: 6 } }]);
  const put = play(fork, [{ suppose: { put: "kiwi", on: "right", balance: 1, count: 6 } }]);

  test("is faded where it is taken off, drawn where it is put on, no part of its own", () => {
    const off = layout(fork, 306, "en", [], taken);
    const looks = placed(off).filter((t) => t.look !== undefined);
    expect(looks.map((t) => t.look)).toEqual(Array.from({ length: 6 }, () => "off"));
    const on = layout(fork, 306, "en", [], put);
    expect(on.balances[0]?.pans[1].laid).toHaveLength(6);
    const ids = (l: Layout) => panelParts(fork, l, "en").map((p) => p.id);
    expect(ids(on)).toEqual(ids(layout(fork, 306, "en")));
    // Every thing laid on keeps a place of its own.
    const all = placed(on).map((t) => `${t.box.x}:${t.box.y}`);
    expect(new Set(all).size).toBe(all.length);
  });

  test("keeps every thing put on a pan under its beam, however many a tutor puts there", () => {
    for (const [thing, on, count] of [
      ["kiwi", "left", 14],
      ["coconut", "right", 20],
    ] as const) {
      const state = play(fork, [{ suppose: { put: thing, on, balance: 1, count } }]);
      for (const width of widths) {
        const l = layout(fork, width, "en", [], state);
        for (const pan of l.balances[0]?.pans ?? []) {
          for (const t of [...pan.things, ...pan.laid]) {
            expect(t.box.y, `${thing} at ${width}`).toBeGreaterThan(pan.hook.y);
          }
        }
      }
    }
  });

  test("tips the balance to its heavier pan, rings it and says so, until a move", () => {
    for (const state of [taken, put]) {
      const l = layout(fork, 640, "en", [], state);
      const [left, right] = l.balances[0]?.pans ?? [];
      expect(right?.hook.y).toBeGreaterThan(left?.hook.y as number);
      const held = heldOf(fork, state);
      expect(held.breaks).toEqual([1]);
      const marks = panelMarks(fork, held, null, undefined, [], undefined);
      expect(marks).toContainEqual({ id: "b1", kind: "break" });
      const parts = shownParts(fork, state, l, "ru");
      expect(parts.find((p) => p.id === "b1")?.look).toBe(said("ru").breaks);
      expect(parts.find((p) => p.id === "b1-right")?.label).toContain(said("ru").hang.lower);
    }
    const off = balance.play(
      fork,
      taken,
      { off: "kiwi", balance: 1, count: 6 },
      { version: 1, seed: "0" },
    );
    if (!off.ok) throw new Error(off.reason);
    expect(heldOf(fork, off.state).breaks).toEqual([]);
    expect(layout(fork, 640, "en", [], off.state).balances[0]?.tilt).toBe("level");
  });
});

describe("the numbers beside balances", () => {
  test("are the targets where the scene has no moves: a tap chooses one, which is marked", () => {
    const l = layout(riddle, 306, "en");
    const all = targets(riddle, l);
    expect(all.map((t) => t.id)).toEqual(["number-3", "number-4", "number-7", "number-11"]);
    const seven = all[2] as Exclude<(typeof all)[number], { held: unknown } | { share: unknown }>;
    expect(tapOn(riddle, seven, null)).toMatchObject({ move: { choose: 7 } });
    const state = play(riddle, [{ choose: 7 }]);
    const held = heldOf(riddle, state);
    expect(held.number).toBe(7);
    expect(panelMarks(riddle, held, null, undefined, [], undefined)).toEqual([
      { id: "number-7", kind: "chosen" },
    ]);
    const shown = shownParts(riddle, state, l, "en");
    expect(shown.find((p) => p.id === "number-7")?.look).toBe("chosen");
    // Beside rows of shapes the rows' own showing marks the number, so it is marked once.
    const rows = read("shape-sums-lesson-riddle");
    expect(heldOf(rows, play(rows, [{ choose: 4 }])).number).toBeNull();
  });

  test("beside moves are the lesson's to mark: no target, the answer's ringed by the showing", () => {
    expect(targets(key, layout(key, 306, "en")).some((t) => t.id.startsWith("number-"))).toBe(
      false,
    );
    expect(answerShown(key)).toEqual({ pans: [], options: ["number-18"], row: [] });
    expect(answerShown(riddle)).toMatchObject({ options: ["number-7"] });
    expect(answerShown(trophies)).toBe("no-option");
    expect(stepsShown(riddle)).toBe("no-steps");
  });
});
