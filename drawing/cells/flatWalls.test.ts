// The walls of the flat panel of cells: a band on the side two cells share, an eighth of a cell
// wide and never under 3 px, half its width past the side's ends inside the sheet and kept within
// the sheet at its border; and the rooms of a sheet of doors, a band on every side but a door.
import { describe, expect, test } from "vitest";
import { PAGE_WIDTH } from "../../template/host.ts";
import { flat, PANEL, read, within } from "./flat.fixture.ts";
import { flatLayout } from "./flat.ts";
import { WALL, wallFigures, wallWidth } from "./flatWalls.ts";

describe("a wall's band", () => {
  test("is an eighth of a cell wide, in whole pixels, and 3 at least", () => {
    expect(WALL.share).toBe(1 / 8);
    expect(wallWidth(40)).toBe(5);
    expect(wallWidth(64)).toBe(8);
    expect(wallWidth(16)).toBe(3);
  });

  test("lies on the side between its two cells, round at its ends, within the sheet", () => {
    const scene = flat("paths-horse-walls-program");
    const l = flatLayout(scene, PANEL);
    expect(l.sheet).toEqual({ x: 69, y: 6, width: 160, height: 160 });
    const walls = wallFigures(scene.sheet, l.cells, l.sheet);
    expect(walls).toEqual([
      // Between A3 and A4: down the side, from the sheet's top.
      { el: "rect", look: "flat-wall", x: 186.5, y: 6, width: 5, height: 42.5, rx: 2.5 },
      // Between B1 and C1: across, from the sheet's left side.
      { el: "rect", look: "flat-wall", x: 69, y: 83.5, width: 42.5, height: 5, rx: 2.5 },
      // Between B2 and B3: half the band's width past each end.
      { el: "rect", look: "flat-wall", x: 146.5, y: 43.5, width: 5, height: 45, rx: 2.5 },
    ]);
    expect(l.figures.filter((f) => f.look === "flat-wall")).toEqual(walls);
  });

  test("is drawn over the cells' squares and under the strips", () => {
    const l = flatLayout(flat("paths-horse-walls-program"), PANEL);
    const looks = l.figures.map((f) => f.look);
    expect(looks.lastIndexOf("flat-cell")).toBeLessThan(looks.indexOf("flat-wall"));
    expect(looks.lastIndexOf("flat-wall")).toBeLessThan(looks.indexOf("strip-cell"));
  });
});

describe("the rooms of a sheet of doors", () => {
  test("have a band on every side between two cells but a door", () => {
    const scene = flat("paths-frog-toy-rooms");
    for (const width of [PANEL, PAGE_WIDTH]) {
      const l = flatLayout(scene, width);
      const walls = wallFigures(scene.sheet, l.cells, l.sheet);
      // A sheet of 3 by 3 has twelve sides between cells, and the rooms six doors.
      expect(walls).toHaveLength(6);
      for (const wall of walls) {
        if (wall.el !== "rect") throw new Error("a wall is a band");
        expect(within(wall, l.sheet)).toBe(true);
        expect(Math.min(wall.width, wall.height)).toBe(wallWidth(l.side));
      }
    }
    // The door between A1 and A2 has no band, the wall between A1 and B1 has.
    const l = flatLayout(scene, PANEL);
    const bands = wallFigures(scene.sheet, l.cells, l.sheet).map((w) =>
      w.el === "rect" ? w : l.sheet,
    );
    const [a1, a2, b1] = [l.cells[0], l.cells[1], l.cells[3]];
    expect(
      bands.some((w) => w.height > w.width && w.x + w.width / 2 === a2?.x && w.y <= (a1?.y ?? 0)),
    ).toBe(false);
    expect(
      bands.some((w) => w.width > w.height && w.y + w.height / 2 === b1?.y && w.x === a1?.x),
    ).toBe(true);
  });

  test("draw nothing on a sheet with no wall, and none for a wall of a cell with no square", () => {
    const open = flat("paths-fork");
    const l = flatLayout(open, PANEL);
    expect(wallFigures(open.sheet, l.cells, l.sheet)).toEqual([]);
    const walled = read({
      sheet: { rows: 1, cols: 3, walls: [["A2", "A3"]] },
      view: "flat",
      operations: {},
    });
    const laid = flatLayout(walled, PANEL);
    expect(wallFigures(walled.sheet, laid.cells.slice(0, 2), laid.sheet)).toEqual([]);
    expect(wallFigures(walled.sheet, laid.cells, laid.sheet)).toHaveLength(1);
  });
});
