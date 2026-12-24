// What the solver's showings of the count lay: the cubes a drawing hides, from the eye, and their
// refusals; every cube counted from 1, tower by tower and from the top down, its last number the
// count the kind proves; the room a building keeps at its left for a cube brought out; and what
// the panel draws of them — the place outlined, the line, the cube whole beside the building,
// level with its place and clear of every part, the discs on the cubes —, nothing moving.
import { describe, expect, test } from "vitest";
import { solids } from "../../kinds/solids/index.ts";
import type { Rows } from "../../kinds/solids/views.ts";
import type { Box } from "../frame.ts";
import type { Drawn } from "../line/shapes.ts";
import type { Showing } from "./answer.ts";
import { layBuilding } from "./building.ts";
import { countFigures, countShown, hiddenShown, outRoom } from "./counting.ts";
import { layout, PANEL } from "./layout.ts";
import { shown } from "./showing.ts";
import { SIZES } from "./sizes.ts";
import { boundsOf, named, read, vectors, within } from "./vectors.fixture.ts";

/** The panel of the brief's phone: its sheet of 306 less the room beside it. */
const PHONE = 298;

const boxOf = boundsOf;
const apart = (a: Box, b: Box) =>
  a.x + a.width <= b.x + 0.01 ||
  b.x + b.width <= a.x + 0.01 ||
  a.y + a.height <= b.y + 0.01 ||
  b.y + b.height <= a.y + 0.01;
const drawnOn = (file: string, showing: Showing, width: number) => {
  const scene = named(file);
  const l = layout(scene, width, "en");
  const now = shown(scene, solids.start(scene), l, "en", null, showing);
  const of = (look: string) => now.figures.filter((f) => f.look === look);
  return { l, ...now, of, plain: shown(scene, solids.start(scene), l, "en", null) };
};
// A building that hides no cube from the front, and one from behind and from the left.
const turning = read({
  building: {
    rows: [
      [2, 1],
      [0, 2],
    ],
  },
  views: [{ id: "ben", shows: [2, 2], label: "Ben's picture" }],
  words: { arrow: "Front" },
  look: "ben",
});
const two = read({
  building: {
    rows: [
      [2, 2],
      [1, 1],
    ],
  },
  box: [{ number: 6 }],
});

describe("the cubes hidden", () => {
  test("are the cube the key and the riddle hide, brought out", () => {
    expect(hiddenShown(named("solids-cubes-key"), "front")).toMatchObject({
      out: ["back-2-1"],
      counted: {},
      things: [],
    });
    expect(hiddenShown(named("solids-cubes-riddle"), "front")).toMatchObject({
      out: ["back-1-1"],
    });
  });

  test("are those the drawing from the eye shows no face of, on every scene vector", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of vectors) {
      if (scene.rows === null || scene.wall !== null || scene.planGiven) continue;
      for (const eye of ["front", "back", "left", "right"] as const) {
        const laid = layBuilding(scene.rows, { cube: 26, eye, arrow: null }, { x: 0, y: 0 });
        const beside = scene.beside.flatMap(
          (b) =>
            layBuilding(
              b.rows,
              { cube: 26, eye: "front", arrow: null, prefix: `${b.id}-` },
              { x: 0, y: 0 },
            ).hidden,
        );
        const found = hiddenShown(scene, eye);
        expect(found === "no-hidden" ? [] : (found as Showing).out, `${file} ${eye}`).toEqual([
          ...laid.hidden,
          ...beside,
        ]);
      }
    }
    // The riddle's cube is hidden from the front alone: from behind its tower stands in front,
    // and hides the low tower that then stands behind it and left of the other tall one.
    expect(hiddenShown(two, "front")).toMatchObject({ out: ["back-1-1"] });
    expect(hiddenShown(two, "back")).toMatchObject({ out: ["front-2-1"] });
  });

  test("are refused where the drawing hides none, and with no building of towers in depth", () => {
    expect(hiddenShown(named("cubes-and-dice-tower-behind"), "front")).toBe("no-hidden");
    expect(hiddenShown(named("cubes-and-dice-die-bottom"), "front")).toBe("no-building");
    expect(hiddenShown(named("cubes-and-dice-wall-of-four"), "front")).toBe("no-building");
    expect(hiddenShown(named("views-building-from-two-sides"), "front")).toBe("no-building");
    expect(hiddenShown(named("solids-plan-given"), "front")).toBe("no-building");
    expect(countShown(named("solids-plan-given"), "front")).toBe("no-building");
  });
});

