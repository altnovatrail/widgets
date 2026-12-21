// The views of solids: a grid to paint at the brief's squares, its squares' parts and labels and
// the state's painted squares filled; a view given from a side and from above; a view asked as a
// dashed box with "?"; a caption in lines no wider than the grid or the least it takes; the eye's
// view and the ring where it differs from the view given, as the fork lays them; on every scene
// vector the kind reads, every square a finger's size.
import { describe, expect, test } from "vitest";
import { eyeView } from "../../kinds/solids/kind.ts";
import type { View } from "../../kinds/solids/scene.ts";
import { sides } from "../../kinds/solids/scene.ts";
import { reckon } from "../cards/picture.ts";
import { bounds } from "../line/shapes.ts";
import {
  captionLines,
  layEye,
  layView,
  levelsBeside,
  ringBox,
  ringOn,
  rings,
  sideSquares,
  squaresOf,
  topSquares,
} from "./grid.ts";
import { SIZES } from "./sizes.ts";
import { named, vectors, within } from "./vectors.fixture.ts";

const phone = SIZES.phone;
const at = { x: 5, y: 7 };
const view = (file: string, id: string): View => {
  const found = named(file).views.find((v) => v.id === id);
  if (found === undefined) throw new Error(`no view ${id}`);
  return found;
};

describe("a grid to paint", () => {
  const key = named("solids-lesson-key");
  const front = view("solids-lesson-key", "front");

  test("is three columns by three squares of 26 on a phone, 78 wide, its squares by column and level", () => {
    const l = layView(front, key.rows, "From the front", [], phone, at, "en");
    expect(l.id).toBe("view-front");
    expect(l.grid).toEqual({ x: l.grid.x, y: 7, width: 78, height: 78 });
    expect(l.squares.map((q) => q.id)).toEqual(
      [1, 2, 3].flatMap((c) => [1, 2, 3].map((v) => `view-front-${c}-${v}`)),
    );
    const bottomLeft = l.squares[0];
    expect(bottomLeft?.box).toEqual({ x: l.grid.x, y: 7 + 52, width: 26, height: 26 });
    expect(l.squares.every((q) => !q.filled)).toBe(true);
    expect(l.figures.filter((f) => f.look === "square")).toHaveLength(9);
    expect(l.figures.filter((f) => f.look === "ground")).toHaveLength(1);
    expect(l.label).toBe("From the front");
  });

  test("fills the squares the state paints, a square in the air too, and says so", () => {
    const l = layView(front, key.rows, "From the front", ["1-1", "2-3"], phone, at, "ru");
    expect(l.squares.filter((q) => q.filled).map((q) => q.id)).toEqual([
      "view-front-1-1",
      "view-front-2-3",
    ]);
    expect(l.figures.filter((f) => f.look === "square filled")).toHaveLength(2);
    expect(l.squares[0]?.label).toBe("From the front, столбец 1, клетка 1: закрашена");
    expect(l.squares[1]?.label).toBe("From the front, столбец 1, клетка 2: пуста");
  });

  test("from above is a row of squares for each row, level 1 the front, with no ground", () => {
    const top = view("solids-lesson-key-from-above", "top");
    const l = layView(top, key.rows, "From above", ["1-1", "1-2"], SIZES.ipad, at, "en");
    expect(l.grid.width).toBe(3 * 36);
    expect(l.grid.height).toBe(2 * 36);
    const front1 = l.squares.find((q) => q.id === "view-top-1-1");
    const back1 = l.squares.find((q) => q.id === "view-top-1-2");
    expect((front1?.box.y ?? 0) > (back1?.box.y ?? 0)).toBe(true);
    expect(l.figures.some((f) => f.look === "ground")).toBe(false);
  });
});

