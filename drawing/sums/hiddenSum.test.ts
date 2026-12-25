// What the panel lays of a grid whose lines make one sum nobody tells and of a number with digits
// given and tests: the room kept for what a supposition writes out, the two lines' sums and the
// place they share crossed out, the sum of the digits, each test's answer, and what the parts, the
// marks and a tap say of them, in English and Russian.
import { describe, expect, test } from "vitest";
import { sums } from "../../kinds/sums/index.ts";
import type { Scene, State } from "../../kinds/sums/kind.ts";
import { supposition } from "../../kinds/sums/suppose.ts";
import type { Drawn } from "../line/shapes.ts";
import type { Language } from "../line/text.ts";
import { mayRefuse, refusalWords, tapOn, tapSaid, targets } from "./gesture.ts";
import { layout, SIZES } from "./layout.ts";
import { markShape, panelMarks } from "./marks.ts";
import { partsOf, shownFigures, underShowing } from "./shown.ts";
import { digitSumText, panelLabel, testLabel } from "./text.ts";
import { named, PANEL, sceneOf } from "./vectors.fixture.ts";

const square = named("rows-and-columns-4-key");
const fork = named("rows-and-columns-4-fork");
const diagonal = named("rows-and-columns-4-key-diagonal");
const digit = named("divisibility-4-key");
const smallest = named("divisibility-4-smallest");

const supposed = (scene: Scene, at: string, number: number): State => ({
  ...sums.start(scene),
  supposed: { at, number },
});

const drawn = (scene: Scene, state: State, lang: Language = "en"): Drawn[] =>
  shownFigures(layout(scene, PANEL), scene, state, undefined, undefined, lang).figures;

const texts = (figures: readonly Drawn[], look: RegExp) =>
  figures.flatMap((f) => (f.el === "text" && look.test(f.look) ? [[f.look, f.text]] : []));

const lookOf = (scene: Scene, state: State, id: string, lang: Language = "en") => {
  const part = partsOf(layout(scene, PANEL), scene, state, lang).find((p) => p.id === id);
  return [part?.label, part?.look];
};

describe("a grid of equal lines on the panel", () => {
  test("keeps room at each line's end and writes nothing there until a supposition", () => {
    for (const width of [PANEL, 640]) {
      const l = layout(square, width);
      expect(l.tags).toEqual([]);
      expect(l.lines.filter((line) => line.end !== undefined)).toHaveLength(8);
      expect(l.figures.some((f) => f.look.startsWith("tag"))).toBe(false);
      for (const { end } of l.lines) {
        expect(end?.x).toBeGreaterThanOrEqual(l.figure.x);
        expect((end?.y ?? 0) + (end?.height ?? 0)).toBeLessThanOrEqual(
          l.figure.y + l.figure.height + 0.01,
        );
      }
    }
    expect(texts(drawn(square, sums.start(square)), /tag/)).toEqual([]);
    // A grid that tells its sums keeps them as its tags.
    const told = named("number-puzzles-3-key");
    expect(layout(told, PANEL).lines.every((line) => line.end === undefined)).toBe(true);
  });

  test("writes the two lines' sums, in red where they differ, the place they share crossed out", () => {
    const wrong = drawn(square, supposed(square, "slot-7", 22));
    expect(texts(wrong, /tag/)).toEqual([
      ["tag-sum broken", "22"],
      ["tag-sum broken", "30"],
    ]);
    expect(wrong.filter((f) => f.look === "crossed")).toHaveLength(1);
    const right = drawn(square, supposed(square, "slot-7", 14));
    expect(texts(right, /tag/)).toEqual([
      ["tag-sum", "22"],
      ["tag-sum", "22"],
    ]);
    // A place shared that holds a number is counted in both.
    const whole = drawn(fork, supposed(fork, "slot-7", 15));
    expect(texts(whole, /tag/).map(([, text]) => text)).toEqual(["30", "37"]);
    expect(whole.some((f) => f.look === "crossed")).toBe(false);
  });

  test("ties a diagonal's sum to its line, and rings both lines", () => {
    const state = supposed(diagonal, "slot-5", 14);
    const figures = drawn(diagonal, state);
    expect(texts(figures, /tag/).map(([, text]) => text)).toEqual(["39", "40"]);
    expect(figures.filter((f) => f.look === "side")).toHaveLength(1);
    const marks = panelMarks(supposition(diagonal, state), [], undefined, [], undefined);
    expect(marks).toEqual([
      { id: "line-row-1", kind: "break" },
      { id: "line-diagonal-2", kind: "break" },
    ]);
  });

  test("says each line's sum, and the box it is without, in both languages", () => {
    const state = supposed(square, "slot-7", 22);
    expect(lookOf(square, state, "line-row-1")[1]).toBe("sum 22 without box 1");
    expect(lookOf(square, state, "line-column-1", "ru")[1]).toBe("сумма 30 без клетки 1");
    expect(lookOf(square, state, "line-row-2")[1]).toBe("");
    expect(lookOf(fork, supposed(fork, "slot-7", 15), "line-row-1")[1]).toBe("sum 30");
    expect(panelLabel("grid", square, "en")).toContain("The lines are equal");
    expect(panelLabel("grid", square, "ru")).toContain("Суммы линий равны");
    expect(panelLabel("grid", named("number-puzzles-3-key"), "en")).toContain("with its sum");
  });
});

