// The small figure of each part of a thing of bars: within the square of 100, painted by a thing's
// paints alone, and no two alike; and the head over a fence, the same for every kind.
import { describe, expect, test } from "vitest";
import { partNames } from "../../kinds/bars/scene.ts";
import { bounds, VIEW } from "../line/shapes.ts";
import { PAINTS } from "../line/thing.ts";
import { HEAD_FIGURES, PART_FIGURES } from "./parts.ts";

describe("a part's figure", () => {
  test("is drawn for each part the kind names, and no two alike", () => {
    expect(Object.keys(PART_FIGURES).sort()).toEqual([...partNames].sort());
    const looks = new Set(
      [...partNames.map((part) => PART_FIGURES[part]), HEAD_FIGURES].map((f) => JSON.stringify(f)),
    );
    expect(looks.size).toBe(partNames.length + 1);
  });

  test("lies within the square, painted by a thing's paints, as the head does", () => {
    const named = new Set(PAINTS.map((p) => `p-${p}`));
    const figures = { ...PART_FIGURES, head: HEAD_FIGURES };
    for (const part of [...partNames, "head" as const]) {
      expect(figures[part].length, part).toBeGreaterThan(0);
      for (const drawn of figures[part]) {
        const b = bounds(drawn);
        expect([b.x0 >= 0, b.y0 >= 0, b.x1 <= VIEW, b.y1 <= VIEW], part).toEqual([
          true,
          true,
          true,
          true,
        ]);
        expect(named.has(drawn.look), drawn.look).toBe(true);
      }
    }
  });
});
