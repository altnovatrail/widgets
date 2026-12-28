// Marks clear of the names under the things: every ring and every run's outline of a line that
// writes names keeps its top and stops between a thing and its name, at the width of an iPad and of
// a phone, and a line with no names keeps its marks round its things.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import { aboveName, placeRingAt, runOutline } from "./clear.ts";
import { type Layout, layout, loop } from "./layout.ts";
import { indexOf, picture } from "./picture.ts";
import { placeRing, stageMarks } from "./showing.ts";
import { runLaid } from "./suppose.ts";
import { NAME_GAP } from "./words.ts";

const WIDTHS = [630, 298];
/** Half the width of a mark's stroke, the widest there is. */
const STROKE = 1.5;

const vector = (name: string): Scene => {
  const file = new URL(`../../kinds/line/vectors/${name}.json`, import.meta.url);
  const read = line.read((JSON.parse(readFileSync(file, "utf8")) as { scene: unknown }).scene);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const fork = vector("ordering-2-fork");
const highlight = (...places: number[]) =>
  places.map((place) => ({ id: String(place), kind: "highlight" }));
/** The heights an outline's straight sides reach. */
const heights = (outline: string | undefined): number[] =>
  [...(outline ?? "").matchAll(/[ML] \S+ (\S+)/g)].map((m) => Number(m[1]));
const yOf = (scene: Scene, l: Layout, place: number): number =>
  l.spots[indexOf(scene.line, place)]?.at.y as number;

describe("a mark on a row with names", () => {
  test("keeps a ring's top, and stops above the name", () => {
    expect(aboveName({ x: 5, y: 40 }, 20, 19)).toEqual({ at: { x: 5, y: 35.5 }, r: 14.5 });
    expect(aboveName({ x: 5, y: 40 }, 20, 8)).toEqual({ at: { x: 5, y: 40 }, r: 8 });
  });

  test.each(WIDTHS)("rings a place clear of its name at %i, whatever the kind", (width) => {
    const l = layout(fork.line, width);
    const shown = picture(fork, { posts: [], supposed: null });
    for (const kind of ["cursor", "highlight", "lesson", "path", "outcome closer"]) {
      for (const place of [5, 7, 15]) {
        const [mark] = stageMarks(shown, l, [{ id: String(place), kind }]);
        if (mark === undefined || !("ring" in mark)) throw new Error(`no ring of ${kind}`);
        const { at, r } = mark.ring;
        const y = yOf(fork, l, place);
        expect(at.y + r + STROKE).toBeLessThan(y + l.thing / 2 + NAME_GAP);
        expect(at.y - r).toBeCloseTo(y - placeRing(l, kind), 6);
      }
    }
  });

  test.each(WIDTHS)("outlines a run, a hint's or one supposed, above the names at %i", (width) => {
    const l = layout(fork.line, width);
    const shown = picture(fork, { posts: [], supposed: { run: [5, 9] } });
    const [group, ...more] = stageMarks(shown, l, highlight(5, 6, 7));
    expect(more).toEqual([]);
    const run = runLaid(shown, l);
    for (const outline of [
      group !== undefined && "outline" in group ? group.outline : undefined,
      run?.outline,
    ]) {
      const y = yOf(fork, l, 5);
      expect(Math.max(...heights(outline))).toBeCloseTo(y + l.thing / 2, 1);
      expect(Math.min(...heights(outline))).toBeLessThan(y - l.thing / 2);
    }
    for (const { at, r } of run?.rings ?? []) {
      expect(at.y + r).toBeCloseTo(yOf(fork, l, 5) + l.thing / 2, 6);
    }
  });

  test("rings a named thing among the options, and a place of a ring with names, so too", () => {
    const queue = vector("ordering-fork");
    const lq = layout(queue.line, 298);
    const size = lq.box?.size as number;
    const [on] = stageMarks(picture(queue, { posts: [] }), lq, [
      { id: "box-ema", kind: "highlight" },
    ]);
    const [off] = stageMarks(picture(fork, { posts: [] }), layout(fork.line, 298), [
      { id: "box-nine", kind: "highlight" },
    ]);
    if (on === undefined || off === undefined || !("ring" in on && "ring" in off))
      throw new Error();
    expect(on.ring.r).toBeLessThan(off.ring.r);
    expect(on.ring.r).toBeGreaterThan(size / 2);

    const ring = vector("round-dance-ring-opposite-chen");
    const lr = layout(ring.line, 298);
    const at = lr.spots[2]?.at as { x: number; y: number };
    expect(placeRingAt(lr, at, 40)).toEqual(aboveName(at, lr.thing, 40));
  });
});

test.each(["ordering-2-key", "ordering-2-box"])(
  "a row of %s with words under its ends alone keeps its marks above them",
  (name) => {
    const scene = vector(name);
    const last = scene.line.first + scene.line.places - 1;
    for (const width of WIDTHS) {
      const l = layout(scene.line, width);
      const shown = picture(scene, { posts: [] });
      for (const place of [scene.line.first, last]) {
        const at = l.spots[indexOf(scene.line, place)]?.at as { x: number; y: number };
        expect(stageMarks(shown, l, highlight(place))).toEqual([
          { kind: "highlight", ring: aboveName(at, l.thing, placeRing(l, "highlight")) },
        ]);
      }
      const [end] = stageMarks(shown, l, highlight(last - 1, last));
      if (end === undefined || !("outline" in end)) throw new Error("no outline");
      expect(Math.max(...heights(end.outline))).toBeCloseTo(yOf(scene, l, last) + l.thing / 2, 1);
    }
  },
);

test("a row with no words under its things keeps its marks round them", () => {
  for (const name of ["alternation-2-key"]) {
    const scene = vector(name);
    for (const width of WIDTHS) {
      const l = layout(scene.line, width);
      const r = placeRing(l, "highlight");
      const spot = l.spots[indexOf(scene.line, 9)];
      expect(stageMarks(picture(scene, { posts: [] }), l, highlight(4, 5, 6, 9))).toEqual([
        {
          kind: "highlight",
          outline: loop(l, indexOf(scene.line, 4), indexOf(scene.line, 6), r, r, r),
        },
        { kind: "highlight", ring: { at: spot?.at, r } },
      ]);
    }
  }
  const l = layout(vector("alternation-2-key").line, 630);
  expect(runOutline(l, 6, 8, 20, 20, 8)).toBe(loop(l, 6, 8, 20, 20, 8));
});

test("an outline at the end of a row keeps within the stage, closed", () => {
  const scene = vector("clever-counting-5-key");
  const l = layout(scene.line, 250);
  const end = (l.lines?.rows[0]?.[1] ?? 0) as number;
  const across = placeRing(l, "highlight");
  // As far out as elsewhere it would pass the stage's side.
  expect((l.spots[end]?.at.x ?? 0) + across).toBeGreaterThan(l.width);
  const drawn = runOutline(l, end - 1, end, across, across, across) ?? "";
  const xs = [...drawn.matchAll(/[ML] (-?[\d.]+) /g)].map(([, x]) => Number(x));
  expect(Math.max(...xs)).toBeLessThanOrEqual(l.width - 2);
  expect(Math.max(...xs)).toBeGreaterThan((l.spots[end]?.at.x ?? 0) + l.thing / 2 + 2);
});
