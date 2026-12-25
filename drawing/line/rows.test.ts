// A line that stands for several rows alike on the panel: one row drawn, exactly as with no rows
// named, and no counter that would say one row's number for them all.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import type { Box } from "../frame.ts";
import { gapFrame, LABEL, layout, ROW_Y, TARGET, UNIT_OFF } from "./layout.ts";
import { picture, stageParts, stillPosts } from "./picture.ts";
import { postsLaid } from "./posts.ts";
import { counts, stageMarks } from "./showing.ts";

const read = (input: unknown): Scene => {
  const scene = line.read(input);
  if (!scene.ok) throw new Error(JSON.stringify(scene.errors));
  return scene.scene;
};
const vector = (name: string): Scene =>
  read(
    (
      JSON.parse(
        readFileSync(
          new URL(`../../kinds/line/vectors/posts-and-gaps-4-${name}.json`, import.meta.url),
          "utf8",
        ),
      ) as { scene: unknown }
    ).scene,
  );
const shownOf = (scene: Scene) => picture(scene, line.start(scene));
const partsOf = (scene: Scene, width: number, hidden: readonly string[] = []) => {
  const shown = picture(scene, line.start(scene), hidden);
  const l = layout(scene.line, width, true, shown.posted, stillPosts(shown), hidden);
  return stageParts(shown, l, "en");
};

describe("several rows alike on the panel", () => {
  test("show no counter but the length, whatever the goal asks", () => {
    const given = (more: object, goal?: object) => ({
      line: { places: 5, posts: [0, 1, 2], each: { gap: 2 }, ...more },
      operations: { cut: {} },
      ...(goal === undefined ? {} : { goal: { counters: goal } }),
    });
    const names = (scene: unknown) => shownOf(read(scene)).counters.map(({ name }) => name);
    expect(names(given({}))).toEqual(["posts", "gaps", "length", "total", "cuts", "pieces"]);
    expect(names(given({ rows: 3 }))).toEqual(["length"]);
    expect(names(given({ rows: 3 }, { is: { pieces: 6, length: 2 }, max: "total" }))).toEqual([
      "length",
    ]);
    expect(names(given({ rows: 3, shown: [] }))).toEqual([]);
  });

  test("lay the row, its labels and its options as one row is laid", () => {
    for (const name of ["riddle", "key-all", "baskets", "white-posts", "sawmill"]) {
      const scene = vector(name);
      expect(scene.line.rows, name).toBeGreaterThan(1);
      const one: Scene = { ...scene, line: { ...scene.line, rows: 1 } };
      expect(partsOf(scene, 298), name).toEqual(partsOf(one, 298));
    }
  });
});

describe("the key of grade 4's lesson", () => {
  test("keeps its row still from step to step, every gap, place and option a finger wide", () => {
    for (const width of [298, 390, 630]) {
      const steps = [
        partsOf(vector("key"), width),
        partsOf(vector("key-side"), width),
        partsOf(vector("key-all"), width),
      ];
      const row = (step: ReturnType<typeof partsOf>) =>
        step.filter(({ id }) => /^\d/.test(id)).map(({ id, box }) => ({ id, box }));
      expect(row(steps[0] ?? [])).toHaveLength(10 + 9);
      for (const step of steps) {
        expect(row(step), String(width)).toEqual(row(steps[0] ?? []));
        for (const { id, box } of step) {
          expect(Math.min(box.width, box.height), `${id} at ${width}`).toBeGreaterThanOrEqual(
            TARGET - 1e-6,
          );
        }
      }
    }
  });

  test("frames a gap from place to place up to the posts' tops, the hop over it on the stage and under its metres", () => {
    for (const name of ["key", "key-side", "key-all"]) {
      const scene = vector(name);
      const shown = shownOf(scene);
      for (const width of [298, 390, 630, 1100]) {
        const l = layout(scene.line, width, true, shown.posted);
        const laid = new Map(stageParts(shown, l, "en").map(({ id, box }) => [id, box]));
        const over = postsLaid(shown, l).unit?.at.y ?? 0;
        expect(over - LABEL / 2, `${name} at ${width}`).toBeGreaterThanOrEqual(0);
        for (let i = 0; i < 9; i++) {
          const [a, b] = [l.spots[i], l.spots[i + 1]];
          const box = laid.get(`${i + 1}-${i + 2}`) as Box;
          expect(box.x).toBeCloseTo(a?.at.x ?? 0);
          expect(box.x + box.width).toBeCloseTo(b?.at.x ?? 0);
          expect(box.y + box.height).toBeCloseTo(a?.at.y ?? 0);
          expect(box.height).toBeGreaterThanOrEqual(l.picture);
          expect(box.y - box.width / 2).toBeGreaterThan(over + LABEL / 2);
        }
        const [mark] = stageMarks(shown, l, [{ id: "1-2", kind: "highlight" }]);
        expect(mark !== undefined && "outline" in mark && mark.outline).toMatch(/^M [^MZ]* A /);
      }
    }
  });

  test("keeps a gap over more than one place the posts' own, its bare rail and its band with it", () => {
    const scene = read({
      line: { places: 5, first: 1, posts: [1, 2, 5], rails: false, hops: true },
      operations: { suppose: {} },
    });
    const shown = picture(scene, { posts: [1, 2, 5], supposed: { gaps: 1 } });
    const l = layout(scene.line, 298, true, shown.posted);
    const laid = stageParts(shown, l, "en");
    expect(laid.find(({ id }) => id === "2-5")).toMatchObject({ look: "break" });
    expect(laid.find(({ id }) => id === "1-2")?.box).toEqual(gapFrame(l, 0).box);
    expect(stageMarks(shown, l, [{ id: "2-5", kind: "highlight" }])[0]).toHaveProperty("band");
    expect(stageMarks(shown, l, [{ id: "1-2", kind: "highlight" }])[0]).toHaveProperty("outline");
  });

  test("numbers the posts under the line, clear of the hops and of the places' numbers", () => {
    const scene = vector("key-side");
    for (const numbers of ["none", null] as const) {
      const numbered: Scene = { ...scene, line: { ...scene.line, numbers } };
      const shown = shownOf(numbered);
      const l = layout(numbered.line, 630, true, shown.posted);
      const written = counts(shown, l, new Set(["posts"]));
      expect(written).toHaveLength(8);
      const least = numbers === null ? l.numberOff + LABEL : l.numberOff;
      for (const { at } of written) {
        expect(at.y).toBeGreaterThanOrEqual((l.spots[0]?.at.y ?? 0) + least - 1e-6);
        expect(at.y + LABEL / 2).toBeLessThanOrEqual((l.box?.box.y ?? 0) + 1e-6);
      }
    }
  });

  test("moves neither the row nor the gaps of a line of posts not hopped over", () => {
    const scene = vector("key-side");
    const still: Scene = { ...scene, line: { ...scene.line, hops: false } };
    const shown = shownOf(still);
    const l = layout(still.line, 630, true, shown.posted);
    expect(l.strides).toBeUndefined();
    expect(l.spots[0]?.at.y).toBe(ROW_Y);
    expect(postsLaid(shown, l).unit?.at.y).toBeCloseTo(ROW_Y - l.post - UNIT_OFF);
  });
});
