// Pip's box of solids: its cells at the brief's sizes — three things in cells of 64, five in cells
// of 56, six number cards in cells of 46 by 40, 276 wide —, in one centred line split by
// hairlines under a hairline across the panel, narrower where the line would pass it; each thing
// drawn within its cell — a picture as a view given, a side by its words, a building with its arrow
// but where its front is at the left, a card by its number — with its part and its label; on every
// scene vector the kind reads, every cell a finger's size within the panel.
import { describe, expect, test } from "vitest";
import { bounds } from "../line/shapes.ts";
import { cellOf, HAIR, layBox } from "./box.ts";
import { SIZES } from "./sizes.ts";
import { named, read, SHEET, vectors, within } from "./vectors.fixture.ts";

const phone = SIZES.phone;
const thing = (file: string, id: string, width = SHEET) => {
  const found = layBox(named(file), width, 0, phone, "en")?.things.find((t) => t.thing === id);
  if (found === undefined) throw new Error(`no thing ${id}`);
  return found;
};

describe("the cells", () => {
  test("hold three things at 64 by 64 on a phone, centred under a hairline across the panel", () => {
    const box = layBox(named("solids-lesson-riddle"), SHEET, 100, phone, "en");
    expect(box?.id).toBe("box");
    expect(box?.label).toBe("Pip's box");
    expect(box?.things.map((t) => [t.id, t.box.width, t.box.height])).toEqual([
      ["box-a", 64, 64],
      ["box-b", 64, 64],
      ["box-c", 64, 64],
    ]);
    const total = 3 * 64 + 2 * HAIR;
    expect(box?.box).toEqual({ x: (SHEET - total) / 2, y: 107, width: total, height: 64 });
    expect(box?.figures[0]).toMatchObject({ el: "rect", look: "hair", x: 0, y: 100, width: SHEET });
    expect(box?.figures.filter((f) => f.look === "hair")).toHaveLength(3);
    expect(box?.bottom).toBe(107 + 64 + 6);
  });

  test("hold five things at 56 by 56 and six cards at 46 by 40, 276 wide", () => {
    const five = layBox(named("views-tall-one-at-back"), SHEET, 0, phone, "en");
    expect(five?.things.every((t) => t.box.width === 56 && t.box.height === 56)).toBe(true);
    const cards = layBox(named("solids-cubes-key"), SHEET, 0, phone, "en");
    expect(cards?.things.map((t) => t.id)).toEqual(
      ["1", "2", "3", "5", "6", "7"].map((n) => `box-${n}`),
    );
    expect(cards?.things.every((t) => t.box.width === 46 && t.box.height === 40)).toBe(true);
    expect(6 * 46).toBe(276);
    expect(cellOf(named("solids-cubes-key").box, SIZES.ipad)).toEqual(SIZES.ipad.card);
    expect(cellOf(named("solids-lesson-riddle").box, SIZES.ipad)).toEqual({
      width: 96,
      height: 88,
    });
  });

  test("narrow where the line would pass the panel", () => {
    const box = layBox(named("views-tall-one-at-back"), 200, 0, phone, "en");
    const width = (200 - 4 * HAIR) / 5;
    expect(box?.things.every((t) => t.box.width === width)).toBe(true);
    expect(box?.box.x).toBe(0);
  });

  test("lay nothing where the box is empty", () => {
    expect(layBox(read({ building: { rows: [[1]] } }), SHEET, 0, phone, "en")).toBeNull();
  });
});

