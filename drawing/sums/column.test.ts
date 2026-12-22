import { describe, expect, test } from "vitest";
import { sums } from "../../kinds/sums/index.ts";
import type { Box } from "../frame.ts";
import type { Drawn } from "../line/shapes.ts";
import { COLUMN_BAND, columnLaid } from "./columnLayout.ts";
import { layout, SIZES, TARGET } from "./layout.ts";
import { markShape } from "./marks.ts";
import { answerShown, shownLaid, stepsShown } from "./showings.ts";
import { partsOf, shownFigures, targetsOf } from "./shown.ts";
import { named, PANEL, sceneOf, within } from "./vectors.fixture.ts";

const texts = (figures: readonly Drawn[]) =>
  figures.flatMap((f) => (f.el === "text" ? [[f.look, f.text]] : []));

const boxOf = (l: ReturnType<typeof layout>, id: string): Box => {
  const place = l.places.find((p) => p.id === id);
  if (place === undefined) throw new Error(`no place ${id}`);
  return place.box;
};

const right = (b: Box): number => b.x + b.width;
const bottom = (b: Box): number => b.y + b.height;

const carry = named("sums-column-carry");
const hundreds = named("sums-column-hundreds");

describe("the column's layout", () => {
  test("on a phone: cells 40 by 44, carries 34 by 26 over the tens, the ones lined up on the right", () => {
    const l = layout(carry, PANEL);
    expect(l.form).toBe("column");
    expect(l.device).toBe("phone");
    const cells = l.places.filter((p) => p.id.startsWith("cell-"));
    for (const p of cells) expect([p.box.width, p.box.height]).toEqual([40, 44]);
    const tens = boxOf(l, "carry-2");
    expect([tens.width, tens.height]).toEqual([34, 26]);
    expect(l.places.find((p) => p.id === "carry-2")?.type).toBe(14);
    // The carry stands over the tens, centred on its column, above the first operand.
    const top = boxOf(l, "cell-1-2");
    expect(tens.x + tens.width / 2).toBe(top.x + top.width / 2);
    expect(bottom(tens)).toBeLessThan(top.y);
    // Each row's ones in one column, the tens on their left.
    for (const row of [1, 2, 3]) {
      expect(right(boxOf(l, `cell-${row}-1`))).toBe(right(boxOf(l, "cell-1-1")));
      expect(right(boxOf(l, `cell-${row}-2`))).toBeLessThan(boxOf(l, `cell-${row}-1`).x);
    }
    // The figure centred on the panel.
    expect(l.figure.x + l.figure.width / 2).toBeCloseTo(PANEL / 2, 9);
  });

  test("on an iPad: cells 56 by 60, carries 44 by 32 in type 18", () => {
    const l = layout(carry, 640);
    expect(l.device).toBe("ipad");
    for (const p of l.places) {
      const size = p.id.startsWith("carry-") ? [44, 32] : [56, 60];
      expect([p.box.width, p.box.height]).toEqual(size);
    }
    expect(l.places.find((p) => p.id === "carry-2")?.type).toBe(18);
  });

  test("the sign left of the widest row, half way down the operands; the rule under the last, across the widest row", () => {
    for (const width of [PANEL, 640]) {
      const l = layout(hundreds, width);
      const sign = l.figures.find((f) => f.look === "sign");
      const rule = l.figures.find((f) => f.look === "sum-rule");
      if (sign?.el !== "text" || rule?.el !== "path") throw new Error("no sign or rule");
      expect(sign.text).toBe("+");
      const first = boxOf(l, "cell-1-2");
      const second = boxOf(l, "cell-2-2");
      expect(sign.x).toBeLessThan(first.x);
      // Left of every column's band, the hundreds' too, which no operand reaches.
      for (const line of l.lines) expect(sign.x + l.type / 2).toBeLessThan(line.box.x);
      expect(sign.y).toBeGreaterThan(bottom(first));
      expect(sign.y).toBeLessThan(second.y);
      const [, from, y, to] = (rule.d.match(/^M(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+)/) ?? []).map(
        Number,
      );
      const result = boxOf(l, "cell-3-3");
      expect(y).toBeGreaterThan(bottom(second));
      expect(y).toBeLessThan(result.y);
      // The rule reaches past the result's hundreds and the sign, to the ones' right edge.
      expect(from).toBeLessThanOrEqual(result.x);
      expect(from).toBeLessThan(sign.x);
      expect(to).toBe(right(boxOf(l, "cell-3-1")));
    }
    const difference = layout(named("sums-column-difference"), PANEL);
    expect(texts(difference.figures)).toEqual([["sign", "−"]]);
  });

  test("a given digit has no box; an empty cell an open one, the '?' asked, a letter its own, a carry open", () => {
    const looks = (name: string) =>
      layout(named(name), PANEL)
        .figures.filter((f) => f.el === "rect" && /^(cell|carry)/.test(f.look))
        .map((f) => f.look);
    expect(looks("sums-column-look")).toEqual(["carry open"]);
    expect(looks("sums-column-asked")).toEqual(["carry open", "cell asked"]);
    expect(looks("sums-column-letters")).toEqual([
      "carry open",
      "cell letter",
      "cell letter",
      "cell letter",
    ]);
    expect(looks("sums-column-stars")).toEqual(["carry open", "cell open", "cell open"]);
  });

  test("each column a band from its carry, or its top cell, to its result's cell; its outline within the panel", () => {
    const l = layout(hundreds, PANEL);
    expect(l.lines.map((line) => line.id)).toEqual(["column-3", "column-2", "column-1"]);
    for (const line of l.lines) {
      const c = Number(line.id.slice("column-".length));
      const result = boxOf(l, `cell-3-${c}`);
      expect(line.box.x).toBe(result.x - COLUMN_BAND);
      expect(right(line.box)).toBe(right(result) + COLUMN_BAND);
      expect(bottom(line.box)).toBe(bottom(result) + COLUMN_BAND);
      const top = c > 1 ? boxOf(l, `carry-${c}`) : boxOf(l, "cell-1-1");
      expect(line.box.y).toBe(top.y - COLUMN_BAND);
      expect(within(line.box, { x: 0, y: 0, width: PANEL, height: l.height })).toBe(true);
    }
  });

  test("a single column has no carry; a scene with no column lays nothing of one", () => {
    const one = sceneOf({ column: { sign: "+", operands: [[3], [4]], result: [null] }, box: [7] });
    const l = layout(one, PANEL);
    expect(l.places.map((p) => p.id)).toEqual(["cell-1-1", "cell-2-1", "cell-3-1"]);
    expect(l.lines).toHaveLength(1);
    expect(columnLaid(named("sums-key"), SIZES.phone.column, 18)).toEqual({
      places: [],
      bands: [],
      figures: [],
      round: { x: 0, y: 0, width: 0, height: 0 },
    });
  });

  test("every place to fill and every card a target at least 24 on a side, on a column of three operands", () => {
    const three = named("sums-column-three");
    for (const width of [PANEL, 390, 640]) {
      const l = layout(three, width);
      const targets = targetsOf(l, three);
      expect(targets.map((t) => t.id).slice(0, 2)).toEqual(["carry-2", "cell-4-2"]);
      for (const t of targets) {
        expect(t.box.width).toBeGreaterThanOrEqual(TARGET);
        expect(t.box.height).toBeGreaterThanOrEqual(TARGET);
      }
    }
  });
});

