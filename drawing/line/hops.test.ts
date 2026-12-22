// The frames of a ring's gaps, along which a host draws a hop from place to place: on every ring of
// the vectors and on rings of 3 to 24 places, at a phone's panel, an iPad's and a wide one, each a
// rectangle turned with its gap, its outer side first, on the stage and in no other gap's frame, as
// large as the gap's own frame at least, and the hop along it outside the ring, clear of what stands
// on the places; and what a line that is no ring, and a gap with no such frame, report as before.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line as kind } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import { outlineProblems, overlap } from "../../template/outline.ts";
import type { Point } from "../frame.ts";
import { HOP, HOP_BOW, hopFrames } from "./hops.ts";
import { boxAround, gapFrame, type Layout, layout, nameOf, stretchPoints } from "./layout.ts";
import { picture, raised, stageParts, stillPosts } from "./picture.ts";
import { NAME, wordsWidth } from "./words.ts";

/** A phone's sheet, an iPad's, and the widest a panel is laid. */
const PHONE = 298;
const WIDTHS = [PHONE, 630, 754];

const folder = new URL("../../kinds/line/vectors/", import.meta.url);
const read = (given: unknown): Scene => {
  const scene = kind.read(given);
  if (!scene.ok) throw new Error(JSON.stringify(scene.errors));
  return scene.scene;
};
const vectors = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) => {
    const { scene } = JSON.parse(readFileSync(new URL(file, folder), "utf8")) as { scene: unknown };
    const given = kind.read(scene);
    return given.ok ? [{ name: file.replace(".json", ""), scene: given.scene }] : [];
  });
/** A ring of beads, one asked for, round or with corners. */
const beads = (places: number, more: object = {}): Scene =>
  read({
    line: {
      places,
      first: 1,
      closed: true,
      things: { red: { bead: "red" } },
      holds: Array.from({ length: places }, (_, i) => (i === 0 ? "?" : "red")),
      box: ["red"],
      ...more,
    },
    operations: { fill: {} },
  });
/** A ring where the learner puts posts. */
const ringOfPosts = (places: number): Scene =>
  read({ line: { places, first: 1, closed: true }, operations: { post: {} } });
const RINGS: readonly { readonly name: string; readonly scene: Scene }[] = [
  ...vectors.filter(({ scene }) => scene.line.closed),
  ...[3, 4, 5, 6, 7, 9, 10, 14, 18, 24].map((n) => ({ name: `${n} beads`, scene: beads(n) })),
  ...[
    [4, 4, 4],
    [3, 3, 3, 3],
    [2, 2, 2, 2, 2, 2],
  ].map((sides) => ({
    name: `12 beads of ${sides.length} sides`,
    scene: beads(12, { sides }),
  })),
];

const laid = (scene: Scene, width: number, state = kind.start(scene)) => {
  const shown = picture(scene, state);
  const l = layout(scene.line, width, raised(shown), shown.posted, stillPosts(shown));
  return { l, parts: stageParts(shown, l, "en") };
};
/** The rings at every width, with their frames, those of two places left out. */
const cases = RINGS.flatMap(({ name, scene }) =>
  WIDTHS.map((width) => ({ at: `${name} at ${width}`, l: laid(scene, width).l })),
).filter(({ l }) => l.spots.length > 2);

const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
/** The points of the hop a host draws along a frame: an arc from side to side, bowed outwards. */
function hopOf([a, b, c, d]: readonly Point[]): Point[] {
  const [from, to] = [middle(d as Point, a as Point), middle(b as Point, c as Point)];
  const [outer, inner] = [middle(a as Point, b as Point), middle(c as Point, d as Point)];
  const [x, y] = [(outer.x - inner.x) * HOP_BOW, (outer.y - inner.y) * HOP_BOW];
  return Array.from({ length: 33 }, (_, i) => {
    const t = i / 32;
    const up = 4 * t * (1 - t);
    return { x: from.x + t * (to.x - from.x) + up * x, y: from.y + t * (to.y - from.y) + up * y };
  });
}
/** Whether a point lies in a frame, its corners clockwise on the screen. */
const holds = (corners: readonly Point[], p: Point) =>
  corners.every((a, i) => {
    const b = corners[(i + 1) % corners.length] as Point;
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) >= -1e-6;
  });
