// What a lesson's step hides of the panel of tree, by the IDs of the kind's parts: an option, and the
// options whole, in the mode of ways and of coins. An option hidden is not drawn and takes no tap;
// every part shown lies where it lies with nothing hidden; and the options' last lines hidden whole
// take no room where nothing is laid under them — on coins the rows of the ways to pay a showing
// lays under them keep their place, so the options keep their room there.
import { describe, expect, test } from "vitest";
import type { Scene } from "../../kinds/tree/kind.ts";
import { parts } from "../../kinds/tree/parts.ts";
import type { Box } from "../frame.ts";
import { tapIn } from "../panel.ts";
import { COIN_SIZES, coinsLayout } from "./coinsLayout.ts";
import { reachOf } from "./gesture.ts";
import { SIZES } from "./layout.ts";
import { laidFor, partsAt, type TreeLayout } from "./modes.ts";
import { named, namedCoins, WIDTHS } from "./vectors.fixture.ts";

const laid = (scene: Scene, width: number, hidden: readonly string[] = []): TreeLayout =>
  laidFor(scene, width, {}, [], hidden);
const centre = (b: Box) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
const optionsOf = (scene: Scene) => (scene.options ?? []).map((o) => `option-${o.id}`);

/** Every part shown lies where it lies with nothing hidden, and the panel reports the kind's parts. */
function unmoved(scene: Scene, width: number, hidden: readonly string[]): TreeLayout {
  const all = new Map(partsAt(laid(scene, width), scene, {}, "en").map((p) => [p.id, p.box]));
  const l = laid(scene, width, hidden);
  const shown = partsAt(l, scene, {}, "en");
  for (const part of shown) expect(part.box, part.id).toEqual(all.get(part.id));
  expect(shown.map((p) => p.id)).toEqual(parts(scene, hidden).map((p) => p.id));
  return l;
}

const modes = [
  ["ways", named("tree-lesson-key")],
  ["coins", namedCoins("tree-coins-key")],
] as const;

describe("the parts of the kind a step hides", () => {
  test.each(modes)("in %s lose an option named, and every option once each is", (_m, scene) => {
    const ids = parts(scene).map((p) => p.id);
    const all = optionsOf(scene);
    expect(all.length).toBeGreaterThan(1);
    const one = all[1] as string;
    expect(parts(scene, [one]).map((p) => p.id)).toEqual(ids.filter((id) => id !== one));
    expect(parts(scene, all).map((p) => p.id)).toEqual(
      ids.filter((id) => !id.startsWith("option-")),
    );
    // An ID of no option, or of a part of the kind no step hides, hides nothing.
    expect(parts(scene, ["option-99", "box", "root", "tray", "tray.1"])).toEqual(parts(scene));
  });
});

describe("an option a step hides", () => {
  test.each(modes)("in %s is not drawn and takes no tap, its room empty", (_m, scene) => {
    const id = optionsOf(scene)[1] as string;
    for (const width of WIDTHS) {
      const full = laid(scene, width);
      const pill = full.options.find((o) => `option-${o.option.id}` === id)?.box as Box;
      const l = unmoved(scene, width, [id]);
      expect(l.height).toBe(full.height);
      const count = (look: string) => l.figures.filter((f) => f.look === look).length;
      expect(count("option")).toBe(full.options.length - 1);
      expect(count("option-face")).toBe(full.options.length - 1);
      expect(l.figures.some((f) => f.look === "option" && "x" in f && f.x === pill.x)).toBe(false);
      expect(reachOf(l, scene, {}).map((t) => t.id)).not.toContain(id);
      expect(tapIn(reachOf(l, scene, {}), centre(pill), centre(pill))).toBeUndefined();
    }
  });

  test.each(modes)("in %s, every one, takes no room: the panel ends above them", (mode, scene) => {
    for (const width of WIDTHS) {
      const full = laid(scene, width);
      const l = unmoved(scene, width, optionsOf(scene));
      expect(l.options).toEqual([]);
      expect(l.figures.some((f) => f.look === "option" || f.look === "option-face")).toBe(false);
      expect(reachOf(l, scene, {}).some((t) => t.id.startsWith("option-"))).toBe(false);
      const top = Math.min(...full.options.map((o) => o.box.y)) - SIZES[full.device].option.above;
      const below = (mode === "coins" ? COIN_SIZES : SIZES)[full.device].top;
      expect(l.height).toBe(top + below);
    }
  });

  test("on coins keep their room over the rows of the ways to pay a showing lays", () => {
    const scene = namedCoins("tree-coins-key");
    for (const width of WIDTHS) {
      const full = coinsLayout(scene, width, [3, 2]);
      const hidden = coinsLayout(scene, width, [3, 2], optionsOf(scene));
      expect(hidden.options).toEqual([]);
      expect(hidden.rows).toEqual(full.rows);
      expect(hidden.ways).toEqual(full.ways);
      expect(hidden.height).toBe(full.height);
      // With no row laid under them they take none.
      expect(coinsLayout(scene, width, [], optionsOf(scene)).height).toBeLessThan(
        coinsLayout(scene, width).height,
      );
    }
  });

  test("on the last line, every one of it, takes no room, where the options run to two lines", () => {
    const scene = named("tree-lesson-key");
    const narrow = laid(scene, 120);
    const ys = [...new Set(narrow.options.map((o) => o.box.y))];
    expect(ys.length).toBeGreaterThan(1);
    const last = narrow.options
      .filter((o) => o.box.y === ys.at(-1))
      .map((o) => `option-${o.option.id}`);
    const l = unmoved(scene, 120, last);
    expect(l.height).toBe(narrow.height - ((ys.at(-1) as number) - (ys.at(-2) as number)));
  });
});
