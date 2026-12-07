// The line of copies: the empty copy first, then the copies by size and from the left, whatever
// order the state holds them in; the key's six copies with the empty one, seven places, the
// seventh on a second line of a phone's panel; a copy the drawing again with its pieces shaded,
// within its place; and nothing where the scene keeps no copies.
import { describe, expect, test } from "vitest";
import type { Copy } from "../../kinds/dots/copies.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import type { Box } from "../frame.ts";
import { bounds } from "../line/shapes.ts";
import { bySize, COPY_INSET, copiesLaid } from "./copies.ts";
import { layout } from "./layout.ts";
import { named, PANEL, sceneOf, within } from "./vectors.fixture.ts";

/** The six triangles of the lesson's key, as its state holds them. */
const SIX: readonly Copy[] = [[1], [1, 2], [1, 2, 3], [2], [2, 3], [3]];

const boxOf = (figure: Parameters<typeof bounds>[0]): Box => {
  const b = bounds(figure);
  return { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
};

describe("the order of the copies", () => {
  test("is by size, then by their pieces from the left", () => {
    expect([...SIX].sort(bySize)).toEqual([[1], [2], [3], [1, 2], [2, 3], [1, 2, 3]]);
    expect(
      [
        [2, 3],
        [1, 3],
        [1, 2],
      ].sort(bySize),
    ).toEqual([
      [1, 2],
      [1, 3],
      [2, 3],
    ]);
  });
});

describe("the line of copies of the lesson's key", () => {
  const l = layout(named("dots-lesson-key-copies"), PANEL);

  test("is the empty copy alone before a copy is kept", () => {
    const laid = copiesLaid(l, []);
    expect(laid?.places).toEqual([
      { id: "copy-new", copy: null, box: { x: 5, y: 275, width: 44, height: 36 } },
    ]);
    expect([laid?.lines, laid?.grows]).toEqual([1, 0]);
    expect(laid?.box).toEqual({ x: 5, y: 275, width: 288, height: 36 });
    // The empty copy: its frame and the drawing, nothing shaded.
    expect(laid?.figures.map((f) => f.look)).toEqual(["copy empty", "copy-line"]);
  });

  test("reads as the count in order, the empty copy first, and goes on under itself", () => {
    const laid = copiesLaid(l, SIX);
    expect(laid?.places.map((place) => place.id)).toEqual([
      "copy-new",
      "copy:1",
      "copy:2",
      "copy:3",
      "copy:1.2",
      "copy:2.3",
      "copy:1.2.3",
    ]);
    // Six places to a line of 288; the seventh starts the next, 40 under.
    expect(laid?.places.map((place) => [Math.round(place.box.x * 10) / 10, place.box.y])).toEqual([
      [5, 275],
      [53.8, 275],
      [102.6, 275],
      [151.4, 275],
      [200.2, 275],
      [249, 275],
      [5, 315],
    ]);
    for (const place of laid?.places ?? []) {
      expect([place.box.width, place.box.height]).toEqual([44, 36]);
    }
    expect([laid?.lines, laid?.grows]).toEqual([2, 40]);
    expect(laid?.box).toEqual({ x: 5, y: 275, width: 288, height: 76 });
  });

  test("keeps five copies on the first line, each place where the sixth line of them has it", () => {
    const five = copiesLaid(l, SIX.slice(0, 5));
    expect(five?.lines).toBe(1);
    expect(five?.places.at(-1)?.box).toEqual(copiesLaid(l, SIX)?.places[5]?.box);
  });

  test("draws a copy as the drawing again within its place, its pieces shaded", () => {
    const laid = copiesLaid(l, [[1, 2]]);
    const [frame, shade, lines] = laid?.figures.slice(2) ?? [];
    const place = laid?.places[1]?.box as Box;
    expect(frame).toEqual({ el: "rect", look: "copy", ...place, rx: 4 });
    expect(shade?.look).toBe("copy-shade");
    expect(lines?.look).toBe("copy-line");
    // The drawing of 12 by 9 in a room of 36 by 28: 36 by 27, in the middle of the place.
    expect(boxOf(lines as Parameters<typeof bounds>[0])).toEqual({
      x: place.x + COPY_INSET,
      y: place.y + 4.5,
      width: 36,
      height: 27,
    });
    // Pieces 1 and 2 are the left two thirds of it.
    const shaded = boxOf(shade as Parameters<typeof bounds>[0]);
    expect(shaded.x).toBe(place.x + COPY_INSET);
    expect(shaded.width).toBe(24);
    expect("d" in (shade as object) && (shade as { d: string }).d.split("Z")).toHaveLength(3);
  });

  test("shades nothing of a piece the drawing lacks", () => {
    const laid = copiesLaid(l, [[9]]);
    expect(laid?.places[1]?.id).toBe("copy:9");
    expect(laid?.figures.map((f) => f.look)).toEqual([
      "copy empty",
      "copy-line",
      "copy",
      "copy-line",
    ]);
  });

  test("holds eight places of 72 by 60 to a line at the test host's width", () => {
    const wide = layout(named("dots-lesson-key-copies"), PAGE_WIDTH);
    const laid = copiesLaid(wide, SIX);
    expect(laid?.lines).toBe(1);
    for (const place of laid?.places ?? []) {
      expect([place.box.width, place.box.height]).toEqual([72, 60]);
      expect(within(place.box, laid?.box as Box)).toBe(true);
    }
  });
});

describe("a scene that keeps no copies", () => {
  test("has no line of them", () => {
    expect(copiesLaid(layout(named("dots-lesson-key"), PANEL), [[1]])).toBeNull();
  });
});

describe("a drawing of one line", () => {
  test("is drawn in a copy by its length alone", () => {
    // The lines bound nothing, so the scene has no piece to shade; its copies are laid all the same.
    const scene = sceneOf({
      points: { A: [0, 0], B: [5, 0] },
      lines: [["A", "B"]],
      operations: { pick: {}, keep: {} },
    });
    const laid = copiesLaid(layout(scene, PANEL), []);
    expect(laid?.figures[1]).toEqual({
      el: "path",
      look: "copy-line",
      // The copies 24 under the line at 6; the line in the middle of the first place, 36 long.
      d: "M9 48 L45 48",
    });
  });
});