describe("a view given and a view asked", () => {
  test("given from a side is at least as high as the levels it is laid beside", () => {
    const ben = view("solids-lesson-fork", "ben");
    const l = layView(ben, null, "Ben's picture", [], phone, at, "en", 4);
    expect(l.grid.height).toBe(4 * 26);
    expect(l.squares).toHaveLength(12);
  });

  test("given from a side fills each column as high as it shows", () => {
    const ben = view("solids-lesson-fork", "ben");
    const l = layView(ben, null, "Ben's picture", [], phone, at, "en");
    expect(l.grid.height).toBe(3 * 26);
    expect(l.squares.filter((q) => q.filled).map((q) => q.id)).toEqual([
      "view-ben-1-1",
      "view-ben-1-2",
      "view-ben-2-1",
      "view-ben-2-2",
      "view-ben-2-3",
      "view-ben-3-1",
    ]);
    expect(l.squares[0]?.label).toBe("Ben's picture, column 1, square 1: filled");
  });

  test("given from above fills the squares of its rows, the back row at the top", () => {
    const squares = topSquares([
      [1, 0],
      [0, 1],
    ]);
    expect(squares).toMatchObject({ columns: 2, levels: 2, top: true });
    expect(squares.filled(1, 2)).toBe(true);
    expect(squares.filled(1, 1)).toBe(false);
    expect(squares.filled(2, 1)).toBe(true);
    const given = squaresOf({ id: "c", top: [[1, 1]], from: "top", label: null }, null, []);
    expect(given.columns).toBe(2);
  });

  test('asked is a dashed box as large as its grid with "?", and no squares', () => {
    const scene = named("views-tall-one-at-back");
    const l = layView(
      view("views-tall-one-at-back", "q"),
      scene.rows,
      "From the front",
      [],
      phone,
      at,
      "en",
    );
    expect(l.squares).toEqual([]);
    expect(l.figures.map((f) => f.look)).toEqual(["ask", "ask-sign", "caption"]);
    expect(l.grid).toMatchObject({ width: 78, height: 78 });
    expect(l.label).toBe("From the front, asked");
    expect(
      layView(view("views-tall-one-at-back", "q"), scene.rows, "Спереди", [], phone, at, "ru")
        .label,
    ).toBe("Спереди, вопрос");
  });

  test("lays its caption under it in lines no wider than its grid or the least a caption takes", () => {
    const long = "What Tom sees from the front of the building";
    const lines = captionLines(long, 78, phone);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines)
      expect(reckon(line) * phone.caption).toBeLessThanOrEqual(phone.captionLeast);
    const ben = view("solids-lesson-fork", "ben");
    const l = layView(ben, null, long, [], phone, at, "en");
    expect(l.figures.filter((f) => f.look === "caption")).toHaveLength(lines.length);
    expect(l.box.width).toBeGreaterThan(l.grid.width);
    expect(within(l.grid, l.box)).toBe(true);
  });
});

describe("every view of every scene vector", () => {
  test("lays every square a finger's size, within the view", { timeout: 60_000 }, () => {
    for (const { scene } of vectors)
      for (const v of scene.views)
        for (const s of [phone, SIZES.ipad]) {
          const l = layView(v, scene.rows, v.label ?? "", [], s, at, "en");
          for (const q of l.squares) {
            expect(q.box.width).toBeGreaterThanOrEqual(24);
            expect(within(q.box, l.box)).toBe(true);
          }
          expect(within(l.grid, l.box)).toBe(true);
          for (const f of l.figures) {
            if (f.el === "text") continue;
            const b = bounds(f);
            const drawn = { x: b.x0, y: b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 };
            expect(within(drawn, l.box, 0.1)).toBe(true);
          }
        }
  });
});

describe("the eye's view", () => {
  const fork = named("solids-lesson-fork");
  const ben = sideSquares([2, 3, 1]);

  test("stands on the given view's ground, as high, its columns as the eye sees them", () => {
    const e = layEye([3, 2], ben.levels, phone, at, "en");
    expect(e.id).toBe("eye");
    expect(e.grid).toEqual({ x: 9, y: 7, width: 52, height: 78 });
    expect(e.box).toEqual({ x: 5, y: 7, width: 60, height: 78 + phone.ground / 2 });
    expect(levelsBeside([3, 2], [2, 3, 1])).toBe(3);
    expect(levelsBeside([1], [1, 2, 4])).toBe(4);
    expect(e.figures.filter((f) => f.look === "square filled")).toHaveLength(5);
    expect(e.label).toBe("The view from the eye: columns 3 and 2");
    expect(layEye([1, 3, 2], 3, phone, at, "ru").label).toBe(
      "Вид с места взгляда: столбцы 1, 3 и 2",
    );
  });

  test("rings the column where it differs, on the longer view where one lacks it, else on both", () => {
    const grids = {
      eye: { x: 100, y: 0, width: 52, height: 78 },
      given: { x: 0, y: 0, width: 78, height: 78 },
    };
    const looks = sides.map((eye) => {
      const v = eyeView(fork, { painted: {}, chosen: null, eye });
      if (v === null) throw new Error("no eye's view");
      return {
        eye,
        v,
        on: ringOn(v.shows, [2, 3, 1]),
        rings: rings(v.shows, [2, 3, 1], v.ring, grids, phone),
      };
    });
    // In front: 1, 3 and 2 beside Ben's 2, 3 and 1, its first column ringed on both.
    expect(looks[0]?.v.shows).toEqual([1, 3, 2]);
    expect(looks[0]?.rings).toHaveLength(2);
    // Behind: Ben's own, no ring.
    expect(looks[1]?.rings).toEqual([]);
    // At the right side: two columns, Ben's third ringed where the right side lacks it.
    expect(looks[3]?.v.shows).toEqual([3, 2]);
    expect(looks[3]?.on).toBe("given");
    expect(looks[3]?.rings).toEqual([
      { el: "rect", look: "ring", ...ringBox(grids.given, 3, 26, 26 / 8), rx: 26 / 5 },
    ]);
    expect(ringOn([1, 2, 3], [1, 2])).toBe("eye");
    expect(ringBox({ x: 0, y: 0, width: 78, height: 52 }, 2, 26, 3)).toEqual({
      x: 23,
      y: -3,
      width: 32,
      height: 58,
    });
  });
});
