import { describe, expect, test } from "vitest";
import { sums } from "../../kinds/sums/index.ts";
import type { State } from "../../kinds/sums/kind.ts";
import { parts } from "../../kinds/sums/parts.ts";
import type { Box } from "../frame.ts";
import type { Drawn } from "../line/shapes.ts";
import { layout } from "./layout.ts";
import { partsOf, shownFigures, spentCards, supposedNumbers, targetsOf } from "./shown.ts";
import { language } from "./text.ts";
import { named, PANEL, sceneOf, vectors, WIDTHS, within } from "./vectors.fixture.ts";

const texts = (figures: readonly Drawn[]) =>
  figures.flatMap((f) => (f.el === "text" ? [[f.look, f.text]] : []));

const key = named("sums-key");

describe("what a state lays", () => {
  test("the key at its start: the numbers given in ink, the '?' in violet, every card plain", () => {
    const l = layout(key, PANEL);
    const { figures, stamps } = shownFigures(l, key, { filled: {}, chosen: null });
    expect(texts(figures)).toEqual([
      ["number", "2"],
      ["asked-sign", "?"],
      ["number", "7"],
      ["number", "15"],
    ]);
    expect(stamps).toHaveLength(9);
    expect(stamps.every((s) => s.look === "thing")).toBe(true);
    expect(figures.some((f) => f.look === "chosen")).toBe(false);
    for (const [i, s] of stamps.entries()) {
      expect(within(s.box, l.cards[i]?.cell ?? s.box)).toBe(true);
      expect(s.box.width).toBe(32);
    }
  });

  test("step 2's try: 5 on the '?' in violet, 7 and 12 put in the middle row in ink", () => {
    const l = layout(key, PANEL);
    const state: State = {
      filled: { "brick-1-2": 5, "brick-2-1": 7, "brick-2-2": 12 },
      chosen: null,
    };
    expect(texts(shownFigures(l, key, state).figures)).toEqual([
      ["number", "2"],
      ["number asked", "5"],
      ["number", "7"],
      ["number filled", "7"],
      ["number filled", "12"],
      ["number", "15"],
    ]);
    const said = partsOf(l, key, state, "en");
    expect(said.find((p) => p.id === "brick-2-2")).toMatchObject({
      label: "Row 2, brick 2: empty",
      look: "12",
    });
    expect(said.find((p) => p.id === "brick-1-2")).toMatchObject({
      label: "Row 1, brick 2: ?",
      look: "5",
    });
  });

  test("the riddle's card chosen lies on a disc, and says so", () => {
    const riddle = named("sums-riddle");
    const l = layout(riddle, PANEL);
    const state: State = { filled: {}, chosen: 5 };
    const disc = shownFigures(l, riddle, state).figures.find((f) => f.look === "chosen");
    const cell = l.cards.find((c) => c.id === "box-5")?.cell;
    expect(disc).toMatchObject({
      el: "circle",
      cx: (cell?.x ?? 0) + 23,
      cy: (cell?.y ?? 0) + 20,
      r: 20,
    });
    const said = partsOf(l, riddle, state, "ru");
    expect(said.find((p) => p.id === "box-5")).toMatchObject({
      label: "Карточка 5",
      look: "выбрана",
    });
    expect(said.find((p) => p.id === "box")?.label).toBe("Варианты");
  });

  test("a pool's spent cards lie faded, the first of a number first, and say so", () => {
    const pool = named("sums-pool-cases");
    const l = layout(pool, PANEL);
    const one: State = { filled: { "slot-1": 5 }, chosen: null };
    expect([...spentCards(pool, one)]).toEqual(["box-5"]);
    const both: State = { filled: { "slot-1": 5, "slot-3": 5 }, chosen: null };
    expect([...spentCards(pool, both)]).toEqual(["box-5", "box-5-2"]);
    expect(shownFigures(l, pool, both).stamps.map((s) => s.look)).toEqual([
      "thing faded",
      "thing faded",
      "thing",
    ]);
    expect(
      partsOf(l, pool, both, "en")
        .filter((p) => p.look === "used")
        .map((p) => p.id),
    ).toEqual(["box-5", "box-5-2"]);
    // The card chosen is the first of its number not spent.
    const chosen = shownFigures(l, pool, { filled: { "slot-1": 5 }, chosen: 5 }).figures.find(
      (f) => f.look === "chosen",
    );
    const second = l.cards[1]?.cell;
    expect(chosen).toMatchObject({ cx: (second?.x ?? 0) + 23 });
    // A box with no pool spends nothing.
    expect(spentCards(key, { filled: { "brick-1-2": 3 }, chosen: null }).size).toBe(0);
  });
});

