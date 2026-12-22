// The lesson of alternation of grade 2 on the stage, worked out in Node, at a phone's sheet and an
// iPad's: the parts each step takes a tap on, the gaps between a line's ten tiles above all, whose
// clear room on a phone is a few pixels; the bar the canvas draws down a gap, clear of the tiles;
// the fork's lamps with a place supposed; and the hopscotch, whose counters would say the answer.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import type { State } from "../../kinds/line/line.ts";
import { layout, TARGET } from "./layout.ts";
import { goesOn, picture, stageParts } from "./picture.ts";
import { placedLaid } from "./suppose.ts";

const WIDTHS = [298, 390, 630];
// How wide the canvas draws a bar, down the middle of the gap's box.
const BAR = 3.5;

const sceneOf = (name: string): Scene => {
  const read = line.read(
    (
      JSON.parse(
        readFileSync(new URL(`../../kinds/line/vectors/${name}.json`, import.meta.url), "utf8"),
      ) as { scene: unknown }
    ).scene,
  );
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const key = sceneOf("alternation-2-key");
const box = sceneOf("alternation-2-box");
const fork = sceneOf("alternation-2-fork");
const laidOf = (scene: Scene, width: number, hidden: readonly string[] = []) =>
  layout(scene.line, width, false, false, false, hidden, goesOn(scene));
const boxesOf = (scene: Scene, width: number, hidden: readonly string[] = []) =>
  new Map(
    stageParts(picture(scene, line.start(scene), hidden), laidOf(scene, width, hidden), "en").map(
      (p) => [p.id, p.box],
    ),
  );
const gaps = (last: number) => Array.from({ length: last - 1 }, (_, i) => `${i + 1}-${i + 2}`);
const places = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => String(from + i));

describe("the gaps a step takes a bar in", () => {
  test.each([
    ["the key's top line", key, gaps(10)],
    ["the rope of the last stage", box, gaps(6)],
  ] as const)("stand a finger apart on %s, their boxes no lower than a target", (_, scene, ids) => {
    for (const width of WIDTHS) {
      const at = boxesOf(scene, width);
      const middles = ids.map((id) => {
        const b = at.get(id);
        if (b === undefined) throw new Error(`no part ${id}`);
        expect(b.height, `${id} ${width}`).toBeGreaterThanOrEqual(TARGET);
        return b.x + b.width / 2;
      });
      // A box narrower than a target is grown about its middle to one: two so far apart never meet.
      for (const [i, x] of middles.slice(1).entries()) {
        expect(x - (middles[i] as number), `${ids[i]} ${width}`).toBeGreaterThanOrEqual(TARGET);
      }
    }
  });

  test("hold their bar clear of the tiles beside it", () => {
    for (const width of WIDTHS) {
      const l = laidOf(key, width);
      const at = boxesOf(key, width);
      // A square is drawn 76 of the 100 its thing measures.
      const half = 0.38 * l.thing;
      for (const [i, id] of gaps(10).entries()) {
        const b = at.get(id);
        const x = (b?.x ?? 0) + (b?.width ?? 0) / 2;
        const [before, after] = [l.spots[i]?.at.x ?? 0, l.spots[i + 1]?.at.x ?? 0];
        expect(x - BAR / 2, `${id} ${width}`).toBeGreaterThan(before + half);
        expect(x + BAR / 2, `${id} ${width}`).toBeLessThan(after - half);
      }
    }
  });
});

describe("the parts of the other steps", () => {
  test("are targets: the first pair, the tile left over, the options", () => {
    const options = {
      key: ["box-n11", "box-n12", "box-n13", "box-n23"],
      fork: ["box-n20", "box-n24", "box-n25", "box-n49"],
      box: ["box-n12", "box-n13", "box-n14", "box-n27"],
    };
    for (const width of WIDTHS) {
      for (const [scene, ids] of [
        [key, [...places(1, 23), "line-1-10", "line-21-23", ...options.key]],
        [fork, ["line-1-10", "line-41-49", ...options.fork]],
        [box, options.box],
      ] as const) {
        const at = boxesOf(scene, width);
        for (const id of ids) {
          const b = at.get(id);
          expect(Math.min(b?.width ?? 0, b?.height ?? 0), `${id} ${width}`).toBeGreaterThanOrEqual(
            TARGET,
          );
        }
      }
    }
  });

  test("stay where they were once the options show", () => {
    for (const width of WIDTHS) {
      const all = boxesOf(key, width);
      const hidden = boxesOf(key, width, ["box"]);
      expect(hidden.has("box-n12")).toBe(false);
      for (const id of [...places(1, 23), ...gaps(10)]) expect(hidden.get(id)).toEqual(all.get(id));
    }
  });
});

test("the fork's lamps go on by turns, faded, to the place supposed, which stays empty", () => {
  const shownAt = (at: number) =>
    placedLaid(picture(fork, { posts: [], supposed: { at } } as State), laidOf(fork, 298));
  const turns = (count: number) =>
    Array.from({ length: count }, (_, i) => ({ bead: i % 2 === 0 ? "blue" : "white" }));
  expect(shownAt(48)?.things.map(({ thing }) => thing)).toEqual(turns(7));
  expect(shownAt(49)?.things.map(({ thing }) => thing)).toEqual(turns(8));
  expect(shownAt(49)?.number?.text).toBe("49");
  // Place 2 holds its lamp, so nothing is laid.
  expect(shownAt(2)?.things).toEqual([]);
});

test("the hopscotch shows its tiles and no counter, whose number would say the answer", () => {
  const scene = sceneOf("alternation-2-hopscotch");
  const shown = picture(scene, line.start(scene));
  expect(shown.counters).toEqual([]);
  expect(shown.held).toHaveLength(9);
  expect(shown.jumper?.at).toBe(2);
});
