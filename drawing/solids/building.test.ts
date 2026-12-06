// A building of solids drawn in depth: turned so the eye's side faces the reader, its front then
// showing the eye's view; the faces in sight worked out by the picture's small triangles, a cube
// wholly hidden with no box and a tower's box round its faces in sight with its middle among them;
// the arrow at the front from the front alone; the room the same from every side; at the brief's
// sizes; on every scene vector the kind reads.
import { describe, expect, test } from "vitest";
import { hiddenOf } from "../../kinds/solids/count.ts";
import { sides } from "../../kinds/solids/scene.ts";
import { type Rows, sideView } from "../../kinds/solids/views.ts";
import { bounds } from "../line/shapes.ts";
import {
  type BuildingOptions,
  cubesDrawn,
  layBuilding,
  sight,
  triangles,
  turned,
} from "./building.ts";
import { SIZES } from "./sizes.ts";
import { named, read, vectors, within } from "./vectors.fixture.ts";

const phone = SIZES.phone;
const options = (o: Partial<BuildingOptions> = {}): BuildingOptions => ({
  cube: phone.cube,
  eye: "front",
  arrow: { sizes: phone.arrow, word: "Front" },
  ...o,
});
const origin = { x: 10, y: 20 };
const tower = (rows: Rows, id: string, o: Partial<BuildingOptions> = {}) => {
  const found = layBuilding(rows, options(o), origin).towers.find((t) => t.id === id);
  if (found === undefined) throw new Error(`no tower ${id}`);
  return found;
};

describe("a building turned to the eye", () => {
  test("shows from its front what the eye sees from that side, on every scene vector", () => {
    const buildings = vectors.flatMap(({ scene }) => [
      ...(scene.rows === null ? [] : [scene.rows]),
      ...scene.beside.map((b) => b.rows),
      ...scene.box.flatMap((thing) => ("rows" in thing ? [thing.rows] : [])),
    ]);
    expect(buildings.length).toBeGreaterThan(40);
    for (const rows of buildings)
      for (const eye of sides) {
        const t = turned(rows, eye);
        expect(sideView(t.rows, "front")).toEqual(sideView(rows, eye));
        t.rows.forEach((row, r) => {
          row.forEach((cubes, p) => {
            const o = t.at(r, p);
            expect(rows[o.row]?.[o.place]).toBe(cubes);
          });
        });
      }
  });

  test("keeps its towers' parts, each where its cubes are drawn", () => {
    const rows = named("solids-lesson-fork").rows as Rows;
    for (const eye of sides) {
      const laid = layBuilding(rows, options({ eye }), origin);
      expect(laid.eye).toBe(eye);
      expect(laid.towers.map((t) => t.id).sort()).toEqual(
        ["back-1", "back-3", "front-2", "front-3"].sort(),
      );
    }
    // From behind, the back row comes to the front: its tall tower at the back right is drawn
    // nearest the reader at the left.
    const front = tower(rows, "back-3");
    const back = tower(rows, "back-3", { eye: "back" });
    expect((back.middle?.y ?? 0) > (front.middle?.y ?? 0)).toBe(true);
  });

  test("takes the same room from every side the eye may look from, its arrow from the front alone", () => {
    const rows = named("solids-lesson-fork").rows as Rows;
    const laid = sides.map((eye) => layBuilding(rows, options({ eye, room: sides }), origin));
    for (const l of laid) expect(l.box).toEqual(laid[0]?.box);
    expect(laid.map((l) => l.arrow !== null)).toEqual([true, false, false, false]);
    expect(laid[1]?.figures.some((f) => f.look === "arrow")).toBe(false);
    // With no room asked, the eye's own drawing alone.
    const alone = layBuilding(rows, options({ eye: "back" }), origin);
    expect(alone.box.height).toBeLessThanOrEqual(laid[0]?.box.height ?? 0);
  });
});