describe("the parts", () => {
  test("the fork's circles, lines with their bands as outlines, the box and its cards, in the kind's order", () => {
    const fork = named("sums-fork");
    const l = layout(fork, PANEL);
    const said = partsOf(l, fork, { filled: {}, chosen: null }, "en");
    expect(said.map((p) => p.id)).toEqual(parts(fork).map((p) => p.id));
    expect(said.slice(0, 2).map((p) => p.label)).toEqual(["Circle 1: 5", "Circle 2: ?"]);
    expect(said.find((p) => p.id === "slot-3")?.label).toBe("Circle 3: empty");
    const right = said.find((p) => p.id === "line-right");
    expect(right?.label).toBe("The right side: circles 1, 2, 3");
    expect(right?.outline).toEqual([l.lines[0]?.outline]);
    expect(said.find((p) => p.id === "line-left")?.label).toBe("The left side: circles 5, 6, 1");
    expect(said.find((p) => p.id === "box-3")?.label).toBe("Card 3");
  });

  test("a tag says its line and its sum, in either language", () => {
    const own = named("number-puzzles-triangle-own-sums");
    const l = layout(own, PANEL);
    const state: State = { filled: {}, chosen: null };
    expect(partsOf(l, own, state, "en").find((p) => p.id === "sum-left")?.label).toBe(
      "The left side: sum 12",
    );
    expect(
      partsOf(l, own, state, language("ru-RU")).find((p) => p.id === "sum-bottom")?.label,
    ).toBe("Нижняя сторона: сумма 9");
  });

  test("a cross's lines are its row and its column", () => {
    const cross = sceneOf({
      magic: { shape: "cross", slots: [1, null, 2, null, 3], sums: { row: 9, column: 6 } },
      box: [3, 4],
    });
    const l = layout(cross, PANEL);
    const said = partsOf(l, cross, {}, "ru");
    expect(said.find((p) => p.id === "line-row")?.label).toBe("Ряд: левый, средний, правый кружки");
    expect(said.find((p) => p.id === "line-column")?.label).toBe(
      "Столбец: верхний, средний, нижний кружки",
    );
    expect(said.find((p) => p.id === "sum-column")?.label).toBe("Столбец: сумма 6");
    expect(said.filter((p) => p.id.startsWith("slot-")).map((p) => p.label)).toEqual([
      "Верхний кружок: 1",
      "Левый кружок: пусто",
      "Средний кружок: 2",
      "Правый кружок: пусто",
      "Нижний кружок: 3",
    ]);
    const en = partsOf(l, cross, {}, "en");
    expect(en.find((p) => p.id === "slot-3")?.label).toBe("Middle circle: 2");
    expect(en.find((p) => p.id === "line-row")?.label).toBe("Row: left, middle, right circles");
  });

  test("a cross of nine circles counts them, as a triangle does", () => {
    const tiles = named("number-puzzles-3-two-lines-of-tiles");
    const l = layout(tiles, PANEL);
    const en = partsOf(l, tiles, sums.start(tiles), "en");
    expect(en.find((p) => p.id === "slot-2")?.label).toBe("Circle 2: ?");
    expect(en.find((p) => p.id === "line-column")?.label).toBe("Column: circles 1, 2, 5, 8, 9");
    const ru = partsOf(l, tiles, sums.start(tiles), "ru");
    expect(ru.find((p) => p.id === "slot-2")?.label).toBe("Кружок 2: ?");
    expect(ru.find((p) => p.id === "line-row")?.label).toBe("Ряд: кружки 3, 4, 5, 6, 7");
  });

  test("a grid's boxes are squares by their outlines, its lines rows, columns and diagonals", () => {
    const grid = named("sums-grid-diagonals");
    const l = layout(grid, PANEL);
    const en = partsOf(l, grid, sums.start(grid), "en");
    const box = en.find((p) => p.id === "slot-8");
    expect(box?.label).toBe("Box 8: ?");
    const b = box?.box as Box;
    expect(box?.outline).toEqual([
      [
        { x: b.x, y: b.y },
        { x: b.x + b.width, y: b.y },
        { x: b.x + b.width, y: b.y + b.height },
        { x: b.x, y: b.y + b.height },
      ],
    ]);
    expect(en.find((p) => p.id === "line-row-1")?.label).toBe("Row 1: boxes 1, 2, 3");
    expect(en.find((p) => p.id === "line-diagonal-2")?.label).toBe(
      "The diagonal from the top right: boxes 3, 5, 7",
    );
    expect(en.find((p) => p.id === "sum-column-2")?.label).toBe("Column 2: sum 38");
    const ru = partsOf(l, grid, sums.start(grid), "ru");
    expect(ru.find((p) => p.id === "slot-1")?.label).toBe("Клетка 1: 8");
    expect(ru.find((p) => p.id === "line-column-3")?.label).toBe("Столбец 3: клетки 3, 6, 9");
    expect(ru.find((p) => p.id === "line-diagonal-1")?.label).toBe(
      "Диагональ от левого верхнего угла: клетки 1, 5, 9",
    );
    expect(ru.find((p) => p.id === "sum-row-2")?.label).toBe("Ряд 2: сумма 37");
    // A circle has no outline of its own: it is ringed round its box.
    const fork = named("sums-fork");
    const circle = partsOf(layout(fork, PANEL), fork, sums.start(fork), "en");
    expect(circle.find((p) => p.id === "slot-1")?.outline).toBeUndefined();
  });

  test("a tap acts on each place to fill, then each card", () => {
    const l = layout(key, PANEL);
    expect(targetsOf(l, key).map((t) => t.id)).toEqual([
      "brick-1-2",
      "brick-2-1",
      "brick-2-2",
      ...l.cards.map((c) => c.id),
    ]);
  });
});