describe("the cubes counted", () => {
  test("are numbered tower by tower from the back left, each from its top down, the hidden one in its turn", () => {
    expect(countShown(named("solids-cubes-key"), "front")).toMatchObject({
      out: ["back-2-1"],
      counted: {
        "back-1-2": 1,
        "back-1-1": 2,
        "back-2-2": 3,
        "back-2-1": 4,
        "back-3-1": 5,
        "front-2-1": 6,
        "front-3-1": 7,
      },
    });
    const none = countShown(named("cubes-and-dice-tower-behind"), "front") as Showing;
    expect(none.out).toEqual([]);
    expect(none.counted).toMatchObject({ "back-1-1": 1, "back-2-3": 2, "front-2-1": 6 });
  });

  test("count a building beside on from the building's last number, its cubes by its ID", () => {
    const both = countShown(named("cubes-and-dice-zara-and-leo"), "front") as Showing;
    expect(both.counted).toMatchObject({
      "front-1-2": 1,
      "front-3-1": 6,
      "leo-front-1-1": 7,
      "leo-front-2-3": 8,
      "leo-front-2-1": 10,
    });
  });

  test("end at the count the kind proves, on every scene vector that asks one", {
    timeout: 60_000,
  }, () => {
    let asked = 0;
    for (const { file, scene } of vectors) {
      // A block's count is told by its layers, with no showing of the cubes one by one.
      if (scene.goal === null || !("count" in scene.goal) || scene.block !== null) continue;
      const counted = countShown(scene, "front") as Showing;
      expect(Math.max(...Object.values(counted.counted)), file).toBe(scene.answer?.value);
      asked += 1;
    }
    expect(asked).toBeGreaterThan(8);
  });

  test("are refused with no building of towers in depth", () => {
    expect(countShown(named("solids-dice-fork"), "front")).toBe("no-building");
    expect(countShown(named("cubes-and-dice-long-low-wall"), "front")).toBe("no-building");
    expect(countShown(named("views-building-from-two-sides"), "front")).toBe("no-building");
  });
});

describe("the count under a look", () => {
  test("goes tower by tower as the eye meets them, the back row it sees from its left", () => {
    expect(hiddenShown(turning, "front")).toBe("no-hidden");
    expect(countShown(turning, "back")).toMatchObject({
      out: ["front-2-1"],
      counted: { "front-2-2": 1, "front-2-1": 2, "back-2-1": 3, "back-1-2": 4, "back-1-1": 5 },
    });
    expect((countShown(turning, "front") as Showing).counted).toEqual({
      "back-1-2": 1,
      "back-1-1": 2,
      "back-2-1": 3,
      "front-2-2": 4,
      "front-2-1": 5,
    });
  });

  for (const width of [PHONE, 640]) {
    test(`at ${width}: keeps room for the cube a side hides, clear of the building turned`, () => {
      const l = layout(turning, width, "en");
      const room = l.building?.laid.box as Box;
      for (const eye of ["back", "left", "right"] as const) {
        const showing = countShown(turning, eye) as Showing;
        const state = { ...solids.start(turning), eye };
        const now = shown(turning, state, l, "en", null, showing);
        const cubes = now.figures.filter((f) => f.look.endsWith(" out")).map(boxOf);
        expect(cubes, eye).toHaveLength(3 * showing.out.length);
        for (const cube of cubes) {
          expect(cube.x, eye).toBeGreaterThanOrEqual(PANEL[l.device].side - 0.1);
          expect(cube.x + cube.width, eye).toBeLessThanOrEqual(room.x - l.sizes.outGap + 0.1);
          for (const p of now.parts) expect(apart(cube, p.box), `${eye} ${p.id}`).toBe(true);
        }
        expect(now.parts, eye).toEqual(shown(turning, state, l, "en", null).parts);
      }
      expect((countShown(turning, "back") as Showing).out).toHaveLength(1);
      expect((countShown(turning, "left") as Showing).out).toHaveLength(1);
    });
  }

  test("lays two cubes brought out from the farthest, so the nearer lies over it", () => {
    const rows = [
      [2, 2, 2],
      [2, 2, 2],
    ];
    const laid = layBuilding(rows, { cube: 26, eye: "back", arrow: null }, { x: 0, y: 0 });
    // From behind the written front row stands at the back, its right tower at the left: the
    // farther of the two hidden cubes, written after the nearer.
    expect(laid.hidden).toEqual(["front-2-1", "front-3-1"]);
    const figures = countFigures(laid, { out: [...laid.hidden], counted: {} }, SIZES.phone, -200);
    const fronts = figures.filter((f) => f.look === "cube-front out").map(boxOf);
    expect(fronts).toHaveLength(2);
    expect((fronts[0] as Box).x).toBeLessThan((fronts[1] as Box).x);
  });
});

