// What a lesson's step hides on the panel of sums: of a wall or a magic figure, the row of options whole or a
// card of it, the box whole once every card is; of a target, an option. The kind's parts without
// them; every part shown where it lies with nothing hidden; the box or the options, laid last,
// taking no room once hidden whole, nor their last line once hidden whole; and no hairline, card,
// pill or tap of a part hidden.
import { describe, expect, test } from "vitest";
import { sums } from "../../kinds/sums/index.ts";
import type { Scene } from "../../kinds/sums/kind.ts";
import { parts } from "../../kinds/sums/parts.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { targets } from "./gesture.ts";
import { type Layout, panelLayout } from "./layout.ts";
import { partsOf, shownFigures } from "./shown.ts";
import { targetParts } from "./targetShown.ts";
import { named, PANEL, sceneOf, targetVectors, vectors, WIDTHS } from "./vectors.fixture.ts";

const key = named("sums-key");
const fork = named("sums-fork");
const darts = named("number-puzzles-darts-score");
const ids = (scene: Scene, hidden: readonly string[] = []) => parts(scene, hidden).map((p) => p.id);
const rules = (l: Layout) => l.figures.filter((f) => f.look === "rule").length;

/** The parts the panel reports at the scene's start with the step's hidden parts. */
function reported(scene: Scene, width: number, hidden: readonly string[] = []) {
  const l = panelLayout(scene, width, hidden);
  const state = sums.start(scene);
  return l.target === null
    ? partsOf(l, scene, state, "en")
    : targetParts(l.target, scene, state, "en");
}

/** Every part the panel lays with the step's hidden parts, against its box with none hidden. */
function expectStill(scene: Scene, width: number, hidden: readonly string[]): string[] {
  const all = new Map(reported(scene, width).map((p) => [p.id, p.box]));
  const shown = reported(scene, width, hidden);
  for (const part of shown) {
    if (part.id === "box") continue;
    expect(part.box, `${part.id} at ${width}`).toEqual(all.get(part.id));
  }
  return shown.map((p) => p.id);
}

describe("the parts a step hides", () => {
  test("are the row of options whole, each card alone, and the box once every card is", () => {
    const all = ids(fork);
    const box = ["box", "box-3", "box-4", "box-6"];
    const without = (...gone: string[]) => all.filter((id) => !gone.includes(id));
    expect(ids(fork, ["box"])).toEqual(without(...box));
    expect(ids(fork, ["box-4"])).toEqual(without("box-4"));
    expect(ids(fork, ["box-3", "box-4", "box-6"])).toEqual(without(...box));
    // A second card of a number hides by its own name.
    const twice = sceneOf({
      wall: [[15], [null, null], [2, "?", 7]],
      box: [2, 2, 3],
      goal: { value: "brick-1-2" },
    });
    expect(ids(twice, ["box-2-2"]).filter((id) => id.startsWith("box"))).toEqual([
      "box",
      "box-2",
      "box-3",
    ]);
  });

  test("are a target's options, one or all, and nothing else", () => {
    const all = ids(darts);
    expect(ids(darts, ["option-4"])).toEqual(all.filter((id) => id !== "option-4"));
    const options = all.filter((id) => id.startsWith("option-"));
    expect(ids(darts, options)).toEqual(all.filter((id) => !options.includes(id)));
    expect(ids(darts, ["box", "board-a", "option-99"])).toEqual(all);
    expect(ids(key, ["brick-1-1", "option-3", "box-99"])).toEqual(ids(key));
  });

  test("are those the panel leaves out on every vector, every other part where it stood", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of [...vectors, ...targetVectors]) {
      const own = ids(scene).filter(
        (id) => id === "box" || id.startsWith("box-") || id.startsWith("option-"),
      );
      for (const hidden of [own.slice(0, 1), own.slice(1, 2), own.slice(-2)]) {
        for (const width of [PANEL, PAGE_WIDTH]) {
          expect(expectStill(scene, width, hidden), `${file} ${hidden}`).toEqual(
            ids(scene, hidden),
          );
        }
      }
    }
  });
});

describe("the room of what a step hides", () => {
  test("of the row of options hidden whole is none: no rule or card, the panel ending under the figure", () => {
    for (const width of WIDTHS) {
      const full = panelLayout(key, width);
      const gone = panelLayout(key, width, ["box"]);
      expect(gone.box).toBeNull();
      expect(gone.cards).toEqual([]);
      expect(rules(gone)).toBe(0);
      expect(gone.height).toBeLessThan(full.box?.box.y ?? 0);
      expect(shownFigures(gone, key, sums.start(key)).stamps).toEqual([]);
    }
  });

  test("of a card is its cell, empty, with no hairline beside it", () => {
    const full = panelLayout(key, 640);
    const one = panelLayout(key, 640, ["box-5"]);
    expect(one.box).toEqual(full.box);
    expect(one.height).toBe(full.height);
    expect(one.cards.map((c) => c.id)).not.toContain("box-5");
    expect(shownFigures(one, key, sums.start(key)).stamps).toHaveLength(8);
    // The rule and eight hairlines between nine cards in one line; the fourth's two go.
    expect(rules(full) - rules(one)).toBe(2);
  });

  test("of the last line of cards is none; of the first it stays", () => {
    const full = panelLayout(key, PANEL);
    const lines = [...new Set(full.cards.map((c) => c.cell.y))];
    expect(lines).toHaveLength(2);
    const lineOf = (y: number) => full.cards.filter((c) => c.cell.y === y).map((c) => c.id);
    const last = lineOf(lines[1] as number);
    const cut = panelLayout(key, PANEL, last);
    expect(cut.height).toBe(full.height - (full.cards[0]?.cell.height ?? 0));
    expect(expectStill(key, PANEL, last)).toEqual(ids(key, last));
    expect(panelLayout(key, PANEL, lineOf(lines[0] as number)).height).toBe(full.height);
  });

  test("of a target's options hidden whole is none; of one it is its pill's, empty", () => {
    for (const width of WIDTHS) {
      const full = panelLayout(darts, width);
      const options = ids(darts).filter((id) => id.startsWith("option-"));
      const gone = panelLayout(darts, width, options);
      const t = gone.target;
      if (t === null || full.target === null) throw new Error("no target");
      expect(t.options).toEqual([]);
      expect(t.figures.filter((f) => f.look.startsWith("option"))).toEqual([]);
      expect(gone.height).toBeLessThan(Math.min(...full.target.options.map((o) => o.box.y)));
      const one = panelLayout(darts, width, ["option-4"]);
      expect(one.height).toBe(full.height);
      expect(one.target?.options.map((o) => o.option.number)).toEqual([3, 6, 7, 10]);
      // Two figures less: the pill's frame and its face.
      expect(full.target.figures.length - (one.target?.figures.length ?? 0)).toBe(2);
    }
  });

  test("takes no tap: no card or option hidden is a target", () => {
    const reach = (scene: Scene, hidden: readonly string[]) =>
      targets(panelLayout(scene, PANEL, hidden), scene).map((t) => t.id);
    expect(reach(key, ["box-5"])).not.toContain("box-5");
    expect(reach(key, ["box"]).filter((id) => id.startsWith("box"))).toEqual([]);
    expect(reach(darts, ["option-4"])).not.toContain("option-4");
    expect(reach(darts, ["option-4"])).toContain("option-7");
  });
});
