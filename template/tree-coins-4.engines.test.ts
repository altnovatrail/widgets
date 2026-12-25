// The fourth year's lesson of coins on the panel of tree, in the engines, as the platform's host plays
// it at a phone's width, in Russian: every way to pay, by the biggest coin down to none. The riddle's
// number by a tap; the key's four steps on three scenes laid alike, three ways paid by taps and
// kept by the button, a payment that is not the price and a way kept twice said under the panel and
// no move; the fork's three options, each a line supposed on the tray, then its numbers; Шкатулка's
// table filled out of order and in order again; each hint of its data a call of highlight; no part
// moved from step to step, as the button and the bar keep their room; and every part a tap means a
// finger's. Then the tasks of Сам, whose numbers and button are off the panel, and the table the
// pen's. Every state is held to what the kind's rules give in Node, and every message the widget
// sends to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { tree } from "../kinds/tree/index.ts";
import type { Move, State } from "../kinds/tree/kind.ts";
import { type Box, engines, parts, quiet } from "./harness.ts";
import { longest, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("tree", "coins-4-riddle"),
  most: vectorScene("tree", "coins-4-key"),
  next: vectorScene("tree", "coins-4-key-next"),
  lines: vectorScene("tree", "coins-4-key-lines"),
  fork: vectorScene("tree", "coins-4-fork"),
  box: vectorScene("tree", "coins-4-box"),
};
type Name = keyof typeof given;
const read = (name: Name) => sceneOf(tree, given[name]);
const numbers = (name: Name) => (read(name).options ?? []).map((option) => `option-${option.id}`);

/** The parts tapped to pay a way by the strip and keep it. */
const way = (big: number, n: number, small: number, m: number): string[] => [
  ...Array.from({ length: n }, () => `strip-${big}`),
  ...Array.from({ length: m }, () => `strip-${small}`),
  "keep",
];
const moves = (ids: readonly string[]): Move[] =>
  ids.map((id) => (id === "keep" ? { keep: true } : { take: id }));

const first = way(10, 4, 5, 1);
const second = way(10, 3, 5, 3);
const third = way(10, 2, 5, 5);
const fourth = way(10, 1, 5, 7);
const last = way(10, 0, 5, 9);
const candle = [...first, ...second, ...third, ...fourth, ...last];
const magnet = [...way(20, 2, 10, 1), ...way(20, 1, 10, 3), ...way(20, 0, 10, 5)];
const purse = ["purse.1", "purse.2", "purse.3", "keep"];
const supposed = [
  [1, 4],
  [2, 2],
  [3, 0],
] as const;

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "most", moves: [] },
    { scene: "next", moves: moves([...first, ...Array.from({ length: 3 }, () => "strip-10")]) },
    { scene: "lines", moves: moves([...first, ...second]), hidden: numbers("lines") },
    { scene: "lines", moves: moves(candle) },
    {
      scene: "fork",
      moves: [],
      hidden: numbers("fork"),
      fork: supposed.map((line, option) => ({ option, move: { suppose: line } })),
    },
    { scene: "fork", moves: moves(purse) },
    { scene: "box", moves: [], hidden: numbers("box") },
    { scene: "box", moves: moves(magnet) },
  ],
};

const bar = ".bar button.undo:visible";
const button = ".button-face:visible";

