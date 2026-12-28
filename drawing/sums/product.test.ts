// What the panel lays of a product in one line, of lines of one untold sum off a grid and of the
// tests by the end and by turns, and what the parts, the marks and a tap say of them, in English
// and Russian: the cells of three numbers and their bands, the line that takes the result apart or
// shares it, the sum of a line once its circles all hold a number, the digits taken by turns.
import { describe, expect, test } from "vitest";
import { sums } from "../../kinds/sums/index.ts";
import type { Move, Scene, State } from "../../kinds/sums/kind.ts";
import { supposition } from "../../kinds/sums/suppose.ts";
import type { Drawn } from "../line/shapes.ts";
import type { Language } from "../line/text.ts";
import { movedParts, tapOn, tapSaid, targets } from "./gesture.ts";
import { layout } from "./layout.ts";
import { markShape, panelMarks } from "./marks.ts";
import { ofDigits, partsOf, shownFigures, sumsWritten, underShowing } from "./shown.ts";
import {
  apartText,
  byTurnsTexts,
  divisionText,
  panelLabel,
  smallerLabel,
  testLabel,
  withoutLabel,
} from "./text.ts";
import { named, overlap, PANEL, sceneOf, within } from "./vectors.fixture.ts";

const key = named("sums-missing-digits-5-key");
const fork = named("sums-missing-digits-5-fork");
const triangle = named("sums-number-puzzles-5-key");
const cross = named("sums-number-puzzles-5-fork");

const played = (scene: Scene, moves: readonly Move[]): State =>
  moves.reduce((state, move) => {
    const next = sums.play(scene, state, move, { version: 0, seed: "0" });
    if (!next.ok) throw new Error(next.reason);
    return next.state;
  }, sums.start(scene));

const supposed = (scene: Scene, at: string, number: number): State =>
  played(scene, [{ suppose: { at, number } }]);

const texts = (scene: Scene, state: State, look: RegExp, lang: Language = "en") =>
  shownFigures(layout(scene, PANEL), scene, state, undefined, undefined, lang).figures.flatMap(
    (f: Drawn) => (f.el === "text" && look.test(f.look) ? [f.text] : []),
  );

const said = (scene: Scene, state: State, id: string, lang: Language = "en") => {
  const part = partsOf(layout(scene, PANEL), scene, state, lang).find((p) => p.id === id);
  return [part?.label, part?.look];
};

