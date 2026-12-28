// Where the line lies: each shape's places, their targets, the numbers written, the paths along
// the line, the hop and the camera; and the largest lines whose places reach a finger's size at a
// phone's width, which the documents state.
import { describe, expect, test } from "vitest";
import type { Line } from "../../kinds/line/line.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import {
  along,
  band,
  between,
  corners,
  crossed,
  fitOf,
  framing,
  HAIR,
  hopAt,
  hopCurve,
  LABEL,
  labels,
  layout,
  MARGIN,
  midway,
  nearest,
  onScreen,
  onStage,
  perch,
  placeBox,
  ROW_HEIGHT,
  shapeOf,
  stretchPoints,
  TARGET,
  track,
  whole,
} from "./layout.ts";

const line = (places: number, more: Partial<Line> = {}): Line => ({
  places,
  first: 1,
  spacing: 1,
  vertical: false,
  closed: false,
  sides: null,
  posts: [],
  things: new Map(),
  holds: null,
  box: [],
  room: places,
  notebook: false,
  untold: null,
  clues: [],
  story: [],
  gears: null,
  lines: null,
  each: null,
  braces: null,
  squares: false,
  goesOn: false,
  pairs: false,
  signs: false,
  steps: null,
  lists: null,
  rows: 1,
  hops: false,
  shown: null,
  unit: null,
  post: null,
  rails: true,
  numbers: null,
  endWords: false,
  body: null,
  unseen: null,
  chords: [],
  after: null,
  ...more,
});

const near = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  expect(a.x).toBeCloseTo(b.x, 6);
  expect(a.y).toBeCloseTo(b.y, 6);
};

describe("the shapes", () => {
  test("are a row, upright, a round ring and a ring with corners", () => {
    expect(shapeOf(line(5))).toBe("row");
    expect(shapeOf(line(5, { vertical: true }))).toBe("upright");
    expect(shapeOf(line(5, { closed: true }))).toBe("round");
    expect(shapeOf(line(4, { closed: true, sides: [1, 1, 1, 1] }))).toBe("figure");
  });

  test("lay a row's places evenly from margin to margin, posts standing up", () => {
    const l = layout(line(5), 432);
    expect(l.spots.map((s) => s.at.x)).toEqual([32, 124, 216, 308, 400]);
    expect(new Set(l.spots.map((s) => s.at.y)).size).toBe(1);
    expect(l.spots[0]?.normal).toEqual({ x: 0, y: -1 });
    expect(l.spots.map((s) => s.number)).toEqual([1, 2, 3, 4, 5]);
    expect(l.height).toBe(ROW_HEIGHT);
    expect(l.pitch).toBe(92);
  });

  test("lay an upright line from the bottom up, its first place lowest, posts to the right", () => {
    const l = layout(line(4, { vertical: true }), 400);
    const ys = l.spots.map((s) => s.at.y);
    expect(ys).toEqual([...ys].sort((a, b) => b - a));
    expect(l.spots[0]?.normal).toEqual({ x: 1, y: 0 });
    expect(l.pitch).toBe(40);
    expect(l.height).toBe(3 * 40 + 2 * MARGIN);
    // A tall line closes its places up within the span.
    expect(layout(line(101, { vertical: true }), 400).pitch).toBeCloseTo(5.4);
  });

  test("lay a round ring's first place at the top, the next ones clockwise, posts outward", () => {
    const l = layout(line(4, { closed: true }), 640);
    near(l.spots[0]?.at as never, { x: l.centre.x, y: l.centre.y - l.radius });
    near(l.spots[1]?.at as never, { x: l.centre.x + l.radius, y: l.centre.y });
    near(l.spots[1]?.normal as never, { x: 1, y: 0 });
    expect(l.radius).toBe(150);
    expect(layout(line(4, { closed: true }), 300).radius).toBe(86);
  });

  test("lay a ring with corners as a polygon on one circle, its first side along the top", () => {
    const square = layout(line(8, { closed: true, sides: [2, 2, 2, 2] }), 440);
    const [a, b, c] = square.spots;
    // The first side runs right along the top, a corner's post out on its diagonal.
    expect(a?.at.y).toBeCloseTo(c?.at.y as number, 6);
    expect(b?.at.x).toBeCloseTo(((a?.at.x as number) + (c?.at.x as number)) / 2, 6);
    expect(b?.normal.y).toBeCloseTo(-1, 6);
    expect(a?.normal.x).toBeCloseTo(-Math.SQRT1_2, 6);
    expect(a?.normal.y).toBeCloseTo(-Math.SQRT1_2, 6);
    // A rectangle of tables pushed into a row: twice as wide as high.
    const row = layout(line(6, { closed: true, sides: [2, 1, 2, 1] }), 640);
    const xs = row.spots.map((s) => s.at.x);
    const ys = row.spots.map((s) => s.at.y);
    expect((Math.max(...xs) - Math.min(...xs)) / (Math.max(...ys) - Math.min(...ys))).toBeCloseTo(
      2,
      6,
    );
  });

  test("close a polygon whose centre lies outside it, and fall back to a regular one", () => {
    // A triangle with an obtuse angle: its corners on one circle, sides as given.
    const points = corners([5, 3, 3]);
    const side = (i: number, j: number) =>
      Math.hypot(
        (points[i]?.x as number) - (points[j]?.x as number),
        (points[i]?.y as number) - (points[j]?.y as number),
      );
    expect(side(0, 1)).toBeCloseTo(5, 6);
    expect(side(1, 2)).toBeCloseTo(3, 6);
    expect(side(2, 0)).toBeCloseTo(3, 6);
    // No triangle has a side as long as the others together.
    const flat = corners([2, 1, 1]);
    expect(flat).toHaveLength(3);
    expect(flat[1]?.x).toBeCloseTo(Math.cos((2 * Math.PI) / 3), 6);
  });
});