describe("the faces in sight", () => {
  test("are eight small triangles to a front and four to a top or a right side, the nearest cube's", () => {
    const one = sight([{ x: 0, y: 0, z: 0 }]);
    expect(one.size).toBe(16);
    expect(triangles({ x: 0, y: 0, z: 0 }, "top")).toEqual([
      [-1, -2, 1],
      [0, -2, 0],
      [0, -2, 1],
      [1, -2, 0],
    ]);
    // A cube on top of another covers its top, and a cube at its right its right side.
    const two = sight(cubesDrawn([[2, 1]]));
    const first = [...two.values()].filter((t) => t.cube === 0).map((t) => t.face);
    expect(first.filter((f) => f === "front")).toHaveLength(8);
    expect(first.filter((f) => f !== "front")).toEqual([]);
    // A cube in front covers the front of the cube behind it; a cube diagonal in front of it at its
    // right a quarter of its front and half its right side.
    const behind = sight(cubesDrawn([[1], [1]]));
    const back = [...behind.values()].filter((t) => t.cube === 0).map((t) => t.face);
    expect(back.filter((f) => f === "top")).toHaveLength(4);
    expect(back.filter((f) => f === "right")).toHaveLength(4);
    expect(back).not.toContain("front");
    const diagonal = sight(
      cubesDrawn([
        [1, 0],
        [0, 1],
      ]),
    );
    expect([...diagonal.values()].filter((t) => t.cube === 0)).toHaveLength(10);
  });

  test("hide the cube the brief of cubes and dice hides, and give it no box", () => {
    const laid = layBuilding(named("solids-cubes-key").rows as Rows, options(), origin);
    expect(laid.hidden).toEqual(["back-2-1"]);
    const back2 = laid.towers.find((t) => t.id === "back-2");
    expect(back2?.cubes[0]).toMatchObject({ id: "back-2-1", box: null, middle: null });
    expect(back2?.cubes[1]?.box).not.toBeNull();
    expect(back2?.cubes[0]?.outline).toHaveLength(6);
  });

  test("hide what the kind counts hidden on every scene vector, and a cube no face of which shows", () => {
    const more: string[] = [];
    for (const { file, scene } of vectors) {
      if (scene.rows === null) continue;
      const laid = layBuilding(scene.rows, options(), origin);
      const counted = hiddenOf(scene.rows);
      for (const id of counted) expect(laid.hidden).toContain(id);
      for (const id of laid.hidden) if (!counted.includes(id)) more.push(`${file} ${id}`);
    }
    // A low tower at the back left behind a tower of three and beside one of two; the tall tower's
    // bottom cube of a bird's task, behind a low one and a tower of two at its right in front; and
    // the tall tower's bottom cube at the back of a task, so too.
    expect(more).toEqual([
      "solids-cases.json back-1-1",
      "solids-limit.json back-1-1",
      "views-bird-looks-down.json back-2-1",
      "views-tall-one-at-back.json back-2-1",
    ]);
  });

  test("show the corner of the top of the key's low tower at the back, behind the tower of three", () => {
    const laid = layBuilding(named("solids-lesson-key").rows as Rows, options(), origin);
    expect(laid.hidden).toEqual([]);
    const back1 = laid.towers.find((t) => t.id === "back-1");
    expect(back1).toBeDefined();
    expect(back1?.box).not.toBeNull();
    expect(back1?.cubes[0]?.box).not.toBeNull();
  });

  test("hide a top cube where taller towers stand in front of it and at its right", () => {
    const laid = layBuilding(
      [
        [1, 2],
        [2, 0],
      ],
      options(),
      origin,
    );
    expect(laid.hidden).toEqual(["back-1-1"]);
    expect(laid.towers.find((t) => t.id === "back-1")).toMatchObject({ box: null, middle: null });
  });

  test("give a tower its box round its faces in sight, its middle among them", () => {
    // The fork: the tower of two behind a low one, which makes Ben's left column, and the low one.
    const rows = named("solids-lesson-fork").rows as Rows;
    const tall = tower(rows, "back-3");
    const low = tower(rows, "front-3");
    for (const t of [low, tall]) {
      expect(t.box).not.toBeNull();
      const m = t.middle as { x: number; y: number };
      expect(within({ ...m, width: 0, height: 0 }, t.box as never)).toBe(true);
    }
    // The low tower shows its front, top and right side whole: a cube and a half across.
    expect(low.box?.width).toBeCloseTo(1.5 * phone.cube, 5);
    expect(low.box?.height).toBeCloseTo(1.5 * phone.cube, 5);
    // The tall one shows its cube above the low one whole, and its bottom cube's right side.
    expect(tall.cubes.map((c) => c.id)).toEqual(["back-3-1", "back-3-2"]);
    expect(tall.cubes.every((c) => c.box !== null)).toBe(true);
    const lowBox = low.box as never;
    expect(
      within({ ...(tall.middle as { x: number; y: number }), width: 0, height: 0 }, lowBox),
    ).toBe(false);
    expect(low).toMatchObject({ row: 2, place: 3 });
  });

  test("name a building beside's towers by its ID", () => {
    const laid = layBuilding([[1, 3]], options({ prefix: "leo-" }), origin);
    expect(laid.towers.map((t) => t.id)).toEqual(["leo-front-1", "leo-front-2"]);
    expect(laid.towers[1]?.cubes.map((c) => c.id)).toEqual([
      "leo-front-2-1",
      "leo-front-2-2",
      "leo-front-2-3",
    ]);
  });
});