describe("a product in one line on the panel", () => {
  test("lays its three numbers side by side, each cell a finger's size, its lines under them", () => {
    const widest = sceneOf({
      product: {
        factors: [
          ["*", 1, 1],
          [1, 1, "*"],
        ],
        result: ["*", 2, 3, "*"],
        smaller: 1,
      },
      box: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    });
    for (const scene of [key, fork, widest]) {
      for (const width of [PANEL, 390, 640]) {
        const l = layout(scene, width);
        expect(l.form).toBe("product");
        const boxes = l.places.map((p) => p.box);
        for (const [i, box] of boxes.entries()) {
          expect(box.width).toBeGreaterThanOrEqual(24);
          expect(box.height).toBeGreaterThanOrEqual(24);
          expect(box.y).toBe(boxes[0]?.y);
          expect(within(box, { x: 0, y: 0, width: l.width, height: l.height })).toBe(true);
          for (const other of boxes.slice(i + 1)) expect(overlap(box, other)).toBe(false);
        }
        const signs = l.figures.flatMap((f) => (f.el === "text" ? [f.text] : []));
        expect(signs.slice(0, 2)).toEqual(["×", "="]);
        for (const { box } of l.rows) {
          expect(box.y).toBeGreaterThan((boxes[0]?.y ?? 0) + (boxes[0]?.height ?? 0));
          expect(within(box, { x: 0, y: 0, width: l.width, height: l.height })).toBe(true);
        }
      }
    }
  });

  test("names its cells, its numbers and its lines, in English and Russian", () => {
    const start = sums.start(key);
    expect(said(key, start, "cell-1-2")[0]).toBe("First factor, tens: letter A");
    expect(said(key, start, "cell-3-3", "ru")[0]).toMatch(/^Произведение, сотни: /);
    expect(said(key, start, "factor-2")).toEqual(["The second factor", ""]);
    expect(said(key, start, "result", "ru")).toEqual(["Произведение", ""]);
    expect(said(key, start, "smaller")[0]).toBe("The first factor is the smaller");
    expect(said(key, start, "working")).toEqual(["Under the product", "Take DDD apart"]);
    expect(said(key, start, "working", "ru")).toEqual(["Под произведением", "Разложить DDD"]);
    expect(panelLabel("product", key, "en")).toBe(
      "Two factors and their product, with digits to find.",
    );
    expect(smallerLabel(2, "ru")).toBe("Второй множитель меньше");
    expect(smallerLabel(3, "en")).toBe("");
  });

  test("takes its result apart by a tap, once, the letter's digit written once it is laid", () => {
    const l = layout(key, PANEL);
    const line = targets(l, key).find((t) => t.id === "working");
    if (line === undefined) throw new Error("no line to tap");
    const tap = tapOn(line, "cell-1-2", key.chooses);
    expect(tap).toEqual({ move: { "take-apart": true }, place: "cell-1-2" });
    expect(movedParts({ move: { "take-apart": true } })).toEqual(["working"]);
    const start = sums.start(key);
    expect(texts(key, start, /^apart-face$/)).toEqual(["Take DDD apart"]);
    const apart = played(key, [{ "take-apart": true }]);
    expect(targets(l, key, true).map((t) => t.id)).not.toContain("working");
    expect(texts(key, apart, /^apart-face$/)).toEqual([]);
    expect(texts(key, apart, /^digit-sum$/)).toContain("DDD = 3 × 37 × D");
    const parts = partsOf(l, key, apart, "en");
    expect(tapSaid(tap, line, parts, undefined, "en")).toBe("Under the product, DDD = 3 × 37 × D");
    const nine = played(key, [{ "take-apart": true }, { fill: { at: "cell-3-1", number: 9 } }]);
    expect(texts(key, nine, /^digit-sum$/)).toContain("999 = 3 × 37 × 9");
    expect(apartText("4")).toBe("444 = 3 × 37 × 4");
    // A product with nothing to take apart gives its line no tap.
    expect(targets(layout(fork, PANEL), fork).map((t) => t.id)).not.toContain("working");
  });

  test("shares its result by the factor supposed, what is left over in either language", () => {
    expect(texts(fork, sums.start(fork), /^digit-sum$/)).toEqual([]);
    expect(texts(fork, supposed(fork, "cell-2-1", 7), /^digit-sum$/)).toEqual(["2359 ÷ 7 = 337"]);
    const three = supposed(fork, "cell-2-1", 3);
    expect(texts(fork, three, /^digit-sum$/)).toEqual(["2359 ÷ 3 = 786, 1 left over"]);
    expect(said(fork, three, "working", "ru")[1]).toBe("2359 ÷ 3 = 786, остаток 1");
    expect(divisionText({ whole: 12, by: 4, each: 3, rest: 0 }, "ru")).toBe("12 ÷ 4 = 3");
    // Under a showing of the tutor's its numbers stay, and the division, of a number unseen, goes.
    const laid = supposition(fork, supposed(fork, "cell-2-1", 3));
    expect(underShowing(fork, laid, undefined)).toBe(laid);
    expect(underShowing(fork, laid, new Map([["cell-2-1", 7]]))).toEqual({
      at: "cell-2-1",
      number: 3,
      forced: [],
      ring: null,
    });
  });

  test("marks a cell, a number, and the lines under them by their own shape", () => {
    const l = layout(key, PANEL);
    const parts = partsOf(l, key, sums.start(key), "en");
    for (const [id, shape] of [
      ["cell-1-1", "rect"],
      ["factor-1", "polygon"],
      ["result", "polygon"],
      ["smaller", "rect"],
      ["working", "rect"],
    ] as const) {
      const [mark] = panelMarks(null, [], undefined, [id], undefined);
      const part = parts.find((other) => other.id === id);
      if (mark === undefined || part === undefined) throw new Error(id);
      expect(Object.keys(markShape(mark, part, l)), id).toEqual([shape]);
    }
    expect([ofDigits(key), ofDigits(triangle)]).toEqual([true, false]);
  });
});