describe("a number with digits given on the panel", () => {
  test("has a box round each digit to find alone, its digits beside it on a phone", () => {
    const l = layout(digit, PANEL);
    expect(l.figures.filter((f) => f.look.startsWith("cell")).map((f) => f.look)).toEqual([
      "cell asked",
    ]);
    expect(l.box?.box.x).toBeGreaterThan(l.figure.x + l.figure.width);
    expect(layout(digit, 640).box?.box.y).toBeGreaterThan(l.figure.y + l.figure.height);
    expect(l.rows.map((row) => row.id)).toEqual(["digit-sum", "test-2", "test-3"]);
    // Four places are narrower, so that the digits still stand beside them; cards stay under theirs.
    const four = layout(named("sums-number-given"), PANEL);
    expect(four.places[0]?.box.width).toBe(SIZES.phone.column.wide?.cell.width);
    expect(four.box?.box.x).toBeGreaterThan(four.figure.x + four.figure.width);
    const cards = layout(named("divisibility-4-largest"), PANEL);
    expect(cards.box?.box.y).toBeGreaterThan(cards.figure.y + cards.figure.height);
  });

  test("adds its digits as they are laid, and answers its tests for a supposition alone", () => {
    const filled = (number: number): State => ({ filled: { "place-1": number }, chosen: null });
    const said = (state: State, lang?: Language) => texts(drawn(digit, state, lang), /digit|test/);
    expect(said(sums.start(digit))).toEqual([
      ["digit-sum", "5 + 3 + ?"],
      ["test-face", "Can be shared by 2"],
      ["test-face", "Can be shared by 3"],
    ]);
    expect(said(filled(8))).toEqual([
      ["digit-sum", "5 + 3 + 8 = 16"],
      ["test-face", "Can be shared by 2"],
      ["test-face", "Can be shared by 3"],
    ]);
    expect(said(supposed(digit, "place-1", 6), "ru")).toEqual([
      ["digit-sum", "5 + 3 + 6 = 14"],
      ["test-face", "Делится на 2: да"],
      ["test-face broken", "Делится на 3: нет"],
    ]);
  });

  test("counts the digit the tutor shows, in the panel and in what the part says", () => {
    const l = layout(digit, PANEL);
    const state = sums.start(digit);
    const shown = new Map([["place-1", 4]]);
    const figures = shownFigures(l, digit, state, null, shown).figures;
    expect(texts(figures, /digit/)).toEqual([["digit-sum", "5 + 3 + 4 = 12"]]);
    const said = partsOf(l, digit, state, "en", null, shown).find((p) => p.id === "digit-sum");
    expect([said?.label, said?.look]).toEqual(["The sum of the digits", "5 + 3 + 4 = 12"]);
  });

  test("keeps of a supposition under a showing its numbers alone", () => {
    const shown = new Map([["place-1", 4]]);
    const laid = supposition(digit, supposed(digit, "place-1", 6));
    expect(underShowing(digit, laid, shown)).toEqual({
      at: "place-1",
      number: 6,
      forced: [],
      ring: null,
    });
    expect(underShowing(digit, laid, new Map())).toBe(laid);
    expect(underShowing(digit, laid, undefined)).toBe(laid);
    expect(underShowing(digit, null, shown)).toBe(null);
    const lines = supposition(square, supposed(square, "slot-7", 22));
    expect(underShowing(square, lines, new Map([["slot-7", 14]]))?.against).toBeUndefined();
    // A figure that writes nothing out keeps its ring, as before.
    const plain = named("sums-fork");
    const ringed = supposition(plain, supposed(plain, "slot-2", 4));
    expect(underShowing(plain, ringed, new Map([["slot-2", 3]]))).toBe(ringed);
  });

  test("says each test and its answer, and rings each that fails as a pill", () => {
    const state = supposed(digit, "place-1", 5);
    expect(lookOf(digit, state, "test-2")).toEqual(["Can be shared by 2", "no"]);
    expect(lookOf(digit, supposed(digit, "place-1", 4), "test-3", "ru")).toEqual([
      "Делится на 3",
      "да",
    ]);
    expect(lookOf(digit, sums.start(digit), "test-3")[1]).toBe("");
    expect(testLabel(9, true, "en")).toBe("Can be shared by 9: yes");
    expect(digitSumText([9, null])).toBe("9 + ?");
    const marks = panelMarks(supposition(digit, state), [], undefined, [], undefined);
    expect(marks.map((mark) => mark.id)).toEqual(["test-2", "test-3"]);
    const row = layout(digit, PANEL).rows[1];
    if (row === undefined) throw new Error("no test laid");
    const shape = markShape({ id: row.id, kind: "break" }, row, { width: PANEL, height: 250 });
    expect(shape).toEqual({ rect: { ...row.box, r: row.box.height / 2 } });
  });

  test("calls what is tapped a digit, and says a 0 first is refused only where one may go", () => {
    const l = layout(digit, PANEL);
    const parts = partsOf(l, digit, sums.start(digit), "en");
    expect(parts.find((p) => p.id === "box")?.label).toBe("The box of digits");
    expect(parts.find((p) => p.id === "box-4")?.label).toBe("Digit 4");
    const four = targets(l, digit).find((t) => t.id === "box-4");
    if (four === undefined) throw new Error("no digit 4");
    const tap = tapOn(four, null, digit.chooses);
    expect(tapSaid(tap, four, parts, undefined, "en", 0, true)).toBe(
      "Tap a place first, then a digit.",
    );
    expect(refusalWords(digit, "en")).toContain("Tap a place first, then a digit.");
    expect(refusalWords(digit, "en")).not.toContain("A number does not start with 0.");
    expect(refusalWords(smallest, "en")).toContain("A number does not start with 0.");
    // With a choice of a card taken, the 0 first is all that may be refused.
    const open = { places: [null, 5, "?"], by: [2, 9] };
    const more = { box: [0, 1, 8], goal: undefined };
    expect(mayRefuse(sceneOf({ number: open, ...more }))).toBe(true);
    expect(mayRefuse(sceneOf({ number: { ...open, places: [1, 5, "?"] }, ...more }))).toBe(false);
    expect(panelLabel("number", digit, "en")).toBe("A number with digits to find.");
    expect(panelLabel("number", named("digits-3-key"), "ru")).toBe("Число из карточек цифр.");
  });
});

describe("a product in a column on the panel", () => {
  test("has its sign as it is, and its small places carry", () => {
    const factor = named("missing-digits-4-factor");
    const l = layout(factor, PANEL);
    expect(texts(l.figures, /sign/)).toEqual([["sign", "×"]]);
    expect(lookOf(factor, sums.start(factor), "carry-2")[0]).toBe("Carry over the tens: empty");
    const less = named("sums-column-difference");
    expect(lookOf(less, sums.start(less), "carry-2")[0]).toMatch(/^Borrow from/);
  });
});