describe("the room a building keeps at its left", () => {
  const laid = (rows: Rows, cube: number) =>
    layBuilding(rows, { cube, eye: "front", arrow: null }, { x: 0, y: 0 });

  test("is a cube drawn whole, one edge and a half across, and the gap; none where none is hidden", () => {
    const key = named("solids-cubes-key").rows as Rows;
    expect(outRoom(laid(key, 26), SIZES.phone)).toBe(39 + SIZES.phone.outGap);
    expect(outRoom(laid(key, 44), SIZES.ipad)).toBe(66 + SIZES.ipad.outGap);
    expect(outRoom(laid(named("cubes-and-dice-tower-behind").rows as Rows, 26), SIZES.phone)).toBe(
      0,
    );
  });

  test("holds two cubes hidden side by side as they stand", () => {
    // Both bottom cubes of the back row stand behind, beside and under cubes.
    const rows = [
      [2, 2, 2],
      [1, 1, 1],
    ];
    const both = laid(rows, 26);
    expect(both.hidden).toEqual(["back-1-1", "back-2-1"]);
    expect(outRoom(both, SIZES.phone)).toBe(39 + 26 + SIZES.phone.outGap);
  });

  test("moves the key's line on a phone as far right as the cube asks, and leaves the riddle in the middle", () => {
    const side = PANEL.phone.side;
    const key = layout(named("solids-cubes-key"), PHONE, "en");
    expect(key.building?.laid.box.x).toBe(side + 39 + SIZES.phone.outGap);
    // Step 4 lays the same building at the same place.
    expect(layout(named("solids-cubes-plan"), PHONE, "en").building?.at).toEqual(key.building?.at);
    const riddle = layout(named("solids-cubes-riddle"), PHONE, "en").building?.laid.box as Box;
    expect(riddle.x + riddle.width / 2).toBe(PHONE / 2);
  });
});

