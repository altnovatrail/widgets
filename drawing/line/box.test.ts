// The panel of a line of things: Pip's box under the line, a row of things in slots kept for its
// room, the ring of things, the frames of the gaps between places, and the sizes a phone's sheet
// gives them, as the lesson's brief asks.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line as kind } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import { BOX_EDGE, boxLayout, CELL, cellAt, LEAST_CELL } from "./box.ts";
import { GAP_LEAST, gapFrame, layout, perch, placeBox, RING_THING, TARGET } from "./layout.ts";
import { picture, raised, stageParts } from "./picture.ts";
import { BOX_THING } from "./thing.ts";

/** A phone of 390 CSS px lays its sheet 306 wide beside the tool bar, the widget within it 298. */
const PHONE_SHEET = 298;

const folder = new URL("../../kinds/line/vectors/", import.meta.url);
const vectors = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .map((file) => ({ file, vector: JSON.parse(readFileSync(new URL(file, folder), "utf8")) }));
const sceneOf = (input: unknown): Scene => {
  const read = kind.read(input);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const named = (file: string): Scene =>
  sceneOf(vectors.find((v) => v.file === `${file}.json`)?.vector.scene);
const read = vectors.flatMap(({ file, vector }) => {
  const scene = kind.read(vector.scene);
  return scene.ok ? [{ file, scene: scene.scene }] : [];
});
const withThings = read.filter(({ scene }) => scene.line.things.size > 0);

describe("Pip's box", () => {
  test("lays its cells beside its caption, centred, and its caption above where they would pass", () => {
    const three = boxLayout(3, PHONE_SHEET, 100);
    expect(three.cells.map((c) => c.width)).toEqual([CELL, CELL, CELL]);
    expect(three.caption.anchor).toBe("end");
    expect(three.size).toBe(BOX_THING);
    expect(three.rule.y).toBeGreaterThan(100);
    expect(three.box.y).toBeGreaterThan(three.rule.y);
    expect(three.bottom).toBeGreaterThan(three.box.y + three.box.height);
    const ten = boxLayout(10, PHONE_SHEET, 100);
    expect(ten.caption.anchor).toBe("start");
    expect(ten.box.y).toBeGreaterThan(three.box.y);
    const last = ten.cells.at(-1) as { x: number; width: number };
    expect(ten.box.x).toBeGreaterThanOrEqual(BOX_EDGE);
    expect(last.x + last.width).toBeLessThanOrEqual(PHONE_SHEET - BOX_EDGE + 1e-9);
    // Ten things in two lines of cells no narrower than 36, the second under the first.
    expect(ten.size).toBe(BOX_THING);
    expect(Math.min(...ten.cells.map((c) => c.width))).toBeGreaterThanOrEqual(LEAST_CELL);
    expect(ten.cells[9]?.y).toBe((ten.cells[0]?.y as number) + 40);
    expect(ten.box.height).toBe(80);
    expect(ten.bottom).toBeGreaterThan(ten.box.y + ten.box.height);
    const narrow = boxLayout(10, 240, 0);
    expect(Math.min(...narrow.cells.map((c) => c.width))).toBeGreaterThanOrEqual(LEAST_CELL);
    for (const c of narrow.cells) expect(c.x + c.width).toBeLessThanOrEqual(240 - BOX_EDGE + 1e-9);
    const five = boxLayout(5, PHONE_SHEET, 0);
    expect(five.caption.anchor).toBe("end");
    expect((five.cells[0] as { width: number }).width).toBeGreaterThanOrEqual(LEAST_CELL);
  });

  test("takes a point in a cell as its thing's, and none beside the cells", () => {
    const laid = boxLayout(3, PAGE_WIDTH, 0);
    const second = laid.cells[1] as { x: number; y: number; width: number; height: number };
    expect(cellAt(laid, { x: second.x + 1, y: second.y + 1 })).toBe(1);
    expect(cellAt(laid, { x: laid.box.x - 1, y: second.y + 1 })).toBeUndefined();
  });

  test("stands under the line, its things parts of their own, the one chosen so", () => {
    const scene = named("patterns-riddle");
    const shown = picture(scene, { posts: [], chosen: "yellow" });
    const l = layout(scene.line, PAGE_WIDTH);
    const parts = new Map(stageParts(shown, l, "en").map((p) => [p.id, p]));
    expect(parts.get("box")?.label).toBe("Pip's box");
    expect(parts.get("box-yellow")).toMatchObject({
      label: "Pip's box: yellow, chosen",
      look: "chosen",
    });
    expect(parts.get("box-blue")?.look).toBe("");
    const lowest = Math.max(...l.spots.map((_, i) => placeBox(l, i).y + placeBox(l, i).height));
    expect(l.box?.rule.y).toBeGreaterThan(lowest);
    expect(l.height).toBe(l.box?.bottom);
  });
});

describe("a row of things", () => {
  test("keeps each place where it was as it grows into its room", () => {
    const key = layout(named("patterns-key").line, PHONE_SHEET);
    const notebook = layout(named("patterns-key-notebook").line, PHONE_SHEET);
    expect(key.spots.map((s) => s.at)).toEqual(notebook.spots.slice(0, 9).map((s) => s.at));
    expect(key.thing).toBe(notebook.thing);
    expect(key.box).toEqual(notebook.box);
    expect(key.height).toBe(notebook.height);
  });

  test("stands posts, the jumper and its targets past its things, where the scene plays them", () => {
    const scene = named("things-cases");
    const shown = picture(scene, { posts: [1], filled: {}, chosen: null });
    expect(raised(shown)).toBe(true);
    const l = layout(scene.line, PAGE_WIDTH, true);
    const flat = layout(scene.line, PAGE_WIDTH, false);
    expect(l.out).toBe(l.thing / 2);
    expect((l.spots[0] as { at: { y: number } }).at.y).toBeGreaterThan(
      (flat.spots[0] as { at: { y: number } }).at.y,
    );
    const at = (l.spots[0] as { at: { x: number; y: number } }).at;
    expect(at.y - perch(l, 0).y).toBeGreaterThan(l.thing / 2);
    expect(at.y - placeBox(l, 0).y).toBeGreaterThan(l.thing / 2 + 20);
    expect(raised(picture(named("patterns-riddle"), { posts: [] }))).toBe(false);
  });
});

describe("on a phone's sheet", () => {
  test("lays a row of 9 things of 30 px and of 12 of 22 px, each place's target 24 by 24", () => {
    for (const [file, size] of [
      ["patterns-key", 22],
      ["patterns-key-notebook", 22],
      ["patterns-sam", 22],
      ["patterns-party-garland", 30],
      ["patterns-riddle", 32],
    ] as const) {
      const l = layout(named(file).line, PHONE_SHEET);
      expect(l.thing, file).toBe(size);
      l.spots.forEach((_, i) => {
        const box = placeBox(l, i);
        expect(Math.min(box.width, box.height), `${file} ${i}`).toBeGreaterThanOrEqual(TARGET);
      });
    }
  });

  test("lays a ring of things 200 across and Pip's box's things at 32 px", () => {
    for (const file of ["patterns-fork", "patterns-bracelet-top-bead"]) {
      const l = layout(named(file).line, PHONE_SHEET);
      expect(2 * l.radius + l.thing, file).toBe(200);
      expect(l.thing).toBeLessThanOrEqual(l.radius * RING_THING);
      expect(l.box?.size, file).toBe(BOX_THING);
      l.spots.forEach((_, i) => {
        expect(placeBox(l, i).width, `${file} ${i}`).toBeGreaterThanOrEqual(TARGET);
      });
    }
  });

  test("gives every thing of a box a target 24 by 24 on every vector", () => {
    for (const { file, scene } of read.filter(({ scene }) => scene.line.box.length > 0)) {
      for (const width of [PHONE_SHEET, PHONE_WIDTH, PAGE_WIDTH]) {
        for (const cell of layout(scene.line, width).box?.cells ?? []) {
          expect(Math.min(cell.width, cell.height), `${file} at ${width}`).toBeGreaterThanOrEqual(
            TARGET,
          );
        }
      }
    }
  });
});

describe("the frame of a gap between places", () => {
  test("is no narrower than 12 px along the line on every vector of things, wherever it stands", () => {
    expect(withThings.length).toBeGreaterThan(20);
    for (const { file, scene } of withThings) {
      for (const width of [PHONE_SHEET, PHONE_WIDTH, PAGE_WIDTH]) {
        const l = layout(scene.line, width);
        const pairs = scene.line.closed ? l.spots.length : l.spots.length - 1;
        for (let i = 0; i < pairs; i++) {
          const frame = gapFrame(l, i);
          expect(frame.along, `${file} ${i} at ${width}`).toBeGreaterThanOrEqual(GAP_LEAST);
          expect(frame.across).toBe(l.thing);
        }
      }
    }
  });

  test("stands centred between its places, as high as a thing, round a ring turned with it", () => {
    const row = layout(named("patterns-key").line, PHONE_SHEET);
    const [a, b] = [row.spots[2]?.at, row.spots[3]?.at] as { x: number; y: number }[];
    expect(gapFrame(row, 2).box).toEqual({
      x: ((a?.x as number) + (b?.x as number)) / 2 - 6,
      y: (a?.y as number) - 11,
      width: 12,
      height: 22,
    });
    // Round a ring the frame turns with the line: its box holds it, centred between the places.
    const ring = layout(named("patterns-fork").line, PHONE_SHEET);
    ring.spots.forEach((spot, i) => {
      const next = ring.spots[(i + 1) % ring.spots.length]?.at as { x: number; y: number };
      const { box, along, across } = gapFrame(ring, i);
      expect(box.x + box.width / 2).toBeCloseTo((spot.at.x + next.x) / 2, 6);
      expect(box.y + box.height / 2).toBeCloseTo((spot.at.y + next.y) / 2, 6);
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(
        Math.min(along, across) - 1e-9,
      );
      expect(box.width + box.height).toBeGreaterThanOrEqual(along + across - 1e-9);
    });
  });

  test("is a part on a line of things, round a ring the last's to the first, one with a gap of posts", () => {
    const fork = named("patterns-fork");
    const ids = stageParts(
      picture(fork, { posts: [], filled: {} }),
      layout(fork.line, PAGE_WIDTH),
      "en",
    ).map((p) => p.id);
    expect(ids).toContain("3-4");
    expect(ids).toContain("8-1");
    const cases = named("things-cases");
    const parts = stageParts(
      picture(cases, { posts: [1, 2], filled: {}, chosen: null }),
      layout(cases.line, PAGE_WIDTH, true),
      "en",
    );
    const gaps = parts.filter((p) => p.id === "1-2");
    expect(gaps).toHaveLength(1);
    expect(gaps[0]?.label).toBe("The gap from 1 to 2");
    expect(parts.find((p) => p.id === "2-3")?.label).toBe("The gap between places 2 and 3");
    const plain = sceneOf({ line: { places: 5 }, operations: { post: {} } });
    expect(
      stageParts(picture(plain, { posts: [] }), layout(plain.line, PAGE_WIDTH), "en").map(
        (p) => p.id,
      ),
    ).toEqual(["0", "1", "2", "3", "4"]);
  });
});
