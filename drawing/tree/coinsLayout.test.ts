// The layout of a scene of coins at the brief's sizes, on a phone's panel and on an iPad: the shelf
// and its tags, the holders side by side and in lines, their coins in balanced lines clear of their
// frames' details, the strip, the tray of eight in 298 and the room of its counts where it counts on
// from the price, the options; and every vector of the mode
// at every width, every part within the panel and none overlapping another.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Scene } from "../../kinds/tree/kind.ts";
import type { Box } from "../frame.ts";
import { bounds, type Drawn } from "../line/shapes.ts";
import {
  balanced,
  COIN_SIZES,
  type CoinsLayout,
  coinsLayout,
  type LaidHolder,
} from "./coinsLayout.ts";
import { TARGET } from "./layout.ts";
import {
  coinVectors,
  NARROW,
  namedCoins,
  overlap,
  PANEL,
  sceneOf,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const holder = (l: CoinsLayout, id: string): LaidHolder => {
  const laid = l.holders.find((h) => h.holder.id === id);
  if (laid === undefined) throw new Error(`no holder ${id}`);
  return laid;
};

const right = (b: Box): number => b.x + b.width;
const bottom = (b: Box): number => b.y + b.height;

const boxOf = (f: Drawn): Box => {
  const b = bounds(f);
  return { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
};

/** The heights of a holder's lines of coins, top to bottom, by how many coins each holds. */
const lines = (h: LaidHolder): number[] => {
  const ys = [...new Set(h.coins.map((c) => c.box.y))];
  return ys.map((y) => h.coins.filter((c) => c.box.y === y).length);
};

/** A purse of twenty, six goods and a tray of eight: the most the scene holds of each. */
const purseOfTwenty = sceneOf({
  coins: {
    holders: [
      {
        id: "purse",
        look: "purse",
        coins: [5, 5, 5, 5, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1],
      },
    ],
    goods: ["boat", "car", "kite", "drum", "book", "robot"].map((picture, i) => ({
      id: picture,
      picture,
      price: 6 + i,
    })),
    tray: 8,
  },
  moves: ["take"],
});

/** Four holders of each look with their most coins, labelled. */
const fullOf = (look: string, count: number): Scene =>
  sceneOf({
    coins: {
      holders: ["A", "B", "C", "D"].map((id) => ({
        id,
        look,
        label: id,
        coins: Array.from({ length: count }, (_, i) => [20, 10, 5, 2, 1][i % 5]),
      })),
    },
  });
const full = [fullOf("hand", 6), fullOf("purse", 20), fullOf("piggy", 12), fullOf("none", 20)];

/**
 * Whether a disc lies within a rectangle with round corners, to a slack: its centre within the
 * rectangle drawn in by the disc's radius, whose corners are the rest of the radius, or square.
 */
function inRounded(
  cx: number,
  cy: number,
  r: number,
  rect: { x: number; y: number; width: number; height: number; rx: number },
): boolean {
  const { x, y, width, height, rx } = rect;
  if (cx - r < x - 0.01 || cx + r > x + width + 0.01) return false;
  if (cy - r < y - 0.01 || cy + r > y + height + 0.01) return false;
  const rest = Math.max(rx - r, 0);
  const core = r + rest;
  const nx = Math.min(Math.max(cx, x + core), x + width - core);
  const ny = Math.min(Math.max(cy, y + core), y + height - core);
  return Math.hypot(cx - nx, cy - ny) <= rest + 0.01;
}

/** The body a holder's coins lie on, and the details drawn over it, by the look's figures. */
function frameParts(h: LaidHolder): { body: Drawn | undefined; over: Drawn[] } {
  const f = h.figures;
  switch (h.holder.look) {
    case "hand":
      return {
        body: f.find((d) => d.look === "h-hand"),
        // The fingers along the top, as far as the palm laid over them; the thumb lies behind the
        // palm but for its tip at the left.
        over: f.flatMap((d) => {
          const palm = f.find((p) => p.look === "h-hand");
          if (d.look !== "h-hand-edge" || d.el !== "rect" || d.y !== h.frame.y) return [];
          return palm?.el === "rect" ? [{ ...d, height: palm.y - d.y }] : [d];
        }),
      };
    case "purse":
      return {
        body: f.find((d) => d.look === "h-purse"),
        over: f.filter((d) => d.look === "h-purse-edge"),
      };
    case "piggy":
      return {
        body: f.find((d) => d.look === "h-piggy" && d.el === "rect" && d.rx > 1),
        over: f.filter((d) => d.look === "h-piggy-edge" || d.look === "h-piggy-slot"),
      };
    default:
      return { body: undefined, over: [] };
  }
}

/** Every coin's disc of a holder within its frame's body and clear of the details over it. */
function clearOfFrame(h: LaidHolder, at: string): void {
  const { body, over } = frameParts(h);
  for (const c of h.coins) {
    const where = `${at} ${c.id}`;
    expect(within(c.box, h.frame), where).toBe(true);
    // The disc of 10, 20 and 50 fills the coin's box; the others are smaller about its middle.
    const r = c.box.width / 2;
    const cx = c.box.x + r;
    const cy = c.box.y + r;
    if (body !== undefined && body.el === "rect")
      expect(inRounded(cx, cy, r, body), where).toBe(true);
    for (const d of over) expect(overlap(boxOf(d), c.box), `${where} ${d.look}`).toBe(false);
  }
}

describe("a good's tag", () => {
  test.each(WIDTHS)("keeps its hole clear of a price of one to four figures at %d", (width) => {
    for (const price of [8, 36, 100, 888, 1000]) {
      const goods = [{ id: "car", picture: "car", price }];
      const holders = [{ id: "ravi", look: "hand", coins: [50, 50] }];
      const l = coinsLayout(sceneOf({ coins: { holders, goods } }), width);
      const tag = l.goods[0]?.tag as { x: number; width: number };
      const seen = (look: string) => bounds(l.figures.find((f) => f.look === look) as Drawn);
      const [hole, face] = [seen("tag-hole"), seen("tag-face")];
      expect(hole.x0, String(price)).toBeGreaterThan(tag.x);
      expect(face.x0 - hole.x1, String(price)).toBeGreaterThan(3);
      expect(face.x1, String(price)).toBeLessThan(tag.x + tag.width - 3);
    }
  });
});

describe("the brief's sizes", () => {
  test("the key on a phone's panel: a coin 32 at 36, the good 44 with its tag 44 by 24, the tray's slots", () => {
    const l = coinsLayout(namedCoins("tree-coins-key"), PANEL);
    expect(l.device).toBe("phone");
    const purse = holder(l, "purse");
    expect(purse.coins.map((c) => c.id)).toEqual([1, 2, 3, 4, 5, 6].map((n) => `purse.${n}`));
    expect(lines(purse)).toEqual([6]);
    for (const c of purse.coins) expect(c.box).toMatchObject({ width: 32, height: 32 });
    expect(purse.coins.map((c) => c.box.x - (purse.coins[0]?.box.x ?? 0))).toEqual([
      0, 36, 72, 108, 144, 180,
    ]);
    const [boat] = l.goods;
    expect(boat?.box).toMatchObject({ width: 44, height: 44 });
    expect(boat?.tag).toMatchObject({ width: 44, height: 24 });
    expect(boat && boat.tag.y > boat.box.y + boat.box.height).toBe(true);
    expect(l.figures.some((f) => f.look === "shelf")).toBe(true);
    const face = l.figures.find((f) => f.look === "tag-face");
    expect(face?.el === "text" && face.text).toBe("8");
    // The tag's hole in its cut end, clear of the price.
    const hole = l.figures.find((f) => f.look === "tag-hole");
    expect(hole && bounds(hole).x1).toBeLessThan((boat?.tag.x ?? 0) + 12);
    // The shelf over the holder, the holder over the hairline, the tray, then the options.
    expect(boat && boat.tag.y + boat.tag.height < purse.box.y).toBe(true);
    const rule = l.figures.find((f) => f.look === "rule");
    expect(rule && boxOf(rule).y > bottom(purse.box)).toBe(true);
    expect(l.slots.map((s) => s.x - (l.slots[0]?.x ?? 0))).toEqual([0, 36, 72, 108, 144, 180]);
    for (const s of l.slots) expect(s).toMatchObject({ width: 32, height: 32 });
    expect(l.slots.every((s) => within(s, l.tray as Box))).toBe(true);
    for (const o of l.options) expect(o.box.height).toBe(36);
    expect((l.options[0]?.box.y ?? 0) > bottom(l.tray as Box)).toBe(true);
  });

  test("a hand's six coins take 216 and a purse's line of seven 252", () => {
    const hand = holder(coinsLayout(namedCoins("coins-kite-fewest-from-hand"), PANEL), "hand");
    expect(lines(hand)).toEqual([6]);
    expect(right(hand.coins[5]?.box as Box) - (hand.coins[0]?.box.x ?? 0)).toBeCloseTo(216 - 4);
    const purse = holder(coinsLayout(namedCoins("coins-drum-fewest"), PANEL), "purse");
    expect(lines(purse)).toEqual([7]);
    expect(right(purse.coins[6]?.box as Box) - (purse.coins[0]?.box.x ?? 0)).toBeCloseTo(252 - 4);
  });

  test("four holders two by two, each at most 145 wide, three coins a line", () => {
    const l = coinsLayout(namedCoins("coins-four-purses-most"), PANEL);
    const [a, b, c, d] = ["A", "B", "C", "D"].map((id) => holder(l, id));
    expect(a?.box.y).toBe(b?.box.y);
    expect(c?.box.y).toBe(d?.box.y);
    expect((c?.box.y ?? 0) > (b?.box.y ?? 0) + (b?.box.height ?? 0)).toBe(true);
    for (const h of l.holders) expect(h.box.width).toBeLessThanOrEqual(145);
    expect(lines(c as LaidHolder)).toEqual([3, 2, 2]);
    expect(lines(d as LaidHolder)).toEqual([3]);
    // The label over its frame, within the holder's part.
    const label = l.figures.find((f) => f.look === "holder-label");
    expect(label?.el === "text" && label.text).toBe("A");
    expect(within(boxOf(label as Drawn), a?.box as Box, 1)).toBe(true);
  });

  test("the strip's kinds 44 apart, the tray of eight in 298", () => {
    const rocket = coinsLayout(namedCoins("coins-rocket-fewest-any"), PANEL);
    expect(rocket.holders).toEqual([]);
    expect(rocket.strip.map((k) => k.id)).toEqual(["strip-10", "strip-5", "strip-2", "strip-1"]);
    expect(rocket.strip.map((k) => k.box.x - (rocket.strip[0]?.box.x ?? 0))).toEqual([
      0, 44, 88, 132,
    ]);
    const eight = coinsLayout(namedCoins("coins-only-twos-and-fives"), PANEL);
    expect(eight.slots).toHaveLength(8);
    expect(right(eight.slots[7] as Box) - (eight.slots[0]?.x ?? 0)).toBe(288 - 4);
    const edge = COIN_SIZES.phone.edge;
    expect(
      within(eight.tray as Box, { x: edge, y: 0, width: PANEL - 2 * edge, height: eight.height }),
    ).toBe(true);
  });

  test("a tray that counts change on from the price keeps a count's room under each slot", () => {
    const drum = namedCoins("tree-coins-change-tray");
    const json = JSON.parse(
      readFileSync("kinds/tree/vectors/tree-coins-change-tray.json", "utf8"),
    ).scene;
    const options = ["4", "14"].map((id) => ({ id, label: id }));
    const told = sceneOf({ ...json, moves: ["choose"], options });
    for (const [width, size] of [
      [PANEL, COIN_SIZES.phone.count],
      [640, COIN_SIZES.ipad.count],
    ] as const) {
      const l = coinsLayout(drum, width);
      expect(l.counts).toHaveLength(6);
      for (const [i, c] of l.counts.entries()) {
        const slot = l.slots[i] as Box;
        expect(c).toEqual({
          x: slot.x,
          y: bottom(l.tray as Box) + size.gap,
          width: slot.width,
          height: size.size,
        });
        expect(within(c, { x: 0, y: 0, width, height: l.height })).toBe(true);
      }
      // A scene of change the learner only chooses on keeps no such room.
      const plain = coinsLayout(told, width);
      expect(plain.counts).toEqual([]);
      expect((plain.options[0]?.box.y ?? 0) + size.gap + size.size).toBe(
        coinsLayout(sceneOf({ ...json, moves: ["take", "choose"], options }), width).options[0]?.box
          .y,
      );
    }
    // Neither does a scene of the fewest coins, whose tray pays a price.
    expect(coinsLayout(namedCoins("tree-coins-key"), PANEL).counts).toEqual([]);
  });

  test("on an iPad: coins 48 at 54, the goods 64, the slots 48", () => {
    const l = coinsLayout(namedCoins("tree-coins-key"), 640);
    expect(l.device).toBe("ipad");
    const purse = holder(l, "purse");
    expect(purse.coins[0]?.box.width).toBe(48);
    expect((purse.coins[1]?.box.x ?? 0) - (purse.coins[0]?.box.x ?? 0)).toBe(54);
    expect(l.goods[0]?.box.width).toBe(64);
    expect(l.slots[0]?.width).toBe(48);
    expect((l.slots[1]?.x ?? 0) - (l.slots[0]?.x ?? 0)).toBe(54);
    expect(COIN_SIZES.ipad.coin).toBe(48);
  });

  test("a purse of twenty in lines of seven, six goods on two shelves", () => {
    const l = coinsLayout(purseOfTwenty, PANEL);
    expect(lines(holder(l, "purse"))).toEqual([7, 7, 6]);
    expect(new Set(l.goods.map((g) => g.box.y)).size).toBe(2);
    expect(l.figures.filter((f) => f.look === "shelf")).toHaveLength(2);
  });

  test("a scene with no tray lays no hairline, and its holders with no frame their coins alone", () => {
    const l = coinsLayout(
      sceneOf({ coins: { holders: [{ id: "A", look: "none", coins: [5, 2] }] } }),
      PANEL,
    );
    expect(l.tray).toBeNull();
    expect(l.slots).toEqual([]);
    expect(l.figures.some((f) => f.look === "rule")).toBe(false);
    expect(holder(l, "A").figures).toEqual([]);
  });

  test("a long label is written smaller to keep over its frame", () => {
    const l = coinsLayout(
      sceneOf({
        coins: {
          holders: [{ id: "A", look: "hand", label: "WWWWWWWWWWWWWWWWWWWWWWWW", coins: [5] }],
        },
      }),
      PANEL,
    );
    const label = l.figures.find((f) => f.look === "holder-label");
    expect(label?.el === "text" && label.size < COIN_SIZES.phone.holder.label).toBe(true);
  });

  test("holders in balanced lines: four of two coins two by two on a phone", () => {
    const l = coinsLayout(
      sceneOf({
        coins: {
          holders: ["A", "B", "C", "D"].map((id) => ({ id, look: "hand", coins: [5, 2] })),
        },
      }),
      PANEL,
    );
    expect(l.holders.map((h) => h.box.y)).toEqual([
      l.holders[0]?.box.y,
      l.holders[0]?.box.y,
      l.holders[2]?.box.y,
      l.holders[2]?.box.y,
    ]);
    expect(l.holders[2]?.box.y).toBeGreaterThan(l.holders[0]?.box.y ?? 0);
  });

  test("on a panel too narrow for a holder, its coins one a line", () => {
    const l = coinsLayout(namedCoins("coins-piggy-least"), 60);
    for (const h of l.holders) expect(lines(h).every((n) => n === 1)).toBe(true);
  });

  test("lines balanced, the longer first", () => {
    expect(balanced(20, 7)).toEqual([7, 7, 6]);
    expect(balanced(8, 7)).toEqual([4, 4]);
    expect(balanced(7, 3)).toEqual([3, 2, 2]);
    expect(balanced(6, 6)).toEqual([6]);
  });
});

describe("a panel narrower than the brief's phone", () => {
  const sides = (l: CoinsLayout) => l.slots.map((s) => s.width);

  test("holds the whole tray of eight in its frame, every slot alike, on Шкатулка of grade 3", () => {
    for (const width of NARROW) {
      const l = coinsLayout(namedCoins("coins-3-box"), width);
      const edge = COIN_SIZES.phone.edge;
      const at = String(width);
      expect(l.slots, at).toHaveLength(8);
      expect(l.tray?.x, at).toBeGreaterThanOrEqual(edge);
      expect(right(l.tray as Box), at).toBeLessThanOrEqual(width - edge + 0.01);
      for (const [i, s] of l.slots.entries()) {
        expect(within(s, l.tray as Box), `${at} ${i}`).toBe(true);
        expect(s.width, at).toBeCloseTo(l.slots[0]?.width as number);
        expect(
          l.slots.slice(i + 1).every((o) => !overlap(s, o)),
          at,
        ).toBe(true);
      }
      // A coin's number is some 0.4 of its side: 9 px and more on a sheet drawn back.
      expect(l.slots[0]?.width, at).toBeGreaterThan(22);
    }
  });

  test("shrinks the tray and the strip with the width, never by a jump, from the size of a phone's 298", () => {
    const six = sceneOf({
      coins: {
        goods: [{ id: "kite", picture: "kite", price: 9 }],
        strip: [50, 20, 10, 5, 2, 1],
        tray: 8,
      },
      moves: ["take"],
    });
    const at = (width: number) => coinsLayout(six, width);
    expect(sides(at(PANEL))).toEqual(Array(8).fill(32));
    for (let width = PANEL; width > 200; width--) {
      const [l, less] = [at(width), at(width - 1)];
      for (const [a, b] of [
        [l.slots[0], less.slots[0]],
        [l.slots[7], less.slots[7]],
        [l.strip[0]?.box, less.strip[0]?.box],
        [l.strip[5]?.box, less.strip[5]?.box],
      ] as [Box, Box][]) {
        expect(a.width - b.width, String(width)).toBeGreaterThanOrEqual(-0.001);
        expect(a.width - b.width, String(width)).toBeLessThan(0.2);
        expect(Math.abs(a.x - b.x), String(width)).toBeLessThan(1.01);
      }
      expect(Math.abs(l.height - less.height), String(width)).toBeLessThan(0.5);
      expect(within(less.strip[5]?.box as Box, { x: 4, y: 0, width: width - 9, height: 999 })).toBe(
        true,
      );
    }
  });

  test("writes the money counted on as much smaller as its slot", () => {
    const l = coinsLayout(namedCoins("tree-coins-change-tray"), 210);
    const share = (l.slots[0]?.width as number) / 32;
    expect(share).toBeLessThan(1);
    expect(l.counts[0]?.height).toBeCloseTo(12 * share);
    expect((l.options[0]?.box.y ?? l.height) > bottom(l.counts[0] as Box)).toBe(true);
  });
});

describe("the holders' frames", () => {
  test.each(full.map((scene) => [scene.coins?.holders[0]?.look, scene] as const))(
    "four of %s with their most coins keep every coin on the body and clear of its details",
    (look, scene) => {
      for (const width of WIDTHS) {
        const l = coinsLayout(scene, width);
        for (const h of l.holders) {
          clearOfFrame(h, `${look} ${width}`);
          expect(within(h.box, { x: 0, y: 0, width, height: l.height }), `${look} ${width}`).toBe(
            true,
          );
        }
      }
    },
  );

  test("the look of each figure is painted: the coins' own in the panel's look, a frame's in the holders'", () => {
    const style = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    const holders = readFileSync(new URL("../holders.css", import.meta.url), "utf8");
    expect(style).toContain('@import "../holders.css";');
    const l = coinsLayout(namedCoins("tree-coins-cases"), PANEL);
    const looks = new Set(
      [...coinsLayout(purseOfTwenty, PANEL).figures, ...l.figures].map((f) => f.look),
    );
    for (const look of looks) expect(style, look).toContain(`.${look} {`);
    for (const f of full.flatMap((s) => coinsLayout(s, PANEL).holders.flatMap((h) => h.figures)))
      expect(holders, f.look).toContain(`.holder .${f.look} {`);
  });
});

describe("every vector of the mode of coins", () => {
  test.each(coinVectors.map((v) => [v.file, v] as const))("%s at every width", (_, v) => {
    for (const width of WIDTHS) {
      const l = coinsLayout(v.scene, width);
      const panel: Box = { x: 0, y: 0, width, height: l.height };
      const at = `${v.file} ${width}`;
      const boxes: Box[] = [
        ...l.goods.flatMap((g) => [g.box, g.tag]),
        ...l.holders.map((h) => h.box),
        ...l.strip.map((k) => k.box),
        ...(l.tray === null ? [] : [l.tray]),
        ...(l.keep === null ? [] : [l.keep]),
        ...(l.table === null ? [] : [l.table.box]),
        ...l.options.map((o) => o.box),
      ];
      for (const [i, a] of boxes.entries()) {
        expect(within(a, panel), at).toBe(true);
        for (const b of boxes.slice(i + 1)) expect(overlap(a, b), at).toBe(false);
      }
      const coins = l.holders.flatMap((h) => h.coins);
      for (const [i, c] of coins.entries()) {
        expect(c.box.width, at).toBeGreaterThanOrEqual(TARGET);
        for (const d of coins.slice(i + 1)) expect(overlap(c.box, d.box), at).toBe(false);
      }
      for (const h of l.holders) clearOfFrame(h, at);
      for (const f of [...l.figures, ...l.holders.flatMap((h) => h.figures)])
        expect(within(boxOf(f), panel, 1), `${at} ${f.look}`).toBe(true);
      for (const s of l.stamps) expect(within(s.box, panel, 1), at).toBe(true);
      // Each coin of the scene laid once, in its holder, by its place.
      for (const h of l.holders)
        expect(
          h.coins.map((c) => c.coin),
          at,
        ).toEqual([...h.holder.coins]);
    }
  });
});