/** How far out of the ring's own line a point lies, round a circle; past its side, on a figure. */
const outOf = (l: Layout, index: number, p: Point) => {
  if (l.shape === "round") return apart(p, l.centre) - l.radius;
  const [a, b] = [l.spots[index]?.at, l.spots[(index + 1) % l.spots.length]?.at] as Point[];
  const [x, y] = [(b as Point).x - (a as Point).x, (b as Point).y - (a as Point).y];
  return (y * (p.x - (a as Point).x) - x * (p.y - (a as Point).y)) / Math.hypot(x, y);
};
const framesOf = (l: Layout) => {
  const frames = hopFrames(l);
  expect(frames).toHaveLength(l.spots.length);
  return frames.flatMap((frame, i) => (frame === undefined ? [] : [{ i, ...frame }]));
};

describe("the frame of a ring's gap", () => {
  test("is a rectangle on the stage, from place to place, its outer side first, over no other's", {
    timeout: 60_000,
  }, () => {
    expect(cases.length).toBeGreaterThan(100);
    for (const { at, l } of cases) {
      const frames = framesOf(l);
      for (const { i, box, corners } of frames) {
        const [a, b, c, d] = corners as [Point, Point, Point, Point];
        const [from, to] = [l.spots[i]?.at, l.spots[(i + 1) % l.spots.length]?.at] as Point[];
        expect(corners, at).toHaveLength(4);
        expect(outlineProblems(`${at}, ${i}`, box, [corners])).toEqual([]);
        expect(box.x, at).toBeGreaterThanOrEqual(0);
        expect(box.y, at).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, at).toBeLessThanOrEqual(l.width);
        expect(box.y + box.height, at).toBeLessThanOrEqual(l.height);
        expect(apart(middle(a, c), middle(b, d)), at).toBeLessThan(1e-6);
        expect(outOf(l, i, middle(a, b)), at).toBeGreaterThan(outOf(l, i, middle(c, d)));
        expect(apart(middle(a, d), from as Point), at).toBeLessThan(
          apart(middle(a, d), to as Point),
        );
        // A bar a host stands in the middle of the box stands on the gap.
        expect(box.x + box.width / 2, at).toBeCloseTo(middle(from as Point, to as Point).x, 6);
        for (const other of frames) {
          if (other.i > i) expect(overlap(corners, other.corners), `${at}, ${i}`).toBe(false);
        }
      }
    }
  });

  test("is as large as the gap's own frame at least, for the finger, and holds the ring between its places", {
    timeout: 60_000,
  }, () => {
    for (const { at, l } of cases) {
      for (const { i, corners } of framesOf(l)) {
        const [a, b, c] = corners as [Point, Point, Point];
        const own = gapFrame(l, i);
        const size = apart(a, b) * apart(b, c);
        expect(size, at).toBeGreaterThanOrEqual(own.along * own.across - 1e-6);
        const on = middle(l.spots[i]?.at as Point, l.spots[(i + 1) % l.spots.length]?.at as Point);
        // On a circle the middle of the ring's own line between the places, else of its side.
        const far = l.shape === "round" ? l.radius / apart(on, l.centre) : 1;
        const { x, y } = l.centre;
        const rail = { x: x + far * (on.x - x), y: y + far * (on.y - y) };
        expect(holds(corners, rail), `${at}, ${i}`).toBe(true);
      }
    }
  });

  test("leads a hop outside the ring, clear of the things on its places", {
    timeout: 60_000,
  }, () => {
    for (const { at, l } of cases) {
      if (l.spots.length > 12) continue;
      for (const { i, corners } of framesOf(l)) {
        const hop = hopOf(corners);
        expect(outOf(l, i, hop[16] as Point), at).toBeGreaterThan(0);
        if (l.thing === 0) continue;
        for (const p of hop) {
          for (const { at: spot } of l.spots) {
            expect(apart(p, spot), `${at}, ${i}`).toBeGreaterThanOrEqual(l.out + HOP.clear - 0.01);
          }
        }
      }
    }
  });

  test("leads a hop clear of the names under the pictures where the panel is wide", {
    timeout: 60_000,
  }, () => {
    const rings = RINGS.filter(({ scene }) => laid(scene, 754).l.names !== undefined);
    expect(rings.length).toBeGreaterThan(3);
    for (const { name, scene } of rings) {
      const { l, parts } = laid(scene, 754);
      const { off } = l.names as { off: number };
      const words = [...scene.line.things.values()].map((t) => wordsWidth(nameOf(t) ?? "", NAME));
      const wide = Math.max(...words) / 2;
      for (const { id, outline } of parts) {
        for (const p of outline === undefined ? [] : hopOf(outline[0] as readonly Point[])) {
          for (const { at: spot } of l.spots) {
            const [x, y] = [Math.abs(p.x - spot.x), Math.abs(p.y - spot.y - off)];
            expect(x >= wide || y >= NAME / 2, `${name}, ${id}`).toBe(true);
          }
        }
      }
    }
  });

  test("is none on a ring of two places, nor beside a place left out", () => {
    const two = hopFrames(layout(ringOfPosts(2).line, PHONE, true));
    expect(two).toEqual([]);
    const l = layout(beads(6).line, PHONE);
    const unseen = l.spots.map((_, i) => i === 2);
    const frames = hopFrames({ ...l, unseen });
    expect(frames.map((frame) => frame === undefined)).toEqual([
      false,
      true,
      true,
      false,
      false,
      false,
    ]);
  });
});