describe("the drawing", () => {
  test("lays the brief's building on a phone about 110 across at cubes of 26, its arrow and word under it", () => {
    const laid = layBuilding(named("solids-lesson-key").rows as Rows, options(), origin);
    const floor = laid.figures.filter((f) => f.look === "floor").map(bounds);
    const x0 = Math.min(...floor.map((b) => b.x0));
    const x1 = Math.max(...floor.map((b) => b.x1));
    expect(x1 - x0).toBe(3 * 26 + 2 * 13);
    expect(floor).toHaveLength(6);
    expect(laid.figures.filter((f) => f.look === "arrow")).toHaveLength(2);
    expect(laid.figures.find((f) => f.el === "text")).toMatchObject({
      look: "arrow-words",
      text: "Front",
    });
    expect(laid.arrow).not.toBeNull();
    expect(within(laid.arrow as never, laid.box)).toBe(true);
  });

  test("draws only faces in sight, after the floor, every figure within its room", () => {
    for (const { scene } of vectors) {
      if (scene.rows === null) continue;
      for (const eye of sides) {
        const laid = layBuilding(
          scene.rows,
          options({ eye, room: sides, arrow: { sizes: phone.arrow, word: null } }),
          origin,
        );
        const looks = laid.figures.map((f) => f.look);
        expect(looks.lastIndexOf("floor")).toBeLessThan(
          looks.findIndex((l) => l.startsWith("cube")),
        );
        for (const f of laid.figures) {
          const b = bounds(f);
          expect(
            within({ x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 }, laid.box, 0.1),
          ).toBe(true);
        }
        for (const t of laid.towers)
          if (t.box !== null) expect(within(t.box, laid.box, 0.1)).toBe(true);
      }
    }
  });

  test("draws a building small with thinner edges, and none of its arrow's word where none is given", () => {
    const laid = layBuilding(
      read({ building: { rows: [[1, 2]] } }).rows as Rows,
      options({ cube: 9, small: true, arrow: { sizes: phone.arrow, word: null } }),
      origin,
    );
    expect(laid.figures.every((f) => f.look.endsWith(" small"))).toBe(true);
    expect(laid.figures.some((f) => f.el === "text")).toBe(false);
    const none = layBuilding([[1]], options({ arrow: null }), origin);
    expect(none.arrow).toBeNull();
  });
});
