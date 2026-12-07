// Each holder a kind lays, drawn within its box by figures its own look paints: the cards', the
// bars' and the bags of boxes alike, a tree's trunk inside the box below its crown, a pen's rails
// between its posts, and a fence whose planks cover its box with a "?" in its middle.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { holders as barsHolders } from "../kinds/bars/scene.ts";
import { looks as bagLooks } from "../kinds/boxes/scene.ts";
import { holders as cardsHolders } from "../kinds/cards/scene.ts";
import { holderLooks } from "../kinds/tree/coins.ts";
import { type Holder, holderFigures } from "./holders.ts";
import { bounds } from "./line/shapes.ts";

const coinHolders = holderLooks.filter(
  (look): look is Exclude<typeof look, "none"> => look !== "none",
);
const every: readonly Holder[] = [
  ...new Set<Holder>([...cardsHolders, ...barsHolders, ...bagLooks, ...coinHolders]),
];
const box = { x: 10, y: 20, width: 120, height: 70 };
const sizes = { edge: 5, trunk: 10 };

describe("a holder", () => {
  test("of none draws no figure", () => {
    expect(holderFigures(null, box, sizes)).toEqual([]);
  });

  test("of each kind's list lies within its box, painted by its own looks", () => {
    for (const holder of every) {
      for (const at of [
        box,
        { x: 0, y: 0, width: 32, height: 32 },
        { x: 0, y: 0, width: 10, height: 5 },
      ]) {
        const figures = holderFigures(holder, at, { edge: 3, trunk: 6 });
        expect(figures.length, holder).toBeGreaterThan(0);
        for (const f of figures) {
          expect(f.look === `h-${holder}` || f.look.startsWith(`h-${holder}-`), f.look).toBe(true);
          const b = bounds(f);
          expect(b.x0, `${holder} ${f.look}`).toBeGreaterThanOrEqual(at.x - 0.05);
          expect(b.y0, `${holder} ${f.look}`).toBeGreaterThanOrEqual(at.y - 0.05);
          expect(b.x1, `${holder} ${f.look}`).toBeLessThanOrEqual(at.x + at.width + 0.05);
          expect(b.y1, `${holder} ${f.look}`).toBeLessThanOrEqual(at.y + at.height + 0.05);
        }
      }
    }
  });

  test("has every look it names painted in either theme", () => {
    const css = readFileSync(new URL("./holders.css", import.meta.url), "utf8");
    const [light, dark] = css.split(':root[data-theme="dark"]');
    for (const holder of every)
      for (const f of holderFigures(holder, box, sizes)) {
        expect(css, f.look).toContain(`.holder .${f.look} {`);
        expect(light, f.look).toContain(`--${f.look}:`);
        expect(dark, f.look).toContain(`--${f.look}:`);
      }
  });

  test("of a tree keeps its trunk inside the box, below its crown", () => {
    const crown = holderFigures("tree", box, sizes).find((f) => f.look === "h-tree");
    expect(crown?.el === "rect" && crown.height).toBe(box.height - sizes.trunk);
  });

  test("of a pen lays two rails across between its two posts", () => {
    const edges = holderFigures("pen", box, sizes).filter((f) => f.look === "h-pen-edge");
    const across = edges.filter((f) => f.el === "rect" && f.width === box.width);
    const posts = edges.filter((f) => f.el === "rect" && f.height === box.height);
    expect([across.length, posts.length]).toEqual([2, 2]);
  });

  test("of a fence covers its box with planks, two rails and its ? in the middle", () => {
    const figures = holderFigures("fence", box, sizes);
    const planks = figures.find((f) => f.look === "h-fence");
    expect(planks?.el === "path" && planks.d.split("M").length - 1).toBe(6);
    expect(planks && bounds(planks)).toEqual({
      x0: box.x,
      y0: box.y,
      x1: box.x + box.width,
      y1: box.y + box.height,
    });
    expect(figures.filter((f) => f.look === "h-fence-edge")).toHaveLength(2);
    const ask = figures.find((f) => f.look === "h-fence-ask");
    expect(ask?.el === "text" && [ask.text, ask.x]).toEqual(["?", box.x + box.width / 2]);
    const narrow = holderFigures("fence", { x: 0, y: 0, width: 8, height: 40 }, sizes)[0];
    expect(narrow?.el === "path" && narrow.d.split("M").length - 1).toBe(2);
  });

  test("of coins keeps the box's middle for its coins, its frame's details along top and bottom", () => {
    const coins = { x: 10, y: 20, width: 216, height: 80 };
    const middle = (look: string, figures: ReturnType<typeof holderFigures>) =>
      figures.filter((f) => f.look === look).map(bounds);
    const hand = holderFigures("hand", coins, sizes);
    const fingers = middle("h-hand-edge", hand).filter((b) => b.y0 === coins.y);
    expect(fingers).toHaveLength(4);
    const [palm] = middle("h-hand", hand);
    expect(palm?.y1).toBe(coins.y + coins.height);
    expect(palm && palm.y0 - coins.y).toBeLessThanOrEqual(coins.height / 4);
    const purse = holderFigures("purse", coins, sizes);
    const knobs = purse.filter((f) => f.el === "circle");
    expect(knobs.map((k) => k.el === "circle" && k.cx - (coins.x + coins.width / 2))).toEqual([
      -6, 6,
    ]);
    const piggy = holderFigures("piggy", coins, sizes);
    const [snout] = middle("h-piggy-edge", piggy);
    expect(snout?.x1).toBe(coins.x + coins.width);
    expect(middle("h-piggy-slot", piggy)).toHaveLength(1);
    expect(piggy.filter((f) => f.el === "path")).toHaveLength(2);
  });
});