describe("what a state lays on a column", () => {
  test("a carry put in its own smaller type, a digit in its cell, a star and a letter as given", () => {
    const l = layout(carry, PANEL);
    const state = { filled: { "carry-2": 1, "cell-3-1": 3 }, chosen: null };
    const laid = shownFigures(l, carry, state).figures;
    expect(texts(laid)).toEqual([
      ["number filled", "1"],
      ["number", "4"],
      ["number", "6"],
      ["number", "2"],
      ["number", "7"],
      ["number filled", "3"],
    ]);
    const put = laid[0];
    expect(put?.el === "text" ? put.size : 0).toBe(14);
    const stars = named("sums-column-stars");
    const starred = texts(shownFigures(layout(stars, PANEL), stars, sums.start(stars)).figures);
    expect(starred.filter(([look]) => look === "star-sign")).toEqual([
      ["star-sign", "*"],
      ["star-sign", "*"],
    ]);
  });

  test("a letter shows until a digit stands for it, then the digit with the letter small at its corner", () => {
    const letters = named("sums-column-letters");
    const l = layout(letters, PANEL);
    expect(
      texts(shownFigures(l, letters, sums.start(letters)).figures).filter(([look]) =>
        String(look).startsWith("letter"),
      ),
    ).toEqual([
      ["letter-sign", "A"],
      ["letter-sign", "A"],
      ["letter-sign", "B"],
    ]);
    const filled = { filled: { "cell-1-2": 6 }, chosen: null };
    const laid = shownFigures(l, letters, filled).figures;
    expect(texts(laid).slice(0, 2)).toEqual([
      ["number filled", "6"],
      ["letter-tag", "A"],
    ]);
    const tag = laid[1];
    const cell = boxOf(l, "cell-1-2");
    if (tag?.el !== "text") throw new Error("no tag");
    expect(tag.x).toBeLessThan(cell.x + cell.width / 2);
    expect(tag.y).toBeLessThan(cell.y + cell.height / 2);
    expect(within({ x: tag.x, y: tag.y, width: 0, height: 0 }, cell)).toBe(true);
  });

  test("labels each cell by its row and place value, the result by its name, each carry and column, in English and Russian", () => {
    const letters = named("sums-column-letters");
    const l = layout(letters, PANEL);
    const state = { filled: { "cell-1-2": 6 }, chosen: null };
    const en = new Map(partsOf(l, letters, state, "en").map((p) => [p.id, p]));
    expect(en.get("cell-1-2")).toMatchObject({ label: "Row 1, tens: letter A", look: "6" });
    expect(en.get("cell-3-1")?.label).toBe("Result, ones: 1");
    expect(en.get("carry-2")?.label).toBe("Carry over the tens: empty");
    expect(en.get("column-2")?.label).toBe("The tens column");
    expect(en.get("column-2")?.outline).toHaveLength(1);
    const ru = new Map(partsOf(l, letters, state, "ru").map((p) => [p.id, p.label]));
    expect(ru.get("cell-1-2")).toBe("Строка 1, десятки: буква A");
    expect(ru.get("cell-3-1")).toBe("Результат, единицы: 1");
    expect(ru.get("carry-2")).toBe("Перенос над разрядом: десятки: пусто");
    expect(ru.get("column-1")).toBe("Столбец: единицы");
    const stars = named("sums-column-stars");
    const starred = partsOf(layout(stars, PANEL), stars, sums.start(stars), "en");
    expect(starred.find((p) => p.id === "cell-1-1")?.label).toBe("Row 1, ones: star");
    const big = named("sums-column-hundreds");
    const hundred = partsOf(layout(big, PANEL), big, sums.start(big), "ru");
    expect(hundred.find((p) => p.id === "column-3")?.label).toBe("Столбец: сотни");
    const less = named("sums-column-difference");
    const lent = (lang: "en" | "ru") =>
      partsOf(layout(less, PANEL), less, sums.start(less), lang).find((p) => p.id === "carry-2");
    expect(lent("en")?.label).toBe("Borrow from the tens: empty");
    expect(lent("ru")?.label).toBe("Заём из разряда: десятки: пусто");
  });
});

