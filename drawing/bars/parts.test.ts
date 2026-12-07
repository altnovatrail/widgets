// The small figure of each part of a thing of bars: within the square of 100, painted by a thing's
// paints alone, and no two alike.
import { describe, expect, test } from "vitest";
import { partNames } from "../../kinds/bars/scene.ts";
import { bounds, VIEW } from "../line/shapes.ts";
import { PAINTS } from "../line/thing.ts";
import { PART_FIGURES } from "./parts.ts";

describe("a part's figure", () => {
  test("is drawn for each part the kind names, and no two alike", () => {
    expect(Object.keys(PART_FIGURES).sort()).toEqual([...partNames].sort());
    const looks = new Set(partNames.map((part) => JSON.stringify(PART_FIGURES[part])));
    expect(looks.size).toBe(partNames.length);
  });

  test("lies within the square, painted by a thing's paints", () => {
    const named = new Set(PAINTS.map((p) => `p-${p}`));
    for (const part of partNames) {
      expect(PART_FIGURES[part].length, part).toBeGreaterThan(0);
      for (const drawn of PART_FIGURES[part]) {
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
