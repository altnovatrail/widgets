// A row made into a wall: the floor as long as the wall, the cubes put on drawn as added, nothing
// moving as they are put on, each place of the wall a target as tall as the wall, past the row's
// end too; a building's caption under it, Yuki's and Eli's; on every scene vector of a wall, from
// no cube put on to the wall made, at a phone's size and an iPad's.
import { describe, expect, test } from "vitest";
import type { Wall } from "../../kinds/solids/count.ts";
import type { Rows } from "../../kinds/solids/views.ts";
import { bounds } from "../line/shapes.ts";
import { layBuilding } from "./building.ts";
import { captionUnder } from "./grid.ts";
import { SIZES } from "./sizes.ts";
import { named, vectors, within } from "./vectors.fixture.ts";
import { layWall, wallRows } from "./wall.ts";

const phone = SIZES.phone;
const origin = { x: 10, y: 20 };
const options = { cube: phone.cube, arrow: null };

describe("the wall", () => {
  const scene = named("cubes-and-dice-wall-one-longer");
  const rows = scene.rows as Rows;
  const wall = scene.wall as Wall;

  test("lays the row as long as the wall, the place past its end empty", () => {
    expect(wallRows(rows, wall, { "front-4": 1 })).toEqual({
      base: [[2, 1, 2, 0]],
      now: [[2, 1, 2, 1]],
      most: [[2, 2, 2, 2]],
    });
    const laid = layWall(rows, wall, {}, options, origin);
    expect(laid.figures.filter((f) => f.look === "floor")).toHaveLength(4);
    expect(laid.towers.map((t) => t.id)).toEqual(["front-1", "front-2", "front-3"]);
    expect(laid.places.map((p) => p.id)).toEqual(["front-1", "front-2", "front-3", "front-4"]);
    expect(laid.figures.some((f) => f.look.includes("added"))).toBe(false);
    expect(laid.towers.flatMap((t) => t.cubes).some((c) => c.added)).toBe(false);
  });

  test("draws the cubes put on as added, and moves nothing as they are", () => {
    const before = layWall(rows, wall, {}, options, origin);
    const after = layWall(rows, wall, { "front-2": 1, "front-4": 2 }, options, origin);
    expect(after.box).toEqual(before.box);
    const floor = (l: typeof before) => l.figures.filter((f) => f.look === "floor");
    expect(floor(after)).toEqual(floor(before));
    const added = after.towers.flatMap((t) => t.cubes).filter((c) => c.added);
    expect(added.map((c) => c.id)).toEqual(["front-2-2", "front-4-1", "front-4-2"]);
    expect(after.figures.filter((f) => f.look === "cube-front added")).toHaveLength(3);
    // The cubes the scene lays keep their places.
    const cube = (l: typeof before, id: string) =>
      l.towers.flatMap((t) => t.cubes).find((c) => c.id === id)?.box;
    expect(cube(after, "front-1-2")).toEqual(cube(before, "front-1-2"));
  });

  test("gives each place a target as tall as the wall, from its front to the next one's", () => {
    const laid = layWall(rows, wall, {}, options, origin);
    const whole = layBuilding([[2, 2, 2, 2]], { ...options, eye: "front" }, origin);
    const towers = whole.towers.map((t) => t.box as NonNullable<typeof t.box>);
    expect(laid.places.map((p) => p.box.x)).toEqual(towers.map((b) => b.x));
    expect(laid.places.map((p) => p.box.width)).toEqual([26, 26, 26, 1.5 * 26]);
    const last = laid.places[3];
    expect(last?.box.height).toBeCloseTo(2.5 * phone.cube, 5);
    for (const p of laid.places) {
      expect(within(p.box, laid.box)).toBe(true);
      expect(within({ ...p.middle, width: 0, height: 0 }, p.box)).toBe(true);
    }
  });

  test("lays every scene vector's wall within its room, from none put on to the wall made", {
    timeout: 60_000,
  }, () => {
    let walls = 0;
    for (const { scene: s } of vectors) {
      if (s.wall === null || s.rows === null) continue;
      walls++;
      const full = Object.fromEntries(
        wallRows(s.rows, s.wall, {}).base[0]?.map((n, p) => [
          `front-${p + 1}`,
          (s.wall as Wall).height - n,
        ]) ?? [],
      );
      for (const size of [phone, SIZES.ipad]) {
        const o = { cube: size.cube, arrow: null };
        const empty = layWall(s.rows, s.wall, {}, o, origin);
        const made = layWall(s.rows, s.wall, full, o, origin);
        expect(made.box).toEqual(empty.box);
        for (const f of made.figures) {
          const b = bounds(f);
          expect(
            within({ x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 }, made.box),
          ).toBe(true);
        }
        expect(made.towers.every((t) => t.cubes.length === s.wall?.height)).toBe(true);
        // The places' targets stand in order and never overlap, so a tap names one tower.
        expect(made.places.map((p) => p.id)).toEqual(
          Array.from({ length: s.wall.length }, (_, p) => `front-${p + 1}`),
        );
        made.places.forEach((p, i) => {
          const next = made.places[i + 1];
          if (next !== undefined) expect(p.box.x + p.box.width).toBeLessThanOrEqual(next.box.x);
        });
      }
    }
    expect(walls).toBe(4);
  });
});

describe("a building's caption", () => {
  test("stands under it, centred, as wide as the wider", () => {
    const scene = named("cubes-and-dice-long-low-wall");
    const laid = layBuilding(scene.rows as Rows, { ...options, eye: "front" }, origin);
    const captioned = captionUnder(laid.box, scene.label, phone);
    expect(captioned.figures).toHaveLength(1);
    expect(captioned.figures[0]).toMatchObject({ el: "text", look: "caption", text: "Yuki" });
    expect(captioned.box.y).toBe(laid.box.y);
    expect(captioned.box.height).toBeGreaterThan(laid.box.height + phone.caption);
    expect(captioned.box.width).toBe(laid.box.width);
    const eli = scene.beside[0];
    const beside = layBuilding(
      eli?.rows as Rows,
      { ...options, eye: "front", prefix: "eli-" },
      origin,
    );
    expect(beside.towers[0]?.id).toBe("eli-front-1");
    const long = captionUnder({ x: 0, y: 0, width: 10, height: 10 }, "A very long caption", phone);
    expect(long.box.width).toBeGreaterThan(10);
    expect(long.box.x).toBeLessThan(0);
    expect(captionUnder(laid.box, null, phone)).toEqual({ box: laid.box, figures: [] });
  });
});