describe("the part of a gap", () => {
  test("reports the frame of its hop as its outline round a ring of things", {
    timeout: 60_000,
  }, () => {
    for (const { name, scene } of RINGS) {
      if (scene.line.things.size === 0 || scene.line.places < 3) continue;
      const { l, parts } = laid(scene, PHONE);
      const gaps = parts.filter((p) => /^\d+-\d+$/.test(p.id));
      if (l.unseen === undefined && l.thing > 0) expect(gaps, name).toHaveLength(l.spots.length);
      for (const { id, box, outline } of gaps) {
        expect(outline, `${name}, ${id}`).toHaveLength(1);
        expect(outlineProblems(id, box, outline ?? [])).toEqual([]);
      }
    }
  });

  test("is one with the gap between posts on neighbouring places, and a longer one keeps its box", () => {
    const scene = ringOfPosts(6);
    const { l, parts } = laid(scene, PHONE, { posts: [1, 2, 5] });
    const gaps = new Map(parts.map((p) => [p.id, p]));
    const [near] = hopFrames(l);
    expect(gaps.get("1-2")).toMatchObject({ box: near?.box, outline: [near?.corners] });
    expect(gaps.get("2-5")).toMatchObject({ box: boxAround(stretchPoints(l, 1, 4), 8) });
    expect(gaps.get("2-5")?.outline).toBeUndefined();
    expect(gaps.get("5-1")?.outline).toBeUndefined();
  });

  test("keeps the box of its own frame on a row", () => {
    const key = vectors.find((v) => v.name === "patterns-key")?.scene as Scene;
    for (const width of WIDTHS) {
      const { l, parts } = laid(key, width);
      const gaps = parts.filter((p) => /^\d+-\d+$/.test(p.id));
      expect(gaps).toHaveLength(l.spots.length - 1);
      gaps.forEach(({ box, outline }, i) => {
        expect(box).toEqual(gapFrame(l, i).box);
        expect(outline).toBeUndefined();
      });
    }
  });
});
