// A building of solids drawn in depth: turned so the eye's side faces the reader, its front then
// showing the eye's view; the faces in sight worked out by the picture's small triangles, a cube
// wholly hidden with no box and a tower's box round its faces in sight with its middle among them;
// the arrow at the front from the front alone; the room the same from every side; at the brief's
// sizes; on every scene vector the kind reads; a cube's spot for a number, its three faces drawn
// whole, and the cubes hidden from an eye.
import { describe, expect, test } from "vitest";
import { hiddenOf } from "../../kinds/solids/count.ts";
import { sides } from "../../kinds/solids/scene.ts";
import { type Rows, sideView } from "../../kinds/solids/views.ts";
import { outlineProblems } from "../../template/outline.ts";
import type { Point } from "../frame.ts";
import { bounds } from "../line/shapes.ts";
import {
  type BuildingOptions,
  corners,
  cubesDrawn,
  FACES,
  hiddenFrom,
  layBuilding,
  merged,
  projector,
  sight,
  triangles,
  turned,
  wholeFaces,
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
  test("shows from its front what the eye sees from that side, on every scene vector", {
    timeout: 60_000,
  }, () => {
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

  test("hide the very cubes the kind counts hidden, on every scene vector", {
    timeout: 60_000,
  }, () => {
    const hiding: string[] = [];
    for (const { file, scene } of vectors) {
      if (scene.rows === null) continue;
      const laid = layBuilding(scene.rows, options(), origin);
      expect(laid.hidden, file).toEqual(hiddenOf(scene.rows));
      if (laid.hidden.length > 0) hiding.push(file);
    }
    // Among them a low tower at the back left behind a tower of three and beside one of two, and
    // a tall tower's bottom cube behind a low one with a tower of two at its right in front.
    expect(hiding).toContain("solids-cases.json");
    expect(hiding).toContain("views-bird-looks-down.json");
    expect(hiding).toContain("solids-cubes-key.json");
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

  test("give a cube the spot of a number on its face most in sight, none to a cube hidden", () => {
    const rows = named("solids-cubes-key").rows as Rows;
    const s = phone.cube;
    // The top cube of the back left tower shows its front whole: the spot is the front's middle.
    const [foot, top] = tower(rows, "back-1").cubes;
    const front = corners({ x: 0, y: 0, z: 1 }, "front", projector(s, 0, 0));
    const whole = tower(rows, "back-1", { arrow: null });
    const dx = (whole.cubes[1]?.outline[5]?.x ?? 0) - (front[0]?.x ?? 0);
    const dy = (whole.cubes[1]?.outline[5]?.y ?? 0) - (front[0]?.y ?? 0);
    expect(whole.cubes[1]?.spot?.x).toBeCloseTo((front[0]?.x ?? 0) + dx + s / 2, 5);
    expect(whole.cubes[1]?.spot?.y).toBeCloseTo((front[0]?.y ?? 0) + dy + s / 2, 5);
    for (const cube of [foot, top]) {
      const spot = cube?.spot as Point;
      expect(within({ ...spot, width: 0, height: 0 }, cube?.box as never)).toBe(true);
    }
    // The back right cube stands behind one as high: its top alone shows whole, the spot on it,
    // above where its front would stand.
    const behind = tower(rows, "back-3").cubes[0];
    const outline = behind?.outline ?? [];
    expect(behind?.spot?.y).toBeLessThan(outline[5]?.y ?? 0);
    expect(behind?.spot?.y).toBeGreaterThan(outline[4]?.y ?? 0);
    expect(tower(rows, "back-2").cubes[0]).toMatchObject({ id: "back-2-1", spot: null });
  });

  test("give the three faces of a cube drawn whole from its six corners", () => {
    const at = projector(phone.cube, 7, 9);
    const cube = { x: 1, y: 0, z: 2 };
    const hidden = tower([[3, 3, 3]], "front-2", { arrow: null }).cubes[2];
    const faces = wholeFaces(hidden?.outline ?? []);
    const first = corners(cube, "front", at)[0] as Point;
    const off = {
      x: (faces.front[0]?.x ?? 0) - first.x,
      y: (faces.front[0]?.y ?? 0) - first.y,
    };
    for (const face of FACES) {
      const want = corners(cube, face, at).map((p) => ({ x: p.x + off.x, y: p.y + off.y }));
      expect(faces[face]).toHaveLength(4);
      for (const [i, p] of want.entries()) {
        expect(faces[face][i]?.x, `${face} ${i}`).toBeCloseTo(p.x, 5);
        expect(faces[face][i]?.y, `${face} ${i}`).toBeCloseTo(p.y, 5);
      }
    }
  });

  test("name the cubes hidden from an eye as the drawing from it hides them", {
    timeout: 60_000,
  }, () => {
    const rows = named("solids-cubes-key").rows as Rows;
    expect(hiddenFrom(rows, "front")).toEqual(["back-2-1"]);
    expect(hiddenFrom(rows, "front", "kim-")).toEqual(["kim-back-2-1"]);
    for (const { scene } of vectors) {
      if (scene.rows === null) continue;
      for (const eye of sides) {
        expect(hiddenFrom(scene.rows, eye)).toEqual(
          layBuilding(scene.rows, options({ eye }), origin).hidden,
        );
      }
    }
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

  test("draws only faces in sight, after the floor, every figure within its room", {
    timeout: 60_000,
  }, () => {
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

describe("the faces in sight as an outline", () => {
  const area = (p: readonly Point[]) =>
    Math.abs(
      p.reduce((sum, a, i) => {
        const b = p[(i + 1) % p.length] as Point;
        return sum + a.x * b.y - b.x * a.y;
      }, 0),
    ) / 2;

  test("merges a cube wholly in sight into its six corners, and a face partly covered into what shows", () => {
    const laid = layBuilding(
      [
        [1, 1, 0],
        [3, 0, 1],
      ],
      options(),
      origin,
    );
    const alone = laid.towers.find((t) => t.id === "front-3");
    expect(alone?.faces).toHaveLength(1);
    expect(alone?.faces[0]).toHaveLength(6);
    // A front of s by s, a top and a right side of half of it each.
    expect(area(alone?.faces[0] ?? [])).toBeCloseTo(2 * phone.cube * phone.cube);
    // The low tower at the back left shows the corner of its top alone.
    const low = laid.towers.find((t) => t.id === "back-1");
    expect(low?.faces).toHaveLength(1);
    expect(area(low?.faces[0] ?? [])).toBeLessThan((phone.cube * phone.cube) / 2);
  });

  test("keeps within the protocol's count of polygons and corners, however its towers cover one another", () => {
    // Every building of one or two rows of up to four places, each tower of 0, 1, 2 or 4 cubes, a
    // few at a time, from every side: the ones that cut a face into most pieces among them.
    const heights = [0, 1, 2, 4];
    const buildings: Rows[] = [
      [
        [0, 4, 0],
        [0, 0, 4],
      ],
      [
        [0, 0, 0],
        [4, 0, 4],
      ],
    ];
    for (let n = 0; n < 4 ** 6; n += 7) {
      const of = (k: number) => heights[Math.floor(n / 4 ** k) % 4] as number;
      buildings.push([
        [of(0), of(1), of(2)],
        [of(3), of(4), of(5)],
      ]);
    }
    // The parts are tens of thousands: what each breaks is gathered and held to none at the end,
    // sooner than by an `expect` or three for each.
    const problems: string[] = [];
    let parts = 0;
    for (const rows of buildings) {
      if (rows.flat().every((h) => h === 0)) continue;
      for (const eye of sides) {
        for (const t of layBuilding(rows, options({ eye }), origin).towers) {
          for (const part of [t, ...t.cubes]) {
            if (part.box === null) continue;
            parts++;
            const corners = part.faces.map((polygon) => polygon.length);
            const within =
              part.faces.length > 0 &&
              part.faces.length <= 16 &&
              corners.every((n) => n >= 3 && n <= 32);
            const broken = outlineProblems(part.id, part.box, part.faces);
            if (within && broken.length === 0) continue;
            const at = `${JSON.stringify(rows)} ${eye} ${part.id}`;
            problems.push(`${at}: polygons of ${corners.join(", ")} corners; ${broken.join("; ")}`);
          }
        }
      }
    }
    expect(problems).toEqual([]);
    expect(parts).toBeGreaterThan(10_000);
  }, 60_000);

  test("merges no triangles that do not touch, and splits two loops that meet at a corner", () => {
    expect(merged([])).toEqual([]);
    // Two squares of two triangles each, meeting at the corner (1, 1).
    const loops = merged([
      [0, 0, 0],
      [0, 0, 1],
      [1, 1, 0],
      [1, 1, 1],
    ]);
    expect(loops).toHaveLength(2);
    for (const loop of loops) expect(loop).toHaveLength(4);
  });

  test("lies within its part's box, a tower's the sum of its cubes', on every scene vector", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of vectors) {
      if (scene.rows === null) continue;
      for (const eye of sides) {
        const laid = layBuilding(scene.rows, options({ eye }), origin);
        for (const t of laid.towers) {
          for (const part of [t, ...t.cubes]) {
            if (part.box === null) {
              expect(part.faces, `${file} ${part.id}`).toEqual([]);
              continue;
            }
            for (const polygon of part.faces) {
              expect(within(boxOf(polygon), part.box, 1e-6), `${file} ${part.id}`).toBe(true);
              expect(area(polygon)).toBeGreaterThan(0);
            }
          }
          const sum = t.cubes.reduce((n, c) => n + c.faces.reduce((m, f) => m + area(f), 0), 0);
          expect(t.faces.reduce((m, f) => m + area(f), 0)).toBeCloseTo(sum);
        }
      }
    }
  });
});

function boxOf(points: readonly Point[]) {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}
