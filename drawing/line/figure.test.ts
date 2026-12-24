// Figures of squares on the stage: every figure of a line on cells of one size, standing on the
// ground of its place; the squares added told apart by a mark; the squares that are parts wide
// enough for a finger on a phone's sheet; and a figure's name in both languages.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { squarePart, squaresOf } from "../../kinds/line/figure.ts";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import { FIGURES } from "./box.ts";
import { cellOf, squareBox } from "./figure.ts";
import { layout, nearest, placeBox, TARGET } from "./layout.ts";
import { picture, squaresLaid, stageParts } from "./picture.ts";
import { bounds, VIEW } from "./shapes.ts";
import { stageMarks } from "./showing.ts";
import { thingName } from "./text.ts";
import { FIGURE, figureSize, thingFigures } from "./thing.ts";

/** The widget on a phone's sheet beside the tool bar. */
const PHONE = 298;

const scene = (input: unknown): Scene => {
  const read = line.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const vector = (name: string): Scene =>
  scene(
    (
      JSON.parse(
        readFileSync(new URL(`../../kinds/line/vectors/${name}.json`, import.meta.url), "utf8"),
      ) as { scene: unknown }
    ).scene,
  );
const stages = vector("patterns-3-key-squares");

describe("a figure of squares", () => {
  test("stands on the ground of its square in the middle, on cells of the line's one size", () => {
    const figure = { figure: ["#.", "#+"], side: 4 };
    const [top, left, added] = squaresOf(figure).map((square) => cellOf(figure, square));
    expect(top).toEqual({ x: 25, y: 50, width: 25, height: 25 });
    expect(left).toEqual({ x: 25, y: 75, width: 25, height: 25 });
    expect(added).toEqual({ x: 50, y: 75, width: 25, height: 25 });
  });

  test("draws each square, those added in another colour with a mark, within the square", () => {
    const drawn = thingFigures({ figure: ["##", "#+"], side: 2 });
    expect(drawn.map((figure) => figure.look)).toEqual([
      "p-blue",
      "p-blue",
      "p-blue",
      "p-orange",
      "m-orange",
    ]);
    for (const figure of drawn) {
      const box = bounds(figure);
      expect(Math.min(box.x0, box.y0)).toBeGreaterThanOrEqual(0);
      expect(Math.max(box.x1, box.y1)).toBeLessThanOrEqual(VIEW);
    }
  });

  test("is named by its squares and how many its stage added, in both languages", () => {
    const named = (cells: string, lang: "en" | "ru") =>
      thingName({ figure: [cells], side: 10 }, lang);
    expect(named("#", "en")).toBe("a figure of 1 square");
    expect(named("##++", "en")).toBe("a figure of 4 squares, 2 added");
    expect(named("#", "ru")).toBe("фигура из 1 клетки");
    expect(named("##+++", "ru")).toBe("фигура из 5 клеток, добавлено: 3");
  });

  test("takes a wider slot of its row, and a larger cell of the box", () => {
    expect(figureSize(FIGURE.slot)).toBe(FIGURE.slot - FIGURE.apart);
    const stairs = vector("patterns-3-staircase-figure");
    const wide = layout(stairs.line, 630);
    expect(wide.thing).toBeGreaterThan(48);
    expect(wide.box?.size).toBe(FIGURES.thing);
    expect(layout(vector("patterns-3-staircase-thing").line, 630).box?.size).toBeLessThan(48);
  });
});

describe("a place that holds a figure", () => {
  test("takes a touch wherever the figure is drawn", () => {
    const stairs = vector("patterns-3-staircase-figure");
    const l = layout(stairs.line, 630);
    const at = l.spots[4]?.at ?? { x: 0, y: 0 };
    expect(placeBox(l, 4).width).toBeGreaterThanOrEqual(l.thing);
    expect(nearest(l, { x: at.x - l.thing / 2 + 2, y: at.y })).toBe(4);
  });
});

describe("the squares that are parts", () => {
  const shown = picture(stages, line.start(stages));
  const l = layout(stages.line, PHONE);

  test("lie where the figure draws them, each wide enough for a finger on a phone's sheet", () => {
    const laid = squaresLaid(shown, l);
    expect(laid).toHaveLength(11);
    for (const { box } of laid) expect(box.width).toBeGreaterThanOrEqual(TARGET);
    const [first] = laid;
    const thing = stages.line.things.get("s1");
    if (first === undefined || thing === undefined || !("figure" in thing)) throw new Error("s1");
    expect(first.id).toBe(squarePart(1, first.square));
    expect(first.box).toEqual(
      squareBox(thing, first.square, (l.spots[0] as { at: { x: number; y: number } }).at, l.thing),
    );
  });

  test("are named by where they are, one added said so, and marked by a frame", () => {
    const grown = scene({
      line: {
        places: 2,
        things: { s1: { figure: ["#", "#"] }, s2: { figure: ["..", "#.", "#.", "#+"] } },
        holds: ["s1", "s2"],
        first: 1,
        squares: true,
      },
      operations: {},
    });
    const [added, laid] = [picture(grown, line.start(grown)), layout(grown.line, PHONE)];
    const label = (lang: "en" | "ru") =>
      stageParts(added, laid, lang).find((part) => part.id === "square-2-4-2");
    expect(label("en")).toMatchObject({
      label: "Square of place 2, row 4, column 2, added",
      look: "added",
    });
    expect(label("ru")?.label).toBe("Клетка на месте 2, ряд 4, столбец 2, добавлена");
    const marks = stageMarks(shown, l, [
      { id: "square-2-4-2", kind: "lesson" },
      { id: "square-9-1-1", kind: "lesson" },
    ]);
    expect(marks).toEqual([{ kind: "lesson", outline: expect.any(String) }]);
  });

  // The least side of a square is held by the kind's limits, on every count of places it takes.
  test("keep a finger's room at the largest figure of every count of places", () => {
    for (const [places, side] of [
      [2, 5],
      [3, 3],
      [4, 2],
      [5, 2],
    ] as const) {
      const row = scene({
        line: {
          places,
          things: { a: { figure: Array(side).fill("#".repeat(side)) } },
          holds: Array(places).fill("a"),
          squares: true,
        },
        operations: {},
      });
      const laid = squaresLaid(picture(row, line.start(row)), layout(row.line, PHONE));
      expect(laid).toHaveLength(places * side * side);
      for (const { box } of laid) expect(box.width).toBeGreaterThanOrEqual(TARGET);
    }
  });
});