describe("equal lines off a grid on the panel", () => {
  const laid: readonly Move[] = [5, 4, 6, 2, 7, 3].map((number, i) => ({
    fill: { at: `slot-${i + 1}`, number },
  }));

  test("write what a line comes to once its circles all hold a number, and nothing before", () => {
    const two = played(triangle, laid.slice(0, 2));
    expect(texts(triangle, two, /^tag-sum/)).toEqual([]);
    expect(texts(triangle, played(triangle, laid.slice(0, 3)), /^tag-sum/)).toEqual(["15"]);
    const all = played(triangle, laid);
    expect(texts(triangle, all, /^tag-sum/)).toEqual(["15", "15", "15"]);
    expect(said(triangle, all, "line-right")).toEqual([
      "The right side: circles 1, 2, 3",
      "sum 15",
    ]);
    expect(said(triangle, all, "line-right", "ru")[1]).toBe("сумма 15");
    expect(said(triangle, two, "line-right")[1]).toBe("");
    // A grid's own sums a child works out.
    const grid = named("rows-and-columns-4-key");
    expect(sumsWritten(grid, Array(9).fill(5), null).size).toBe(0);
  });

  test("lay the cards left faded beside a number supposed, their sums written", () => {
    const four = supposed(cross, "slot-3", 4);
    expect(texts(cross, four, /^number supposed$/)).toHaveLength(5);
    expect(texts(cross, four, /^tag-sum/)).toEqual(["12", "12"]);
    // Where no laying of them comes out equal the number stands alone.
    const seven = supposed(cross, "slot-3", 7);
    expect(texts(cross, seven, /^number supposed$/)).toEqual(["7"]);
    expect(texts(cross, seven, /^tag-sum/)).toEqual([]);
  });

  test("say what a circle left out leaves of a line, by the circle's name", () => {
    expect(withoutLabel(8, null, "en")).toBe("sum 8");
    expect(withoutLabel(30, 1, "en")).toBe("sum 30 without box 1");
    expect(withoutLabel(8, 3, "en", "cross")).toMatch(/^sum 8, .*circle.* left out$/);
    expect(withoutLabel(8, 3, "ru", "circles")).toMatch(/^сумма 8, .* не в счёт$/);
  });

  test("name the figure and say its lines are equal, a star's lines by their number", () => {
    expect(panelLabel("triangle", triangle, "en")).toMatch(
      /The lines are equal: each has the same sum\.$/,
    );
    expect(panelLabel("triangle", triangle, "ru")).toMatch(/Суммы линий равны\.$/);
    const star = named("sums-star-six");
    const start = sums.start(star);
    expect(said(star, start, "line-star-6")[0]).toBe("Line 6: circles 11, 12, 2, 3");
    expect(said(star, start, "line-star-1", "ru")[0]).toMatch(/^Линия 1: /);
    for (const width of [PANEL, 390, 640]) {
      const l = layout(star, width);
      expect(l.places).toHaveLength(12);
      for (const [i, a] of l.places.entries()) {
        for (const b of l.places.slice(i + 1)) expect(overlap(a.box, b.box)).toBe(false);
      }
    }
  });
});

describe("the tests by the end and by turns on the panel", () => {
  const eleven = named("sums-divisibility-5-key");
  const answers = (scene: Scene, state: State, lang: Language = "en") =>
    texts(scene, state, /^test-face/, lang);

  test("write the digits taken by turns, and their difference once every place holds one", () => {
    expect(byTurnsTexts([5, 2, null])).toEqual(["5 + ?", "2", ""]);
    expect(byTurnsTexts([5, 2, 8])).toEqual(["5 + 8 = 13", "2", "13 − 2 = 11"]);
    expect(byTurnsTexts([1, 9])).toEqual(["1", "9", "9 − 1 = 8"]);
    expect(byTurnsTexts([null, 9])).toEqual(["?", "9", ""]);
    const [label, look] = said(eleven, sums.start(eleven), "alternating");
    expect(label).toBe("Every second digit");
    expect(look).toContain("; ");
    expect(said(eleven, sums.start(eleven), "alternating", "ru")[0]).toBe("Цифры через одну");
  });

  test("name the last digits a test by 4, 8 and 25 reads, once every place holds one", () => {
    expect(testLabel(8, undefined, "en")).toBe("Can be shared by 8");
    expect(testLabel(8, false, "en", "538")).toBe("538 shared by 8: no");
    expect(testLabel(25, true, "ru", "75")).toBe("75 делится на 25: да");
    expect(testLabel(11, true, "en")).toBe("Can be shared by 11: yes");
    const four = sceneOf({
      number: { places: [5, 3, "?"], by: [4, 11] },
      box: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    });
    expect(answers(four, sums.start(four))).toEqual(["Can be shared by 4", "Can be shared by 11"]);
    const six = supposed(four, "place-1", 6);
    expect(answers(four, six)[0]).toBe("36 shared by 4: yes");
    expect(said(four, six, "test-4")).toEqual(["Can be shared by 4", "36, yes"]);
    expect(said(four, six, "test-11")[1]).toBe("no");
  });
});
