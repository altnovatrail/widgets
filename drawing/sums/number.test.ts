// What the panel lays of a number of digit cards and says of a tap on it, and the marks and the
// type that the larger numbers and a letter's cells ask.
import { describe, expect, test } from "vitest";
import { sums } from "../../kinds/sums/index.ts";
import { placesTogether } from "../../kinds/sums/kind.ts";
import type { Drawn } from "../line/shapes.ts";
import { refusalWords, tapOn, tapSaid, targets } from "./gesture.ts";
import { fitted, layout, SIZES } from "./layout.ts";
import { panelMarks } from "./marks.ts";
import { answerShown, stepsShown } from "./showings.ts";
import { partsOf, shownFigures } from "./shown.ts";
import { named, PANEL, sceneOf } from "./vectors.fixture.ts";

const key = named("digits-3-key");
const fork = named("digits-3-fork");
const texts = (figures: readonly Drawn[]) =>
  figures.flatMap((f) => (f.el === "text" ? [[f.look, f.text]] : []));

describe("a number of digit cards on the panel", () => {
  test("its places side by side, the first on the left, centred over the row of cards", () => {
    for (const [width, on] of [
      [PANEL, "phone"],
      [640, "ipad"],
    ] as const) {
      const l = layout(key, width);
      const { cell, gap } = SIZES[on].column;
      expect([l.form, l.device]).toEqual(["number", on]);
      expect(l.places.map((p) => p.id)).toEqual(["place-3", "place-2", "place-1"]);
      for (const [i, p] of l.places.entries()) {
        expect(p.box).toEqual({
          x: l.figure.x + i * (cell.width + gap),
          y: SIZES[on].top,
          ...cell,
        });
      }
      expect(l.figure.x + l.figure.width / 2).toBe(width / 2);
      expect(l.box?.rule.y).toBeGreaterThan(l.figure.y + l.figure.height);
    }
  });

  test("says each place by its value, in English and Russian, the thousands too", () => {
    const l = layout(named("sums-number-four"), PANEL);
    const scene = named("sums-number-four");
    const state = { filled: { "place-4": 3 }, chosen: null };
    const said = (lang: "en" | "ru") =>
      partsOf(l, scene, state, lang)
        .slice(0, 5)
        .map((p) => [p.label, p.look]);
    expect(said("en")).toEqual([
      ["The thousands place: empty", "3"],
      ["The hundreds place: empty", ""],
      ["The tens place: empty", ""],
      ["The ones place: empty", ""],
      ["Options", ""],
    ]);
    expect(said("ru").slice(0, 2)).toEqual([
      ["Место под тысячи: пусто", "3"],
      ["Место под сотни: пусто", ""],
    ]);
  });

  test("lays a digit supposed and the rest of its number faded, a card laid spent", () => {
    const l = layout(fork, PANEL);
    const supposed = { ...sums.start(fork), supposed: { at: "place-3", number: 6 } };
    expect(texts(shownFigures(l, fork, supposed).figures)).toEqual([
      ["number supposed", "6"],
      ["number supposed", "0"],
      ["number supposed", "5"],
    ]);
    const laid = shownFigures(l, fork, { filled: { "place-3": 5 }, chosen: null });
    expect(laid.stamps.map((s) => s.look)).toEqual([...["thing", "thing", "thing"], "thing faded"]);
  });

  test("says why a 0 goes into no first place, on the line it keeps for its words", () => {
    const l = layout(key, PANEL);
    const reach = targets(l, key);
    const zero = reach.find((t) => t.id === "box-0") as (typeof reach)[number];
    const tap = tapOn(zero, "place-3", key.chooses);
    expect(tap.move).toEqual({ fill: { at: "place-3", number: 0 } });
    const parts = partsOf(l, key, sums.start(key), "en");
    const said = { en: "A number does not start with 0.", ru: "Число не начинается с 0." };
    for (const lang of ["en", "ru"] as const) {
      expect(tapSaid(tap, zero, parts, "first-zero", lang)).toBe(said[lang]);
      expect(refusalWords(key, lang)).toContain(said[lang]);
      expect(refusalWords(named("sums-number-twins"), lang)).not.toContain(said[lang]);
    }
  });

  test("shows the solver's steps from the first place, and its answer", () => {
    const steps = stepsShown(key);
    if (typeof steps === "string") throw new Error(steps);
    expect(steps.steps).toEqual(["place-3", "place-2", "place-1"]);
    expect(steps.ringed).toEqual([]);
    const answer = answerShown(key);
    expect(typeof answer !== "string" && [...answer.numbers.values()]).toEqual([1, 0, 4]);
  });
});

describe("a letter chosen", () => {
  test("is marked in every cell its digit goes into at once", () => {
    const scene = named("missing-digits-3-key");
    const marks = (at: string) =>
      panelMarks(null, placesTogether(scene, at), undefined, [], undefined).map((m) => m.id);
    expect(marks("cell-2-2")).toEqual(["cell-1-2", "cell-1-1", "cell-2-2"]);
    expect(marks("cell-3-2")).toEqual(["cell-3-2"]);
  });
});

describe("the type of a larger number", () => {
  test("is the figure's where its room holds it, and smaller where it does not", () => {
    expect(fitted(100, 34, 18)).toBe(18);
    expect(fitted(1000, 34, 18)).toBe(14.1);
    const scene = sceneOf({
      magic: {
        shape: "cross",
        slots: [600, null, "?", null, null],
        sums: { row: 1000, column: 1000 },
      },
    });
    const l = layout(scene, PANEL);
    const sum = l.figures.find((f) => f.el === "text" && f.look === "tag-sum");
    expect(sum?.el === "text" && sum.size).toBe(12);
    const put = shownFigures(l, scene, sums.start(scene)).figures[0];
    expect(put?.el === "text" && [put.text, put.size]).toEqual(["600", 18]);
  });
});