describe("a thing in its cell", () => {
  test("is a picture from a side or from above at squares of 12, a view's ground under a side's", () => {
    const a = thing("solids-lesson-riddle", "a");
    expect(a.label).toBe("Columns 2, 1 and 3");
    const squares = a.figures.filter((f) => f.look.startsWith("square"));
    expect(squares).toHaveLength(9);
    expect(squares[0]).toMatchObject({ width: 12, height: 12 });
    expect(a.figures.filter((f) => f.look === "ground small")).toHaveLength(1);
    const c = thing("solids-lesson-riddle", "c");
    expect(c.label).toBe("From above: front row place 1, 2 and 3");
    expect(c.figures.some((f) => f.look.startsWith("ground"))).toBe(false);
    expect(thing("solids-lesson-key", "c").label).toBe(
      "From above: back row place 1 and 2; front row place 1 and 3",
    );
  });

  test("is a side by its words, its label or the scene's caption", () => {
    const front = thing("views-hana-draws-a-side", "front");
    expect(front.label).toBe("front");
    expect(front.figures).toEqual([
      expect.objectContaining({ el: "text", look: "side-words", text: "front" }),
    ]);
    const labelled = layBox(
      read({
        building: { rows: [[1, 2]] },
        views: [{ id: "ben", shows: [2, 1], label: "Ben's picture" }],
        box: [
          { id: "behind", side: "back", label: "Behind all the towers" },
          { id: "front", side: "front" },
        ],
        words: { front: "In front" },
        goal: { side: "ben" },
      }),
      SHEET,
      0,
      phone,
      "en",
    );
    const behind = labelled?.things[0];
    expect(behind?.label).toBe("Behind all the towers");
    expect(behind?.figures.length).toBeGreaterThan(1);
    expect(labelled?.things[1]?.label).toBe("In front");
  });

  test("is a building with its arrow, but none where its front is at the left", () => {
    const marked = thing("views-building-from-two-sides", "a");
    expect(marked.figures.some((f) => f.look === "arrow small")).toBe(true);
    expect(marked.figures.some((f) => f.el === "text")).toBe(false);
    expect(marked.label).toMatch(/^Building: back row /);
    const left = thing("views-front-and-right-cubes", "a");
    expect(left.figures.some((f) => f.look.startsWith("arrow"))).toBe(false);
    // Its one row of three drawn as seen from its right: three squares of floor going back, the
    // front one at the left.
    const floors = left.figures.filter((f) => f.look === "floor small").map((f) => bounds(f).y0);
    expect(new Set(floors).size).toBe(3);
    const front = thing("views-building-from-two-sides", "c");
    expect(front.figures.some((f) => f.look === "arrow small")).toBe(true);
    expect(left.label).toBe("Building: front row 1, 1 and 2, front at the left");
    expect(
      layBox(named("views-front-and-right-cubes"), SHEET, 0, phone, "ru")?.things[1]?.label,
    ).toBe("Постройка: задний ряд 0, 2 и 2; передний ряд 1, 1 и 0, перед слева");
  });

  test("is a card by its number", () => {
    const six = thing("solids-cubes-key", "6");
    expect(six.label).toBe("6");
    expect(six.figures.map((f) => f.look)).toEqual(["card", "card-number"]);
    expect(six.figures[1]).toMatchObject({ size: 20, text: "6" });
  });
});

describe("every box of every scene vector", () => {
  test("lays every cell a finger's size within the panel, every figure within its cell", () => {
    for (const { file, scene } of vectors)
      for (const [width, s] of [
        [SHEET, phone],
        [640, SIZES.ipad],
      ] as const) {
        const box = layBox(scene, width, 0, s, "en");
        if (box === null) continue;
        for (const t of box.things) {
          expect(t.box.width, file).toBeGreaterThanOrEqual(24);
          expect(t.box.height, file).toBeGreaterThanOrEqual(24);
          expect(within(t.box, { x: 0, y: 0, width, height: box.bottom }), file).toBe(true);
          expect(t.label.length, file).toBeGreaterThan(0);
          for (const f of t.figures) {
            if (f.el === "text") continue;
            const b = bounds(f);
            const box = { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
            expect(within(box, t.box, 0.1), `${file} ${t.id} ${f.look}`).toBe(true);
          }
        }
      }
  });
});