describe("the solver's showings on a column", () => {
  test("its steps from the ones, a badge within each place, each column a step rings marked round its band", () => {
    for (const width of [PANEL, 640]) {
      const l = layout(hundreds, width);
      const steps = stepsShown(hundreds);
      if (typeof steps === "string") throw new Error(steps);
      expect(steps.steps.slice(0, 2)).toEqual(["cell-3-1", "carry-2"]);
      const { figures, marks } = shownLaid(l, steps);
      const badges = figures.filter((f) => f.look === "shown-badge");
      expect(badges).toHaveLength(steps.steps.length);
      for (const [i, badge] of badges.entries()) {
        if (badge.el !== "rect") throw new Error("a badge is a rectangle");
        expect(within(badge, boxOf(l, steps.steps[i] as string))).toBe(true);
      }
      const parts = new Map(partsOf(l, hundreds, sums.start(hundreds), "en").map((p) => [p.id, p]));
      expect(marks.map((m) => m.id)).toContain("column-1");
      for (const mark of marks) {
        const part = parts.get(mark.id);
        if (part === undefined) throw new Error(mark.id);
        const shape = markShape(mark, part, l);
        expect("polygon" in shape).toBe(true);
      }
    }
    const answer = answerShown(hundreds);
    if (typeof answer === "string") throw new Error(answer);
    expect(answer.numbers.get("cell-3-3")).toBe(1);
  });
});
