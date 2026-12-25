import { describe, expect, test } from "vitest";
import { sums } from "../../kinds/sums/index.ts";
import type { Box } from "../frame.ts";
import type { Drawn } from "../line/shapes.ts";
import { COLUMN_BAND, columnLaid, columnSizes } from "./columnLayout.ts";
import { type Tap, tapSaid, targets } from "./gesture.ts";
import { BESIDE, layout, SIZES, TARGET } from "./layout.ts";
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
    // The figure centred in the panel left of its box.
    const room = 2 * BESIDE.gap.column + BESIDE.perLine * BESIDE.cell.width;
    expect(l.figure.x + l.figure.width / 2).toBeCloseTo((PANEL - room) / 2, 9);
  });

  test("on a phone the box of digits at the right, two to a line, past a hairline down the panel; on an iPad under the column", () => {
    for (const [name, height] of [
      ["digits-2-key", 208],
      ["digits-2-fork", 254],
    ] as const) {
      const scene = named(name);
      const l = layout(scene, PANEL);
      const cells = l.cards.map((card) => card.cell);
      expect(cells).toHaveLength(10);
      expect(l.card).toBe(30);
      for (const [i, cell] of cells.entries()) {
        expect([cell.width, cell.height]).toEqual([42, 38]);
        expect(cell.x).toBe((cells[i % 2] as Box).x);
        expect(cell.y).toBe((cells[0] as Box).y + Math.floor(i / 2) * 38);
        expect(cell.x).toBeGreaterThan(right(l.figure));
      }
      const down = l.figures.filter((f) => f.el === "rect" && f.look === "rule" && f.height > 100);
      expect(down).toHaveLength(1);
      expect(l.height).toBe(height);
      // Under it, at the same width, the panel would stand 80 past the column.
      expect(l.height).toBeLessThan(bottom(l.figure) + 2 * SIZES.phone.cell.height);
      const wide = layout(scene, 640);
      for (const card of wide.cards) expect(card.cell.y).toBeGreaterThan(bottom(wide.figure));
    }
    // A panel too narrow to hold the two side by side lays the digits under the column.
    const hundredsNarrow = layout(hundreds, 270);
    for (const card of hundredsNarrow.cards) {
      expect(card.cell.y).toBeGreaterThan(bottom(hundredsNarrow.figure));
    }
  });

  test("on a phone a column of four digits is narrower, the box still beside it, each place a finger's size", () => {
    const sizes = SIZES.phone.column;
    expect(columnSizes(sizes, 3)).toBe(sizes);
    expect(columnSizes(sizes, 4)).toMatchObject({ ...sizes.wide, rule: sizes.rule });
    const tablet = SIZES.ipad.column;
    expect(columnSizes(tablet, 4)).toBe(tablet);
    const scene = named("sums-column-thousands");
    const l = layout(scene, PANEL);
    const panel = { x: 0, y: 0, width: PANEL, height: l.height };
    const cell = boxOf(l, "cell-2-4");
    expect([cell.width, cell.height]).toEqual([36, 44]);
    for (const place of targetsOf(l, scene)) {
      expect(Math.min(place.box.width, place.box.height)).toBeGreaterThanOrEqual(TARGET);
      expect(within(place.box, panel), place.id).toBe(true);
    }
    for (const card of l.cards) {
      expect(card.cell.x).toBeGreaterThan(right(l.figure));
      expect(right(card.cell)).toBeLessThanOrEqual(l.width);
    }
  });

  test("the column and the digits a step shows stand where they were when it hides others, or the whole box", () => {
    const scene = named("digits-2-key");
    const l = layout(scene, PANEL);
    const some = layout(scene, PANEL, ["box-0", "box-8", "box-9"]);
    expect(some.places).toEqual(l.places);
    expect(some.cards.map((c) => c.id)).toEqual([1, 2, 3, 4, 5, 6, 7].map((n) => `box-${n}`));
    expect(some.cards).toEqual(l.cards.slice(1, 8));
    const none = layout(scene, PANEL, ["box"]);
    expect(none.box).toBeNull();
    expect(none.places).toEqual(l.places);
    expect(none.height).toBe(bottom(none.figure) + SIZES.phone.top);
    expect(none.figures.some((f) => f.look === "rule")).toBe(false);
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

describe("the marks round a column's parts", () => {
  test("the farthest keeps off the next column's digits and, on a phone, the box of digits", () => {
    for (const width of [PANEL, 640]) {
      const l = layout(hundreds, width);
      // A digit is at most seven tenths of its type wide.
      const half = l.type * 0.35;
      for (const line of l.lines) {
        const c = Number(line.id.slice("column-".length));
        for (const { id, box, outline } of [
          { id: line.id, box: line.box, outline: [line.outline] },
          { id: `cell-3-${c}`, box: boxOf(l, `cell-3-${c}`), outline: undefined },
        ]) {
          const shape = markShape(
            { id, kind: "hint" },
            { id, box, ...(outline === undefined ? {} : { outline }) },
            l,
          );
          const xs =
            "polygon" in shape ? shape.polygon.map((p) => p.x) : [shape.rect.x, right(shape.rect)];
          for (const p of l.places.filter(
            (q) => q.id.startsWith("cell-") && !q.id.endsWith(`-${c}`),
          )) {
            const clear = p.at.x + half < Math.min(...xs) || p.at.x - half > Math.max(...xs);
            expect(clear, `${width} ${id} ${p.id}`).toBe(true);
          }
          if (width === PANEL)
            expect(Math.max(...xs)).toBeLessThan((l.cards[0] as { cell: Box }).cell.x);
        }
      }
    }
  });

  test("a hint on both carry places: each ring keeps off the other place", () => {
    for (const width of [PANEL, 640]) {
      const l = layout(hundreds, width);
      const ring = (id: string): Box => {
        const shape = markShape({ id, kind: "highlight" }, { id, box: boxOf(l, id) }, l);
        if ("polygon" in shape) throw new Error("a carry's mark is a rectangle");
        return shape.rect;
      };
      expect(right(ring("carry-3"))).toBeLessThan(boxOf(l, "carry-2").x);
      expect(ring("carry-2").x).toBeGreaterThan(right(boxOf(l, "carry-3")));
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
    expect(en.get("box")?.label).toBe("The box of digits");
    expect(en.get("box-3")?.label).toBe("Digit 3");
    const ru = new Map(partsOf(l, letters, state, "ru").map((p) => [p.id, p.label]));
    expect(ru.get("cell-1-2")).toBe("Строка 1, десятки: буква A");
    expect(ru.get("cell-3-1")).toBe("Результат, единицы: 1");
    expect(ru.get("carry-2")).toBe("Перенос над разрядом: десятки: пусто");
    expect(ru.get("column-1")).toBe("Столбец: единицы");
    expect(ru.get("box")).toBe("Ящик цифр");
    expect(ru.get("box-3")).toBe("Цифра 3");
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

describe("what the panel says of a tap on a column", () => {
  test("a place chosen waits for a digit of the box, and a digit before a place says a place comes first", () => {
    const scene = named("digits-2-key");
    const l = layout(scene, PANEL);
    const parts = partsOf(l, scene, sums.start(scene), "en");
    const reach = targets(l, scene);
    const of = (id: string) => reach.find((t) => t.id === id) as (typeof reach)[number];
    const said = (tap: Tap, id: string, lang: "en" | "ru") =>
      tapSaid(tap, of(id), parts, undefined, lang, 0, true);
    const first: Tap = { place: null, placeFirst: true };
    expect(said(first, "box-3", "en")).toBe("Tap a place first, then a digit.");
    expect(said(first, "box-3", "ru")).toBe("Сначала нажми на место, потом на цифру.");
    const picked: Tap = { place: "carry-2", picked: true };
    expect(said(picked, "carry-2", "en")).toBe(
      "Carry over the tens: empty: tap a digit in the box to put it there.",
    );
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
