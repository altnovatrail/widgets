// Each holder a kind lays, drawn within its box by figures its own look paints: the cards' and the
// bars' alike, a tree's trunk inside the box below its crown, a pen's rails between its posts, and
// a fence whose planks cover its box with a "?" in its middle.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { holders as barsHolders } from "../kinds/bars/scene.ts";
import { holders as cardsHolders } from "../kinds/cards/scene.ts";
import { type Holder, holderFigures } from "./holders.ts";
import { bounds } from "./line/shapes.ts";

const every: readonly Holder[] = [...new Set<Holder>([...cardsHolders, ...barsHolders])];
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
});
