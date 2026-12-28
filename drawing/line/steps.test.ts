// The row of the steps on the stage: a tile over each gap, legs to its two cards, no card moving as
// one is written; the next one where a tap writes it, the one asked past the last card; a number
// held against the row, on its place or in red between two; and what a gap and a place say.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import type { State } from "../../kinds/line/line.ts";
import type { PatternOptions } from "../../kinds/line/pattern.ts";
import { enterDoes, release } from "./gesture.ts";
import { layout, placeBox, TARGET } from "./layout.ts";
import { barUnder, goesOn, picture, stageParts } from "./picture.ts";
import { answerOf } from "./rule.ts";
import { moveParts } from "./showing.ts";
import { STEPS, tiles, tilesLaid } from "./steps.ts";

const WIDTHS = [298, 390, 630];
const vector = (name: string): Scene => {
  const read = line.read(
    (
      JSON.parse(
        readFileSync(
          new URL(`../../kinds/line/vectors/patterns-5-${name}.json`, import.meta.url),
          "utf8",
        ),
      ) as { scene: unknown }
    ).scene,
  );
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const at = (name: string, more: object = {}, width = 298) => {
  const scene = vector(name);
  const state = { ...line.start(scene), ...more } as State;
  const shown = picture(scene, state);
  return {
    scene,
    state,
    shown,
    l: layout(scene.line, width, undefined, undefined, undefined, undefined, goesOn(scene)),
  };
};
/** The tiles of a picture as text: a step as written, one supposed "~", the next "+", one asked "?", a number out "!n". */
const said = (name: string, more: object = {}) =>
  tiles(at(name, more).shown)
    .map((tile) => {
      if (tile.of === "step") return `${tile.supposed ? "~" : ""}${tile.text}`;
      if (tile.of === "out") return `!${tile.number}`;
      return tile.of === "next" ? "next" : "?";
    })
    .join(" ");
const partOf = (name: string, more: object, id: string, lang: "en" | "ru" = "en") => {
  const { shown, l } = at(name, more);
  return stageParts(shown, l, lang).find((part) => part.id === id);
};

describe("the tiles of the steps", () => {
  test.each(WIDTHS)(
    "stand over their gaps, clear of one another and of the cards, on %i",
    (width) => {
      for (const [name, more] of [
        ["key-steps", { steps: 4 }],
        ["fork", { supposed: { number: 47 } }],
      ] as const) {
        const { shown, l, scene } = at(name, more, width);
        const laid = tilesLaid(shown, l);
        const top = (l.spots[0]?.at.y ?? 0) - l.thing / 2;
        laid.forEach(({ box, legs, text }, i) => {
          expect(box.y).toBeGreaterThanOrEqual(0);
          expect(box.y + box.height + STEPS.legs).toBeCloseTo(top);
          expect(box.x).toBeGreaterThan(
            (laid[i - 1]?.box.x ?? -99) + (laid[i - 1]?.box.width ?? 0),
          );
          expect(box.x + box.width).toBeLessThanOrEqual(width);
          expect(text?.at.x).toBeCloseTo(box.x + box.width / 2);
          for (const [, foot] of legs) expect(foot.y).toBeLessThan(top);
        });
        for (let i = 0; i < scene.line.places; i++) {
          const { width: wide, height } = placeBox(l, i);
          expect(Math.min(wide, height), `${name} ${i}`).toBeGreaterThanOrEqual(TARGET);
        }
      }
    },
  );

  test("come one after another, the one asked past the last card on one leg", () => {
    expect(said("key-steps")).toBe("next ?");
    expect(said("key-steps", { steps: 2 })).toBe("+3 +5 next ?");
    expect(said("key-steps", { steps: 4 })).toBe("+3 +5 +7 +9 ?");
    expect(said("key-next")).toBe("+3 +5 +7 +9 ?");
    expect(said("key")).toBe("+3 +5 +7 +9");
    // Asked past the row, the panel shows no tile of it.
    expect(said("far-step")).toBe("+3 +5 +7 +9");
    expect(said("fall", { steps: 3 })).toBe("−7 −6 −5");
    const { shown, l } = at("key-steps", { steps: 1 });
    expect(tilesLaid(shown, l).map(({ legs, dots }) => [legs.length, dots.length])).toEqual([
      [2, 0],
      [2, 3],
      [1, 0],
    ]);
  });

  test("are none on a row that writes no steps", () => {
    expect(at("riddle").shown.steps).toBeNull();
    expect(said("doubles")).toBe("");
  });
});

describe("a number held against the row", () => {
  test("lays the row's own steps as far as it, and stands on a place or between two", () => {
    expect(said("fork", { supposed: { number: 24 } })).toBe("+1 +2 +3 +4 ~+5 ~+6 !24");
    expect(said("fork", { supposed: { number: 47 } })).toBe("+1 +2 +3 +4 ~+5 ~+6 ~+7 ~+8 ~+9");
    // Between two cards the scene gives, over the step written there.
    expect(said("fork", { supposed: { number: 4 } })).toBe("+1 !4 +3 +4");
  });

  test("says where it stands or falls, in both languages", () => {
    const held = (number: number) => ({ supposed: { number } });
    expect(partOf("fork", held(24), "7-8")?.label).toContain(
      "the number tried, 24, falls between 23 and 30",
    );
    expect(partOf("fork", held(24), "7-8", "ru")?.label).toContain("24 попадает между 23 и 30");
    expect(partOf("fork", held(47), "10")?.label).toContain("the number tried stands here");
    expect(partOf("fork", held(47), "10")?.look).toContain("supposed");
    expect(partOf("fork", held(47), "8")?.label).toContain("30");
    expect(partOf("fork", held(47), "8")?.look).toContain("supposed");
    expect(partOf("fork", held(24), "9")?.look).not.toContain("supposed");
  });
});

describe("a gap", () => {
  test("says the step written over it, the next to write, and the one asked", () => {
    expect(partOf("key-steps", { steps: 1 }, "1-2")).toMatchObject({ look: "+3" });
    expect(partOf("key-steps", { steps: 1 }, "1-2")?.label).toContain("step +3");
    expect(partOf("key-steps", { steps: 1 }, "2-3")?.label).toContain("Next step");
    expect(partOf("key-steps", { steps: 1 }, "2-3", "ru")?.label).toContain("Следующая прибавка");
    expect(partOf("key-steps", { steps: 1 }, "2-3")).toMatchObject({ look: "" });
    expect(partOf("fall", { steps: 1 }, "1-2")?.label).toContain("7 less");
    expect(partOf("fall", { steps: 1 }, "1-2", "ru")?.label).toContain("на 7 меньше");
  });

  test("is none after the last card, which says itself that the step after it is asked", () => {
    expect(partOf("key-steps", {}, "5-6")).toBeUndefined();
    expect(partOf("key-next", {}, "5")?.label).toContain("28, and after it, which step?");
    expect(partOf("key-next", {}, "5", "ru")?.label).toContain("а какая прибавка после неё?");
    expect(partOf("key-next", {}, "4")?.label).not.toContain("which step");
  });

  test("takes the mark of the step last written", () => {
    const { shown, state } = at("key-steps", { steps: 2 });
    expect(moveParts(shown, { state, move: { step: "next" } }, state)).toEqual(["2-3"]);
    const start = at("key-steps");
    expect(moveParts(start.shown, { state: start.state, move: { step: "next" } }, state)).toEqual(
      [],
    );
  });
});

describe("a tap on the row", () => {
  const tap = (place: number, steps: number) => {
    const { shown, l } = at("key-steps", { steps });
    const box = placeBox(l, place - 1);
    const p = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const { focus, ...does } = release(shown, l, p, p, 1, undefined);
    expect(focus).toBe(place - 1);
    return does;
  };

  test("from the next step's gap on writes it, before it or once all are written does nothing", () => {
    expect(tap(1, 0)).toEqual({ move: { step: "next" } });
    expect(tap(5, 1)).toEqual({ move: { step: "next" } });
    expect(tap(2, 2)).toEqual({});
    expect(tap(5, 4)).toEqual({});
  });

  test("is Enter's too, with undo under the row", () => {
    expect(enterDoes(at("key-steps").shown)).toBe("step");
    expect(barUnder(at("key-steps").shown)).toBe(true);
  });
});

describe("the answer", () => {
  test("of a step, of a place past a bound or of its number is the option alone", () => {
    for (const [name, option] of [
      ["key-next", "c11"],
      ["past", "c10"],
      ["past-number", "c103"],
      ["doubles", "c384"],
    ] as const) {
      const { scene, state } = at(name);
      const goal = scene.goal?.options as PatternOptions;
      expect(answerOf(scene.line, goal, state), name).toMatchObject({ places: [], box: [option] });
    }
  });
});
