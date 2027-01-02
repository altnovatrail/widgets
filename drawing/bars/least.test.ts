// The panel of the least there can be of bars in Node, beside what the panels of grade 6 keep alike:
// strips of whole units to one scale; under a strip the one before it as many times as its rule says,
// the flag at the least and what it lacks dashed; how many are left, or too many; and strips that do
// not change, whose ends stay open.
import { describe, expect, test } from "vitest";
import type { LeastScene, LeastState } from "../../kinds/bars/least.ts";
import { type LeastLayout, leastLayout } from "./least.ts";
import { leastPanel } from "./leastShown.ts";
import { namedLeast } from "./vectors.fixture.ts";

type Lang = "en" | "ru";
const laid = (scene: LeastScene, state: LeastState, lang: Lang = "en", hidden: string[] = []) =>
  leastLayout(scene, state, 288, { lang, hidden });
const looks = (l: LeastLayout, scene: LeastScene, lang: Lang = "en") =>
  new Map(
    leastPanel
      .reported(l, scene, undefined, lang)
      .map(({ id, label, look }) => [id, `${label} | ${look}`]),
  );
const drawn = (l: LeastLayout, look: string) =>
  leastPanel.figures(l, undefined).filter((one) => one.drawn.look === look);

const key = namedLeast("whole-only-6-key");
const fork = namedLeast("whole-only-6-fork");

describe("the panel of the least there can be", () => {
  test("begins each strip at so many times the one before, a unit short of its least", () => {
    const l = laid(key, {});
    expect(l.rows.map(({ length }) => length)).toEqual([3, 6, 12]);
    expect(l.rows.map(({ flag }) => flag?.n)).toEqual([3, 7, 13]);
    expect(l.rows.map(({ copies }) => copies.length)).toEqual([0, 2, 2]);
    for (const { strip, copies, lacks, unit } of l.rows.slice(1)) {
      expect(copies.reduce((sum, { width }) => sum + width, 0)).toBeCloseTo(strip.width);
      expect(lacks?.width).toBeCloseTo(unit);
    }
    expect(drawn(l, "strip-gone")).toHaveLength(2);
    expect(looks(l, key).get("row-2")).toBe("Crows, more than 2 × Owls | too few yet");
  });

  test("moves the next flag as a strip grows, and says what is left or over", () => {
    const fits = laid(key, { lengths: [3, 7, 15] });
    expect(fits.rows.map(({ flag }) => flag?.n)).toEqual([3, 7, 15]);
    expect(drawn(fits, "strip-gone")).toHaveLength(0);
    expect(looks(fits, key).get("row-3")).toMatch(/\| enough$/);
    expect(looks(fits, key).get("sum")).toBe("how many are laid | In all: 25 of 26");
    expect(looks(fits, key).get("left")).toBe("how many are left | left: 1");
    const over = laid(key, { lengths: [3, 8, 18] }, "ru");
    expect(over.left?.over).toBe(true);
    expect(looks(over, key, "ru").get("left")).toMatch(/\| лишних: 3$/);
    expect(drawn(over, "row-words end plan-apart")).toHaveLength(1);
  });

  test("says what is asked of a strip, of all, or of what is left", () => {
    const asked = (of: NonNullable<LeastScene["goal"]>, lang: Lang) =>
      laid({ ...key, goal: of }, {}, lang).asked?.words.text;
    expect(asked({ of: "row", row: 3 }, "en")).toBe("Sparrows:");
    expect(asked({ of: "least", row: null }, "en")).toBe("The fewest in all:");
    expect(asked({ of: "least", row: 2 }, "ru")).toBe("Crows, не меньше:");
    expect(asked({ of: "most", row: 1 }, "en")).toBe("Owls, at most:");
    expect(asked({ of: "left", row: null }, "ru")).toBe("Осталось разложить:");
  });

  test("with no strip to change lays each as its rule begins, its end open", () => {
    const scene = { ...fork, lengthens: false };
    const l = laid(scene, {});
    expect(l.rows.map(({ counter, flag, lacks }) => [counter, flag, lacks])).toEqual([
      ...[
        [null, null, null],
        [null, null, null],
      ],
    ]);
    expect(drawn(l, "run")).toHaveLength(6);
    for (const { strip, open } of l.rows) {
      for (const [x] of open) {
        expect(x).toBeGreaterThan(strip.x + strip.width);
        expect(x).toBeLessThanOrEqual(288 - 5);
      }
    }
    expect(looks(l, scene).get("row-1")).toBe("Lemons, at least 5 | no number yet");
    expect(looks(l, scene).get("sum")).toMatch(/In all: 29$/);
    expect(l.left).toBeNull();
    expect(leastPanel.refusals(scene, "en")).toEqual([]);
  });

  test("leaves the lines between units out where they would run together", () => {
    const wide = { ...fork, lines: fork.lines.map((one) => ({ ...one })), total: 50 };
    const narrow = leastLayout(wide, {}, 120, { lang: "en" });
    expect(narrow.rows[0]?.unit).toBeLessThan(3);
    expect(drawn(narrow, "unit-line")).toHaveLength(0);
    expect(drawn(laid(wide, {}), "unit-line").length).toBeGreaterThan(0);
  });

  test("names the button of each move, and the row where a step hides its count", () => {
    expect(leastPanel.tapped({ lengthen: { row: 2, count: 1 } })).toEqual(["longer-2"]);
    expect(leastPanel.tapped({ lengthen: { row: 2, count: -1 } })).toEqual(["shorter-2"]);
    expect(leastPanel.tapped({ lay: [3, 7, 15] })).toEqual([]);
    const quiet = laid(key, {}, "en", ["length-1"]);
    const [first] = leastPanel.targets(quiet);
    expect(leastPanel.echoed(first as NonNullable<typeof first>, quiet)).toBe("row-1");
    expect(leastPanel.refusal("no-room", "ru")).toBe("Столько всего не наберётся.");
  });
});
