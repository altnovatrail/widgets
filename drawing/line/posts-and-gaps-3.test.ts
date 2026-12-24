// The lesson of posts and gaps of grade 3 on the stage, worked out in Node at a phone's sheet and an
// iPad's: the gaps of a row under braces framed from the middle of one thing to the middle of the
// next, a finger wide each, with the room for a host's hop over them and under the lowest brace; the
// row that stands still while the options come; and the braces of the tasks solved alone on the stage.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import type { Box } from "../frame.ts";
import { gapFrame, layout, TARGET } from "./layout.ts";
import { bracesOf, picture, stageParts } from "./picture.ts";
import { stageMarks } from "./showing.ts";

const PHONE = 298;
const WIDE = 630;
const WIDTHS = [PHONE, 390, WIDE];
/** Half a hop's stroke as a host draws it, with a pixel of air. */
const STROKE = 3;

const read = (input: unknown): Scene => {
  const scene = line.read(input);
  if (!scene.ok) throw new Error(JSON.stringify(scene.errors));
  return scene.scene;
};
const sceneOf = (name: string): Scene =>
  read(
    (
      JSON.parse(
        readFileSync(
          new URL(`../../kinds/line/vectors/posts-and-gaps-3-${name}.json`, import.meta.url),
          "utf8",
        ),
      ) as { scene: unknown }
    ).scene,
  );
const laidOf = (scene: Scene, width: number, hidden: readonly string[] = []) =>
  layout(scene.line, width, false, false, false, hidden);
const partsOf = (scene: Scene, width: number, hidden: readonly string[] = []) =>
  new Map(
    stageParts(picture(scene, line.start(scene), hidden), laidOf(scene, width, hidden), "en").map(
      (part) => [part.id, part],
    ),
  );
const gapsOf = (scene: Scene) =>
  Array.from({ length: scene.line.places - 1 }, (_, i) => `${i + 1}-${i + 2}`);

describe("the gaps of a row under braces", () => {
  test("run from the middle of a thing to the middle of the next, a finger wide and high", () => {
    for (const name of ["key", "riddle", "box", "tulip-row", "cacti-gap"]) {
      const scene = sceneOf(name);
      for (const width of WIDTHS) {
        const l = laidOf(scene, width);
        const parts = partsOf(scene, width);
        for (const [i, id] of gapsOf(scene).entries()) {
          const at = `${name}, ${id} at ${width}`;
          const [a, b] = [l.spots[i], l.spots[i + 1]];
          const box = parts.get(id)?.box as Box;
          expect(box.x, at).toBeCloseTo(a?.at.x ?? 0);
          expect(box.x + box.width, at).toBeCloseTo(b?.at.x ?? 0);
          expect(box.y + box.height / 2, at).toBeCloseTo(a?.at.y ?? 0);
          // The least on a phone's row of twelve, a slot of 24 for a tree of 22.
          expect(box.width, at).toBeGreaterThanOrEqual(TARGET - 1e-6);
          expect(box.height, at).toBeCloseTo(Math.max(TARGET, l.thing));
        }
      }
    }
  });

  test("keep a host's hop on the stage and under every brace, its hint the hop itself", () => {
    for (const name of ["key", "riddle", "box"]) {
      const scene = sceneOf(name);
      const shown = picture(scene, line.start(scene));
      for (const width of WIDTHS) {
        const l = laidOf(scene, width);
        const feet = bracesOf(shown, l).map(({ box }) => box.y + box.height);
        for (const [i, id] of gapsOf(scene).entries()) {
          const { box } = gapFrame(l, i);
          const top = box.y - box.width / 2 - STROKE;
          expect(top, `${name}, ${id} at ${width}`).toBeGreaterThanOrEqual(Math.max(...feet));
        }
        const [mark] = stageMarks(shown, l, [{ id: "2-3", kind: "highlight" }]);
        expect(mark !== undefined && "outline" in mark && mark.outline).toMatch(/^M [^MZ]* A /);
      }
    }
  });
});

describe("the steps of the lesson", () => {
  test("take a tap on every gap and card, and move no gap when the options come", () => {
    for (const name of ["key", "box"]) {
      const scene = sceneOf(name);
      const cards = scene.line.box.map((id) => `box-${id}`);
      for (const width of WIDTHS) {
        const [first, later] = [partsOf(scene, width, ["box"]), partsOf(scene, width)];
        for (const id of gapsOf(scene)) expect(later.get(id)?.box, id).toEqual(first.get(id)?.box);
        for (const id of cards) {
          expect(first.has(id), id).toBe(false);
          const box = later.get(id)?.box;
          expect(Math.min(box?.width ?? 0, box?.height ?? 0), id).toBeGreaterThan(TARGET);
        }
      }
    }
  });
});

describe("the tasks solved alone", () => {
  test("keep each brace and its words on the stage, clear of the things", () => {
    for (const name of ["cacti-gap", "stairs-to-floor-eight", "tulip-row", "round-lake"]) {
      const scene = sceneOf(name);
      for (const width of WIDTHS) {
        const l = laidOf(scene, width);
        const braces = bracesOf(picture(scene, line.start(scene)), l);
        expect(braces, name).toHaveLength(2);
        for (const { box, id } of braces) {
          const at = `${name}, ${id} at ${width}`;
          expect(box.x, at).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width, at).toBeLessThanOrEqual(width);
          expect(box.y, at).toBeGreaterThanOrEqual(0);
          for (const spot of l.spots) {
            const [dx, dy] = [
              Math.max(box.x - spot.at.x, spot.at.x - box.x - box.width),
              Math.max(box.y - spot.at.y, spot.at.y - box.y - box.height),
            ];
            expect(Math.max(dx, dy), at).toBeGreaterThanOrEqual(l.thing / 2);
          }
        }
      }
    }
  });
});
