// What a lesson's step hides of the panel of balance, by the IDs of the kind's parts: an option, the
// options whole, the row of the chain, and on rows a number among the options and the box whole. A part
// hidden is not drawn and takes no tap; every part shown lies where it lies with nothing hidden; and
// what is hidden at the bottom with nothing shown under it takes no room, so the panel ends above it.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import type { Scene } from "../../kinds/balance/kind.ts";
import { parts } from "../../kinds/balance/parts.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import type { Drawn } from "../line/shapes.ts";
import { tap, targets } from "./gesture.ts";
import { type Layout, layout, panelParts, SIZES } from "./layout.ts";

const widths = [306, PAGE_WIDTH, 1024];

const named = (file: string): Scene => {
  const url = new URL(`../../kinds/balance/vectors/${file}.json`, import.meta.url);
  const r = balance.read((JSON.parse(readFileSync(url, "utf8")) as { scene: unknown }).scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const key = named("balance-lesson-key");
const riddle = named("balance-lesson-riddle");
const sums = named("shape-sums-lesson-key");

const boxes = (scene: Scene, l: Layout) =>
  new Map(panelParts(scene, l, "en").map((p) => [p.id, p.box]));

/** Every part shown lies where it lies with nothing hidden, and the panel reports the kind's parts. */
function unmoved(scene: Scene, width: number, hidden: readonly string[]): Layout {
  const all = boxes(scene, layout(scene, width, "en"));
  const l = layout(scene, width, "en", hidden);
  const shown = panelParts(scene, l, "en");
  for (const part of shown) expect(part.box, part.id).toEqual(all.get(part.id));
  expect(shown.map((p) => p.id)).toEqual(parts(scene, hidden).map((p) => p.id));
  return l;
}

const at = (figures: readonly Drawn[], look: string, box: Box) =>
  figures.some(
    (f) =>
      f.el === "rect" && f.look === look && f.x === box.x && f.y === box.y && f.width === box.width,
  );
const centre = (b: Box) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });

describe("an option a step hides", () => {
  test("is not drawn and takes no tap, its room empty, the panel as high", () => {
    for (const width of widths) {
      const full = layout(riddle, width, "en");
      const pill = boxes(riddle, full).get("option-bus") as Box;
      const l = unmoved(riddle, width, ["option-bus"]);
      expect(l.height).toBe(full.height);
      expect(at(full.figures, "pill", pill)).toBe(true);
      expect(at(l.figures, "pill", pill)).toBe(false);
      expect(l.options.map((o) => o.id)).not.toContain("option-bus");
      expect(targets(riddle, l).map((t) => t.id)).not.toContain("option-bus");
      expect(tap(riddle, l, centre(pill), centre(pill), null)).toBeUndefined();
    }
  });

  test("on the last line, every one of it, takes no room where nothing is shown under it", () => {
    const words = ["option-same", "option-untold"];
    for (const width of widths) {
      const full = layout(riddle, width, "en");
      const l = unmoved(riddle, width, words);
      expect(l.height).toBeLessThan(full.height);
      const last = Math.max(...l.options.map((o) => o.box.y + o.box.height));
      expect(l.height).toBe(last + SIZES[l.device].bottom);
    }
  });

  test("takes no room outside a lesson, every one of it hidden, the row of the chain under the balances", () => {
    const every = parts(key)
      .map((p) => p.id)
      .filter((id) => id.startsWith("option-"));
    expect(every).toHaveLength(key.options.length);
    for (const width of widths) {
      const kept = layout(key, width, "en", every);
      const l = layout(key, width, "en", every, undefined, true);
      expect(l.options).toEqual([]);
      expect(l.figures.some((f) => f.look === "hair")).toBe(false);
      expect(l.row?.box.y).toBeLessThan(kept.row?.box.y ?? 0);
      expect(l.height).toBeLessThan(kept.height);
    }
  });

  test("keeps its room where the row of the chain is shown under it, so the row does not move", () => {
    const all = parts(key)
      .filter((p) => p.of === "option")
      .map((p) => p.id);
    for (const width of widths) {
      const full = layout(key, width, "en");
      for (const hidden of [["option-same", "option-untold"], all]) {
        const l = unmoved(key, width, hidden);
        expect(l.height).toBe(full.height);
        expect(l.row).toEqual(full.row);
      }
      // Every option hidden: no pill is drawn, nor the hairline above them; their room stays.
      const none = layout(key, width, "en", all);
      expect(none.options).toEqual([]);
      expect(none.figures.some((f) => f.look === "pill")).toBe(false);
      expect(none.figures.some((f) => f.look === "hair")).toBe(false);
    }
  });

  test("every one, with the row hidden too, takes no room nor its hairline: the panel ends under the balances", () => {
    const all = [
      ...parts(key)
        .filter((p) => p.of === "option")
        .map((p) => p.id),
      "order-1",
    ];
    for (const width of widths) {
      const rowHidden = layout(key, width, "en", ["order-1"]);
      const l = unmoved(key, width, all);
      expect(l.height).toBeLessThan(rowHidden.height);
      expect(l.options).toEqual([]);
      expect(l.row).toBeNull();
      expect(l.figures.some((f) => f.look === "hair" || f.look === "pill")).toBe(false);
      const balances = Math.max(...l.balances.map((b) => b.box.y + b.box.height));
      expect(l.height).toBe(balances + SIZES[l.device].bottom);
      expect(targets(key, l)).toEqual([]);
    }
  });

  test("hides nothing by an ID of no option", () => {
    const full = layout(key, 306, "en");
    expect(layout(key, 306, "en", ["option-kite", "box", "number-3"])).toEqual(full);
  });
});

describe("a number among the options a step hides", () => {
  test("is not drawn and takes no tap, its room empty among those shown", () => {
    for (const width of widths) {
      const full = layout(sums, width, "en");
      const pill = boxes(sums, full).get("number-7") as Box;
      const l = unmoved(sums, width, ["number-7"]);
      expect(l.height).toBe(full.height);
      expect(at(full.figures, "pill", pill)).toBe(true);
      expect(at(l.figures, "pill", pill)).toBe(false);
      expect(l.figures.some((f) => f.el === "text" && f.text === "7")).toBe(false);
      expect(targets(sums, l).map((t) => t.id)).not.toContain("number-7");
      expect(tap(sums, l, centre(pill), centre(pill), null)).toBeUndefined();
    }
  });

  test("every one: the box goes whole, its hairline too, and the panel ends under the rows", () => {
    const all = sums.box.map((n) => `number-${n}`);
    for (const width of widths) {
      const full = layout(sums, width, "en");
      const l = unmoved(sums, width, all);
      expect(l.rows?.numbers).toEqual([]);
      expect(l.figures.some((f) => f.look === "hair" || f.look === "pill")).toBe(false);
      const rows = l.rows?.rows ?? [];
      const last = Math.max(...rows.map((r) => r.box.y + r.box.height));
      expect(l.height).toBeLessThan(full.height);
      expect(l.height).toBe(last + (l.rows?.sizes.bottom ?? 0));
    }
  });

  test("on a last line hidden whole takes no room, where the box wraps", () => {
    const full = layout(sums, 120, "en");
    const ys = [...new Set(full.rows?.numbers.map((n) => n.box.y))];
    expect(ys.length).toBeGreaterThan(1);
    const lastLine = (full.rows?.numbers ?? [])
      .filter((n) => n.box.y === ys.at(-1))
      .map((n) => n.id);
    const l = unmoved(sums, 120, lastLine);
    expect(l.height).toBe(full.height - (ys.at(-1) as number) + (ys.at(-2) as number));
  });
});