describe.each(engines())("the lesson of the ways to pay on tree in %s", (engine) => {
  const { tab, open, states, view, learnerMoves, undo, hint, drawn, words, tapOn } = scenarios(
    "tree",
    engine,
  );
  const now = async () => (await states()).at(-1)?.params as { version: number; state: State };
  const laid = async () => parts(tab());
  // The panel of a phone, 298 CSS px wide.
  const narrowed = async () => {
    await frameWidth(tab(), "298px");
    await quiet(tab());
  };
  let batch = 0;
  /** A hint at the version that stands: each part it names is there, and the hint lays its ring. */
  const hinted = async (...ids: readonly string[]) => {
    batch += 1;
    const version = (await now())?.version ?? 0;
    expect(await hint(ids, version, batch), ids.join()).toEqual({ outcome: "done", version });
    expect(await drawn("rect.mark.highlight"), ids.join()).toBeGreaterThan(0);
  };
  const numbersIn = (at: ReadonlyMap<string, Box>) =>
    [...at.keys()].filter((id) => id.startsWith("option-"));
  /** The places of the parts laid but the numbers and the button, which a step may hide. */
  const still = (at: ReadonlyMap<string, Box>) =>
    new Map(
      [...at]
        .filter(([id]) => id !== "keep" && !id.startsWith("option-"))
        .map(([id, { x, y, width, height }]) => [id, { x, y, width, height }]),
    );
  /** That each part named is there, a finger wide and high. */
  const fingers = (at: ReadonlyMap<string, Box>, ids: readonly string[]) => {
    for (const id of ids) {
      expect(at.get(id)?.width, id).toBeGreaterThanOrEqual(24);
      expect(at.get(id)?.height, id).toBeGreaterThanOrEqual(24);
    }
  };

  test(
    "answers the riddle, and fills the key's table by the tens down to none, nothing moved from step to step",
    longest,
    async () => {
      batch = 0;
      await open({ language: "ru", mode: "child", segment });
      await narrowed();

      // Загадка: a number by a tap, and no bar, as no coin moves.
      fingers(await laid(), numbers("riddle"));
      await hinted("tag-magnet");
      expect(await drawn(bar)).toBe(0);
      await tapOn("option-4");
      expect((await now()).state).toEqual({ chosen: "4" });

      // Ключ, steps 1 and 2, the marks': the numbers in sight, no button and no bar.
      await learnerMoves(false);
      await view({ step: 1 });
      const most = await laid();
      expect(numbersIn(most)).toEqual(numbers("most"));
      fingers(most, numbers("most"));
      expect(await drawn(button)).toBe(0);
      expect(await drawn(bar)).toBe(0);
      await hinted("strip-10");
      await view({ step: 2 });
      const next = await laid();
      expect(numbersIn(next)).toEqual(numbers("next"));
      expect(still(next)).toEqual(still(most));
      expect((await now()).state).toEqual({ taken: { strip: [10, 10, 10] }, kept: [[4, 1]] });
      await hinted("tray");

      // Step 3, the taps': two tens alone are not the price, and the button says so and keeps nothing.
      await learnerMoves(true);
      await view({ step: 3 });
      const table = await laid();
      expect(numbersIn(table)).toEqual([]);
      expect(still(table)).toEqual(still(most));
      expect(await drawn(bar)).toBe(1);
      expect(await drawn(button)).toBe(1);
      fingers(table, ["strip-10", "strip-5", "keep"]);
      await hinted("ways");
      await tapOn("strip-10", "strip-10");
      const short = await now();
      await tapOn("keep");
      expect(await now()).toEqual(short);
      expect(await words(".bar-said")).toBe("Это не цена. Пересчитай лоток.");
      await tapOn(...third.slice(2));
      expect(await words(".bar-said")).not.toContain("цена");
      // A ten too many comes back by the widget's undo, and a way kept already is ringed.
      await tapOn("strip-10");
      await undo();
      await tapOn(...second);
      expect(await words(".bar-said")).toBe("Такой способ уже записан.");
      expect(await drawn("rect.way-again")).toBe(1);
      for (const _ of second.slice(1)) await undo();
      await tapOn(...fourth, ...last);
      const whole = statesOf(tree, read("lines"), moves(candle)).at(-1) as State;
      expect((await now()).state).toEqual(whole);
      expect(tree.meets(read("lines"), whole)).toBe(true);
      expect(still(await laid())).toEqual(still(most));

      // Step 4, the marks': the same table laid by view, its numbers under it.
      await learnerMoves(false);
      await view({ step: 4 });
      const counted = await laid();
      expect(numbersIn(counted)).toEqual(numbers("lines"));
      expect(still(counted)).toEqual(still(most));
      expect((await now()).state).toEqual(whole);
    },
  );

  test(
    "supposes the fork's three lines, one with a coin the purse lacks, and fills Шкатулка's table out of order",
    longest,
    async () => {
      batch = 0;
      await open({ language: "ru", mode: "child", segment });
      await narrowed();
      await learnerMoves(false);
      await view({ step: 5 });
      const postcard = await laid();
      expect(numbersIn(postcard)).toEqual([]);
      await hinted("holder-purse");
      for (const [option, line] of supposed.entries()) {
        await view({ step: 5, option });
        expect((await now()).state).toEqual({ taken: {}, kept: [], supposed: line });
        const at = await laid();
        expect(still(at)).toEqual(still(postcard));
        expect(await drawn(".asked"), String(line)).toBe(option === 0 ? 1 : 0);
      }
      await view({ step: 6 });
      const kept = await laid();
      expect((await now()).state).toEqual({ taken: {}, kept: [[3, 0]], supposed: null });
      expect(still(kept)).toEqual(still(postcard));
      fingers(kept, numbers("fork"));
      expect(numbersIn(kept)).toEqual(numbers("fork"));

      // Шкатулка: the way with no twenty first, then the others, in the table's order all the same.
      await learnerMoves(true);
      await view({ step: 7 });
      const box = await laid();
      expect(numbersIn(box)).toEqual([]);
      await hinted("ways");
      await tapOn(...way(20, 0, 10, 5), ...way(20, 2, 10, 1), ...way(20, 1, 10, 3));
      const whole = statesOf(tree, read("box"), moves(magnet)).at(-1) as State;
      expect((await now()).state).toEqual(whole);
      expect(tree.meets(read("box"), whole)).toBe(true);
      await learnerMoves(false);
      await view({ step: 8 });
      const asked = await laid();
      expect(numbersIn(asked)).toEqual(numbers("box"));
      expect(still(asked)).toEqual(still(box));
    },
  );

  test(
    "lays the tasks of Сам with no number, no button and no bar, the table's lines for the pen",
    slow,
    async () => {
      for (const [name, lines] of [
        ["benches", 10],
        ["cactus", 6],
        ["lantern", 0],
        ["radio", 9],
      ] as const) {
        const scene = vectorScene("tree", `coins-4-own-${name}`);
        await open({ scene, mode: "child", language: "ru" });
        await learnerMoves(false);
        await narrowed();
        const at = await laid();
        expect(numbersIn(at), name).toEqual([]);
        expect(at.has("keep"), name).toBe(false);
        expect(await drawn(bar), name).toBe(0);
        expect(
          [...at.keys()].filter((id) => id.startsWith("way-")),
          name,
        ).toHaveLength(lines);
      }
    },
  );
});