describe("what the panel draws of the count", () => {
  for (const width of [PHONE, 640]) {
    test(`at ${width}: the hidden cube whole at the building's left, level with its place, clear of every part`, {
      timeout: 60_000,
    }, () => {
      for (const { file, scene } of vectors) {
        const showing = hiddenShown(scene, "front");
        if (typeof showing === "string") continue;
        const now = drawnOn(file.replace(/\.json$/, ""), showing, width);
        const room = now.l.building?.laid.box as Box;
        const gap = now.l.sizes.outGap;
        const faces = now.figures.filter((f) => f.look.endsWith(" out"));
        expect(faces.map((f) => f.look).slice(0, 3), file).toEqual([
          "cube-top out",
          "cube-front out",
          "cube-right out",
        ]);
        expect(faces).toHaveLength(3 * showing.out.length);
        const places = now.of("hidden-place").map(boxOf);
        expect(places).toHaveLength(showing.out.length);
        expect(now.of("hidden-line")).toHaveLength(showing.out.length);
        const cubes = faces.map(boxOf);
        const right = Math.max(...cubes.map((b) => b.x + b.width));
        expect(right, file).toBeCloseTo(room.x - gap, 1);
        const whole = { x: 0, y: 0, width, height: now.l.height };
        for (const cube of cubes) {
          expect(within(cube, whole, 0.1), file).toBe(true);
          for (const p of now.parts) expect(apart(cube, p.box), `${file} ${p.id}`).toBe(true);
        }
        // The first cube brought out stands as high as its place.
        const top = Math.min(...cubes.slice(0, 3).map((b) => b.y));
        expect(top, file).toBeCloseTo((places[0] as Box).y, 1);
        // Nothing moves: every part stands where it stood with no showing.
        expect(now.parts, file).toEqual(now.plain.parts);
      }
    });
  }

  test("lays the line from the place's middle to the cube's, under the cube", () => {
    const now = drawnOn(
      "solids-cubes-key",
      hiddenShown(named("solids-cubes-key"), "front") as Showing,
      640,
    );
    const place = boxOf(now.of("hidden-place")[0] as Drawn);
    const line = boxOf(now.of("hidden-line")[0] as Drawn);
    expect(line.height).toBe(0);
    expect(line.x + line.width).toBeCloseTo(place.x + place.width / 2, 1);
    expect(line.y).toBeCloseTo(place.y + place.height / 2, 1);
    const looks = now.figures.map((f) => f.look);
    expect(looks.indexOf("hidden-place")).toBeLessThan(looks.indexOf("hidden-line"));
    expect(looks.indexOf("hidden-line")).toBeLessThan(looks.indexOf("cube-top out"));
    expect(now.plain.figures.some((f) => /hidden|out|count/.test(f.look))).toBe(false);
  });

  test("numbers each cube on a disc within its faces in sight, the hidden one on the cube brought out", () => {
    for (const width of [PHONE, 640]) {
      const showing = countShown(named("solids-cubes-key"), "front") as Showing;
      const now = drawnOn("solids-cubes-key", showing, width);
      const discs = now.of("count-disc");
      const numbers = now.of("count-number");
      // Each tower's discs are laid from its foot up, so its numbers run down.
      const texts = numbers.map((f) => (f.el === "text" ? f.text : ""));
      expect(texts).toEqual(["2", "1", "4", "3", "5", "6", "7"]);
      expect(discs).toHaveLength(7);
      const s = now.l.sizes;
      const at = (n: number) => {
        const disc = discs[texts.indexOf(String(n))] as Drawn;
        return disc.el === "circle" ? { x: disc.cx, y: disc.cy, r: disc.r } : undefined;
      };
      for (const [id, n] of Object.entries(showing.counted)) {
        const spot = at(n);
        expect(spot?.r).toBe(s.countDisc);
        const part = now.parts.find((p) => p.id === id);
        if (part === undefined || spot === undefined) continue;
        const b = part.box;
        expect(spot.x > b.x && spot.x < b.x + b.width, `${id} x`).toBe(true);
        expect(spot.y > b.y && spot.y < b.y + b.height, `${id} y`).toBe(true);
      }
      // The hidden cube has no part: its disc stands on the front of the cube brought out.
      expect(now.parts.some((p) => p.id === "back-2-1")).toBe(false);
      const front = boxOf(now.of("cube-front out")[0] as Drawn);
      expect(at(4)).toMatchObject({
        x: front.x + front.width / 2,
        y: front.y + front.height / 2,
      });
      // A wholly visible front holds its disc whole; the disc is as wide as a top is high.
      expect(2 * s.countDisc).toBeLessThanOrEqual(s.cube / 2);
      expect(now.parts).toEqual(now.plain.parts);
    }
  });

  test("lays the discs of a large building apart on a phone, at its compact sizes", () => {
    for (const file of ["views-2-fork", "views-2-cat-on-the-shelf-looks-down"]) {
      const now = drawnOn(file, countShown(named(file), "front") as Showing, PHONE);
      const s = now.l.sizes;
      expect(s.cube).toBe(22);
      expect(2 * s.countDisc).toBeLessThanOrEqual(s.cube / 2);
      const discs = now.of("count-disc").flatMap((d) => (d.el === "circle" ? [d] : []));
      expect(discs).toHaveLength(13 - (file === "views-2-fork" ? 0 : 3));
      for (const [i, a] of discs.entries()) {
        for (const b of discs.slice(i + 1)) {
          expect(Math.hypot(a.cx - b.cx, a.cy - b.cy), file).toBeGreaterThanOrEqual(a.r + b.r);
        }
      }
    }
  });

  test("keeps a cube brought out within the panel's side where the building kept it no room", () => {
    const rows = named("solids-cubes-key").rows as Rows;
    const laid = layBuilding(rows, { cube: 26, eye: "front", arrow: null }, { x: 10, y: 0 });
    const figures = countFigures(laid, { out: ["back-2-1"], counted: {} }, SIZES.phone, 4);
    const cubes = figures.filter((f) => f.look.endsWith(" out")).map(boxOf);
    expect(Math.min(...cubes.map((b) => b.x))).toBeCloseTo(4, 1);
    expect(countFigures(laid, { out: [], counted: {} }, SIZES.phone, 4)).toEqual([]);
  });
});
