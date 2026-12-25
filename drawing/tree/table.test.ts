// The table of the ways to pay on the panel of coins, with no DOM: where it lies beside the coins,
// the tray in two lines and the button that keeps a payment, at every width with no jump; the ways
// kept in its lines, a line supposed on the tray with the coins the purse lacks told apart, and the
// words of each part; what the button takes and when; and the solver's showings, the ways the table
// lacks on its lines, or in rows where the scene has no table.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Scene, State } from "../../kinds/tree/kind.ts";
import { maxColumns, maxTable } from "../../kinds/tree/table.ts";
import type { Box } from "../frame.ts";
import type { Drawn } from "../line/shapes.ts";
import { coinsLayout } from "./coinsLayout.ts";
import {
  coinsAnswer,
  coinsShownLaid,
  coinsShownSaid,
  coinWaysShown,
  type Solver,
} from "./coinsShowings.ts";
import { coinsPartsOf, coinsShownFigures } from "./coinsShown.ts";
import { coinTargets, movedParts, reachOf, tapSaid } from "./gesture.ts";
import { TARGET } from "./layout.ts";
import { joined, NOTHING, type Showing } from "./showings.ts";
import { sharedWidth, TABLE_SIZES } from "./tableLayout.ts";
import { keepRefused, keepWords } from "./text.ts";
import { namedCoins, overlap, PANEL, sceneOf, WIDTHS, within } from "./vectors.fixture.ts";

const key = namedCoins("tree-coins-ways-forty");
const fork = namedCoins("coins-4-fork");
const hundred = namedCoins("tree-coins-ways-hundred");
const riddle = namedCoins("coins-4-riddle");
/** The most a table holds: four kinds, ten lines, a tray of ten and four options. */
const full = sceneOf({
  coins: { strip: [20, 10, 5, 2], tray: 10, table: maxTable },
  options: [5, 6, 7, 8].map((n) => ({ id: String(n), label: String(n) })),
  moves: ["take", "keep", "choose"],
  goal: { coins: { ask: "ways", price: 20 } },
});

const right = (b: Box): number => b.x + b.width;
const bottom = (b: Box): number => b.y + b.height;
const textOf = (figures: readonly Drawn[], look: string): string[] =>
  figures.flatMap((f) => (f.el === "text" && f.look.startsWith(look) ? [f.text] : []));
const surely = (showing: Showing | string): Showing => {
  if (typeof showing === "string") throw new Error(showing);
  return showing;
};
/** These showings read the scene alone: a solver asked is a fault. */
const unasked: Solver = () => {
  throw new Error("asked");
};