describe("the numbers of places", () => {
  test("are each written where the places lie apart", () => {
    expect(layout(line(6), PAGE_WIDTH).labelled).toEqual([true, true, true, true, true, true]);
  });

  test("thin to the least step that keeps them apart, the first and an open line's last kept", () => {
    expect(
      labels(line(12, { first: 0 }), 10, 20)
        .map((shown, i) => (shown ? i : -1))
        .filter((i) => i >= 0),
    ).toEqual([0, 2, 4, 6, 8, 11]);
    expect(
      labels(line(12, { first: 1 }), 5, 20)
        .map((shown, i) => (shown ? i : -1))
        .filter((i) => i >= 0),
    ).toEqual([0, 4, 11]);
    // A ring's last number would stand beside its first, and is left out.
    expect(labels(line(12, { first: 1, closed: true }), 10, 20).at(-1)).toBe(false);
  });

  test("under braces are the ends of every brace first, then as many more as stand clear", () => {
    const braced = (places: number, runs: readonly (readonly [number, number])[], more = {}) =>
      line(places, {
        first: 1,
        braces: { unit: null, runs: runs.map(([from, to]) => ({ from, to, worth: null })) },
        ...more,
      });
    const written = (...given: Parameters<typeof labels>) =>
      labels(...given).flatMap((shown, i) => (shown ? [i + 1] : []));
    // A phone's row of ten: the 2 of "from the 2nd lantern", and the 10 beside the 9.
    const lanterns = braced(10, [
      [2, 6],
      [4, 10],
    ]);
    expect(written(lanterns, 19, 20.4)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    // Closer than a digit's room, the ends stand and the rest thins to every second.
    expect(written(lanterns, 10, 20.4)).toEqual([2, 4, 6, 8, 10]);
    expect(
      written(
        braced(12, [
          [1, 5],
          [1, 12],
        ]),
        16,
        20.4,
      ),
    ).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 12]);
    // Round a ring the last place stands beside the first, which gives way to a brace's end.
    expect(written(braced(12, [[3, 12]], { closed: true }), 10, 20.4)).toEqual([3, 6, 8, 12]);
    // Counted from the back, each number at its own place.
    expect(written(braced(10, [[1, 4]], { numbers: "back" }), 16, 20.4)).toEqual([
      1, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
  });

  test("stand clear of the things on places, a ring's thinned where they lie, further in", () => {
    const plain = layout(line(6), PAGE_WIDTH);
    expect([plain.thing, plain.numberOff]).toEqual([0, 18]);
    const beads = layout(line(6, { holds: [null, null, null, null, null, null] }), PAGE_WIDTH);
    // A row of things in slots of at most 64, its number under the hairline under its things.
    expect(beads.pitch).toBe(64);
    expect(beads.thing).toBe(46);
    expect(beads.under).toBe(23 + HAIR);
    expect(beads.numberOff).toBe(beads.under + 4 + LABEL / 2);
    // The number stays within the stage, below the row.
    const y = beads.spots[0]?.at.y as number;
    expect(y + beads.numberOff + LABEL / 2).toBeLessThanOrEqual(beads.height);
    expect(layout(line(6), PAGE_WIDTH).height).toBe(ROW_HEIGHT);
    // A ring at a phone's width writes its numbers where things push them in, closer together:
    // never more of them than with no things.
    const written = (n: number, holds: boolean) =>
      layout(
        line(n, {
          closed: true,
          ...(holds ? { holds: Array.from({ length: n }, () => null) } : {}),
        }),
        PHONE_WIDTH,
      ).labelled.filter(Boolean).length;
    const rings = Array.from({ length: 60 }, (_, i) => [
      written(i + 3, false),
      written(i + 3, true),
    ]);
    expect(rings.every(([plain, held]) => (held as number) <= (plain as number))).toBe(true);
  });
});

describe("a place's target", () => {
  test("takes a touch over its post and its number, to halfway to its neighbours", () => {
    const l = layout(line(5), 432);
    expect(placeBox(l, 1)).toEqual({ x: 100, y: 36, width: 48, height: 64 });
    expect(nearest(l, { x: 120, y: 60 })).toBe(1);
    expect(nearest(l, { x: 120, y: 120 })).toBeUndefined();
    expect(nearest(l, { x: 170, y: 80 })).toBeUndefined();
    const ring = layout(line(4, { closed: true }), 640);
    expect(nearest(ring, ring.spots[2]?.at as never)).toBe(2);
    const upright = layout(line(4, { vertical: true }), 400);
    const box = placeBox(upright, 0);
    expect(box.width).toBe(64);
    expect(nearest(upright, { x: box.x + 30, y: box.y + 10 })).toBe(0);
  });

  test("takes a touch on its number where a thing moves the number out", () => {
    const beads = layout(line(6, { holds: [null, null, null, null, null, null] }), PAGE_WIDTH);
    const at = beads.spots[2]?.at as { x: number; y: number };
    expect(nearest(beads, { x: at.x, y: at.y + beads.numberOff + 2 })).toBe(2);
    const upright = layout(line(4, { vertical: true, holds: [null, null, null, null] }), 400);
    const low = upright.spots[0]?.at as { x: number; y: number };
    expect(nearest(upright, { x: low.x - upright.numberOff - 2, y: low.y })).toBe(0);
  });

  test("reaches a finger's size at a phone's width on a row of 15 places, a ring of 34, upright 23", () => {
    const largest = (shape: Partial<Line>, width: number) => {
      let n = 2;
      while (n < 101) {
        const l = layout(line(n + 1, shape), width);
        const box = placeBox(l, 0);
        if (Math.min(box.width, box.height) < TARGET) break;
        n += 1;
      }
      return n;
    };
    expect(largest({}, PHONE_WIDTH)).toBe(15);
    expect(largest({}, PAGE_WIDTH)).toBe(25);
    expect(largest({ closed: true }, PHONE_WIDTH)).toBe(34);
    expect(largest({ vertical: true }, PHONE_WIDTH)).toBe(23);
  });
});

describe("a stroke across the line", () => {
  const l = layout(line(5), 432);

  test("cuts the place it crosses at, from one side to the other", () => {
    expect(crossed(l, { x: 125, y: 50 }, { x: 122, y: 95 })).toBe(1);
    expect(crossed(l, { x: 122, y: 95 }, { x: 125, y: 50 })).toBe(1);
  });

  test("cuts nothing along the line, short of it, or off every place", () => {
    expect(crossed(l, { x: 110, y: 80 }, { x: 140, y: 80 })).toBeUndefined();
    expect(crossed(l, { x: 124, y: 76 }, { x: 124, y: 100 })).toBeUndefined();
    expect(crossed(l, { x: 160, y: 40 }, { x: 175, y: 100 })).toBeUndefined();
  });
});

describe("the paths along the line", () => {
  test("go forward through the places, round a ring past its last", () => {
    const ring = layout(line(5, { closed: true, sides: [2, 1, 2] }), 640);
    expect(along(ring, 3, 1)).toEqual([3, 4, 0, 1]);
    expect(along(ring, 2, 2)).toEqual([2, 3, 4, 0, 1, 2]);
    expect(along(layout(line(5), 432), 3, 1)).toEqual([1, 2, 3]);
    expect(between(layout(line(3), 432), 0, 2)).toBe("M 32 80 L 216 80 L 400 80");
    expect(track(ring).endsWith(" Z")).toBe(true);
  });

  test("follow a round ring by an arc, the large one past half, the whole circle round to itself", () => {
    const ring = layout(line(4, { closed: true }), 640);
    expect(between(ring, 0, 1)).toBe("M 320 64 A 150 150 0 0 1 470 214");
    expect(between(ring, 0, 3)).toContain(" 0 1 1 ");
    expect(between(ring, 1, 1).match(/A /g)).toHaveLength(2);
    expect(track(ring)).toBe(between(ring, 0, 0));
    // A goal's stretch of one place is that place, as the goal counts it, never the way round.
    expect(band(ring, 0, 1)).toBe(between(ring, 0, 1));
    expect(band(ring, 0, 0)).toBe("M 320 64 L 320 64");
    expect(band(layout(line(3), 432), 1, 1)).toBe("M 216 80 L 216 80");
    // The arc's points between the places, so that a box round them holds it.
    expect(stretchPoints(ring, 0, 1)).toHaveLength(5);
    expect(stretchPoints(layout(line(4), 640), 0, 2)).toHaveLength(3);
  });

  test("have their middle halfway along, out to the posts' side there", () => {
    const row = midway(layout(line(3), 432), 0, 2);
    expect(row).toEqual({ at: { x: 216, y: 80 }, normal: { x: 0, y: -1 } });
    const ring = layout(line(4, { closed: true }), 640);
    const arc = midway(ring, 0, 1);
    expect(arc.at.x).toBeCloseTo(320 + 150 * Math.SQRT1_2, 6);
    expect(arc.at.y).toBeCloseTo(214 - 150 * Math.SQRT1_2, 6);
    expect(arc.normal.x).toBeCloseTo(Math.SQRT1_2, 6);
    expect(arc.normal.y).toBeCloseTo(-Math.SQRT1_2, 6);
    // A lone post's gap goes the whole way round: its middle is across the ring.
    const round = midway(ring, 0, 0);
    expect(round.at.x).toBeCloseTo(320, 6);
    expect(round.at.y).toBeCloseTo(364, 6);
    expect(round.normal.y).toBeCloseTo(1, 6);
  });
});

describe("the jumper's hop", () => {
  test("rises out from a row and lands on its place, eased at both ends", () => {
    const l = layout(line(5), 432);
    const curve = hopCurve(l, 0, 2);
    near(hopAt(curve, 0), perch(l, 0));
    near(hopAt(curve, 1), perch(l, 2));
    near(hopAt(curve, 2), perch(l, 2));
    expect(hopAt(curve, 0.5).y).toBeLessThan(perch(l, 0).y);
    expect(hopAt(curve, 0.05).x - perch(l, 0).x).toBeLessThan(
      (perch(l, 2).x - perch(l, 0).x) * 0.05,
    );
  });

  test("goes round a ring's outside, across its middle too", () => {
    const l = layout(line(4, { closed: true }), 640);
    const outside = (from: number, to: number) => {
      const top = hopAt(hopCurve(l, from, to), 0.5);
      return Math.hypot(top.x - l.centre.x, top.y - l.centre.y);
    };
    expect(outside(0, 1)).toBeGreaterThan(l.radius);
    expect(outside(0, 2)).toBeGreaterThan(l.radius);
  });
});

describe("the camera", () => {
  const l = layout(line(6), PAGE_WIDTH);

  test("frames boxes in the stage's proportion, no closer than a third of its width", () => {
    expect(framing(l, [])).toEqual(whole(l));
    const framed = framing(l, [placeBox(l, 2)]);
    expect(framed.width / framed.height).toBeCloseTo(l.width / l.height, 6);
    expect(framed.width).toBeGreaterThanOrEqual(l.width / 3);
    const all = framing(
      l,
      l.spots.map((_, i) => placeBox(l, i)),
    );
    expect(all).toEqual(whole(l));
  });

  test("lays the stage on the screen and a point of the screen back on the stage", () => {
    const view = framing(l, [placeBox(l, 2)]);
    const fit = fitOf(view, { width: l.width, height: l.height });
    const box = onScreen(fit, placeBox(l, 2));
    expect(box.width).toBeGreaterThan(placeBox(l, 2).width);
    const back = onStage(fit, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
    expect(nearest(l, back)).toBe(2);
    expect(fitOf(whole(l), { width: l.width, height: l.height })).toEqual({
      scale: 1,
      x: 0,
      y: 0,
    });
  });
});