describe("every vector at every state", () => {
  test.each(vectors.map((v) => [v.file, v] as const))("%s", (_, v) => {
    const { scene } = v;
    const ids = parts(scene).map((p) => p.id);
    for (const width of WIDTHS) {
      const l = layout(scene, width);
      const panel = { x: 0, y: 0, width, height: l.height };
      for (const state of v.states) {
        const at = `${v.file} ${width} ${JSON.stringify(state)}`;
        for (const lang of ["en", "ru"] as const) {
          const said = partsOf(l, scene, state, lang);
          expect(
            said.map((p) => p.id),
            at,
          ).toEqual(ids);
          for (const p of said) {
            expect(within(p.box, panel), at).toBe(true);
            expect(p.label, at).not.toBe("");
          }
        }
        const { figures, stamps } = shownFigures(l, scene, state);
        // A number or the "?" stands on each place given or filled, and on the "?" at least.
        expect(figures.filter((f) => f.el === "text").length, at).toBeGreaterThanOrEqual(
          scene.places.filter((p) => p.holds !== null).length,
        );
        for (const [i, s] of stamps.entries()) {
          expect(within(s.box, l.cards[i]?.cell ?? panel), at).toBe(true);
        }
        expect(figures.filter((f) => f.look === "chosen").length, at).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe("a fork's supposition", () => {
  const fork = named("sums-fork");
  const l = layout(fork, PANEL);
  const at = (number: number): State => ({
    filled: {},
    chosen: null,
    supposed: { at: "slot-2", number },
  });

  test("lays the number supposed and what the rules force faded, in place of the '?'", () => {
    const shown = texts(shownFigures(l, fork, at(4)).figures);
    expect(shown.filter(([look]) => look === "number supposed")).toEqual([
      ["number supposed", "4"],
      ["number supposed", "3"],
      ["number supposed", "6"],
    ]);
    expect(shown.some(([look]) => look === "asked-sign")).toBe(false);
    expect(supposedNumbers(null).size).toBe(0);
  });

  test("says each place's number supposed, in both languages", () => {
    const looks = (lang: "en" | "ru") =>
      new Map(partsOf(l, fork, at(4), lang).map((p) => [p.id, p.look]));
    expect(looks("en").get("slot-2")).toBe("4, supposed");
    expect(looks("en").get("slot-3")).toBe("3, supposed");
    expect(looks("ru").get("slot-5")).toBe("6, предположение");
    expect(looks("en").get("slot-1")).toBe("");
  });

  test("says a given number as the panel draws it, though a supposition names its place", () => {
    const laid = {
      at: "slot-2",
      number: 4,
      forced: [{ at: "slot-1", number: 9, by: "line-1" }],
      ring: null,
    };
    const looks = new Map(partsOf(l, fork, at(4), "en", laid).map((p) => [p.id, p.look]));
    expect(looks.get("slot-1")).toBe("");
    expect(looks.get("slot-2")).toBe("4, supposed");
    expect(texts(shownFigures(l, fork, at(4), laid).figures)).toContainEqual(["number", "5"]);
  });

  test("lays the number supposed over one put there before", () => {
    const state = { filled: { "slot-2": 3 }, chosen: null, supposed: { at: "slot-2", number: 6 } };
    const shown = texts(shownFigures(l, fork, state).figures);
    expect(shown).toContainEqual(["number supposed", "6"]);
    expect(shown).not.toContainEqual(["number asked", "3"]);
  });
});