describe("the table's place", () => {
  test("beside the tray on a phone's panel, a column of each kind and a line of a tap's side", () => {
    const l = coinsLayout(key, PANEL);
    const table = l.table;
    if (table === null || l.keep === null) throw new Error("no table");
    expect(table.heads.map(({ kind }) => kind)).toEqual([10, 5]);
    expect(table.lines.map(({ id }) => id)).toEqual([1, 2, 3, 4, 5, 6, 7].map((n) => `way-${n}`));
    expect(table.box).toMatchObject({ y: 8, width: 64, height: 28 + 7 * 24 });
    expect(right(table.box)).toBeLessThanOrEqual(PANEL - 4);
    for (const box of [l.tray as Box, l.keep, ...l.strip.map((k) => k.box)]) {
      expect(right(box)).toBeLessThan(table.box.x);
    }
    // Two lines of four slots, each under the one above it.
    expect(new Set(l.slots.map((s) => s.y)).size).toBe(2);
    expect(l.slots.slice(4).map((s) => s.x)).toEqual(l.slots.slice(0, 4).map((s) => s.x));
    // The coins, the tray, the button and the table in the sheet a phone shows of a lesson.
    expect(Math.max(bottom(table.box), bottom(l.keep))).toBeLessThan(230);
    expect(l.keep.height).toBe(36);
  });

  test("on an iPad the table and the tray at their own sizes", () => {
    const l = coinsLayout(hundred, 640);
    expect(l.device).toBe("ipad");
    expect(l.table?.lines[0]?.box).toMatchObject({ width: 112, height: 36 });
    expect(l.slots[0]?.width).toBe(48);
    expect(l.slots.filter((s) => s.y === l.slots[0]?.y)).toHaveLength(5);
  });

  test("a tray of four beside a table is one line, and a tray of eight without a table one too", () => {
    const four = sceneOf({
      coins: { strip: [10, 5], tray: 4, table: 3 },
      goal: { coins: { ask: "ways", price: 20 } },
    });
    expect(new Set(coinsLayout(four, PANEL).slots.map((s) => s.y)).size).toBe(1);
    expect(coinsLayout(four, PANEL).keep).toBeNull();
    const plain = coinsLayout(namedCoins("coins-only-twos-and-fives"), PANEL);
    expect(new Set(plain.slots.map((s) => s.y)).size).toBe(1);
    expect(plain.table).toBeNull();
  });

  test.each(
    [key, fork, hundred, full].map((scene, i) => [["key", "fork", "hundred", "full"][i], scene]),
  )("%s: every part within the panel and clear of the others at every width", (_, scene) => {
    const s = scene as Scene;
    for (const width of [...WIDTHS, 1024]) {
      const l = coinsLayout(s, width);
      const at = String(width);
      const panel: Box = { x: 0, y: 0, width, height: l.height };
      const boxes = [l.table?.box, l.tray, l.keep, ...l.holders.map((h) => h.box)]
        .concat(l.strip.map((k) => k.box))
        .concat(l.options.map((o) => o.box)) as Box[];
      for (const [i, a] of boxes.entries()) {
        expect(within(a, panel, 0.01), at).toBe(true);
        for (const b of boxes.slice(i + 1)) expect(overlap(a, b), at).toBe(false);
      }
      for (const box of l.slots) expect(within(box, l.tray as Box, 0.01), at).toBe(true);
      for (const { box } of l.table?.heads ?? []) {
        expect(within(box, l.table?.box as Box, 0.01), at).toBe(true);
      }
      expect(l.table?.lines.every(({ box }) => box.height >= TARGET)).toBe(true);
    }
  });

  test("nothing steps as a panel widens within a device, for one column or four", () => {
    for (let columns = 1; columns <= maxColumns; columns++) {
      const at = (width: number) => sharedWidth(width, columns, 4, TABLE_SIZES.phone);
      for (let width = 200; width < 420; width++) {
        const [a, b] = [at(width), at(width + 1)];
        for (const member of ["coins", "x", "column"] as const) {
          const by = b[member] - a[member];
          expect(by, `${columns} ${width} ${member}`).toBeGreaterThanOrEqual(-1e-9);
          expect(by, `${columns} ${width} ${member}`).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  test("a task whose touches the host takes lays no button, nor its room, and the table stays", () => {
    const [own, hosted] = [coinsLayout(hundred, PANEL), coinsLayout(hundred, PANEL, [], [], true)];
    expect(hosted.keep).toBeNull();
    expect(hosted.table).toEqual(own.table);
    expect(hosted.slots).toEqual(own.slots);
    expect(hosted.height).toBeLessThanOrEqual(own.height);
  });

  test("every look it lays is painted", () => {
    const style = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    for (const f of coinsLayout(key, PANEL).figures)
      expect(style, f.look).toContain(`.${f.look} {`);
    for (const look of [".way-cell {", ".way-cell.none {", ".way-cell.shown {", ".way-again {"]) {
      expect(style).toContain(look);
    }
    for (const look of [".button.quiet {", ".button-face {", '@import "../bar.css"']) {
      expect(style).toContain(look);
    }
  });
});

describe("what a state lays", () => {
  const kept: State = {
    kept: [
      [4, 0],
      [3, 2],
    ],
  };

  test("the ways kept on the first lines, and the words of each in both languages", () => {
    const l = coinsLayout(key, PANEL);
    const { figures } = coinsShownFigures(l, key, kept);
    expect(textOf(figures, "way-cell")).toEqual(["4", "0", "3", "2"]);
    expect(figures.filter((f) => f.look === "way-cell none")).toHaveLength(1);
    const said = (lang: "en" | "ru") =>
      new Map(coinsPartsOf(l, key, kept, lang).map((p) => [p.id, `${p.label}: ${p.look}`]));
    expect(said("en").get("keep")).toBe("Keep this way: ");
    expect(said("en").get("ways")).toBe("table of ways: ");
    expect(said("en").get("way-2")).toBe("way 2: 10: 3, 5: 2");
    expect(said("en").get("way-3")).toBe("way 3: empty");
    expect(said("ru").get("keep")).toBe("Записать способ: ");
    expect(said("ru").get("way-1")).toBe("способ 1: 10: 4, 5: 0");
    expect(said("ru").get("way-7")).toBe("способ 7: пусто");
  });

  test("a line supposed: its coins on the tray, the one the purse lacks dashed, the purse's taken", () => {
    const l = coinsLayout(fork, PANEL);
    const state: State = { taken: {}, kept: [], supposed: [1, 4] };
    const { stamps } = coinsShownFigures(l, fork, state);
    const looks = stamps.map((stamp) => stamp.figures[0]?.look);
    // The purse's six, then the tray's five: the last is the fourth five, which the purse has not.
    expect(looks.slice(0, 6).filter((look) => look === "empty")).toHaveLength(4);
    expect(looks.slice(6)).toEqual(["coin", "coin", "coin", "coin", "asked"]);
    const parts = coinsPartsOf(l, fork, state, "en");
    const part = (id: string) => parts.find((p) => p.id === id);
    expect(part("tray")?.look).toBe("10, 5, 5, 5, 5");
    expect(part("tray.5")).toMatchObject({ label: "5", look: "not there" });
    expect(part("tray.4")).toMatchObject({ label: "5", look: "" });
    expect(part("tray.6")?.label).toBe("empty");
    expect(coinsPartsOf(l, fork, state, "ru").find((p) => p.id === "tray.5")?.look).toBe(
      "такой монеты нет",
    );
  });

  test("a line supposed that stands in the table already is ringed there, and no other is", () => {
    const l = coinsLayout(fork, PANEL);
    const rings = (supposed: readonly number[]) =>
      coinsShownFigures(l, fork, {
        kept: [
          [3, 0],
          [2, 2],
        ],
        supposed,
      }).figures.filter((f) => f.look === "option-chosen");
    const [ring] = rings([2, 2]);
    const way = l.table?.lines[1]?.box as Box;
    expect(ring?.el === "rect" && within(way, ring)).toBe(true);
    expect(rings([1, 4])).toEqual([]);
  });
});

describe("the button that keeps a payment", () => {
  const targetOf = (scene: Scene, state: State) =>
    coinTargets(coinsLayout(scene, PANEL), scene, state).find((t) => t.id === "keep");

  test("takes a tap once a coin lies in the tray, whatever it makes, and none before", () => {
    expect(targetOf(key, {})).toBeUndefined();
    expect(targetOf(key, { taken: { strip: [10] } })).toMatchObject({ move: { keep: true } });
    expect(targetOf(fork, { supposed: [1, 4] })).toBeUndefined();
    const hosted = coinsLayout(key, PANEL, [], [], true);
    expect(coinTargets(hosted, key, { taken: { strip: [10] } }).some((t) => t.id === "keep")).toBe(
      false,
    );
  });

  test("says the line the way becomes, or the one it repeats", () => {
    const kept = [
      [4, 0],
      [2, 4],
    ];
    expect(targetOf(key, { kept, taken: { strip: [10, 10, 10, 5, 5] } })?.said).toBe("way-2");
    expect(targetOf(key, { kept, taken: { strip: [10, 10, 5, 5, 5, 5] } })?.said).toBe("way-2");
    expect(targetOf(key, { kept, taken: { strip: [10, 10, 10, 10] } })?.said).toBe("way-1");
    const target = targetOf(key, { taken: { strip: [10, 10, 10, 10] } });
    const parts = coinsPartsOf(coinsLayout(key, PANEL), key, { kept: [[4, 0]] }, "ru");
    expect(target && tapSaid(target, parts)).toBe("способ 1, 10: 4, 5: 0");
  });

  test("is what a step's tap marks; a line supposed marks none", () => {
    expect(movedParts({ move: { keep: true } }, key)).toEqual(["keep"]);
    expect(movedParts({ move: { suppose: [1, 4] } }, fork)).toEqual([]);
  });

  test("keeps a finger's reach clear of the tray over it", () => {
    const l = coinsLayout(key, PANEL);
    const state: State = { taken: { strip: [10] } };
    const reach = reachOf(l, key, state).find((t) => t.id === "keep")?.box as Box;
    expect(reach.y).toBeGreaterThanOrEqual(bottom(l.tray as Box) - 0.01);
    expect(right(reach)).toBeLessThanOrEqual((l.table?.box.x ?? 0) + 0.01);
  });

  test("says why the rules kept nothing, and only what a tap may bring", () => {
    expect(keepRefused("not-price", "en")).toBe("That is not the price. Count the tray again.");
    expect(keepRefused("kept", "ru")).toBe("Такой способ уже записан.");
    expect(keepRefused("failed", "en")).toBe("");
    expect(keepWords("ru")).toEqual([
      "Это не цена. Пересчитай лоток.",
      "Такой способ уже записан.",
    ]);
  });
});

describe("the solver's showings of the ways", () => {
  const state: State = { kept: [[3, 2]] };

  test("lay each way the table lacks on its lines under those kept, in green", () => {
    const showing = surely(coinWaysShown(key, state, unasked));
    expect(showing).toEqual({
      ...NOTHING,
      lines: [
        [4, 0],
        [2, 4],
        [1, 6],
        [0, 8],
      ],
    });
    const l = coinsLayout(key, PANEL);
    const { figures, stamps } = coinsShownLaid(l, key, state, showing);
    expect(stamps).toEqual([]);
    expect(textOf(figures, "way-cell shown")).toEqual(["4", "0", "2", "4", "1", "6", "0", "8"]);
    const second = l.table?.lines[1]?.box as Box;
    const first = figures[0];
    expect(first?.el === "text" && first.y > second.y && first.y < bottom(second)).toBe(true);
    const parts = coinsPartsOf(l, key, state, "en");
    const said = coinsShownSaid(l, key, state, parts, showing, "en");
    const look = (id: string) => said.find((p) => p.id === id)?.look;
    expect(look("way-1")).toBe("10: 3, 5: 2");
    expect(look("way-2")).toBe("answer 10: 4, 5: 0");
    expect(look("way-6")).toBe("empty");
  });

  test("the answer rings the option of the count beside them, and alone once every way is kept", () => {
    const showing = surely(coinsAnswer(key, state, unasked));
    expect(showing.framed).toEqual(["option-5"]);
    expect(showing.lines).toHaveLength(4);
    const whole: State = { kept: key.payments };
    expect(coinWaysShown(key, whole, unasked)).toBe("no-ways");
    expect(coinsAnswer(key, whole, unasked)).toEqual({ ...NOTHING, framed: ["option-5"] });
    const plain: State = { kept: hundred.payments };
    expect(coinsAnswer(hundred, plain, unasked)).toBe("no-ways");
  });

  test("with no table each way is a row of coins under the options, six at most", () => {
    const showing = surely(coinWaysShown(riddle, {}, unasked));
    expect(showing.rows).toEqual([
      [20, 20, 10],
      [20, 10, 10, 10],
      [10, 10, 10, 10, 10],
    ]);
    expect(surely(coinsAnswer(riddle, {}, unasked)).framed).toEqual(["option-3"]);
    const many = sceneOf({
      coins: { strip: [10, 5] },
      goal: { coins: { ask: "ways", price: 60 } },
    });
    expect(many.payments).toHaveLength(7);
    expect(coinWaysShown(many, {}, unasked)).toBe("too-many");
  });

  test("a later showing's lines stand in place of the one before, and stay where it lays none", () => {
    const ways = surely(coinWaysShown(key, state, unasked));
    expect(joined(ways, NOTHING).lines).toEqual(ways.lines);
    expect(joined(NOTHING, ways).lines).toEqual(ways.lines);
  });
});
